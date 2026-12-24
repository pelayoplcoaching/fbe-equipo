# (24/12/2026) Pone el fondo claro (el aire de las fotos de las máquinas) a las piezas de piezas.py y las pasa a WebP con su lista.
# Uso: python3 scripts/material/fondo.py <carpeta de los PNG> [hoja.png: solo una hoja para mirarlas]
import hashlib, io, json, pathlib, sys
from PIL import Image, ImageDraw
import numpy as np
raiz = pathlib.Path(__file__).resolve().parents[2] / 'web'; de = pathlib.Path(sys.argv[1])
def con_fondo(f):
    im = Image.open(f).convert('RGBA'); w, h = im.size; y, x = np.mgrid[0:h, 0:w]; d = np.clip(np.hypot((x / w - .5) * 1.1, y / h - .42) / .75, 0, 1)[..., None]
    fondo = np.array([250, 250, 252]) * (1 - d) + np.array([226, 225, 234]) * d
    a = np.asarray(im).astype(float); al = a[..., 3:] / 255; return Image.fromarray((a[..., :3] * al + fondo * (1 - al)).clip(0, 255).astype('uint8'))
fs = sorted(de.glob('*.png'))
if len(sys.argv) > 2:
    C, W, H = 8, 230, 181; o = Image.new('RGB', (C * (W + 6), ((len(fs) + C - 1) // C) * (H + 20)), 'white'); t = ImageDraw.Draw(o)
    for n, f in enumerate(fs): x, y = (n % C) * (W + 6), (n // C) * (H + 20); o.paste(con_fondo(f).resize((W, H), Image.Resampling.LANCZOS), (x, y)); t.text((x + 3, y + H + 3), f.stem, fill='black')
    o.save(sys.argv[2]); sys.exit()
destino = raiz / 'imagenes/piezas'; destino.mkdir(parents=True, exist_ok=True)
for v in destino.glob('*.webp'): v.unlink()
L = {}
for f in fs:
    im = con_fondo(f); k = 'mat-' + f.stem; a = {}
    for w in (192, 512):
        b = io.BytesIO(); im.resize((w, round(w * 11 / 14)), Image.Resampling.LANCZOS).save(b, 'WEBP', quality=84, method=6); n = f'{k}-{w}.{hashlib.sha256(b.getvalue()).hexdigest()[:8]}.webp'; (destino / n).write_bytes(b.getvalue()); a[str(w)] = f'imagenes/piezas/{n}'
    L[k] = {'proporcion': [14, 11], 'archivos': a, 'color': '#eeeef3'}
(raiz / 'src/datos/imagenes-material.json').write_text(json.dumps(L, ensure_ascii=False, indent=2) + '\n'); print(len(L), 'piezas,', sum(p.stat().st_size for p in destino.glob('*.webp')) // 1024, 'KB')
