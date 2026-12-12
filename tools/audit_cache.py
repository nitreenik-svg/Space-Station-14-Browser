"""Audit the selected original cache; never turn missing attribution into a grant.

Run with the same --cache/--version/--zstd options as import_ui.py.
Dependencies: Pillow and PyYAML. No cache files are modified.
"""
from cache_reader import get,c,VERSION,extra_args
from PIL import Image
from pathlib import PurePosixPath,Path
import argparse,fnmatch,hashlib,io,json,yaml

parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,default=Path(__file__).resolve().parents[1]/'audit/license-audit.json')
args=parser.parse_args(extra_args)
paths=[p for p, in c.execute('select Path from ContentManifest where VersionId=?',(VERSION,))]
rules=[];warnings=[]
for path in paths:
 name=PurePosixPath(path).name.lower()
 if name not in ['attributions.yml','attribution.yml','attributions.yaml','attribution.yaml']:continue
 try:
  docs=list(yaml.safe_load_all(get(path).decode('utf-8-sig')))
  for doc in docs:
   for rule in (doc if isinstance(doc,list) else [doc]):
    if not isinstance(rule,dict) or 'license' not in rule or 'files' not in rule:continue
    patterns=rule['files'] if isinstance(rule['files'],list) else [rule['files']]
    for pattern in patterns:
     if not isinstance(pattern,str):continue
     # A comma inside one quoted entry is ambiguous, not a multi-file grant.
     if ',' in pattern:warnings.append({'metadata':path,'issue':'ambiguous-file-pattern','pattern':pattern})
     rules.append({'directory':str(PurePosixPath(path).parent),'pattern':pattern,'metadata':path,'license':rule['license'],'copyright':rule.get('copyright'),'source':rule.get('source')})
 except Exception as e:warnings.append({'metadata':path,'issue':'metadata-parse-error','error':str(e)})
rules.sort(key=lambda r:len(r['directory']),reverse=True)

def matching(path):
 for rule in rules:
  prefix=rule['directory']+'/'
  if not path.startswith(prefix):continue
  relative=path[len(prefix):]
  if fnmatch.fnmatchcase(relative,rule['pattern']):return rule
 return None

records=[];counts={};unresolved=[]
for path in paths:
 if not (path.startswith('Textures/') or path.startswith('Audio/') or path.startswith('Fonts/')):continue
 if not path.lower().endswith(('.rsic','.png','.ogg','.wav','.ttf','.otf','.svg','.webp','.mid')):continue
 record={'path':path,'status':'unresolved'}
 try:
  data=get(path);record['sha256']=hashlib.sha256(data).hexdigest();record['bytes']=len(data)
  if path.endswith('.rsic'):
   image=Image.open(io.BytesIO(data));meta=json.loads(image.info['robusttoolbox_rsic_meta']);record.update({'license':meta.get('license'),'copyright':meta.get('copyright'),'source':meta.get('source'),'metadata':'embedded robusttoolbox_rsic_meta'})
  else:
   rule=matching(path)
   if rule:record.update({k:rule.get(k) for k in ['license','copyright','source','metadata']})
  if record.get('license'):
   standard={'CC0-1.0','CC-BY-3.0','CC-BY-4.0','CC-BY-SA-3.0','CC-BY-SA-4.0','CC-BY-NC-3.0','CC-BY-NC-4.0','CC-BY-NC-SA-3.0','CC-BY-NC-SA-4.0'}
   record['status']='declared' if record.get('copyright') or str(record['license']).startswith('CC0') else 'author-metadata-missing'
   if record['license'] not in standard:record['status']='custom-terms-review'
   record['noncommercial']='-NC-' in str(record['license'])
   record['shareAlike']='-SA-' in str(record['license'])
  else:record['reason']='No exact per-file or embedded licensing record was found. Family metadata, font notices and historical grants need separate verification.'
 except Exception as e:record['reason']=str(e)
 counts[record.get('license','UNRESOLVED')]=counts.get(record.get('license','UNRESOLVED'),0)+1
 if record['status']!='declared':unresolved.append(path)
 records.append(record)
fork=c.execute('select ForkId,ForkVersion from ContentVersion where Id=?',(VERSION,)).fetchone()
report={'cacheVersionId':VERSION,'fork':fork[0],'forkVersion':fork[1],'scope':'Selected local official content cache only; this is not an audit of the complete upstream source repository.','summary':{'resources':len(records),'declared':sum(r['status']=='declared' for r in records),'noncommercial':sum(bool(r.get('noncommercial')) for r in records),'unresolvedOrMissingAuthor':len(unresolved),'licenseCounts':counts},'warnings':warnings,'resources':records}
args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report['summary'],ensure_ascii=True))
print('Unresolved resources are not automatically approved for export.')
