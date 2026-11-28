import * as THREE from './vendor/three.module.js';
// Student render policy: null means no specimen; a selected ID exposes every
// source primitive for that ID and never any other anatomical ID.
export function showOnlyBrainPart(meshes,specimen,id,diameter=.42){
 const box=new THREE.Box3(),ids=new Set(Array.isArray(id)?id:id===null?[]:[id]);
 for(const m of meshes){m.visible=ids.has(m.userData.bx_id);if(m.visible)box.union(m.geometry.boundingBox);}
 if(box.isEmpty())return false;
 const center=box.getCenter(new THREE.Vector3()),extent=box.getSize(new THREE.Vector3());
 specimen.scale.setScalar(diameter/Math.max(extent.x,extent.y,extent.z,.001));
 for(const m of meshes)m.position.copy(center).negate();
 return true;
}
