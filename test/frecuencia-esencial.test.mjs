// (4/12/2026, capítulo de distribución y frecuencia, FBE Esencial) El recomendador ajustado al capítulo (decisión A) y lo
// demás de la entrega de FBE Esencial (frases aprobadas el 3/12/2026 a las 20:35).
import { recomendar, catalogoPara, RUTINAS, esCuerpoEnteroLargo, AVISO_MUCHOS_DIAS, AVISO_CUERPO_ENTERO, PORQUE_DESCANSO, DIAS_MAYORES } from '../web/src/logica/esencial-catalogo.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const C = (experiencia, dias_semana, mas = {}) => ({ experiencia, dias_semana, minutos_sesion: 60, lugar: 'gimnasio', objetivos: ['musculo'], ...mas });
const nombres = (xs) => xs.map((x) => x.rutina.nombre);

console.log('El recomendador (decisión A)');
{
  const largas = RUTINAS.filter(esCuerpoEnteroLargo);
  check(largas.length === 5 && largas.every((r) => /^[45] días · Full body · Hipertrofia/.test(r.nombre)) && !esCuerpoEnteroLargo(RUTINAS.find((r) => /^3 días · Full body · B/.test(r.nombre))) && !esCuerpoEnteroLargo(RUTINAS.find((r) => /Pierna, empuje, tirón \+ full body/.test(r.nombre))),
    'cuerpo entero de 4 y 5 días: las cinco del catálogo (las de 3 días y las mixtas, no)');
  const a = recomendar({ cuestionario: C('menos_1', 4), gustos: {} });
  check(/Torso-pierna/.test(a[0].rutina.nombre) && nombres(a).every((n) => !/· Full body ·/.test(n)), `con menos de un año y 4 días para ganar músculo: torso y pierna, y ningún cuerpo entero de 4 días entre las recomendadas [${nombres(a).join(' | ')}]`);
  const b = recomendar({ cuestionario: C('1_3', 4), gustos: { barra: 'si' } });
  check(/Torso-pierna/.test(b[0].rutina.nombre) && nombres(b).findIndex((n) => /· Full body ·/.test(n)) !== 0, 'con uno a tres años, el cuerpo entero de 4 días tampoco va el primero');
  const c = recomendar({ cuestionario: C('mas_5', 4, { minutos_sesion: 50 }), gustos: { barra: 'si' } });
  check(nombres(c).some((n) => /^4 días · Full body ·/.test(n)), 'con años de experiencia, sí puede salir');
}
{
  const m = recomendar({ cuestionario: C('1_3', 5), gustos: { mayor: 'si' } });
  check(m[0].rutina.nombre === '3 días · Salud y mayores de 60' && m[0].porque[0] === PORQUE_DESCANSO && m.every((x) => x.rutina.dias <= DIAS_MAYORES && !esCuerpoEnteroLargo(x.rutina)),
    `a partir de los 60, aunque pida 5 días: primero una con un día de descanso entre sesiones, y ninguna de más de 4 días [${nombres(m).join(' | ')}]`);
  const m3 = recomendar({ cuestionario: C('1_3', 3, { objetivos: ['salud'] }), gustos: { mayor: 'si' } });
  check(m3.every((x) => x.rutina.dias <= 3 && x.porque.includes(PORQUE_DESCANSO)), 'y con 3 días, todas dicen por qué');
  const j = recomendar({ cuestionario: C('3_5', 5), gustos: { barra: 'si' } });
  check(j.every((x) => x.rutina.dias === 5) && j.every((x) => !x.porque.includes(PORQUE_DESCANSO)), 'a quien no tiene 60, sus 5 días como siempre');
}
{
  const av = Object.fromEntries(catalogoPara({ cuestionario: C('menos_1', 4) }).map((x) => [x.rutina.nombre, x.aviso]));
  check(av['5 días · Full body · Hipertrofia exprés'] === AVISO_MUCHOS_DIAS && av['4 días · Full body · Hipertrofia, primer año'] === AVISO_CUERPO_ENTERO && av['4 días · Torso-pierna · B · Máquinas y mancuernas'] === null,
    'en el catálogo, con menos de un año: aviso en las de 5 y 6 días que su nivel admite y en el cuerpo entero de 4 días');
  check(Object.values(av).filter((x) => x && x.includes(AVISO_MUCHOS_DIAS)).every((x) => x === AVISO_MUCHOS_DIAS), 'las que ya avisan por su nivel no llevan dos avisos');
  const av3 = Object.fromEntries(catalogoPara({ cuestionario: C('3_5', 5) }).map((x) => [x.rutina.nombre, x.aviso]));
  check(!Object.values(av3).some((x) => x && (x.includes(AVISO_MUCHOS_DIAS) || x.includes(AVISO_CUERPO_ENTERO))), 'con tres años o más, ninguno de los dos');
  check(AVISO_MUCHOS_DIAS === 'Al empezar, con dos o tres días se progresa muy bien. Deja esta para más adelante.' && AVISO_CUERPO_ENTERO === 'Entrenar todo el cuerpo tantos días pide experiencia. Antes, prueba torso y pierna de cuatro días.' && PORQUE_DESCANSO === 'Con un día de descanso entre sesiones, para recuperarte bien', 'las frases aprobadas');
}

console.log('Las cuatro luces, en su revisión de la semana (con la demo)');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
  const E = await import('../web/src/datos/api-esencial.js');
  const bd = crearBackendMemoria({ semilla: () => semillaDemo(sumarDias(hoyISO(), -91), { esencial: true }), persistir: false });
  const api = crearApi(bd);
  await bd.auth.entrar('tomas@fbe.demo', 'demo');
  const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
  const ultima = async () => { const pr = await api.programa(yo.id); return { pr, w: [...pr.semanas].sort((a, b) => b.numero - a.numero || String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)))[0] }; };
  // hace la semana: todas las sesiones o solo la primera; rpe: el esfuerzo que apunta
  async function semana({ solo = null, rpe = 9, cara = 'bien' } = {}) {
    const { pr, w } = await ultima();
    const ss = pr.sesiones[w.id] || [];
    for (const s of ss.slice(0, solo ?? ss.length)) {
      const d = await api.sesion(s.id, yo.id);
      await api.guardarPreparacion(s.id, { cara });
      for (const e of d.ejercicios) for (let n = 1; n <= e.series; n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg: e.ejercicio.por_tiempo ? null : Number(e.carga_sugerida_kg) || 20, reps: e.ejercicio.por_tiempo ? 30 : e.reps_min, rpe: e.ejercicio.por_tiempo ? null : rpe }, yo.id);
      await api.marcarSesion(s.id, { completada: true, fecha_realizada: sumarDias(w.fecha_inicio, 1) });
    }
    const hoy = sumarDias(w.fecha_inicio, 7);
    await api.prepararSemanaEsencial(yo.id, { hoy });
    return { hoy, sesiones: ss.length };
  }
  let s = await semana();   // (la última de «Primeras 4 semanas»)
  let rev = await E.revision(api, bd, yo.id, { hoy: s.hoy });
  check(rev && rev.luces == null, 'tras «Primeras 4 semanas» no hay luces: van suaves a propósito');
  s = await semana();
  rev = await E.revision(api, bd, yo.id, { hoy: s.hoy });
  check(rev?.luces && Object.keys(rev.luces.luces).join() === 'constancia,recuperacion,esfuerzo,series' && rev.luces.luces.constancia === 'verde' && rev.luces.luces.recuperacion === 'verde' && rev.luces.luces.esfuerzo === 'verde',
    `con la semana entera, llegando bien y apretando: constancia, recuperación y esfuerzo en verde [${rev?.luces ? JSON.stringify(rev.luces.luces) : rev?.luces}]`);
  s = await semana({ cara: 'mal', rpe: 5 });
  rev = await E.revision(api, bd, yo.id, { hoy: s.hoy });
  check(rev?.luces?.luces.recuperacion === 'ambar' && rev.luces.luces.esfuerzo === 'ambar' && rev.luces.primera === 'recuperacion' && rev.luces.frase === 'Estás llegando justo a tus sesiones. Antes que añadir nada: dormir y comer bien.', 'llegando mal y lejos del límite: dos en ámbar, y la frase de la primera');
  s = await semana({ solo: 1 });
  rev = await E.revision(api, bd, yo.id, { hoy: s.hoy });
  check(s.sesiones >= 2 && rev?.luces?.primera === 'constancia' && rev.luces.frase === `Lo primero, venir: esta semana hiciste 1 de tus ${s.sesiones} sesiones.`, 'si falla sesiones, lo primero es la constancia');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
