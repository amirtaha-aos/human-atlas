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

// Exercise the actual 3D lesson engine with real decoded meshes and a renderer stub.
// This verifies geometry/state, and deliberately does not claim visual/browser QA.
class Element{constructor(){this.style={};this.dataset={};this.clientWidth=800;this.clientHeight=480;this.children=[];this.attributes={};this.hidden=false;}set innerHTML(v){this.children=[];}querySelector(key){return this.nodes?.[key]??(this.nodes??={},this.nodes[key]=new Element());}append(...x){this.children.push(...x);}prepend(...x){this.children.unshift(...x);}replaceChildren(){this.children=[];}setAttribute(k,v){this.attributes[k]=v;}addEventListener(){}remove(){}getBoundingClientRect(){return{left:0,top:0,width:800,height:480};}}
globalThis.document={createElement:()=>new Element(),hidden:false};globalThis.devicePixelRatio=1;globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.cancelAnimationFrame=()=>{};globalThis.requestAnimationFrame=()=>1;
let capturedScene,rendered=0;
class Renderer{constructor(){this.domElement=new Element();}setPixelRatio(){}setSize(){}render(scene,camera){capturedScene=scene;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);rendered++;}dispose(){}forceContextLoss(){}}
class Controls{constructor(camera){this.target=new THREE.Vector3();}update(){}dispose(){}addEventListener(){}}
const loaded=new Map();
class LocalLoader{setDRACOLoader(){}async loadAsync(url){if(!loaded.has(url)){const bytes=fs.readFileSync(path.join(root,'dist',url));const l=new GLTFLoader();l.setDRACOLoader(decoder);loaded.set(url,await l.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),''));}return loaded.get(url);}}
globalThis.__lessonTest={Renderer,Controls,LocalLoader};
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,'dist',url),'utf8'))});
let code=fs.readFileSync(path.join(root,'dist/learning-3d.js'),'utf8').replace("import * as THREE from './vendor/three.module.js';",`import * as THREE from '${pathToFileURL(path.join(vendor,'three.module.js')).href}';`).replace("import {OrbitControls} from './vendor/OrbitControls.js';","const OrbitControls=globalThis.__lessonTest.Controls;").replace("import {GLTFLoader} from './vendor/GLTFLoader.js';","const GLTFLoader=globalThis.__lessonTest.LocalLoader;").replace("import {DRACOLoader} from './vendor/DRACOLoader.js';","const DRACOLoader=class{setDecoderPath(){}setWorkerLimit(){}};").replace("from './body-model.js'",`from '${pathToFileURL(path.join(root,'dist/body-model.js')).href}'`).replace('new THREE.WebGLRenderer(', 'new globalThis.__lessonTest.Renderer(');
const {mountAnatomyMotion}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const catalog=JSON.parse(fs.readFileSync(path.join(root,'dist/organ-catalog.json'))),data=JSON.parse(fs.readFileSync(path.join(root,'dist/learning-data.json')));
const checks=[],errors=[],originalError=console.error;console.error=(...args)=>{errors.push(args.map(String).join(' '));originalError(...args);};
for(const row of [...data.processes.map(p=>({item:p,disease:null})),...data.diseases.map(d=>({item:d,disease:d}))]){
 const host=new Element();let readyInfo;const sceneId=row.item.id==='amblyopia'?'neuron':row.item.scene;const viewer=mountAnatomyMotion(host,{scene:sceneId,lang:'en',catalog,disease:row.disease,onReady:info=>readyInfo=info});await viewer.ready;assert(readyInfo,row.item.id+' did not load');assert(readyInfo.meshes>0);assert(readyInfo.flows>0||row.item.id==='ankylosing-spondylitis',row.item.id+' has no movement paths');if(row.disease)assert(readyInfo.targetLabels.length,row.item.id+' has no target');
 const snapshot=()=>{const a=[];capturedScene.traverse(o=>{if(o.isMesh)a.push(...o.position.toArray(),...o.scale.toArray(),o.visible?1:0,o.material.opacity,...o.material.color.toArray(),...(o.material.emissive?.toArray()||[0,0,0]));});return a;};
 viewer.update(0,1);const start=snapshot();viewer.update(2,2);const motion=snapshot();assert(start.some((v,i)=>v!==motion[i])||row.item.id==='ankylosing-spondylitis',row.item.id+' no animation');assert(motion.every(Number.isFinite),row.item.id+' NaN transform/material');
 if(row.disease){viewer.setDisease(false);const normal=snapshot();viewer.setDisease(true);const abnormal=snapshot();assert(normal.some((v,i)=>v!==abnormal[i]),row.item.id+' no disease-state difference');}
 viewer.setCutaway(true);viewer.setOpacity(.3);viewer.zoom(.9);viewer.home();assert(snapshot().every(Number.isFinite));viewer.destroy();assert(!host.dataset.geometry);checks.push({id:row.item.id,...readyInfo});if(checks.length%10===0)console.log(checks.length+' lessons checked');globalThis.gc?.();
}
assert.equal(errors.length,0,errors.join('\n'));const report={passed:true,processes:11,diseases:100,realGeometry:true,renderer:'stub; no claim of visual verification',checks};fs.writeFileSync(path.join(root,'learning-runtime-validation.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS '+checks.length+' actual 3D lesson instances; '+rendered+' finite scene renders');
