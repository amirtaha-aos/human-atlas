using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Org.BouncyCastle.Crypto.Engines;
using Org.BouncyCastle.Crypto.Modes;
using Org.BouncyCastle.Crypto.Parameters;

namespace HumanAtlas {
 // Wire-compatible with the web atlas: MQTT 3.1.1 / WSS / AES-128-GCM.
 // The session code and key never leave this client in plaintext.
 public sealed class BrainClassRelay:IDisposable {
  public readonly ConcurrentQueue<string> messages=new ConcurrentQueue<string>();
  public volatile bool ready;public string failure="";
  readonly ClientWebSocket socket=new ClientWebSocket();readonly CancellationTokenSource lifetime=new CancellationTokenSource();readonly SemaphoreSlim sending=new SemaphoreSlim(1,1);
  readonly byte[] key;readonly string topic;readonly Uri endpoint;bool disposed;
  public static string Normalize(string value){var s=Regex.Replace(value??"","[\\s-]","").ToUpperInvariant();return Regex.IsMatch(s,"^[0-9A-F]{16}$")?s:null;}
  public static string RandomHex(int count){var bytes=new byte[count];using(var random=RandomNumberGenerator.Create())random.GetBytes(bytes);return Hex(bytes);}
  public static string Hex(byte[] b)=>BitConverter.ToString(b).Replace("-","").ToLowerInvariant();
  public static byte[] Unhex(string h)=>Enumerable.Range(0,h.Length/2).Select(i=>Convert.ToByte(h.Substring(i*2,2),16)).ToArray();
  public static (string room,byte[] key) Derive(string code){var normalized=Normalize(code)??throw new ArgumentException("Expected a 16-digit hexadecimal class code");using(var sha=SHA256.Create()){var hex=Hex(sha.ComputeHash(Encoding.UTF8.GetBytes("human-atlas-brain-class-v1:"+normalized)));return(hex.Substring(0,24),Unhex(hex.Substring(24,32)));}}
  public BrainClassRelay(string code):this(code,new Uri("wss://broker.emqx.io:8084/mqtt"),false){}
#if UNITY_EDITOR
  public BrainClassRelay(string code,Uri localTestEndpoint):this(code,localTestEndpoint,true){}
#endif
  BrainClassRelay(string code,Uri endpoint,bool localTest){if(localTest&&!endpoint.IsLoopback)throw new ArgumentException("Test endpoint must be loopback");this.endpoint=endpoint;var pairing=Derive(code);key=pairing.key;topic="human-atlas/brain/"+pairing.room;socket.Options.AddSubProtocol("mqtt");socket.Options.KeepAliveInterval=TimeSpan.FromSeconds(15);_ =Task.Run(Run);}
  public static byte[] Encrypt(byte[] key,byte[] iv,byte[] plain){var cipher=new GcmBlockCipher(new AesEngine());cipher.Init(true,new AeadParameters(new KeyParameter(key),128,iv));var result=new byte[cipher.GetOutputSize(plain.Length)];int n=cipher.ProcessBytes(plain,0,plain.Length,result,0);n+=cipher.DoFinal(result,n);if(n!=result.Length)Array.Resize(ref result,n);return result;}
  public static byte[] Decrypt(byte[] key,byte[] iv,byte[] encrypted){var cipher=new GcmBlockCipher(new AesEngine());cipher.Init(false,new AeadParameters(new KeyParameter(key),128,iv));var result=new byte[cipher.GetOutputSize(encrypted.Length)];int n=cipher.ProcessBytes(encrypted,0,encrypted.Length,result,0);n+=cipher.DoFinal(result,n);if(n!=result.Length)Array.Resize(ref result,n);return result;}
  static byte[] Join(params byte[][] arrays){var result=new byte[arrays.Sum(a=>a.Length)];int offset=0;foreach(var a in arrays){Buffer.BlockCopy(a,0,result,offset,a.Length);offset+=a.Length;}return result;}
  static byte[] MqttString(string text){var b=Encoding.UTF8.GetBytes(text);return Join(new[]{(byte)(b.Length>>8),(byte)b.Length},b);}
  static byte[] Packet(byte header,byte[] body){var result=new List<byte>{header};int length=body.Length;do{byte value=(byte)(length%128);length/=128;if(length>0)value|=128;result.Add(value);}while(length>0);result.AddRange(body);return result.ToArray();}
  async Task SendBytes(byte[] packet){await sending.WaitAsync(lifetime.Token);try{await socket.SendAsync(new ArraySegment<byte>(packet),WebSocketMessageType.Binary,true,lifetime.Token);}finally{sending.Release();}}
  public async Task Send(string json){if(!ready||disposed)return;try{var iv=new byte[12];using(var random=RandomNumberGenerator.Create())random.GetBytes(iv);var encrypted=Encrypt(key,iv,Encoding.UTF8.GetBytes(json));await SendBytes(Packet(0x30,Join(MqttString(topic),iv,encrypted)));}catch(Exception e){if(!disposed){failure=e.GetType().Name+": "+e.Message+(e.InnerException!=null?" / "+e.InnerException.Message:"");ready=false;}}}
  async Task Ping(){try{while(!lifetime.IsCancellationRequested){await Task.Delay(20000,lifetime.Token);if(ready)await SendBytes(new byte[]{0xc0,0});}}catch(OperationCanceledException){}catch(Exception e){failure=e.GetType().Name+": "+e.Message+(e.InnerException!=null?" / "+e.InnerException.Message:"");ready=false;}}
  async Task Run(){
   try{
    using(var timeout=CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token)){timeout.CancelAfter(20000);await socket.ConnectAsync(endpoint,timeout.Token);}
    await SendBytes(Packet(0x10,Join(new byte[]{0,4,77,81,84,84,4,2,0,30},MqttString("ha-u-"+RandomHex(9)))));
    var pending=new List<byte>();var buffer=new byte[16384];
    while(!lifetime.IsCancellationRequested&&socket.State==WebSocketState.Open){
     var received=await socket.ReceiveAsync(new ArraySegment<byte>(buffer),lifetime.Token);if(received.MessageType==WebSocketMessageType.Close)break;if(received.MessageType!=WebSocketMessageType.Binary)throw new InvalidOperationException("Expected binary MQTT");
     pending.AddRange(buffer.Take(received.Count));if(pending.Count>131072)throw new InvalidOperationException("Oversized MQTT buffer");
     while(pending.Count>=2){
      int length=0,multiplier=1,pos=1;byte b;bool incomplete=false;
      do{if(pos>=pending.Count){incomplete=true;break;}b=pending[pos++];length+=(b&127)*multiplier;multiplier*=128;if(pos>5)throw new InvalidOperationException("Invalid MQTT length");if((b&128)==0)break;}while(true);
      if(incomplete)break;if(length>65536)throw new InvalidOperationException("Oversized MQTT packet");if(pending.Count<pos+length)break;
      int type=pending[0]>>4;var body=pending.Skip(pos).Take(length).ToArray();pending.RemoveRange(0,pos+length);
      if(type==2){if(body.Length!=2||body[1]!=0)throw new InvalidOperationException("Broker rejected session");await SendBytes(Packet(0x82,Join(new byte[]{0,1},MqttString(topic),new byte[]{0})));}
      else if(type==9){if(body.Length<3||body[2]==0x80)throw new InvalidOperationException("Broker rejected subscription");ready=true;_ =Ping();}
      else if(type==3&&body.Length>2){int size=(body[0]<<8)|body[1];if(size>body.Length-2||Encoding.UTF8.GetString(body,2,size)!=topic)continue;var payload=body.Skip(2+size).ToArray();if(payload.Length<29)continue;try{var plain=Decrypt(key,payload.Take(12).ToArray(),payload.Skip(12).ToArray());if(messages.Count<256)messages.Enqueue(Encoding.UTF8.GetString(plain));}catch(Org.BouncyCastle.Crypto.InvalidCipherTextException){}}
     }
    }
   }catch(OperationCanceledException){if(!disposed)failure="Connection timed out";}catch(Exception e){if(!disposed)failure=e.GetType().Name+": "+e.Message+(e.InnerException!=null?" / "+e.InnerException.Message:"");}finally{ready=false;}
  }
  public void Dispose(){if(disposed)return;disposed=true;ready=false;lifetime.Cancel();socket.Abort();socket.Dispose();}
 }
}
