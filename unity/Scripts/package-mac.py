from pathlib import Path
import json,plistlib,subprocess,hashlib
root=Path(__file__).resolve().parents[1]
build=json.loads((root/'Reports/mac-build.json').read_text());anatomy=json.loads((root/'Reports/anatomy-validation.json').read_text());assert build['success'] and anatomy['passed']
app=root/'Build/Brain Atlas.app'
with (app/'Contents/Info.plist').open('rb') as f:info=plistlib.load(f)
assert info['CFBundleIdentifier']=='dev.humanatlas.brain.mac'
binary=app/'Contents/MacOS'/info['CFBundleExecutable']
architectures=subprocess.check_output(['/usr/bin/lipo','-archs',str(binary)],text=True).strip();assert 'arm64' in architectures,architectures
verification=subprocess.run(['/usr/bin/codesign','--verify','--deep','--strict',str(app)],capture_output=True,text=True)
if verification.returncode:
 subprocess.run(['/usr/bin/codesign','--force','--deep','--sign','-',str(app)],check=True)
 subprocess.run(['/usr/bin/codesign','--verify','--deep','--strict',str(app)],check=True)
archive=root/'Build/Brain-Atlas-Mac.zip'
subprocess.run(['/usr/bin/ditto','-c','-k','--sequesterRsrc','--keepParent',str(app),str(archive)],check=True)
report={'archive':str(archive),'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'bytes':archive.stat().st_size,'app':str(app),'architecture':architectures,'localCodeSignatureVerified':True,'notarized':False,'anatomyValidation':'anatomy-validation.json'}
(root/'Reports/package.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
