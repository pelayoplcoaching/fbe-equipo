#!/usr/bin/env python3
# Baja de Wikimedia Commons, con paciencia (el servidor limita las peticiones: HTTP 429), los archivos que se le digan, a
# local/originales/commons/. Comprueba que lo bajado es un vídeo y no una página de error. No sube nada a ningún sitio.
#   python3 -I validacion-camara/scripts/bajar-commons.py [--espera=20] "Nombre_del_archivo.webm" …
import hashlib, os, sys, time, urllib.parse, urllib.request, urllib.error
DEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'local', 'originales', 'commons')
ESPERA = next((float(a.split('=')[1]) for a in sys.argv[1:] if a.startswith('--espera=')), 20)
os.makedirs(DEST, exist_ok=True)
def es_video(b): return b[:4] in (b'\x1aE\xdf\xa3', b'OggS') or b[4:8] == b'ftyp'
pend = [a.replace(' ', '_') for a in sys.argv[1:] if not a.startswith('--')]
for vuelta in range(6):
    quedan = []
    for n in pend:
        f = os.path.join(DEST, n)
        if os.path.exists(f) and es_video(open(f, 'rb').read(8)): print('✓', n, '(ya estaba)', flush=True); continue
        h = hashlib.md5(n.encode()).hexdigest()
        url = f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(n)}'
        try:
            d = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'validacion-interna/1.0'}), timeout=300).read()
            if not es_video(d[:8]): raise ValueError('no es un vídeo')
            open(f, 'wb').write(d); print('✓', n, len(d), 'bytes', hashlib.sha256(d).hexdigest(), flush=True)
        except urllib.error.HTTPError as e:
            print('·', n, 'HTTP', e.code, flush=True)
            if e.code != 404: quedan.append(n)
        except Exception as e: print('·', n, e, flush=True); quedan.append(n)
        time.sleep(ESPERA)
    pend = quedan
    if not pend: break
    time.sleep(ESPERA * 3)
print('Sin bajar:', pend if pend else 'ninguno')
