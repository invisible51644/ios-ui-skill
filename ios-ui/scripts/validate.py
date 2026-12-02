#!/usr/bin/env python3
"""Validate portable bundle integrity; optional original source and ZIP checks. Python stdlib only."""
from pathlib import Path
import argparse, hashlib, json, re, shutil, subprocess, zipfile

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--baseline-dir', type=Path)
parser.add_argument('--zip', type=Path)
args = parser.parse_args()
errors = []
def require(ok, message):
    if not ok: errors.append(message)
def digest(data): return hashlib.sha256(data).hexdigest()

required = ['SKILL.md','CHANGELOG.md','UPGRADE.md','VALIDATION.md','LICENSE',
            'references/shapes.md','references/glass-readability.md','references/scroll-chrome.md',
            'references/assets/ios-shapes.js','references/assets/ios-scroll-chrome.js',
            'references/assets/ios-glass-readability.js','references/liquid-glass.js',
            'references/assets/ios-press-feedback.js','references/assets/ios-liquid-switch.js',
            'references/assets/ios-icons.js','references/assets/ios-context-menu.js','references/assets/ios-context-menu.css',
            'tests/context-menu.html','tests/context-menu-check.mjs','tests/context-menu-runner.mjs',
            'tests/switch-tempo.html','tests/switch-tempo-check.mjs','tests/switch-material-check.mjs','tests/switch-tempo-runner.mjs',
            'tests/evidence/switch-tempo-regression.json','tests/chat-switch-tempo-record.mjs','tests/evidence/chat-switch-tempo-sequence.mp4','tests/evidence/chat-switch-tempo-recording.json','tests/baseline/ios-liquid-switch-before-tempo.js','tests/baseline/press-feedback-before-tempo.mjs',
            'tests/chat-context-demo.html','tests/chat-context-check.mjs','tests/evidence/context-menu-regression.json',
            'tests/list-groups.html','tests/list-groups.js','tests/list-groups.css','tests/list-groups-check.mjs',
            'tests/press-feedback.html','tests/press-feedback-check.mjs','tests/press-feedback-runner.mjs',
            'tests/switch-application.html','tests/switch-application-check.mjs','tests/switch-application-record.mjs','tests/switch-application-runner.mjs',
            'tests/evidence/switch-application-results.json','tests/evidence/switch-application-recording.json','tests/evidence/switch-application-sequence.mp4',
            'tests/evidence/list-groups-results.json','tests/evidence/list-groups-light-mobile.png','tests/evidence/list-groups-dark-mobile.png','tests/evidence/press-results.json','tests/index.html','tests/shapes.html','tests/optics.html','tests/color.html','tests/scroll.html']
for name in required: require((root/name).is_file(), 'Missing '+name)
skill=(root/'SKILL.md').read_text()
require(skill.startswith('---\nname: ios-ui\n'), 'Invalid skill name/frontmatter')
require(re.search(r'^  version: "\d+\.\d+\.\d+(?:-candidate)?"', skill, re.M), 'Wrong version')
for p in root.rglob('*'):
    if not p.is_file(): continue
    rel=p.relative_to(root)
    require(p.name!='.DS_Store' and '__pycache__' not in p.parts, 'Unwanted system file '+str(rel))
    if p.suffix not in {'.md','.js','.mjs','.css','.html','.py','.json'}: continue
    text=p.read_text()
    # Detect machine-specific paths without including one in the portable validator itself.
    require(not re.search(r'/(?:Users|home)/[^/\s]+/',text), 'Machine path in '+str(rel))
    links=[]
    if p.suffix=='.md': links += re.findall(r'\]\(([^\s)]+)\)',text)
    if p.suffix=='.html': links += re.findall(r'(?:href|src)="([^"]+)"',text)
    for link in links:
        if re.match(r'^(https?:|data:|mailto:|#)',link) or "'+" in link: continue
        link=link.split('#')[0].split('?')[0]
        if not link: continue
        target=(p.parent/link).resolve()
        require(target.is_relative_to(root), 'Escaping relative link '+str(rel)+': '+link)
        require(target.exists(), 'Broken relative link '+str(rel)+': '+link)

manifest=json.loads((root/'tests/baseline-v3.1.0.sha256.json').read_text())
for fixture,source in [('liquid-glass.js','references/liquid-glass.js'),('ios-ui-kit.css','references/assets/ios-ui-kit.css'),('ios-ui-kit.js','references/assets/ios-ui-kit.js')]:
    require(digest((root/'tests/baseline'/fixture).read_bytes())==manifest[source], 'Baseline fixture changed: '+fixture)
require(digest((root/'references/assets/ios-ui-kit.js').read_bytes())==manifest['references/assets/ios-ui-kit.js'],'Original interaction implementation changed')
if args.baseline_dir:
    for name,sha in manifest.items():
        p=args.baseline_dir/name
        require(p.is_file() and digest(p.read_bytes())==sha, 'Protected original changed: '+name)
    actual={str(p.relative_to(args.baseline_dir)) for p in args.baseline_dir.rglob('*') if p.is_file()}
    require(actual==set(manifest), 'Protected original file set changed')

if shutil.which('node'):
    for p in list(root.rglob('*.js'))+list(root.rglob('*.mjs')):
        result=subprocess.run(['node','--check',str(p)],capture_output=True,text=True)
        require(result.returncode==0,'JS parse error: '+str(p.relative_to(root)))
    result=subprocess.run(['node',str(root/'tests/run-math.mjs')],capture_output=True,text=True)
    require(result.returncode==0,'Math verification failed: '+result.stdout+result.stderr)
else: print('NOT RUN: JavaScript syntax/math checks (Node unavailable)')

if args.zip:
    with zipfile.ZipFile(args.zip) as z:
        require(z.testzip() is None,'ZIP CRC failure')
        expected={'ios-ui/'+str(p.relative_to(root)):p for p in root.rglob('*') if p.is_file()}
        require(set(z.namelist())==set(expected),'ZIP/source file set mismatch')
        for name,p in expected.items():
            if name in z.namelist():require(z.read(name)==p.read_bytes(),'ZIP/source bytes mismatch: '+name)

if errors:
    print(json.dumps({'passed':False,'errors':errors},ensure_ascii=False,indent=2))
    raise SystemExit(1)
print(json.dumps({'passed':True,'files':sum(p.is_file() for p in root.rglob('*')),
                  'originalCompared':bool(args.baseline_dir),'zipCompared':bool(args.zip)},indent=2))
