import {newClassCode,formatClassCode,roomFromClassCode} from './brain-pairing.js?v=20261122f';
import {openClassRelay} from './class-relay.js?v=20261122c';
const $=s=>document.querySelector(s);
export const CLASS_VERSION=1;
export function selectionPacket(id,revision){
 const packet={type:'brain-selection',v:CLASS_VERSION,id:Number.isInteger(id)?id:null,revision};
 if(Array.isArray(id))packet.ids=[...new Set(id)].filter(Number.isInteger).sort((a,b)=>a-b);
 return packet;
}
export function selectedBrainIds(packet){return Array.isArray(packet?.ids)?packet.ids:packet?.id!=null?[packet.id]:[];}
export function validSelection(packet,ids){
 if(!packet||packet.type!=='brain-selection'||packet.v!==1||!Number.isSafeInteger(packet.revision)||packet.revision<0)return false;
 if(Object.hasOwn(packet,'ids'))return packet.id===null&&Array.isArray(packet.ids)&&packet.ids.length<=437&&new Set(packet.ids).size===packet.ids.length&&packet.ids.every(id=>Number.isInteger(id)&&ids.has(id));
 return packet.id===null||ids.has(packet.id);
}
export function parseRoom(value){
 try{
  const text=value.trim(),hash=text.startsWith('#')?text.slice(1):text.includes('#')?new URL(text).hash.slice(1):text;
  const p=new URLSearchParams(hash),room=p.get('room'),key=p.get('key');
  return /^[a-f0-9]{24}$/.test(room)&&/^[a-f0-9]{32}$/.test(key)?{room,key}:null;
 }catch{return null;}
}

// Official Meta Web Launch: encode the entire student URL, including the room
// fragment. Use a new tab so navigating to Meta never ends the teacher session.
export function questLaunchUrl(studentLink){
 try{
  const target=new URL(studentLink);
  if(target.protocol!=='https:'||!parseRoom(target.href))return null;
  const launch=new URL('https://www.oculus.com/open_url/');
  launch.searchParams.set('url',target.href);
  return launch.href;
 }catch{return null;}
}
const random=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
export function createTeacherClass({lang,selected}){
 let relay=null,timer=null,current=selected(),revision=0,status='idle',students=new Map(),generation=0;
 const tr=(fa,en)=>lang()==='fa'?fa:en;
 function ui(){
  $('#classStatus').textContent=({idle:tr('کلاس شروع نشده است.','Class has not started.'),starting:tr('در حال آماده‌سازی ارتباط…','Preparing connection…'),ready:tr('کلاس آماده · '+students.size+' دانشجوی متصل','Class ready · '+students.size+' connected students'),error:tr('ارتباط کلاس قطع است؛ دوباره شروع کنید.','Class connection unavailable; restart the class.')})[status];
  const launch=status==='ready'?questLaunchUrl($('#classLink').value):null;
  const button=$('#classQuest');
  if(launch)button.href=launch;else button.removeAttribute('href');
  button.setAttribute('aria-disabled',String(!launch));button.tabIndex=launch?0:-1;
  $('#classRoom').hidden=!relay;$('#classStart').disabled=status==='starting'||status==='ready';
 }
 const send=()=>relay?.send(selectionPacket(current,revision));
 function stop(){generation++;clearInterval(timer);timer=null;relay?.close();relay=null;students.clear();status='idle';ui();}
 async function start(){
  stop();status='starting';ui();const own=generation,code=newClassCode();const {room,key}=await roomFromClassCode(code);if(own!==generation)return;
  $('#classCode').value=formatClassCode(code);
  try{
   relay=await openClassRelay({room,key,onOpen:()=>{
    if(own!==generation)return;status='ready';current=selected();revision++;ui();send();
    timer=setInterval(()=>{for(const [id,time]of students)if(Date.now()-time>30000)students.delete(id);send();ui();},10000);
   },onMessage:m=>{if(own===generation&&m?.type==='hello'&&/^[a-f0-9]{24}$/.test(m.client)){students.set(m.client,Date.now());ui();send();}},
   onError:()=>{if(own===generation){status='error';ui();}},onClose:()=>{if(own===generation){status='error';ui();}}});
   $('#classLink').value=new URL('brain-vr.html',location.href).href+'#'+new URLSearchParams({room,key});ui();
  }catch{status='error';ui();}
 }
 $('#classQuest').onclick=e=>{if(status!=='ready'||!questLaunchUrl($('#classLink').value))e.preventDefault();};
 $('#classStart').onclick=start;$('#classStop').onclick=async()=>{current=null;revision++;await send();stop();};
 $('#classBlank').onclick=()=>{current=null;revision++;send();};
 $('#classCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#classLink').value);$('#classStatus').textContent=tr('لینک کپی شد؛ در مرورگر Quest باز کنید.','Link copied. Open it in Quest Browser.');}catch{$('#classLink').select();}};
 window.addEventListener('pagehide',stop);ui();
 return {select(id){current=id;revision++;send();},localize:ui,stop};
}
export async function connectStudent({room,key,onSelection,onStatus}){
 let relay,last=Date.now(),revision=-1,stopped=false;
 const client=random(12);
 const blank=reason=>{onSelection(null);onStatus(reason);};
 const hello=()=>relay?.send({type:'hello',client});
 relay=await openClassRelay({room,key,onOpen:()=>{if(stopped)return;last=Date.now();onStatus('pairing');hello();},
 onMessage:data=>{if(stopped||data?.type!=='brain-selection'||!Number.isSafeInteger(data.revision)||data.revision<revision)return;last=Date.now();revision=data.revision;onStatus('connected');onSelection(data);},
 onError:()=>blank('error'),onClose:()=>blank('disconnected')});
 const timer=setInterval(()=>{hello();if(Date.now()-last>25000)blank('disconnected');},10000);
 return {stop(){stopped=true;clearInterval(timer);relay.close();onSelection(null);}};
}
