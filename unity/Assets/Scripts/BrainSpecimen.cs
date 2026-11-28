using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.Rendering;
namespace HumanAtlas {
 public sealed class BrainSpecimen {
  public readonly Dictionary<int,BrainPart> parts=new();
  public readonly Transform root;
  public int triangleCount;public double registrationError;public AnatomyCatalog catalog;
  public HashSet<int> scope;public int selected=-1;public bool isolate,bench,colored;public AnatomyChapter currentChapter;public float explosion,opacity=1;
  readonly Material tissue,ghost;readonly Dictionary<string,Material> appearances=new();
  public BrainSpecimen(Transform parent){
   catalog=BrainData.Load();root=new GameObject("437 registered brain structures").transform;root.SetParent(parent,false);
   tissue=new Material(Resources.Load<Material>("Anatomy/Tissue"));tissue.EnableKeyword("_EMISSION");tissue.SetFloat("_Smoothness",.34f);tissue.SetFloat("_Metallic",0);
   ghost=new Material(Resources.Load<Material>("Anatomy/TissueGlass"));ghost.SetFloat("_Surface",1);ghost.SetFloat("_ZWrite",0);ghost.SetInt("_SrcBlend",(int)BlendMode.SrcAlpha);ghost.SetInt("_DstBlend",(int)BlendMode.OneMinusSrcAlpha);ghost.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");ghost.renderQueue=(int)RenderQueue.Transparent;
   var imported=UnityEngine.Object.Instantiate(Resources.Load<GameObject>("Anatomy/Brain"));imported.name="Reference import (temporary)";
   var entries=catalog.nodes.ToDictionary(r=>r.id);var filters=new Dictionary<int,List<MeshFilter>>();
   foreach(var mesh in imported.GetComponentsInChildren<MeshFilter>()){
    var t=mesh.transform;int id=-1;while(t&&t!=imported.transform.parent){if(t.name.Length>=4&&int.TryParse(t.name.Substring(0,4),out id)&&entries.ContainsKey(id))break;t=t.parent;id=-1;}
    if(id<0)continue;if(!filters.ContainsKey(id))filters[id]=new List<MeshFilter>();filters[id].Add(mesh);
   }
   if(filters.Count!=437)throw new Exception("Expected 437 anatomical IDs; imported "+filters.Count);
   var index=JsonUtility.FromJson<LandmarkIndex>(Resources.Load<TextAsset>("Anatomy/source-centres").text).nodes.ToDictionary(r=>r.id);
   var centres=new Dictionary<int,Vector3>();
   foreach(var entry in filters){var b=new Bounds();bool first=true;foreach(var mf in entry.Value){var mesh=mf.sharedMesh;var matrix=imported.transform.worldToLocalMatrix*mf.transform.localToWorldMatrix;foreach(var v in mesh.vertices){var p=matrix.MultiplyPoint3x4(v);if(first){b=new Bounds(p,Vector3.zero);first=false;}else b.Encapsulate(p);}}centres[entry.Key]=b.center;}
   // Fit the imported FBX basis against all 437 source landmarks. This includes
   // import unit scale and axis conversion; labels alone never determine sides.
   var covariance=Matrix4x4.zero;var cross=Matrix4x4.zero;
   foreach(var pair in centres){var src=index[pair.Key].Position;var a=new Vector4(src.x,src.y,src.z,1);var dst=new Vector4(pair.Value.x,pair.Value.y,pair.Value.z,1);for(int r=0;r<4;r++)for(int c=0;c<4;c++){covariance[r,c]+=a[r]*a[c];cross[r,c]+=dst[r]*a[c];}}
   if(Mathf.Abs(covariance.determinant)<1e-15f)throw new Exception("Anatomical reference landmarks are degenerate");
   var map=cross*covariance.inverse;var inverse=map.inverse;var normalMatrix=inverse.inverse.transpose;
   registrationError=Math.Sqrt(centres.Sum(p=>(inverse.MultiplyPoint3x4(p.Value)-index[p.Key].Position).sqrMagnitude)/437.0);
   if(registrationError>.0001)throw new Exception("Anatomical registration exceeded 0.1 mm: "+registrationError);
   var sourceToAtlas=Matrix4x4.Scale(new Vector3(-1,1,1))*inverse;
   var allBounds=new Bounds();bool begun=false;
   foreach(var e in filters)foreach(var mf in e.Value){var matrix=sourceToAtlas*imported.transform.worldToLocalMatrix*mf.transform.localToWorldMatrix;foreach(var v in mf.sharedMesh.vertices){var p=matrix.MultiplyPoint3x4(v);if(!begun){allBounds=new Bounds(p,Vector3.zero);begun=true;}else allBounds.Encapsulate(p);}}
   float scale=2/Mathf.Max(allBounds.size.x,allBounds.size.y,allBounds.size.z);var center=allBounds.center;
   foreach(var e in filters){
    var part=new GameObject(e.Key.ToString("D4")+" "+entries[e.Key].en).AddComponent<BrainPart>();part.transform.SetParent(root,false);part.record=entries[e.Key];part.home=(sourceToAtlas.MultiplyPoint3x4(centres[e.Key])-center)*scale;part.transform.localPosition=part.home;
    foreach(var mf in e.Value){
     var source=mf.sharedMesh;var mesh=UnityEngine.Object.Instantiate(source);mesh.name=source.name+" registered";
     var matrix=sourceToAtlas*imported.transform.worldToLocalMatrix*mf.transform.localToWorldMatrix;
     mesh.vertices=source.vertices.Select(v=>(matrix.MultiplyPoint3x4(v)-center)*scale-part.home).ToArray();
     if(source.normals.Length==source.vertexCount){var n=matrix.inverse.transpose;mesh.normals=source.normals.Select(v=>n.MultiplyVector(v).normalized).ToArray();}
     // Reversing a reflected import basis requires winding reversal as well.
     for(int sub=0;sub<mesh.subMeshCount;sub++){var indices=mesh.GetTriangles(sub);triangleCount+=indices.Length/3;if(matrix.determinant<0)for(int i=0;i<indices.Length;i+=3)(indices[i+1],indices[i+2])=(indices[i+2],indices[i+1]);mesh.SetTriangles(indices,sub);}
     mesh.RecalculateBounds();
     var surface=new GameObject("Source surface");surface.transform.SetParent(part.transform,false);surface.AddComponent<MeshFilter>().sharedMesh=mesh;var renderer=surface.AddComponent<MeshRenderer>();renderer.sharedMaterials=Enumerable.Repeat(tissue,mesh.subMeshCount).ToArray();renderer.shadowCastingMode=ShadowCastingMode.On;surface.AddComponent<MeshCollider>().sharedMesh=mesh;
    }
    part.surfaces=part.GetComponentsInChildren<Renderer>();var bounds=part.surfaces[0].bounds;foreach(var r in part.surfaces)bounds.Encapsulate(r.bounds);part.localBounds=new Bounds(Vector3.zero,bounds.size);parts.Add(e.Key,part);
   }
   if(triangleCount!=1383522)throw new Exception("Reference triangle count changed: "+triangleCount);
   UnityEngine.Object.DestroyImmediate(imported);SetWhole();
  }
  public void SetWhole(){currentChapter=null;scope=catalog.nodes.Where(r=>new[]{"cortex","deep_grey","diencephalon","brainstem","cerebellum","white_matter","ventricles"}.Contains(r.category)).Select(r=>r.id).ToHashSet();isolate=false;colored=false;Apply();}
  public void RestoreAll(){foreach(var p in parts.Values){p.hidden=false;p.detached=false;p.transform.localPosition=p.home;p.transform.localRotation=Quaternion.identity;}explosion=0;isolate=false;Apply();}
  public void Restore(int id){var p=parts[id];p.detached=false;p.transform.localPosition=p.home;p.transform.localRotation=Quaternion.identity;Apply();}
  public void Apply(){
   foreach(var p in parts.Values){
    bool visible=!p.hidden&&(scope==null||scope.Contains(p.record.id))&&(!isolate||p.record.id==selected);
    p.gameObject.SetActive(visible);if(!p.detached)p.transform.localPosition=p.home+(p.home.sqrMagnitude>.00001f?p.home.normalized*explosion*.9f:Vector3.zero);
    Color color=BrainData.TissueColor(p.record.category);
    if(colored){var family=(currentChapter!=null?currentChapter.families:catalog.chapters.SelectMany(c=>c.families)).FirstOrDefault(f=>f.ids.Contains(p.record.id));if(family!=null)ColorUtility.TryParseHtmlString(family.color,out color);}
    bool transparent=p.record.category=="cortex"&&opacity<.99f&&p.record.id!=selected;color.a=transparent?opacity:1;
    string materialKey=ColorUtility.ToHtmlStringRGBA(color)+(p.record.id==selected?" selected":"")+(p.record.category=="ventricles"?" fluid":"");
    if(!appearances.TryGetValue(materialKey,out var appearance)){appearance=new Material(transparent?ghost:tissue);appearance.SetColor("_BaseColor",color);appearance.SetColor("_EmissionColor",p.record.id==selected?new Color(.055f,.09f,.028f):Color.black);appearance.SetFloat("_Smoothness",p.record.category=="ventricles"?.4f:.34f);appearances.Add(materialKey,appearance);}
    foreach(var r in p.surfaces){if(r.sharedMaterial!=appearance)r.sharedMaterials=Enumerable.Repeat(appearance,r.sharedMaterials.Length).ToArray();r.shadowCastingMode=transparent?ShadowCastingMode.Off:ShadowCastingMode.On;}
   }
  }
  public void OpenChapter(AnatomyChapter chapter){
   RestoreAll();currentChapter=chapter;bench=true;scope=chapter.ids.ToHashSet();colored=true;
   float x=0,y=0,rowHeight=0;var ordered=chapter.families.SelectMany(f=>f.ids).Distinct().Select(id=>parts[id]).ToList();
   foreach(var p in ordered){var extent=p.localBounds.size;float width=extent.x+.14f,height=extent.y+.14f;if(x+width>5.4f&&x>0){x=0;y-=rowHeight;rowHeight=0;}p.slot=new Vector3(x+width/2,y-height/2,0);p.detached=true;p.transform.localPosition=p.slot;x+=width;rowHeight=Mathf.Max(rowHeight,height);}
   var bounds=new Bounds(ordered[0].slot,Vector3.zero);foreach(var p in ordered)bounds.Encapsulate(new Bounds(p.slot,p.localBounds.size));foreach(var p in ordered){p.slot-=bounds.center;p.transform.localPosition=p.slot;}Apply();
  }
  public void Detach(int id){var p=parts[id];if(p.detached)return;p.detached=true;p.slot=p.home+new Vector3(p.home.x>=0?1.1f:-1.1f,.2f,0);p.transform.localPosition=p.slot;}
  public bool MoveAndSnap(int id,Vector3 localPosition,bool released,float snapDistance=.15f){var p=parts[id];p.detached=true;p.transform.localPosition=localPosition;if(released&&Vector3.Distance(localPosition,p.home)<snapDistance){Restore(id);return true;}return false;}
 }
}
