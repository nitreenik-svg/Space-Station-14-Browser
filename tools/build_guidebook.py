"""Compile guidebook text from the locked vanilla source archive or checkout."""
import argparse
import json
from pathlib import Path
import re
import zipfile
import yaml

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--archive', type=Path)
args = parser.parse_args()
lock = json.loads((root/'reference-lock.json').read_text())['content']
if args.archive:
    archive = zipfile.ZipFile(args.archive)
    if archive.comment.decode() != lock['commit']:
        raise ValueError('Wrong source revision')
    prefix = archive.namelist()[0]+'Resources/'
    files = [n[len(prefix):] for n in archive.namelist() if n.startswith(prefix)]
    def read(path):
        return archive.read(prefix+path).decode('utf-8-sig')
else:
    resources = root/lock['path']/'Resources'
    files = [p.relative_to(resources).as_posix() for p in resources.rglob('*') if p.is_file()]
    def read(path):
        return (resources/path).read_text(encoding='utf-8-sig')

entries = {}
strings = {}
keys = {}
for path in sorted(files):
    if path.startswith('Prototypes/Guidebook/') and path.endswith('.yml'):
        for entry in yaml.safe_load(read(path)) or []:
            if entry.get('type') != 'guideEntry':
                continue
            name = entry['id']
            if name in entries:
                raise ValueError(name)
            entries[name] = dict(entry, markup=read(entry['text'].lstrip('/')))
    if path.startswith('Locale/en-US/') and path.endswith('.ftl'):
        strings.update(re.findall(r'^(species-name-[\w-]+|guide-entry-[\w-]+|guidebook-[\w-]+|ui-rules-button-home) *= *(.*)$', read(path), re.M))
for binding in yaml.safe_load(read('keybinds.yml'))['binds']:
    keys.setdefault(binding['function'], '+'.join(str(binding[k]) for k in ('mod1','mod2','mod3','key') if k in binding))
children = {child for e in entries.values() for child in e.get('children', [])}
if not entries or children - entries.keys():
    raise ValueError('Missing guide entries: '+str(children - entries.keys()))
data = dict(entries=entries, roots=sorted(entries.keys()-children), keys=keys,
            strings=strings, commit=lock['commit'])
out = root/'assets/ui/guidebook.js'
out.write_text('window.SS14_GUIDE='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print(len(entries), 'entries',len(keys),'bindings',out.stat().st_size,'bytes')
