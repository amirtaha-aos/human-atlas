import * as THREE from './vendor/three.module.js';

// Original teaching diagrams. Thickness and spacing are intentionally magnified;
// these geometries are not segmentation data or a quantitative tissue sample.
export const retinalLayers = [
  ['retinal-ilm',0xc8d1bd],['retinal-nfl',0xe4cba7],['retinal-gcl',0xbf8b76],
  ['retinal-ipl',0xd1aa87],['retinal-inl',0xb27d71],['retinal-opl',0xd6b494],
  ['retinal-onl',0xab7d76],['retinal-elm',0xdad2b1],['photoreceptors',0xc6a979],['rpe',0x584033],
  ['bruch',0xb89c75],['choriocapillaris',0x985447],['choroid',0x784b3d]
];
export const cornealLayers = [['corneal-epithelium',0xb5d3cc],['bowman',0xd6ddc8],['corneal-stroma',0x88b8b4],['descemet',0xc5cfa8],['corneal-endothelium',0xaac6b8]];
function material(color,opacity=1){return new THREE.MeshStandardMaterial({color,roughness:.48,metalness:0,transparent:opacity<1,opacity,side:THREE.DoubleSide});}
function tag(mesh,key){mesh.userData.eyeKey=key;return mesh;}
function panel(width,depth,height){
  const geometry=new THREE.BoxGeometry(width,height,depth,32,1,12),position=geometry.attributes.position;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    position.setY(i,position.getY(i)+.065*x*x+.035*z*z);
  }
  geometry.computeVertexNormals();return geometry;
}
export function makeRetina(){
  const root=new THREE.Group();root.name='retinal-teaching-section';
  retinalLayers.forEach(([key,color],i)=>{
    const thickness=[.045,.12,.15,.22,.19,.14,.23,.04,.3,.08,.035,.13,.16][i];
    const mesh=tag(new THREE.Mesh(panel(3.5,1.75,thickness),material(color)),key);
    mesh.position.y=.95-i*.2;mesh.userData.explode=new THREE.Vector3(0,(6-i)*.2,0);root.add(mesh);
  });
  // Repeated anatomical motifs clarify the difference between nuclei, synapses,
  // photoreceptor outer segments and the pigment epithelium.
  for(let i=0;i<18;i++){
    const x=-1.53+i*.18;
    const outer=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,.23,10),material(i%3?0xd7b779:0xb89d5d));
    tag(outer,'photoreceptors');outer.position.set(x,-.62,.78);root.add(outer);
    for(const [key,y,col] of [['retinal-gcl',.55,0x886451],['retinal-inl',.15,0x815957],['retinal-onl',-.25,0x785454]]){
      const cell=tag(new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),material(col)),key);cell.position.set(x,y+.065*x*x,.86);root.add(cell);
    }
  }
  return root;
}
export function makeCornea(){
  const root=new THREE.Group();root.name='corneal-teaching-section';
  cornealLayers.forEach(([key,color],i)=>{
    const h=[.16,.045,.66,.06,.055][i],y=[.75,.56,.17,-.23,-.35][i];
    const mesh=tag(new THREE.Mesh(panel(3.4,2,h),material(color)),key);mesh.position.y=y;mesh.userData.explode=new THREE.Vector3(0,(2-i)*.38,0);root.add(mesh);
  });
  for(let i=0;i<14;i++){
    const line=tag(new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,3.3,6),material(i%2?0xbdd2c2:0x689a98)),'corneal-stroma');
    line.rotation.z=Math.PI/2;line.position.set(0,.02+(i%4)*.13,-.85+Math.floor(i/4)*.5);root.add(line);
  }
  for(let x=-1.45;x<1.5;x+=.22)for(let z=-.8;z<.9;z+=.22){
    const cell=tag(new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.018,6),material(0x8eafa4)),'corneal-endothelium');
    cell.position.set(x,-.387+.065*x*x+.035*z*z,z);root.add(cell);
  }
  return root;
}
function path(points,radius,color,key){const tube=tag(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),24,radius,8,false),material(color)),key);return tube;}
function soma(root,key,x,y,color,r=.14){const s=tag(new THREE.Mesh(new THREE.SphereGeometry(r,20,14),material(color)),key);s.position.set(x,y,0);root.add(s);}
export function makeCells(){
  const root=new THREE.Group();root.name='retinal-cell-teaching-diagram';
  const colors={rod:0xd3b889,cone:0xbaa35c,bipolar:0xb88571,ganglion:0xd49b87,muller:0x93b295,horizontal:0x9da898,amacrine:0xc6a38c};
  for(const [key,x]of [['rod',-1.1],['cone',-.55]]){
    soma(root,key,x,.5,colors[key],.11);
    const seg=tag(new THREE.Mesh(new THREE.CylinderGeometry(key==='rod'?.065:.025,.07,.7,18),material(colors[key])),key);seg.position.set(x,1.2,0);root.add(seg);
    root.add(path([[x,1,0],[x,.5,0],[x,-.05,0]],.025,colors[key],key));
    for(let i=0;i<14;i++){const disc=tag(new THREE.Mesh(new THREE.TorusGeometry(.065,.006,4,20),material(0x887947)),key);disc.rotation.x=Math.PI/2;disc.position.set(x,.92+i*.038,0);root.add(disc);}
  }
  soma(root,'bipolar',-.8,-.55,colors.bipolar,.13);root.add(path([[-1.1,.05,0],[-.8,-.25,0],[-.8,-.55,0],[-.8,-1.1,0]],.026,colors.bipolar,'bipolar'));root.add(path([[-.55,.05,0],[-.8,-.25,0]],.022,colors.bipolar,'bipolar'));
  soma(root,'ganglion',-.7,-1.5,colors.ganglion,.22);root.add(path([[-.8,-1.1,0],[-.7,-1.5,0],[.05,-1.85,0],[1.4,-1.85,0]],.04,colors.ganglion,'ganglion'));
  for(const [key,x,y]of [['horizontal',.25,.15],['amacrine',.25,-1.02]]){
    soma(root,key,x,y,colors[key],.16);for(const d of [-1,1])root.add(path([[x,y,0],[x+d*.35,y+.1,.1],[x+d*.65,y+.04,.12]],.027,colors[key],key));
  }
  soma(root,'muller',1.13,-.5,colors.muller,.12);
  root.add(path([[1.1,1.62,0],[1.02,.55,.05],[1.13,-.5,0],[1.05,-1.6,0],[1.3,-1.85,0]],.065,colors.muller,'muller'));
  for(const y of [-1.2,-.25,.35,.9])root.add(path([[1.1,y,0],[.8,y+.13,.1],[.65,y+.2,.2]],.025,colors.muller,'muller'));
  return root;
}
export function prepareParts(root,kind){
  root.updateMatrixWorld(true);const parts=[];
  root.traverse(mesh=>{if(!mesh.isMesh||!mesh.userData.eyeKey)return;mesh.userData.kind=kind;mesh.userData.basePosition=mesh.position.clone();mesh.userData.baseOpacity=mesh.material.opacity;mesh.userData.baseColor=mesh.material.color.clone();mesh.userData.explode??=mesh.position.clone().normalize().multiplyScalar(.7);parts.push(mesh);});
  if(kind==='schematic'){
    for(const key of new Set(parts.map(p=>p.userData.eyeKey))){
      const items=parts.filter(p=>p.userData.eyeKey===key),box=new THREE.Box3();items.forEach(p=>box.expandByObject(p));
      const direction=box.getCenter(new THREE.Vector3());if(direction.length()<.1)direction.set(.4,.2,1);direction.normalize().multiplyScalar(.7);
      items.forEach(p=>p.userData.explode=direction.clone());
    }
  }
  return parts;
}
