import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {brainPresets,bodyPresets,sideMatches,resolvedSide} from '../dist/atlas-presets.js';
const read=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const [brain,body,catalog]=await Promise.all([read('dist/assets/manifest.json'),read('dist/assets/body/manifest.json'),read('dist/organ-catalog.json')]);
const brainViews=brainPresets(brain.nodes);
assert.equal(brainViews.length,10);
assert.equal(brainViews[0].ids.length,437);
const brainMap=new Map(brain.nodes.map(r=>[r.id,r]));
for(const p of brainViews){assert(p.ids.length);assert.equal(new Set(p.ids).size,p.ids.length);p.ids.forEach(id=>assert(brainMap.has(id)));}
assert(brainViews.find(p=>p.id==='willis').ids.every(id=>brainMap.get(id).category==='arteries'));
assert(brainViews.find(p=>p.id==='thalamus').ids.every(id=>brainMap.get(id).category==='diencephalon'));
assert(!brainViews.find(p=>p.id==='thalamus').ids.some(id=>/hypothalam|hypophysis/i.test(brainMap.get(id).label)));
let presetCount=0;
for(const organ of catalog.organs.filter(o=>!o.external)){
 const members=new Set(organ.partIds),rows=body.nodes.filter(r=>members.has(r.id));
 const presets=bodyPresets(rows,organ,body.systems.filter(s=>organ.systems.includes(s.id)));
 assert.equal(presets[0].ids.length,organ.count);assert.equal(new Set(presets.map(p=>p.id)).size,presets.length);
 for(const p of presets){assert(p.fa&&p.en);p.ids.forEach(id=>assert(members.has(id)));}
 presetCount+=presets.length;
}
const kidney=catalog.organs.find(o=>o.id==='kidneys');
const kidneys=body.nodes.filter(r=>kidney.partIds.includes(r.id)).map(r=>({...r,side:resolvedSide(r)}));
assert.equal(kidneys.filter(r=>sideMatches(r.side,'left')).length,9);
assert.equal(kidneys.filter(r=>sideMatches(r.side,'right')).length,9);
assert(sideMatches('median','left'));assert(!sideMatches('right','left'));
assert.equal(resolvedSide({label:'Intrarenal arteries of right kidney',side:'median'}),'right');
assert.equal(resolvedSide({label:'Left and right common trunk',side:'median'}),'median');
const report={passed:true,brainViews:brainViews.length,organViews:presetCount,kidneySides:{left:9,right:9},scopeLeaks:0};
await writeFile(new URL('../controls-validation.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(report);
const {tissueTemplate,tissueTemplateTopicCount}=await import('../dist/tissue-anatomy.js');
for(const [system,label,expected] of [['skeletal','Femur',true],['skeletal','Costal cartilage',true],['skeletal','Sinus of frontal bone',false],['muscular','Biceps brachii muscle',true],['muscular','Inguinal ligament',true],['muscular','Intermuscular gluteal bursae',false],['nervous','Median nerve',true],['nervous','Optic nerve',false],['cardiovascular','Femoral artery',true]]){
 const t=tissueTemplate({id:'test',system,label});assert.equal(!!t,expected,label);
 if(t){assert.equal(t.tree[0].partIds[0],'test');assert(t.tree[0].children.every(n=>n.partIds.length===0&&n.noteFa&&n.noteEn));}
}
console.log({sharedTissueTopics:tissueTemplateTopicCount,tissueClassification:'passed'});

assert.equal(tissueTemplate({id:'tooth',system:'skeletal',label:'Lower first premolar'}).tree[0].id,'tissue-tooth');
