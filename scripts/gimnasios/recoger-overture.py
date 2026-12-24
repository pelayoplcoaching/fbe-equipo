# Overture Maps, tema «places» (CDLA-Permissive-2.0 y Apache-2.0): los sitios de entrenar de España.
# python3 scripts/gimnasios/recoger-overture.py <carpeta>
import duckdb, json, os, re, sys, urllib.request
fuera = sys.argv[1] if len(sys.argv) > 1 else 'gimnasios-datos'
os.makedirs(f'{fuera}/abiertos', exist_ok=True)
xml = urllib.request.urlopen('https://overturemaps-us-west-2.s3.amazonaws.com/?prefix=release/&delimiter=/', timeout=60).read().decode()
v = sorted(re.findall(r'release/(\d{4}-\d{2}-\d{2}\.\d+)/', xml))[-1]
print('versión', v)
c = duckdb.connect(); c.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
p = f"read_parquet('s3://overturemaps-us-west-2/release/{v}/theme=places/type=place/*', hive_partitioning=1)"
cols = {r[0]: r[1] for r in c.execute(f'DESCRIBE SELECT * FROM {p}').fetchall()}
print(json.dumps(cols)[:3000])
cat = 'taxonomy' if 'taxonomy' in cols else 'categories'
caja = "((bbox.xmin BETWEEN -9.6 AND 4.6 AND bbox.ymin BETWEEN 35.1 AND 43.9) OR (bbox.xmin BETWEEN -18.4 AND -13.2 AND bbox.ymin BETWEEN 27.5 AND 29.6))"
campos = [x for x in ('id', 'names', cat, 'basic_category', 'confidence', 'websites', 'socials', 'brand', 'addresses', 'operating_status', 'sources') if x in cols]
q = f"""SELECT {', '.join(f'to_json({x}) AS {x}' for x in campos)}, bbox.xmin AS lon, bbox.ymin AS lat FROM {p}
WHERE {caja} AND regexp_matches(lower(CAST(to_json({cat}) AS VARCHAR)), 'gym|fitness|crossfit|weight|bodybuild|sports_club|sports_and_rec|martial|boxing|boot_camp|trainer|yoga|pilates')"""
rows = c.execute(q).fetchall(); nom = [d[0] for d in c.description]
out = []
for r in rows:
    o = {k: (json.loads(x) if isinstance(x, str) and k not in ('lon', 'lat') else x) for k, x in zip(nom, r)}
    a = o.get('addresses') or []
    if a and a[0].get('country') and a[0]['country'] != 'ES': continue
    o['sources'] = sorted({s.get('dataset') for s in (o.get('sources') or []) if s.get('dataset')})
    if isinstance(o.get('names'), dict): o['names'] = o['names'].get('primary')
    if isinstance(o.get('brand'), dict): o['brand'] = ((o['brand'].get('names') or {}).get('primary'))
    o['socials'] = len(o.get('socials') or [])
    out.append(o)
json.dump(out, open(f'{fuera}/abiertos/overture.json', 'w'), ensure_ascii=False)
from collections import Counter
print(len(out), Counter((o.get(cat) or {}).get('primary') for o in out).most_common(40))
json.dump({'version': v, 'n': len(out), 'columnas': cols}, open(f'{fuera}/abiertos/overture-informe.json', 'w'))
