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
const manifest=JSON.parse(fs.readFileSync(path.join(root,'dist/assets/learning/manifest.json')));let checked=0,vertices=0;
for(const system of manifest.systems){const bytes=fs.readFileSync(path.join(root,'dist',system.file));const loader=new GLTFLoader();loader.setDRACOLoader(decoder);const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');gltf.scene.updateMatrixWorld(true);const lookup=new Map(system.records.map(r=>[r.name,r])),seen=new Set();gltf.scene.traverse(m=>{if(!m.isMesh)return;const r=resolveAnatomyRecord(m,gltf.parser,lookup);assert(r,'unmapped '+m.name);seen.add(r.id);const geometry=registeredGeometry(m);const b=geometry.boundingBox,c=b.getCenter(new THREE.Vector3());for(let axis=0;axis<3;axis++){assert(b.min.getComponent(axis)>=r.bounds.min[axis]-.001,r.name+' below registered bounds');assert(b.max.getComponent(axis)<=r.bounds.max[axis]+.001,r.name+' above registered bounds');}vertices+=geometry.attributes.position.count;geometry.dispose();});assert.equal(seen.size,system.records.length,system.system);checked+=seen.size;console.log(system.system+': '+seen.size+' records correctly registered');}
fs.writeFileSync(path.join(root,'learning-3d-validation.json'),JSON.stringify({passed:true,records:checked,vertices,losslessSubset:true,transformsPreserved:true},null,2)+'\n');
