# Lo que venden los supermercados de España, de la copia diaria de Open Food Facts (ODbL): solo lo que hace falta para elegir
# qué coger sin cocinar. python3 recoger-super.py <carpeta>
import csv, gzip, io, json, os, re, sys, unicodedata, urllib.request
csv.field_size_limit(10**9)
fuera = os.path.join(sys.argv[1], 'super'); os.makedirs(fuera, exist_ok=True)
U = 'https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz'
SUPER = {'mercadona': r'mercadona|hacendado|deliplus', 'carrefour': r'carrefour', 'lidl': r'\blidl\b|milbona|dulano|realvalle|chef select|vemondo|w5|nixe', 'dia': r'(^|,|-)\s*dia\b|dia %|nuestra alacena|delicious',
         'eroski': r'eroski', 'consum': r'\bconsum\b', 'alcampo': r'alcampo|auchan', 'aldi': r'\baldi\b|milsani|gutbio|the food market', 'ahorramas': r'ahorramas|alipende'}
RE = {k: re.compile(v) for k, v in SUPER.items()}
llano = lambda s: unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
N = ['energy-kcal_100g', 'proteins_100g', 'fat_100g', 'saturated-fat_100g', 'carbohydrates_100g', 'sugars_100g', 'fiber_100g', 'salt_100g']
C = ['code', 'product_name', 'generic_name', 'quantity', 'brands', 'stores', 'categories_tags', 'labels_tags', 'countries_tags', 'serving_size', 'serving_quantity', 'nova_group', 'nutriscore_grade', 'unique_scans_n', 'popularity_tags', 'completeness', 'last_modified_t', 'states_tags', 'allergens', 'product_quantity']
r = urllib.request.Request(U, headers={'User-Agent': 'FBE Equipo - directorio (github.com/pelayoplcoaching/fbe-equipo)'})
n = es = 0; dentro = []; cuenta = {k: 0 for k in SUPER}
with urllib.request.urlopen(r, timeout=120) as f:
    fecha = f.headers.get('Last-Modified')
    L = csv.reader(io.TextIOWrapper(gzip.GzipFile(fileobj=f), encoding='utf-8', errors='replace', newline=''), delimiter='\t', quoting=csv.QUOTE_NONE)
    cab = next(L); ix = {c: i for i, c in enumerate(cab)}; faltan = [c for c in C + N if c not in ix]
    for x in L:
        n += 1
        if len(x) < len(cab) - 5: continue
        if 'en:spain' not in x[ix['countries_tags']]: continue
        es += 1; t = llano(x[ix['brands']]) + ' , ' + llano(x[ix['stores']])
        s = [k for k, e in RE.items() if e.search(t)]
        if not s: continue
        try: p = float(x[ix['proteins_100g']]); k = float(x[ix['energy-kcal_100g']])
        except ValueError: continue
        o = {c: x[ix[c]] for c in C + N if c in ix and x[ix[c]]}; o['_s'] = s; dentro.append(o)
        for z in s: cuenta[z] += 1
with gzip.open(os.path.join(fuera, 'productos.json.gz'), 'wt', encoding='utf-8') as g: json.dump(dentro, g, ensure_ascii=False)
inf = dict(copia=fecha, leidos=n, espana=es, guardados=len(dentro), cuenta=cuenta, faltan=faltan, columnas=[c for c in cab if 'popul' in c or 'scan' in c or 'quantity' in c])
json.dump(inf, open(os.path.join(fuera, 'informe.json'), 'w'), ensure_ascii=False, indent=1); print(json.dumps(inf, ensure_ascii=False, indent=1))
