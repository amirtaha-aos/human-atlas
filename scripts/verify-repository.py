"""Check a publishable source snapshot without printing potential secret values."""
from pathlib import Path
from urllib.parse import unquote
import json
import re
import subprocess

root = Path(__file__).resolve().parents[1]
required = [
    'README.md', 'README.fa.md', 'LICENSE.md', 'CONTRIBUTING.md', 'SECURITY.md',
    'docs/BUILDING.md', 'docs/ARCHITECTURE.md', 'docs/VALIDATION.md', 'docs/THIRD_PARTY.md',
    'web/dist/index.html', 'web/dist/brain-view.html', 'web/dist/dissection.html',
    'web/dist/assets/brain.glb', 'web/dist/assets/body/ATTRIBUTION.md',
    'web/dist/assets/eye/ATTRIBUTION.md', 'web/dist/assets/LICENSE-brain.txt',
    'web/dist/.well-known/assetlinks.json', 'web/package.json',
    'unity/Assets/Resources/Anatomy/Brain.fbx',
    'unity/Assets/Resources/Anatomy/catalog.json',
    'unity/Assets/Resources/Anatomy/PROVENANCE.md',
    'unity/Assets/StreamingAssets/Licenses/BouncyCastle-LICENSE.md',
    'unity/Packages/manifest.json', 'unity/Packages/packages-lock.json',
    'unity/ProjectSettings/ProjectVersion.txt', 'unity/README-Quest-en.md',
    '.github/workflows/validate.yml',
]
errors = []
for name in required:
    if not (root / name).is_file():
        errors.append('Missing required source/document: ' + name)

forbidden = {'.private', '.wrangler', '.openai', 'Library', 'Temp', 'Logs', 'Build',
             'UserSettings', 'Tools', '.gradle', '.utmp', '__pycache__'}
private_suffixes = {'.jks', '.keystore', '.p12', '.pfx', '.apk', '.aab', '.idsig'}
text_suffixes = {'.md', '.json', '.py', '.js', '.mjs', '.cjs', '.cs', '.txt', '.yml',
                 '.yaml', '.gradle', '.properties', '.command', '.html', '.css', '.xml'}
patterns = {
    'GitHub credential': re.compile(r'gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{40,}'),
    'AWS credential ID': re.compile(r'(?:AKIA|ASIA)[A-Z0-9]{16}'),
    'private key block': re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
}
files = []
if (root / '.git').exists():
    tracked = subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=root)
    candidates = [root / name for name in tracked.decode().split('\0') if name]
else:
    candidates = root.rglob('*')
for file in candidates:
    relative = file.relative_to(root)
    if '.git' in relative.parts or 'node_modules' in relative.parts:
        continue
    if file.is_symlink():
        errors.append('Unexpected source symlink: ' + relative.as_posix())
        continue
    if not file.is_file():
        continue
    files.append(file)
    if set(relative.parts) & forbidden or file.suffix.lower() in private_suffixes:
        errors.append('Generated/private/distribution file in source: ' + relative.as_posix())
    if file.name == 'local.properties' or (file.name.startswith('.env') and file.name != '.env.example'):
        errors.append('Local environment file in source: ' + relative.as_posix())
    if file.stat().st_size >= 100 * 1024 * 1024:
        errors.append('Source file exceeds repository size guard: ' + relative.as_posix())
    if file.suffix.lower() in text_suffixes and file.stat().st_size < 4 * 1024 * 1024:
        text = file.read_text(errors='replace')
        for label, pattern in patterns.items():
            if pattern.search(text):
                errors.append(label + ' pattern in ' + relative.as_posix())
        if ('/Users/' + 'amirtaha/') in text:
            errors.append('Personal absolute path in ' + relative.as_posix())

if (root / 'unity/Assets/Resources/Anatomy/catalog.json').exists():
    catalog = json.loads((root / 'unity/Assets/Resources/Anatomy/catalog.json').read_text())
    nodes = catalog['nodes']
    if sorted(n['id'] for n in nodes) != list(range(437)):
        errors.append('Canonical brain ID coverage changed')
    if len(catalog['chapters']) != 7 or sum(len(c['families']) for c in catalog['chapters']) != 27:
        errors.append('Brain chapter/subgroup coverage changed')

documents = [root / n for n in ['README.md', 'README.fa.md', 'LICENSE.md', 'CONTRIBUTING.md', 'SECURITY.md']]
documents += list((root / 'docs').glob('*.md'))
documents += list((root / 'unity').glob('README*.md'))
for file in documents:
    if not file.exists():
        continue
    for target in re.findall(r'\]\(([^)]+)\)', file.read_text()):
        target = target.strip().strip('<>')
        if re.match(r'[a-z]+:', target) or target.startswith('#'):
            continue
        target = unquote(target.split('#', 1)[0])
        if target and not (file.parent / target).exists():
            errors.append('Broken local link in ' + str(file.relative_to(root)) + ': ' + target)

if errors:
    print('\n'.join(errors))
    raise SystemExit(1)
print(f'PASS: {len(files)} source files; required docs/assets, canonical brain IDs, local links and publication hygiene checked.')
