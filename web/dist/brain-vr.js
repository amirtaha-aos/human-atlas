import {roomFromClassCode} from './brain-pairing.js?v=20261122g';
import {createQuestPanel} from './brain-quest-panel.js?v=20261122g';
import {showOnlyBrainPart} from './brain-vr-model.js?v=20261122g';
import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {registeredBrainMeshes} from './brain-geometry.js?v=20261122a';
import {connectStudent,parseRoom,validSelection,selectedBrainIds} from './brain-class.js?v=20261122g';
const $=s=>document.querySelector(s);
let lang='fa';try{if(localStorage.getItem('neuro-lang')==='en')lang='en';}catch{}
const tr=(fa,en)=>lang==='fa'?fa:en;
const packagedEntry=new URLSearchParams(location.search).get('app')==='quest';
const immersiveApp=packagedEntry&&window.getDigitalGoodsService!==undefined;
let questPanel=null,brainSize=.8;
let recenterNextFrame=false;
let state='idle',connection=null,records=new Map(),meshes=[],specimen,renderer,camera,controls,selected=null,presentation=[],revision=-1,supported=false,generation=0;
function localize(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr';
 document.querySelectorAll('[data-fa]').forEach(el=>el.textContent=el.dataset[lang]);
 $('#vrLanguage').textContent=tr('English','فارسی');
 $('#vrConnection').textContent=({standalone:tr('نمای مستقل کل مغز؛ اتصال به مدرس غیرفعال است.','Standalone whole brain; not following an instructor.'),idle:tr('منتظر لینک مدرس','Waiting for instructor link'),connecting:tr('در حال اتصال…','Connecting…'),signaling:tr('در حال اتصال به سرویس کلاس…','Connecting to class service…'),pairing:tr('در حال برقراری کانال مستقیم…','Establishing direct channel…'),connected:tr('متصل به مدرس','Connected to instructor'),disconnected:tr('ارتباط قطع شد؛ نمایش خالی شد. دوباره متصل شوید.','Disconnected; the specimen was hidden. Reconnect.'),error:tr('ارتباط کلاس برقرار نشد. اینترنت هر دو دستگاه را بررسی و دوباره متصل شوید.','Class connection failed. Check both devices’ internet connection and reconnect.')})[state];
 $('#vrPart').textContent=presentation.length===0?tr('مدرس هنوز قطعه‌ای نمایش نداده است.','No part is currently presented.'):presentation.length===1?tr(records.get(presentation[0]).info.fa,records.get(presentation[0]).label):tr('نمای مغز · '+presentation.length+' قطعه','Brain view · '+presentation.length+' parts');
 $('#vrSupport').textContent=supported?tr('VR آماده است؛ ورود نیاز به تأیید در هدست دارد.','VR is supported; confirm entry in the headset.'):tr('حالت VR در این مرورگر در دسترس نیست. این صفحه را در مرورگر Quest باز کنید.','Immersive VR is unavailable in this browser. Open this page in Quest Browser.');
 questPanel?.refresh({connection:$('#vrConnection').textContent,selection:$('#vrPart').textContent});
}
export function setStudentSelection(packet){
 const ids=new Set(records.keys());
 if(packet!==null&&!validSelection(packet,ids))return;
 if(packet!==null&&packet.revision<revision)return;
 if(packet!==null)revision=packet.revision;
 presentation=selectedBrainIds(packet);selected=presentation.length===1?presentation[0]:null;
 showOnlyBrainPart(meshes,specimen,presentation,brainSize);
 localize();
}
function placeInFront(){
 if(renderer.xr.isPresenting){
  const head=renderer.xr.getCamera(),direction=new THREE.Vector3();head.getWorldDirection(direction);direction.y=0;if(direction.lengthSq()<.001)direction.set(0,0,-1);direction.normalize();
  specimen.position.copy(head.getWorldPosition(new THREE.Vector3())).addScaledVector(direction,1.4);specimen.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.clone().negate());
 }else specimen.position.set(0,1.35,-1.4);
}
async function connect(){
 const room=parseRoom($('#roomLink').value)||await roomFromClassCode($('#roomLink').value);if(!room){$('#vrConnection').textContent=tr('کد ۱۶ کاراکتری یا لینک کامل کلاس را وارد کنید.','Enter the 16-character class code or complete class link.');questPanel?.refresh({connection:$('#vrConnection').textContent,selection:$('#vrPart').textContent});return;}
 const own=++generation;connection?.stop();connection=null;revision=-1;setStudentSelection(null);state='connecting';localize();
 try{const nextConnection=await connectStudent({...room,onSelection:p=>{if(own===generation)setStudentSelection(p);},onStatus:s=>{if(own===generation){state=s;localize();}}});if(own===generation)connection=nextConnection;else nextConnection.stop();}catch{if(own===generation){state='error';localize();}}
}
async function init(){
 try{
 const [manifest,content]=await Promise.all([fetch('./assets/manifest.json').then(r=>r.json()),fetch('./anatomy.json').then(r=>r.json())]);
 const dictionary=new Map(content.map(r=>[r.en.toLowerCase(),r]));records=new Map(manifest.nodes.map(r=>[r.id,{...r,info:dictionary.get(r.label.toLowerCase())}]));
 const vp=$('#vrViewport'),scene=new THREE.Scene();scene.background=new THREE.Color(0);
 camera=new THREE.PerspectiveCamera(45,1,.01,30);camera.position.set(0,1.35,.5);
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');
 // XR uses the runtime's stereo framebuffer. Never resize or supersample that
 // framebuffer on the desktop loop; preserve the source geometry at all sizes.
 renderer.xr.setFramebufferScaleFactor(1.25);renderer.xr.setFoveation(.4);
 vp.appendChild(renderer.domElement);controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.35,-1.4);controls.minDistance=.3;controls.maxDistance=4;
 scene.add(new THREE.HemisphereLight(0xf5eee6,0x3d4440,1));
 const key=new THREE.DirectionalLight(0xffeedf,2.1);key.position.set(-2,4,3);scene.add(key);
 const fill=new THREE.DirectionalLight(0xdceee5,.7);fill.position.set(2,1,-2);scene.add(fill);
 specimen=new THREE.Group();scene.add(specimen);placeInFront();
 const draco=new DRACOLoader();draco.setDecoderPath('./assets/draco/');const loader=new GLTFLoader();loader.setDRACOLoader(draco);const gltf=await loader.loadAsync('./assets/brain.glb');
 ({meshes}=registeredBrainMeshes(gltf.scene,records,r=>({cortex:'#b98e86',deep_grey:'#ae9088',diencephalon:'#c5a69c',brainstem:'#cfb5a3',cerebellum:'#c9a594',white_matter:'#e1d8bc',tracts:'#dbcfaa',cranial_nerves:'#e7d8ac',ventricles:'#91b0b2',arteries:'#ae5850',veins_sinuses:'#748997',meninges_dura:'#bdb5a4'})[r.category]||'#bc948b'));draco.dispose();specimen.add(...meshes);
 for(const m of meshes)m.visible=false;
 function resize(){if(renderer.xr.isPresenting)return;const r=vp.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,2);renderer.setPixelRatio(ratio);renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
 new ResizeObserver(resize).observe(vp);resize();
 renderer.setAnimationLoop(()=>{if(!renderer.xr.isPresenting)controls.update();questPanel?.frame();renderer.render(scene,camera);if(recenterNextFrame){placeInFront();questPanel?.show();recenterNextFrame=false;}});
 renderer.xr.addEventListener('sessionstart',()=>{controls.enabled=false;recenterNextFrame=true;});
 renderer.xr.addEventListener('sessionend',()=>{controls.enabled=true;questPanel?.hide();resize();});
 supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr');$('#enterVR').disabled=!supported;
 const enterVR=async()=>{try{const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});await renderer.xr.setSession(session);}catch{$('#vrSupport').textContent=tr('ورود به VR انجام نشد؛ مجوز هدست را بررسی کنید.','VR entry was not completed; check headset permission.');}};
 $('#enterVR').onclick=enterVR;
 $('#vrRecenter').onclick=placeInFront;
 const whole=()=>{
  generation++;connection?.stop();connection=null;revision=-1;state='standalone';
  setStudentSelection({type:'brain-selection',v:1,id:null,ids:manifest.nodes.filter(r=>['cortex','deep_grey','diencephalon','brainstem','cerebellum','white_matter','ventricles'].includes(r.category)).map(r=>r.id),revision:0});placeInFront();
 };
 const language=()=>{lang=lang==='fa'?'en':'fa';try{localStorage.setItem('neuro-lang',lang);}catch{}localize();};
 $('#vrWhole').onclick=whole;$('#vrConnect').onclick=connect;$('#vrLanguage').onclick=language;
 questPanel=createQuestPanel({renderer,scene,language:()=>lang,onCode:code=>$('#roomLink').value=code,onJoin:async()=>{await connect();},onWhole:whole,onPlace:placeInFront,onSize:size=>{brainSize=size;showOnlyBrainPart(meshes,specimen,presentation,brainSize);},onLanguage:language});
 localize();
 if(parseRoom(location.hash)){$('#roomLink').value=location.href;await connect();}else if(packagedEntry){whole();}
 if(immersiveApp&&supported)await enterVR();
 window.addEventListener('hashchange',()=>{if(parseRoom(location.hash)){$('#roomLink').value=location.href;connect();}});
 window.addEventListener('pagehide',()=>{connection?.stop();renderer.setAnimationLoop(null);});
 }catch(error){console.error(error);$('#vrConnection').textContent=tr('مدل آماده نشد؛ صفحه را دوباره باز کنید.','Model failed to load; reopen the page.');}
}
init();
