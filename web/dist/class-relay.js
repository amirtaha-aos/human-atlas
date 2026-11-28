// Small MQTT 3.1.1 / WebSocket transport, QoS 0, clean sessions, no retained
// messages. The public prototype broker only sees AES-GCM encrypted payloads.
const encode=new TextEncoder(),decode=new TextDecoder();
const bytes=s=>encode.encode(s);
const str=s=>{const b=bytes(s);return new Uint8Array([b.length>>8,b.length&255,...b]);};
const concat=(...arrays)=>new Uint8Array(arrays.flatMap(a=>[...a]));
export function mqttPacket(header,body){
 const length=[];let n=body.length;do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;length.push(b);}while(n);
 return new Uint8Array([header,...length,...body]);
}
export async function openClassRelay({room,key,onOpen,onMessage,onError,onClose}){
 const material=Uint8Array.from(key.match(/../g),h=>parseInt(h,16));
 const cipher=await crypto.subtle.importKey('raw',material,'AES-GCM',false,['encrypt','decrypt']);
 const topic='human-atlas/brain/'+room,client='ha-'+crypto.randomUUID().replaceAll('-','').slice(0,18);
 const ws=new WebSocket('wss://broker.emqx.io:8084/mqtt','mqtt');ws.binaryType='arraybuffer';
 let ready=false,closed=false,pending=new Uint8Array(),timer;
 function fail(){if(!closed)onError();}
 ws.onopen=()=>ws.send(mqttPacket(0x10,concat(new Uint8Array([0,4,77,81,84,84,4,2,0,30]),str(client))));
 ws.onerror=fail;ws.onclose=()=>{clearInterval(timer);ready=false;if(!closed)onClose();};
 ws.onmessage=async e=>{
  const chunk=new Uint8Array(e.data);pending=concat(pending,chunk);
  while(pending.length>=2){
   let length=0,multiplier=1,pos=1,b;
   do{if(pos>=pending.length)return;b=pending[pos++];length+=(b&127)*multiplier;multiplier*=128;if(pos>5){ws.close();return;}}while(b&128);
   if(length>65536){ws.close();return;}if(pending.length<pos+length)return;
   const header=pending[0],body=pending.slice(pos,pos+length);pending=pending.slice(pos+length);
   if((header>>4)===2){
    if(body[1]!==0){fail();ws.close();return;}
    ws.send(mqttPacket(0x82,concat(new Uint8Array([0,1]),str(topic),new Uint8Array([0]))));
   }else if((header>>4)===9){
    ready=true;timer=setInterval(()=>{if(ws.readyState===1)ws.send(new Uint8Array([0xc0,0]));},20000);onOpen();
   }else if((header>>4)===3){
    try{
     const size=(body[0]<<8)|body[1];if(decode.decode(body.slice(2,2+size))!==topic)continue;
     const payload=body.slice(2+size);if(payload.length<29)continue;
     const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12)},cipher,payload.slice(12));
     onMessage(JSON.parse(decode.decode(plain)));
    }catch{/* Ignore invalid ciphertext or unrelated broker messages. */}
   }
  }
 };
 return {
  async send(message){
   if(!ready||closed)return;
   const iv=crypto.getRandomValues(new Uint8Array(12)),plain=bytes(JSON.stringify(message));
   const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},cipher,plain));
   if(ws.readyState===1)ws.send(mqttPacket(0x30,concat(str(topic),iv,encrypted)));
  },
  close(){closed=true;clearInterval(timer);if(ws.readyState===1)ws.send(new Uint8Array([0xe0,0]));ws.close();},
  get open(){return ready&&!closed;}
 };
}
