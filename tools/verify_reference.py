"""Verify the original content and engine refs before any parity checks.

Requires an initialized recursive submodule checkout. Never edits either repo.
"""
import json,pathlib,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
lock=json.loads((root/'reference-lock.json').read_text(encoding='utf-8'))
errors=[]
for key in ['content','engine']:
 record=lock[key];path=root/record['path']
 if not path.exists():errors.append(key+': missing checkout (initialize recursive submodules)');continue
 r=subprocess.run(['git','rev-parse','HEAD'],cwd=path,text=True,capture_output=True)
 if r.returncode:errors.append(key+': git revision unavailable');continue
 if r.stdout.strip()!=record['commit']:errors.append(key+': revision differs from reference-lock.json')
 sdk=path/'global.json'
 if key=='content' and sdk.is_file():
  source=json.loads(sdk.read_text(encoding='utf-8-sig'))
  if source.get('sdk',{}).get('version')!=lock['sdk']:errors.append('SDK reference differs from original global.json')
if errors:
 print('\n'.join(errors));sys.exit(1)
print('PASS: original content, engine and SDK revisions match the locked reference.')
manifest=root/'upstream-ui/SOURCE-MANIFEST.json'
if manifest.is_file():
 snapshot=json.loads(manifest.read_text(encoding='utf-8'))
 for item in snapshot['files']:
  relative=item['path']
  if relative.startswith('RobustToolbox/'):
   original=root/lock['engine']['path']/relative.removeprefix('RobustToolbox/')
  else:original=root/lock['content']['path']/relative
  copy=root/'upstream-ui'/relative
  if not original.is_file():errors.append('Original source not found: '+relative);continue
  def normalize(data):
   return data.removeprefix(b'\xef\xbb\xbf').replace(b'\r\n',b'\n').rstrip(b'\n')
  if normalize(original.read_bytes())!=normalize(copy.read_bytes()):
   errors.append('Retained source differs from pinned original: '+relative)
 if errors:print('\n'.join(errors));sys.exit(1)
 print('PASS: retained source snapshots match the pinned original source files.')
