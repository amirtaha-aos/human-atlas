"""Sign and validate the native Quest APK, then package a portable install kit."""
from pathlib import Path
import hashlib
import json
import os
import re
import secrets
import subprocess
import zipfile

root = Path(__file__).resolve().parents[1]
apk = root / 'Build/Brain-Atlas-Quest-Unity.apk'
build = json.loads((root / 'Reports/quest-build.json').read_text())
anatomy = json.loads((root / 'Reports/anatomy-validation.json').read_text())
assert build['success'] and anatomy['passed'] and anatomy['referenceIds'] == 437
def choose_directory(candidates, message):
    for value in candidates:
        if value and Path(value).is_dir():
            return Path(value)
    raise SystemExit(message)

editor = Path(os.environ.get('HUMAN_ATLAS_UNITY_EDITOR', '/Applications/Unity/Hub/Editor/6000.3.29f1/Unity.app/Contents/MacOS/Unity'))
android = editor.parent.parent / 'PlaybackEngines/AndroidPlayer'
sdk_root = choose_directory([
    os.environ.get('HUMAN_ATLAS_ANDROID_SDK'), os.environ.get('ANDROID_SDK_ROOT'), os.environ.get('ANDROID_HOME'),
    Path.home() / 'Library/Android/HumanAtlasUnity/SDK', Path.home() / 'Library/Android/sdk', android / 'SDK'
], 'Set HUMAN_ATLAS_ANDROID_SDK to your Android SDK directory.')
version = os.environ.get('HUMAN_ATLAS_BUILD_TOOLS', '36.0.0')
sdk = sdk_root / 'build-tools' / version
if not (sdk / 'apksigner').exists():
    raise SystemExit('Install Android build-tools ' + version + ' or set HUMAN_ATLAS_BUILD_TOOLS.')
java = choose_directory([
    os.environ.get('HUMAN_ATLAS_JDK'), os.environ.get('JAVA_HOME'), android / 'OpenJDK',
    '/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home'
], 'Set HUMAN_ATLAS_JDK or JAVA_HOME to a Java 17 JDK.')
environment = dict(os.environ, JAVA_HOME=str(java))

private = Path(os.environ.get('HUMAN_ATLAS_SIGNING_DIR', str(root / '.private')))
private.mkdir(exist_ok=True, mode=0o700)
private.chmod(0o700)
key = private / 'quest-release.p12'
password = private / 'quest-release-password.txt'
if not key.exists():
    assert not password.exists(), 'A signing password already exists; inspect the private signing directory.'
    password.write_text(secrets.token_urlsafe(36) + '\n')
    password.chmod(0o600)
    subprocess.run([
        str(java / 'bin/keytool'), '-genkeypair', '-noprompt',
        '-alias', 'brain-atlas-quest', '-keyalg', 'RSA', '-keysize', '3072',
        '-validity', '10000', '-storetype', 'PKCS12', '-keystore', str(key),
        '-storepass:file', str(password), '-keypass:file', str(password),
        '-dname', 'CN=Brain Atlas Signing Key,O=Human Atlas'
    ], check=True, capture_output=True, text=True)
assert key.exists() and password.exists()
key.chmod(0o600)
password.chmod(0o600)

signed = apk.with_name('.Brain-Atlas-Quest-signed.apk')
subprocess.run([
    str(sdk / 'apksigner'), 'sign', '--ks', str(key),
    '--ks-key-alias', 'brain-atlas-quest', '--ks-pass', 'file:' + str(password),
    '--v1-signing-enabled', 'false',
    '--v2-signing-enabled', 'true', '--v3-signing-enabled', 'true',
    '--v4-signing-enabled', 'false', '--out', str(signed), str(apk)
], check=True, env=environment, capture_output=True, text=True)
signed.replace(apk)
signature = subprocess.check_output([
    str(sdk / 'apksigner'), 'verify', '--verbose', '--print-certs', str(apk)
], env=environment, text=True)
# On API 32+, the verifier prefers v3. Verify the v2 block separately.
legacy_signature = subprocess.check_output([
    str(sdk / 'apksigner'), 'verify', '--verbose', '--min-sdk-version', '24',
    '--max-sdk-version', '27', str(apk)
], env=environment, text=True, stderr=subprocess.STDOUT)
assert 'Verified using v2 scheme (APK Signature Scheme v2): true' in legacy_signature
assert 'Verified using v3 scheme (APK Signature Scheme v3): true' in signature
assert 'Android Debug' not in signature
subprocess.run([str(sdk / 'zipalign'), '-c', '-P', '16', '4', str(apk)], check=True)
badging = subprocess.check_output([str(sdk / 'aapt'), 'dump', 'badging', str(apk)], text=True)
manifest = subprocess.check_output([
    str(sdk / 'aapt'), 'dump', 'xmltree', str(apk), 'AndroidManifest.xml'
], text=True)
assert "name='dev.humanatlas.brain.quest'" in badging
assert "native-code: 'arm64-v8a'" in badging
assert "sdkVersion:'32'" in badging
assert 'com.oculus.intent.category.VR' in manifest
assert 'quest2|cambria|eureka|quest3s' in manifest
assert 'android.permission.CAMERA' not in manifest
assert 'android.permission.RECORD_AUDIO' not in manifest
assert not re.search(r'android:debuggable[^\n]*0xffffffff', manifest)
with zipfile.ZipFile(apk) as package:
    assert package.testzip() is None
    entries = package.namelist()
    for library in ['libil2cpp.so', 'libUnityOpenXR.so', 'libopenxr_loader.so', 'libunity.so']:
        assert 'lib/arm64-v8a/' + library in entries
    assert any(n.startswith('assets/bin/Data/') for n in entries)
    assert 'assets/Licenses/Brain-CC-BY-SA-4.0.txt' in entries

digest = hashlib.sha256(apk.read_bytes()).hexdigest()
certificate = re.search(r'certificate SHA-256 digest: ([a-f0-9]+)', signature).group(1)
report = {
    'apk': str(apk), 'bytes': apk.stat().st_size, 'sha256': digest,
    'package': 'dev.humanatlas.brain.quest', 'version': '1.1.0', 'versionCode': 110,
    'englishOnly': True, 'nativeUnity': True, 'architecture': 'arm64-v8a / IL2CPP',
    'quest2ListedInManifest': True, 'vrLauncherVerified': True,
    'signatureV2Verified': True, 'signatureV3Verified': True,
    'releaseCertificateSha256': certificate, 'zipAlignment16KBVerified': True,
    'sourceStructures': 437, 'sourceTriangles': 1383522,
    'chapters': 7, 'subgroups': 27, 'headsetTested': False,
    'hardwarePerformanceProfiled': False,
    'classroomInternetRelayVerified': False
}
(root / 'Reports/quest-package.json').write_text(json.dumps(report, indent=2) + '\n')
build['totalBuildOutputBytes'] = build.get('totalBuildOutputBytes', build['bytes'])
build['bytes'] = apk.stat().st_size
build['sha256'] = digest
(root / 'Reports/quest-build.json').write_text(json.dumps(build, indent=2) + '\n')
(apk.parent / 'Brain-Atlas-Quest-SHA256.txt').write_text(digest + '  ' + apk.name + '\n')
kit = apk.parent / 'Brain-Atlas-Quest-Install-Kit.zip'
with zipfile.ZipFile(kit, 'w', zipfile.ZIP_DEFLATED) as package:
    for file, name in [
        (apk, apk.name),
        (root / 'README-Quest-en.md', 'README-Quest-en.md'),
        (root / 'Scripts/Install-Quest.command', 'Install-Quest.command'),
        (apk.parent / 'Brain-Atlas-Quest-SHA256.txt', 'Brain-Atlas-Quest-SHA256.txt')
    ]:
        package.write(file, name)
print(json.dumps(report, indent=2))
print('Install kit:', kit)
