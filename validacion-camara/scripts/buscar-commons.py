#!/usr/bin/env python3
# Busca vídeos de ejercicios en Wikimedia Commons y lista título, duración, tamaño, licencia y autor (no descarga nada).
# Sirve para elegir candidatos; lo elegido se apunta a mano en anotaciones/commons.json tras ver el vídeo y su licencia.
#   python3 -I validacion-camara/scripts/buscar-commons.py [--espera=25] [--salida=lista.json] "barbell squat" "deadlift" …
# Commons limita las peticiones (HTTP 429): con --espera se deja ese tiempo entre una y otra y se reintenta una vez.
import json, re, sys, time, urllib.parse, urllib.request
API = 'https://commons.wikimedia.org/w/api.php'
def pedir(q):
    p = {'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': '6', 'gsrlimit': '40', 'gsrsearch': f'filetype:video {q}',
         'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata', 'iiextmetadatafilter': 'LicenseShortName|Artist'}
    r = urllib.request.Request(API + '?' + urllib.parse.urlencode(p), headers={'User-Agent': 'validacion-interna/1.0'})
    return json.load(urllib.request.urlopen(r, timeout=40))
vistos = {}
ESPERA = next((float(a.split('=')[1]) for a in sys.argv[1:] if a.startswith('--espera=')), 2)
SALIDA = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--salida=')), None)
for q in [a for a in sys.argv[1:] if not a.startswith('--')]:
    d = None
    for intento in (1, 2):
        try: d = pedir(q); break
        except Exception as e: print(f'# {q}: {e}', flush=True); time.sleep(ESPERA * 2)
    if d is None: continue
    for pg in (d.get('query', {}).get('pages', {}) or {}).values():
        ii = (pg.get('imageinfo') or [{}])[0]; em = ii.get('extmetadata', {})
        vistos[pg['title']] = (q, ii.get('duration'), ii.get('width'), ii.get('height'), em.get('LicenseShortName', {}).get('value'), re.sub('<[^>]+>', '', em.get('Artist', {}).get('value', ''))[:40], ii.get('url', '').split('?')[0])
    time.sleep(ESPERA)
for t, (q, dur, w, h, lic, autor, url) in sorted(vistos.items(), key=lambda x: (x[1][5], x[0])):
    print(f'{t[5:][:70]:70} | {dur if dur is None else round(dur):>4} s | {w}x{h} | {lic} | {autor} | {q}')
if SALIDA: json.dump(vistos, open(SALIDA, 'w'), ensure_ascii=False, indent=1)
