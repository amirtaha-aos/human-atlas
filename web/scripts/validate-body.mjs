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
const manifest=JSON.parse(fs.readFileSync(path.join(root,'dist/assets/body/manifest.json'))),content=JSON.parse(fs.readFileSync(path.join(root,'dist/body-anatomy.json'))),names=new Set(content.map(x=>x.name));
assert.equal(manifest.nodes.length,2827);assert.equal(new Set(manifest.nodes.map(n=>n.id)).size,2827);for(const n of manifest.nodes)assert(names.has(n.name),'Missing bilingual content: '+n.name);
const summaries=[];let triangles=0;
for (const sys of manifest.systems) {
  const lookup = new Map(manifest.nodes.filter(r => r.system === sys.id).map(r => [r.name, r]));
  const loader = new GLTFLoader();
  loader.setDRACOLoader(decoder);
  const buffer = fs.readFileSync(path.join(root, 'dist/assets/body', sys.file));
  const result = await loader.parseAsync(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), '');
  result.scene.updateMatrixWorld(true);
  const seen = new Set(), bounds = new Map();
  let count = 0, negativeTransforms = 0;
  result.scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const record = resolveAnatomyRecord(mesh, result.parser, lookup);
    assert(record, 'Unmapped geometry: ' + mesh.name);
    seen.add(record.id);
    count++;
    const geometry = registeredGeometry(mesh);
    assert(!geometry.boundingBox.isEmpty());
    assert(geometry.attributes.position.count > 2);
    for (const value of [...geometry.boundingBox.min, ...geometry.boundingBox.max]) assert(Number.isFinite(value));
    const actual = geometry.boundingBox;
    assert(actual.min.y > -.02 && actual.max.y < 1.9, 'Unexpected world-space bounds: ' + record.name);
    assert(actual.min.x > -.6 && actual.max.x < .6, 'Unexpected horizontal bounds: ' + record.name);
    if (!bounds.has(record.id)) bounds.set(record.id, new THREE.Box3());
    bounds.get(record.id).union(actual);
    if (mesh.matrixWorld.determinant() < 0) {
      negativeTransforms++;
      if (geometry.index) {
        assert.equal(geometry.index.array[1], mesh.geometry.index.array[2]);
        assert.equal(geometry.index.array[2], mesh.geometry.index.array[1]);
        assert.notEqual(geometry.index.array, mesh.geometry.index.array);
      }
    }
    triangles += (geometry.index?.count || geometry.attributes.position.count) / 3;
    geometry.dispose();
  });
  assert.equal(seen.size, sys.count, 'Missing anatomy nodes: ' + sys.id);
  for (const record of lookup.values()) {
    const actual = bounds.get(record.id);
    for (const endpoint of ['min', 'max']) {
      record.bounds[endpoint].forEach((value, axis) => {
        // Rotated accessor boxes conservatively enclose the decoded vertices.
        // Allow 1 mm for Draco quantization at the enclosing boundary.
        const coordinate = actual[endpoint].getComponent(axis);
        assert(endpoint === 'min' ? coordinate >= value - .001 : coordinate <= value + .001,
          'Geometry outside manifest bounds: ' + record.name);
      });
    }
  }
  summaries.push({system: sys.id, structures: seen.size, renderPrimitives: count, negativeTransforms});
  console.log(JSON.stringify(summaries.at(-1)));
  result.scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach(material => material.dispose());
    else mesh.material.dispose();
  });
}
const coverageCounts = {};
for (const row of content) {
  for (const key of ['fa', 'en', 'descriptionFa', 'descriptionEn', 'functionFa', 'functionEn']) {
    assert(typeof row[key] === 'string' && row[key].trim(), 'Empty content: ' + row.name + ' ' + key);
  }
  coverageCounts[row.coverage] = (coverageCounts[row.coverage] || 0) + 1;
}
const output = {
  success: true,
  structures: manifest.nodes.length,
  triangles,
  systems: summaries,
  content: content.length,
  coverageCounts,
  checks: [
    'all compressed GLBs decode',
    'shared frontend anatomy identity and geometry registration functions',
    'all 2827 anatomical nodes resolve to loadable geometry',
    'finite world-space geometry lies inside manifest bounds',
    'mirrored index winding is corrected without mutating source geometry',
    'all names have nonempty bilingual records'
  ],
  browserVisualQA: false
};
fs.writeFileSync(path.join(root, 'validation.json'), JSON.stringify(output, null, 2));
console.log(JSON.stringify({success: true, structures: 2827, triangles, coverageCounts}));
