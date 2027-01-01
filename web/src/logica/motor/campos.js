// Los campos de una pauta que el motor puede tocar, y su copia (el detalle, serie a serie)
export const CAMPOS = ['series', 'reps_min', 'reps_max', 'rir_objetivo', 'rpe_objetivo', 'carga_sugerida_kg', 'backoff_pct', 'series_detalle'];
export const campos = (p) => Object.fromEntries(CAMPOS.map((c) => [c, c === 'series_detalle' && Array.isArray(p[c]) ? p[c].map((x) => ({ ...x })) : p[c] ?? null]));
