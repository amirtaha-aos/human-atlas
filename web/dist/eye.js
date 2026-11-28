import * as THREE from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {makeRetina,makeCornea,makeCells,prepareParts} from './eye-micro-model.js?v=20261028b';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f\u200e]/g,' ').replace(/\s+/g,' ').trim();
const state={lang:localStorage.getItem('neuro-lang')==='en'?'en':'fa',tab:'explore',group:'all',level:'all',query:'',selected:null,view:'section',explode:0,opacity:1,hidden:new Set(),detached:new Set(),isolate:false,quiz:false,revealed:false,study:0,auto:false};
const tr=(fa,en)=>state.lang==='fa'?fa:en;
const field=(o,k)=>o[k+(state.lang==='fa'?'Fa':'En')];
let data,topics=[],sources=new Map(),byId=new Map(),scene,camera,renderer,controls,reference,roots={},parts=[],referenceParts=[],observer;
let referenceStatus='loading',referenceProgress=0;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),clip=new THREE.Plane(new THREE.Vector3(-1,0,0),0);
const config={
  retina:['شبکیه','Retina',0xbc8d79],fovea:['فووآ','Fovea',0xc49a59],macula:['ماکولا','Macula',0xc5a066],
  'optic-disc':['دیسک بینایی','Optic disc',0xe0bda3],'palpebral-upper':['ملتحمهٔ پلکی فوقانی','Upper palpebral conjunctiva',0xc6978c],
  'palpebral-lower':['ملتحمهٔ پلکی تحتانی','Lower palpebral conjunctiva',0xc6978c],vitreous:['زجاجیه','Vitreous',0xb0c2bc],
  cornea:['قرنیه','Cornea',0xc9ded6],conjunctiva:['ملتحمهٔ کره‌ای','Bulbar conjunctiva',0xd6bfb1],iris:['عنبیه','Iris',0x9a713c],
  trabecular:['شبکهٔ ترابکولار','Trabecular meshwork',0x9caa88],'ciliary-body':['جسم مژگانی','Ciliary body',0x7d5144],
  'ciliary-muscle':['عضلهٔ مژگانی','Ciliary muscle',0xa1614c],aqueous:['زلالیه','Aqueous humor',0xc6e2da],schlemm:['کانال اشلم','Schlemm canal',0xb29c72],
  lens:['عدسی','Lens',0xd5cdb1],limbus:['لیمبوس','Limbus',0xc1b69a],'ora-serrata':['اورا سراتا','Ora serrata',0xab8062],
  zonules:['رشته‌های زنولی','Zonular fibers',0xd4d1b2],'ciliary-processes':['زوائد مژگانی','Ciliary processes',0x98604f],pupil:['مردمک؛ دهانه','Pupil; aperture',0x171b16],
  choroid:['مشیمیه','Choroid',0x765047],sclera:['صلبیه','Sclera',0xe5dbca]
};
const nameToKey={retina:'retina',fovea:'fovea',macula_lutea:'macula',optic_disc:'optic-disc',palpebral_conjunctiva_of_upper_eyelid:'palpebral-upper',palpebral_conjunctiva_of_lower_eyelid:'palpebral-lower',vitreous_humor:'vitreous',cornea:'cornea',bulbar_conjunctiva:'conjunctiva',iris:'iris',trabecular_meshwork:'trabecular',ciliary_body:'ciliary-body',ciliary_muscle:'ciliary-muscle',aqueous_humor:'aqueous',schlemms_canal:'schlemm',lens:'lens',corneo_scleral_junction:'limbus',ora_serrata_of_retina:'ora-serrata',suspensory_ligament_of_lens:'zonules',ciliary_processes:'ciliary-processes',pupil:'pupil',optic_choroid:'choroid',sclera:'sclera'};
const views=[['section','مقطع چشم','Eye section'],['whole','چشم کامل','Whole eye'],['anterior','بخش قدامی','Anterior segment'],['fundus','قطب خلفی','Posterior pole'],['retina','لایه‌های شبکیه','Retinal layers'],['cornea','لایه‌های قرنیه','Corneal layers'],['cells','سلول‌های شبکیه','Retinal cells']];
const microViews=new Set(['retina','cornea','cells']);
const anteriorKeys=new Set(['cornea','iris','trabecular','ciliary-body','ciliary-muscle','aqueous','schlemm','lens','limbus','zonules','ciliary-processes','pupil']);
const fundusKeys=new Set(['retina','fovea','macula','optic-disc','choroid','ora-serrata']);
const activeRoot=()=>microViews.has(state.view)?roots[state.view]:reference;
const activeParts=()=>parts.filter(m=>m.userData.view===(microViews.has(state.view)?state.view:'reference'));
const keyParts=key=>key?parts.filter(m=>m.userData.eyeKey===key).sort((a,b)=>(a.userData.view===state.view||a.userData.view==='reference'&&!microViews.has(state.view)?-1:0)-(b.userData.view===state.view||b.userData.view==='reference'&&!microViews.has(state.view)?-1:0)):[];
function topicForKey(key){return topics.find(t=>t.geometryKey===key);}
function keyName(key){const t=topicForKey(key);return t?(state.lang==='fa'?t.fa:t.en):config[key]?.[state.lang==='fa'?0:1]||key;}
function ensureKeyView(key){
  const p=keyParts(key)[0];if(!p)return;
  if(p.userData.view!=='reference'){if(state.view!==p.userData.view)setView(p.userData.view,false);}
  else if(microViews.has(state.view)||(state.view==='anterior'&&!anteriorKeys.has(key))||(state.view==='fundus'&&!fundusKeys.has(key)))setView('section',false);
}
function selected(){return byId.get(state.selected);}
function selectedParts(){return keyParts(selected()?.geometryKey);}
function choose(id,{locate=true}={}){
  const topic=byId.get(id);if(!topic)return;state.selected=id;state.isolate=false;
  if(locate&&keyParts(topic.geometryKey).length){ensureKeyView(topic.geometryKey);state.hidden.delete(topic.geometryKey);}
  const url=new URL(location.href);url.searchParams.set('topic',id);url.searchParams.delete('part');history.replaceState(null,'',url);
  renderList();renderDetail();applyScene();
}
function renderChrome(){
  document.documentElement.lang=state.lang;document.documentElement.dir=state.lang==='fa'?'rtl':'ltr';document.title=tr('چشم · اطلس تخصصی بدن','Eye · Detailed Human Atlas');
  $$('[data-fa]').forEach(el=>el.textContent=el.dataset[state.lang]);
  const labels={eyeSearch:['جست‌وجوی ساختمان، سلول یا عملکرد چشم','Search eye structures, cells or functions'],eyeGroup:['گروه آناتومیک چشم','Eye anatomy group'],eyeLevel:['سطح جزئیات','Detail level'],eyeExplode:['میزان تفکیک اجزا','Exploded view amount'],eyeOpacity:['شفافیت پوسته','Surface opacity'],eyeHome:['نمای کامل','Fit complete view'],eyeZoomIn:['بزرگ‌نمایی','Zoom in'],eyeZoomOut:['کوچک‌نمایی','Zoom out'],eyeSpin:['چرخش خودکار','Auto rotate'],eyeSave:['ذخیرهٔ تصویر','Save image'],eyeCloseAbout:['بستن','Close'],language:[state.lang==='fa'?'تغییر زبان به انگلیسی':'تغییر زبان به فارسی',state.lang==='en'?'Switch to Persian':'Switch to English']};
  for(const[id,pair]of Object.entries(labels)){const el=$('#'+id);el.setAttribute('aria-label',pair[state.lang==='fa'?0:1]);el.title=pair[state.lang==='fa'?0:1];}
  $('.eye-workspace').setAttribute('aria-label',tr('اطلس سه‌بعدی تخصصی چشم','Detailed interactive 3D eye atlas'));
  $('#eyeSearch').placeholder=tr(`جست‌وجو در ${topics.length} مبحث…`,`Search ${topics.length} topics…`);
  $('#eyeGroup').innerHTML=`<option value="all">${tr('همهٔ گروه‌ها','All groups')}</option>`+data.groups.map(g=>`<option value="${esc(g.id)}">${esc(state.lang==='fa'?g.fa:g.en)}</option>`).join('');$('#eyeGroup').value=state.group;
  $('#eyeLevel').innerHTML=[['all','همهٔ سطوح','All levels'],['gross','ساختمان کلان','Gross anatomy'],['histology','بافت‌شناسی','Histology'],['cell','سلولی','Cellular'],['geometry','دارای نمایش سه‌بعدی','With 3D geometry']].map(([v,fa,en])=>`<option value="${v}">${tr(fa,en)}</option>`).join('');$('#eyeLevel').value=state.level;
  $('#eyeStats').innerHTML=`<span><b>${topics.length}</b>${tr('مبحث مستند','SOURCED TOPICS')}</span><span><b>${data.groups.length}</b>${tr('گروه آناتومی','ANATOMY GROUPS')}</span><span><b>${referenceParts.length||23}</b>${tr('قطعهٔ مرجع','REFERENCE MESHES')}</span>`;
  $$('.eye-tabs button').forEach(b=>{b.setAttribute('aria-selected',b.dataset.tab===state.tab);b.tabIndex=b.dataset.tab===state.tab?0:-1;});
  $('#eyeList').setAttribute('aria-labelledby',state.tab+'Tab');
  $('#eyeViewModes').innerHTML=views.map(([id,fa,en])=>`<button data-eye-view="${id}" aria-pressed="${id===state.view}">${tr(fa,en)}</button>`).join('');
  renderViewLabels();renderList();renderDetail();renderSources();$('#eyeTooltip').hidden=true;
}
function filtered(){const q=norm(state.query);return topics.filter(t=>(state.group==='all'||t.groupId===state.group)&&(state.level==='all'||(state.level==='geometry'?Boolean(t.geometryKey):t.level===state.level))&&(!q||t.search.includes(q)));}
function renderList(){
  const rows=filtered();$('#eyeResultCount').textContent=tr(`${rows.length} مبحث · قابل جست‌وجو در هر دو زبان`,`${rows.length} topics · search either language`);
  $('#eyeSearch').hidden=state.tab==='layers';$('.eye-filters').hidden=state.tab==='layers';
  if(state.tab==='layers'){
    const keys=[...new Set(activeParts().map(p=>p.userData.eyeKey))];
    $('#eyeList').innerHTML=`<p class="eye-empty">${tr('لایه‌های همین نما را پنهان یا آشکار کنید.','Show or hide the layers of this view.')}</p>`+keys.map(key=>`<label class="eye-layer-row"><input type="checkbox" data-layer="${esc(key)}" ${state.hidden.has(key)?'':'checked'}><button data-key="${esc(key)}">${esc(keyName(key))}</button></label>`).join('');return;
  }
  if(state.tab==='learn'){renderLearn(rows);return;}
  $('#eyeList').innerHTML=data.groups.filter(g=>rows.some(t=>t.groupId===g.id)).map(g=>{
    const members=rows.filter(t=>t.groupId===g.id);return `<details class="eye-topic-group" open><summary>${esc(state.lang==='fa'?g.fa:g.en)}<span>${members.length}</span></summary>${members.map(t=>{
      const kind=keyParts(t.geometryKey)[0]?.userData.kind||(config[t.geometryKey]?'reference':undefined);return `<button class="eye-topic" data-topic="${esc(t.id)}" data-selected="${t.id===state.selected}" ${t.id===state.selected?'aria-current="true"':''}><span><b>${esc(state.lang==='fa'?t.fa:t.en)}</b><small dir="auto">${esc(state.lang==='fa'?t.en:t.fa)}</small></span><em class="${kind?'':'eye-text-tag'}">${kind==='reference'?tr('مرجع','REF'):kind?tr('شماتیک','SCHEM'):tr('متن','TEXT')}</em></button>`;}).join('')}</details>`;
  }).join('')||`<p class="eye-empty">${tr('نتیجه‌ای پیدا نشد. نام فارسی، انگلیسی یا یک گروه دیگر را امتحان کنید.','No match. Try another name or group in either language.')}</p>`;
}
function renderLearn(rows){
  if(!rows.length){$('#eyeList').innerHTML=`<p class="eye-empty">${tr('برای این فیلتر موضوعی نیست.','No topics match these filters.')}</p>`;return;}
  state.study=Math.max(0,Math.min(state.study,rows.length-1));const t=rows[state.study];
  $('#eyeList').innerHTML=`<div class="eye-study"><label>${tr('موضوع مطالعه','Study topic')}<select id="eyeStudyTopic">${rows.map((r,i)=>`<option value="${i}" ${i===state.study?'selected':''}>${esc(state.lang==='fa'?r.fa:r.en)}</option>`).join('')}</select></label><p class="eye-study-count">${state.study+1} / ${rows.length}</p><h3>${esc(state.lang==='fa'?t.fa:t.en)}</h3><div class="latin" dir="auto">${esc(state.lang==='fa'?t.en:t.fa)}</div>${state.quiz&&!state.revealed?`<p>${tr('این ساختار کجاست و چه نقشی دارد؟','Where is this structure and what does it do?')}</p><button data-study="reveal">${tr('نمایش پاسخ','Reveal answer')}</button>`:`<p>${esc(field(t,'description'))}</p><p>${esc(field(t,'function'))}</p><button data-topic="${esc(t.id)}">${tr('بازکردن مدخل و منابع','Open entry & sources')}</button>`}<div class="eye-study-actions"><button data-study="previous" ${state.study===0?'disabled':''}>${tr('قبلی','Previous')}</button><button data-study="next" ${state.study===rows.length-1?'disabled':''}>${tr('بعدی','Next')}</button><button data-study="quiz" aria-pressed="${state.quiz}">${tr('خودآزمایی','Self-test')}</button></div></div>`;
}
function renderDetail(){
  const t=selected();if(!t){$('#eyeDetail').innerHTML=`<div class="eye-detail-tags"><span>${tr('ساختمان چشم + ریزآناتومی','EYE STRUCTURE + MICROANATOMY')}</span></div><h2>${tr('از سطح چشم تا پیام عصبی.','From ocular surface to neural signal.')}</h2><p>${tr('یک جزء را از مدل یا فهرست انتخاب کنید. نماهای شبکیه و قرنیه، لایه‌های میکروسکوپی را با ضخامت بزرگ‌نمایی‌شده باز می‌کنند.','Select a part on the model or in the library. Retinal and corneal views unfold microscopic layers with exaggerated thickness.')}</p><p>${tr('مدل HRA ساختمان چشم چپ را نشان می‌دهد. مدل چشم در بدن برای ارتباط با عضلات و اعصاب پیرامونی در دسترس است.','The HRA reference shows a left eye. The body-eye model remains available for its relationships with surrounding muscles and nerves.')}</p><button data-key="cornea">${tr('شروع از قرنیه ↗','Start with the cornea ↗')}</button>`;return;}
  const geometry=selectedParts(),kind=geometry[0]?.userData.kind||(config[t.geometryKey]?'reference':undefined),group=data.groups.find(g=>g.id===t.groupId),children=topics.filter(x=>x.parentId===t.id),parent=byId.get(t.parentId);
  $('#eyeDetail').innerHTML=`<div class="eye-detail-tags"><span>${esc(state.lang==='fa'?group.fa:group.en)}</span><span>${tr({gross:'ساختمان کلان',histology:'بافت‌شناسی',cell:'سلولی'}[t.level]||'آناتومی',{gross:'Gross anatomy',histology:'Histology',cell:'Cellular'}[t.level]||'Anatomy')}</span></div><h2>${esc(state.lang==='fa'?t.fa:t.en)}</h2><div class="latin" dir="auto">${esc(state.lang==='fa'?t.en:t.fa)}</div>${parent?`<button class="eye-child-link" data-topic="${esc(parent.id)}">${tr('بخشی از: ','Part of: ')}${esc(state.lang==='fa'?parent.fa:parent.en)}</button>`:''}<h3>${tr('ساختمان و جایگاه','STRUCTURE & LOCATION')}</h3><p>${esc(field(t,'description'))}</p><h3>${tr('نقش و عملکرد','ROLE & FUNCTION')}</h3><p>${esc(field(t,'function'))}</p>${kind?`<p class="mesh-source">${kind==='reference'?tr('هندسهٔ مستقل در مدل مرجع HRA؛ رنگ‌گذاری این اطلس.','Independent geometry in the HRA reference model; recolored in this atlas.'):tr('نمایش شماتیک آموزشی؛ اندازه‌ها و فاصله‌ها بزرگ‌نمایی شده‌اند.','Schematic teaching geometry; sizes and separations are magnified.')}</p>`:`<p class="eye-no-geometry">${tr('این مدخل علمی، مدل مستقل در این نسخه ندارد؛ دکمه‌های جداسازی برای آن غیرفعال‌اند.','This scientific entry has no independent geometry in this version; disassembly actions are disabled.')}</p>`}${kind==='reference'&&!geometry.length?`<p class="eye-no-geometry">${tr('کنترل‌های این قطعه پس از بارگذاری مدل مرجع فعال می‌شوند.','Controls for this part become available when the reference model finishes loading.')}</p>`:''}<div class="eye-detail-actions"><button data-action="detach" ${!geometry.length?'disabled':''}>${state.detached.has(t.geometryKey)?tr('اتصال دوباره','Reattach'):tr('جداکردن','Detach')}</button><button data-action="isolate" ${!geometry.length?'disabled':''}>${state.isolate?tr('نمایش اطراف','Show context'):tr('نمایش تنها','Isolate')}</button><button data-action="focus" ${!geometry.length?'disabled':''}>${tr('پیداکردن در نما','Locate in view')}</button><button data-action="hide" ${!geometry.length?'disabled':''}>${state.hidden.has(t.geometryKey)?tr('آشکارکردن','Show'):tr('پنهان‌کردن','Hide')}</button></div>${children.length?`<h3>${tr('اجزای مرتبط','COMPONENTS')}</h3>${children.map(c=>`<button class="eye-child-link" data-topic="${esc(c.id)}">${esc(state.lang==='fa'?c.fa:c.en)}</button>`).join('')}`:''}<h3>${tr('منابع این مدخل','ENTRY REFERENCES')}</h3><div class="eye-sources-small">${t.sourceIds.map(id=>sources.get(id)).filter(Boolean).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)} ↗</a>`).join('')}</div>`;
}
function renderSources(){
  $('#eyeCoverage').innerHTML=`<p>${tr(`این نسخه ${topics.length} مدخل آموزشی در ${data.groups.length} گروه دارد. تعداد مدخل‌ها شامل بافت‌ها، سلول‌ها، فضاها و مسیرهاست؛ به معنی همین تعداد قطعهٔ هندسی مستقل نیست.`,`This edition has ${topics.length} educational entries in ${data.groups.length} groups. Entries include tissues, cells, spaces and pathways; this is not a count of independent geometric parts.`)}</p><p>${tr('هندسهٔ چشم: Human Reference Atlas، مدل چشم چپ مرد، نسخهٔ ۱٫۳، با مجوز CC BY 4.0. مدل مرجع ۲۳ جزء دارد. نماهای لایه‌ای و سلولی در این سایت به‌صورت شماتیک ساخته شده‌اند و دادهٔ میکروسکوپی اندازه‌گیری‌شده نیستند.','Eye geometry: Human Reference Atlas, male left eye v1.3, CC BY 4.0. The reference contains 23 components. Layer and cell diagrams were created for this site and are not measured microscopy data.')}</p><a href="assets/eye/ATTRIBUTION.md" target="_blank">${tr('مشخصات مدل، انتساب و تغییرات ↗','Model provenance, attribution & changes ↗')}</a><p>${tr('این مرجع آموزشی، ادعای پوشش تمام زیرنوع‌های مولکولی سلول‌ها یا همهٔ تفاوت‌های فردی ندارد. ترجمه‌ها و توضیحات، جایگزین اطلس بالینی بازبینی‌شده نیستند.','This educational reference does not claim every molecular cell subtype or all individual variation. Translations and descriptions do not replace a clinically reviewed atlas.')}</p>`;
  $('#eyeSources').innerHTML=data.sources.map(s=>`<div class="eye-source"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)} ↗</a><small dir="ltr">${esc(new URL(s.url).hostname)}</small></div>`).join('');
}
function renderViewLabels(){
  $$('.eye-view-modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.eyeView===state.view)));
  $$('.eye-tabs button').forEach(b=>{b.style.backgroundColor=b.dataset.tab===state.tab?'#354331':'transparent';b.style.color=b.dataset.tab===state.tab?'#f2e2bf':'#d6ded3';b.style.webkitAppearance='none';});
  const micro=microViews.has(state.view),view=views.find(v=>v[0]===state.view);
  $('#eyeViewTitle').textContent=view[state.lang==='fa'?1:2];
  $('#eyeModelKind').textContent=micro?tr('ریزآناتومی / نمایش آموزشی','MICROANATOMY / TEACHING DIAGRAM'):tr('HRA / مدل مرجع چشم چپ','HRA / LEFT EYE REFERENCE');
  $('#eyeModelNote').textContent=micro?tr('ضخامت، اندازهٔ سلول و فاصله‌ها برای مطالعه بزرگ‌نمایی شده‌اند.','Layer thickness, cell sizes and spacing are exaggerated for study.'):tr('ساختمان مرجع آناتومیک · رنگ بافت بازسازی شده است.','Reference anatomical structure · tissue colors reconstructed.');
  const keys=[...new Set(activeParts().filter(m=>m.visible).map(m=>m.userData.eyeKey))];$('#eyeVisible').textContent=tr(`${keys.length} جزء در نما`,`${keys.length} components in view`);
  $('#eyeLegend').innerHTML=micro?keys.filter(k=>state.view!=='retina'||['retinal-ilm','retinal-gcl','retinal-inl','photoreceptors','rpe'].includes(k)).map(key=>{const p=keyParts(key)[0];return `<button data-key="${esc(key)}"><i style="background:#${p.material.color.getHexString()}"></i>${esc(keyName(key))}</button>`;}).join(''):'';
  renderLoading();
}
function renderLoading(){
  const waiting=referenceStatus!=='ready'&&!microViews.has(state.view),loading=$('#eyeLoading');
  loading.hidden=!waiting;$('#eyeMain').setAttribute('aria-busy',String(waiting&&referenceStatus==='loading'));
  if(!waiting)return;
  loading.innerHTML=referenceStatus==='error'?`<div class="eye-error"><b>${tr('بارگذاری مدل مرجع کامل نشد.','The reference model could not be loaded.')}</b><p>${tr('لایه‌ها، سلول‌ها و محتوای آموزشی همچنان در دسترس‌اند.','Layers, cells and study content remain available.')}</p><button data-load-eye>${tr('تلاش دوباره','Retry')}</button></div>`:`<div class="loader"></div><b>${tr('بارگذاری مدل مرجع چشم','Loading the eye reference model')} · ${referenceProgress}%</b><p>${tr('مدل دقیق ۲۲ مگابایت است؛ در این فاصله لایه‌ها و سلول‌ها را بررسی کنید.','The detailed model is 22 MB; explore layers and cells while it loads.')}</p>`;
  loading.insertAdjacentHTML('beforeend',`<button data-open-micro>${tr('ورود به لایه‌های شبکیه','Explore retinal layers')}</button>`);
}
function fit(){
  if(!camera||!activeRoot())return;const box=new THREE.Box3();activeParts().filter(p=>p.visible).forEach(p=>box.expandByObject(p));if(box.isEmpty())box.setFromObject(activeRoot());
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),distance=Math.max(size.x/Math.max(camera.aspect,.4),size.y,size.z)*2.7;
  const direction=microViews.has(state.view)?new THREE.Vector3(2.5,1.9,5):state.view==='whole'?new THREE.Vector3(.9,.4,6):new THREE.Vector3(3.6,1.4,5.2);
  controls.target.copy(center);camera.position.copy(center).add(direction.normalize().multiplyScalar(Math.max(distance,3)));camera.near=.01;camera.far=100;camera.updateProjectionMatrix();controls.update();draw();
}
function setView(id,repaint=true){
  state.view=id;state.isolate=false;state.explode=0;state.detached.clear();$('#eyeExplode').value=0;$('#eyeExplodeValue').textContent='0%';
  if(reference)reference.visible=!microViews.has(id);for(const[key,root]of Object.entries(roots))root.visible=id===key;
  applyScene();fit();if(repaint)renderChrome();
}
function applyScene(){
  if(!scene)return;const chosen=selected()?.geometryKey;
  for(const p of parts){const key=p.userData.eyeKey,isReference=p.userData.view==='reference';
    p.visible=!state.hidden.has(key)&&(!state.isolate||key===chosen)&&(!isReference||state.view!=='anterior'||anteriorKeys.has(key))&&(!isReference||state.view!=='fundus'||fundusKeys.has(key));
    p.position.copy(p.userData.basePosition);const offset=(state.explode/100)*(isReference?1.3:1)+(state.detached.has(key)?1.3:0);p.position.addScaledVector(p.userData.explode,offset);
    p.material.clippingPlanes=isReference&&state.view==='section'&&!state.isolate?[clip]:[];
    p.material.opacity=p.userData.baseOpacity*((isReference&&['sclera','cornea','conjunctiva','palpebral-upper','palpebral-lower'].includes(key))?state.opacity:1);
    p.material.transparent=p.material.opacity<1;p.material.depthWrite=p.material.opacity>.9;
    p.material.emissive.setHex(key===chosen?0x66502c:0);p.material.emissiveIntensity=key===chosen?.22:0;
  }
  renderViewLabels();draw();
}
function draw(){if(renderer&&scene&&camera)renderer.render(scene,camera);}
async function loadReference(){
  const gltf=await new GLTFLoader().loadAsync('./assets/eye/hra-eye.glb',event=>{const percent=Math.min(99,Math.floor(event.loaded/(event.total||22431104)*100));if(percent!==referenceProgress){referenceProgress=percent;renderLoading();}});reference=gltf.scene;reference.name='HRA-reference-eye';
  const bounds=new THREE.Box3().setFromObject(reference),center=bounds.getCenter(new THREE.Vector3()),scale=3.4/Math.max(...bounds.getSize(new THREE.Vector3()).toArray());
  reference.updateMatrixWorld(true);const raw=[];reference.traverse(p=>{if(p.isMesh)raw.push(p);});
  for(const mesh of raw){
    const rawName=mesh.name.replace(/^VH_M_/,'').replace(/_L(?:_\d+)?$/,'');const key=nameToKey[rawName];if(!key)continue;
    const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);geometry.translate(-center.x,-center.y,-center.z);geometry.scale(scale,scale,scale);if(!geometry.attributes.normal)geometry.computeVertexNormals();
    const transparent={cornea:.22,vitreous:.08,aqueous:.07,lens:.78,conjunctiva:.16,'palpebral-upper':.48,'palpebral-lower':.48};
    const copy=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:config[key][2],roughness:['cornea','lens'].includes(key)?.12:.5,metalness:0,side:THREE.DoubleSide,opacity:transparent[key]??1,transparent:key in transparent,depthWrite:!(key in transparent)}));
    copy.name=mesh.name;copy.userData.eyeKey=key;geometry.computeBoundingBox();const localCenter=geometry.boundingBox.getCenter(new THREE.Vector3());copy.userData.explode=localCenter.length()>.08?localCenter.clone().normalize():new THREE.Vector3(.2,.1,1);
    if(['sclera','choroid','retina','vitreous','conjunctiva'].includes(key))copy.userData.explode=new THREE.Vector3({sclera:-1.25,choroid:-.7,retina:-.1,vitreous:.4,conjunctiva:1.2}[key],0,0);
    copy.userData.view='reference';referenceParts.push(copy);
  }
  for(const mesh of raw){mesh.geometry.dispose();for(const material of [mesh.material].flat())material.dispose();}
  reference=new THREE.Group();referenceParts.forEach(p=>reference.add(p));scene.add(reference);parts.push(...prepareParts(reference,'reference'));
}
async function startReference(){
  referenceStatus='loading';referenceProgress=0;renderLoading();
  try{await loadReference();referenceStatus='ready';reference.visible=!microViews.has(state.view);applyScene();if(!microViews.has(state.view))fit();renderChrome();}
  catch(error){referenceStatus='error';console.error(error);renderLoading();}
}
function setupScene(){
  const vp=$('#eyeViewport');scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,vp.clientWidth/vp.clientHeight,.01,100);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(vp.clientWidth,vp.clientHeight);renderer.localClippingEnabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;vp.appendChild(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=.25;controls.maxDistance=20;controls.autoRotateSpeed=.5;controls.addEventListener('change',draw);
  scene.add(new THREE.HemisphereLight(0xfff2df,0x2c4738,2));for(const[col,intensity,pos]of [[0xffe3bd,3,[3,6,5]],[0xdde9e2,1.4,[-4,1,3]],[0xf2c6b0,1,[-2,3,-4]]]){const light=new THREE.DirectionalLight(col,intensity);light.position.set(...pos);scene.add(light);}
  roots={retina:makeRetina(),cornea:makeCornea(),cells:makeCells()};for(const[key,root]of Object.entries(roots)){scene.add(root);root.visible=false;const items=prepareParts(root,'schematic');items.forEach(p=>p.userData.view=key);parts.push(...items);}
  observer=new ResizeObserver(()=>{camera.aspect=vp.clientWidth/vp.clientHeight;camera.updateProjectionMatrix();renderer.setSize(vp.clientWidth,vp.clientHeight);draw();});observer.observe(vp);
  let down=null;const hit=e=>{const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(activeParts().filter(p=>p.visible&&p.material.opacity>.12),false).find(h=>!h.object.material.clippingPlanes.length||clip.distanceToPoint(h.point)>=0)?.object;};
  renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
  renderer.domElement.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){const mesh=hit(e),topic=mesh&&topicForKey(mesh.userData.eyeKey);if(topic)choose(topic.id);}down=null;});
  renderer.domElement.addEventListener('pointermove',e=>{const mesh=hit(e),tooltip=$('#eyeTooltip');if(!mesh||e.buttons){tooltip.hidden=true;return;}const key=mesh.userData.eyeKey,t=topicForKey(key),r=vp.getBoundingClientRect();tooltip.innerHTML=`<b>${esc(keyName(key))}</b><span>${esc(t?field(t,'function'):tr('جزئی از مدل مرجع چشم.','A component of the eye reference model.'))}</span>`;tooltip.style.left=Math.max(8,Math.min(e.clientX-r.left+14,r.width-255))+'px';tooltip.style.top=Math.max(8,Math.min(e.clientY-r.top+14,r.height-130))+'px';tooltip.hidden=false;});
  renderer.domElement.addEventListener('pointerleave',()=>$('#eyeTooltip').hidden=true);
  let last=performance.now();function animate(time){requestAnimationFrame(animate);if(document.hidden||!state.auto)return;const dt=Math.min((time-last)/1000,.1);last=time;controls.autoRotate=true;controls.update(dt);draw();}requestAnimationFrame(animate);
}
function handlers(){
  $('#language').onclick=()=>{state.lang=state.lang==='fa'?'en':'fa';localStorage.setItem('neuro-lang',state.lang);renderChrome();};
  $('#eyeSearch').oninput=e=>{state.query=e.target.value;state.study=0;state.revealed=false;renderList();};
  $('#eyeGroup').onchange=e=>{state.group=e.target.value;state.study=0;renderList();};$('#eyeLevel').onchange=e=>{state.level=e.target.value;state.study=0;renderList();};
  $('.eye-tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;state.tab=b.dataset.tab;renderChrome();};
  $('.eye-tabs').onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=['explore','layers','learn'],index=tabs.indexOf(state.tab),direction=(e.key==='ArrowRight'?1:-1)*(state.lang==='fa'?-1:1);state.tab=e.key==='Home'?'explore':e.key==='End'?'learn':tabs[(index+direction+3)%3];renderChrome();$('#'+state.tab+'Tab').focus();};
  $('#eyeViewModes').onclick=e=>{const b=e.target.closest('[data-eye-view]');if(b)setView(b.dataset.eyeView);};
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-micro]')){setView('retina');return;}
    if(e.target.closest('[data-load-eye]')&&referenceStatus==='error'){startReference();return;}
    const topic=e.target.closest('[data-topic]');if(topic){choose(topic.dataset.topic);return;}
    const key=e.target.closest('[data-key]');if(key){const t=topicForKey(key.dataset.key);if(t)choose(t.id);return;}
    const action=e.target.closest('[data-action]');if(action&&selectedParts().length){const key=selected().geometryKey;ensureKeyView(key);switch(action.dataset.action){case'detach':state.detached.has(key)?state.detached.delete(key):state.detached.add(key);break;case'isolate':state.isolate=!state.isolate;break;case'hide':state.hidden.has(key)?state.hidden.delete(key):state.hidden.add(key);break;case'focus':state.hidden.delete(key);state.isolate=true;break;}applyScene();if(['focus','isolate'].includes(action.dataset.action))fit();renderDetail();renderList();return;}
    const study=e.target.closest('[data-study]');if(study){const act=study.dataset.study;if(act==='previous')state.study--;if(act==='next')state.study++;if(act==='quiz')state.quiz=!state.quiz;state.revealed=act==='reveal';renderList();}
  });
  $('#eyeList').onchange=e=>{if(e.target.dataset.layer){const key=e.target.dataset.layer;e.target.checked?state.hidden.delete(key):state.hidden.add(key);applyScene();renderDetail();}if(e.target.id==='eyeStudyTopic'){state.study=Number(e.target.value);state.revealed=false;renderList();}};
  $('#eyeExplode').oninput=e=>{state.explode=Number(e.target.value);$('#eyeExplodeValue').textContent=state.explode+'%';applyScene();};$('#eyeOpacity').oninput=e=>{state.opacity=Number(e.target.value)/100;$('#eyeOpacityValue').textContent=e.target.value+'%';applyScene();};
  $('#eyeHome').onclick=fit;$('#eyeZoomIn').onclick=()=>{camera.position.lerp(controls.target,.18);controls.update();draw();};$('#eyeZoomOut').onclick=()=>{camera.position.sub(controls.target).multiplyScalar(1.2).add(controls.target);controls.update();draw();};
  $('#eyeSpin').onclick=()=>{state.auto=!state.auto;controls.autoRotate=state.auto;$('#eyeSpin').setAttribute('aria-pressed',state.auto);};
  $('#eyeSave').onclick=()=>{draw();const a=document.createElement('a');a.download='human-atlas-eye-'+state.view+'.png';a.href=renderer.domElement.toDataURL('image/png');a.click();};
  $('#resetAll').onclick=()=>{state.hidden.clear();state.detached.clear();state.isolate=false;state.opacity=1;state.selected=null;state.query='';state.group='all';state.level='all';state.auto=false;controls.autoRotate=false;$('#eyeSearch').value='';$('#eyeOpacity').value=100;$('#eyeOpacityValue').textContent='100%';const url=new URL(location.href);url.searchParams.delete('topic');history.replaceState(null,'',url);setView('section');};
  $('#aboutBtn').onclick=()=>$('#eyeAbout').showModal();$('#eyeCloseAbout').onclick=()=>$('#eyeAbout').close();
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();state.tab='explore';renderChrome();$('#eyeSearch').focus();}if(e.key==='Escape')$('#eyeTooltip').hidden=true;});
  window.addEventListener('pageshow',()=>{state.lang=localStorage.getItem('neuro-lang')==='en'?'en':'fa';if(data)renderChrome();});
}
async function init(){
  try{
    const res=await fetch('./eye-anatomy.json?v=20261028b');if(!res.ok)throw Error('Eye content unavailable');data=await res.json();sources=new Map(data.sources.map(s=>[s.id,s]));
    topics=data.groups.flatMap(g=>g.topics.map(t=>({...t,groupId:g.id,search:norm([t.fa,t.en,t.descriptionFa,t.descriptionEn,t.functionFa,t.functionEn,...(t.aliases||[])].join(' '))})));byId=new Map(topics.map(t=>[t.id,t]));
    setupScene();handlers();renderChrome();setView('section');
    const entry=new URLSearchParams(location.search).get('topic');if(byId.has(entry))choose(entry);
    await startReference();
  }catch(error){console.error(error);$('#eyeLoading').innerHTML=`<div class="eye-error"><b>${tr('بارگذاری اطلس چشم کامل نشد.','The eye atlas could not be loaded.')}</b><p>${tr('می‌توانید دوباره تلاش کنید یا مدل چشم در بدن را باز کنید.','Retry or open the eye model in the body atlas.')}</p><button onclick="location.reload()">${tr('تلاش دوباره','Retry')}</button><a href="organ.html?organ=eye&view=reference">${tr('مدل چشم در بدن ↗','Eye in body atlas ↗')}</a></div>`;$('#eyeMain').setAttribute('aria-busy','false');}
}
init();
