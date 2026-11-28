import assert from 'node:assert/strict';
import fs from 'node:fs';
import {scopeFromQuery,destinationForRecord,organDestination,flattenComposition} from '../dist/organ-navigation.js';
const manifest=JSON.parse(fs.readFileSync(new URL('../dist/assets/body/manifest.json',import.meta.url)));
const catalog=JSON.parse(fs.readFileSync(new URL('../dist/organ-catalog.json',import.meta.url)));
const records=new Map(manifest.nodes.map(r=>[r.id,r]));
let compositionNodes=0,textOnly=0;
for(const organ of catalog.organs){
  assert.equal(new Set(organ.partIds).size,organ.count);
  const scope=scopeFromQuery(new URLSearchParams({organ:organ.id}),manifest,catalog);
  assert.equal(scope.members.size,organ.count);
  assert(scope.members.size>0);
  const nodes=flattenComposition(organ.tree);
  assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length,'Duplicate composition IDs: '+organ.id);
  for(const id of organ.partIds)assert(records.has(id),'Invalid model ID: '+id);
  for(const node of nodes){
    compositionNodes++;
    assert(node.fa&&node.en);
    assert(node.noteFa?.trim()&&node.noteEn?.trim(),'Missing bilingual role: '+organ.id+'/'+node.id);
    for(const id of node.partIds)assert(scope.members.has(id),'Part escaped organ: '+organ.id);
    for(const label of node.labels||[])assert(node.directPartIds.some(id=>records.get(id).label===label),'Unbound exact name: '+label);
    if(!node.partIds.length)textOnly++;
  }
  assert(organDestination(organ)==='organ.html?organ='+organ.id);
}
for(const record of manifest.nodes){
  const destination=destinationForRecord(record,catalog);
  if(destination==='organ.html?organ=brain')continue;
  const scope=scopeFromQuery(new URL(destination,'https://local.invalid/').searchParams,manifest,catalog);
  assert(scope.members.has(record.id),'Navigation loses clicked structure: '+record.name);
}
assert.throws(()=>scopeFromQuery(new URLSearchParams({organ:'nonexistent'}),manifest,catalog),/UNKNOWN_ORGAN/);
assert.throws(()=>scopeFromQuery(new URLSearchParams({structure:'nonexistent'}),manifest,catalog),/UNKNOWN_STRUCTURE/);
const heart=catalog.organs.find(o=>o.id==='heart');
assert(heart.partIds.some(id=>records.get(id).name==='Anterior interventricular artery'));
assert(!heart.partIds.some(id=>records.get(id).system==='nervous'));
const kidney=catalog.organs.find(o=>o.id==='kidneys');
assert(!flattenComposition(kidney.tree).find(n=>n.id==='nephron').partIds.length,'Nephron incorrectly represented as geometry');
for(const record of manifest.nodes){
  if(/\bmaxilla(?:ry)?\b/i.test(record.label)){
    assert.equal(record.region,'head','Maxillary anatomy escaped head: '+record.label);
    assert.equal(catalog.recordToOrgan[record.id],'head-region');
  }
  if(/\baxillary\b/i.test(record.label))assert.equal(record.region,'upper','Axillary anatomy escaped upper limb: '+record.label);
}
const result={passed:true,pages:catalog.organs.length,routableStructures:records.size,compositionNodes,textOnly};
console.log(JSON.stringify(result));fs.writeFileSync(new URL('../organ-validation.json',import.meta.url),JSON.stringify(result,null,2));
