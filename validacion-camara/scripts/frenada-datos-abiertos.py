#!/usr/bin/env python3
"""Punto 14, sin vídeos propios: ¿cuánto se frena la última repetición según lo cerca que se esté del fallo?

Mismos datos abiertos que rir-datos-abiertos.py (Jukic et al. 2024, https://osf.io/5ejcp/): 46 personas, sentadilla con
barra, series hasta el fallo al 70, 80 y 90 % de 1RM, velocidad media de cada repetición con encóder (GymAware).
Como cada serie llega al fallo, «parar con N en la recámara» es quedarse en la repetición que tiene RIR = N: misma
persona, misma carga, misma serie. Para cada N se mira cuánto más lenta es esa repetición que la primera de la serie.

NO da una cifra de RIR ni la deduce de la velocidad: el RIR es el real (repeticiones que quedaban hasta el fallo) y la
velocidad es de encóder, no de la cámara. Dice cuánto frena la última repetición, y cuánto varía de una persona a otra.

  local/venv/bin/python validacion-camara/scripts/frenada-datos-abiertos.py
"""
import json, os, sys
import numpy as np
import pandas as pd

AQUI = os.path.dirname(os.path.abspath(__file__))
LOCAL = os.path.join(AQUI, '..', 'local')
RUTA = os.path.join(LOCAL, 'originales', 'osf-5ejcp', 'Dataset.xlsx')
if not os.path.exists(RUTA):
    sys.exit('Falta local/originales/osf-5ejcp/Dataset.xlsx: ejecuta antes descargar.mjs')

d = pd.read_excel(RUTA, sheet_name='dataset')
d = d.rename(columns={'RIGHT.GYM.MV': 'mv', 'Set.Type': 'tipo', 'Rep': 'rep', 'RIR': 'rir', 'ID': 'id', 'Day': 'dia'})
d['dia'] = d['dia'].str.extract(r'(\d)').astype(int)
d['carga'] = d['tipo'].str.extract(r'(\d+)').astype(int)
d = d.dropna(subset=['mv', 'rir']).sort_values(['id', 'dia', 'carga', 'rep'])
g = d.groupby(['id', 'dia', 'carga'])
d['v1'] = g['mv'].transform('first')
d['total'] = g['rep'].transform('max')
d = d[d['total'] >= 2]                                   # con una sola repetición no hay «primera» con la que comparar
d['frenada'] = (d['v1'] - d['mv']) / d['v1'] * 100       # % más lenta que la primera de la serie

def fila(x):
    q = np.percentile(x, [10, 25, 50, 75, 90])
    return {'series': int(len(x)), 'p10': round(q[0], 1), 'p25': round(q[1], 1), 'mediana': round(q[2], 1), 'p75': round(q[3], 1), 'p90': round(q[4], 1)}

sal = {'fuente': 'https://osf.io/5ejcp/', 'personas': int(d['id'].nunique()), 'series': int(g.ngroups), 'por_rir': {}, 'por_carga': {}, 'misma_serie': {}}
print(f"{sal['personas']} personas, {d.groupby(['id','dia','carga']).ngroups} series hasta el fallo con 2 o más repeticiones\n")
print('Cuánto más lenta que la primera es la repetición en la que se pararía (%, velocidad media de encóder)')
print('quedaban  series  p10    p25    mediana  p75    p90')
for n in range(0, 7):
    x = d[(d['rir'] == n) & (d['rep'] > 1)]['frenada'].values
    if len(x) < 10: continue
    f = fila(x); sal['por_rir'][n] = f
    print(f"{n:>8}  {f['series']:>6}  {f['p10']:>5}  {f['p25']:>5}  {f['mediana']:>7}  {f['p75']:>5}  {f['p90']:>5}")
print('\nPor carga (mediana de la frenada, %)')
print('carga   ' + '  '.join(f'quedan {n}' for n in range(0, 5)))
for c in sorted(d['carga'].unique()):
    med = []
    for n in range(0, 5):
        x = d[(d['carga'] == c) & (d['rir'] == n) & (d['rep'] > 1)]['frenada'].values
        med.append(round(float(np.median(x)), 1) if len(x) >= 10 else None)
    sal['por_carga'][int(c)] = med
    print(f"{c:>3} %   " + '  '.join(f"{'-' if m is None else m:>8}" for m in med))

# Misma persona, misma carga, misma serie: la repetición con N en la recámara frente a la del fallo (RIR 0)
print('\nMisma serie: la última antes del fallo frente a parar antes (diferencia de frenada, puntos de %)')
t = d.pivot_table(index=['id', 'dia', 'carga'], columns='rir', values='frenada')
for n in (1, 2, 3, 4):
    if n not in t or 0 not in t: continue
    x = (t[0] - t[n]).dropna().values
    if len(x) < 10: continue
    f = fila(x); f['la_del_fallo_no_es_mas_lenta_pct'] = round(float((x <= 0).mean() * 100), 1); sal['misma_serie'][n] = f
    print(f"fallo frente a quedan {n}: mediana {f['mediana']} (p10 {f['p10']} · p90 {f['p90']}), {f['series']} series; en el {f['la_del_fallo_no_es_mas_lenta_pct']} % la del fallo NO fue más lenta")

# ¿Separa la frenada «quedan 0-1» de «quedan más»? Cuánto se solapan
a = d[(d['rir'] <= 1) & (d['rep'] > 1)]['frenada'].values
umbral = float(np.median(a)); sal['solape'] = {'mediana_quedan_0_1': round(umbral, 1)}
print(f"\nSolape: la mitad de las repeticiones con 0-1 en la recámara frenan {umbral:.1f} % o más. También frenan tanto:")
for nombre, lo, hi in (('quedan 2', 2, 2), ('quedan 3-4', 3, 4), ('quedan 5 o más', 5, 99)):
    b = d[(d['rir'] >= lo) & (d['rir'] <= hi) & (d['rep'] > 1)]['frenada'].values
    pct = round(float((b >= umbral).mean() * 100), 1); sal['solape'][nombre] = {'pct': pct, 'n': int(len(b))}
    print(f"  {nombre}: el {pct} % de {len(b)} repeticiones")
os.makedirs(os.path.join(LOCAL, 'resultados'), exist_ok=True)
json.dump(sal, open(os.path.join(LOCAL, 'resultados', 'frenada-datos-abiertos.json'), 'w'), ensure_ascii=False, indent=1)
