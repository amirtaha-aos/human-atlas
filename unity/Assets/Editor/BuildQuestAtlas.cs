using System;
using System.IO;
using System.Linq;
using System.Reflection;
using TMPro;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEditor.XR.Management;
using UnityEditor.XR.Management.Metadata;
using UnityEditor.XR.OpenXR.Features;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.TextCore.LowLevel;
using UnityEngine.XR.Management;
using UnityEngine.XR.OpenXR;
using UnityEngine.XR.OpenXR.Features.Interactions;
using UnityEngine.XR.OpenXR.Features.MetaQuestSupport;

namespace HumanAtlas.Editor {
 public static class BuildQuestAtlas {
  static void Check(bool ok,string reason){if(!ok)throw new Exception(reason);}
  public static void Build(){
   Prepare();BuildMacAtlas.Verify();VerifyClassroom.Verify();Directory.CreateDirectory("Build");
   var result=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{"Assets/Scenes/QuestAtlas.unity"},target=BuildTarget.Android,locationPathName="Build/Brain-Atlas-Quest-Unity.apk",options=BuildOptions.None});
   Check(result.summary.result==BuildResult.Succeeded,"Native Quest build failed: "+result.summary.result);
   File.WriteAllText("Reports/quest-build.json","{\"success\":true,\"nativeUnity\":true,\"englishOnly\":true,\"architecture\":\"ARM64 / IL2CPP\",\"openXR\":true,\"sourceIds\":437,\"deviceTested\":false,\"output\":\"Build/Brain-Atlas-Quest-Unity.apk\",\"bytes\":"+new FileInfo("Build/Brain-Atlas-Quest-Unity.apk").Length+"}");Debug.Log("QUEST_NATIVE_BUILD_SUCCEEDED");
  }
  public static void Prepare(){
   Check(BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.Android,BuildTarget.Android),"Unity Android Build Support is not installed");
   BuildMacAtlas.Prepare();
   Directory.CreateDirectory("Assets/XR");
   if(!EditorBuildSettings.TryGetConfigObject(XRGeneralSettings.k_SettingsKey,out XRGeneralSettingsPerBuildTarget general)){
    general=ScriptableObject.CreateInstance<XRGeneralSettingsPerBuildTarget>();AssetDatabase.CreateAsset(general,"Assets/XR/GeneralSettings.asset");EditorBuildSettings.AddConfigObject(XRGeneralSettings.k_SettingsKey,general,true);
   }
   var android=general.SettingsForBuildTarget(BuildTargetGroup.Android);
   if(!android){general.CreateDefaultSettingsForBuildTarget(BuildTargetGroup.Android);android=general.SettingsForBuildTarget(BuildTargetGroup.Android);}
   if(!android.Manager){var manager=ScriptableObject.CreateInstance<XRManagerSettings>();manager.name="Android OpenXR loader";AssetDatabase.AddObjectToAsset(manager,general);android.AssignedSettings=manager;}
   android.InitManagerOnStart=true;Check(XRPackageMetadataStore.AssignLoader(android.Manager,"UnityEngine.XR.OpenXR.OpenXRLoader",BuildTargetGroup.Android),"Unable to assign OpenXR loader");
   FeatureHelpers.RefreshFeatures(BuildTargetGroup.Android);var xr=OpenXRSettings.GetSettingsForBuildTargetGroup(BuildTargetGroup.Android);Check(xr,"OpenXR Android settings missing");
   foreach(var feature in xr.GetFeatures())feature.enabled=false;
   var quest=xr.GetFeature<MetaQuestFeature>();Check(quest,"Meta Quest support feature missing");quest.enabled=true;quest.enableSystemKeyboard=false;
   var questSettings=new SerializedObject(quest);var targets=questSettings.FindProperty("targetDevices");
   if(targets!=null)for(int i=0;i<targets.arraySize;i++){var item=targets.GetArrayElementAtIndex(i);var name=item.FindPropertyRelative("manifestName").stringValue;item.FindPropertyRelative("enabled").boolValue=name=="quest2"||name=="cambria"||name=="eureka"||name=="quest3s";}
   var symmetric=questSettings.FindProperty("m_symmetricProjection");if(symmetric!=null)symmetric.boolValue=true;questSettings.ApplyModifiedPropertiesWithoutUndo();
   var touch=xr.GetFeature<OculusTouchControllerProfile>();Check(touch,"Touch controller profile missing");touch.enabled=true;xr.renderMode=OpenXRSettings.RenderMode.SinglePassInstanced;
   EditorUtility.SetDirty(android);EditorUtility.SetDirty(general);EditorUtility.SetDirty(xr);EditorUtility.SetDirty(quest);EditorUtility.SetDirty(touch);
   var renderer=AssetDatabase.LoadAssetAtPath<UniversalRendererData>("Assets/Resources/QuestRenderer.asset");if(!renderer){renderer=ScriptableObject.CreateInstance<UniversalRendererData>();AssetDatabase.CreateAsset(renderer,"Assets/Resources/QuestRenderer.asset");ResourceReloader.ReloadAllNullIn(renderer,"Packages/com.unity.render-pipelines.universal");}
   var pipeline=AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>("Assets/Resources/QuestPipeline.asset");if(!pipeline){pipeline=UniversalRenderPipelineAsset.Create(renderer);AssetDatabase.CreateAsset(pipeline,"Assets/Resources/QuestPipeline.asset");}
   pipeline.supportsHDR=false;pipeline.msaaSampleCount=4;pipeline.renderScale=1;pipeline.shadowDistance=0;pipeline.supportsCameraDepthTexture=false;pipeline.supportsCameraOpaqueTexture=false;var mobile=new SerializedObject(pipeline);mobile.FindProperty("m_AdditionalLightsRenderingMode").intValue=(int)LightRenderingMode.PerVertex;mobile.FindProperty("m_MainLightShadowsSupported").boolValue=false;mobile.ApplyModifiedPropertiesWithoutUndo();
   GraphicsSettings.defaultRenderPipeline=pipeline;QualitySettings.renderPipeline=pipeline;EditorUtility.SetDirty(pipeline);
   if(!Resources.Load<TMP_FontAsset>("UI/AtlasQuestFont")){
    var source=AssetDatabase.LoadAssetAtPath<Font>("Assets/Resources/UI/Vazirmatn-Regular.ttf");var font=TMP_FontAsset.CreateFontAsset(source,64,9,GlyphRenderMode.SDFAA,2048,2048,TMPro.AtlasPopulationMode.Dynamic,true);font.name="AtlasQuestFont";font.hideFlags=HideFlags.None;font.material.hideFlags=HideFlags.None;foreach(var texture in font.atlasTextures)texture.hideFlags=HideFlags.None;
    AssetDatabase.CreateAsset(font,"Assets/Resources/UI/AtlasQuestFont.asset");AssetDatabase.AddObjectToAsset(font.material,font);foreach(var texture in font.atlasTextures)AssetDatabase.AddObjectToAsset(texture,font);font.TryAddCharacters("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ·’–—…&/()-+:.,;!?%−",out _);EditorUtility.SetDirty(font);
   }
   if(!Resources.Load<Material>("UI/QuestRay")){var ray=new Material(Shader.Find("Universal Render Pipeline/Unlit"));ray.SetColor("_BaseColor",new Color(.55f,.8f,.4f));AssetDatabase.CreateAsset(ray,"Assets/Resources/UI/QuestRay.mat");}
   var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);new GameObject("Native Quest brain atlas").AddComponent<QuestAtlas>();EditorSceneManager.SaveScene(scene,"Assets/Scenes/QuestAtlas.unity");EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene("Assets/Scenes/QuestAtlas.unity",true)};
   var templates=new SerializedObject(AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset")[0]);var customSettings=templates.FindProperty("useCustomGradleSettingsTemplate");if(customSettings!=null)customSettings.boolValue=true;templates.ApplyModifiedPropertiesWithoutUndo();
   PlayerSettings.productName="Brain Atlas Quest";PlayerSettings.bundleVersion="1.1.0";PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Android,"dev.humanatlas.brain.quest");PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android,ScriptingImplementation.IL2CPP);PlayerSettings.SetApiCompatibilityLevel(NamedBuildTarget.Android,ApiCompatibilityLevel.NET_Standard_2_0);PlayerSettings.Android.targetArchitectures=AndroidArchitecture.ARM64;PlayerSettings.Android.minSdkVersion=(AndroidSdkVersions)32;PlayerSettings.Android.targetSdkVersion=(AndroidSdkVersions)35;PlayerSettings.Android.bundleVersionCode=110;PlayerSettings.Android.useCustomKeystore=false;PlayerSettings.Android.forceInternetPermission=true;PlayerSettings.Android.androidIsGame=false;
   PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android,false);PlayerSettings.SetGraphicsAPIs(BuildTarget.Android,new[]{GraphicsDeviceType.Vulkan});PlayerSettings.defaultInterfaceOrientation=UIOrientation.LandscapeLeft;
   var player=new SerializedObject(AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset")[0]);var input=player.FindProperty("activeInputHandler");if(input!=null)input.intValue=2;player.ApplyModifiedPropertiesWithoutUndo();
#if UNITY_ANDROID
   var localTools=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Personal),"Library/Android/HumanAtlasUnity");
   string sdk=Environment.GetEnvironmentVariable("HUMAN_ATLAS_ANDROID_SDK");
   string ndk=Environment.GetEnvironmentVariable("HUMAN_ATLAS_ANDROID_NDK");
   string jdk=Environment.GetEnvironmentVariable("HUMAN_ATLAS_JDK");
   if(string.IsNullOrEmpty(sdk)&&Directory.Exists(Path.Combine(localTools,"SDK")))sdk=Path.Combine(localTools,"SDK");
   if(string.IsNullOrEmpty(ndk)&&Directory.Exists(Path.Combine(localTools,"NDK")))ndk=Path.Combine(localTools,"NDK");
   if(!string.IsNullOrEmpty(sdk))UnityEditor.Android.AndroidExternalToolsSettings.sdkRootPath=sdk;
   if(!string.IsNullOrEmpty(ndk))UnityEditor.Android.AndroidExternalToolsSettings.ndkRootPath=ndk;
   if(!string.IsNullOrEmpty(jdk))UnityEditor.Android.AndroidExternalToolsSettings.jdkRootPath=jdk;
#endif
   AssetDatabase.SaveAssets();Debug.Log("QUEST_PROJECT_PREPARED English native OpenXR / ARM64");
  }
 }
}
