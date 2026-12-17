"""Verify the original content and engine refs before any parity checks.

Requires an initialized recursive submodule checkout. Never edits either repo.
"""
import json,pathlib,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
lock=json.loads((root/'reference-lock.json').read_text(encoding='utf-8'))
errors=[]
def git(path, *args):
 result=subprocess.run(['git','--no-optional-locks',*args],cwd=path,text=True,capture_output=True)
 if result.returncode:
  sys.exit(f'Cannot verify {path}: {result.stderr.strip() or args[0]}')
 return result.stdout

def reject_mod_paths(paths):
 for name in paths:
  if any(part.casefold() in {'_skilltrees','skilltrees'} for part in pathlib.PurePosixPath(name).parts):
   sys.exit('Unexpected mod directory: '+name)

reject_mod_paths(git(root,'ls-files','-z').split('\0'))
for key in ['content','engine']:
 record=lock[key];path=root/record['path']
 if not path.exists():errors.append(key+': missing checkout (initialize recursive submodules)');continue
 parent=root if key=='content' else root/lock['content']['path']
 relative=path.relative_to(parent).as_posix()
 url=git(parent,'config','--file','.gitmodules','--get',f'submodule.{relative}.url').strip()
 if url!=record['repository']:
  errors.append(key+': unexpected repository URL')
 link=git(parent,'ls-tree','HEAD','--',relative).strip()
 if link!=f"160000 commit {record['commit']}\t{relative}":
  errors.append(key+': parent gitlink differs from reference-lock.json')
 if git(path,'rev-parse','--show-prefix').strip():
  sys.exit(key+': not a separate checkout')
 changes=git(path,'status','--porcelain=v1','--untracked-files=normal','--ignore-submodules=none')
 if changes:
  errors.append(key+': local changes in baseline checkout:\n'+'\n'.join(changes.splitlines()[:10]))
 reject_mod_paths(git(path,'ls-files','-z').split('\0'))
 for folder in ['Content.Client','Content.Shared','Content.Server','Content.IntegrationTests','Resources','Tools']:
  base=path/folder
  if base.is_dir() and next(base.rglob('_SkillTrees'),None) is not None:
   errors.append(key+': unexpected mod files under '+folder)
 r=subprocess.run(['git','rev-parse','HEAD'],cwd=path,text=True,capture_output=True)
 if r.returncode:errors.append(key+': git revision unavailable');continue
 if r.stdout.strip()!=record['commit']:errors.append(key+': revision differs from reference-lock.json')
 sdk=path/'global.json'
 if key=='content' and sdk.is_file():
  source=json.loads(sdk.read_text(encoding='utf-8-sig'))
  if source.get('sdk',{}).get('version')!=lock['sdk']:errors.append('SDK reference differs from original global.json')
if not errors:
 for line in git(root,'submodule','status','--recursive').splitlines():
  if not line.startswith(' '):
   errors.append('Missing or mismatched nested checkout: '+line)
if errors:
 print('\n'.join(errors));sys.exit(1)
print('PASS: clean content and engine, repository URLs, gitlinks, nested checkouts and SDK verified.')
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
