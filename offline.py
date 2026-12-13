"""Bundle Vite output and model data for an offline file:// launch."""
from pathlib import Path
import base64, re, mimetypes, json
out = Path('dist')
def data(p):
    ty = mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
    return 'data:'+ty+';base64,'+base64.b64encode(p.read_bytes()).decode()
html = (out/'index.html').read_text()
script = next((out/'assets').glob('index-*.js')).read_text()
css_file = next((out/'assets').glob('index-*.css'))
css = css_file.read_text()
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
pirate = { 'kraken':data(asset) for asset in (out/'assets').glob('pirate-kraken*.gz') }
if pirate:
    html=html.replace('</body>', '<script id="pirateBlenderData" type="application/json">'+json.dumps(pirate)+'</script></body>')
script=script.replace('</script','<\\/script')
# Vite emits URLs relative to their referencing file. Preserve inline SVGs
# and embed the hashed art as well as fonts so the lobby works from file://.
def local_asset(url, folder):
    if not url or re.match(r'^(?:[A-Za-z][A-Za-z0-9+.-]*:|//|#)', url):
        return None
    p = out/url.lstrip('/') if url.startswith('/') else folder/url
    return p if p.is_file() else None

def inline_css(match):
    url = match.group(1).strip()
    if len(url)>1 and url[0] == url[-1] and url[0] in "\"'":
        url = url[1:-1]
    p = local_asset(url, css_file.parent)
    return 'url('+data(p)+')' if p else match.group(0)

css = re.sub(r'url\(([^)]*)\)', inline_css, css)
html = re.sub('<link rel="stylesheet"[^>]*>',lambda m:'<style>'+css+'</style>',html)
html = re.sub(r'(<link rel="icon" href=")[^"]+',lambda m:m[1]+data(Path('public/icon.svg')),html)
def inline_art(match):
    p = local_asset(match.group(2), out)
    return match.group(1)+data(p)+'"' if p else match.group(0)
html = re.sub(r'((?:src|poster|href)=")([^"]+\.(?:webp|avif|png|jpe?g|svg|webm|mp4))"', inline_art, html)
html = re.sub('<script type="module"[^>]*></script>',lambda m:'<script type="module">'+script+'</script>',html)
lic = '\n'.join(f.read_text() for f in Path('licenses').iterdir())
Path('Sakura-Sky-Cup.html').write_text(html+'\n<!--\n'+lic.replace('--','—')+'\n-->')
