#!/usr/bin/env python3
# Genera web/src/datos/alimentos-basicos.js a partir de tres tablas oficiales y de la seleccion de scripts/alimentos-basicos.tsv:
#   - la de la USDA (FoodData Central, SR Legacy, abril de 2018; de dominio publico): casi todos;
#   - la francesa Ciqual 2025 (Anses; licencia abierta, CC BY 4.0, citando la fuente): los pocos que la USDA no tiene
#     (jamon serrano, merluza...). En la seleccion su id va como «ciqual:<alim_code>»;
#   - la espanola BEDCA (AESAN/BEDCA, Base de Datos Espanola de Composicion de Alimentos): los dos quesos que no estan en
#     ninguna de las otras (manchego y fresco de Burgos), como «bedca:<f_id>». Sus condiciones piden autorizacion expresa
#     para el uso comercial; Pelayo decidio el 10/12/2026 ponerlos citando la fuente, sin pedirla.
# Aqui no se escribe ninguna cifra a mano: los valores por 100 g y el peso de cada racion se leen de los archivos oficiales,
# y el guion se para si una racion de la seleccion no esta entre las que da la USDA para ese alimento (Ciqual no da
# raciones, ni BEDCA: sus alimentos van sin ella) o si a un alimento le falta un valor (el guion «-» de Ciqual no es un cero).
#
#   1. Descargar y descomprimir https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip
#   2. Descargar «Table Ciqual 2025_ENG_2025_11_03.xlsx» de https://doi.org/10.5281/zenodo.17550133
#      (md5 a953e8c473d8cee24a32f89a48fbd54d; hace falta openpyxl para leerlo)
#   3. Guardar en una carpeta la respuesta de BEDCA para cada uno de sus alimentos, como bedca-<f_id>.xml: es lo que
#      devuelve https://www.bedca.net/bdpub/procquery.php (POST, Content-Type: text/xml) a la misma consulta que hace su
#      web al abrir un alimento (PREGUNTA_BEDCA, abajo, con su f_id).
#   4. python3 scripts/alimentos-basicos.py <ruta del .json de la USDA> <ruta del .xlsx de Ciqual> <carpeta de BEDCA>
import json, sys, os

AQUI = os.path.dirname(os.path.abspath(__file__))
NUTRIENTES = {'208': 'kcal', '203': 'p', '205': 'c', '204': 'g', '291': 'f'}
GRUPOS = [('cereales', 'Cereales, pan y patata'), ('legumbres', 'Legumbres'), ('carnes', 'Carnes'), ('pescados', 'Pescados y marisco'),
          ('huevos', 'Huevos'), ('lacteos', 'Lácteos'), ('frutas', 'Frutas'), ('verduras', 'Verduras'),
          ('grasas', 'Aceite, frutos secos y semillas'), ('otros', 'Otros')]

def leer_usda(ruta):
    d = json.load(open(ruta, encoding='utf-8'))
    por_id = {}
    for f in d[next(iter(d))]:
        nu = {}
        for x in f.get('foodNutrients', []):
            num = str((x.get('nutrient') or {}).get('number'))
            if num in NUTRIENTES and x.get('amount') is not None:
                nu[NUTRIENTES[num]] = float(x['amount'])
        por_id[int(f['fdcId'])] = {'d': f['description'], 'nu': nu, 'raciones': [float(p['gramWeight']) for p in f.get('foodPortions', []) if p.get('gramWeight') is not None]}
    return por_id

# De Ciqual se cogen la energia y la proteina del etiquetado europeo (Reglamento 1169/2011: proteina = N x 6,25), que es
# como vienen los productos envasados. «traces» y «< x» (por debajo de lo que la tabla sabe medir) se ensenan como 0,0;
# el guion «-» es un valor que falta y no se toca: sin el, el alimento no entra.
CIQUAL = {'kcal': 'energy, regulation eu no 1169 2011 (kcal 100g)', 'p': 'protein, crude, n x 6.25 (g 100g)',
          'c': 'carbohydrate (g 100g)', 'g': 'fat (g 100g)', 'f': 'fibres (g 100g)'}

def cifra_ciqual(v):
    t = str(v if v is not None else '').strip().lower().replace(',', '.')
    if t == 'traces' or t.startswith('<'):
        return 0.0
    try:
        return float(t)
    except ValueError:
        return None

def leer_ciqual(ruta):
    import re, warnings, openpyxl
    warnings.simplefilter('ignore')
    hoja = openpyxl.load_workbook(ruta, read_only=True, data_only=True).worksheets[0]
    filas = hoja.iter_rows(values_only=True)
    cab = [re.sub(r'[\s/]+', ' ', str(c)).strip().lower() for c in next(filas)]
    col = {k: cab.index(v) for k, v in CIQUAL.items()}
    cod, nom = cab.index('alim_code'), cab.index('alim_nom_eng')
    por_id = {}
    for f in filas:
        if f[cod] is None:
            continue
        nu = {k: cifra_ciqual(f[i]) for k, i in col.items()}
        por_id[int(float(f[cod]))] = {'d': re.sub(r'\s+', ' ', str(f[nom])).strip(), 'nu': {k: v for k, v in nu.items() if v is not None}, 'raciones': []}
    return por_id

# BEDCA da la energia en kJ y su web la ensena tambien en kcal multiplicando por 0,24 (foodresponse2.xsl): aqui se hace
# igual, para que salga la misma cifra que ve quien abre el alimento en bedca.net. Lo demas, tal como viene (g por 100 g).
PREGUNTA_BEDCA = ('<?xml version="1.0" encoding="utf-8"?><foodquery><type level="2"/><selection>'
                  + ''.join(f'<atribute name="{a}"/>' for a in ('f_id', 'f_ori_name', 'f_eng_name', 'f_origen', 'edible_portion', 'c_id', 'c_ori_name', 'c_eng_name', 'eur_name',
                                                                 'componentgroup_id', 'best_location', 'v_unit', 'moex', 'value_type', 'vt_descripcion', 'ref_id', 'citation'))
                  + '</selection><condition><cond1><atribute1 name="f_id"/></cond1><relation type="EQUAL"/><cond3>{f_id}</cond3></condition>'
                  '<condition><cond1><atribute1 name="publico"/></cond1><relation type="EQUAL"/><cond3>1</cond3></condition>'
                  '<order ordtype="ASC"><atribute3 name="componentgroup_id"/></order></foodquery>')
BEDCA = {'ENERC': 'kcal', 'PROT': 'p', 'CHO': 'c', 'FAT': 'g', 'FIBT': 'f'}
KJ_A_KCAL_BEDCA = 0.24

def leer_bedca(carpeta):
    import re, glob
    por_id = {}
    campo = lambda k, t: (re.search(r'<%s>(.*?)</%s>' % (k, k), t, re.S) or [None, ''])[1].strip()
    for ruta in sorted(glob.glob(os.path.join(carpeta, 'bedca-*.xml'))):
        t = open(ruta, encoding='utf-8').read()
        fid, nu = campo('f_id', t), {}
        for m in re.finditer(r'<foodvalue>(.*?)</foodvalue>', t, re.S):
            v, que, ud = m.group(1), campo('eur_name', m.group(1)), campo('v_unit', m.group(1))
            if que not in BEDCA or campo('best_location', v) == '':
                continue
            x = float(campo('best_location', v))
            if que == 'ENERC':
                if ud not in ('kJ', 'kcal'):
                    sys.exit(f'{ruta}: la energia viene en «{ud}»')
                x = x * KJ_A_KCAL_BEDCA if ud == 'kJ' else x
            elif ud != 'g':
                sys.exit(f'{ruta}: {que} viene en «{ud}», no en gramos')
            nu[BEDCA[que]] = x
        if not fid.isdigit() or os.path.basename(ruta) != f'bedca-{fid}.xml':
            sys.exit(f'{ruta}: no es la respuesta de BEDCA para ese alimento')
        por_id[int(fid)] = {'d': campo('f_ori_name', t), 'nu': nu, 'raciones': []}
    return por_id

def main():
    if len(sys.argv) < 4:
        sys.exit('Uso: python3 scripts/alimentos-basicos.py <FoodData_Central_sr_legacy_food_json_2018-04.json> <Table Ciqual 2025_ENG_2025_11_03.xlsx> <carpeta con bedca-<f_id>.xml>')
    tablas = {'usda': leer_usda(sys.argv[1]), 'ciqual': leer_ciqual(sys.argv[2]), 'bedca': leer_bedca(sys.argv[3])}
    dice = {'usda': 'la USDA', 'ciqual': 'Ciqual', 'bedca': 'BEDCA'}
    grupos = {g for g, _ in GRUPOS}
    filas, vistos, nombres = [], set(), set()
    for n, linea in enumerate(open(os.path.join(AQUI, 'alimentos-basicos.tsv'), encoding='utf-8'), 1):
        linea = linea.rstrip('\n')
        if not linea.strip() or linea.startswith('#'):
            continue
        c = linea.split('\t')
        c += [''] * (6 - len(c))  # (las columnas vacias del final pueden no estar)
        if len(c) != 6:
            sys.exit(f'linea {n}: hacen falta 6 columnas y hay {len(c)}')
        fuente, _, num = c[0].strip().rpartition(':')
        fuente = fuente or 'usda'
        if fuente not in tablas or not num.isdigit():
            sys.exit(f'linea {n}: el id tiene que ser un numero de la USDA, «ciqual:<numero>» o «bedca:<numero>» ({c[0]})')
        fid, grupo, nombre, alias, rg, rt = int(num), c[1], c[2].strip(), c[3].strip(), c[4].strip(), c[5].strip()
        a = tablas[fuente].get(fid)
        if not a:
            sys.exit(f'linea {n}: el alimento {fid} no esta en la tabla de {dice[fuente]}')
        if grupo not in grupos or (fuente, fid) in vistos or nombre.lower() in nombres or bool(rg) != bool(rt):
            sys.exit(f'linea {n}: grupo desconocido, alimento o nombre repetido, o racion a medias ({nombre})')
        vistos.add((fuente, fid)); nombres.add(nombre.lower())
        nu = a['nu']
        if any(k not in nu for k in ('kcal', 'p', 'c', 'g')):
            sys.exit(f'linea {n}: a {nombre} le falta algun valor en {dice[fuente]}')
        racion = None
        if rg:
            racion = float(rg)
            if fuente != 'usda':
                sys.exit(f'linea {n}: {dice[fuente]} no da raciones ({nombre}): ese alimento va sin ella')
            if not any(abs(racion - x) < 0.01 for x in a['raciones']):
                sys.exit(f'linea {n}: {racion} g no es una racion que de la USDA para {nombre} ({a["d"]}): {sorted(set(a["raciones"]))}')
        r1 = lambda x: round(x + 1e-9, 1)
        fila = [fid, grupo, nombre, int(round(nu['kcal'])), r1(nu['p']), r1(nu['c']), r1(nu['g']), (r1(nu['f']) if 'f' in nu else None),
                (int(racion) if racion is not None and racion == int(racion) else racion), (rt or None), [x.strip() for x in alias.split(',') if x.strip()]]
        if fuente != 'usda':
            fila.append(fuente)
        filas.append((fila, a['d']))
    lineas = [
        '// GENERADO por scripts/alimentos-basicos.py: no se edita a mano (se cambia scripts/alimentos-basicos.tsv y se vuelve a generar).',
        '// Los alimentos basicos, sin envase, del buscador de «Apuntar la nutricion»: sus valores por 100 g y el peso de sus',
        '// raciones son los de la tabla de la USDA (FoodData Central, SR Legacy, abril de 2018; de dominio publico), menos los',
        '// pocos que la USDA no tiene, que son de la tabla francesa (Anses. 2025. Ciqual French food composition table;',
        '// licencia abierta, CC BY 4.0) y llevan «ciqual» al final de su fila, y dos quesos de la espanola (AESAN/BEDCA Base de',
        '// Datos Espanola de Composicion de Alimentos), que llevan «bedca». El nombre en espanol y que alimento se elige es lo',
        '// unico nuestro. Cada fila:',
        '//   [id en su tabla, grupo, nombre, kcal, proteina, hidratos, grasa, fibra (g por 100 g), gramos de la racion, racion, otras formas de buscarlo(, tabla)]',
        "export const FUENTE_BASICOS = { nombre: 'USDA FoodData Central', detalle: 'SR Legacy, abril de 2018', url: 'https://fdc.nal.usda.gov/' };",
        "export const FUENTES_BASICOS = { usda: FUENTE_BASICOS, ciqual: { nombre: 'Ciqual (Anses)', detalle: 'tabla de 2025', url: 'https://ciqual.anses.fr/', cita: 'Anses. 2025. Ciqual French food composition table', licencia: 'CC BY 4.0', doi: 'https://doi.org/10.5281/zenodo.17550133' }, bedca: { nombre: 'BEDCA (AESAN)', detalle: 'Base de Datos Española de Composición de Alimentos', url: 'https://www.bedca.net/', cita: 'AESAN/BEDCA Base de Datos Española de Composición de Alimentos v1.0 (2010)' } };",
        'export const GRUPOS_BASICOS = ' + json.dumps([list(g) for g in GRUPOS], ensure_ascii=False) + ';',
        'export const ALIMENTOS_BASICOS = [',
    ]
    for fila, d in filas:
        lineas.append('  ' + json.dumps(fila, ensure_ascii=False) + ', // ' + d.replace('*/', ''))
    lineas.append('];')
    destino = os.path.join(AQUI, '..', 'web', 'src', 'datos', 'alimentos-basicos.js')
    open(destino, 'w', encoding='utf-8').write('\n'.join(lineas) + '\n')
    print(f'{len(filas)} alimentos en web/src/datos/alimentos-basicos.js ({sum(1 for f, _ in filas if len(f) == 12 and f[11] == 'ciqual')} de Ciqual, {sum(1 for f, _ in filas if len(f) == 12 and f[11] == 'bedca')} de BEDCA)')

main()
