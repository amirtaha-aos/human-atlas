"""Package only the public static site for Cloudflare Pages Direct Upload."""
from pathlib import Path
import hashlib
import json
import zipfile

project = Path(__file__).resolve().parent.parent
root = project / 'dist'
output = project.parent / 'human-atlas-cloudflare-pages.zip'
files = sorted(p for p in root.rglob('*') if p.is_file())
required = {'learn.html', 'learning.css', 'learning.js', 'learning-3d.js', 'assets/learning/manifest.json', 'assets/learning/ATTRIBUTION.md', 'learning-data.json', 'index.html', 'brain.html', 'organ.html', 'assets/brain.glb', 'brain-view.html', 'brain.css', 'brain-chapters.js', 'brain-geometry.js', 'dissection.html', 'dissection.css', 'dissection.js', 'dissection-layout.js', 'dissection-drag.js', 'brain-vr.html', 'brain-vr.css', 'brain-vr.js', 'brain-vr-model.js', 'brain-class.js', 'class-relay.js', 'brain-rendering.js', 'app.js', 'organ-entry.js', 'atlas-i18n.js',
            'eye-view.html', 'eye.js', 'eye.css', 'eye-micro-model.js', 'eye-anatomy.json',
            'assets/eye/hra-eye.glb', 'assets/eye/manifest.json', 'assets/eye/ATTRIBUTION.md',
            'assets/body/manifest.json', 'assets/body/ATTRIBUTION.md',
            'assets/body/LICENSE-source.txt', 'assets/LICENSE-brain.txt'}
names = {p.relative_to(root).as_posix() for p in files}
assert required <= names, f'Missing public assets: {required - names}'
assert len(files) <= 1000, 'Exceeds dashboard upload file limit'
for path in files:
    relative = path.relative_to(root)
    assert not path.is_symlink(), f'Symlink not allowed: {relative}'
    assert relative.as_posix() == '.well-known/assetlinks.json' or not any(part.startswith('.') for part in relative.parts), relative
    assert path.stat().st_size <= 25 * 1024 * 1024, f'Asset too large: {relative}'
with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for path in files:
        archive.write(path, path.relative_to(root).as_posix())
with zipfile.ZipFile(output) as archive:
    assert archive.testzip() is None, 'Archive verification failed'
    assert set(archive.namelist()) == names
report = {'archive': str(output), 'fileCount': len(files),
          'archiveBytes': output.stat().st_size,
          'largestAssetBytes': max(p.stat().st_size for p in files),
          'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
          'deployed': False}
output.with_suffix('.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
