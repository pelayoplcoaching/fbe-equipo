# Las fotos de los productos del súper (25/12/2026; Pelayo: «Añade las fotos libres si»): la de delante del envase, de Open Food
# Facts, por el código de barras (fotos-super.txt). Son de quien las subió, con licencia CC BY-SA. python3 recoger-fotos-super.py <carpeta>
import json, os, sys, time, urllib.request
aqui = os.path.dirname(os.path.abspath(__file__)); fuera = os.path.join(sys.argv[1], 'super', 'fotos'); os.makedirs(fuera, exist_ok=True)
H = {'User-Agent': 'FBE Equipo - directorio (github.com/pelayoplcoaching/fbe-equipo)'}
def pedir(u):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=40) as r: return r.read()
        except Exception as e: err = e; time.sleep(5 * (i + 1))
    raise err
L = {}
for c in open(os.path.join(aqui, 'fotos-super.txt')).read().split():
    try:
        p = json.loads(pedir(f'https://world.openfoodfacts.org/api/v2/product/{c}.json?fields=code,product_name,brands,quantity,image_front_url,images'))
        p = p.get('product') or {}; u = p.get('image_front_url'); o = dict(nombre=p.get('product_name'), marca=p.get('brands'), cantidad=p.get('quantity'), url=u)
        im = p.get('images') or {}; f = next((v for k, v in im.items() if k.startswith('front') and isinstance(v, dict) and v.get('imgid')), None)
        if f: o['subida'] = (im.get(str(f['imgid'])) or {}).get('uploader')
        if u: b = pedir(u); open(os.path.join(fuera, f'{c}.jpg'), 'wb').write(b); o['bytes'] = len(b)
        L[c] = o
    except Exception as e: L[c] = dict(error=str(e)[:120])
    time.sleep(.8)
json.dump(L, open(os.path.join(sys.argv[1], 'super', 'fotos.json'), 'w'), ensure_ascii=False, indent=1)
print(len(L), 'productos;', sum(1 for v in L.values() if v.get('bytes')), 'con foto;', sum(1 for v in L.values() if v.get('error')), 'con error')
print([c for c, v in L.items() if not v.get('bytes')])
