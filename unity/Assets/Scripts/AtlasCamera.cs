using UnityEngine;
using UnityEngine.UIElements;
namespace HumanAtlas {
 public sealed class AtlasCamera:MonoBehaviour {
  public Camera eye;public BrainSpecimen model;public AtlasApp app;public VisualElement viewport;
  public bool autoRotate;
  public Vector3 target=Vector3.zero;public float distance=5.7f,yaw=28,pitch=17;
  BrainPart dragging;Plane dragPlane;Vector3 offset,original;bool originallyDetached;bool moving,orbiting;Vector3 mouseStart;
  public void FrameVisible(){var b=new Bounds();bool first=true;foreach(var p in model.parts.Values)if(p.gameObject.activeSelf)foreach(var r in p.surfaces){if(first){b=r.bounds;first=false;}else b.Encapsulate(r.bounds);}if(!first){target=b.center;float aspect=Mathf.Max(.5f,eye.aspect);distance=Mathf.Clamp(b.extents.magnitude/(Mathf.Sin(eye.fieldOfView*Mathf.Deg2Rad*.5f)*Mathf.Min(aspect,1)) *1.15f,.45f,22);}Apply();}
  public void Focus(int id){var p=model.parts[id];target=p.transform.position;distance=Mathf.Max(.06f,p.localBounds.size.magnitude*2.1f);Apply();}
  public void Home(){target=Vector3.zero;yaw=28;pitch=17;distance=5.7f;Apply();FrameVisible();}
  public void Preset(string view){pitch=view=="top"?89:0;yaw=view=="left"?-90:view=="right"?90:view=="back"?180:0;Apply();}
  void Apply(){var rotation=Quaternion.Euler(-pitch,yaw,0);eye.transform.position=target+rotation*Vector3.forward*distance;eye.transform.LookAt(target);}
  bool OnViewport(){if(viewport==null)return false;var point=RuntimePanelUtils.ScreenToPanel(viewport.panel,new Vector2(Input.mousePosition.x,Screen.height-Input.mousePosition.y));if(!viewport.worldBound.Contains(point))return false;for(var hit=viewport.panel.Pick(point);hit!=null;hit=hit.parent)if(hit==viewport)return true;return false;}
  BrainPart Hit(){var hits=Physics.RaycastAll(eye.ScreenPointToRay(Input.mousePosition));System.Array.Sort(hits,(a,b)=>a.distance.CompareTo(b.distance));foreach(var hit in hits){var p=hit.collider.GetComponentInParent<BrainPart>();if(p&&p.gameObject.activeSelf&&(model.opacity>.25f||p.record.category!="cortex"||p.record.id==model.selected))return p;}return null;}
  void Update(){
   if(eye==null||model==null||viewport?.panel==null)return;
   if(autoRotate){yaw+=Time.unscaledDeltaTime*8;Apply();}
   var rect=viewport.worldBound;if(rect.width<=0||rect.height<=0||float.IsNaN(rect.width))return;float uiScale=Screen.width/Mathf.Max(1,viewport.panel.visualTree.worldBound.width);eye.pixelRect=new Rect(rect.x*uiScale,Screen.height-(rect.y+rect.height)*uiScale,rect.width*uiScale,rect.height*uiScale);
   if(Input.GetKeyDown(KeyCode.Escape)){if(dragging){dragging.transform.localPosition=original;dragging.detached=originallyDetached;dragging=null;}else{model.isolate=false;model.Apply();app.UpdateDetail();}}
   if(OnViewport()){
    float scroll=Input.mouseScrollDelta.y;if(Mathf.Abs(scroll)>.01f){distance=Mathf.Clamp(distance*Mathf.Exp(-scroll*.12f),.03f,25);Apply();}
    if(Input.GetMouseButtonDown(1)||Input.GetMouseButtonDown(2)){orbiting=true;mouseStart=Input.mousePosition;}
    if(Input.GetMouseButtonDown(0)){
     var p=Hit();if(p){app.Select(p.record.id,false);if(model.bench||p.detached){dragging=p;moving=false;original=p.transform.localPosition;originallyDetached=p.detached;dragPlane=new Plane(-eye.transform.forward,p.transform.position);if(dragPlane.Raycast(eye.ScreenPointToRay(Input.mousePosition),out var enter))offset=p.transform.position-eye.ScreenPointToRay(Input.mousePosition).GetPoint(enter);mouseStart=Input.mousePosition;}}
     else{orbiting=true;mouseStart=Input.mousePosition;}
    }
    if(!dragging&&!orbiting)app.Hover(Hit());
   }
   if(!OnViewport())app.Hover(null);
   if(dragging&&Input.GetMouseButton(0)&&Vector3.Distance(mouseStart,Input.mousePosition)>3){var ray=eye.ScreenPointToRay(Input.mousePosition);if(dragPlane.Raycast(ray,out var enter)){moving=true;model.MoveAndSnap(dragging.record.id,model.root.InverseTransformPoint(ray.GetPoint(enter)+offset),false);}}
   if(dragging&&Input.GetMouseButtonUp(0)){if(moving){bool snapped=model.MoveAndSnap(dragging.record.id,dragging.transform.localPosition,true);Debug.Log("ATLAS_DRAG_COMPLETE id="+dragging.record.id+" snapped="+snapped+" position="+dragging.transform.localPosition);}dragging=null;app.UpdateDetail();}
   if(orbiting&&(Input.GetMouseButton(0)||Input.GetMouseButton(1)||Input.GetMouseButton(2))){var delta=Input.mousePosition-mouseStart;if(Input.GetKey(KeyCode.LeftShift)||Input.GetMouseButton(2))target-=eye.transform.right*delta.x*distance*.0015f+eye.transform.up*delta.y*distance*.0015f;else{yaw-=delta.x*.28f;pitch=Mathf.Clamp(pitch+delta.y*.28f,-89,89);}mouseStart=Input.mousePosition;Apply();}
   if(!Input.GetMouseButton(0)&&!Input.GetMouseButton(1)&&!Input.GetMouseButton(2))orbiting=false;
  }
 }
}
