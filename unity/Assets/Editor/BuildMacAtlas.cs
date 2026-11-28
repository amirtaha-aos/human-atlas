using System;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.TextCore;
using UnityEngine.TextCore.LowLevel;
using UnityEngine.TextCore.Text;
using UnityEngine.UIElements;
namespace HumanAtlas.Editor {
 public static class BuildMacAtlas {
  static void Check(bool success,string message){if(!success)throw new Exception(message);}
  [MenuItem("Human Atlas/Prepare and build Mac")]
  public static void Build(){
   Prepare();Verify();
   var path="Build/Brain Atlas.app";Directory.CreateDirectory("Build");
   var result=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{"Assets/Scenes/Atlas.unity"},locationPathName=path,target=BuildTarget.StandaloneOSX,options=BuildOptions.None});
   Check(result.summary.result==BuildResult.Succeeded,"macOS build failed: "+result.summary.result);
   File.WriteAllText("Reports/mac-build.json",JsonUtility.ToJson(new BuildSummaryData{success=true,output=Path.GetFullPath(path),bytes=(long)result.summary.totalSize,seconds=result.summary.totalTime.TotalSeconds,unity=Application.unityVersion},true));
   Debug.Log("MAC_ATLAS_BUILD_SUCCEEDED "+Path.GetFullPath(path));
  }
  [Serializable]class BuildSummaryData{public bool success;public string output,unity;public long bytes;public double seconds;}
  [MenuItem("Human Atlas/Prepare Mac scene")]
  public static void Prepare(){
   PrepareEnglishFont();
   UnityEditor.XR.OpenXR.Features.FeatureHelpers.RefreshFeatures(BuildTargetGroup.Standalone);
   var desktopXr=UnityEngine.XR.OpenXR.OpenXRSettings.GetSettingsForBuildTargetGroup(BuildTargetGroup.Standalone);if(desktopXr)foreach(var feature in desktopXr.GetFeatures())feature.enabled=false;
   Directory.CreateDirectory("Assets/Scenes");Directory.CreateDirectory("Reports");var sourceImporter=AssetImporter.GetAtPath("Assets/Resources/Anatomy/Brain.fbx") as ModelImporter;if(sourceImporter!=null&&sourceImporter.weldVertices){sourceImporter.weldVertices=false;sourceImporter.SaveAndReimport();}
   var settingsType=typeof(UnityEditor.Editor).Assembly.GetType("UnityEditor.UIElements.UIToolkitProjectSettings")??AppDomain.CurrentDomain.GetAssemblies().Select(a=>a.GetType("UnityEditor.UIElements.UIToolkitProjectSettings")).FirstOrDefault(t=>t!=null);
   Check(settingsType!=null,"Unity UI Toolkit project settings type unavailable");var advancedText=settingsType.GetProperty("enableAdvancedText",BindingFlags.Static|BindingFlags.NonPublic|BindingFlags.Public);Check(advancedText!=null,"Advanced text setting unavailable");advancedText.SetValue(null,true);
   var fontPath="Assets/Resources/UI/Vazirmatn.asset";var fontAsset=AssetDatabase.LoadAssetAtPath<FontAsset>(fontPath);
   if(!fontAsset){var font=AssetDatabase.LoadAssetAtPath<Font>("Assets/Resources/UI/Vazirmatn-Regular.ttf");Check(font,"Persian font missing");fontAsset=FontAsset.CreateFontAsset(font,64,9,GlyphRenderMode.SDFAA,2048,2048,AtlasPopulationMode.Dynamic,true);fontAsset.name="Vazirmatn";AssetDatabase.CreateAsset(fontAsset,fontPath);AssetDatabase.AddObjectToAsset(fontAsset.material,fontAsset);foreach(var texture in fontAsset.atlasTextures)AssetDatabase.AddObjectToAsset(texture,fontAsset);}
   var rendererPath="Assets/Resources/AtlasRenderer.asset";var renderer=AssetDatabase.LoadAssetAtPath<UniversalRendererData>(rendererPath);
   if(!renderer){renderer=ScriptableObject.CreateInstance<UniversalRendererData>();renderer.name="Atlas desktop renderer";AssetDatabase.CreateAsset(renderer,rendererPath);
    var aoType=AppDomain.CurrentDomain.GetAssemblies().Select(a=>a.GetType("UnityEngine.Rendering.Universal.ScreenSpaceAmbientOcclusion")).FirstOrDefault(t=>t!=null);
    if(aoType!=null){var ao=(ScriptableRendererFeature)ScriptableObject.CreateInstance(aoType);ao.name="Contact shading from source geometry";renderer.rendererFeatures.Add(ao);AssetDatabase.AddObjectToAsset(ao,renderer);var data=new SerializedObject(ao);var intensity=data.FindProperty("m_Settings.Intensity");if(intensity!=null)intensity.floatValue=.65f;var radius=data.FindProperty("m_Settings.Radius");if(radius!=null)radius.floatValue=.18f;data.ApplyModifiedPropertiesWithoutUndo();}
    ResourceReloader.ReloadAllNullIn(renderer,"Packages/com.unity.render-pipelines.universal");EditorUtility.SetDirty(renderer);
   }
   var pipelinePath="Assets/Resources/AtlasPipeline.asset";var pipeline=AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(pipelinePath);
   if(!pipeline){pipeline=UniversalRenderPipelineAsset.Create(renderer);AssetDatabase.CreateAsset(pipeline,pipelinePath);}
   pipeline.supportsHDR=true;pipeline.msaaSampleCount=4;pipeline.renderScale=1.25f;pipeline.shadowDistance=20;
   var ps=new SerializedObject(pipeline);var resolution=ps.FindProperty("m_MainLightShadowmapResolution");if(resolution!=null)resolution.intValue=4096;ps.ApplyModifiedPropertiesWithoutUndo();
   GraphicsSettings.defaultRenderPipeline=pipeline;QualitySettings.renderPipeline=pipeline;typeof(UniversalRenderPipelineAsset).Assembly.GetType("UnityEngine.Rendering.Universal.UniversalRenderPipelineGlobalSettings")?.GetMethod("Ensure",BindingFlags.Static|BindingFlags.NonPublic)?.Invoke(null,new object[]{true});
   var tissuePath="Assets/Resources/Anatomy/Tissue.mat";var tissue=AssetDatabase.LoadAssetAtPath<Material>(tissuePath);
   if(!tissue){tissue=new Material(Shader.Find("Universal Render Pipeline/Lit"));tissue.SetFloat("_Smoothness",.34f);tissue.EnableKeyword("_EMISSION");AssetDatabase.CreateAsset(tissue,tissuePath);}
   var glassPath="Assets/Resources/Anatomy/TissueGlass.mat";
   if(!AssetDatabase.LoadAssetAtPath<Material>(glassPath)){var ghost=new Material(tissue);ghost.SetFloat("_Surface",1);ghost.SetFloat("_ZWrite",0);ghost.SetInt("_SrcBlend",(int)BlendMode.SrcAlpha);ghost.SetInt("_DstBlend",(int)BlendMode.OneMinusSrcAlpha);ghost.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");ghost.renderQueue=3000;AssetDatabase.CreateAsset(ghost,glassPath);}
   var panelPath="Assets/Resources/UI/AtlasPanel.asset";var panel=AssetDatabase.LoadAssetAtPath<PanelSettings>(panelPath);
   if(!panel){panel=ScriptableObject.CreateInstance<PanelSettings>();panel.themeStyleSheet=AssetDatabase.LoadAssetAtPath<ThemeStyleSheet>("Assets/Resources/UI/AtlasTheme.tss");panel.scaleMode=PanelScaleMode.ScaleWithScreenSize;panel.referenceResolution=new Vector2Int(1440,900);panel.match=.3f;AssetDatabase.CreateAsset(panel,panelPath);}
   var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);panel=AssetDatabase.LoadAssetAtPath<PanelSettings>(panelPath);var app=new GameObject("Human Atlas Mac");var ui=app.AddComponent<UIDocument>();ui.panelSettings=panel;EditorUtility.SetDirty(ui);app.AddComponent<AtlasApp>();EditorSceneManager.MarkSceneDirty(scene);
   EditorSceneManager.SaveScene(scene,"Assets/Scenes/Atlas.unity");EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene("Assets/Scenes/Atlas.unity",true)};
   PlayerSettings.companyName="Human Atlas";PlayerSettings.productName="Brain Atlas";PlayerSettings.bundleVersion="1.1.0";PlayerSettings.colorSpace=ColorSpace.Linear;
   PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Standalone,"dev.humanatlas.brain.mac");PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
   PlayerSettings.SetArchitecture(NamedBuildTarget.Standalone,1);PlayerSettings.defaultScreenWidth=1440;PlayerSettings.defaultScreenHeight=900;PlayerSettings.fullScreenMode=FullScreenMode.Windowed;PlayerSettings.resizableWindow=true;PlayerSettings.macRetinaSupport=true;PlayerSettings.runInBackground=false;
   PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneOSX,false);PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneOSX,new[]{GraphicsDeviceType.Metal});
   var icon=AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Brand/BrainAtlas.png");if(icon){var sizes=PlayerSettings.GetIconSizes(NamedBuildTarget.Standalone,IconKind.Application);PlayerSettings.SetIcons(NamedBuildTarget.Standalone,sizes.Select(_=>icon).ToArray(),IconKind.Application);}
   AssetDatabase.SaveAssets();
  }
  static void PrepareEnglishFont(){
   const string path="Assets/Resources/UI/AtlasEnglish.asset";
   var existing=AssetDatabase.LoadAssetAtPath<FontAsset>(path);
   if(existing&&existing.sourceFontFile==AssetDatabase.LoadAssetAtPath<Font>("Assets/Resources/UI/Vazirmatn-Regular.ttf"))return;
   if(existing)AssetDatabase.DeleteAsset(path);
   // An embedded OFL font, using its Latin glyphs; no runtime system-font dependency.
   var font=AssetDatabase.LoadAssetAtPath<Font>("Assets/Resources/UI/Vazirmatn-Regular.ttf");
   var asset=FontAsset.CreateFontAsset(font,64,9,GlyphRenderMode.SDFAA,2048,2048,AtlasPopulationMode.Dynamic,true);
   asset.name="AtlasEnglish";asset.hideFlags=HideFlags.None;asset.material.hideFlags=HideFlags.None;foreach(var texture in asset.atlasTextures)texture.hideFlags=HideFlags.None;AssetDatabase.CreateAsset(asset,path);
   AssetDatabase.AddObjectToAsset(asset.material,asset);foreach(var texture in asset.atlasTextures)AssetDatabase.AddObjectToAsset(texture,asset);
   asset.TryAddCharacters("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ·’–—…&/()-+:.,;!?%",out var missing);
   Check(string.IsNullOrEmpty(missing),"Missing English font glyphs: "+missing);EditorUtility.SetDirty(asset);
  }
  [MenuItem("Human Atlas/Verify anatomy and bench")]
  public static void Verify(){
   Directory.CreateDirectory("Reports");var root=new GameObject("Geometry validation");var model=new BrainSpecimen(root.transform);Check(model.parts.Count==437,"Missing reference ID");Check(model.triangleCount==1383522,"Triangle count changed");
   var keys=model.parts.Keys.OrderBy(x=>x).ToArray();Check(keys.SequenceEqual(Enumerable.Range(0,437)),"Anatomy IDs are not the canonical 0–436 range");
   foreach(var r in model.catalog.nodes){Check(!string.IsNullOrWhiteSpace(r.en)&&!string.IsNullOrWhiteSpace(r.fa),"Missing bilingual name "+r.id);Check(!string.IsNullOrWhiteSpace(r.descriptionEn)&&!string.IsNullOrWhiteSpace(r.descriptionFa),"Missing description "+r.id);}
   Check(BrainData.Matches(model.catalog.nodes.First(r=>r.en=="Precentral gyrus"),"پیش‌مرکزی"),"Persian search failed");
   var left=model.catalog.nodes.First(r=>r.en=="Hippocampus"&&r.side=="left");var right=model.catalog.nodes.First(r=>r.en=="Hippocampus"&&r.side=="right");Check(model.parts[left.id].home.x<model.parts[right.id].home.x,"Subject left/right changed at FBX import");
   foreach(var chapter in model.catalog.chapters){
    model.OpenChapter(chapter);
    var laidOut=chapter.ids.Select(id=>model.parts[id]).ToArray();for(int i=0;i<laidOut.Length;i++)for(int j=i+1;j<laidOut.Length;j++){var a=laidOut[i];var b=laidOut[j];bool overlapX=Mathf.Abs(a.slot.x-b.slot.x)<(a.localBounds.size.x+b.localBounds.size.x)/2-.001f;bool overlapY=Mathf.Abs(a.slot.y-b.slot.y)<(a.localBounds.size.y+b.localBounds.size.y)/2-.001f;Check(!(overlapX&&overlapY),"Bench layout overlap in "+chapter.id);}
    Check(model.parts.Values.Count(p=>p.gameObject.activeSelf)==chapter.ids.Length,"Chapter scope mismatch "+chapter.id);
    foreach(var p in model.parts.Values.Where(p=>chapter.ids.Contains(p.record.id))){var before=p.transform.localPosition;var source=p.surfaces[0].GetComponent<MeshFilter>().sharedMesh.vertices[0];model.MoveAndSnap(p.record.id,before+new Vector3(.3f,.2f,0),false);Check(p.transform.localPosition!=before,"Drag did not move specimen");Check(model.MoveAndSnap(p.record.id,p.home+new Vector3(.02f,0,0),true),"Home snap failed");Check(p.transform.localPosition==p.home&&!p.detached,"Incorrect home pose");Check(p.surfaces[0].GetComponent<MeshFilter>().sharedMesh.vertices[0]==source,"Dragging modified geometry");}
    foreach(var family in chapter.families){model.scope=family.ids.ToHashSet();model.Apply();Check(model.parts.Values.Count(p=>p.gameObject.activeSelf)==family.ids.Length,"Family visibility mismatch");}
   }
   foreach(var p in model.parts.Values)p.transform.localRotation=Quaternion.Euler(25,45,75);model.RestoreAll();Check(model.parts.Values.All(p=>Quaternion.Angle(p.transform.localRotation,Quaternion.identity)<.001f),"Reassembly did not reset parcel rotations");
   var snapPart=model.parts[left.id];foreach(float factor in new[]{.25f,1f,50f}){model.root.localScale=Vector3.one*factor;Check(!model.MoveAndSnap(left.id,snapPart.home+Vector3.right*(.08f/factor),true,.06f/factor),"VR snap radius expanded with specimen scale");Check(model.MoveAndSnap(left.id,snapPart.home+Vector3.right*(.02f/factor),true,.06f/factor),"VR world-space snap failed");}model.root.localScale=Vector3.one;
   File.WriteAllText("Reports/anatomy-validation.json", "{\n  \"passed\": true,\n  \"referenceIds\": 437,\n  \"sourceTriangles\": "+model.triangleCount+",\n  \"chapters\": 7,\n  \"registrationRmsMetres\": "+model.registrationError.ToString("R",System.Globalization.CultureInfo.InvariantCulture)+",\n  \"leftRightVerified\": true,\n  \"allChapterPartsDragAndSnapVerified\": true,\n  \"bilingualCatalogVerified\": true\n}\n");
   UnityEngine.Object.DestroyImmediate(root);Debug.Log("ANATOMY_AND_BENCH_VALIDATION_PASSED");
  }
 }
}
