using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.TextCore.Text;
using UnityEngine.UIElements;
namespace HumanAtlas {
 public sealed class AtlasApp:MonoBehaviour {
  public BrainSpecimen model;public AtlasCamera navigation;public bool Persian=>false;
  BrainClassroom classroom;Label classStatus;
  UIDocument document;VisualElement screen,viewport,details,library;ScrollView list;TextField search;Label counter,hover,viewInfo;string query="",category="all",side="both",chapterId="";AnatomyChapter chapter;int quality=1;float frameClock;int frames;float fps;bool uiReported;
  public string T(string fa,string en)=>en;
  System.Collections.IEnumerator Start(){
   Application.targetFrameRate=60;QualitySettings.vSyncCount=1;Application.runInBackground=false;
   document=GetComponent<UIDocument>();document.panelSettings=Resources.Load<PanelSettings>("UI/AtlasPanel");if(PlayerPrefs.GetInt("window-size-v2",0)==0){var display=Screen.currentResolution;Screen.SetResolution(Mathf.Clamp((int)(display.width*.9f),1440,2880),Mathf.Clamp((int)(display.height*.86f),900,1800),FullScreenMode.Windowed);PlayerPrefs.SetInt("window-size-v2",1);}document.rootVisualElement.style.width=new Length(100,LengthUnit.Percent);document.rootVisualElement.style.height=new Length(100,LengthUnit.Percent);
   var loading=new Label(T("در حال آماده‌سازی ۴۳۷ ساختار مغز…","Preparing 437 brain structures…"));loading.languageDirection=Persian?LanguageDirection.RTL:LanguageDirection.LTR;loading.style.unityTextGenerator=TextGeneratorType.Standard;loading.style.unityFontDefinition=FontDefinition.FromSDFFont(Resources.Load<FontAsset>("UI/AtlasEnglish"));loading.style.position=Position.Absolute;loading.style.left=0;loading.style.right=0;loading.style.top=0;loading.style.bottom=0;loading.style.unityTextAlign=TextAnchor.MiddleCenter;loading.style.fontSize=24;loading.style.color=new Color(.88f,.9f,.85f);loading.style.backgroundColor=new Color(.06f,.085f,.07f);document.rootVisualElement.Add(loading);yield return null;yield return null;
   var camera=new GameObject("Anatomical camera").AddComponent<Camera>();camera.tag="MainCamera";camera.fieldOfView=35;camera.nearClipPlane=.008f;camera.farClipPlane=60;camera.clearFlags=CameraClearFlags.SolidColor;camera.backgroundColor=new Color(.075f,.09f,.085f);camera.allowHDR=true;camera.allowMSAA=true;camera.gameObject.AddComponent<UniversalAdditionalCameraData>().renderPostProcessing=true;
   navigation=camera.gameObject.AddComponent<AtlasCamera>();navigation.eye=camera;navigation.app=this;
   model=new BrainSpecimen(transform);navigation.model=model;
   classroom=gameObject.AddComponent<BrainClassroom>();classroom.changed=()=>{if(classStatus!=null)classStatus.text=classroom.status;};Studio();BuildUI();navigation.Home();SetQuality(1);
   Debug.Log($"Brain Atlas ready: {model.parts.Count} structures, {model.triangleCount} triangles; registration RMS {model.registrationError*1000:F5} mm");
  }
  GameObject tray;
  void Studio(){
   tray=new GameObject("Dissection tray");tray.SetActive(false);
   var metal=new Material(Resources.Load<Material>("Anatomy/Tissue"));metal.SetColor("_BaseColor",new Color(.15f,.19f,.18f));metal.SetFloat("_Metallic",.75f);metal.SetFloat("_Smoothness",.42f);
   TrayPiece("Tray base",new Vector3(0,0,-.6f),new Vector3(6.2f,5,.06f),metal);
   TrayPiece("Left lip",new Vector3(-3.1f,0,-.5f),new Vector3(.06f,5,.22f),metal);TrayPiece("Right lip",new Vector3(3.1f,0,-.5f),new Vector3(.06f,5,.22f),metal);
   TrayPiece("Upper lip",new Vector3(0,2.5f,-.5f),new Vector3(6.2f,.06f,.22f),metal);TrayPiece("Lower lip",new Vector3(0,-2.5f,-.5f),new Vector3(6.2f,.06f,.22f),metal);
   RenderSettings.ambientMode=AmbientMode.Trilight;RenderSettings.ambientSkyColor=new Color(.4f,.43f,.43f);RenderSettings.ambientEquatorColor=new Color(.22f,.24f,.22f);RenderSettings.ambientGroundColor=new Color(.11f,.12f,.10f);RenderSettings.reflectionIntensity=.7f;
   Lamp("Large warm key",new Vector3(-3,5,4),new Color(1,.91f,.84f),2.4f,true);
   Lamp("Soft cool fill",new Vector3(4,1,2),new Color(.80f,.90f,1),.75f,false);
   Lamp("Rim",new Vector3(1,3,-4),new Color(.94f,1,.92f),1.15f,false);
   var reflection=new Cubemap(64,TextureFormat.RGBAHalf,true);reflection.name="Authored softbox studio reflection";
   for(int face=0;face<6;face++){var pixels=new Color[4096];for(int y=0;y<64;y++)for(int x=0;x<64;x++){float u=(x+.5f)/32-1,v=(y+.5f)/32-1;Vector3 d=face switch{0=>new Vector3(1,-v,-u),1=>new Vector3(-1,-v,u),2=>new Vector3(u,1,v),3=>new Vector3(u,-1,-v),4=>new Vector3(u,-v,1),_=>new Vector3(-u,-v,-1)};d.Normalize();float key=Mathf.Pow(Mathf.Max(0,Vector3.Dot(d,new Vector3(-.5f,.7f,.5f).normalized)),22)*3;float fill=Mathf.Pow(Mathf.Max(0,Vector3.Dot(d,new Vector3(.8f,.3f,.4f).normalized)),9)*1.1f;pixels[y*64+x]=new Color(.12f,.14f,.13f)+new Color(1,.9f,.8f)*key+new Color(.8f,.9f,1)*fill;}reflection.SetPixels(pixels,(CubemapFace)face);}reflection.Apply(true);RenderSettings.defaultReflectionMode=DefaultReflectionMode.Custom;RenderSettings.customReflectionTexture=reflection;
   var go=new GameObject("Neutral color grading");var volume=go.AddComponent<Volume>();volume.isGlobal=true;volume.profile=ScriptableObject.CreateInstance<VolumeProfile>();var tone=volume.profile.Add<Tonemapping>(true);tone.mode.Override(TonemappingMode.ACES);var grading=volume.profile.Add<ColorAdjustments>(true);grading.contrast.Override(7);grading.saturation.Override(-3);
  }
  void TrayPiece(string name,Vector3 position,Vector3 scale,Material material){var p=GameObject.CreatePrimitive(PrimitiveType.Cube);p.name=name;Destroy(p.GetComponent<Collider>());p.transform.SetParent(tray.transform,false);p.transform.localPosition=position;p.transform.localScale=scale;p.GetComponent<Renderer>().sharedMaterial=material;}
  void Lamp(string name,Vector3 at,Color color,float power,bool shadow){var g=new GameObject(name);g.transform.position=at;g.transform.LookAt(Vector3.zero);var l=g.AddComponent<Light>();l.type=LightType.Directional;l.color=color;l.intensity=power;l.shadows=shadow?LightShadows.Soft:LightShadows.None;l.shadowBias=.025f;l.shadowNormalBias=.025f;}
  Label Text(string value,string cls=""){var label=new Label(value);if(cls!="")label.AddToClassList(cls);label.languageDirection=Persian?LanguageDirection.RTL:LanguageDirection.LTR;return label;}
  Button Button(string fa,string en,Action action,VisualElement parent){var b=new Button(action){text=T(fa,en)};b.languageDirection=Persian?LanguageDirection.RTL:LanguageDirection.LTR;parent.Add(b);return b;}
  VisualElement Row(VisualElement parent){var row=new VisualElement();row.AddToClassList("row");parent.Add(row);return row;}
  void BuildUI(){
   screen=document.rootVisualElement;screen.Clear();screen.languageDirection=Persian?LanguageDirection.RTL:LanguageDirection.LTR;screen.style.unityTextAlign=Persian?TextAnchor.UpperRight:TextAnchor.UpperLeft;screen.styleSheets.Add(Resources.Load<StyleSheet>("UI/Atlas"));screen.style.flexGrow=1;
   screen.style.unityFontDefinition=FontDefinition.FromSDFFont(Resources.Load<FontAsset>("UI/AtlasEnglish"));
   var header=new VisualElement();header.AddToClassList("header");screen.Add(header);var brand=new VisualElement();brand.Add(Text("HUMAN ATLAS","brand"));brand.Add(Text(T("اطلس بومی مغز · ۴۳۷ ساختار","NATIVE BRAIN ATLAS · 437 STRUCTURES"),"caption"));header.Add(brand);
   var tabs=Row(header);Button("اطلس مغز","Brain atlas",()=>{model.bench=false;chapter=null;chapterId="";model.RestoreAll();model.SetWhole();navigation.Home();BuildUI();},tabs);Button("میز تشریح","Dissection bench",()=>{OpenChapter(model.catalog.chapters.First(c=>c.id==(chapterId==""?"frontal":chapterId)));},tabs);tabs.Add(Text("ENGLISH", "language-badge"));
   var body=new VisualElement();body.AddToClassList("body");screen.Add(body);library=new VisualElement();library.AddToClassList("library");body.Add(library);
   library.Add(Text(T("از کل تا جزء","From whole to part"),"heading"));library.Add(Text(T("جست‌وجوی فارسی یا انگلیسی","Search 437 anatomical structures · /"),"subtle"));search=new TextField{value=query};search.AddToClassList("field");search.RegisterValueChangedCallback(e=>{query=e.newValue;RefreshList();});library.Add(search);
   var categories=new List<string>{T("همهٔ ساختارها","All structures")};categories.AddRange(Persian?BrainData.CategoryFa:BrainData.CategoryEn);var cat=new DropdownField(categories,category=="all"?0:Array.IndexOf(BrainData.Categories,category)+1);cat.AddToClassList("field");cat.RegisterValueChangedCallback(e=>{int i=categories.IndexOf(e.newValue);category=i<=0?"all":BrainData.Categories[i-1];RefreshList();});library.Add(cat);
   var sides=new List<string>{T("هر دو سمت","Both sides"),T("چپ فرد","Subject’s left"),T("راست فرد","Subject’s right")};var sideField=new DropdownField(sides,side=="left"?1:side=="right"?2:0);sideField.AddToClassList("field");sideField.RegisterValueChangedCallback(e=>{side=sides.IndexOf(e.newValue)==1?"left":sides.IndexOf(e.newValue)==2?"right":"both";ApplySide();RefreshList();});library.Add(sideField);
   var choices=new List<string>{T("فصل‌های قشر و لیمبیک…","Cortical & limbic chapters…")};choices.AddRange(model.catalog.chapters.Select(c=>Persian?c.fa:c.en));var chapterField=new DropdownField(choices,chapter==null?0:Array.FindIndex(model.catalog.chapters,c=>c.id==chapter.id)+1);chapterField.AddToClassList("field");chapterField.RegisterValueChangedCallback(e=>{int i=choices.IndexOf(e.newValue);if(i>0)OpenChapter(model.catalog.chapters[i-1]);});library.Add(chapterField);
   counter=Text("","subtle");library.Add(counter);list=new ScrollView();list.AddToClassList("parts");library.Add(list);
   viewport=new VisualElement();viewport.AddToClassList("viewport");viewport.pickingMode=PickingMode.Position;body.Add(viewport);navigation.viewport=viewport;var title=Text(model.bench?T("میز تشریح","DISSECTION BENCH"):T("مغز انسان","HUMAN BRAIN"),"viewport-title");title.pickingMode=PickingMode.Ignore;viewport.Add(title);viewInfo=Text("","viewport-info");viewInfo.pickingMode=PickingMode.Ignore;viewport.Add(viewInfo);hover=Text("","hover");hover.pickingMode=PickingMode.Ignore;hover.style.display=DisplayStyle.None;viewport.Add(hover);
   var inspector=new ScrollView();inspector.AddToClassList("inspector");body.Add(inspector);details=new VisualElement();inspector.Add(details);UpdateDetail();
   AddClassroom(inspector);
   inspector.Add(Text("ANATOMICAL SYSTEM VIEWS","section"));var presets=BrainPresets.Create(model.catalog);var system=new DropdownField(presets.Select(p=>p.name).ToList(),0);system.RegisterValueChangedCallback(e=>{var p=presets.First(x=>x.name==e.newValue);model.bench=false;chapter=null;chapterId="";model.RestoreAll();model.currentChapter=null;model.scope=p.ids.ToHashSet();model.Apply();navigation.FrameVisible();RefreshList();});inspector.Add(system);
   inspector.Add(Text(T("کنترل نما","VIEW CONTROLS"),"section"));var views=Row(inspector);Button("قدامی","Anterior",()=>navigation.Preset("front"),views);Button("بالا","Superior",()=>navigation.Preset("top"),views);var row=Row(inspector);Button("چپ","Left",()=>navigation.Preset("left"),row);Button("راست","Right",()=>navigation.Preset("right"),row);Button("خلفی","Posterior",()=>navigation.Preset("back"),row);
   Button("جا دادن همهٔ قطعات در نما","Fit visible structures",navigation.FrameVisible,inspector);
   var automatic=new Toggle("Auto rotate"){value=navigation.autoRotate};automatic.RegisterValueChangedCallback(e=>navigation.autoRotate=e.newValue);inspector.Add(automatic);
   Button("عکس","Save screenshot",()=>{var path=System.IO.Path.Combine(Application.persistentDataPath,"Brain-Atlas-"+DateTime.Now.ToString("yyyyMMdd-HHmmss")+".png");ScreenCapture.CaptureScreenshot(path,2);Debug.Log("ATLAS_SCREENSHOT "+path);},inspector);
   var fold=new Toggle("Oblique light for cortical folds");fold.RegisterValueChangedCallback(e=>{var light=GameObject.Find("Large warm key");if(light)light.transform.rotation=e.newValue?Quaternion.Euler(10,-70,0):Quaternion.LookRotation(-new Vector3(-3,5,4));});inspector.Add(fold);
   inspector.Add(Text(T("تفکیک اجزا","EXPLODED VIEW"),"section"));var explode=new Slider(0,1){value=model.explosion};explode.RegisterValueChangedCallback(e=>{model.explosion=e.newValue;model.Apply();});inspector.Add(explode);
   inspector.Add(Text(T("شفافیت قشر","CORTEX OPACITY"),"section"));var opacity=new Slider(.03f,1){value=model.opacity};opacity.RegisterValueChangedCallback(e=>{model.opacity=e.newValue;model.Apply();});inspector.Add(opacity);
   inspector.Add(Text(T("کیفیت تصویر","IMAGE QUALITY"),"section"));var qualities=new List<string>{T("متعادل","Balanced"),T("بالا","High"),T("حداکثر","Maximum")};var q=new DropdownField(qualities,quality);q.RegisterValueChangedCallback(e=>SetQuality(qualities.IndexOf(e.newValue)));inspector.Add(q);
   var color=new Toggle(T("رنگ‌بندی آموزشی","Teaching colors")){value=model.colored};color.RegisterValueChangedCallback(e=>{model.colored=e.newValue;model.Apply();});inspector.Add(color);
   Button("بازگرداندن همه به جای اصلی","Reassemble all",()=>{model.RestoreAll();navigation.FrameVisible();UpdateDetail();},inspector);
   if(chapter!=null){inspector.Add(Text(T("زیرمجموعه‌های فصل","CHAPTER SUBGROUPS"),"section"));Button("همهٔ زیرمجموعه‌ها","All subgroups",()=>{model.scope=chapter.ids.ToHashSet();model.isolate=false;model.Apply();navigation.FrameVisible();RefreshList();},inspector);foreach(var family in chapter.families){var f=family;Button(f.fa,f.en,()=>{model.scope=f.ids.ToHashSet();model.isolate=false;model.Apply();navigation.FrameVisible();RefreshList();},inspector);}}
   inspector.Add(Text(T("لایه‌های آناتومیک","ANATOMICAL LAYERS"),"section"));Button("نمایش تمام ۴۳۷ ساختار","Show all 437 structures",()=>{model.scope=null;model.isolate=false;model.Apply();RefreshList();},inspector);
   for(int i=0;i<BrainData.Categories.Length;i++){string key=BrainData.Categories[i];var toggle=new Toggle(Persian?BrainData.CategoryFa[i]:BrainData.CategoryEn[i]){value=model.scope==null||model.catalog.nodes.Where(r=>r.category==key).Any(r=>model.scope.Contains(r.id))};toggle.RegisterValueChangedCallback(e=>{if(model.scope==null)model.scope=model.parts.Keys.ToHashSet();foreach(var r in model.catalog.nodes.Where(r=>r.category==key)){if(e.newValue)model.scope.Add(r.id);else model.scope.Remove(r.id);}model.Apply();RefreshList();});inspector.Add(toggle);}
   inspector.Add(Text(T("مدل آموزشی چندمنبعی؛ کوچک‌ترین قطعه همان مرز موجود در مدل مرجع است. بزرگ‌نمایی جزئیات میکروسکوپی تازه ایجاد نمی‌کند.","Multi-source educational anatomy. Dissection stops at the source model’s segmented boundaries. Zoom does not create microscopic detail."),"subtle"));Button("منبع و مجوز مدل","Model source & license",()=>Application.OpenURL("https://github.com/itayinbarr/brainproject"),inspector);
   var footer=Text(T("کشیدن روی قطعه در میز: جابه‌جایی · کلیک راست: چرخش · اسکرول: زوم · Shift و کشیدن: حرکت نما · Esc: لغو","Bench: drag a part · Right drag: orbit · Scroll: zoom · Shift drag: pan · Esc: cancel"));footer.AddToClassList("footer");screen.Add(footer);screen.Query<UnityEngine.UIElements.TextElement>().ForEach(element=>{if(element.languageDirection==LanguageDirection.Inherit)element.languageDirection=Persian?LanguageDirection.RTL:LanguageDirection.LTR;});RefreshList();
  }
  void AddClassroom(VisualElement parent){
   parent.Add(Text("INSTRUCTOR / QUEST CLASSROOM","section"));
   parent.Add(Text("Publish only the selected part, the visible structures, or the whole brain to the headset app.","subtle"));
   var names=new List<string>{"Selected part only","Visible structures","Whole brain"};var modes=new[]{"part","view","whole"};
   var field=new DropdownField(names,Array.IndexOf(modes,classroom.mode));field.RegisterValueChangedCallback(e=>{classroom.mode=modes[names.IndexOf(e.newValue)];classroom.SetBlank(false);});parent.Add(field);
   if(!classroom.active){Button("شروع","Start class",()=>{classroom.StartTeacher(model);BuildUI();},parent);}
   else {
    var code=new TextField("Headset pairing code"){value=BrainClassroom.FormatCode(classroom.code),isReadOnly=true};parent.Add(code);
    Button("کپی","Copy class code",()=>GUIUtility.systemCopyBuffer=code.value,parent);
    Button("کپی","Copy student web link",()=>{var pair=BrainClassRelay.Derive(classroom.code);GUIUtility.systemCopyBuffer="https://human-atlas-amir.pages.dev/brain-vr#room="+pair.room+"&key="+BrainClassRelay.Hex(pair.key);},parent);
    Button("خالی","Blank / resume student view",()=>classroom.SetBlank(!classroom.blank),parent);
    Button("پایان","End class",()=>{classroom.Stop();BuildUI();},parent);
   }
   classStatus=Text(classroom.status,"subtle");parent.Add(classStatus);
   parent.Add(Text("Prototype internet classroom. Enter the code inside the native Quest app. Share it only with your students.","subtle"));
  }
  void ApplySide(){foreach(var p in model.parts.Values)p.hidden=side!="both"&&p.record.side!="median"&&p.record.side!="midline"&&p.record.side!=side;model.Apply();}
  void RefreshList(){var scroll=list.scrollOffset;list.Clear();var records=model.catalog.nodes.Where(r=>BrainData.Matches(r,query)&&(category=="all"||r.category==category)&&(chapter==null||model.scope==null||model.scope.Contains(r.id))).ToArray();counter.text=T(records.Length+" ساختار · کل مدل: ۴۳۷",records.Length+" results · 437 in reference");foreach(var r in records){var record=r;var b=new Button(()=>Select(record.id,true));b.AddToClassList("part");if(record.id==model.selected)b.AddToClassList("selected");b.Add(Text(Persian?record.fa:record.en,"label-fa"));var subtitle=Text(BrainData.CategoryEn[Array.IndexOf(BrainData.Categories,record.category)]+" · "+(record.side=="left"?"Left":record.side=="right"?"Right":"Midline"),"label-en");subtitle.languageDirection=LanguageDirection.LTR;b.Add(subtitle);list.Add(b);}list.scrollOffset=scroll;}
  public void Select(int id,bool reveal){Debug.Log("ATLAS_SELECTED "+id);model.selected=id;if(reveal){if(model.scope!=null)model.scope.Add(id);model.parts[id].hidden=false;}model.Apply();UpdateDetail();RefreshList();}
  public void Hover(BrainPart part){hover.text=part?(Persian?part.record.fa:part.record.en):"";hover.style.display=part?DisplayStyle.Flex:DisplayStyle.None;}
  public void UpdateDetail(){
   if(details==null)return;details.Clear();if(model.selected<0){details.Add(Text(T("یک ساختار را انتخاب کن","Select a structure"),"heading"));details.Add(Text(T("روی مغز کلیک کن یا نام ساختار را در جست‌وجو بنویس. فصل‌ها را در میز تشریح باز کن تا اجزای آن را جابه‌جا کنی.","Click the brain or search for a structure. Open a chapter on the dissection bench to move its parts."),"description"));return;}
   var p=model.parts[model.selected];var r=p.record;details.Add(Text(Persian?r.fa:r.en,"name"));details.Add(Text((r.side=="left"?"Subject’s left":r.side=="right"?"Subject’s right":"Midline")+" · Structure "+r.id.ToString("D3"),"subtle"));
   details.Add(Text(T("چیست؟","ANATOMY"),"section"));details.Add(Text(Persian?r.descriptionFa:r.descriptionEn,"description"));details.Add(Text(T("نقش و عملکرد","FUNCTION"),"section"));details.Add(Text(Persian?r.functionFa:r.functionEn,"description"));
   Button("پنهان","Hide structure",()=>{p.hidden=true;model.Apply();UpdateDetail();},details);
   var actions=Row(details);Button("جداکردن","Detach",()=>{model.Detach(r.id);if(model.isolate)navigation.Focus(r.id);UpdateDetail();},actions);Button("فقط این قطعه","Isolate",()=>{model.isolate=!model.isolate;model.Apply();navigation.Focus(r.id);},actions);
   var row=Row(details);Button("بازگشت به جای اصلی","Return to anatomy",()=>{model.Restore(r.id);if(model.isolate)navigation.Focus(r.id);Debug.Log("ATLAS_RESTORED "+r.id);UpdateDetail();},row);Button("تمرکز","Focus",()=>navigation.Focus(r.id),row);
   if(chapter!=null&&model.bench)Button("بازگشت به جای میز","Return to bench slot",()=>{p.detached=true;p.transform.localPosition=p.slot;if(model.isolate)navigation.Focus(r.id);},details);
   details.Add(Text(T("یادداشت من برای این قطعه","MY NOTE FOR THIS PART"),"section"));var note=new TextField{multiline=true,value=PlayerPrefs.GetString("note-"+r.id,"")};note.AddToClassList("notes");note.RegisterValueChangedCallback(e=>PlayerPrefs.SetString("note-"+r.id,e.newValue));details.Add(note);
  }
  void OpenChapter(AnatomyChapter c){Debug.Log("ATLAS_CHAPTER "+c.id);chapter=c;chapterId=c.id;query="";category="all";side="both";model.opacity=1;model.OpenChapter(c);if(!c.ids.Contains(model.selected))model.selected=c.ids[0];model.Apply();navigation.yaw=0;navigation.pitch=0;BuildUI();navigation.FrameVisible();}
  void SetQuality(int index){quality=index;var pipeline=GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;if(pipeline){pipeline.renderScale=index==0?1:index==1?1.25f:1.5f;pipeline.msaaSampleCount=4;pipeline.shadowDistance=20;}QualitySettings.antiAliasing=4;}
  bool TextEntryActive(){var focused=screen?.focusController?.focusedElement as VisualElement;return focused is TextField||focused?.GetFirstAncestorOfType<TextField>()!=null;}
  void Update(){if(search!=null&&Input.GetKeyDown(KeyCode.Slash)&&!TextEntryActive()){search.Focus();search.SelectAll();}if(tray)tray.SetActive(model.bench);frames++;frameClock+=Time.unscaledDeltaTime;if(frameClock>1){if(!uiReported&&screen!=null){uiReported=true;Debug.Log("ATLAS_UI root="+screen.worldBound+" panel="+(screen.panel!=null)+" parent="+screen.parent?.worldBound+" viewport="+viewport?.worldBound+" docSame="+(screen==document.rootVisualElement)+" panelRoot="+screen.panel?.visualTree.worldBound+" display="+screen.resolvedStyle.display+" children="+screen.childCount); }fps=frames/frameClock;frames=0;frameClock=0;if(viewInfo!=null)viewInfo.text=T(model.parts.Values.Count(p=>p.gameObject.activeSelf)+" قطعه در نما",model.parts.Values.Count(p=>p.gameObject.activeSelf)+" structures visible")+" · "+fps.ToString("F0")+" FPS";}}
  void OnApplicationQuit(){PlayerPrefs.Save();}
 }
}
