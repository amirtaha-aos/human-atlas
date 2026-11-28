import * as THREE from './vendor/three.module.js';

export const benchDirection=new THREE.Vector3(1.6,.60,1.05).normalize();
const across=new THREE.Vector3(benchDirection.z,0,-benchDirection.x).normalize();
const up=new THREE.Vector3().crossVectors(benchDirection,across).normalize();
const zero=new THREE.Vector3();

// Space cards by their measured bounding spheres, not by arbitrary model IDs.
// At the midpoint a family moves as one rigid specimen. At full spread each
// anatomical ID (including all its render primitives) occupies its own slot.
function pack(boxes,origin,aspect){
  if(boxes.length===1)return [zero.clone()];
  const spheres=boxes.map(b=>b.getBoundingSphere(new THREE.Sphere()));
  const gap=Math.max(.015,Math.max(...spheres.map(s=>s.radius))*.24);
  let best;
  for(let columns=1;columns<=boxes.length;columns++){
    const rows=Math.ceil(boxes.length/columns),widths=Array(columns).fill(0),heights=Array(rows).fill(0);
    spheres.forEach((s,i)=>{const d=s.radius*2.1;const row=Math.floor(i/columns),col=i%columns;widths[col]=Math.max(widths[col],d);heights[row]=Math.max(heights[row],d);});
    const extent=a=>a.reduce((x,n)=>x+n,0)+gap*(a.length-1);
    const w=extent(widths),h=extent(heights),cost=Math.max(w/aspect,h);
    if(!best||cost<best.cost)best={columns,widths,heights,w,h,cost};
  }
  const midpoints=(sizes,edge,sign)=>sizes.map(v=>{const n=edge+sign*v/2;edge+=sign*(v+gap);return n;});
  const xs=midpoints(best.widths,-best.w/2,1),ys=midpoints(best.heights,best.h/2,-1);
  return spheres.map((s,i)=>origin.clone().addScaledVector(across,xs[i%best.columns]).addScaledVector(up,ys[Math.floor(i/best.columns)]).sub(s.center));
}
export function prepareDissection(families,bounds,aspect){
  const members=families.flatMap(f=>f.parts);
  if(!members.length)return new Map();
  const total=new THREE.Box3(),familyBoxes=families.map(f=>{
    const box=new THREE.Box3();for(const p of f.parts)box.union(bounds.get(p.id));total.union(box);return box;
  });
  const center=total.getCenter(new THREE.Vector3());
  const ratio=Math.min(3,Math.max(.45,aspect||1));
  const first=pack(familyBoxes,center,ratio),last=pack(members.map(p=>bounds.get(p.id)),center,ratio);
  const offsets=new Map();let i=0;
  for(const [j,f] of families.entries())for(const p of f.parts)offsets.set(p.id,{family:first[j],piece:last[i++]});
  return offsets;
}
export function offsetAt(out,steps,value){
  return value<=.5?out.copy(steps.family).multiplyScalar(2*value):out.lerpVectors(steps.family,steps.piece,(value-.5)*2);
}
// Perspective fit in the viewing direction, without changing a specimen's
// scale. Works for asymmetric rows, thin sulcal ribbons and narrow viewports.
export function frameDissection(camera,controls,items,aspect,direction){
  if(!items.length)return;
  const total=new THREE.Box3(),centroid=new THREE.Vector3(),p=new THREE.Vector3();
  for(const {box,shift} of items)total.union(box.clone().translate(shift));
  total.getCenter(centroid);
  let dir=direction?.clone()||camera.position.clone().sub(controls.target);
  if(dir.lengthSq()<1e-8)dir.copy(benchDirection);
  dir.normalize();
  const right=new THREE.Vector3().crossVectors(camera.up,dir);
  if(right.lengthSq()<1e-10)right.copy(across);right.normalize();
  const vertical=new THREE.Vector3().crossVectors(dir,right);
  const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5)),tanH=tanV*Math.max(.1,aspect);
  let distance=.03;
  for(const {box,shift} of items)for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    p.set(x,y,z).add(shift).sub(centroid);
    distance=Math.max(distance,p.dot(dir)+1.4*Math.max(Math.abs(p.dot(right))/tanH,Math.abs(p.dot(vertical))/tanV));
  }
  controls.minDistance=Math.max(.007,Math.min(.18,distance*.04));
  controls.maxDistance=Math.max(16,distance*4);
  camera.far=Math.max(100,controls.maxDistance*2);camera.near=Math.min(.008,controls.minDistance*.1);
  camera.updateProjectionMatrix();controls.target.copy(centroid);camera.position.copy(centroid).addScaledVector(dir,distance);controls.update();
}
