#!/usr/bin/env python3
"""Punto 14: ¿se puede estimar el RIR con la velocidad de cada repetición?

Contraste independiente con datos abiertos (Jukic et al. 2024, https://osf.io/5ejcp/, DOI 10.14814/phy2.15955):
46 personas, sentadilla con barra libre, series hasta el fallo al 70, 80 y 90 % de 1RM en dos días, velocidad media de
cada repetición medida con un encóder lineal (GymAware). El RIR de cada repetición es el real: las que quedaban hasta el
fallo. NO son vídeos ni velocidades medidas por la app: es el techo de lo que se puede conseguir con una velocidad bien
medida.

Qué se compara (siempre prediciendo datos que el modelo no ha visto):
  · sin velocidad: una constante, y «repeticiones típicas a esa carga menos las que llevas»;
  · modelos generales (para alguien nuevo): se ajustan con unas personas y se prueban con OTRAS (5 grupos, repetido);
  · modelos individuales: se ajustan con el día 1 de esa persona y se prueban con su día 2;
  · un aviso de «te quedan 1 o 0» por caída de velocidad, en vez de un número de RIR;
  · qué pasa si la velocidad lleva el error que tendría una medida por vídeo (simulado: es un supuesto, no una medida).

  local/venv/bin/python validacion-camara/scripts/rir-datos-abiertos.py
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
d = d.rename(columns={'RIGHT.GYM.MV': 'mv', 'RIGHT.GYM.PV': 'pv', 'Day.Perc.1RM': 'pct', 'Set.Type': 'tipo', 'Rep': 'rep', 'RIR': 'rir', 'ID': 'id', 'Day': 'dia'})
d['dia'] = d['dia'].str.extract(r'(\d)').astype(int)
d['carga'] = d['tipo'].str.extract(r'(\d+)').astype(int)          # 70, 80 o 90 (lo previsto)
d = d.sort_values(['id', 'dia', 'carga', 'rep']).reset_index(drop=True)
g = d.groupby(['id', 'dia', 'carga'])
# lo que se sabría en directo: la mejor velocidad hasta ahora en la serie y cuánto se ha perdido respecto a ella
d['mejor'] = g['mv'].cummax()
d['perdida'] = (d['mejor'] - d['mv']) / d['mejor'] * 100
d['v1'] = g['mv'].transform('first')
d['total'] = g['rep'].transform('max')
IDS = np.array(sorted(d['id'].unique()))

def ajustar(X, y):
    A = np.column_stack([np.ones(len(X)), X])
    return np.linalg.lstsq(A, y, rcond=None)[0]
def predecir(b, X):
    return np.clip(np.column_stack([np.ones(len(X)), X]) @ b, 0, None)     # un RIR nunca es negativo

MODELOS = {
    'G1 · velocidad (recta)': lambda t: t[['mv']].values,
    'G2 · velocidad (curva, como los autores)': lambda t: np.column_stack([t['mv'], t['mv'] ** 2]),
    'G3 · pérdida de velocidad en la serie': lambda t: t[['perdida']].values,
    'G4 · velocidad + % de 1RM': lambda t: t[['mv', 'pct']].values,
    'G5 · velocidad + pérdida + % de 1RM': lambda t: t[['mv', 'perdida', 'pct']].values,
    'G6 · velocidad + pérdida (sin saber la carga)': lambda t: t[['mv', 'perdida']].values,
}

def medidas(real, pred, quien=None):
    e = np.asarray(pred) - np.asarray(real)
    r = {'n': int(len(e)), 'mae': round(float(np.mean(np.abs(e))), 2), 'sesgo': round(float(np.mean(e)), 2),
         'dentro_de_1_pct': round(float(np.mean(np.abs(e) <= 1) * 100), 1), 'dentro_de_2_pct': round(float(np.mean(np.abs(e) <= 2) * 100), 1),
         'p90_error_abs': round(float(np.percentile(np.abs(e), 90)), 2)}
    if quien is not None:
        por = pd.DataFrame({'id': quien, 'e': np.abs(e)}).groupby('id')['e'].mean()
        r['por_persona'] = {'mae_mediana': round(float(por.median()), 2), 'mae_p90': round(float(por.quantile(0.9)), 2), 'mae_peor': round(float(por.max()), 2),
                            'personas_con_mae_hasta_1_pct': round(float((por <= 1).mean() * 100), 1), 'personas_con_mae_hasta_2_pct': round(float((por <= 2).mean() * 100), 1)}
    return r

def desglose(t, col='pred'):
    r = {'todo': medidas(t['rir'], t[col], t['id'])}
    r['por_carga'] = {f'{c} %': medidas(x['rir'], x[col]) for c, x in t.groupby('carga')}
    zonas = pd.cut(t['rir'], [-1, 1, 3, 5, 100], labels=['RIR 0-1', 'RIR 2-3', 'RIR 4-5', 'RIR 6 o más'])
    r['por_zona'] = {str(z): medidas(x['rir'], x[col]) for z, x in t.groupby(zonas, observed=True)}
    return r

def grupos(semilla, k=5):
    rng = np.random.default_rng(semilla); ids = rng.permutation(IDS)
    return [ids[i::k] for i in range(k)]

# ---------------------------------------------------------------- 1. modelos generales, probados con otras personas
REPETIR = 20
salidas = {m: [] for m in list(MODELOS) + ['B0 · siempre lo mismo (la mediana)', 'B1 · repeticiones típicas a esa carga, menos las hechas']}
for s in range(REPETIR):
    for fuera in grupos(s):
        ent, pru = d[~d['id'].isin(fuera)], d[d['id'].isin(fuera)].copy()
        pru['pred'] = ent['rir'].median(); salidas['B0 · siempre lo mismo (la mediana)'].append(pru[['id', 'carga', 'rir', 'pred']].assign(s=s))
        tipicas = ent.groupby('carga')['total'].median()
        pru['pred'] = np.clip(pru['carga'].map(tipicas) - pru['rep'], 0, None); salidas['B1 · repeticiones típicas a esa carga, menos las hechas'].append(pru[['id', 'carga', 'rir', 'pred']].assign(s=s))
        for m, X in MODELOS.items():
            pru['pred'] = predecir(ajustar(X(ent), ent['rir'].values), X(pru)); salidas[m].append(pru[['id', 'carga', 'rir', 'pred']].assign(s=s))
generales = {m: desglose(pd.concat(l)) for m, l in salidas.items()}

# ---------------------------------------------------------------- 2. modelos individuales: día 1 → día 2 de la misma persona
def individual(X, por_carga):
    out = []
    claves = ['id', 'carga'] if por_carga else ['id']
    for k, ent in d[d['dia'] == 1].groupby(claves):
        k = k if isinstance(k, tuple) else (k,)
        pru = d[(d['dia'] == 2) & (d['id'] == k[0])]
        if por_carga: pru = pru[pru['carga'] == k[1]]
        if len(ent) < 3 or not len(pru): continue
        pru = pru.copy(); pru['pred'] = predecir(ajustar(X(ent), ent['rir'].values), X(pru)); out.append(pru[['id', 'carga', 'rir', 'pred']])
    return pd.concat(out)
individuales = {
    'I1 · recta propia por carga (día 1 → día 2)': desglose(individual(MODELOS['G1 · velocidad (recta)'], True)),
    'I2 · curva propia por carga (como los autores)': desglose(individual(MODELOS['G2 · velocidad (curva, como los autores)'], True)),
    'I3 · una sola recta propia para todas las cargas': desglose(individual(MODELOS['G1 · velocidad (recta)'], False)),
    'I4 · recta propia con velocidad y % de 1RM': desglose(individual(MODELOS['G4 · velocidad + % de 1RM'], False)),
}
# sin velocidad, pero con lo suyo: las repeticiones que esa persona hizo el día 1 con esa carga, menos las que lleva
t0 = d[d['dia'] == 2].merge(d[d['dia'] == 1].groupby(['id', 'carga'])['rep'].max().rename('total1').reset_index(), on=['id', 'carga'])
t0['pred'] = np.clip(t0['total1'] - t0['rep'], 0, None)
individuales['I0 · sin velocidad: sus repeticiones del día 1 a esa carga, menos las hechas'] = desglose(t0)
# el mismo día 2, con el modelo general ajustado con las DEMÁS personas (para comparar sobre las mismas repeticiones)
out = []
for fuera in grupos(0):
    ent, pru = d[~d['id'].isin(fuera)], d[d['id'].isin(fuera) & (d['dia'] == 2)].copy()
    X = MODELOS['G4 · velocidad + % de 1RM']; b = ajustar(X(ent), ent['rir'].values)
    pru['pred'] = predecir(b, X(pru))
    # y corregido con lo que esa persona se desvió el día 1 (una calibración mínima: una sesión suya)
    d1 = d[d['id'].isin(fuera) & (d['dia'] == 1)].copy(); d1['res'] = d1['rir'] - (np.column_stack([np.ones(len(d1)), X(d1)]) @ b)
    pru['pred_corr'] = np.clip(pru['pred'] + pru['id'].map(d1.groupby('id')['res'].mean()), 0, None)
    out.append(pru)
t = pd.concat(out)
individuales['G4 general sobre el mismo día 2 (otras personas)'] = desglose(t)
individuales['H1 · G4 general + el desvío propio del día 1'] = desglose(t, 'pred_corr')

# ---------------------------------------------------------------- 3. un aviso en vez de un número: «te queda 1 o ninguna»
def aviso(col, signo):
    """Umbral elegido con unas personas (el que más separa) y probado con otras. signo=+1: avisa si col >= umbral."""
    S, E, VPP = [], [], []
    for s in range(REPETIR):
        for fuera in grupos(s):
            ent, pru = d[~d['id'].isin(fuera)], d[d['id'].isin(fuera)]
            cerca = ent['rir'] <= 1; mejor, u = -1, None
            for c in np.quantile(ent[col], np.linspace(0.02, 0.98, 97)):
                a = (signo * ent[col] >= signo * c); j = (a & cerca).sum() / cerca.sum() + (~a & ~cerca).sum() / (~cerca).sum() - 1
                if j > mejor: mejor, u = j, c
            a = (signo * pru[col] >= signo * u); cerca = pru['rir'] <= 1
            S.append((a & cerca).sum() / cerca.sum()); E.append((~a & ~cerca).sum() / (~cerca).sum()); VPP.append((a & cerca).sum() / max(1, a.sum()))
    return {'sensibilidad_pct': round(float(np.mean(S) * 100), 1), 'especificidad_pct': round(float(np.mean(E) * 100), 1), 'acierta_cuando_avisa_pct': round(float(np.mean(VPP) * 100), 1)}
avisos = {'por velocidad baja (m/s)': aviso('mv', -1), 'por pérdida de velocidad en la serie (%)': aviso('perdida', +1)}
# con el umbral de cada persona (su día 1) → su día 2
S = E = V = 0; n = 0
for i, ent in d[d['dia'] == 1].groupby('id'):
    pru = d[(d['dia'] == 2) & (d['id'] == i)]; cerca = ent['rir'] <= 1; mejor, u = -1, None
    for c in np.unique(ent['perdida']):
        a = ent['perdida'] >= c; j = (a & cerca).sum() / max(1, cerca.sum()) + (~a & ~cerca).sum() / max(1, (~cerca).sum()) - 1
        if j > mejor: mejor, u = j, c
    a = pru['perdida'] >= u; cerca = pru['rir'] <= 1
    S += (a & cerca).sum() / max(1, cerca.sum()); E += (~a & ~cerca).sum() / max(1, (~cerca).sum()); V += (a & cerca).sum() / max(1, a.sum()); n += 1
avisos['por pérdida de velocidad, con el umbral propio (día 1 → día 2)'] = {'sensibilidad_pct': round(float(S / n * 100), 1), 'especificidad_pct': round(float(E / n * 100), 1), 'acierta_cuando_avisa_pct': round(float(V / n * 100), 1)}

# ---------------------------------------------------------------- 4. si la velocidad se midiera peor (por vídeo): simulación
def con_ruido(sd, semilla=1):
    rng = np.random.default_rng(semilla); x = d.copy()
    x['mv'] = np.clip(x['mv'] + rng.normal(0, sd, len(x)), 0.05, None)
    gg = x.groupby(['id', 'dia', 'carga']); x['mejor'] = gg['mv'].cummax(); x['perdida'] = (x['mejor'] - x['mv']) / x['mejor'] * 100
    outG, outI = [], []
    X = MODELOS['G4 · velocidad + % de 1RM']
    for fuera in grupos(0):
        ent, pru = x[~x['id'].isin(fuera)], x[x['id'].isin(fuera)].copy()
        pru['pred'] = predecir(ajustar(X(ent), ent['rir'].values), X(pru)); outG.append(pru)
    X1 = MODELOS['G1 · velocidad (recta)']
    for (i, c), ent in x[x['dia'] == 1].groupby(['id', 'carga']):
        pru = x[(x['dia'] == 2) & (x['id'] == i) & (x['carga'] == c)].copy()
        if len(ent) < 3 or not len(pru): continue
        pru['pred'] = predecir(ajustar(X1(ent), ent['rir'].values), X1(pru)); outI.append(pru)
    G, I = pd.concat(outG), pd.concat(outI)
    return {'general_G4_mae': medidas(G['rir'], G['pred'])['mae'], 'individual_I1_mae': medidas(I['rir'], I['pred'])['mae'], 'individual_I1_dentro_de_1_pct': medidas(I['rir'], I['pred'])['dentro_de_1_pct']}
ruido = {f'error de ±{sd:.2f} m/s (desviación típica) en cada repetición': con_ruido(sd) for sd in [0.0, 0.02, 0.04, 0.06, 0.08]}

datos = {'personas': int(d['id'].nunique()), 'series': int(g.ngroups), 'repeticiones': int(len(d)), 'ejercicio': 'sentadilla con barra libre', 'cargas': '70, 80 y 90 % de 1RM, hasta el fallo',
         'velocidad': 'media de la fase concéntrica, encóder lineal GymAware', 'repeticiones_por_serie': {str(c): {'mediana': float(x.groupby(['id', 'dia'])['rep'].max().median()), 'min': int(x.groupby(['id', 'dia'])['rep'].max().min()), 'max': int(x.groupby(['id', 'dia'])['rep'].max().max())} for c, x in d.groupby('carga')},
         'velocidad_de_la_ultima_rep': {'media': round(float(d[d['rir'] == 0]['mv'].mean()), 3), 'dt_entre_personas': round(float(d[d['rir'] == 0].groupby('id')['mv'].mean().std()), 3), 'min': float(d[d['rir'] == 0]['mv'].min()), 'max': float(d[d['rir'] == 0]['mv'].max())}}
salida = {'datos': datos, 'generales_con_otras_personas': generales, 'individuales_dia1_a_dia2': individuales, 'aviso_de_rir_1_o_0': avisos, 'simulacion_con_error_de_medida': ruido}
os.makedirs(os.path.join(LOCAL, 'resultados'), exist_ok=True)
with open(os.path.join(LOCAL, 'resultados', 'rir.json'), 'w') as f: json.dump(salida, f, ensure_ascii=False, indent=1)

def fila(nombre, r):
    t, p = r['todo'], r['todo']['por_persona']
    print(f"  {nombre:78s} MAE {t['mae']:5.2f} · sesgo {t['sesgo']:+5.2f} · ±1: {t['dentro_de_1_pct']:5.1f} % · ±2: {t['dentro_de_2_pct']:5.1f} % · por persona: mediana {p['mae_mediana']:.2f}, peor {p['mae_peor']:.2f} · cerca del fallo (RIR 0-1): MAE {r['por_zona']['RIR 0-1']['mae']:.2f}, sesgo {r['por_zona']['RIR 0-1']['sesgo']:+.2f}")
print(f"\n{datos['personas']} personas · {datos['series']} series · {datos['repeticiones']} repeticiones · {datos['ejercicio']}")
print('\nGenerales (ajustado con unas personas, probado con otras):'); [fila(k, v) for k, v in generales.items()]
print('\nIndividuales y comparación sobre el día 2:'); [fila(k, v) for k, v in individuales.items()]
print('\nAviso «te queda 1 o ninguna»:'); [print(f"  {k:66s} {v}") for k, v in avisos.items()]
print('\nSimulación con error de medida:'); [print(f"  {k:66s} {v}") for k, v in ruido.items()]
print('\n→ local/resultados/rir.json')
