import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
import {resolveAnatomyRecord, registeredGeometry} from '../dist/body-model.js';
const root=path.resolve(import.meta.dirname,'..'),vendor=path.join(root,'dist/vendor');
const require=createRequire(import.meta.url);
// Draco ships a CommonJS factory; load it explicitly even in this ESM project.
const decoderFile=path.join(root,'dist/assets/draco/draco_decoder.js');
const decoderModule={exports:{}};
new Function('module','exports','require','__dirname','__filename',fs.readFileSync(decoderFile,'utf8'))(decoderModule,decoderModule.exports,require,path.dirname(decoderFile),decoderFile);
const draco=await decoderModule.exports();
// The same GLTFLoader used in the browser, with only Node import resolution changed.
let utils=fs.readFileSync(path.join(vendor,'BufferGeometryUtils.js'),'utf8').replace(/from 'three'/g,`from '${pathToFileURL(path.join(vendor,'three.module.js')).href}'`);
const utilsURL='data:text/javascript;base64,'+Buffer.from(utils).toString('base64');
let source=fs.readFileSync(path.join(vendor,'GLTFLoader.js'),'utf8').replace(/from 'three'/g,`from '${pathToFileURL(path.join(vendor,'three.module.js')).href}'`).replace("'./BufferGeometryUtils.js'",JSON.stringify(utilsURL));
const {GLTFLoader}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const decoder={preload(){},decodeDracoFile(buffer,callback,ids,types,color,onError){try{const d=new draco.Decoder(),g=new draco.Mesh(),b=new draco.DecoderBuffer();const arr=new Int8Array(buffer);b.Init(arr,arr.length);const status=d.DecodeBufferToMesh(b,g);assert(status.ok(),status.error_msg());const geometry=new THREE.BufferGeometry();for(const [name,id]of Object.entries(ids)){const attr=d.GetAttributeByUniqueId(g,id),Type=globalThis[types[name]],count=g.num_points()*attr.num_components(),bytes=count*Type.BYTES_PER_ELEMENT;const typeCode={Float32Array:draco.DT_FLOAT32,Uint16Array:draco.DT_UINT16,Uint32Array:draco.DT_UINT32,Uint8Array:draco.DT_UINT8,Int8Array:draco.DT_INT8,Int16Array:draco.DT_INT16}[types[name]];const ptr=draco._malloc(bytes);d.GetAttributeDataArrayForAllPoints(g,attr,typeCode,bytes,ptr);const array=new Type(draco.HEAPF32.buffer,ptr,count).slice();draco._free(ptr);geometry.setAttribute(name,new THREE.BufferAttribute(array,attr.num_components()));}const size=g.num_faces()*3,ptr=draco._malloc(size*4);d.GetTrianglesUInt32Array(g,size*4,ptr);const indices=new Uint32Array(draco.HEAPF32.buffer,ptr,size).slice();draco._free(ptr);geometry.setIndex(new THREE.BufferAttribute(indices,1));draco.destroy(b);draco.destroy(g);draco.destroy(d);callback(geometry);}catch(e){onError(e);}}};

// Actual app, reference GLB, OrbitControls, and graphics lifecycle; GPU and DOM
// are replaced. This does not test shader output, layout, or visual quality.
class Events {
  listeners = new Map();
  addEventListener(type, fn) { if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn); }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
  emit(type, event={}) { for(const fn of [...this.listeners.get(type)||[]])fn(event); }
}
const nodes = new Map(), translated = [];
class Element extends Events {
  constructor(tag='DIV') { super();this.tagName=tag;this.style={};this.dataset={};this.attributes={};this.children=[];this.clientWidth=800;this.clientHeight=900;this.width=1;this.height=1;this.classList={toggle(){},remove(){}};this.textContent='';this.value=''; }
  set innerHTML(value) { this.html=value;indexMarkup(value); }
  get innerHTML() { return this.html||''; }
  setAttribute(k,v) { this.attributes[k]=v; }
  removeAttribute(k) { delete this.attributes[k]; }
  appendChild(child) { this.children.push(child); }
  getBoundingClientRect() { return {left:0,top:0,width:this.clientWidth,height:this.clientHeight}; }
  getRootNode() { return document; }
  toDataURL() { return 'data:image/png;base64,'; }
  click() { this.clicked=true; }
}
function indexMarkup(html) {
  for(const m of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/g))if(!nodes.has('#'+m[2]))nodes.set('#'+m[2],new Element(m[1].toUpperCase()));
}
const html=fs.readFileSync(path.join(root,'dist/dissection.html'),'utf8');indexMarkup(html);
for(const m of html.matchAll(/<([a-z]+)[^>]*\bdata-fa="([^"]*)"[^>]*data-en="([^"]*)"[^>]*>/g)){const el=new Element(m[1].toUpperCase());el.dataset={fa:m[2],en:m[3]};translated.push(el);}
globalThis.document=Object.assign(new Events(),{hidden:false,documentElement:{},createElement:tag=>new Element(tag.toUpperCase()),querySelector(selector){if(!nodes.has(selector))nodes.set(selector,new Element());return nodes.get(selector);},querySelectorAll(selector){return selector==='[data-fa]'?translated:[];}});
globalThis.window=Object.assign(new Events(),{devicePixelRatio:2,visualViewport:Object.assign(new Events(),{scale:1}),matchMedia:()=>new Events()});
globalThis.localStorage={data:new Map(),getItem(k){return this.data.get(k)??null;},setItem(k,v){this.data.set(k,v);}};
globalThis.ResizeObserver=class{observe(){}disconnect(){}};
const frames=new Map();let frameId=0,time=0,rendered=0;
globalThis.requestAnimationFrame=fn=>{frames.set(++frameId,fn);return frameId;};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
class Renderer {
  constructor(options) { this.options=options;this.domElement=new Element('CANVAS');this.capabilities={maxTextureSize:8192};this.shadowMap={}; }
  setPixelRatio(v) { assert.equal(v,1); }
  setSize(w,h,style) { assert.equal(style,false);this.domElement.width=w;this.domElement.height=h; }
  getContext() { return {MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,getParameter:key=>key===1?[8192,8192]:8192}; }
  render(scene,camera) { scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);rendered++; }
}
const bytes=fs.readFileSync(path.join(root,'dist/assets/brain.glb'));
const loader=new GLTFLoader();loader.setDRACOLoader(decoder);
const sourceBrain=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
class LocalLoader {setDRACOLoader(){}async loadAsync(){return sourceBrain;}}
globalThis.__brainTest={Renderer,LocalLoader,mount(){return {refresh(){}};}};
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,'dist',url),'utf8'))});
let orbitCode=fs.readFileSync(path.join(vendor,'OrbitControls.js'),'utf8').replace("from 'three'",`from '${pathToFileURL(path.join(vendor,'three.module.js')).href}'`);
const orbitURL='data:text/javascript;base64,'+Buffer.from(orbitCode).toString('base64');

let code=fs.readFileSync(path.join(root,'dist/dissection.js'),'utf8')
  .replace("import {OrbitControls} from './vendor/OrbitControls.js';", "const OrbitControls=globalThis.__benchControls;")
  .replace("import {GLTFLoader} from './vendor/GLTFLoader.js';","const GLTFLoader=globalThis.__brainTest.LocalLoader;")
  .replace("import {DRACOLoader} from './vendor/DRACOLoader.js';","const DRACOLoader=class{setDecoderPath(){}dispose(){}};")
  .replace(/from '(\.\/[^']+)'/g,(_,url)=>`from '${new URL(url,pathToFileURL(path.join(root,'dist/dissection.js'))).href}'`)
  .replace('new THREE.WebGLRenderer(', 'new globalThis.__brainTest.Renderer(')
  .replace(/init\(\);\s*$/, 'await init();');
globalThis.__benchControls=(await import(orbitURL)).OrbitControls;
const {prepareDissection,offsetAt,frameDissection,benchDirection}=await import('../dist/dissection-layout.js');
const {brainChapters}=await import('../dist/brain-chapters.js');
const {registeredBrainMeshes}=await import('../dist/brain-geometry.js');
const allRecords=JSON.parse(fs.readFileSync(path.join(root,'dist/assets/manifest.json'))).nodes;
const chapters=brainChapters(allRecords);
let layoutChecks=0;
for(const chapter of chapters){
 assert(chapter.families.every(f=>f.parts.length>0));
 assert.equal(chapter.ids.length,new Set(chapter.families.flatMap(f=>f.parts.map(p=>p.id))).size);
 assert.equal(chapter.ids.length,chapter.families.reduce((n,f)=>n+f.parts.length,0),'No duplicated parcels');
 const {meshes,bounds}=registeredBrainMeshes(sourceBrain.scene,new Map(chapter.ids.map(id=>[id,allRecords.find(r=>r.id===id)])),r=>chapter.byPart.get(r.id).color);
 for(const aspect of [.5,1,2]){
  const offsets=prepareDissection(chapter.families,bounds,aspect);
  const items=chapter.ids.map(id=>({box:bounds.get(id),shift:offsetAt(new THREE.Vector3(),offsets.get(id),1)}));
  // A bounding sphere around each parcel must remain clear of every other.
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
   const a=items[i].box.getBoundingSphere(new THREE.Sphere()),b=items[j].box.getBoundingSphere(new THREE.Sphere());
   a.center.add(items[i].shift);b.center.add(items[j].shift);
   assert(a.center.distanceTo(b.center)>a.radius+b.radius,'Overlapping dissected parcels');layoutChecks++;
  }
  const camera=new THREE.PerspectiveCamera(36,aspect,.005,100),controls=new __benchControls(camera,new Element('CANVAS'));
  frameDissection(camera,controls,items,aspect,benchDirection);camera.updateMatrixWorld();
  for(const item of items)for(const x of [item.box.min.x,item.box.max.x])for(const y of [item.box.min.y,item.box.max.y])for(const z of [item.box.min.z,item.box.max.z]){
   const p=new THREE.Vector3(x,y,z).add(item.shift).project(camera);
   assert(Math.abs(p.x)<=1.001&&Math.abs(p.y)<=1.001&&Math.abs(p.z)<=1.001,'Camera clips separated geometry');
  }
  controls.dispose();
 }
 for(const m of meshes){m.geometry.dispose();m.material.dispose();}
}

const {showOnlyBrainPart}=await import('../dist/brain-vr-model.js');
const {validSelection,selectionPacket,parseRoom}=await import('../dist/brain-class.js');
const full=registeredBrainMeshes(sourceBrain.scene,new Map(allRecords.map(r=>[r.id,r])),()=>0xbc948b).meshes;
const specimen=new THREE.Group();specimen.add(...full);
const ids=new Set(allRecords.map(r=>r.id));
assert(!validSelection({type:'brain-selection',v:1,id:99999,revision:1},ids));
assert(!validSelection({type:'brain-selection',v:1,id:0,revision:-1},ids));
assert(!validSelection({type:'brain-selection',v:1,id:null,ids:[0,0],revision:1},ids));
assert(!validSelection({type:'brain-selection',v:1,id:null,ids:[99999],revision:1},ids));
const wholePacket=selectionPacket([...ids],5);assert(validSelection(wholePacket,ids));
assert(showOnlyBrainPart(full,specimen,wholePacket.ids));assert(full.every(m=>m.visible));
const subset=chapters[0].ids;
showOnlyBrainPart(full,specimen,subset);assert(full.every(m=>m.visible===subset.includes(m.userData.bx_id)));
showOnlyBrainPart(full,specimen,null);assert(full.every(m=>!m.visible));
for(const chapter of chapters){
 const packet=selectionPacket(chapter.ids[0],1);assert(validSelection(packet,ids));
 const original=full.filter(m=>m.userData.bx_id===packet.id).map(m=>m.geometry.attributes.position.array.slice());
 assert(showOnlyBrainPart(full,specimen,packet.id));assert(full.every(m=>!m.visible||m.userData.bx_id===packet.id));
 full.filter(m=>m.visible).forEach((m,i)=>assert.deepEqual(m.geometry.attributes.position.array,original[i]));
 showOnlyBrainPart(full,specimen,null);assert(full.every(m=>!m.visible));
}
assert(parseRoom('#room='+'a'.repeat(24)+'&key='+'b'.repeat(32)));assert.equal(parseRoom('#room=bad'),null);
console.log('VR policy: selected-only geometry and blank state passed');
for(const chapter of chapters){
 globalThis.location={search:'?chapter='+chapter.id};
 await import('data:text/javascript;base64,'+Buffer.from(code+'\n// '+chapter.id).toString('base64'));
 const atlas=window.brainBench;assert.equal(atlas.chapter.id,chapter.id);
 function settle(){for(let i=0;i<200&&frames.size;i++){const queue=[...frames.values()];frames.clear();time+=16.67;for(const fn of queue)fn(time);}assert.equal(frames.size,0);}
 settle();
 assert.equal(new Set(atlas.meshes.map(m=>m.userData.bx_id)).size,chapter.ids.length);
 const original=atlas.meshes.map(m=>m.geometry.attributes.position.array.slice());
 for(const value of [50,100,0]){nodes.get('#benchSpread').oninput({target:{value}});settle();assert.equal(atlas.spread,value/100);}
 for(const family of chapter.families){
  atlas.changeFamily(family.key);settle();assert.equal(atlas.meshes.filter(m=>m.visible).length,atlas.meshes.filter(m=>family.parts.some(p=>p.id===m.userData.bx_id)).length);
  atlas.selectPart(family.parts[0].id);settle();
  assert(nodes.get('#benchDetail').innerHTML.includes('inspectOnly'));
  nodes.get('#inspectOnly').onclick();settle();assert(atlas.meshes.every(m=>!m.visible||m.userData.bx_id===atlas.selected));
  nodes.get('#inspectOnly').onclick();settle();
 }
 nodes.get('#benchNote').oninput({target:{value:'یادداشت آزمایشی'}});
 nodes.get('#benchLang').onclick();settle();assert.equal(nodes.get('#benchNote').value,'یادداشت آزمایشی');
 nodes.get('#benchQuality').onchange({target:{value:'maximum'}});settle();
 assert.equal(atlas.graphics.quality,'maximum');
 for(let i=0;i<atlas.meshes.length;i++)assert.deepEqual(atlas.meshes[i].geometry.attributes.position.array,original[i]);
 atlas.graphics.dispose();atlas.controls.dispose();
 console.log(chapter.id+': full-resolution specimens, subgroup isolation, notes and reassembly passed');
}
const report={passed:true,chapters:chapters.length,families:chapters.reduce((n,c)=>n+c.families.length,0),layoutChecks,geometryPreserved:true,renderer:'stub; browser QA recorded separately'};
fs.writeFileSync(path.join(root,'dissection-validation.json'),JSON.stringify(report,null,2)+'\n');
