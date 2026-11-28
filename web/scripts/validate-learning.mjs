import assert from 'node:assert/strict';
import fs from 'node:fs';
const SCENES=['circulation','lung','gut','nephron','neuron','eye','metabolic','immune','joint','reproductive','skin'];
const MECHANISMS=Object.fromEntries(['obstruction','inflammation','leak','weakness','stiffness','loss','overactivity','irregular','reflux','deposits','infection','dilation'].map(x=>[x,true]));
const root=new URL('../dist/',import.meta.url),read=n=>fs.readFileSync(new URL(n,root),'utf8');
const data=JSON.parse(read('learning-data.json')),catalog=JSON.parse(read('organ-catalog.json')),eye=JSON.parse(read('eye-anatomy.json')),brain=JSON.parse(read('anatomy.json'));
assert.equal(data.diseases.length,100);assert.equal(data.processes.length,11);assert.equal(catalog.organs.length,38);
const organs=new Set(catalog.organs.map(o=>o.id)),systems=new Set(['cardio','respiratory','digestive','renal','neuro','eye','endocrine','immune','musculoskeletal','reproductive','skin']);
const strings=(obj,keys,id)=>keys.forEach(k=>assert(typeof obj?.[k]==='string'&&obj[k].trim(),`${id}: ${k}`));
const sources=new Set();
for(const [kind,rows]of Object.entries({process:data.processes,disease:data.diseases})){
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 for(const r of rows){strings(r,['id','fa','en','mechanismFa','mechanismEn'],r.id);assert(/^[a-z0-9-]+$/.test(r.id));assert(SCENES.includes(r.scene),r.id);assert(systems.has(r.system),r.id);assert(r.organIds.length);r.organIds.forEach(id=>assert(organs.has(id),r.id+': organ '+id));assert.equal(r.stages.length,3);r.stages.forEach(s=>strings(s,['fa','en'],r.id));strings(r.question,['fa','en','answerFa','answerEn'],r.id);assert(r.sources.length);r.sources.forEach(s=>{strings(s,['title','url'],r.id);assert.equal(new URL(s.url).protocol,'https:');sources.add(s.url);});
 if(kind==='disease'){strings(r.visual,['mode','targetFa','targetEn'],r.id);assert(r.visual.mode in MECHANISMS,r.id);assert(r.effects.length>0&&r.effects.length<=3);r.effects.forEach(e=>{strings(e,['organId','fa','en'],r.id);assert(organs.has(e.organId));assert(r.organIds.includes(e.organId),r.id+': effect not in organIds');});assert(data.processes.some(p=>p.scene===r.scene),r.id);}
 }
}
let topicCount=0;
for(const organ of catalog.organs){strings(organ,['fa','en','summaryFa','summaryEn'],organ.id);let topics=[];const walk=nodes=>nodes.forEach(n=>{topics.push(n);walk(n.children||[]);});if(organ.id==='brain')topics=brain.map(t=>({...t,noteFa:t.descriptionFa,noteEn:t.descriptionEn}));else if(organ.id==='eye')topics=eye.groups.flatMap(g=>g.topics).map(t=>({...t,noteFa:t.descriptionFa,noteEn:t.descriptionEn}));else if(organ.tree?.length)walk(organ.tree);else topics=data.regionTopics[organ.id]||[];assert(topics.length,organ.id);assert.equal(new Set(topics.map(t=>t.id)).size,topics.length,organ.id+' duplicate topic ids');topics.forEach(t=>strings(t,['id','fa','en','noteFa','noteEn'],organ.id+':'+t.id));topicCount+=topics.length;}
for(const n of ['index.html','organ.html','eye-view.html','brain-view.html'])assert(read(n).includes('class="learn-link"'),n);
for(const m of read('learn.html').matchAll(/<[^>]*data-fa="([^"]*)"[^>]*>/g)){assert(m[1].trim());assert(/data-en="[^"]+"/.test(m[0]),m[0]);}
assert(read('learning.js').includes('mountAnatomyMotion'));assert(!read('learning.js').includes('mountMotion('));assert(read('learn.html').includes('three-motion-host'));
const report={release:data.version,passed:true,processes:data.processes.length,diseases:data.diseases.length,organLessons:catalog.organs.length,anatomyTopics:topicCount,sourceURLs:sources.size,rendering:'WebGL 3D anatomical geometry with qualitative educational overlays',systems:Object.fromEntries([...systems].map(s=>[s,data.diseases.filter(d=>d.system===s).length])),bilingualComplete:true};
fs.writeFileSync(new URL('../learning-validation.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
