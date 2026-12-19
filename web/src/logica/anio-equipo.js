// «El año del equipo» (19/12/2026; visto bueno de Pelayo a las 15:49: «Ponte con todo»): el año de la comunidad en una
// historia, como «Tu año en FBE» (logica/anio.js) y «Tu año como coach» (logica/anio-coach.js). Sale en diciembre (el año en
// curso) y en enero (el que acaba de terminar). No pide nada nuevo a la base: suma los doce «<Mes> en el equipo»
// (comunidad_mes_equipo, 045), que ya son solo recuentos sin quien no sale en el ranking. Nada de peso, salud ni kilos; y en
// lo que se comparte, ningún nombre.
import { MESES_LARGOS } from './mes.js';
import { REACCIONES_TODAS } from './celebracion.js';

// Los meses del año que ya han empezado (AAAA-MM), hasta el de hoy
export function mesesDeAnio(anio, hoy) {
  const tope = String(hoy || '').slice(0, 7);
  const r = [];
  for (let m = 1; m <= 12; m++) {
    const mes = `${anio}-${String(m).padStart(2, '0')}`;
    if (!tope || mes <= tope) r.push(mes);
  }
  return r;
}

// d: { porMes: [respuesta de comunidad_mes_equipo o null, en el orden de mesesDeAnio], eventos: [{ empieza_en, cancelado_en }]
//      o null, miembros: [{ creado_en, salido_en }] o null }
export function resumenAnioEquipo(d = {}, anio, hoy) {
  const meses = mesesDeAnio(anio, hoy);
  const porMes = Array(12).fill(0);
  const t = { sesiones: 0, semanas: 0, records: 0, retos: 0 };
  const yo = { sesiones: 0, records: 0, animosDados: 0, animosRecibidos: 0 };
  let hayYo = false, ultimo = null;
  const ganadas = {};
  meses.forEach((mes, i) => {
    const x = (d.porMes || [])[i];
    const e = x?.equipo;
    if (!e) return;
    ultimo = e;
    porMes[Number(mes.slice(5, 7)) - 1] = e.sesiones || 0;
    t.sesiones += e.sesiones || 0; t.semanas += e.semanas_completas || 0; t.records += e.records || 0; t.retos += e.retos || 0;
    if (e.reaccion) ganadas[e.reaccion] = (ganadas[e.reaccion] || 0) + 1;
    if (x.yo) {
      hayYo = true;
      yo.sesiones += x.yo.sesiones || 0; yo.records += x.yo.records || 0;
      yo.animosDados += x.yo.animos_dados || 0; yo.animosRecibidos += x.yo.animos_recibidos || 0;
    }
  });
  // La reacción que más meses ha sido la más usada (en empate, la que va antes en la lista)
  let reaccion = null;
  for (const [k, emoji, nombre] of REACCIONES_TODAS) if (ganadas[k] && (!reaccion || ganadas[k] > reaccion.meses)) reaccion = { clave: k, emoji, nombre, meses: ganadas[k] };
  const top = porMes.some((n) => n > 0) ? porMes.indexOf(Math.max(...porMes)) : null;
  const dentro = (iso) => !!iso && String(iso).slice(0, 4) === String(anio) && String(iso).slice(0, 10) <= String(hoy);
  const quedadas = (d.eventos || []).filter((e) => !e.cancelado_en && dentro(e.empieza_en)).length;
  const nuevos = (d.miembros || []).filter((m) => !m.salido_en && dentro(m.creado_en)).length;
  return {
    anio, hasta: `${anio}-12-31` < hoy ? `${anio}-12-31` : hoy,
    miembros: ultimo?.miembros || 0, nuevos,
    sesiones: t.sesiones, semanas: t.semanas, records: t.records, retos: t.retos, quedadas,
    racha: ultimo?.racha || 0,
    porMes, mesTop: top == null ? null : { mes: MESES_LARGOS[top], sesiones: porMes[top] },
    reaccion,
    yo: hayYo ? yo : null,
    vacio: t.sesiones === 0,
  };
}

// Lo que va en la imagen para compartir: solo recuentos del equipo, ningún nombre (lo tuyo no va)
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export function datosCompartirAnioEquipo(r) {
  const lineas = [];
  if (r.semanas) lineas.push(pl(r.semanas, 'semana completa', 'semanas completas'));
  if (r.records) lineas.push(pl(r.records, 'récord compartido', 'récords compartidos'));
  if (r.retos) lineas.push(pl(r.retos, 'reto conseguido', 'retos conseguidos'));
  if (r.quedadas) lineas.push(pl(r.quedadas, 'quedada', 'quedadas'));
  return {
    tipo: 'equipo', etiqueta: `El ${r.anio} del equipo`, nombre: pl(r.miembros, 'persona', 'personas'), fecha: r.hasta,
    cifra: { v: String(r.sesiones), u: '', t: r.sesiones === 1 ? 'sesión entre todos' : 'sesiones entre todos' }, lineas: lineas.slice(0, 3), subtitulo: null,
  };
}
