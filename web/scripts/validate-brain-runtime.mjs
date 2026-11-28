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
const html=fs.readFileSync(path.join(root,'dist/brain-view.html'),'utf8');indexMarkup(html);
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
let code=fs.readFileSync(path.join(root,'dist/app.js'),'utf8')
  .replace("from 'three'",`from '${pathToFileURL(path.join(vendor,'three.module.js')).href}'`)
  .replace("'./vendor/OrbitControls.js'",JSON.stringify(orbitURL))
  .replace("import {GLTFLoader} from './vendor/GLTFLoader.js';","const GLTFLoader=globalThis.__brainTest.LocalLoader;")
  .replace("import {DRACOLoader} from './vendor/DRACOLoader.js';","const DRACOLoader=class{setDecoderPath(){}dispose(){}};")
  .replace(/import \{mountAtlasControls\} from '[^']+';/,"const mountAtlasControls=globalThis.__brainTest.mount;")
  .replace(/from '(\.\/[^']+)'/g,(_,url)=>`from '${new URL(url,pathToFileURL(path.join(root,'dist/app.js'))).href}'`)
  .replace('new THREE.WebGLRenderer(', 'new globalThis.__brainTest.Renderer(')
  .replace(/init\(\);\s*$/, 'await init();');
const errors=[],originalError=console.error;
console.error=(...a)=>{errors.push(a.map(String).join(' '));originalError(...a);};
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
assert.equal(errors.length,0);
const atlas=window.neuroAtlas;assert(atlas,'Application failed to initialize');
function flush(count=1){for(let i=0;i<count&&frames.size;i++){const queue=[...frames.values()];frames.clear();time+=16.67;for(const fn of queue)fn(time);}}
function settle(){flush(200);assert.equal(frames.size,0,'View did not settle');}
settle();
assert.equal(atlas.records.length,437);
assert.equal(new Set(atlas.meshes.map(m=>m.userData.bx_id)).size,437);
assert.equal(atlas.meshes.length,563);
assert.equal(atlas.renderer.domElement.width,2400);
assert.equal(atlas.renderer.options.antialias,true);
for(const id of ['frontal','parietal','temporal','occipital','insula','cingulate','limbic']){
 document.querySelector('#chapterSelect').onchange({target:{value:id}});settle();
 const chapterIds=new Set((await import('../dist/brain-chapters.js')).brainChapters(atlas.records).find(c=>c.id===id).ids);
 const members=atlas.meshes.filter(m=>chapterIds.has(m.userData.bx_id));assert(members.length>1&&members.length<atlas.meshes.length);
 assert(members.every(m=>Math.abs(m.position.x-2.6)<.001));
 document.querySelector('#chapterDetach').onclick();settle();assert(members.every(m=>m.position.length()<.001));
}
document.querySelector('#foldLight').onchange({target:{checked:true}});settle();atlas.reset();settle();
const originals=atlas.meshes.map(m=>({position:m.geometry.attributes.position.array.slice(),normal:m.geometry.attributes.normal.array.slice(),index:m.geometry.index?.array.slice()}));
let vertices=0,triangles=0;
for(const m of atlas.meshes){const {position,normal}=m.geometry.attributes;vertices+=position.count;triangles+=(m.geometry.index?.count||position.count)/3;assert.equal(normal.count,position.count);for(let i=0;i<normal.count;i++)assert(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<0.01);}
assert.equal(triangles,1383522);

const zoomBefore=atlas.camera.position.distanceTo(atlas.controls.target);
document.querySelector('#zoomIn').onclick();settle();assert(atlas.camera.position.distanceTo(atlas.controls.target)<zoomBefore);
assert.equal(atlas.renderer.domElement.width,2400,'Camera zoom must not reduce raster resolution');
atlas.renderer.domElement.emit('wheel',{deltaY:-100,deltaMode:0,clientX:400,clientY:450,preventDefault(){}});settle();
assert(atlas.camera.position.distanceTo(atlas.controls.target)<zoomBefore*.8);
for(let i=0;i<70;i++)document.querySelector('#zoomIn').onclick();settle();
assert(atlas.camera.position.distanceTo(atlas.controls.target)>=atlas.controls.minDistance-1e-8);

document.querySelector('#brainQuality').onchange({target:{value:'maximum'}});settle();
assert.equal(atlas.graphics.quality,'maximum');assert.equal(localStorage.getItem('brain-quality'),'maximum');
assert.equal(atlas.renderer.domElement.width,3200);
document.querySelector('#language').onclick();settle();
assert.equal(document.documentElement.lang,'en');assert.equal(document.documentElement.dir,'ltr');
assert.equal(document.querySelector('#brainQuality').value,'maximum');
assert(translated.some(el=>el.textContent==='Image quality'));assert(translated.some(el=>el.textContent==='Maximum'));
document.querySelector('#language').onclick();settle();assert.equal(document.documentElement.dir,'rtl');
assert(translated.some(el=>el.textContent==='کیفیت تصویر'));

const part=atlas.records.find(r=>r.category==='deep_grey');atlas.select(part.id);settle();
const cortex=atlas.meshes.filter(m=>atlas.records.find(r=>r.id===m.userData.bx_id).category==='cortex');
assert(cortex.every(m=>!m.castShadow&&!m.receiveShadow),'Ghost cortex must not obscure the deep nuclei with opaque shadows');
document.querySelector('#detach').onclick();settle();
assert(atlas.state.detached.has(part.id));
const selected=atlas.meshes.filter(m=>m.userData.bx_id===part.id);
assert(selected.every(m=>m.position.length()>1));
document.querySelector('#isolate').onclick();settle();assert(atlas.meshes.every(m=>!m.visible||m.userData.bx_id===part.id));
document.querySelector('#detach').onclick();settle();assert(!atlas.state.detached.has(part.id));
atlas.reset();settle();
document.querySelector('#explode').oninput({target:{value:'80'}});settle();assert(atlas.meshes.every(m=>m.position.length()>0.5));
atlas.reset();settle();assert(atlas.meshes.every(m=>m.position.length()<1e-6));
document.querySelector('#spin').onclick();flush(3);assert(frames.size>0);
document.querySelector('#spin').onclick();settle();
document.querySelector('#screenshot').onclick();
for(let i=0;i<atlas.meshes.length;i++){
  assert.deepEqual(atlas.meshes[i].geometry.attributes.position.array,originals[i].position);
  assert.deepEqual(atlas.meshes[i].geometry.attributes.normal.array,originals[i].normal);
  assert.deepEqual(atlas.meshes[i].geometry.index?.array,originals[i].index);
}
atlas.graphics.dispose();atlas.controls.dispose();assert.equal(errors.length,0);
const report={date:'2026-11-22',passed:true,structures:437,primitives:563,vertices,triangles,realGeometry:true,realOrbitControls:true,cameraAndWheelZoom:true,qualityPersistsAcrossLanguageSwitch:true,detachReattach:true,explodeReset:true,transparentCortexDoesNotCastShadows:true,sourceVerticesNormalsIndicesUnchanged:true,renderedFrames:rendered,renderer:'Stub; not a screenshot or GPU output test'};
fs.writeFileSync(path.join(root,'brain-runtime-validation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
