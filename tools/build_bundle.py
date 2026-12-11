from pathlib import Path
import json,base64
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'assets/manifest.json').read_text(encoding='utf-8'))
credits=json.loads((root/'assets/credits.json').read_text(encoding='utf-8'))
for key,asset in manifest.items():
 asset['url']='data:image/png;base64,'+base64.b64encode((root/asset['url']).read_bytes()).decode()
floor='data:image/png;base64,'+base64.b64encode((root/'assets/floor.png').read_bytes()).decode()
(root/'assets/bundle.js').write_text('window.SS14_ASSETS='+json.dumps({'manifest':manifest,'credits':credits,'floor':floor},ensure_ascii=False)+';',encoding='utf-8')
print('Bundled',len(manifest)+1,'assets')
