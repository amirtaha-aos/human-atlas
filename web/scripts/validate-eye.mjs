import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeRetina,makeCornea,makeCells,prepareParts} from '../dist/eye-micro-model.js';
const root=new URL('../dist/',import.meta.url),read=n=>JSON.parse(fs.readFileSync(new URL(n,root)));
const content=read('eye-anatomy.json'),meta=read('assets/eye/manifest.json');
const topics=content.groups.flatMap(g=>g.topics),byId=new Map(topics.map(t=>[t.id,t])),sourceIds=new Set(content.sources.map(s=>s.id));
assert.equal(byId.size,topics.length);assert.equal(sourceIds.size,content.sources.length);
const glb=fs.readFileSync(new URL('assets/eye/hra-eye.glb',root));assert(glb.length<25*1024*1024);assert.equal(glb.readUInt32LE(0),0x46546c67);
const gltf=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)).trim());
const refkeys=new Set(['retina','fovea','macula','optic-disc','palpebral-upper','palpebral-lower','vitreous','cornea','conjunctiva','iris','trabecular','ciliary-body','ciliary-muscle','aqueous','schlemm','lens','limbus','ora-serrata','zonules','ciliary-processes','pupil','choroid','sclera']);
assert.equal(gltf.nodes.filter(n=>n.mesh!==undefined).length,23);
const keys=new Set(refkeys);let microMeshes=0;const views={};
for(const[name,make]of Object.entries({retina:makeRetina,cornea:makeCornea,cells:makeCells})){
 const model=make(),parts=prepareParts(model,'schematic');views[name]=new Set(parts.map(p=>p.userData.eyeKey)).size;
 for(const p of parts){keys.add(p.userData.eyeKey);assert(p.userData.basePosition);assert(p.userData.explode);for(const n of p.geometry.attributes.position.array)assert(Number.isFinite(n));microMeshes++;}
}
for(const t of topics){
 for(const k of ['fa','en','descriptionFa','descriptionEn','functionFa','functionEn'])assert(t[k]?.trim(),`${t.id}: ${k}`);
 assert(/[\u0600-\u06ff]/.test(t.fa));assert(!/[\u0600-\u06ff]/.test(t.en));assert(['gross','histology','cell'].includes(t.level));
 assert(t.sourceIds.length);for(const id of t.sourceIds)assert(sourceIds.has(id),id);
 assert(!t.geometryKey||keys.has(t.geometryKey),`${t.id}: unknown geometry ${t.geometryKey}`);
 const visited=new Set([t.id]);let parent=t.parentId;
 while(parent){assert(byId.has(parent),parent);assert(!visited.has(parent),'Parent cycle');visited.add(parent);parent=byId.get(parent).parentId;}
}
for(const key of keys)assert(topics.some(t=>t.geometryKey===key),'Geometry without entry: '+key);
for(const s of content.sources)assert.equal(new URL(s.url).protocol,'https:');
const report={passed:true,topics:topics.length,groups:content.groups.length,sources:content.sources.length,referenceMeshes:23,geometryTopics:topics.filter(t=>t.geometryKey).length,schematicViews:views,schematicMeshes:microMeshes,modelBytes:glb.length,bilingualFieldsValidated:true,parentLinksValidated:true};
fs.writeFileSync(new URL('../eye-validation.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(report);
