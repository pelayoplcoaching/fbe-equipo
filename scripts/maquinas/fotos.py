# (24/12/2026) Las fotos de cada modelo que manda Pelayo → web/maquinas/fotos/<clave>.webp (960 de ancho como mucho) y mini/<clave>.webp
# (para la lista), con de quién son en creditos.json. Después, unir.mjs.
# Uso: python3 scripts/maquinas/fotos.py "Technogym" technogym-mg85=foto.png technogym-mg50=otra.png
import io, json, pathlib, sys
import numpy as np
from PIL import Image, ImageCms, ImageOps

def pequena(im, w=336, h=264):
    # entera, y el margen se rellena alargando el borde de la foto (sin los trozos de máquina que lleguen hasta él)
    m = ImageOps.contain(im, (w, h), Image.Resampling.LANCZOS); a = np.asarray(m).astype(int)
    def toca(l): return (np.abs(l - np.median(l[l.sum(1) >= np.percentile(l.sum(1), 60)], 0)).sum(1) > 200).mean()
    def sitio(libre, antes, despues):  # centrada; si la máquina sale cortada por un lado, pegada a ese lado
        return libre // 2 if max(antes, despues) < .12 else 0 if antes >= despues else libre
    x, y = sitio(w - m.width, toca(a[:, 1]), toca(a[:, -2])), sitio(h - m.height, toca(a[1]), toca(a[-2]))
    def borde(l):
        fondo = np.median(l[l.sum(1) >= np.percentile(l.sum(1), 60)], 0); mal = np.abs(l - fondo).sum(1) > 90
        bien = np.nonzero(np.convolve(mal, np.ones(9), 'same') == 0)[0]  # y sus vecinos, que ya llevan algo de la máquina
        return np.stack([np.interp(np.arange(len(l)), bien, l[bien, c]) for c in range(3)], 1) if len(bien) else np.tile(fondo, (len(l), 1))
    o = np.zeros((h, w, 3)); o[y:y + m.height, x:x + m.width] = a
    if m.width < w: o[:, :x] = borde(a[:, 1])[:, None]; o[:, x + m.width:] = borde(a[:, -2])[:, None]
    if m.height < h:
        o[:y] = borde(a[1])[None]; b = borde(a[-2]); n = h - y - m.height; t = np.clip(np.arange(n) / 22, 0, 1)[:, None, None]
        o[y + m.height:] = b[None] * (1 - t) + np.median(b, 0) * t  # abajo, la sombra que llega al borde se va apagando
    return Image.fromarray(o.clip(0, 255).astype('uint8'))

raiz = pathlib.Path(__file__).resolve().parents[2] / 'web/maquinas/fotos'; (raiz / 'mini').mkdir(parents=True, exist_ok=True)
autor, pares = sys.argv[1], [a.split('=', 1) for a in sys.argv[2:]]
cred = raiz / 'creditos.json'; C = json.loads(cred.read_text()) if cred.exists() else {}
for clave, archivo in pares:
    im = ImageOps.exif_transpose(Image.open(archivo)); icc = im.info.get('icc_profile')
    if icc and im.mode == 'RGB': im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'))  # las capturas del iPhone vienen en Display P3
    im = im.convert('RGBA')
    fondo = Image.new('RGBA', im.size, 'white'); fondo.alpha_composite(im); im = fondo.convert('RGB')
    if im.width < 600: print(f'OJO: {clave} solo mide {im.width} de ancho')
    g = im.copy(); g.thumbnail((960, 960), Image.Resampling.LANCZOS); g.save(raiz / f'{clave}.webp', 'WEBP', quality=82, method=6)
    pequena(im).save(raiz / 'mini' / f'{clave}.webp', 'WEBP', quality=78, method=6)
    C[clave] = autor; print(clave, im.size, (raiz / f'{clave}.webp').stat().st_size, (raiz / 'mini' / f'{clave}.webp').stat().st_size)
cred.write_text(json.dumps(dict(sorted(C.items())), ensure_ascii=False, indent=2) + '\n')
