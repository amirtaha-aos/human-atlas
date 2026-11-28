import assert from 'node:assert/strict';
import {mqttPacket} from '../dist/class-relay.js';
const nodes=new Map(),element=()=>({hidden:false,disabled:false,value:'',textContent:'',attributes:{},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];if(k==='href')delete this.href;}});
globalThis.document={querySelector:s=>{if(!nodes.has(s))nodes.set(s,element());return nodes.get(s);}};
globalThis.window={addEventListener(){}};
globalThis.location={href:'https://example.org/dissection.html'};
const sockets=new Set();let encrypted=false;
class Socket {
 readyState=0;constructor(){sockets.add(this);setTimeout(()=>{this.readyState=1;this.onopen();},0);}
 send(bytes){
  if(bytes[0]===0x10)setTimeout(()=>this.onmessage({data:new Uint8Array([0x20,2,0,0]).buffer}),0);
  else if(bytes[0]===0x82)setTimeout(()=>this.onmessage({data:new Uint8Array([0x90,3,0,1,0]).buffer}),0);
  else if(bytes[0]===0x30){
   assert(!new TextDecoder().decode(bytes).includes('brain-selection'),'Payload must be encrypted');encrypted=true;
   for(const s of sockets)if(s.readyState===1)setTimeout(()=>s.onmessage({data:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}),0);
  }
 }
 close(){this.readyState=3;sockets.delete(this);this.onclose?.();}
}
globalThis.WebSocket=Socket;
const {createTeacherClass,connectStudent,parseRoom,questLaunchUrl}=await import('../dist/brain-class.js');
const teacher=createTeacherClass({lang:()=> 'en',selected:()=>null});
await nodes.get('#classStart').onclick();
await new Promise(r=>setTimeout(r,30));
const room=parseRoom(nodes.get('#classLink').value);assert(room);
const launch=nodes.get('#classQuest').href;assert(launch);
assert.equal(new URL(launch).origin,'https://www.oculus.com');
assert.equal(new URL(launch).searchParams.get('url'),nodes.get('#classLink').value);
assert.equal(nodes.get('#classQuest').attributes['aria-disabled'],'false');
assert.equal(questLaunchUrl('http://example.org/brain-vr#room='+room.room+'&key='+room.key),null);
assert.equal(questLaunchUrl('javascript:alert(1)'),null);
assert.equal(questLaunchUrl('https://example.org/brain-vr#room=invalid'),null);

let latest,status;
const student=await connectStudent({...room,onSelection:p=>latest=p,onStatus:s=>status=s});
await new Promise(r=>setTimeout(r,60));
teacher.select(5);await new Promise(r=>setTimeout(r,60));
assert.equal(status,'connected');assert.equal(latest.id,5);
assert(nodes.get('#classStatus').textContent.includes('1 connected students'));
nodes.get('#classBlank').onclick();await new Promise(r=>setTimeout(r,50));assert.equal(latest.id,null);
teacher.select([0,1,2]);await new Promise(r=>setTimeout(r,50));assert.deepEqual(latest.ids,[0,1,2]);assert.equal(latest.id,null);
teacher.select(0);await new Promise(r=>setTimeout(r,50));assert.equal(latest.id,0);
student.stop();assert.equal(latest,null);teacher.stop();
assert.equal(sockets.size,0);assert.equal(nodes.get('#classQuest').href,undefined);assert.equal(nodes.get('#classQuest').attributes['aria-disabled'],'true');assert(encrypted);
assert.equal(mqttPacket(0x30,new Uint8Array(130))[1],130);
console.log('PASS: encrypted relay framing, room link parsing, initial sync, selected-part updates, student presence, blanking and cleanup');
