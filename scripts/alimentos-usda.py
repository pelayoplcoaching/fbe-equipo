#!/usr/bin/env python3
# Genera web/src/datos/alimentos-basicos.js a partir de la tabla de la USDA (FoodData Central, SR Legacy, abril de 2018,
# de dominio publico) y de la seleccion de scripts/alimentos-usda.tsv. Aqui no se escribe ninguna cifra a mano: los valores
# por 100 g y el peso de cada racion se leen del archivo oficial, y si una racion de la seleccion no esta entre las que da
# la USDA para ese alimento, el guion se para.
#
#   1. Descargar y descomprimir https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip
#   2. python3 scripts/alimentos-usda.py <ruta del .json>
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

def main():
    if len(sys.argv) < 2:
        sys.exit('Uso: python3 scripts/alimentos-usda.py <FoodData_Central_sr_legacy_food_json_2018-04.json>')
    usda = leer_usda(sys.argv[1])
    grupos = {g for g, _ in GRUPOS}
    filas, vistos, nombres = [], set(), set()
    for n, linea in enumerate(open(os.path.join(AQUI, 'alimentos-usda.tsv'), encoding='utf-8'), 1):
        linea = linea.rstrip('\n')
        if not linea.strip() or linea.startswith('#'):
            continue
        c = linea.split('\t')
        c += [''] * (6 - len(c))  # (las columnas vacias del final pueden no estar)
        if len(c) != 6:
            sys.exit(f'linea {n}: hacen falta 6 columnas y hay {len(c)}')
        fid, grupo, nombre, alias, rg, rt = int(c[0]), c[1], c[2].strip(), c[3].strip(), c[4].strip(), c[5].strip()
        a = usda.get(fid)
        if not a:
            sys.exit(f'linea {n}: el alimento {fid} no esta en la tabla de la USDA')
        if grupo not in grupos or fid in vistos or nombre.lower() in nombres or bool(rg) != bool(rt):
            sys.exit(f'linea {n}: grupo desconocido, alimento o nombre repetido, o racion a medias ({nombre})')
        vistos.add(fid); nombres.add(nombre.lower())
        nu = a['nu']
        if any(k not in nu for k in ('kcal', 'p', 'c', 'g')):
            sys.exit(f'linea {n}: a {nombre} le falta algun valor en la USDA')
        racion = None
        if rg:
            racion = float(rg)
            if not any(abs(racion - x) < 0.01 for x in a['raciones']):
                sys.exit(f'linea {n}: {racion} g no es una racion que de la USDA para {nombre} ({a["d"]}): {sorted(set(a["raciones"]))}')
        r1 = lambda x: round(x + 1e-9, 1)
        fila = [fid, grupo, nombre, int(round(nu['kcal'])), r1(nu['p']), r1(nu['c']), r1(nu['g']), (r1(nu['f']) if 'f' in nu else None),
                (int(racion) if racion is not None and racion == int(racion) else racion), (rt or None), [x.strip() for x in alias.split(',') if x.strip()]]
        filas.append((fila, a['d']))
    lineas = [
        '// GENERADO por scripts/alimentos-usda.py: no se edita a mano (se cambia scripts/alimentos-usda.tsv y se vuelve a generar).',
        '// Los alimentos basicos, sin envase, del buscador de «Apuntar la nutricion»: sus valores por 100 g y el peso de sus',
        '// raciones son los de la tabla de la USDA (FoodData Central, SR Legacy, abril de 2018; de dominio publico). El nombre en',
        '// espanol y que alimento se elige es lo unico nuestro. Cada fila:',
        '//   [id en FoodData Central, grupo, nombre, kcal, proteina, hidratos, grasa, fibra (g por 100 g), gramos de la racion, racion, otras formas de buscarlo]',
        "export const FUENTE_BASICOS = { nombre: 'USDA FoodData Central', detalle: 'SR Legacy, abril de 2018', url: 'https://fdc.nal.usda.gov/' };",
        'export const GRUPOS_BASICOS = ' + json.dumps([list(g) for g in GRUPOS], ensure_ascii=False) + ';',
        'export const ALIMENTOS_BASICOS = [',
    ]
    for fila, d in filas:
        lineas.append('  ' + json.dumps(fila, ensure_ascii=False) + ', // ' + d.replace('*/', ''))
    lineas.append('];')
    destino = os.path.join(AQUI, '..', 'web', 'src', 'datos', 'alimentos-basicos.js')
    open(destino, 'w', encoding='utf-8').write('\n'.join(lineas) + '\n')
    print(f'{len(filas)} alimentos en web/src/datos/alimentos-basicos.js')

main()
