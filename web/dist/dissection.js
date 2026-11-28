import {createTeacherClass} from './brain-class.js?v=20261122f';
import {mountSpecimenDrag} from './dissection-drag.js?v=20261122c';
import * as THREE from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';
import {brainChapters} from './brain-chapters.js?v=20261122a';
import {registeredBrainMeshes} from './brain-geometry.js?v=20261122a';
import {createBrainGraphics,BRAIN_QUALITY} from './brain-rendering.js?v=20261117a';
import {prepareDissection,offsetAt,frameDissection,benchDirection} from './dissection-layout.js?v=20261122a';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);return true;}catch{return false;}}};
const query=new URLSearchParams(location.search);
let lang=store.get('neuro-lang')==='en'?'en':'fa',quality=store.get('brain-quality')||'high';
if(!Object.hasOwn(BRAIN_QUALITY,quality))quality='high';
const tr=(fa,en)=>lang==='fa'?fa:en;
let chapter, family='', selected=null, isolated=false, spread=0, search='', meshes=[],bounds,layout=new Map(),graphics,camera,controls,renderer,records=new Map(),pointerDown;
const zero=new THREE.Vector3(),target=new THREE.Vector3(),manualOffsets=new Map();
let teacherClass=null;
let dragController,ghosts=[],lastDrop='';
function families(){return chapter.families.filter(f=>!family||f.key===family);}
function parts(){return families().flatMap(f=>f.parts);}
function activeParts(){return parts().filter(p=>!isolated||p.id===selected);}
function partTitle(id){const r=records.get(id);return lang==='fa'?r.info.fa:r.label;}
function side(id){return ({left:tr('چپ','Left'),right:tr('راست','Right'),median:tr('خط میانی','Midline')})[records.get(id).side]||'';}
function name(id){return partTitle(id)+' · '+side(id);}
function noteKey(){return 'brain-note:'+chapter.id+':'+(selected??('family:'+family));}
function loadNote(){ $('#benchNote').value=store.get(noteKey())||'';$('#noteScope').textContent=selected!=null?name(selected):tr('یادداشت این گروه','Annotation for this group');$('#noteStatus').textContent=tr('فقط در همین مرورگر ذخیره می‌شود.','Saved in this browser only.');}
function renderList(){
 const normalized=s=>s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ');
 const list=parts().filter(p=>normalized(name(p.id)+' '+records.get(p.id).label+' '+records.get(p.id).info.fa).includes(normalized(search)));
 $('#scopeCount').textContent=list.length;
 $('#partList').innerHTML=list.map(p=>'<button data-part="'+p.id+'" aria-pressed="'+(p.id===selected)+'"><i style="background:'+p.color+'"></i><span><b>'+esc(name(p.id))+'</b><small dir="auto">'+esc(lang==='fa'?records.get(p.id).label:records.get(p.id).info.fa)+'</small></span></button>').join('')||'<p class="bench-empty">'+tr('قطعه‌ای پیدا نشد.','No matching part.')+'</p>';
}
function detail(){
 const p=chapter.byPart.get(selected),info=p?.record.info;
 $('#benchDetail').innerHTML=p?'<div class="part-chip"><i style="background:'+p.color+'"></i>'+esc(side(p.id))+'</div><h2>'+esc(partTitle(p.id))+'</h2><p class="secondary" dir="auto">'+esc(lang==='fa'?p.record.label:info.fa)+'</p><p>'+esc(tr(info.descriptionFa,info.descriptionEn))+'</p><p class="role-label">'+tr('نقش و عملکرد','ROLE & FUNCTION')+'</p><p>'+esc(tr(info.functionFa,info.functionEn))+'</p><div class="record-actions"><button id="inspectOnly">'+(isolated?tr('بازگشت به گروه','Show group'):tr('این قطعه به‌تنهایی','Isolate part'))+'</button><button id="inspectFocus">'+tr('تمرکز','Focus')+'</button></div><p class="secondary">'+esc(p.record.source)+'</p>':'<h2>'+esc(tr('از کل به جزء','From whole to part'))+'</h2><p>'+tr('نمونه را بچرخان و باز کن. یک زیرگروه یا قطعه را از فهرست یا مدل انتخاب کن تا ساختار و عملکردش را ببینی.','Rotate and separate the specimen. Select a subgroup or part from the list or model to inspect its anatomy and function.')+'</p>';
 if(p){$('#inspectOnly').onclick=()=>{isolated=!isolated;applyScope(false);detail();fit();};$('#inspectFocus').onclick=()=>fit(true);}
 loadNote();
}
function localize(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr';
 document.title=tr('میز تشریح · ','Dissection bench · ')+tr(chapter.fa,chapter.en);
 document.querySelectorAll('[data-fa]').forEach(el=>el.textContent=el.dataset[lang]);
 $('#chapterTitle').textContent=tr(chapter.fa,chapter.en);
 $('#chapterMeta').textContent=tr(chapter.ids.length+' قطعه · صفحهٔ '+chapter.pages,chapter.ids.length+' parts · pages '+chapter.pages);
 $('#backBrain').href='organ.html?organ=brain&chapter='+chapter.id;
 $('#benchLang').textContent=tr('English','فارسی');
 $('#benchLang').setAttribute('aria-label',tr('تغییر زبان به انگلیسی','Switch to Persian'));
 $('#familyList').innerHTML='<button data-family="" aria-pressed="'+(!family)+'">'+tr('کل فصل','Whole chapter')+'<small>'+chapter.ids.length+'</small></button>'+chapter.families.map(f=>'<button data-family="'+f.key+'" aria-pressed="'+(family===f.key)+'"><i style="background:'+f.color+'"></i>'+esc(tr(f.fa,f.en))+'<small>'+f.parts.length+'</small></button>').join('');
 $('#findPart').placeholder=tr('نام فارسی یا انگلیسی…','English or Persian name…');$('#findPart').setAttribute('aria-label',tr('جست‌وجوی قطعه','Search parts'));
 $('#benchQuality').value=quality;
 for(const [id,fa,en] of [['benchSpread','باز کردن نمونه','Separate specimen'],['benchPlus','بزرگ‌نمایی','Zoom in'],['benchMinus','کوچک‌نمایی','Zoom out']])$('#'+id).setAttribute('aria-label',tr(fa,en));
 teacherClass?.localize();refreshStatus();renderList();detail();if(graphics)graphics.invalidate();
}
function refreshStatus(){
 $('#stageTitle').textContent=tr(...(family?[chapter.families.find(f=>f.key===family).fa,chapter.families.find(f=>f.key===family).en]:[chapter.fa,chapter.en]));
 $('#stageCount').textContent=tr(activeParts().length+' قطعه',activeParts().length+(activeParts().length===1?' part':' parts'));
 $('#spreadValue').textContent=Math.round(spread*100)+'%';
 document.querySelectorAll('[data-spread]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.spread)===Math.round(spread*100))));
}
function applyScope(repack=true){
 const ids=new Set(activeParts().map(p=>p.id));
 for(const m of meshes)m.visible=ids.has(m.userData.bx_id);
 if(repack)layout=prepareDissection(families(),bounds,camera.aspect);
 refreshStatus();graphics?.invalidateShadows();
}
function baseShift(id,out){const steps=layout.get(id);return steps?offsetAt(out,steps,spread):out.set(0,0,0);}
function shiftFor(id,out){return manualOffsets.has(id)?out.copy(manualOffsets.get(id)):baseShift(id,out);}
function returnHome(){if(selected==null)return;manualOffsets.set(selected,new THREE.Vector3());lastDrop='home';graphics?.invalidateShadows();}
function updatePieceCard(){
 const card=$('#pieceCard'),p=chapter?.byPart.get(selected),r=p?.record;
 if(!r||!meshes.some(m=>m.visible&&m.userData.bx_id===selected)){card.hidden=true;for(const g of ghosts)g.visible=false;return;}
 const mesh=meshes.find(m=>m.userData.bx_id===selected);
 const center=bounds.get(selected).getCenter(new THREE.Vector3()).add(mesh.position).project(camera);
 const vp=$('#benchViewport'),rect=vp.getBoundingClientRect();
 card.hidden=center.z< -1||center.z>1;
 $('#pieceName').textContent=name(selected);
 $('#pieceDescription').textContent=tr(r.info.descriptionFa,r.info.descriptionEn)+' '+tr(r.info.functionFa,r.info.functionEn);
 $('#pieceSnap').textContent=dragController?.snap==='home'?tr('رها کن: اتصال در جای اصلی','Release to snap to original position'):dragController?.snap==='slot'?tr('رها کن: بازگشت به جای روی میز','Release to snap to table slot'):lastDrop==='home'?tr('در جای اصلی قرار گرفت','Returned to original position'):'';
 for(const g of ghosts)g.visible=dragController?.activeId===g.userData.bx_id;
}
function fit(single=false){
 const list=(single&&selected!=null?activeParts().filter(p=>p.id===selected):activeParts()).map(p=>({box:bounds.get(p.id),shift:shiftFor(p.id,new THREE.Vector3())}));
 frameDissection(camera,controls,list,camera.aspect,benchDirection);graphics?.invalidate();
}
function selectPart(id){
 if(!chapter.byPart.has(id))return;
 if(!parts().some(p=>p.id===id))family=chapter.byPart.get(id).family;
 if(selected!==id)isolated=false;selected=id;teacherClass?.select(id);lastDrop='';applyScope(false);renderList();detail();graphics?.invalidate();
}
function changeFamily(value){
 family=chapter.families.some(f=>f.key===value)?value:'';
 selected=null;teacherClass?.select(null);isolated=false;search='';$('#findPart').value='';
 applyScope();localize();fit();
}
function animate(dt){
 let moving=false;
 for(const m of meshes){
  shiftFor(m.userData.bx_id,target);
  const d=m.position.distanceToSquared(target);
  if(d>1e-10&&dragController?.activeId!==m.userData.bx_id){if(d<1e-7)m.position.copy(target);else m.position.lerp(target,1-Math.exp(-10*dt));moving=true;}
  m.material.emissive.setHex(m.userData.bx_id===selected?0x304021:0);
  m.material.emissiveIntensity=.3;
 }
 updatePieceCard();return moving;
}
async function init(){
 try{
  const [manifest,descriptions]=await Promise.all([fetch('./assets/manifest.json').then(r=>r.json()),fetch('./anatomy.json').then(r=>r.json())]);
  const dictionary=new Map(descriptions.map(r=>[r.en.toLowerCase(),r]));
  for(const r of manifest.nodes){r.info=dictionary.get(r.label.toLowerCase());records.set(r.id,r);}
  const chapters=brainChapters(manifest.nodes);chapter=chapters.find(c=>c.id===query.get('chapter'))||chapters[0];
  family=chapter.families.some(f=>f.key===query.get('family'))?query.get('family'):'';
  const requested=query.has('part')?Number(query.get('part')):null;
  if(chapter.byPart.has(requested)){selected=requested;family=chapter.byPart.get(requested).family;}
  const vp=$('#benchViewport'),scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(36,vp.clientWidth/vp.clientHeight,.005,100);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',precision:'highp'});
  vp.appendChild(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
  scene.add(new THREE.HemisphereLight(0xf2ebe1,0x3c4541,.9));
  const key=new THREE.DirectionalLight(0xffe9dc,2.1);key.position.set(-6,10,8);scene.add(key,key.target);
  const fill=new THREE.DirectionalLight(0xd4e5e1,.65);fill.position.set(4,1,-3);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xc8d7b9,.8);rim.position.set(-4,2,-4);scene.add(rim);
  const draco=new DRACOLoader();draco.setDecoderPath('./assets/draco/');
  const loader=new GLTFLoader();loader.setDRACOLoader(draco);
  const gltf=await loader.loadAsync('./assets/brain.glb');
  const subset=new Map(chapter.ids.map(id=>[id,records.get(id)]));
  ({meshes,bounds}=registeredBrainMeshes(gltf.scene,subset,r=>chapter.byPart.get(r.id).color));
  draco.dispose();scene.add(...meshes);for(const m of meshes)m.castShadow=m.receiveShadow=true;
  // Release decoded source buffers only after making the full-fidelity copies.
  gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const mat of [o.material].flat())mat.dispose();}});
  graphics=createBrainGraphics({renderer,camera,scene,controls,viewport:vp,keyLight:key,meshes,update:animate,quality});
  graphics.setFoldLight(true);
  applyScope();localize();fit();$('#benchLoading').hidden=true;
  const cardObserver=()=>updatePieceCard();controls.addEventListener('change',cardObserver);
  for(const m of meshes){const ghost=new THREE.Mesh(m.geometry,new THREE.MeshBasicMaterial({color:0xbddfa7,wireframe:true,transparent:true,opacity:.22,depthWrite:false}));ghost.userData.bx_id=m.userData.bx_id;ghost.visible=false;scene.add(ghost);ghosts.push(ghost);}
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const hit=e=>{const b=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);scene.updateMatrixWorld(true);camera.updateMatrixWorld();raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(meshes.filter(m=>m.visible),false)[0];};
  dragController=mountSpecimenDrag({canvas:renderer.domElement,camera,controls,meshes,bounds,offsets:manualOffsets,baseShift,pick:hit,onSelect:selectPart,onChange:()=>{lastDrop='';$('#benchTip').hidden=true;graphics.invalidateShadows();},onDrop:(id,kind)=>{lastDrop=kind;graphics.invalidate();}});
  renderer.domElement.addEventListener('click',e=>{if(!dragController.enabled){const m=hit(e)?.object;if(m)selectPart(m.userData.bx_id);}});
  renderer.domElement.addEventListener('pointermove',e=>{
   const tip=$('#benchTip');if(e.buttons){tip.hidden=true;return;}
   const m=hit(e)?.object;tip.hidden=!m||m.userData.bx_id===selected;renderer.domElement.style.cursor=m&&dragController.enabled?'grab':'';
   if(m){tip.textContent=name(m.userData.bx_id);const b=vp.getBoundingClientRect();tip.style.left=Math.max(5,Math.min(b.width-240,e.clientX-b.left+14))+'px';tip.style.top=Math.max(5,e.clientY-b.top-40)+'px';}
  });
  renderer.domElement.addEventListener('pointerleave',()=>$('#benchTip').hidden=true);
  function moveMode(value){dragController.setEnabled(value);$('#pieceMove').setAttribute('aria-pressed',String(value));$('#pieceRotate').setAttribute('aria-pressed',String(!value));}
  $('#pieceMove').onclick=()=>moveMode(true);$('#pieceRotate').onclick=()=>moveMode(false);
  $('#pieceHome').onclick=returnHome;
  $('#piecesReset').onclick=()=>{manualOffsets.clear();lastDrop='';graphics.invalidateShadows();fit();};
  teacherClass=createTeacherClass({lang:()=>lang,selected:()=>selected});
  $('#familyList').onclick=e=>{const b=e.target.closest('[data-family]');if(b)changeFamily(b.dataset.family);};
  $('#partList').onclick=e=>{const b=e.target.closest('[data-part]');if(b)selectPart(Number(b.dataset.part));};
  $('#findPart').oninput=e=>{search=e.target.value;renderList();};
  $('#benchSpread').oninput=e=>{manualOffsets.clear();lastDrop='';spread=Number(e.target.value)/100;refreshStatus();graphics.invalidateShadows();fit();};
  document.querySelectorAll('[data-spread]').forEach(b=>b.onclick=()=>{ $('#benchSpread').value=b.dataset.spread;$('#benchSpread').oninput({target:$('#benchSpread')});});
  $('#benchFit').onclick=()=>fit();
  $('#benchPlus').onclick=()=>{camera.position.sub(controls.target).multiplyScalar(.8).add(controls.target);controls.update();graphics.invalidate();};
  $('#benchMinus').onclick=()=>{camera.position.sub(controls.target).multiplyScalar(1.25).add(controls.target);controls.update();graphics.invalidate();};
  $('#benchQuality').onchange=e=>{quality=e.target.value;store.set('brain-quality',quality);graphics.setQuality(quality);};
  $('#benchLight').onchange=e=>graphics.setFoldLight(e.target.checked);
  $('#benchLang').onclick=()=>{lang=lang==='fa'?'en':'fa';store.set('neuro-lang',lang);localize();};
  $('#benchNote').oninput=e=>{$('#noteStatus').textContent=store.set(noteKey(),e.target.value)?tr('ذخیره شد · فقط در همین مرورگر','Saved · in this browser only'):tr('ذخیره انجام نشد؛ متن را کپی کنید.','Could not save; copy your text.');};
  let lastAspect=camera.aspect;
  const benchResize=new ResizeObserver(()=>{
   const rect=vp.getBoundingClientRect(),aspect=rect.width/rect.height;
   if(!Number.isFinite(aspect)||Math.abs(aspect-lastAspect)<.001)return;
   lastAspect=aspect;camera.aspect=aspect;camera.updateProjectionMatrix();applyScope();fit();
  });
  benchResize.observe(vp);
  window.brainBench={manualOffsets,dragController,returnHome,chapter,meshes,bounds,renderer,camera,controls,graphics,selectPart,changeFamily,fit,get spread(){return spread;},get family(){return family;},get selected(){return selected;}};
 }catch(error){console.error(error);$('#benchLoading').innerHTML='<b>'+tr('مدل آماده نشد.','The specimen could not load.')+'</b><button onclick="location.reload()">'+tr('تلاش دوباره','Retry')+'</button>';}
}
init();
