"""Preserve original guidebook definitions and markup for the browser UI.

Uses the same read-only cache arguments as import_ui.py. Does not substitute
content or images for unsupported native guidebook controls.
"""
from cache_reader import get,c,VERSION,extra_args
from pathlib import Path
import json,hashlib,xml.etree.ElementTree as ET,yaml
root=Path(__file__).resolve().parents[1]
definitions={};documents={};failures=[];tagCounts={}
for batch in yaml.safe_load_all(get('Prototypes/Guidebook/__merged.yml').decode('utf-8-sig')):
 if not isinstance(batch,list):continue
 for entry in batch:
  if isinstance(entry,dict) and entry.get('type')=='guideEntry':definitions[entry['id']]=entry
def convert(node):
 tag=node.tag.split('}')[-1];tagCounts[tag]=tagCounts.get(tag,0)+1
 return {'type':tag,'attributes':node.attrib,'text':node.text or '', 'tail':node.tail or '', 'children':[convert(n) for n in node]}
for id,entry in definitions.items():
 path=str(entry.get('text','')).lstrip('/')
 if not path:continue
 try:
  data=get(path);text=data.decode('utf-8-sig')
  # Native guidebook markup has its own parser; XML failures must never discard
  # the original text (unescaped ampersands are valid in the native grammar).
  documents[id]={'path':path,'sha256':hashlib.sha256(data).hexdigest(),'markup':text,'root':None}
  node=ET.fromstring(text)
  documents[id]['root']=convert(node)
 except Exception as e:failures.append({'id':id,'path':path,'error':str(e)})
parents={child for entry in definitions.values() for child in entry.get('children',[])}
roots=[id for id in definitions if id not in parents]
manifest={'version':VERSION,'license':'MIT','copyright':'Copyright (c) 2017-2026 Space Wizards Federation','notice':'Original guidebook source text/definitions only. Referenced images and prototypes keep their own licenses and are not automatically imported here.','entries':definitions,'documents':documents,'roots':roots,'parseFailures':failures,'nativeTagCounts':tagCounts}
out=root/'assets/guidebook';out.mkdir(exist_ok=True)
(out/'bundle.js').write_text('window.SS14_GUIDEBOOK='+json.dumps(manifest,ensure_ascii=False)+';',encoding='utf-8')
(out/'manifest.json').write_text(json.dumps({k:v for k,v in manifest.items() if k not in ['documents','entries']},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'entries':len(definitions),'documents':len(documents),'parseFailures':len(failures),'tags':tagCounts},ensure_ascii=True))
