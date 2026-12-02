#!/usr/bin/env python3
"""Package this self-contained candidate under the installable ios-ui/ ZIP root."""
from pathlib import Path
import argparse, subprocess, sys, zipfile
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('output',type=Path)
a=p.parse_args()
subprocess.run([sys.executable,str(root/'scripts/validate.py')],check=True)
a.output.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(a.output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for f in sorted(root.rglob('*')):
        if f.is_file():z.write(f,'ios-ui/'+str(f.relative_to(root)))
subprocess.run([sys.executable,str(root/'scripts/validate.py'),'--zip',str(a.output.resolve())],check=True)
print(a.output)
