"""Build, align, sign and verify the Quest APK without exposing signing passwords."""
from pathlib import Path
import hashlib,json,os,subprocess,sys
root=Path(__file__).resolve().parent
sdk=Path(os.environ.get('ANDROID_HOME','/usr/local/share/android-commandlinetools'))
jdk=Path(os.environ.get('JAVA_HOME','/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home'))
env={**os.environ,'ANDROID_HOME':str(sdk),'JAVA_HOME':str(jdk)}
if '--skip-build' not in sys.argv:
 subprocess.run([str(root/'android/gradlew'),'-p',str(root/'android'),'assembleRelease','--no-daemon','--console=plain'],env=env,check=True)
tools=sdk/'build-tools/35.0.0'
unsigned=root/'android/app/build/outputs/apk/release/app-release-unsigned.apk'
aligned=root/'android/app/build/outputs/apk/release/app-release-aligned.apk'
release=root/'releases/brain-atlas-quest-1.0.0.apk'
release.parent.mkdir(exist_ok=True)
subprocess.run([str(tools/'zipalign'),'-f','-p','4',str(unsigned),str(aligned)],check=True,env=env)
password='file:'+str(root/'.private/signing-password')
subprocess.run([str(tools/'apksigner'),'sign','--ks',str(root/'.private/brain-atlas.keystore'),'--ks-key-alias','brain-atlas','--ks-pass',password,'--out',str(release),str(aligned)],check=True,env=env)
verification=subprocess.run([str(tools/'apksigner'),'verify','--verbose','--print-certs',str(release)],check=True,capture_output=True,text=True,env=env)
certificate=json.loads((root/'signing-certificate.json').read_text())
expected=certificate['sha256'].replace(':','').lower()
assert expected in verification.stdout.lower(),'APK signing certificate differs from hosted Digital Asset Links'
badging=subprocess.run([str(tools/'aapt'),'dump','badging',str(release)],check=True,capture_output=True,text=True,env=env).stdout
assert "package: name='dev.humanatlas.brain'" in badging
assert "targetSdkVersion:'32'" in badging
report={'apk':str(release),'bytes':release.stat().st_size,'sha256':hashlib.sha256(release.read_bytes()).hexdigest(),'package':'dev.humanatlas.brain','version':'1.0.0','certificateSha256':certificate['sha256'],'signatureVerified':True,'targetSdk':32,'appMode':'immersive','physicalQuestTested':False,'installed':False,'internetRequired':True}
(root/'releases/build-report.json').write_text(json.dumps(report,indent=2)+'\n')
(root/'releases/apk-verification.txt').write_text(verification.stdout+'\n'+badging)
print(json.dumps(report,indent=2))
