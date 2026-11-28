"""Verify every deployed static asset anonymously against this checkout."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, subprocess, tempfile, sys
from urllib.parse import quote
from datetime import datetime, timezone

root = Path(__file__).resolve().parent.parent
public = 'https://human-atlas-amir.pages.dev/'
files = sorted(p for p in (root/'dist').rglob('*') if p.is_file())
previous_path = root/'cloudflare-public-validation.json'
previous = json.loads(previous_path.read_text()) if '--reuse-passed' in sys.argv and previous_path.exists() else {}
verified = {r['path']: r for r in previous.get('results', []) if r['passed']}

def check(path):
    relative = path.relative_to(root/'dist').as_posix()
    expected = hashlib.sha256(path.read_bytes()).hexdigest()
    if relative in verified and verified[relative]['sha256'] == expected:
        return {**verified[relative], 'reusedVerifiedAt': previous['checkedAt']}
    with tempfile.NamedTemporaryFile() as received:
        result = subprocess.run(['curl', '--fail', '--silent', '--show-error', '--location',
            '--max-time', '360' if path.stat().st_size > 10_000_000 else '60', '--retry', '1', '--output', received.name,
            '--write-out', '%{http_code}', public + quote(relative)], capture_output=True, text=True)
        actual = hashlib.sha256(Path(received.name).read_bytes()).hexdigest()
    print(('PASS ' if result.returncode == 0 and actual == expected else 'FAIL ') + relative, flush=True)
    return {'path': relative, 'http': result.stdout, 'passed': result.returncode == 0 and actual == expected,
            'sha256': expected, 'receivedSha256': actual, 'error': result.stderr.strip() or None}

with ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(check, files))
report = {'url': public, 'checkedAt': datetime.now(timezone.utc).isoformat(),
          'anonymous': True, 'files': len(results), 'passed': all(r['passed'] for r in results), 'results': results}
(root/'cloudflare-public-validation.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k != 'results'}, indent=2))
for item in results:
    if not item['passed']: print(json.dumps(item))
raise SystemExit(0 if report['passed'] else 1)
