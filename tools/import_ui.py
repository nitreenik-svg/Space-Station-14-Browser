"""Extract original SS14 UI assets; preserve supplied attribution, including NC."""
from cache_reader import get,c,VERSION
import pathlib,json,base64,hashlib,sys
from PIL import Image
import re,struct,xml.etree.ElementTree as ET
root=pathlib.Path(__file__).resolve().parents[1];out=root/'assets/ui';out.mkdir(exist_ok=True)
assets={};records=[]
def add(key,path,license,copyright,source,notice=None):
 data=get(path)
 mime='font/ttf' if path.endswith('.ttf') else 'image/png'
 assets[key]='data:'+mime+';base64,'+base64.b64encode(data).decode()
 records.append(dict(key=key,path=path,license=license,copyright=copyright,source=source,changes='Unmodified original file; browser display scaling only.',sha256=hashlib.sha256(data).hexdigest(),notice=notice))
source='https://github.com/space-wizards/space-station-14'
meta=json.loads(get('Textures/Interface/Default/meta.json'))
for key in ['back','belt','ears','glasses','gloves','hand_l','hand_r','head','id','mask','neck','pocket','shoes','suit','suit_storage','toggle','uniform']:
 add(key,'Textures/Interface/Default/Slots/'+key+'.png',meta['license'],meta['copyright'],source+'/tree/master/Resources/Textures/Interface/Default', 'Default UI family metadata declares CC-BY-NC-SA-3.0. Included conservatively under those noncommercial terms, with the full family copyright statement.')
for key in ['SlotBackground','blocked','item_status_left','item_status_right','slot_highlight']:
 add(key,'Textures/Interface/Default/'+key+'.png',meta['license'],meta['copyright'],source+'/tree/master/Resources/Textures/Interface/Default', 'Default UI family metadata retained; noncommercial distribution only.')
(out/'default.meta.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf-8')
logo=get('Textures/Logo/attribution.yml').decode();(out/'logo-attribution.yml').write_text(logo,encoding='utf-8')
assert 'CC-BY-SA-4.0' in logo and 'AftrLite' in logo
add('logo','Textures/Logo/logo.png','CC-BY-SA-4.0','By AftrLite','https://github.com/space-wizards/space-station-14/pull/44473/')
add('parallax','Textures/Parallaxes/SnowballParallaxBG.png','CC-BY-3.0','By ketufaispikinut','https://github.com/ketufaispikinut')
(out/'parallax-attributions.yml').write_bytes(get('Textures/Parallaxes/attributions.yml'))
evidence=json.loads((out/'historical-evidence.json').read_text(encoding='utf-8'))
for entry in evidence['nano']['files']:
 path='Textures/Interface/Nano/'+entry['name']
 try:data=get(path)
 except KeyError:continue
 gitsha=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
 if gitsha!=entry['sha']:continue # A historical grant is never assumed to cover a changed file.
 key='nano-'+entry['name']
 add(key,path,'MIT','Copyright (c) 2017 Space Wizards Federation',source+'/blob/'+entry.get('commit',evidence['nano']['commit'])+'/'+entry['path'],'Exact Git blob match to the retained historical MIT distribution; see historical-evidence.json and third_party/SS14-2020-MIT.txt.')
 records[-1]['historicalGitBlob']=gitsha
buttonkey='nano-button.svg.96dpi.png'
buttonim=Image.open(__import__('io').BytesIO(get('Textures/Interface/Nano/button.svg.96dpi.png')))
for key,box in [('button-open-left',(10,0,24,24)),('button-open-right',(0,0,14,24)),('button-open-both',(10,0,13,24))]:
 raw=__import__('io').BytesIO();buttonim.crop(box).save(raw,format='PNG')
 assets[key]='data:image/png;base64,'+base64.b64encode(raw.getvalue()).decode()
 records.append(dict(key=key,path='Textures/Interface/Nano/button.svg.96dpi.png',license='MIT',copyright='Copyright (c) 2017 Space Wizards Federation',source=source+'/blob/'+evidence['nano']['commit']+'/Resources/Textures/Interface/Nano/button.svg.96dpi.png',changes='Original texture cropped to the exact AtlasTexture rectangle specified by ButtonSheetlet.cs: '+str(box),sha256=hashlib.sha256(raw.getvalue()).hexdigest(),derivedFrom=buttonkey))
for entry in evidence['icons']['sourceFiles']:
 if entry['name'] not in ['character.svg','fist.svg','gavel.svg','hamburger.svg','hammer.svg','sandbox.svg','info.svg']:continue
 path='Textures/Interface/'+entry['name']+'.192dpi.png'
 add('icon-'+entry['name'].removesuffix('.svg'),path,'MIT','Copyright (c) 2017 Space Wizards Federation',source+'/blob/'+entry.get('commit',evidence['icons']['commit'])+'/'+entry['path'],'Original 192-DPI rasterized PNG; its unchanged source SVG Git blob is recorded in historical-evidence.json. Historical source distributed under retained MIT notice.')
 records[-1]['sourceSVGBlob']=entry['sha']
add('icon-information','Textures/Interface/VerbIcons/information.svg.192dpi.png','LicenseRef-Public-Domain','Public-domain icons from apancik/public-domain-icons; supplied by SS14 VerbIcons ATTRIBUTION.txt','https://github.com/apancik/public-domain-icons','Original PNG. Supplied attribution retained in third_party/VERB-ICONS-ATTRIBUTION.txt.')
add('icon-emotes','Textures/Interface/emotes.svg.192dpi.png','CC-BY-3.0','Icons made by Lorc','https://game-icons.net/1x1/lorc/duality-mask.html','Original SS14 rasterization. Foreground path verified against Lorc duality-mask.svg; black background removed by SS14. See third_party/EMOTES-ATTRIBUTION.txt.')
fontlic=get('Fonts/NotoSans/LICENSE.txt').decode();(out/'FONT-LICENSE.txt').write_text(fontlic,encoding='utf-8')
def font_copyright(data):
 count=struct.unpack('>H',data[4:6])[0]
 for i in range(count):
  tag,_,offset,length=struct.unpack('>4sIII',data[12+i*16:28+i*16])
  if tag!=b'name':continue
  table=data[offset:offset+length];_,n,start=struct.unpack('>HHH',table[:6]);values=[]
  for j in range(n):
   platform,enc,lang,name,size,pos=struct.unpack('>HHHHHH',table[6+j*12:18+j*12])
   if name==0:
    values.append(table[start+pos:start+pos+size].decode('utf-16-be' if platform in [0,3] else 'latin1',errors='replace'))
  return ' / '.join(dict.fromkeys(values))
 raise ValueError('Font copyright absent')
for key,path in [('font','Fonts/NotoSans/NotoSans-Regular.ttf'),('font-bold','Fonts/NotoSans/NotoSans-Bold.ttf')]:
 add(key,path,'Apache-2.0',font_copyright(get(path)),source+'/tree/master/Resources/Fonts/NotoSans')
(out/'FONT-TITLE-CREDITS.txt').write_bytes(get('Fonts/Boxfont-round/credits.txt'))
add('font-title','Fonts/Boxfont-round/Boxfont Round.ttf','CC0-1.0',font_copyright(get('Fonts/Boxfont-round/Boxfont Round.ttf')),'https://fontlibrary.org/en/font/boxfont-round','Original font file; source CC0 notice retained in FONT-TITLE-CREDITS.txt.')
(out/'credits.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8')
(out/'bundle.js').write_text('window.SS14_UI_ASSETS='+json.dumps(assets)+';window.SS14_UI_CREDITS='+json.dumps(records,ensure_ascii=False)+';',encoding='utf-8')
print('Original UI assets',len(assets),'bundle bytes',(out/'bundle.js').stat().st_size)
# Source-provided FTL only; do not invent translations or rename the controls.
locale={}
paths=[p for p, in c.execute('select Path from ContentManifest where VersionId=?',(VERSION,)) if p.startswith('Locale/en-US/') and p.endswith('.ftl')]
for p in paths:
 for line in get(p).decode(errors='replace').splitlines():
  if line and not line[0].isspace() and ' = ' in line and not line.startswith('#'):
   k,v=line.split(' = ',1);locale[k.strip()]=v
needed=set()
sources={}
for file in (root/'upstream-ui').rglob('*'):
 if file.is_file():
  text=file.read_text(encoding='utf-8-sig')
  if file.suffix=='.xaml':sources[file.relative_to(root/'upstream-ui').as_posix()]=text
  needed.update(re.findall(r"\{Loc\s+'?([\w-]+)",text))
  if file.suffix=='.ftl':
   for line in text.splitlines():
    if line and not line[0].isspace() and ' = ' in line and not line.startswith('#'):
     k,v=line.split(' = ',1);locale[k.strip()]=v
prefixes=['ui-options-tab','ui-escape','chat-manager','chat-channel','chat-box','changelog','item-status','ui-options-title','main-menu']
locale={k:v for k,v in locale.items() if k in needed or any(k.startswith(p) for p in prefixes)}
(out/'locale.js').write_text('window.SS14_LOCALE='+json.dumps(locale,ensure_ascii=False)+';',encoding='utf-8')
(out/'sources.js').write_text('window.SS14_UI_SOURCES='+json.dumps(sources,ensure_ascii=False)+';',encoding='utf-8')
def node(n):
 return {'type':n.tag.split('}')[-1], 'attributes':{k.split('}')[-1]:v for k,v in n.attrib.items()}, 'children':[node(c) for c in n]}
(out/'layouts.js').write_text('window.SS14_UI_LAYOUTS='+json.dumps({k:node(ET.fromstring(v)) for k,v in sources.items()},ensure_ascii=False)+';',encoding='utf-8')
import yaml
templates=[]
for doc in yaml.safe_load_all(get('Prototypes/InventoryTemplates/__merged.yml').decode()):
 if isinstance(doc,list):templates.extend(doc)
human=next(t for t in templates if t.get('id')=='human')
(out/'inventory-template.json').write_text(json.dumps(human,ensure_ascii=False,indent=2),encoding='utf-8')
with (out/'layouts.js').open('a',encoding='utf-8') as f:f.write('window.SS14_INVENTORY_TEMPLATE='+json.dumps(human,ensure_ascii=False)+';')
print('Original locale entries',len(locale),'XAML files',len(sources))
