using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace HumanAtlas.Editor {
 public static class VerifyClassroom {
  static void Check(bool ok,string reason){if(!ok)throw new Exception(reason);}
  public static void Verify(){
   var key=new byte[16];var iv=new byte[12];var plain=new byte[16];
   var expected="0388dace60b6a392f328c2b971b2fe78ab6e47d42cec13bdf53a67b21257bddf";
   var cipher=BrainClassRelay.Encrypt(key,iv,plain);Check(BrainClassRelay.Hex(cipher)==expected,"NIST AES-GCM vector mismatch");Check(BrainClassRelay.Decrypt(key,iv,cipher).SequenceEqual(plain),"AES-GCM decrypt mismatch");
   var tampered=(byte[])cipher.Clone();tampered[0]^=1;bool rejected=false;try{BrainClassRelay.Decrypt(key,iv,tampered);}catch(Org.BouncyCastle.Crypto.InvalidCipherTextException){rejected=true;}Check(rejected,"Tampered classroom message was accepted");
   Check(BrainClassRelay.Normalize("ABCD-EF01-2345-6789")=="ABCDEF0123456789","Code normalization failed");
   foreach(var ids in new[]{Array.Empty<int>(),new[]{220},Enumerable.Range(0,437).ToArray()}){Check(BrainClassroom.TrySelection(BrainClassroom.Selection(ids,7),out var parsed,out var rev)&&parsed.SequenceEqual(ids)&&rev==7,"Native classroom selection roundtrip failed");}
   foreach(var json in new[]{"{\"type\":\"brain-selection\",\"v\":1,\"id\":999,\"revision\":1}","{\"type\":\"brain-selection\",\"v\":1,\"id\":null,\"ids\":[1,1],\"revision\":1}","{\"type\":\"brain-selection\",\"v\":2,\"id\":1,\"revision\":1}","{\"type\":\"brain-selection\",\"v\":1,\"id\":null,\"ids\":[1.5],\"revision\":1}"})Check(!BrainClassroom.TrySelection(json,out _,out _),"Invalid selection accepted: "+json);
   var pair=BrainClassRelay.Derive("ABCDEF0123456789");var message=Encoding.UTF8.GetBytes(BrainClassroom.Selection(new[]{220,221},8));var nonce=BrainClassRelay.Unhex("0102030405060708090a0b0c");var encrypted=BrainClassRelay.Encrypt(pair.key,nonce,message);
   Directory.CreateDirectory("Reports");File.WriteAllText("Reports/classroom-interop-vector.json","{\"code\":\"ABCDEF0123456789\",\"room\":\""+pair.room+"\",\"key\":\""+BrainClassRelay.Hex(pair.key)+"\",\"iv\":\""+BrainClassRelay.Hex(nonce)+"\",\"encrypted\":\""+BrainClassRelay.Hex(encrypted)+"\",\"plain\":\""+Convert.ToBase64String(message)+"\"}");
   File.WriteAllText("Reports/classroom-validation.json","{\"passed\":true,\"nistAesGcmVector\":true,\"tamperingRejected\":true,\"selectionValidation\":true,\"largestSelection\":437}");Debug.Log("CLASSROOM_PROTOCOL_VALIDATED");
  }
  public static void Relay()=>RelayOn(null);
  public static void LocalRelay()=>RelayOn(new Uri("ws://127.0.0.1:18894/mqtt"));
  static void RelayOn(Uri endpoint){
   Verify();var code=endpoint==null?BrainClassRelay.RandomHex(8):"ABCDEF0123456789";using(var teacher=endpoint==null?new BrainClassRelay(code):new BrainClassRelay(code,endpoint))using(var student=endpoint==null?new BrainClassRelay(code):new BrainClassRelay(code,endpoint)){
    var until=DateTime.UtcNow.AddSeconds(35);while((!teacher.ready||!student.ready)&&DateTime.UtcNow<until)Thread.Sleep(100);
    Check(teacher.ready&&student.ready,"Prototype relay connection unavailable: "+teacher.failure+" / "+student.failure);
    Task.Run(()=>teacher.Send(BrainClassroom.Selection(new[]{220,221},5))).GetAwaiter().GetResult();bool delivered=false;until=DateTime.UtcNow.AddSeconds(10);
    while(DateTime.UtcNow<until&&!delivered){while(student.messages.TryDequeue(out var json))if(BrainClassroom.TrySelection(json,out var ids,out var revision)&&ids.SequenceEqual(new[]{220,221})&&revision==5)delivered=true;Thread.Sleep(50);}
    Check(delivered,"Encrypted relay test message was not delivered");File.WriteAllText("Reports/classroom-relay-validation.json","{\"passed\":true,\"transport\":\"MQTT 3.1.1 / WebSocket / AES-128-GCM\",\"selfTestOnly\":true,\"loopback\":"+(endpoint!=null?"true":"false")+"}");Debug.Log("CLASSROOM_RELAY_TEST_PASSED");
   }
  }
 }
}
