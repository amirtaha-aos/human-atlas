import {localizeChrome, readLanguage} from './atlas-i18n.js?v=20261027g';
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';
import {resolveAnatomyRecord, registeredGeometry} from './body-model.js';
import {scopeFromQuery, destinationForRecord, organDestination, flattenComposition} from './organ-navigation.js?v=20261027g';
import {tissueTemplate} from './tissue-anatomy.js?v=20261027g';
import {mountAtlasControls} from './atlas-controls.js?v=20261027g';
import {bodyPresets, sideMatches, resolvedSide} from './atlas-presets.js?v=20261027g';
let atlasControls=null;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const tr=(fa,en)=>state.lang==='fa'?fa:en;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s??'').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f]/g,' ').replace(/\s+/g,' ').trim();
const routeQuery=new URLSearchParams(location.search);
let catalog={organs:[],recordToOrgan:{}}, scope=null;
const state={viewFilter:null,cinematic:null,library:'organs',composition:null,detailFilter:'all',groupIds:null,lang:readLanguage(),selected:null,hover:null,region:'all',category:'all',side:'all',query:'',explode:0,opacity:1,isolate:false,auto:false,hidden:new Set(),detached:new Set(),enabled:new Set(),limit:160};
const regionNames={all:['کل بدن','Whole body'],head:['سر و گردن','Head & neck'],thorax:['قفسهٔ سینه','Thorax'],abdomen:['شکم','Abdomen'],pelvis:['لگن','Pelvis'],upper:['اندام فوقانی','Upper limb'],lower:['اندام تحتانی','Lower limb']};
const defaultColors={skeletal:'#ded4ba',muscular:'#a75049',cardiovascular:'#a75149',visceral:'#ac7970',joints:'#d4c9b1',skeleton:'#ded4ba',bones:'#ded4ba',muscles:'#a75049',organs:'#ac7970',arteries:'#a34e45',veins:'#747a90',vessels:'#a75149',nerves:'#dccca6',nervous:'#d7c4a6',connective:'#d4c9b1',ligaments:'#d4c9b1',lymphatic:'#b1b68b',skin:'#c09a80'};
let manifest,records=[],systems=[],byId=new Map(),grouped=new Map(),systemMap=new Map(),textMap=new Map(),meshes=[],renderer,scene,camera,controls,raycaster,loader,draco,fullBox=new THREE.Box3(),targetBox=new THREE.Box3(),modelCenter=new THREE.Vector3(),scale=1,dirty=true,animations=0,pointerDown=null,lastRay=0,selectionVersion=0;
const requests=new Map(),loadedSystems=new Set();
function info(r){return r.info||{};}
function name(r){return state.lang==='fa'?(info(r).fa||r.fa||r.label):r.label;}
function sideName(s){return s==='left'?tr('چپ','Left'):s==='right'?tr('راست','Right'):tr('بدون برچسب سمت','Side unspecified');}
function sysName(s){return s?.[state.lang]||s?.en||s?.id||'';}
function currentBox(){return targetBox.isEmpty()?fullBox:targetBox;}
function description(r){const d=info(r);return state.lang==='fa'?(d.descriptionFa||d.description_fa||tr('ساختار مدل‌شده در دستگاه ','')+sysName(systemMap.get(r.system))):(d.descriptionEn||d.description_en||'A modeled structure in the '+sysName(systemMap.get(r.system))+'.');}
function func(r){const node=scope&&scope.kind!=='structure'&&flattenComposition(scope.tree).find(n=>n.directPartIds?.includes(r.id)&&(state.lang==='fa'?n.noteFa:n.noteEn));if(node)return state.lang==='fa'?node.noteFa:node.noteEn;const d=info(r);return state.lang==='fa'?(d.functionFa||d.function_fa||'توضیح اختصاصی عملکرد برای این قطعه موجود نیست. اسم اصلی برای مراجعه به منبع حفظ شده است.'):(d.functionEn||d.function_en||'A structure-specific functional description is not available. The original anatomical name is retained for reference.');}
function renderLanguage(){localizeChrome(state.lang,scope?'organ':'body');atlasControls?.refresh();document.documentElement.lang=state.lang;document.documentElement.dir=state.lang==='fa'?'rtl':'ltr';$$('[data-fa]').forEach(x=>x.textContent=x.dataset[state.lang]);$('#search').placeholder=tr('نام عضو، عضله، استخوان یا عصب…','Search organ, muscle, bone or nerve…');$('#category').innerHTML=`<option value="all">${tr('همهٔ دستگاه‌ها','All systems')}</option>`+availableSystems().map(s=>`<option value="${safe(s.id)}">${safe(sysName(s))}</option>`).join('');$('#category').value=state.category;$('#side').innerHTML=[['all',tr('هر دو سمت','Both sides')],['left',tr('چپ','Left')],['right',tr('راست','Right')],['median',tr('بدون برچسب سمت','Unspecified')]].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');$('#side').value=state.side;$('#regionTitle').textContent=regionNames[state.region][state.lang==='fa'?0:1];$('#regions').innerHTML=Object.entries(regionNames).map(([id,n])=>`<button data-region="${id}" class="${state.region===id?'active':''}">${n[state.lang==='fa'?0:1]}</button>`).join('');$('#modelCount').textContent=tr(`${records.length.toLocaleString('fa')} قطعهٔ بدن`,`${records.length.toLocaleString()} body structures`);renderLayers();renderScope();renderList();renderDetail();renderCoverage();}
function renderLayers(){$('#layers').innerHTML=availableSystems().map(s=>`<label class="layer-row"><span><i class="system-dot" style="background:${s.color||defaultColors[s.id]||'#b6b2a0'}"></i>${safe(sysName(s))}<small class="system-count">${scope?activeRecords().filter(r=>r.system===s.id).length:s.count}</small></span><input type="checkbox" data-system="${safe(s.id)}" ${state.enabled.has(s.id)?'checked':''}></label>`).join('');}
function activeRecords(){return scope ? records.filter(r=>scope.members.has(r.id)) : records;}
function availableSystems(){return scope ? systems.filter(s=>scope.systems.includes(s.id)) : systems;}
function activateRecord(id){
  const record=byId.get(id);
  if(!record)return;
  if(!scope){location.href=destinationForRecord(record,catalog);return;}
  select(id);
}
function renderScope(){
  const tabs=$('#libraryTabs');
  tabs.innerHTML=(scope ? [['composition',tr('ترکیب عضو','Composition')],['structures',tr('قطعات سه‌بعدی','3D parts')]] : [['organs',tr('اعضا و نواحی','Organs & regions')],['structures',tr('تمام قطعات','All structures')]])
    .map(([key,label])=>`<button data-library="${key}" class="${state.library===key?'active':''}">${label}</button>`).join('');
  $('#libraryFilters').hidden=state.library!=='structures';
  $('#moreResults').hidden=true;
  const crumb=$('#atlasBreadcrumb');crumb.hidden=!scope;
  $('#wholeOrgan').hidden=!scope;$('#wholeOrgan').textContent=tr('↶ نمایش کامل این عضو','↶ Show the complete organ');
  if(!scope){document.title=tr('اطلس بدن انسان','Human Atlas');return;}
  document.body.classList.add('organ-page');
  const title=state.lang==='fa'?scope.fa:scope.en;
  document.title=title+tr(' · اطلس بدن',' · Human Atlas');
  crumb.innerHTML=`<a href="./">${tr('کل بدن','Whole body')}</a><span> / </span><span aria-current="page">${safe(title)}</span>`;
  $('#libraryTitle').textContent=title;
  $('.intro').textContent=tr('از عضو تا اجزای تشکیل‌دهنده','From organ to its components');
  $('#regionTitle').textContent=title;
  $('.viewer-top .section-eyebrow').textContent=tr('اطلس اختصاصی / اجزای تشکیل‌دهنده','ORGAN ATLAS / COMPOSITION');
  $('.specimen-sub').textContent=scope.en.toUpperCase();
  $('#regions').hidden=true;
  $('.hint').textContent=tr('کلیک: انتخاب جزء · بکشید: چرخش · اسکرول: زوم','Click a component · Drag to rotate · Scroll to zoom');
  $('#wholeOrgan').textContent=tr('↶ نمایش کامل این عضو','↶ Show the complete organ');
  $('#search').placeholder=tr('جست‌وجو در اجزای این عضو…','Search within this organ…');
  $('#modelCount').textContent=tr(`${scope.count.toLocaleString('fa')} قطعه در این صفحه`,`${scope.count} parts on this page`);
  $('.opacity-label span').textContent=tr('شفافیت پوستهٔ عضو','Organ surface opacity');
}
function renderList(){
  const q=normalize(state.query), list=$('#structureList');
  $('#libraryFilters').hidden=state.library!=='structures';
  if(state.library==='organs'&&!scope){
    const organs=[...catalog.organs].sort((a,b)=>(b.viewer==='brain')-(a.viewer==='brain')).filter(o=>(state.region==='all'||o.region===state.region)&&(!q||normalize(o.fa+' '+o.en).includes(q)));
    $('#resultCount').textContent=tr(`${organs.length} عضو و ناحیه`,`${organs.length} organs & regions`);
    list.innerHTML=organs.map(o=>`<a class="organ-card" href="${organDestination(o)}"><span class="organ-monogram">${o.viewer==='brain'?'◉':o.kind==='region'?'◇':'◎'}</span><span><b>${safe(state.lang==='fa'?o.fa:o.en)}</b><small dir="auto">${safe(state.lang==='fa'?o.en:o.fa)}</small><em>${o.viewer==='eye'?tr(`${o.referenceCount} جزء مرجع · ${o.topicCount} مبحث چشم`,`${o.referenceCount} reference parts · ${o.topicCount} eye topics`):o.viewer==='brain'?tr('۴۳۷ جزء · اطلس مغز','437 parts · Brain atlas'):tr(`${o.count} قطعهٔ سه‌بعدی`,`${o.count} 3D parts`)}${o.viewer!=='eye'&&o.tree?.length?tr(` · ${flattenComposition(o.tree).length} مبحث`,` · ${flattenComposition(o.tree).length} topics`):''}</em></span><span class="organ-arrow">↗</span></a>`).join('')||`<p class="empty">${tr('عضوی پیدا نشد؛ زبانهٔ تمام قطعات را امتحان کنید.','No organ found; try All structures.')}</p>`;
    $('#moreResults').hidden=true;return;
  }
  if(scope&&state.library==='composition'){
    $('#resultCount').textContent=tr('درخت اجزای تشکیل‌دهنده','ANATOMICAL COMPOSITION');
    const ownMatch=node=>(!q||normalize([node.fa,node.en,node.noteFa,node.noteEn].join(' ')).includes(q))&&(state.detailFilter==='all'||(state.detailFilter==='modeled'?node.partIds.length>0:node.partIds.length===0));
    const matches=node=>ownMatch(node)||(node.children||[]).some(matches);
    function item(node){
      if(!matches(node))return '';
      const children=node.children||[],modelCount=node.partIds.length;
      const button=`<button data-composition="${safe(node.id)}" class="composition-row ${state.composition===node.id?'active':''}"><span><b>${safe(state.lang==='fa'?node.fa:node.en)}</b><small dir="auto">${safe(state.lang==='fa'?node.en:node.fa)}</small></span><em class="${modelCount?'available':'text-only'}">${modelCount?tr(`${modelCount} قطعه`,`${modelCount} parts`):tr('بدون مدل جدا','No separate mesh')}</em></button>`;
      return children.length?`<details class="composition-branch" open><summary>${button}</summary><div class="composition-children">${children.map(item).join('')}</div></details>`:`<div class="composition-leaf">${button}</div>`;
    }
    list.innerHTML=scope.tree.length ? scope.tree.map(item).join('') : `<div class="composition-empty"><b>${tr('قطعات موجود در مدل','Available model components')}</b><p>${safe(state.lang==='fa'?scope.summaryFa:scope.summaryEn)}</p><button data-library="structures">${tr('مشاهدهٔ قطعات سه‌بعدی','Browse 3D parts')}</button></div>`;
    if(!list.innerHTML)list.innerHTML=`<p class="empty">${tr('نتیجه‌ای در ترکیب عضو پیدا نشد.','No match in this composition tree.')}</p>`;
    list.insertAdjacentHTML('afterbegin',`<div class="detail-filter" role="group" aria-label="${tr('فیلتر جزئیات','Detail filter')}">${[['all','همه','All'],['modeled','مدل‌دار','Modeled'],['micro','شرح بدون مدل','Without separate mesh']].map(([id,fa,en])=>`<button data-detail-filter="${id}" aria-pressed="${state.detailFilter===id}">${tr(fa,en)}</button>`).join('')}</div>`);
    $('#moreResults').hidden=true;return;
  }
  let rows=activeRecords().filter(r=>(!state.partsFilter||state.partsFilter.has(r.id))&&(state.category==='all'||r.system===state.category)&&sideMatches(r.side,state.side)&&(scope||state.region==='all'||r.region===state.region||state.query)&&(q===''||r.search.includes(q)));
  if(q)rows.sort((a,b)=>(normalize(name(b)).startsWith(q)?1:0)-(normalize(name(a)).startsWith(q)?1:0));
  $('#resultCount').textContent=tr(`${rows.length.toLocaleString('fa')} نتیجه`,`${rows.length.toLocaleString()} results`);
  list.innerHTML=rows.slice(0,state.limit).map(r=>`<button class="structure-row ${state.selected===r.id?'active':''}" data-id="${safe(r.id)}"><span class="dot" style="background:${systemMap.get(r.system)?.color||'#b6b2a0'}"></span><span class="names"><b>${safe(name(r))}</b><small dir="auto">${safe(state.lang==='fa'?r.label:(info(r).fa||''))}</small></span><span class="side">${r.side==='left'?'L':r.side==='right'?'R':'—'}${state.detached.has(r.id)?' ↗':''}</span></button>`).join('')||`<p class="empty">${tr('نتیجه‌ای پیدا نشد. نام انگلیسی یا فیلترهای دیگر را امتحان کنید.','No match. Try an English name or different filters.')}</p>`;
  $('#moreResults').hidden=rows.length<=state.limit;
}
function compositionNode(){return scope&&flattenComposition(scope.tree).find(n=>n.id===state.composition);}
function chooseComposition(id){
  const node=flattenComposition(scope.tree).find(n=>n.id===id);if(!node)return;
  selectionVersion++;if(state.viewFilter&&node.partIds.some(p=>!state.viewFilter.has(p))){state.viewFilter=null;state.cinematic=null;}state.side='all';$('#side').value='all';state.selected=null;state.composition=id;const url=new URL(location.href);url.searchParams.set('topic',id);url.searchParams.delete('part');history.replaceState(null,'',url);state.groupIds=new Set(node.partIds);state.isolate=false;
  node.partIds.forEach(id=>{const r=byId.get(id);state.hidden.delete(id);state.enabled.add(r.system);});
  if(node.partIds.length&&node.partIds.every(id=>!scope.surfaces.has(id))){state.opacity=.12;$('#opacity').value=12;$('#opacityValue').textContent='12%';}
  updateVisibility();renderDetail();renderList();renderLayers();
  if(node.partIds.length){const box=new THREE.Box3();for(const id of node.partIds){const g=grouped.get(id);if(g)box.union(g.box.clone().translate(desiredOffset(byId.get(id))));}if(!box.isEmpty())fit(box);}
}
function compositionDescription(node){
  if(!node)return state.lang==='fa'?scope.summaryFa:scope.summaryEn;
  const text=state.lang==='fa'?node.noteFa:node.noteEn;
  if(text)return text;
  const first=byId.get(node.directPartIds?.[0]);
  if(first)return description(first);
  return node.children?.length?tr('اجزای این بخش در زیر آمده‌اند. هر جزء را از درخت انتخاب کنید.','The components of this section are listed below. Select each one in the tree.') : tr('این جزء در درخت ساختمان عضو ثبت شده است. مدل جداگانه و شرح اختصاصی آن هنوز در این نسخه موجود نیست.','This component is included in the composition tree. A separate mesh and a dedicated description are not yet available.');
}
function renderOrganOverview(){
  const node=compositionNode(), title=node?(state.lang==='fa'?node.fa:node.en):(state.lang==='fa'?scope.fa:scope.en);
  const ids=node?node.partIds:scope.partIds;
  const findPath=(tree,id,trail=[])=>{for(const n of tree){if(n.id===id)return [...trail,n];const path=findPath(n.children||[],id,[...trail,n]);if(path)return path;}return null;};
  const path=node?findPath(scope.tree,node.id)||[]:[];
  const crumbs=path.length>1?`<nav class="component-path" aria-label="${tr('مسیر جزء در عضو','Component hierarchy')}">${path.slice(0,-1).map(n=>`<button data-detail-node="${safe(n.id)}">${safe(tr(n.fa,n.en))}</button>`).join('<span> / </span>')}</nav>`:'';

  $('#detail').innerHTML=`<div class="detail-tag">${tr('اجزای تشکیل‌دهنده','ANATOMICAL COMPOSITION')}</div>${crumbs}<h2>${safe(title)}</h2><div class="latin" dir="auto">${safe(node?(state.lang==='fa'?node.en:node.fa):(state.lang==='fa'?scope.en:scope.fa))}</div><p class="description">${safe(compositionDescription(node))}</p>${!node&&scope.tree.length?`<p class="composition-count">${tr(`${flattenComposition(scope.tree).length} مبحث آناتومی و عملکرد · ${flattenComposition(scope.tree).filter(n=>!n.partIds.length).length} مبحث بدون مدل مستقل`,`${flattenComposition(scope.tree).length} anatomy & function topics · ${flattenComposition(scope.tree).filter(n=>!n.partIds.length).length} without independent geometry`)}</p>`:''}${!ids.length?`<div class="notice">${tr('این جزء در ساختمان عضو وجود دارد، اما در دادهٔ فعلی مدل سه‌بعدی جداگانه ندارد؛ جداسازی آن در این نسخه ممکن نیست.','This is part of the organ’s anatomy, but has no separate mesh in this dataset and cannot be detached in this version.')}</div>`:`<div class="organ-stat">${ids.length}<small>${tr('قطعهٔ قابل بررسی','inspectable 3D parts')}</small></div><div class="actions"><button data-organ-action="parts" class="primary">${tr('مشاهدهٔ قطعات','Browse parts')}</button><button data-organ-action="isolate">${state.isolate?tr('نمایش اطراف','Show context'):tr('نمایش تنها','Isolate group')}</button>${node?`<button data-organ-action="detach" ${ids.every(id=>state.detached.has(id))?'disabled':''}>${tr('جداسازی گروه','Detach group')}</button><button data-organ-action="attach" ${ids.every(id=>!state.detached.has(id))?'disabled':''}>${tr('اتصال گروه','Attach group')}</button>`:''}</div>`}${node?.children?.length?`<ul class="organ-component-list">${node.children.map(c=>`<li><button data-detail-node="${safe(c.id)}">${safe(state.lang==='fa'?c.fa:c.en)} ↗</button></li>`).join('')}</ul>`:''}<div class="organ-detail-parts">${node?ids.map(id=>{const r=byId.get(id);return `<button data-part="${safe(id)}">${safe(name(r))} <span>${sideName(r.side)}</span></button>`;}).join(''):''}</div><p class="select-note">${tr('فهرست ترکیب عضو، اجزای آناتومیک و قطعات موجود در مدل را مشخص می‌کند. عمق هندسه با اطلس مغز یکسان نیست.','The composition tree distinguishes anatomical components from available meshes. Geometry depth differs from the brain atlas.')}</p>${(node?.sources||scope.sources).map(source=>`<a class="organ-source" href="${safe(source.url)}" target="_blank" rel="noopener">${safe(source.title)} ↗</a>`).join('')}`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-detail-node]');if(b){state.library='composition';state.detailFilter='all';chooseComposition(b.dataset.detailNode);renderScope();}});
function resetOrgan(){
  state.viewFilter=null;state.cinematic='whole';
  selectionVersion++;state.partsFilter=null;state.detailFilter='all';state.selected=null;state.composition=null;state.groupIds=null;state.hover=null;state.hidden.clear();state.detached.clear();state.isolate=false;state.explode=0;state.opacity=1;state.query='';state.category='all';state.side='all';state.auto=false;state.limit=160;
  state.enabled=new Set(scope.systems);$('#search').value='';$('#explode').value=0;$('#explodeValue').textContent='0%';$('#opacity').value=100;$('#opacityValue').textContent='100%';$('#spin').classList.remove('active');
  targetBox.copy(fullBox);updateVisibility();animatePositions();renderLanguage();fit(currentBox());
}

function coverageNotice(level) {
  const labels = {
    system: ['توضیح در سطح دستگاه است؛ شرح اختصاصی این قطعه هنوز موجود نیست.', 'System-level context; a structure-specific explanation is not yet available.'],
    family: ['این توضیح دربارهٔ گروه آناتومیک این ساختار است؛ روابط اختصاصی هر قطعه ممکن است متفاوت باشد.', 'This describes the anatomical group; the exact relationships of each structure may differ.'],
    muscle: ['عملکرد در سطح کل عضله آمده است؛ عملکرد بخش انتخاب‌شده ممکن است متفاوت باشد.', 'Function is described for the whole muscle; the selected subdivision may act differently.']
  };
  return labels[level] ? `<div class="notice">${tr(...labels[level])}</div>` : '';
}
function renderDetail(){atlasControls?.refresh();if(scope&&!state.selected){renderOrganOverview();return;}const r=byId.get(state.selected);if(!r){$('#detail').innerHTML=`<div class="empty-icon">◎</div><h2>${tr('آناتومی را لایه‌به‌لایه ببینید.','Anatomy, layer by layer.')}</h2><p class="description">${tr('عضو را از کتابخانه انتخاب کنید یا روی آن در مدل بدن کلیک کنید تا وارد صفحهٔ اجزای تشکیل‌دهندهٔ آن شوید.','Choose an organ from the library or click it in the body to open its dedicated component atlas.')}</p><div class="system-presets"><button data-preset="skeleton">${tr('استخوان‌ها','Skeleton')}</button><button data-preset="internal">${tr('اندام‌های داخلی','Internal organs')}</button></div><p class="select-note">${tr('برای دیدن ۴۳۷ جزء مغز، مغز را از فهرست اعضای بدن انتخاب کنید.','Choose Brain from the organ library to explore all 437 components.')}</p>`;return;}const detached=state.detached.has(r.id);const tissue=tissueTemplate(r);$('#detail').innerHTML=`<div class="detail-tag">${safe(sysName(systemMap.get(r.system)))} · ${sideName(r.side)}</div><h2>${safe(name(r))}</h2><div class="latin" dir="auto">${safe(state.lang==='fa'?r.label:(info(r).fa||r.fa||''))}</div><p class="description">${safe(description(r))}</p><div class="function-label">${tr('نقش و روابط آناتومیک','FUNCTION & ANATOMICAL RELATIONSHIPS')}</div><p class="function-text">${safe(func(r))}</p><div class="actions"><button id="detach" class="primary">${detached?tr('↙ اتصال دوباره','↙ Reattach'):tr('↗ جداکردن','↗ Detach')}</button><button id="isolate">${state.isolate?tr('نمایش اطراف','Show context'):tr('نمایش تنها','Isolate')}</button><button id="focus">${tr('تمرکز روی قطعه','Focus')}</button><button id="hide">${tr('پنهان‌کردن','Hide')}</button></div>${tissue&&scope?.kind!=='structure'?`<a class="tissue-link" href="organ.html?structure=${encodeURIComponent(r.id)}">${tr('ساختمان بافتی این نوع ساختار ↗','Explore this tissue type ↗')}</a>`:''}<div class="mesh-source">${tr('منبع:','Source:')} ${safe(r.source||'Z-Anatomy / BodyParts3D')}</div>${info(r).translationStatus==='lexical'?`<div class="notice">${tr('برگردان واژه‌نامه‌ای؛ نام اصلی انگلیسی برای تطبیق حفظ شده است.','Dictionary-assisted name; the original English term is retained for comparison.')}</div>`:''}${coverageNotice(info(r).coverage)}`;$('#detach').onclick=()=>{detached?state.detached.delete(r.id):state.detached.add(r.id);animatePositions();renderDetail();renderList();if(state.isolate)focusSelected();};$('#isolate').onclick=()=>{state.isolate=!state.isolate;updateVisibility();renderDetail();state.isolate?focusSelected():fit(currentBox());};$('#focus').onclick=focusSelected;$('#hide').onclick=()=>{state.hidden.add(r.id);state.selected=null;state.isolate=false;updateVisibility();renderDetail();renderList();};}
function renderCoverage(){if(!manifest)return;$('#coverage').innerHTML=`<p class="coverage-stat">${records.length.toLocaleString(state.lang==='fa'?'fa':'en')} + 437</p><p class="coverage-note">${tr('قطعه در مدل بدن + قطعه در صفحهٔ مغز. این دو مجموعه ممکن است در سر هم‌پوشانی آناتومیک داشته باشند.','Body structures + structures on the brain organ page. The two datasets can anatomically overlap in the head.')}</p><table class="coverage-table">${systems.map(s=>`<tr><td>${safe(sysName(s))}</td><td>${s.count}</td></tr>`).join('')}</table><p class="coverage-note">${tr('نام‌های همهٔ قطعات دوزبانه‌اند. شرح اختصاصی برای بخشی از قطعات موجود است؛ موارد دارای توضیح عمومی یا ترجمهٔ واژه‌نامه‌ای در پنل مشخص‌اند.','All mesh names are bilingual. Only some have specific descriptions; general context and dictionary-assisted translations are identified in the inspector.')}</p><p class="coverage-note">${safe(state.lang==='fa'?(manifest.coverageFa||'مدل مرجع بزرگسال؛ بافت‌شناسی، انواع سلولی و همهٔ تنوع‌های فردی در این مدل موجود نیست.'):(manifest.coverageEn||'Adult reference model. Histology, cell types and every individual variation are not represented.'))}</p>`;}
function invalidate(){dirty=true;queueMicrotask(()=>{if(dirty&&renderer&&scene&&camera){renderer.render(scene,camera);dirty=false;}});}
function inferRegion(c){const y=c.y;if(Math.abs(c.x)>.26&&y>.7)return 'upper';if(y>1.42)return 'head';if(y>1.07)return 'thorax';if(y>.85)return 'abdomen';if(y>.65)return 'pelvis';return 'lower';}
async function ensureSystem(id) {
  if (loadedSystems.has(id)) return;
  if (requests.has(id)) return requests.get(id);
  const sys = systemMap.get(id);
  if (!sys) return;
  const stagedMeshes = [], stagedGroups = new Map();
  let committed = false;
  const request = (async () => {
    const progress = $('#systemLoading');
    progress.hidden = false;
    progress.textContent = tr('بارگذاری ', 'Loading ') + sysName(sys);
    const file = sys.file.startsWith('assets/') ? './' + sys.file : './assets/body/' + sys.file;
    const gltf = await loader.loadAsync(file);
    gltf.scene.updateMatrixWorld(true);
    const systemRecords = records.filter(r => r.system === id);
    const lookup = new Map(systemRecords.map(r => [r.name, r]));
    gltf.scene.traverse(source => {
      if (!source.isMesh) return;
      const r = resolveAnatomyRecord(source, gltf.parser, lookup);
      if (!r) throw new Error('Unmapped anatomy: ' + source.name);
      const geometry = registeredGeometry(source, modelCenter, scale);
      const material = new THREE.MeshStandardMaterial({
        color: tissueColor(r), roughness: .63, metalness: 0, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData = {id: r.id, system: id, target: new THREE.Vector3()};
      stagedMeshes.push(mesh);
      if (!stagedGroups.has(r.id)) stagedGroups.set(r.id, {
        meshes: [], box: new THREE.Box3(), center: new THREE.Vector3(), radius: 0
      });
      const group = stagedGroups.get(r.id);
      group.meshes.push(mesh);
      group.box.union(geometry.boundingBox);
    });
    if (stagedGroups.size !== sys.count) {
      throw new Error('Anatomy coverage mismatch: ' + id + ' ' + stagedGroups.size + '/' + sys.count);
    }
    for (const [recordId, group] of stagedGroups) {
      group.box.getCenter(group.center);
      group.radius = group.box.getBoundingSphere(new THREE.Sphere()).radius;
      grouped.set(recordId, group);
    }
    for (const mesh of stagedMeshes) { scene.add(mesh); meshes.push(mesh); }
    committed = true;
    loadedSystems.add(id);
    updateVisibility();
    animatePositions();
    renderList();
    console.info('ANATOMY_LOADED', id, stagedGroups.size, 'structures');
  })().catch(error => {
    if (!committed) for (const mesh of stagedMeshes) {
      mesh.geometry.dispose(); mesh.material.dispose();
    }
    state.enabled.delete(id);
    renderLayers();
    throw error;
  }).finally(() => {
    requests.delete(id);
    $('#systemLoading').hidden = requests.size === 0;
    if (requests.size) $('#systemLoading').textContent =
      tr('بارگذاری ', 'Loading ') + sysName(systemMap.get(requests.keys().next().value));
  });
  requests.set(id, request);
  return request;
}
function tissueColor(r){const n=r.label.toLowerCase();if(r.system==='cardiovascular'&&/arter|aorta/.test(n))return '#a85e54';if(r.system==='cardiovascular'&&/vein|venous|vena|sinus/.test(n))return '#77788c';if(/liver|spleen|kidney/.test(n))return '#865452';if(/lung/.test(n))return '#b58d8c';if(/cartilage/.test(n))return '#bdc6b7';if(/tendon|ligament|fascia/.test(n))return '#d2c9b2';if(/brain|cerebr|cortex/.test(n))return '#b98e86';return systemMap.get(r.system)?.color||defaultColors[r.system]||'#b99888';}
function updateVisibility(){atlasControls?.refresh();const visible=new Set();for(const m of meshes){const r=byId.get(m.userData.id);const inRegion=scope?scope.members.has(r.id):(state.region==='all'||r.region===state.region||r.id===state.selected); m.visible=state.enabled.has(r.system)&&!state.hidden.has(r.id)&&inRegion&&sideMatches(r.side,state.side)&&(!state.viewFilter||state.viewFilter.has(r.id))&&(!state.isolate||r.id===state.selected||state.groupIds?.has(r.id));const transparent=(scope?scope.surfaces.has(r.id):/skin|musc|connective|ligament/.test(r.system))&&state.opacity<1&&r.id!==state.selected&&!state.groupIds?.has(r.id);m.material.transparent=transparent;m.material.opacity=transparent?state.opacity:1;m.material.depthWrite=!transparent;if(transparent&&state.opacity===0)m.visible=false;m.material.emissive.setHex(r.id===state.selected||state.groupIds?.has(r.id)?0x2c3b1c:0);m.material.emissiveIntensity=.35;if(m.visible)visible.add(r.id);}$('#visibleCount').textContent=tr(`${visible.size} قطعه در نما`,`${visible.size} IN VIEW`);invalidate();}
function setRegion(id){state.viewFilter=null;state.cinematic=null;if(scope){resetOrgan();return;}state.region=id;if(id!=='all'&&byId.get(state.selected)?.region!==id)state.selected=null;state.isolate=false;state.explode=0;$('#explode').value=0;$('#explodeValue').textContent='0%';targetBox.makeEmpty();for(const r of records){if(id==='all'||r.region===id){const g=grouped.get(r.id);if(g)targetBox.union(g.box);}}if(targetBox.isEmpty())targetBox.copy(fullBox);updateVisibility();animatePositions();renderLanguage();fit(currentBox());}
function fit(box,view){if(!controls)return;const c=box.getCenter(new THREE.Vector3());const size=box.getSize(new THREE.Vector3());const radius=Math.max(size.y/2,size.x/(2*camera.aspect),size.z/2,.012);const distance=radius/Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*1.6*(1+state.explode*.5);const dir=view||new THREE.Vector3(.15,.02,1).normalize();controls.target.copy(c);camera.position.copy(c).addScaledVector(dir,distance);controls.update();invalidate();}
function desiredOffset(r){const g=grouped.get(r.id);if(!g)return new THREE.Vector3();const c=g.center,center=currentBox().getCenter(new THREE.Vector3());const radial=c.clone().sub(center);radial.y*=.15;if(radial.length()<.01)radial.set(r.side==='right'?-1:1,.1,.5);radial.normalize();const offset=radial.multiplyScalar(state.explode*((scope?Math.max(.025,currentBox().getSize(new THREE.Vector3()).length()*.22):.4)+g.radius*.4));if(state.detached.has(r.id)){const dir=new THREE.Vector3(r.side==='right'?-1:1,.08,.6).normalize();offset.addScaledVector(dir,Math.max(scope ? .03 : .25,g.radius*1.8));}return offset;}
function animatePositions(){for(const [id,g]of grouped){const o=desiredOffset(byId.get(id));g.meshes.forEach(m=>{m.userData.target.copy(o);if(document.hidden)m.position.copy(o);});}animations=1.6;invalidate();}
function focusSelected(){const r=byId.get(state.selected),g=r&&grouped.get(r.id);if(!g)return;const b=g.box.clone().translate(desiredOffset(r));fit(b,camera.position.clone().sub(controls.target).normalize());}
async function select(id,{focus=true}={}){const r=byId.get(String(id));if(!r||(scope&&!scope.members.has(r.id)))return;state.composition=null;state.groupIds=null;if(state.viewFilter&&!state.viewFilter.has(r.id)){state.viewFilter=null;state.cinematic=null;}if(!sideMatches(r.side,state.side)){state.side='all';$('#side').value='all';}const version=++selectionVersion;state.selected=r.id;state.hidden.delete(r.id);state.enabled.add(r.system);renderDetail();renderList();renderLayers();try{await ensureSystem(r.system);if(version!==selectionVersion)return;if(scope?!scope.surfaces.has(r.id):!/musc|skin/.test(r.system)){state.opacity=.12;$('#opacity').value=12;$('#opacityValue').textContent='12%';}updateVisibility();if(focus)focusSelected();}catch(e){showError(e);}}
function showError(e){console.error(e);$('#systemLoading').hidden=false;$('#systemLoading').innerHTML=`${tr('بارگذاری این دستگاه کامل نشد. اتصال را بررسی و دوباره لایه را فعال کنید.','This system could not be loaded. Check your connection and enable the layer again.')}`;}
async function preset(key){state.viewFilter=null;state.cinematic=null;selectionVersion++;state.selected=null;state.isolate=false;state.enabled.clear();const chosen=systems.filter(s=>key==='skeleton'?/bones|skeletal|skeleton/.test(s.id):/visceral|organs|digest|respir|urinary|reprod|endo/.test(s.id));for(const s of chosen)state.enabled.add(s.id);renderLayers();updateVisibility();try{await Promise.all(chosen.map(s=>ensureSystem(s.id)));setRegion(state.region);}catch(e){showError(e);}}
function reset(){state.viewFilter=null;state.cinematic=null;if(scope){resetOrgan();return;}selectionVersion++;state.selected=null;state.hover=null;state.hidden.clear();state.detached.clear();state.isolate=false;state.explode=0;state.opacity=1;state.query='';state.category='all';state.side='all';state.auto=false;state.limit=160;$('#search').value='';$('#explode').value=0;$('#explodeValue').textContent='0%';$('#opacity').value=100;$('#opacityValue').textContent='100%';$('#spin').classList.remove('active');state.enabled=new Set(systems.filter(s=>s.default).map(s=>s.id));setRegion('all');}
$('#language').onclick=()=>{state.lang=state.lang==='fa'?'en':'fa';localStorage.setItem('neuro-lang',state.lang);renderLanguage();updateVisibility();};$('#search').oninput=e=>{state.query=e.target.value;state.limit=160;renderList();};$('#category').onchange=e=>{state.category=e.target.value;state.limit=160;renderList();};$('#side').onchange=e=>{state.side=e.target.value;state.limit=160;state.isolate=false;renderList();updateVisibility();renderDetail();};$('#structureList').onclick=e=>{const filter=e.target.closest('[data-detail-filter]');if(filter){state.detailFilter=filter.dataset.detailFilter;renderList();return;}const row=e.target.closest('[data-id]');if(row){activateRecord(row.dataset.id);return;}const node=e.target.closest('[data-composition]');if(node){e.preventDefault();chooseComposition(node.dataset.composition);return;}const library=e.target.closest('[data-library]');if(library){state.library=library.dataset.library;renderScope();renderList();}};$('#moreResults').onclick=()=>{state.limit+=160;renderList();};$('#regions').onclick=e=>{const b=e.target.closest('[data-region]');if(b)setRegion(b.dataset.region);};$('#layers').onchange=async e=>{const id=e.target.dataset.system;if(!id)return;state.viewFilter=null;state.cinematic=null;e.target.checked?state.enabled.add(id):state.enabled.delete(id);updateVisibility();try{if(e.target.checked)await ensureSystem(id);}catch(err){showError(err);}};$('#detail').onclick=e=>{
  const part=e.target.closest('[data-part]');if(part){select(part.dataset.part);return;}
  const action=e.target.closest('[data-organ-action]');
  if(action){const ids=compositionNode()?.partIds||scope.partIds;
    if(action.dataset.organAction==='parts'){state.library='structures';state.partsFilter=compositionNode()?new Set(ids):null;renderScope();renderList();}
    if(action.dataset.organAction==='isolate'){state.groupIds=new Set(ids);state.isolate=!state.isolate;updateVisibility();renderDetail();}
    if(action.dataset.organAction==='detach'||action.dataset.organAction==='attach'){for(const id of ids)action.dataset.organAction==='detach'?state.detached.add(id):state.detached.delete(id);animatePositions();renderList();renderDetail();}
    return;
  }
  const p=e.target.closest('[data-preset]');if(p)preset(p.dataset.preset);
};$('#allLayers').onclick=async()=>{state.viewFilter=null;state.cinematic=null;availableSystems().forEach(s=>state.enabled.add(s.id));renderLayers();try{for(const s of availableSystems())await ensureSystem(s.id);updateVisibility();}catch(e){showError(e);}};$('#restoreHidden').onclick=()=>{state.hidden.clear();updateVisibility();};$('#opacity').oninput=e=>{state.opacity=Number(e.target.value)/100;$('#opacityValue').textContent=e.target.value+'%';updateVisibility();};$('#explode').oninput=e=>{const prev=state.explode;state.explode=Number(e.target.value)/100;$('#explodeValue').textContent=e.target.value+'%';camera.position.sub(controls.target).multiplyScalar((1+state.explode*.5)/(1+prev*.5)).add(controls.target);animatePositions();};$('#home').onclick=()=>fit(currentBox());$('#reset').onclick=reset;$('#zoomIn').onclick=()=>{camera.position.sub(controls.target).multiplyScalar(.8).add(controls.target);invalidate();};$('#zoomOut').onclick=()=>{camera.position.sub(controls.target).multiplyScalar(1.25).add(controls.target);invalidate();};$('#spin').onclick=()=>{state.auto=!state.auto;$('#spin').classList.toggle('active',state.auto);invalidate();};$('#screenshot').onclick=()=>{renderer.render(scene,camera);const a=document.createElement('a');a.download='human-atlas.png';a.href=renderer.domElement.toDataURL('image/png');a.click();};$('#aboutBtn').onclick=$('#creditsBtn').onclick=()=>$('#about').showModal();$('#closeAbout').onclick=()=>$('#about').close();$$('[data-view]').forEach(b=>b.onclick=()=>{const v={front:[0,0,1],back:[0,0,-1],left:[1,0,0],right:[-1,0,0],top:[0,1,.001]};fit(currentBox(),new THREE.Vector3(...v[b.dataset.view]));});window.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();$('#search').focus();}if(e.key==='Escape'&&!$('#about').open){state.isolate=false;updateVisibility();renderDetail();}});
async function init(){$('main').inert=true;$('main').setAttribute('aria-busy','true');renderLanguage();try{const [m,c,organs]=await Promise.all([fetch('./assets/body/manifest.json').then(r=>{if(!r.ok)throw Error('Body manifest unavailable');return r.json();}),fetch('./body-anatomy.json').then(r=>r.ok?r.json():[]),fetch('./organ-catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Organ catalog unavailable');return r.json();})]);catalog=organs;scope=scopeFromQuery(routeQuery,m,catalog);if(scope)state.library=scope.tree.length?'composition':'structures';manifest=m;systems=m.systems;records=m.nodes.map(r=>({...r,sourceSide:r.side,side:resolvedSide(r),id:String(r.id)}));systems.forEach(s=>systemMap.set(s.id,s));const content=Array.isArray(c)?c:Object.values(c);for(const d of content){for(const k of [d.name,d.id,...(d.names||[])])if(k)textMap.set(normalize(k),d);}for(const d of content){if(d.en&&!textMap.has(normalize(d.en)))textMap.set(normalize(d.en),d);}for(const r of records){r.info=textMap.get(normalize(r.name))||textMap.get(normalize(r.label))||textMap.get(normalize(r.id));r.search=normalize([r.name,r.label,`${r.side||''} ${r.label}`,r.fa,info(r).fa,info(r).aliases,...(r.ta2||[])].join(' '));byId.set(r.id,r);}if(scope?.kind==='structure'){const r=byId.get(scope.id);scope.fa=info(r).fa||r.label;}const bounds=m.bounds||{min:[-.5,0,-.2],max:[.5,1.75,.2]};const rawBox=new THREE.Box3(new THREE.Vector3(...bounds.min),new THREE.Vector3(...bounds.max));rawBox.getCenter(modelCenter);scale=4/rawBox.getSize(new THREE.Vector3()).y;fullBox.copy(rawBox);fullBox.min.sub(modelCenter).multiplyScalar(scale);fullBox.max.sub(modelCenter).multiplyScalar(scale);if(scope){fullBox.makeEmpty();for(const r of activeRecords()){const b=new THREE.Box3(new THREE.Vector3(...r.bounds.min),new THREE.Vector3(...r.bounds.max));b.min.sub(modelCenter).multiplyScalar(scale);b.max.sub(modelCenter).multiplyScalar(scale);fullBox.union(b);}}targetBox.copy(fullBox);const vp=$('#viewport');scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,vp.clientWidth/vp.clientHeight,.005,150);renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(vp.clientWidth,vp.clientHeight);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;vp.appendChild(renderer.domElement);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=.02;controls.maxDistance=35;controls.autoRotateSpeed=.6;controls.addEventListener('change',invalidate);scene.add(new THREE.HemisphereLight(0xf7efe4,0x263c31,1.4));for(const [color,intensity,pos]of [[0xffe5cf,2.5,[-3,6,5]],[0xd6e8dd,.9,[4,2,-3]],[0xf9d8b4,.8,[-4,3,-4]]]){const light=new THREE.DirectionalLight(color,intensity);light.position.set(...pos);scene.add(light);}raycaster=new THREE.Raycaster();draco=new DRACOLoader();draco.setDecoderPath('./assets/draco/');draco.setWorkerLimit(2);loader=new GLTFLoader();loader.setDRACOLoader(draco);const initial=systems.filter(s=>scope?scope.systems.includes(s.id):s.default);if(!initial.length)initial.push(...systems.filter(s=>/muscular|muscles|bones|skeletal|skeleton/.test(s.id)));initial.forEach(s=>state.enabled.add(s.id));renderLanguage();fit(fullBox);for(const s of initial){$('#loadProgress').textContent=tr('بارگذاری ','Loading ')+sysName(s);await ensureSystem(s.id);}$('#loading').style.display='none';$('#systemLoading').hidden=true;if(scope){resetOrgan();}else setRegion('all');setupAtlasControls();$('main').inert=false;$('main').setAttribute('aria-busy','false');new ResizeObserver(()=>{camera.aspect=vp.clientWidth/vp.clientHeight;camera.updateProjectionMatrix();renderer.setSize(vp.clientWidth,vp.clientHeight);invalidate();}).observe(vp);const pointer=new THREE.Vector2();function hit(e){const b=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(meshes.filter(m=>m.visible&&m.material.opacity>.2),false)[0]?.object;}
renderer.domElement.addEventListener('pointerdown',e=>{pointerDown={x:e.clientX,y:e.clientY};$('#tooltip').hidden=true;});renderer.domElement.addEventListener('pointerup',e=>{if(pointerDown&&Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y)<5){const mesh=hit(e);if(mesh)activateRecord(mesh.userData.id);}pointerDown=null;});renderer.domElement.addEventListener('dblclick',focusSelected);renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons||performance.now()-lastRay<90)return;lastRay=performance.now();const mesh=hit(e);const previous=state.hover;state.hover=mesh?.userData.id??null;renderer.domElement.style.cursor=mesh?'pointer':'grab';if(previous!==state.hover){for(const m of grouped.get(previous)?.meshes||[])if(previous!==state.selected)m.material.emissive.setHex(0);for(const m of grouped.get(state.hover)?.meshes||[])if(state.hover!==state.selected)m.material.emissive.setHex(0x1b2e13);invalidate();}const tip=$('#tooltip');tip.hidden=!mesh;if(mesh){const r=byId.get(state.hover);tip.innerHTML=`<small class="tip-category">${safe(sysName(systemMap.get(r.system)))}</small><b>${safe(name(r))}</b><span>${safe(info(r).coverage==='system'?description(r):func(r))}</span>`;const b=vp.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(e.clientX-b.left+15,b.width-290))+'px';tip.style.top=Math.max(8,Math.min(e.clientY-b.top+14,b.height-150))+'px';}});renderer.domElement.addEventListener('pointerleave',()=>{$('#tooltip').hidden=true;state.hover=null;updateVisibility();});let last=0;function frame(t){requestAnimationFrame(frame);const dt=Math.min((t-last)/1000,.06);last=t;controls.autoRotate=state.auto;controls.update();if(animations>0){animations-=dt;for(const mesh of meshes)mesh.position.lerp(mesh.userData.target,1-Math.exp(-9*dt));dirty=true;}if(state.auto)dirty=true;if(dirty){renderer.render(scene,camera);dirty=false;}}renderer.render(scene,camera);requestAnimationFrame(frame);console.info('ATLAS_READY',records.length,systems.length);window.bodyAtlas={state,records,meshes,grouped,select,reset,scope,catalog};const initialTopic=routeQuery.get('topic');if(scope&&flattenComposition(scope.tree).some(n=>n.id===initialTopic)){chooseComposition(initialTopic);}
const initialPart=routeQuery.get('part');if(initialPart&&scope?.members.has(initialPart)){state.library='structures';renderScope();await select(initialPart);}}catch(e){$('main').inert=false;$('main').setAttribute('aria-busy','false');console.error(e);$('#loading').innerHTML=`<b>${tr('بارگذاری اطلس کامل نشد','The atlas could not be loaded')}</b><a href="./">${tr('بازگشت به کل بدن','Back to the whole body')}</a><span>${tr('اتصال و پشتیبانی WebGL را بررسی کنید.','Check your connection and WebGL support.')}</span><button onclick="location.reload()">${tr('تلاش دوباره','Retry')}</button>`;}}
$('#libraryTabs').onclick=e=>{const tab=e.target.closest('[data-library]');if(!tab)return;state.library=tab.dataset.library;state.partsFilter=null;renderScope();renderList();};
$('#wholeOrgan').onclick=resetOrgan;

function fitRecords(ids){const box=new THREE.Box3();for(const id of ids){const g=grouped.get(id);if(g&&g.meshes.some(m=>m.visible))box.union(g.box.clone().translate(desiredOffset(byId.get(id))));}if(!box.isEmpty())fit(box);}
function setupAtlasControls(){
  const getPresets=()=>bodyPresets(activeRecords(),scope,availableSystems());
  const list=()=>activeRecords().map(r=>({id:r.id,fa:info(r).fa||r.label,en:r.label,side:r.side}));
  const study=()=>{
    const tree=scope?flattenComposition(scope.tree):[];
    const represented=new Set(tree.flatMap(n=>n.directPartIds));
    return [...tree.map(n=>({...n,id:'node:'+n.id,noteFa:n.noteFa||scope.summaryFa,noteEn:n.noteEn||scope.summaryEn,modeled:n.partIds.length>0,sources:n.sources||scope.sources})),
      ...activeRecords().filter(r=>!represented.has(r.id)).map(r=>({id:'part:'+r.id,fa:info(r).fa||r.label,en:r.label+(r.side==='left'?' · Left':r.side==='right'?' · Right':''),noteFa:[info(r).descriptionFa,info(r).functionFa].filter(Boolean).join(' '),noteEn:[info(r).descriptionEn,info(r).functionEn].filter(Boolean).join(' '),modeled:true,qualityFa:info(r).coverage==='system'?'توضیح عمومی دستگاه؛ شرح اختصاصی این قطعه هنوز کامل نیست.':info(r).coverage==='family'?'توضیح در سطح گروه آناتومیک است.':info(r).coverage==='muscle'?'عملکرد در سطح کل عضله است.':'',qualityEn:info(r).coverage==='system'?'System-level context; this part’s dedicated explanation is incomplete.':info(r).coverage==='family'?'Anatomical-group explanation.':info(r).coverage==='muscle'?'Function of the whole muscle.':'',sources:scope?.sources||[]}))];
  };
  atlasControls=mountAtlasControls({
    overview:!scope,lang:()=>state.lang,query:()=>state.query,side:()=>state.side,presets:getPresets,presetId:()=>state.cinematic,
    records:list,visible:id=>grouped.get(id)?.meshes.some(m=>m.visible)||false,
    inspect:id=>select(id),reset,isolated:()=>state.isolate,
    canIsolate:()=>!!state.selected||!!state.groupIds?.size,
    isolate:()=>{state.isolate=!state.isolate;updateVisibility();renderDetail();state.selected?focusSelected():fitRecords(state.groupIds||[]);},
    study,locateStudy:item=>item.id.startsWith('node:')?chooseComposition(item.id.slice(5)):select(item.id.slice(5)),
    async setVisible(ids,visible){
      selectionVersion++;state.cinematic=null;state.isolate=false;
      const needed=new Set();for(const id of ids){const r=byId.get(id);if(!r||scope&&!scope.members.has(id))continue;if(visible){state.viewFilter?.add(id);state.hidden.delete(id);state.enabled.add(r.system);needed.add(r.system);if(!sideMatches(r.side,state.side))state.side='all';}else state.hidden.add(id);}
      if(visible){state.opacity=1;$('#opacity').value=100;$('#opacityValue').textContent='100%';}
      for(const id of needed)await ensureSystem(id);updateVisibility();renderLayers();renderDetail();
    },
    async applyPreset(id){
      const chosen=getPresets().find(p=>p.id===id);if(!chosen)return;
      const version=++selectionVersion;state.cinematic=id;state.viewFilter=id==='whole'?null:new Set(chosen.ids);state.selected=null;state.composition=null;state.groupIds=null;state.isolate=false;state.hidden.clear();state.enabled=new Set(chosen.ids.map(id=>byId.get(id).system));state.opacity=1;$('#opacity').value=100;$('#opacityValue').textContent='100%';
      renderLayers();updateVisibility();for(const sys of state.enabled)await ensureSystem(sys);if(version!==selectionVersion)return;
      updateVisibility();renderDetail();fitRecords(chosen.ids);
    }
  });
}

$('#sources').innerHTML='<p class="mesh-source">BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan<br>Z-Anatomy - The open source atlas of anatomy - CC-BY-SA 4.0</p><p class="coverage-note"><span data-fa="بستهٔ مدل بدن: CC BY-NC-SA 4.0 · استفادهٔ آموزشی غیرتجاری." data-en="Full body model package: CC BY-NC-SA 4.0 · Noncommercial educational use."></span></p><a href="https://www.z-anatomy.com/" target="_blank" rel="noopener">Z-Anatomy · BodyParts3D / DBCLS ↗</a><a href="assets/body/ATTRIBUTION.md" target="_blank" data-fa="منابع، مجوز و تغییرات مدل بدن ↗" data-en="Body model sources, license & modifications ↗"></a><a href="assets/ASSET-NOTES.md" target="_blank" data-fa="منشأ مدل تفصیلی مغز ↗" data-en="Detailed brain model provenance ↗"></a><a href="sources-body.json" target="_blank" data-fa="مراجع محتوای آناتومی ↗" data-en="Anatomy content references ↗"></a>';
// A browser Back navigation can restore a page cached in the previous language.
window.addEventListener('pageshow',()=>{const lang=readLanguage();if(lang!==state.lang){state.lang=lang;renderLanguage();updateVisibility();}});
init();
