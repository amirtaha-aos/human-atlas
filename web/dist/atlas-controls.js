const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s??'').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f]/g,' ').replace(/\s+/g,' ').trim();
export function mountAtlasControls(adapter) {
  const $=s=>document.querySelector(s), library=$('.library');
  library.classList.add('atlas-library');
  const collapse=document.createElement('button');collapse.id='collapseLibrary';collapse.className='collapse-library';collapse.textContent='⌃';collapse.setAttribute('aria-expanded','true');collapse.setAttribute('aria-label','Collapse / expand library');library.prepend(collapse);
  collapse.onclick=()=>{const compact=library.classList.toggle('compact');collapse.textContent=compact?'☷':'⌃';collapse.setAttribute('aria-expanded',String(!compact));};
  let mode='explore', studyId=null, quiz=false, revealed=false, pending=false, studyKey='', layerKey='';
  const tr=(fa,en)=>adapter.lang()==='fa'?fa:en;
  const shell=document.createElement('div');shell.className='atlas-controls';
  shell.innerHTML=`<div class="atlas-tabbar" role="tablist" aria-label="Atlas modes"><button role="tab" data-mode="explore" id="exploreTab" aria-controls="explorePanel"></button><button role="tab" data-mode="systems" id="systemsTab" aria-controls="systemsPanel"></button><button role="tab" data-mode="learn" id="learnTab" aria-controls="learnPanel"></button></div><div class="atlas-common"><div class="atlas-field-heading" id="sideHeading"></div><div class="atlas-sides" role="group" aria-labelledby="sideHeading"><button data-side="left"></button><button data-side="all"></button><button data-side="right"></button></div><p id="sideHelp" class="atlas-help"></p><details class="cinematic" open><summary id="cinematicHeading"></summary><div id="cinematicPresets" class="cinematic-grid"></div><p id="presetNote" class="atlas-help" hidden></p></details><div id="atlasOpacity"></div></div><section id="explorePanel" role="tabpanel" aria-labelledby="exploreTab"></section><section id="systemsPanel" role="tabpanel" aria-labelledby="systemsTab" hidden></section><section id="learnPanel" role="tabpanel" aria-labelledby="learnTab" hidden><p id="learnHeading" class="atlas-help"></p><label id="studyLabel" for="studySelect" class="atlas-field-heading"></label><select id="studySelect"></select><article id="studyCard"></article><div class="study-actions"><button id="previousStudy"></button><button id="nextStudy"></button><button id="quizStudy"></button></div></section><details id="individualLayers" class="individual-layers"><summary id="individualHeading"></summary><div class="layer-batch"><button id="showFiltered"></button><button id="hideFiltered"></button></div><div id="individualList"></div></details><div class="atlas-control-footer"><button id="panelReset"></button><button id="panelIsolate"></button></div><p id="controlStatus" role="status" class="atlas-help"></p>`;
  $('.intro').after(shell);
  if(adapter.overview)shell.querySelector('.cinematic').open=false;
  shell.querySelector('.atlas-tabbar').after($('.search-wrap'));
  for(const selector of ['#libraryTabs','.filters','#wholeOrgan','.list-heading','#structureList','#moreResults']) {
    const el=$(selector);if(el)$('#explorePanel').appendChild(el);
  }
  const side=$('#side');side.hidden=true;
  const opacity=$('#opacity');const opacityLabel=$('.opacity-label');
  $('#atlasOpacity').append(opacityLabel,opacity);
  $('#systemsPanel').appendChild($('.layer-controls'));
  const labels={explore:['کاوش','Explore'],systems:['دستگاه‌ها','Systems'],learn:['آموزش','Learn']};
  function filteredRecords(){const q=normalize(adapter.query());return adapter.records().filter(r=>!q||normalize([r.fa,r.en,r.side].join(' ')).includes(q));}
  function studyItems(){const q=normalize(adapter.query());return adapter.study().filter(r=>!q||normalize([r.fa,r.en,r.noteFa,r.noteEn].join(' ')).includes(q));}
  function renderStudy(force=false) {
    const items=studyItems();if(!items.some(r=>r.id===studyId))studyId=items[0]?.id;
    const key=JSON.stringify([adapter.lang(),adapter.query(),studyId,quiz,revealed,items.length]);
    if(!force&&key===studyKey)return;studyKey=key;
    $('#learnHeading').textContent=tr(`${items.length} مبحث؛ ساختمان و نقش اجزا را مرور کنید.`,`${items.length} topics. Explore each component and its role.`);
    $('#studyLabel').textContent=tr('انتخاب مبحث','CHOOSE A TOPIC');
    $('#studySelect').innerHTML=items.map(r=>`<option value="${escape(r.id)}">${escape(adapter.lang()==='fa'?r.fa:r.en)}</option>`).join('');$('#studySelect').value=studyId||'';
    const item=items.find(r=>r.id===studyId);
    if(!item){$('#studyCard').innerHTML=`<p class="atlas-help">${tr('مبحثی پیدا نشد. جست‌وجو را پاک کنید.','No matching topic. Clear the search.')}</p>`;}
    else {
      $('#studyCard').innerHTML=`<span class="study-counter">${items.indexOf(item)+1} / ${items.length} · ${item.modeled?tr('دارای مدل','Modeled'):tr('شرح بافت و ریزساختار','Tissue & microanatomy')}</span><h3>${escape(adapter.lang()==='fa'?item.fa:item.en)}</h3><small dir="auto">${escape(adapter.lang()==='fa'?item.en:item.fa)}</small>${quiz&&!revealed?`<p class="study-question">${tr('این ساختار چیست و چه نقشی دارد؟','What is this structure and what does it do?')}</p><button id="revealStudy">${tr('نمایش پاسخ','Reveal answer')}</button>`:`<p class="study-role">${escape(adapter.lang()==='fa'?item.noteFa:item.noteEn)}</p>`}${item.qualityFa?`<p class="study-quality">${escape(tr(item.qualityFa,item.qualityEn))}</p>`:''}<button id="viewStudy" ${item.modeled?'':'disabled'}>${item.modeled?tr('یافتن در مدل سه‌بعدی','Locate in 3D'):tr('مدل مستقل موجود نیست','No independent mesh')}</button>${(item.sources||[]).map(s=>`<a class="study-source" href="${escape(s.url)}" target="_blank" rel="noopener">${escape(s.title)} ↗</a>`).join('')}`;
      if($('#revealStudy'))$('#revealStudy').onclick=()=>{revealed=true;renderStudy();};
      $('#viewStudy').onclick=()=>adapter.locateStudy(item);
    }
    $('#previousStudy').textContent=tr('قبلی','Previous');$('#nextStudy').textContent=tr('بعدی','Next');
    $('#previousStudy').disabled=items.length<2;$('#nextStudy').disabled=items.length<2;
    $('#quizStudy').textContent=quiz?tr('حالت مطالعه','Study mode'):tr('خودآزمایی','Self-test');$('#quizStudy').setAttribute('aria-pressed',String(quiz));
  }
  function renderLayers(){
    const rows=filteredRecords();$('#individualHeading').textContent=tr(`لایه‌های مستقل · ${adapter.records().length} قطعه`,`Individual layers · ${adapter.records().length} parts`);
    $('#showFiltered').textContent=tr('نمایش نتایج','Show results');$('#hideFiltered').textContent=tr('پنهان‌کردن نتایج','Hide results');
    if(!$('#individualLayers').open)return;
    const key=JSON.stringify([adapter.lang(),adapter.query(),rows.map(r=>[r.id,adapter.visible(r.id)])]);if(key===layerKey)return;layerKey=key;
    $('#individualList').innerHTML=rows.map(r=>`<div class="individual-row"><input type="checkbox" data-visible="${escape(r.id)}" aria-label="${escape(tr('نمایش ','Show ')+(adapter.lang()==='fa'?r.fa:r.en))}" ${adapter.visible(r.id)?'checked':''}><button data-inspect="${escape(r.id)}"><b>${escape(adapter.lang()==='fa'?r.fa:r.en)}</b><small dir="auto">${escape(tr(r.en,r.fa))}${r.side==='left'?' · L':r.side==='right'?' · R':''}</small></button></div>`).join('')||`<p class="atlas-help">${tr('لایه‌ای پیدا نشد.','No matching layers.')}</p>`;
  }
  function refresh(){
    collapse.setAttribute('aria-label',tr('جمع‌کردن یا بازکردن کتابخانه','Collapse or expand library'));
    shell.querySelector('.atlas-tabbar').setAttribute('aria-label',tr('حالت‌های اطلس','Atlas modes'));
    $('#search').placeholder=tr(`جستجوی فارسی یا انگلیسی · ${adapter.records().length} قطعه`, `Search in English or Persian · ${adapter.records().length} parts`);
    for(const button of shell.querySelectorAll('[data-mode]')){button.textContent=tr(...labels[button.dataset.mode]);button.setAttribute('aria-selected',String(mode===button.dataset.mode));button.tabIndex=mode===button.dataset.mode?0:-1;}
    for(const key of Object.keys(labels))$('#'+key+'Panel').hidden=mode!==key;
    $('#sideHeading').textContent=tr('سمت آناتومیک','ANATOMICAL SIDE');
    for(const button of shell.querySelectorAll('[data-side]')){button.textContent=button.dataset.side==='all'?tr('هر دو','Both'):button.dataset.side==='left'?tr('چپ','Left'):tr('راست','Right');button.setAttribute('aria-pressed',String(adapter.side()===button.dataset.side));}
    $('#sideHelp').textContent=tr('راست و چپِ فرد؛ ساختارهای میانی و بدون برچسب سمت باقی می‌مانند.','The subject’s left and right. Central and unsided structures remain.');
    $('#cinematicHeading').textContent=tr('نماهای آماده','CINEMATIC VIEWS');
    const presets=adapter.presets();
    $('#cinematicPresets').innerHTML=presets.map(p=>`<button data-cinematic="${escape(p.id)}" aria-pressed="${adapter.presetId()===p.id}"><i style="background:${escape(p.color)}"></i><span>${escape(tr(p.fa,p.en))}</span><small>${p.ids.length}</small></button>`).join('');
    const current=presets.find(p=>p.id===adapter.presetId());const note=current&&(tr(current.noteFa,current.noteEn)||'');$('#presetNote').hidden=!note;$('#presetNote').textContent=note||'';
    $('#panelReset').textContent=tr('↶ بازنشانی نما','↶ Reset view');
    $('#panelIsolate').textContent=adapter.isolated()?tr('نمایش اطراف','Show context'):tr('نمایش تنها','Isolate');$('#panelIsolate').disabled=!adapter.canIsolate();$('#panelIsolate').setAttribute('aria-pressed',String(adapter.isolated()));
    renderLayers();if(mode==='learn')renderStudy();
  }
  function schedule(){if(pending)return;pending=true;queueMicrotask(()=>{pending=false;refresh();});}
  async function perform(work){try{await work();$('#controlStatus').textContent='';}catch(error){console.error(error);$('#controlStatus').textContent=tr('بارگذاری کامل نشد؛ دوباره امتحان کنید.','Loading failed; please try again.');}schedule();}
  shell.addEventListener('click',e=>{
    const tab=e.target.closest('[data-mode]');if(tab){mode=tab.dataset.mode;refresh();return;}
    const button=e.target.closest('[data-side]');if(button){side.value=button.dataset.side;side.dispatchEvent(new Event('change'));schedule();return;}
    const preset=e.target.closest('[data-cinematic]');if(preset)perform(()=>adapter.applyPreset(preset.dataset.cinematic));
    const inspect=e.target.closest('[data-inspect]');if(inspect)perform(()=>adapter.inspect(inspect.dataset.inspect));
  });
  shell.querySelector('.atlas-tabbar').onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const keys=Object.keys(labels);let i=keys.indexOf(mode);i=e.key==='Home'?0:e.key==='End'?2:(i+((e.key==='ArrowRight')===(adapter.lang()!=='fa')?1:2))%3;mode=keys[i];refresh();$('#'+mode+'Tab').focus();};
  $('#individualList').onchange=e=>{if(e.target.matches('[data-visible]'))perform(()=>adapter.setVisible([e.target.dataset.visible],e.target.checked));};
  $('#individualLayers').ontoggle=renderLayers;
  $('#showFiltered').onclick=()=>perform(()=>adapter.setVisible(filteredRecords().map(r=>r.id),true));
  $('#hideFiltered').onclick=()=>perform(()=>adapter.setVisible(filteredRecords().map(r=>r.id),false));
  $('#panelReset').onclick=()=>{adapter.reset();schedule();};$('#panelIsolate').onclick=()=>{adapter.isolate();schedule();};
  $('#studySelect').onchange=e=>{studyId=e.target.value;revealed=false;renderStudy();};
  function step(delta){const items=studyItems();if(!items.length)return;studyId=items[(items.findIndex(r=>r.id===studyId)+delta+items.length)%items.length].id;revealed=false;renderStudy();}
  $('#previousStudy').onclick=()=>step(-1);$('#nextStudy').onclick=()=>step(1);$('#quizStudy').onclick=()=>{quiz=!quiz;revealed=false;renderStudy();};
  $('#search').addEventListener('input',schedule);$('#language').addEventListener('click',schedule);
  refresh();return {refresh:schedule};
}
