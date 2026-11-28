"""Create small lossless GLB subsets from the existing licensed atlas geometry.
Node ancestry/transforms and Draco payloads are preserved; no remeshing occurs.
"""
from pathlib import Path
import struct,json,copy,hashlib
root=Path(__file__).resolve().parent.parent
assets=root/'dist/assets/body';output=root/'dist/assets/learning';output.mkdir(exist_ok=True)
catalog=json.loads((root/'dist/organ-catalog.json').read_text());manifest=json.loads((assets/'manifest.json').read_text())
selected={i for o in catalog['organs'] if o.get('kind')!='region' and o['id'] not in ['brain','eye','head-region','thorax-region','abdomen-region','pelvis-region','upper-limb','lower-limb'] for i in o['partIds']}
# A reference knee and forearm give joint, muscle and skin lessons spatial context.
for n in manifest['nodes']:
 if n['side']=='left' and any(term in n['label'].lower() for term in ['femur','tibia','patella','fibula','meniscus','cruciate','quadriceps femoris','humerus','radius','ulna','brachioradialis']):selected.add(n['id'])
for n in manifest['nodes']:
 label=n['label'].lower()
 if n['system']=='cardiovascular' and any(t in label for t in ['aorta','vena cava','pulmonary trunk','femoral vein','popliteal vein','tibial vein','saphenous vein']):selected.add(n['id'])
 if n['system']=='nervous' and n['side']=='left' and any(t in label for t in ['median nerve','ulnar nerve','radial nerve','sciatic nerve','tibial nerve']):selected.add(n['id'])
 if n['system']=='skeletal' and any(t in label for t in ['lumbar vertebra','sacrum','hip bone']):selected.add(n['id'])
reports=[]
for system in manifest['systems']:
 records=[n for n in manifest['nodes'] if n['system']==system['id'] and n['id'] in selected]
 if not records:continue
 names={r['name'] for r in records};raw=(assets/system['file']).read_bytes();jlen=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+jlen]);binary=raw[28+jlen:]
 keep=set();direct=set();parents={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])}
 for i,n in enumerate(j['nodes']):
  if n.get('extras',{}).get('za_name',n.get('name')) in names:
   direct.add(i);keep.add(i);p=i
   while p in parents:p=parents[p];keep.add(p)
 # Keep mesh-bearing child primitives when a part is represented by a parent.
 def descendants(i):
  for ch in j['nodes'][i].get('children',[]):
   if j['nodes'][ch].get('extras',{}).get('za_name',j['nodes'][ch].get('name')) in names:keep.add(ch);direct.add(ch);descendants(ch)
 for i in list(direct):descendants(i)
 node_map={old:new for new,old in enumerate(sorted(keep))};mesh_ids=sorted({j['nodes'][i]['mesh'] for i in direct if 'mesh'in j['nodes'][i]});mesh_map={old:new for new,old in enumerate(mesh_ids)}
 meshes=[copy.deepcopy(j['meshes'][i]) for i in mesh_ids];accessor_ids=set();views=set()
 for mesh in meshes:
  for p in mesh['primitives']:
   accessor_ids.update(p.get('attributes',{}).values())
   if 'indices'in p:accessor_ids.add(p['indices'])
   d=p.get('extensions',{}).get('KHR_draco_mesh_compression')
   if d:views.add(d['bufferView'])
 for i in accessor_ids:
  a=j['accessors'][i]
  if 'bufferView'in a:views.add(a['bufferView'])
  assert 'sparse'not in a
 amap={old:new for new,old in enumerate(sorted(accessor_ids))};vmap={old:new for new,old in enumerate(sorted(views))};chunks=bytearray();new_views=[]
 for v in sorted(views):
  old=j['bufferViews'][v];a=old.get('byteOffset',0);vnew=copy.deepcopy(old);vnew['byteOffset']=len(chunks);vnew['buffer']=0;chunks.extend(binary[a:a+old['byteLength']]);chunks.extend(b'\0'*((-len(chunks))%4));new_views.append(vnew)
 accessors=[]
 for i in sorted(accessor_ids):
  a=copy.deepcopy(j['accessors'][i]);
  if 'bufferView'in a:a['bufferView']=vmap[a['bufferView']]
  accessors.append(a)
 for m in meshes:
  for p in m['primitives']:
   p['attributes']={k:amap[v] for k,v in p['attributes'].items()}
   if 'indices'in p:p['indices']=amap[p['indices']]
   d=p.get('extensions',{}).get('KHR_draco_mesh_compression')
   if d:d['bufferView']=vmap[d['bufferView']]
 nodes=[]
 for i in sorted(keep):
  n=copy.deepcopy(j['nodes'][i]);n['children']=[node_map[ch] for ch in n.get('children',[]) if ch in keep]
  if 'mesh'in n:
   if i in direct:n['mesh']=mesh_map[n['mesh']]
   else:del n['mesh']
  nodes.append(n)
 out={k:copy.deepcopy(j[k]) for k in ['asset','materials','extensionsUsed','extensionsRequired'] if k in j};out.update({'accessors':accessors,'bufferViews':new_views,'buffers':[{'byteLength':len(chunks)}],'meshes':meshes,'nodes':nodes,'scenes':[{'nodes':[node_map[i]for i in sorted(keep)if parents.get(i)not in keep]}],'scene':0})
 encoded=json.dumps(out,separators=(',',':')).encode();encoded+=b' '*((-len(encoded))%4);blob=struct.pack('<III',0x46546c67,2,28+len(encoded)+len(chunks))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(chunks),0x004e4942)+chunks;path=output/(system['id']+'.glb');path.write_bytes(blob)
 reports.append({'system':system['id'],'file':'assets/learning/'+path.name,'records':records,'bytes':len(blob),'meshes':len(meshes),'sha256':hashlib.sha256(blob).hexdigest()})
(output/'manifest.json').write_text(json.dumps({'version':'20261028d','systems':reports},ensure_ascii=False,separators=(',',':'))+'\n')
(output/'ATTRIBUTION.md').write_text('These lossless subsets retain Z-Anatomy / BodyParts3D geometry from the body atlas. See ../body/ATTRIBUTION.md and ../body/LICENSE-source.txt for full source and license details. Educational paths and animations are original, qualitative additions; they are not measured physiology.\n')
print(json.dumps([{'system':s['system'],'records':len(s['records']),'bytes':s['bytes']}for s in reports],indent=2))
