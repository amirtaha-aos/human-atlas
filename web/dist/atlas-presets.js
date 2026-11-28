// Some source meshes store "median" even though their anatomical label explicitly
// identifies one side. Preserve true paired metadata, then use an unambiguous name.
export function resolvedSide(record) {
  if (['left','right'].includes(record.side)) return record.side;
  const left=/\bleft\b/i.test(record.label), right=/\bright\b/i.test(record.label);
  return left !== right ? (left ? 'left' : 'right') : (record.side || 'median');
}
// Presets refer only to existing geometry. Central/unsided structures remain
// when one anatomical side is chosen; this is not a clipping-plane operation.
export function sideMatches(side, selected = 'all') {
  return selected === 'all' || side === selected || (selected !== 'median' && !['left','right'].includes(side));
}
export function brainPresets(records) {
  const define=(id,fa,en,test,color='#b6c59f')=>({id,fa,en,color,ids:records.filter(test).map(r=>r.id)});
  const thalamic=new Set(['Anterior nuclei of thalamus','Intralaminar and lateral posterior nuclei','Lateral geniculate body','Medial geniculate body','Mediodorsal nucleus','Pulvinar','Ventral anterior nucleus','Ventral laterodorsal nucleus','Ventral lateroventral nucleus']);
  const willis=new Set(['Anterior cerebral artery','Anterior communicating artery','Internal carotid artery','Posterior cerebral artery','Posterior communicating artery','Basilar artery']);
  const basal=new Set(['Caudate nucleus','Putamen','Globus pallidus external','Globus pallidus internal','Nucleus accumbens','Substantia nigra','Subthalamic nucleus']);
  const limbic=new Set(['Hippocampus','Basolateral complex','Central nucleus','Corticomedial group','Lateral nucleus','Septal nuclei','Mamillary body','Fornix']);
  return [
    define('whole','کل مغز','Whole brain',()=>true),
    define('vasculature','عروق','Vasculature',r=>['arteries','veins_sinuses'].includes(r.category),'#c87570'),
    {...define('willis','حلقهٔ ویلیس','Circle of Willis',r=>r.category==='arteries'&&willis.has(r.label),'#c87570'),noteFa:'رگ‌های موجودِ حلقه و ورودی آن؛ قطعات منبع ممکن است فراتر از خود حلقه امتداد داشته باشند.',noteEn:'Available circle vessels and inflow. Source meshes may extend beyond the ring itself.'},
    define('ventricles','بطن‌ها','Ventricles',r=>r.category==='ventricles','#85bbbe'),
    {...define('limbic','ساختارهای لیمبیک','Limbic structures',r=>limbic.has(r.label)||/cingulate|parahippocamp|fornix/i.test(r.label),'#b794c0'),noteFa:'مجموعهٔ ساختارهای لیمبیک موجود در این مدل؛ مرزبندی عملکردی این شبکه یگانه نیست.',noteEn:'Limbic structures available in this model; the network has no single universally fixed boundary.'},
    define('deep-grey','هسته‌های عمقی','Deep grey',r=>r.category==='deep_grey','#b794c0'),
    define('basal-ganglia','عقده‌های قاعده‌ای','Basal ganglia',r=>basal.has(r.label),'#b794c0'),
    define('thalamus','هسته‌های تالاموس','Thalamic nuclei',r=>thalamic.has(r.label),'#969bc9'),
    define('cranial-nerves','اعصاب مغزی','Cranial nerves',r=>r.category==='cranial_nerves','#d5cc8e'),
    define('meninges','مننژ و سخت‌شامه','Meninges & dura',r=>r.category==='meninges_dura','#c69abb')
  ].filter(p=>p.ids.length);
}
export function bodyPresets(records, scope, systems) {
  const result=[{id:'whole',fa:scope?'کل عضو':'کل بدن',en:scope?'Whole organ':'Whole body',color:'#b6c59f',ids:records.map(r=>r.id)}];
  // Organ-specific groups come from the sourced composition tree, not name guesses.
  for(const node of scope?.tree||[]) if(node.partIds.length)result.push({id:'group:'+node.id,fa:node.fa,en:node.en,ids:node.partIds,color:'#a5bca2'});
  for(const sys of systems) {
    const ids=records.filter(r=>r.system===sys.id).map(r=>r.id);
    if(ids.length&&ids.length<records.length)result.push({id:'system:'+sys.id,fa:sys.fa,en:sys.en,ids,color:sys.color||'#bb9d91'});
  }
  if(records.some(r=>r.system==='cardiovascular')) {
    for(const [id,fa,en,re,color] of [['arteries','سرخرگ‌ها','Arteries',/arter|aorta|pulmonary trunk/i,'#c87570'],['veins','وریدها','Veins',/vein|vena|venous|coronary sinus/i,'#909ab9']]) {
      const ids=records.filter(r=>r.system==='cardiovascular'&&re.test(r.label)).map(r=>r.id);
      if(ids.length)result.push({id,fa,en,ids,color});
    }
  }
  return result;
}
