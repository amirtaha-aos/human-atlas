import * as THREE from './vendor/three.module.js';
// Real controller rays against a world-space panel; no DOM overlay in immersive VR.
export function createQuestPanel({renderer,scene,language,onCode,onJoin,onWhole,onPlace,onSize,onLanguage}){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1280;
 const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(.64,.8),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 panel.visible=false;scene.add(panel);
 let code='',status='',part='',size=.8,buttons=[];
 const tr=(fa,en)=>language()==='fa'?fa:en;
 function text(value,x,y,font=30,color='#d8e3d2',align='center'){
  ctx.font=`${font}px sans-serif`;ctx.textAlign=align;ctx.direction=language()==='fa'?'rtl':'ltr';ctx.fillStyle=color;ctx.fillText(value,x,y,950);
 }
 function button(label,x,y,w,h,action){
  ctx.fillStyle='#29412e';ctx.fillRect(x,y,w,h);text(label,x+w/2,y+h/2+11,30);buttons.push({x,y,w,h,action});
 }
 function draw(){
  buttons=[];ctx.fillStyle='#122019';ctx.fillRect(0,0,1024,1280);ctx.strokeStyle='#60785a';ctx.lineWidth=4;ctx.strokeRect(2,2,1020,1276);
  text('BRAIN ATLAS',512,65,39,'#e4c5b8');
  text(tr('کد کلاس مدرس','Instructor class code'),512,125);
  ctx.fillStyle='#061009';ctx.fillRect(40,150,944,85);
  const display=code.padEnd(16,'·').match(/.{1,4}/g).join(' ');ctx.direction='ltr';ctx.font='38px monospace';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(display,512,207);
  const keys='0123456789ABCDEF';
  [...keys].forEach((key,i)=>button(key,40+(i%4)*238,260+Math.floor(i/4)*92,230,82,()=>setCode(code.length<16?code+key:code)));
  button(tr('پاک‌کردن','Clear'),40,638,305,76,()=>setCode(''));
  button(tr('حذف آخر','Delete'),357,638,305,76,()=>setCode(code.slice(0,-1)));
  button(tr('اتصال','Connect'),674,638,310,76,()=>onJoin(code));
  text(status,512,762,25);text(part,512,808,25,'#e4c5b8');
  button(tr('کل مغز','Whole brain'),40,845,460,80,onWhole);
  button(tr('روبه‌روی من','Place in front'),520,845,464,80,onPlace);
  button('−',40,947,205,76,()=>{size=Math.max(.3,Math.round((size-.1)*10)/10);onSize(size);draw();});
  text(tr('اندازه: '+size.toFixed(1)+' متر','Size: '+size.toFixed(1)+' m'),512,997,28);
  button('+',779,947,205,76,()=>{size=Math.min(1.8,Math.round((size+.1)*10)/10);onSize(size);draw();});
  button(language()==='fa'?'English':'فارسی',40,1050,460,80,onLanguage);
  button(tr('بستن پنل','Hide panel'),520,1050,464,80,()=>panel.visible=false);
  text(tr('تریگر: انتخاب · گریپ: نمایش/پنهان‌کردن پنل','Trigger: select · Grip: show / hide panel'),512,1190,24);
  text(tr('مدل ثابت است؛ می‌توانی دور آن حرکت کنی.','The brain stays in place. You can walk around it.'),512,1235,23);
  texture.needsUpdate=true;
 }
 function setCode(value){code=String(value).replace(/[^0-9a-f]/gi,'').slice(0,16).toUpperCase();onCode(code);draw();}
 function place(){
  const head=renderer.xr.getCamera(),eye=head.getWorldPosition(new THREE.Vector3()),forward=new THREE.Vector3();head.getWorldDirection(forward);forward.y=0;if(forward.lengthSq()<.001)forward.set(0,0,-1);forward.normalize();
  const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));
  panel.position.copy(eye).addScaledVector(forward,1.2).addScaledVector(right,-.8);panel.position.y=eye.y-.12;panel.lookAt(eye);panel.updateMatrixWorld(true);
 }
 const raycaster=new THREE.Raycaster(),rotation=new THREE.Matrix4(),controllers=[];
 function hit(controller){
  if(!panel.visible)return null;controller.updateMatrixWorld(true);rotation.extractRotation(controller.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);raycaster.ray.direction.set(0,0,-1).applyMatrix4(rotation);
  return raycaster.intersectObject(panel,false)[0]||null;
 }
 function activate(controller){const point=hit(controller);if(!point)return;const x=point.uv.x*1024,y=(1-point.uv.y)*1280;buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.action();}
 for(let i=0;i<2;i++){
  const controller=renderer.xr.getController(i),line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-1)]),new THREE.LineBasicMaterial({color:0xa4d6ac}));line.scale.z=2;controller.add(line);scene.add(controller);
  controller.addEventListener('selectstart',()=>activate(controller));
  controller.addEventListener('squeezestart',()=>{panel.visible=!panel.visible;if(panel.visible)place();});
  controllers.push({controller,line});
 }
 draw();
 return {panel,place,setCode,refresh({connection,selection}){status=connection;part=selection;draw();},show(){panel.visible=true;place();},hide(){panel.visible=false;},frame(){for(const {controller,line}of controllers){line.visible=panel.visible&&renderer.xr.isPresenting;const point=hit(controller);line.scale.z=point?point.distance:2;line.material.color.setHex(point?0xffffff:0xa4d6ac);}}};
}
