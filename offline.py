"""Bundle Vite output and model data for an offline file:// launch."""
from pathlib import Path
import base64, re, mimetypes, json
out = Path('dist')
def data(p):
    ty = mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
    return 'data:'+ty+';base64,'+base64.b64encode(p.read_bytes()).decode()
html = (out/'index.html').read_text()
script = next((out/'assets').glob('index-*.js')).read_text()
css = next((out/'assets').glob('index-*.css')).read_text()
pack = next((out/'assets').glob('cup-*.bin'))
models=base64.b64encode(pack.read_bytes()).decode()
html=html.replace('</body>', '<script id="cupData" type="application/octet-stream">'+models+'</script></body>')
blender = {kind:data(asset) for kind in ('dragon','han','scenery','terrain','trees','boats')
           for asset in (out/'assets').glob(f'danang-{kind}*.gz')}
if blender:
    html=html.replace('</body>', '<script id="danangBlenderData" type="application/json">'+json.dumps(blender)+'</script></body>')
dino = {kind:data(asset) for kind in ('rex','flora','geology','props','lod')
        for asset in (out/'assets').glob(f'dino-{kind}*.gz')}
if dino:
    html=html.replace('</body>', '<script id="dinoBlenderData" type="application/json">'+json.dumps(dino)+'</script></body>')
script=script.replace('</script','<\\/script')
css = re.sub(r'url\(([^)]*)\)', lambda m:'url('+data(out/'assets'/m[1])+')',css)
html = re.sub('<link rel="stylesheet"[^>]*>',lambda m:'<style>'+css+'</style>',html)
html = re.sub(r'(<link rel="icon" href=")[^"]+',lambda m:m[1]+data(Path('public/icon.svg')),html)
html = re.sub('<script type="module"[^>]*></script>',lambda m:'<script type="module">'+script+'</script>',html)
lic = '\n'.join(f.read_text() for f in Path('licenses').iterdir())
Path('Sakura-Sky-Cup.html').write_text(html+'\n<!--\n'+lic.replace('--','—')+'\n-->')
