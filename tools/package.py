from pathlib import Path
import zipfile
root=Path(__file__).resolve().parents[1]
out=root.parent/'outputs';out.mkdir(exist_ok=True)
html=(root/'index.html').read_text(encoding='utf-8')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text(encoding='utf-8')+'</style>')
for name in ['assets/bundle.js','game.js']:
 text=(root/name).read_text(encoding='utf-8').replace('</script','<\\/script')
 html=html.replace('<script src="'+name+'"></script>','<script>'+text+'</script>')
# The full source archive contains originals and the machine-readable records.
html=html.replace('Полные сведения: <a href="assets/credits.json">credits.json</a> · <a href="LICENSES.md">LICENSES.md</a>.','Полные машиночитаемые сведения и оригиналы ресурсов приложены в архиве проекта.')
(out/'SS14_Browser_Station.html').write_text(html,encoding='utf-8')
with zipfile.ZipFile(out/'SS14_Browser_Station.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(root.rglob('*')):
  if p.is_file() and '__pycache__' not in p.parts:z.write(p,Path('SS14_Browser_Station')/p.relative_to(root))
print('Standalone HTML:',(out/'SS14_Browser_Station.html').stat().st_size)
print('Source ZIP:',(out/'SS14_Browser_Station.zip').stat().st_size)
