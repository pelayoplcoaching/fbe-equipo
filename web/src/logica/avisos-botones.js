// (Android, 17/12/2026) Qué marca «Hecho» o «Me lo he comido» en un aviso de Android: lo mismo que MarcasDeAviso de
// nativa/ios/App/App/AvisosRouter.swift en el iPhone, con lo que las pantallas dejan para los widgets
// (logica/widgets.js, datosWidgets). En Android el botón abre la app y lo apunta ella (ui/widgets-app.js,
// marcarDesdeAviso); en el iPhone lo apunta el propio aviso. Puro: lo comprueba test/avisos-botones.test.mjs.

const PRE = 'Te toca: ';

// «Te toca: Creatina» → «Creatina»; «Te toca: Avena con yogur y 2 más» → «Avena con yogur»
export function nombreDeAviso(titulo) {
  const t = String(titulo || '');
  if (!t.startsWith(PRE)) return null;
  // (en la expresión, la «á» escrita como \u00e1: el código empaquetado va en ASCII)
  const n = t.slice(PRE.length).replace(/ y \d+ m\u00e1s$/, '').trim();
  return n || null;
}

// La hora de Madrid («08:30») de un instante (milisegundos o Date)
export function horaMadrid(d) {
  const x = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(d));
  const v = (k) => x.find((p) => p.type === k)?.value || '00';
  return `${v('hour')}:${v('minute')}`;
}

// El nombre como lo corta el aviso (los primeros n caracteres)
const igual = (a, b, n) => a != null && String(a).slice(0, n) === String(b).slice(0, n);

// [{ tipo: 'cosa' | 'comida', id }]: lo que hay que marcar. datos: lo de los widgets de hoy ({ fecha, falta, menu });
// llegada: cuándo llegó el aviso (milisegundos). Vacío si no se sabe qué marcar (otro día, ya marcado, otro nombre).
export function marcasDeAviso({ tipo, titulo, llegada = Date.now(), datos = null, hoy } = {}) {
  const d = datos;
  if (!d || d.fecha !== hoy) return [];
  if (tipo === 'suplementos' || tipo === 'protocolos') {
    const pre = tipo === 'suplementos' ? 's:' : 'p:';
    const largo = tipo === 'suplementos' ? 40 : 60;
    const pend = (d.falta || []).filter((x) => String(x?.id || '').startsWith(pre) && !x.hecho);
    const n = nombreDeAviso(titulo);
    if (n) return pend.filter((x) => igual(x.t ?? x.txt, n, largo)).map((x) => ({ tipo: 'cosa', id: x.id }));
    // «Te tocan 3 suplementos»: los de la última hora de aviso que ya ha pasado
    if (tipo !== 'suplementos') return [];
    const ya = horaMadrid(Number(llegada) + 120000);
    const horas = pend.map((x) => x.h).filter((h) => h && h <= ya).sort();
    const ultima = horas[horas.length - 1];
    if (!ultima) return [];
    return pend.filter((x) => x.h === ultima).map((x) => ({ tipo: 'cosa', id: x.id }));
  }
  if (tipo === 'nutricion') {
    const n = nombreDeAviso(titulo);
    const pend = d.menu?.pend;
    if (!n || !Array.isArray(pend)) return [];
    const e = pend.find((x) => igual(x.t, n, 60));
    if (!e) return [];
    return pend.filter((x) => x.toma === e.toma).map((x) => ({ tipo: 'comida', id: x.id }));
  }
  return [];
}
