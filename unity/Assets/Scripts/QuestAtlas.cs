using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using TMPro;
using UnityEngine;
using UnityEngine.SpatialTracking;
using UnityEngine.UI;
using UnityEngine.XR;
using UnityEngine.Rendering.Universal;

namespace HumanAtlas {
 // The specimen is world-anchored. Head motion never changes the anatomical pose.
 public sealed class QuestAtlas:MonoBehaviour {
  public BrainSpecimen model;
  Transform rig;Camera eye;Canvas menu,info;TMP_FontAsset font;
  TMP_Text infoText,heading,status;RectTransform content;
  string tab="Explore",query="",category="all",side="both",entry="",inputMode="search";
  int page,readPage;bool keyboard,following;float scale=1,baseScale=1,turnCooldown;Vector3 contentCentre;
  AnatomyChapter chapter;BrainPreset[] presets;BrainClassroom classroom;
  readonly Hand left=new Hand(XRNode.LeftHand),right=new Hand(XRNode.RightHand);
  sealed class Hand {
   public readonly XRNode node;public InputDevice device;public Transform pose;public LineRenderer beam;
   public bool trigger,grip,primary,secondary;public BrainPart grabbed;public Vector3 offset;public Quaternion rotation;
   public QuestControl hovered;
   public Hand(XRNode n){node=n;}
  }

  IEnumerator Start(){
   QualitySettings.vSyncCount=0;Application.targetFrameRate=72;Application.runInBackground=false;
   font=Resources.Load<TMP_FontAsset>("UI/AtlasQuestFont");
   rig=new GameObject("Floor-space tracking origin").transform;
   var cameraObject=new GameObject("Tracked stereo head");cameraObject.tag="MainCamera";cameraObject.transform.SetParent(rig,false);
   eye=cameraObject.AddComponent<Camera>();eye.nearClipPlane=.015f;eye.farClipPlane=30;eye.backgroundColor=new Color(.027f,.042f,.036f);eye.clearFlags=CameraClearFlags.SolidColor;eye.allowHDR=false;eye.allowMSAA=true;
   eye.gameObject.AddComponent<UniversalAdditionalCameraData>().renderPostProcessing=false;
   var tracking=cameraObject.AddComponent<TrackedPoseDriver>();tracking.SetPoseSource(TrackedPoseDriver.DeviceType.GenericXRDevice,TrackedPoseDriver.TrackedPose.Center);tracking.trackingType=TrackedPoseDriver.TrackingType.RotationAndPosition;
   cameraObject.AddComponent<AudioListener>();
   menu=MakeCanvas("English study panel",900,1000);menu.transform.position=new Vector3(-.92f,1.4f,1.45f);menu.transform.rotation=Quaternion.Euler(0,-20,0);
   info=MakeCanvas("Selected structure explanation",640,850);info.transform.position=new Vector3(.86f,1.4f,1.45f);info.transform.rotation=Quaternion.Euler(0,20,0);
   infoText=Label(info.transform,"Preparing the 437 source structures…",30,30,580,700,25);
   yield return null;
   model=new BrainSpecimen(transform);presets=BrainPresets.Create(model.catalog);Place();
   RenderSettings.ambientLight=new Color(.45f,.48f,.44f);
   LightAt("Anatomical key",Quaternion.Euler(35,-35,0),new Color(1,.93f,.86f),1.1f);
   LightAt("Soft fill",Quaternion.Euler(5,135,0),new Color(.82f,.91f,1),.35f);
   classroom=gameObject.AddComponent<BrainClassroom>();classroom.changed=()=>{if(status)status.text=classroom.status;};CreateHand(left);CreateHand(right);BuildMenu();UpdateInfo();StartCoroutine(TrackingOrigin());
   Debug.Log("QUEST_ATLAS_READY English / 437 IDs / "+model.triangleCount+" source triangles");
  }
  IEnumerator TrackingOrigin(){
   var systems=new List<XRInputSubsystem>();
   for(int n=0;n<300;n++){SubsystemManager.GetSubsystems(systems);foreach(var s in systems)if(s.running){rig.position=s.TrySetTrackingOriginMode(TrackingOriginModeFlags.Floor)?Vector3.zero:Vector3.up*1.6f;yield break;}yield return null;}
   Debug.LogWarning("No active OpenXR input subsystem. Physical headset verification is required.");
  }
  void LightAt(string name,Quaternion rotation,Color color,float intensity){var go=new GameObject(name);go.transform.rotation=rotation;var l=go.AddComponent<Light>();l.type=LightType.Directional;l.color=color;l.intensity=intensity;l.shadows=LightShadows.None;}
  void CreateHand(Hand h){
   h.pose=new GameObject(h.node+" tracked controller").transform;h.pose.SetParent(rig,false);
   h.beam=h.pose.gameObject.AddComponent<LineRenderer>();h.beam.sharedMaterial=Resources.Load<Material>("UI/QuestRay");h.beam.positionCount=2;h.beam.startWidth=.002f;h.beam.endWidth=.001f;
   h.beam.startColor=new Color(.68f,.84f,.56f);h.beam.endColor=new Color(.68f,.84f,.56f,.3f);h.beam.useWorldSpace=true;
  }
  Canvas MakeCanvas(string name,float width,float height){
   var g=new GameObject(name,typeof(RectTransform),typeof(Canvas));var c=g.GetComponent<Canvas>();c.renderMode=RenderMode.WorldSpace;c.worldCamera=eye;
   var r=(RectTransform)g.transform;r.sizeDelta=new Vector2(width,height);r.localScale=Vector3.one*.0009f;
   var panel=new GameObject("Panel",typeof(RectTransform),typeof(Image));panel.transform.SetParent(g.transform,false);var rect=(RectTransform)panel.transform;rect.anchorMin=Vector2.zero;rect.anchorMax=Vector2.one;rect.offsetMin=rect.offsetMax=Vector2.zero;panel.GetComponent<Image>().color=new Color(.035f,.065f,.05f,.98f);
   return c;
  }
  RectTransform Rect(Transform parent,string name,float x,float y,float w,float h){var g=new GameObject(name,typeof(RectTransform));g.transform.SetParent(parent,false);var r=(RectTransform)g.transform;r.anchorMin=r.anchorMax=new Vector2(0,1);r.pivot=new Vector2(.5f,.5f);r.sizeDelta=new Vector2(w,h);r.anchoredPosition=new Vector2(x+w/2,-y-h/2);return r;}
  TMP_Text Label(Transform parent,string text,float x,float y,float w,float h,float size=24){var r=Rect(parent,"Text",x,y,w,h);var t=r.gameObject.AddComponent<TextMeshProUGUI>();t.font=font;t.text=text;t.fontSize=size;t.color=new Color(.88f,.92f,.85f);t.textWrappingMode=TextWrappingModes.Normal;t.overflowMode=TextOverflowModes.Truncate;t.raycastTarget=false;return t;}
  void Button(Transform parent,string name,float x,float y,float w,float h,Action action){
   var r=Rect(parent,name,x,y,w,h);var image=r.gameObject.AddComponent<Image>();image.color=new Color(.12f,.19f,.15f);
   var box=r.gameObject.AddComponent<BoxCollider>();box.size=new Vector3(w,h,8);
   var button=r.gameObject.AddComponent<QuestControl>();button.action=action;button.surface=image;
   var text=Label(r,name,10,5,w-20,h-10,22);text.alignment=TextAlignmentOptions.MidlineLeft;
  }
  void BuildMenu(){
   if(!model?.root)return;
   foreach(Transform t in menu.transform)if(t.name!="Panel")Destroy(t.gameObject);
   heading=Label(menu.transform,"BRAIN ATLAS  /  QUEST",24,20,850,42,31);
   string[] tabs={"Explore","Dissect","Views","Class"};for(int i=0;i<tabs.Length;i++){var name=tabs[i];Button(menu.transform,name,24+i*216,75,208,58,()=>{tab=name;page=0;keyboard=false;BuildMenu();});}
   content=Rect(menu.transform,"Content",24,150,852,760);
   status=Label(menu.transform,"Trigger: select  ·  Grip: grab  ·  X: panel  ·  A: place",24,927,850,55,20);
   if(following)status.text=classroom.status;if(keyboard){Keyboard();return;}
   if(tab=="Explore")Explore();else if(tab=="Dissect")Dissect();else if(tab=="Views")Views();else Classroom();
  }
  void Explore(){
   Button(content,"Search: "+(query==""?"all 437 structures":query),0,0,650,56,()=>{entry=query;inputMode="search";keyboard=true;BuildMenu();});
   Button(content,"Clear",660,0,192,56,()=>{query="";page=0;BuildMenu();});
   Button(content,"Layer: "+(category=="all"?"All":BrainData.CategoryEn[Array.IndexOf(BrainData.Categories,category)]),0,68,542,56,()=>{int i=Array.IndexOf(BrainData.Categories,category)+1;category=i>=BrainData.Categories.Length?"all":BrainData.Categories[i];page=0;BuildMenu();});
   Button(content,side=="both"?"Both sides":side=="left"?"Left side":"Right side",554,68,298,56,()=>{side=side=="both"?"left":side=="left"?"right":"both";ApplySide();page=0;BuildMenu();});
   var records=model.catalog.nodes.Where(r=>BrainData.Matches(r,query)&&(category=="all"||r.category==category)).ToArray();int max=Math.Max(0,(records.Length-1)/7);page=Mathf.Clamp(page,0,max);
   Label(content,records.Length+" results  ·  "+(page+1)+" / "+(max+1),0,136,852,35,21);
   for(int i=0;i<7&&page*7+i<records.Length;i++){var r=records[page*7+i];Button(content,r.en+"  ["+(r.side=="left"?"L":r.side=="right"?"R":"M")+"]",0,180+i*66,852,58,()=>Select(r.id));}
   Button(content,"Previous",0,662,418,58,()=>{page--;BuildMenu();});Button(content,"Next",434,662,418,58,()=>{page++;BuildMenu();});
  }
  void Dissect(){
   if(chapter==null){Label(content,"Choose a cortical or limbic chapter",0,0,852,48,27);for(int i=0;i<model.catalog.chapters.Length;i++){var c=model.catalog.chapters[i];Button(content,c.en+"  /  "+c.ids.Length+" parcels",0,65+i*76,852,66,()=>OpenChapter(c));}return;}
   Label(content,chapter.en+"  /  colored subgroups",0,0,852,42,27);
   Button(content,"Choose another chapter",0,50,418,58,()=>{chapter=null;BuildMenu();});Button(content,"All chapter parts",434,50,418,58,()=>SetScope(chapter.ids));
   for(int i=0;i<chapter.families.Length;i++){var f=chapter.families[i];Button(content,f.en+"  /  "+f.ids.Length,0,124+i*66,852,58,()=>SetScope(f.ids));}
   Button(content,"Reassemble anatomy",0,660,418,60,Reassemble);Button(content,"Reset bench slots",434,660,418,60,()=>OpenChapter(chapter));
  }
  void Views(){
   for(int i=0;i<presets.Length;i++){var p=presets[i];Button(content,p.name,(i%2)*434,(i/2)*64,418,56,()=>{if(following)return;chapter=null;model.bench=false;model.RestoreAll();model.currentChapter=null;model.colored=false;SetScope(p.ids);});}
   Button(content,"Explode −",0,338,200,58,()=>Explode(-.15f));Button(content,"Explode +",216,338,202,58,()=>Explode(.15f));
   Button(content,"Cortex −",434,338,200,58,()=>Opacity(-.15f));Button(content,"Cortex +",650,338,202,58,()=>Opacity(.15f));
   Button(content,"Teaching colors",0,412,418,58,()=>{model.colored=!model.colored;model.Apply();});Button(content,"Reassemble",434,412,418,58,Reassemble);
   Button(content,"Smaller",0,486,200,58,()=>Resize(.85f));Button(content,"Larger",216,486,202,58,()=>Resize(1.15f));Button(content,"Place in front",434,486,418,58,PlaceInFront);
   Button(content,"Turn left",0,560,418,58,()=>model.root.Rotate(Vector3.up,-30,Space.World));Button(content,"Turn right",434,560,418,58,()=>model.root.Rotate(Vector3.up,30,Space.World));
   Label(content,"Room-scale: walk inside your headset boundary to inspect every side. The model stays fixed in the room. No artificial walking is required.",0,637,852,110,23);
  }
  void Classroom(){
   Label(content,"INSTRUCTOR-SELECTED ANATOMY",0,0,852,50,27);
   Label(content,"Enter the 16-digit class code from the Mac instructor panel. While following, only the instructor’s published structures are visible.",0,65,852,140,25);
   Button(content,"Enter class code",0,225,852,66,()=>{entry="";inputMode="class";keyboard=true;BuildMenu();});
   Button(content,"Leave class / study independently",0,315,852,66,()=>{following=false;classroom.LeaveClass();model.RestoreAll();model.SetWhole();Place();BuildMenu();UpdateInfo();});
   Label(content,"Internet prototype relay. A lost connection blanks the shared specimen. No microphone or camera permission is needed.",0,415,852,150,24);
  }
  void Keyboard(){
   Label(content,inputMode=="class"?"CLASS CODE":inputMode=="note"?"PART NOTE":"SEARCH ANATOMY",0,0,852,48,28);
   Label(content,entry+"|",0,65,852,140,27);
   string keys=inputMode=="class"?"0123456789ABCDEF":"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
   for(int i=0;i<keys.Length;i++){string key=keys[i].ToString();Button(content,key,(i%6)*144,215+(i/6)*64,132,56,()=>{if(entry.Length<(inputMode=="class"?16:2000))entry+=key;BuildMenu();});}
   Button(content,"Space",0,625,204,58,()=>{if(inputMode!="class")entry+=" ";BuildMenu();});Button(content,"Delete",216,625,204,58,()=>{if(entry.Length>0)entry=entry.Substring(0,entry.Length-1);BuildMenu();});Button(content,"Cancel",432,625,204,58,()=>{keyboard=false;BuildMenu();});
   Button(content,"Done",648,625,204,58,()=>{keyboard=false;if(inputMode=="search"){query=entry;page=0;}else if(inputMode=="class"){if(entry.Length!=16){keyboard=true;BuildMenu();return;}following=true;model.scope=new HashSet<int>();model.Apply();classroom.JoinClass(entry);}else if(model.selected>=0){PlayerPrefs.SetString("note-"+model.selected,entry);PlayerPrefs.Save();UpdateInfo();}BuildMenu();});
  }
  void Select(int id){if(following&&!model.parts[id].gameObject.activeSelf)return;model.selected=id;if(!following){model.parts[id].hidden=false;if(model.scope!=null)model.scope.Add(id);}model.Apply();readPage=0;UpdateInfo();}
  void UpdateInfo(){
   foreach(Transform t in info.transform)if(t.name!="Panel")Destroy(t.gameObject);
   if(model.selected<0){Label(info.transform,"SELECT A STRUCTURE",24,24,592,60,29);Label(info.transform,"Point at the brain and press the trigger, or use Explore to search all 437 structures.\n\nHold Grip to move and rotate a parcel. Release near its anatomical home to snap it back.\n\nX toggles the panel. A places the brain in front of you. Right thumbstick turns the specimen in 30° steps. Left thumbstick changes its size.",24,110,592,570,24);return;}
   var p=model.parts[model.selected];var r=p.record;Label(info.transform,r.en,24,24,592,105,31);
   var text="ANATOMY\n"+r.descriptionEn+"\n\nFUNCTION\n"+r.functionEn+"\n\nMY NOTE\n"+PlayerPrefs.GetString("note-"+r.id,"");
   const int chunk=360;int max=(text.Length-1)/chunk;readPage=Mathf.Clamp(readPage,0,max);Label(info.transform,text.Substring(readPage*chunk,Math.Min(chunk,text.Length-readPage*chunk)),24,140,592,430,24);
   Button(info.transform,"Previous",24,580,286,56,()=>{readPage--;UpdateInfo();});Button(info.transform,"Next",326,580,290,56,()=>{readPage++;UpdateInfo();});
   Button(info.transform,"Return to anatomy",24,651,286,56,()=>{model.Restore(r.id);UpdateInfo();});Button(info.transform,"Isolate / show group",326,651,290,56,()=>{if(!following){model.isolate=!model.isolate;model.Apply();PresentClassSelection(model.parts.Values.Where(visible=>visible.gameObject.activeSelf).Select(visible=>visible.record.id).ToArray());}});
   Button(info.transform,"Edit note",24,722,286,56,()=>{entry=PlayerPrefs.GetString("note-"+r.id,"");inputMode="note";keyboard=true;menu.gameObject.SetActive(true);BuildMenu();});Button(info.transform,model.bench?"Return to bench slot":"Focus selected",326,722,290,56,()=>{if(model.bench){p.detached=true;p.transform.localPosition=p.slot;p.transform.localRotation=Quaternion.identity;}else PresentClassSelection(new[]{r.id});});
  }
  void ApplySide(){if(following)return;foreach(var p in model.parts.Values)p.hidden=side!="both"&&p.record.side!="median"&&p.record.side!="midline"&&p.record.side!=side;model.Apply();}
  void OpenChapter(AnatomyChapter c){if(following)return;chapter=c;model.OpenChapter(c);baseScale=.35f;scale=1;contentCentre=Vector3.zero;model.root.localScale=Vector3.one*baseScale;model.root.position=new Vector3(0,1.25f,1.5f);model.root.rotation=Quaternion.Euler(45,180,0);BuildMenu();UpdateInfo();}
  void SetScope(int[] ids){if(following)return;model.scope=ids.ToHashSet();model.isolate=false;model.Apply();if(!model.bench)PresentClassSelection(ids);}
  void Reassemble(){model.RestoreAll();UpdateInfo();}
  void Explode(float delta){if(following)return;model.explosion=Mathf.Clamp01(model.explosion+delta);model.Apply();}
  void Opacity(float delta){model.opacity=Mathf.Clamp(model.opacity+delta,.03f,1);model.Apply();}
  void Resize(float multiplier){scale=Mathf.Clamp(scale*multiplier,.35f,2);model.root.localScale=Vector3.one*baseScale*scale;}
  void Place(){model.root.position=new Vector3(0,1.4f,1.6f);model.root.rotation=Quaternion.Euler(0,180,0);model.root.localScale=Vector3.one;baseScale=scale=1;contentCentre=Vector3.zero;}
  void PlaceInFront(){var forward=Vector3.ProjectOnPlane(eye.transform.forward,Vector3.up).normalized;if(forward.sqrMagnitude<.1f)forward=Vector3.forward;model.root.rotation=Quaternion.LookRotation(-forward,Vector3.up);model.root.position=eye.transform.position+forward*1.5f-model.root.rotation*(contentCentre*model.root.localScale.x);var right=Vector3.Cross(Vector3.up,forward);var baseRotation=Quaternion.LookRotation(forward,Vector3.up);menu.transform.position=eye.transform.position+forward*1.45f-right*.92f-Vector3.up*.2f;menu.transform.rotation=baseRotation*Quaternion.Euler(0,-20,0);info.transform.position=eye.transform.position+forward*1.45f+right*.86f-Vector3.up*.2f;info.transform.rotation=baseRotation*Quaternion.Euler(0,20,0);}
  public void PresentClassSelection(int[] ids){
   if(ids.Length==0){UpdateInfo();return;}var b=new Bounds(model.parts[ids[0]].transform.localPosition,Vector3.zero);
   foreach(var id in ids){var p=model.parts[id];var e=p.localBounds.extents;for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2)for(int z=-1;z<=1;z+=2)b.Encapsulate(p.transform.localPosition+p.transform.localRotation*new Vector3(e.x*x,e.y*y,e.z*z));}
   contentCentre=b.center;scale=1;baseScale=.7f/Mathf.Max(.0001f,Mathf.Max(b.size.x,b.size.y,b.size.z));model.root.localScale=Vector3.one*baseScale;PlaceInFront();UpdateInfo();
  }
  void Update(){if(model==null)return;turnCooldown-=Time.unscaledDeltaTime;UpdateHand(left);UpdateHand(right);}
  void UpdateHand(Hand h){
   h.device=InputDevices.GetDeviceAtXRNode(h.node);bool tracked=h.device.isValid&&h.device.TryGetFeatureValue(CommonUsages.isTracked,out var valid)&&valid;h.beam.enabled=tracked;
   if(!tracked){Release(h);if(h.hovered)h.hovered.Hover(false);h.hovered=null;h.trigger=h.grip=h.primary=h.secondary=false;return;}
   h.device.TryGetFeatureValue(CommonUsages.devicePosition,out var position);h.device.TryGetFeatureValue(CommonUsages.deviceRotation,out var rotation);h.pose.localPosition=position;h.pose.localRotation=rotation;
   h.device.TryGetFeatureValue(CommonUsages.triggerButton,out var trigger);h.device.TryGetFeatureValue(CommonUsages.gripButton,out var grip);h.device.TryGetFeatureValue(CommonUsages.primaryButton,out var primary);h.device.TryGetFeatureValue(CommonUsages.secondaryButton,out var secondary);
   var ray=new Ray(h.pose.position,h.pose.forward);var hits=Physics.RaycastAll(ray,8);Array.Sort(hits,(a,b)=>a.distance.CompareTo(b.distance));QuestControl control=null;BrainPart part=null;Vector3 hitAt=ray.GetPoint(4);
   foreach(var hit in hits){control=hit.collider.GetComponent<QuestControl>();part=hit.collider.GetComponentInParent<BrainPart>();if(part&&part.record.category=="cortex"&&model.opacity<=.25f&&part.record.id!=model.selected){part=null;continue;}if(control||part){hitAt=hit.point;break;}}
   h.beam.SetPosition(0,ray.origin);h.beam.SetPosition(1,hitAt);if(h.hovered!=control){if(h.hovered)h.hovered.Hover(false);h.hovered=control;if(control)control.Hover(true);}
   if(trigger&&!h.trigger){if(control){control.action?.Invoke();Haptic(h,.2f);}else if(part){Select(part.record.id);Haptic(h,.15f);}}
   if(grip&&!h.grip&&part&&left.grabbed!=part&&right.grabbed!=part){Select(part.record.id);h.grabbed=part;part.detached=true;h.offset=h.pose.InverseTransformPoint(part.transform.position);h.rotation=Quaternion.Inverse(h.pose.rotation)*part.transform.rotation;Haptic(h,.25f);}
   if(h.grabbed&&grip){h.grabbed.transform.position=h.pose.TransformPoint(h.offset);h.grabbed.transform.rotation=h.pose.rotation*h.rotation;}
   if(!grip&&h.grip)Release(h);
   if(primary&&!h.primary){if(h.node==XRNode.LeftHand){bool show=!menu.gameObject.activeSelf;menu.gameObject.SetActive(show);info.gameObject.SetActive(show);}else PlaceInFront();}
   if(secondary&&!h.secondary&&h.node==XRNode.LeftHand&&!following)Reassemble();
   if(h.device.TryGetFeatureValue(CommonUsages.primary2DAxis,out var stick)){if(h.node==XRNode.RightHand&&Mathf.Abs(stick.x)>.7f&&turnCooldown<=0){model.root.Rotate(Vector3.up,Mathf.Sign(stick.x)*30,Space.World);turnCooldown=.35f;}if(h.node==XRNode.LeftHand&&Mathf.Abs(stick.y)>.3f)Resize(Mathf.Exp(stick.y*Time.unscaledDeltaTime*.6f));}
   h.trigger=trigger;h.grip=grip;h.primary=primary;h.secondary=secondary;
  }
  void Release(Hand h){if(!h.grabbed)return;var p=h.grabbed;h.grabbed=null;if(model.MoveAndSnap(p.record.id,p.transform.localPosition,true,.06f/Mathf.Max(.0001f,Mathf.Abs(model.root.lossyScale.x))))Haptic(h,.45f);UpdateInfo();}
  void Haptic(Hand h,float amplitude){if(h.device.TryGetHapticCapabilities(out var caps)&&caps.supportsImpulse)h.device.SendHapticImpulse(0,amplitude,.04f);}
  void OnApplicationPause(bool paused){if(paused){Release(left);Release(right);PlayerPrefs.Save();}}
 }
}
