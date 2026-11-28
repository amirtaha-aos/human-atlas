import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import * as THREE from '../../web/dist/vendor/three.module.js';
import {resolveAnatomyRecord, registeredGeometry} from '../../web/dist/body-model.js';
const root=path.resolve(import.meta.dirname,'../../web'),vendor=path.join(root,'dist/vendor');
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


const raw=fs.readFileSync(path.join(root,'dist/assets/brain.glb'));
const loader=new GLTFLoader();loader.setDRACOLoader(decoder);
const gltf=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
const {registeredBrainMeshes}=await import(pathToFileURL(path.join(root,'dist/brain-geometry.js')).href);
const records=JSON.parse(fs.readFileSync(path.join(root,'dist/assets/manifest.json'))).nodes;
const {meshes}=registeredBrainMeshes(gltf.scene,new Map(records.map(r=>[r.id,r])),()=>0xffffff);
let bytes=12,vertices=0,triangles=0;
for(const m of meshes){const g=m.geometry;vertices+=g.attributes.position.count;triangles+=g.index.count/3;bytes+=12+g.attributes.position.count*24+g.index.count*4;}
assert.equal(new Set(meshes.map(m=>m.userData.bx_id)).size,437);assert.equal(triangles,1383522);
const binary=Buffer.allocUnsafe(bytes);let at=0;
const uint=n=>{binary.writeUInt32LE(n,at);at+=4;};const float=n=>{binary.writeFloatLE(n,at);at+=4;};
uint(0x314e5242);uint(1);uint(meshes.length);
for(const m of meshes){const g=m.geometry,p=g.attributes.position,n=g.attributes.normal;uint(m.userData.bx_id);uint(p.count);uint(g.index.count);
for(let i=0;i<p.count;i++){float(p.getX(i)/12.212);float(p.getY(i)/12.212);float(p.getZ(i)/12.212);}
for(let i=0;i<n.count;i++){float(n.getX(i));float(n.getY(i));float(n.getZ(i));}
for(let i=0;i<g.index.count;i++)uint(g.index.getX(i));}
assert.equal(at,bytes);
const output=path.resolve(import.meta.dirname,'../Setup/brain-meshes.bytes');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,binary);
console.log(JSON.stringify({output,ids:437,primitives:meshes.length,vertices,triangles,bytes},null,2));
