import * as THREE from './vendor/three.module.js';

// Reuse the original surface, including every primitive of a single bx_id.
// Both workspaces use precisely the same registration and display units.
export function registeredBrainMeshes(source, records, colorOf){
  const meshes=[],bounds=new Map();
  source.updateMatrixWorld(true);
  source.traverse(obj=>{
    if(!obj.isMesh)return;
    const meta=obj.userData.bx_id!=null?obj.userData:obj.parent?.userData;
    const id=meta?.bx_id,record=records.get(id);
    if(!record)return;
    const g=obj.geometry.clone();
    g.applyMatrix4(obj.matrixWorld);
    g.translate(0,-1.619218111,.00878233835);g.scale(12.212,12.212,12.212);
    g.computeBoundingBox();g.computeBoundingSphere();
    if(!bounds.has(id))bounds.set(id,new THREE.Box3());
    bounds.get(id).union(g.boundingBox);
    const material=new THREE.MeshStandardMaterial({color:colorOf(record),roughness:['arteries','veins_sinuses'].includes(record.category) ? .58 : .72,metalness:0,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(g,material);
    mesh.userData={...meta,baseColor:material.color.clone()};meshes.push(mesh);
  });
  for(const mesh of meshes){
    const d=mesh.userData,id=d.bx_id,box=bounds.get(id);
    d.center=box.getCenter(new THREE.Vector3());d.radius=box.getBoundingSphere(new THREE.Sphere()).radius;
    const dir=d.center.clone();
    if(dir.length()<.15)dir.set(records.get(id).side==='right'?-1:1,.25,.25);
    d.explosion=dir.normalize().multiplyScalar(1.5+((id*37)%17)/25);
  }
  return {meshes,bounds};
}
