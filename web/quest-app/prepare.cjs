// Generates the Android shell with Meta's official Bubblewrap 1.24.1 core.
// npm install in this directory, or set QUEST_TOOLS to an existing installation.
const fs=require('node:fs'),path=require('node:path');
const tools=process.env.QUEST_TOOLS||path.join(__dirname,'node_modules');
const {TwaManifest,TwaGenerator,ConsoleLog}=require(path.join(tools,'@meta-quest/bubblewrap-core'));
(async()=>{
 const origin='https://human-atlas-amir.pages.dev',root=path.resolve(__dirname,'..');
 const manifest=TwaManifest.fromWebManifestJson(new URL(origin+'/quest.webmanifest'),JSON.parse(fs.readFileSync(path.join(root,'dist/quest.webmanifest'))));
 Object.assign(manifest,{packageId:'dev.humanatlas.brain',applicationId:'',name:'Human Atlas Brain VR',launcherName:'Brain Atlas',isMetaQuest:true,horizonOSAppMode:'immersive',display:'standalone',enableNotifications:false,enableMicrophone:false,enableSiteSettingsShortcut:false,minSdkVersion:29,appVersionCode:1,appVersionName:'1.0.0',generatorApp:'meta-quest-bubblewrap-1.24.1',signingKey:{path:'../.private/brain-atlas.keystore',alias:'brain-atlas'},fingerprints:[{name:'release',value:JSON.parse(fs.readFileSync(path.join(__dirname,'signing-certificate.json'))).sha256}]});
 const error=manifest.validate();if(error)throw Error(error);
 const android=path.join(__dirname,'android');fs.mkdirSync(android,{recursive:true});
 const original=manifest.iconUrl,mask=manifest.maskableIconUrl,web=manifest.webManifestUrl;
 // Local preview supplies exactly the same public PNGs during generation.
 if(process.env.QUEST_ICON_ORIGIN){manifest.iconUrl=process.env.QUEST_ICON_ORIGIN+'/assets/quest/icon-512.png';manifest.maskableIconUrl=manifest.iconUrl;manifest.webManifestUrl=new URL(process.env.QUEST_ICON_ORIGIN+'/quest.webmanifest');}
 await new TwaGenerator().createTwaProject(android,manifest,new ConsoleLog('quest'));
 manifest.iconUrl=original;manifest.maskableIconUrl=mask;manifest.webManifestUrl=web;
 if(process.env.QUEST_ICON_ORIGIN){
  for(const filename of ['app/build.gradle']){const p=path.join(android,filename);fs.writeFileSync(p,fs.readFileSync(p,'utf8').replaceAll(process.env.QUEST_ICON_ORIGIN,origin));}
 }await manifest.saveToFile(path.join(android,'twa-manifest.json'));
 const gradle=path.join(android,'build.gradle');fs.writeFileSync(gradle,fs.readFileSync(gradle,'utf8').replaceAll('jcenter()','mavenCentral()').replace('gradle:8.9.1','gradle:8.7.2').replaceAll('google()', "mavenCentral()\n        maven { url 'https://maven.aliyun.com/repository/google' }"));
 // Compile with an installed modern SDK; target remains the Meta-recommended 32.
 const app=path.join(android,'app/build.gradle');fs.writeFileSync(app,fs.readFileSync(app,'utf8').replace('compileSdkVersion 32','compileSdkVersion 35'));
 fs.writeFileSync(path.join(android,'local.properties'),'sdk.dir='+(process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT||'')+'\n');
 console.log('Generated immersive Quest Android project; target API 32; no microphone or account permissions.');
})().catch(e=>{console.error(e);process.exit(1)});
