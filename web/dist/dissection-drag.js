import * as THREE from './vendor/three.module.js';

// One bx_id can have several meshes. Translate them together without touching
// any position/normal/index buffer, even during a close-up drag.
export function mountSpecimenDrag({canvas,camera,controls,meshes,bounds,offsets,baseShift,pick,onSelect,onChange,onDrop}){
  let enabled=true,drag=null;
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(),point=new THREE.Vector3();
  const normal=new THREE.Vector3(),delta=new THREE.Vector3();
  function ray(e){
    const b=canvas.getBoundingClientRect();
    pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);
    camera.updateMatrixWorld();raycaster.setFromCamera(pointer,camera);
    return raycaster.ray;
  }
  function candidates(id){
    const home=new THREE.Vector3(),slot=baseShift(id,new THREE.Vector3());
    return slot.lengthSq()>.000001?[{kind:'home',shift:home},{kind:'slot',shift:slot}]:[{kind:'home',shift:home}];
  }
  function snapAt(e){
    const rect=canvas.getBoundingClientRect(),center=drag.grab.clone().sub(drag.origin);
    let best=null;
    for(const item of candidates(drag.id)){
      const projected=center.clone().add(item.shift).project(camera);
      if(projected.z< -1||projected.z>1)continue;
      const distance=Math.hypot(e.clientX-(rect.left+(projected.x+1)*rect.width/2),e.clientY-(rect.top+(1-projected.y)*rect.height/2));
      if(distance<28&&(!best||distance<best.distance))best={...item,distance};
    }
    return best;
  }
  function down(e){
    if(!enabled||drag||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const hit=pick(e);if(!hit)return;
    e.stopImmediatePropagation();e.preventDefault();
    const id=hit.object.userData.bx_id;
    onSelect(id);
    const origin=hit.object.position.clone();
    camera.getWorldDirection(normal);plane.setFromNormalAndCoplanarPoint(normal,hit.point);
    if(!ray(e).intersectPlane(plane,point))return;
    drag={id,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,origin,grab:point.clone(),before:offsets.get(id)?.clone(),moved:false,controlsEnabled:controls.enabled,snap:null};
    controls.enabled=false;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';onChange();
  }
  function move(e){
    if(!drag||e.pointerId!==drag.pointer)return;
    e.stopImmediatePropagation();e.preventDefault();
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4&&!drag.moved)return;
    if(!ray(e).intersectPlane(plane,point))return;
    drag.moved=true;delta.copy(drag.origin).add(point).sub(drag.grab);
    offsets.set(drag.id,delta.clone());
    for(const m of meshes)if(m.userData.bx_id===drag.id)m.position.copy(delta);
    drag.snap=snapAt(e);onChange();
  }
  function finish(e,cancel=false){
    if(!drag||e.pointerId!==drag.pointer)return;
    e.stopImmediatePropagation();e.preventDefault();
    const done=drag;
    if(cancel){if(done.before)offsets.set(done.id,done.before);else offsets.delete(done.id);}
    else if(done.moved&&done.snap)offsets.set(done.id,done.snap.shift.clone());
    controls.enabled=done.controlsEnabled;drag=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    canvas.style.cursor=enabled?'grab':'';
    onChange();if(!cancel&&done.moved)onDrop(done.id,done.snap?.kind||'moved');
  }
  const up=e=>finish(e),cancel=e=>finish(e,true);
  canvas.addEventListener('pointerdown',down,true);
  canvas.addEventListener('pointermove',move,true);
  canvas.addEventListener('pointerup',up,true);
  canvas.addEventListener('pointercancel',cancel,true);
  canvas.addEventListener('lostpointercapture',cancel,true);
  return {
    get activeId(){return drag?.id??null;},
    get snap(){return drag?.snap?.kind??null;},
    get enabled(){return enabled;},
    setEnabled(value){if(drag)finish({pointerId:drag.pointer,stopImmediatePropagation(){},preventDefault(){}},true);enabled=!!value;},
    dispose(){if(drag)this.setEnabled(false);for(const [type,fn]of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['lostpointercapture',cancel]])canvas.removeEventListener(type,fn,true);}
  };
}
