// (4/12/2026, capítulo de periodización, punto 4) La descarga ofrecida en FBE Esencial, con la app de demostración: Tomás hace
// sus semanas cerca del límite y, a las ocho seguidas de su rutina (la primera no cuenta: hace de descarga), la app se la
// ofrece; nunca en su primer año. «Sigo una semana más» y «Sí, la que viene suave», con lo que guarda cada una.
//   node test/descarga-ofrecida.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const { estadosArbol } = await import('../web/src/datos/api-arbol.js');
const O = await import('../web/src/datos/api-periodo.js');
const { CLAVE_DESCARGA } = await import('../web/src/logica/periodo-esencial.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const hoy0 = sumarDias(hoyISO(), -91);
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy0, { esencial: true }), persistir: false });
const api = crearApi(bd);
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];

const ultima = async () => { const pr = await api.programa(yo.id); return { pr, w: [...pr.semanas].sort((a, b) => String(b.fecha_inicio).localeCompare(String(a.fecha_inicio)) || b.numero - a.numero)[0] }; };
// Hace la semana entera, cada serie con una repetición de margen, y prepara la siguiente
async function semana() {
  const { pr, w } = await ultima();
  for (const s of pr.sesiones[w.id] || []) {
    const d = await api.sesion(s.id, yo.id);
    for (const e of d.ejercicios) {
      for (let n = 1; n <= e.series; n++) await api.guardarSerie({ sesion_ejercicio_id: e.id, numero: n, kg: e.ejercicio.por_tiempo ? null : Number(e.carga_sugerida_kg) || 20, reps: e.ejercicio.por_tiempo ? 30 : e.reps_max, rpe: null, rir: e.ejercicio.por_tiempo ? null : 1 });
    }
    await api.marcarSesion(s.id, { completada: true, fecha_realizada: sumarDias(w.fecha_inicio, 1) });
  }
  await api.prepararSemanaEsencial(yo.id, { hoy: sumarDias(w.fecha_inicio, 7) });
  return ultima();
}

// (lo que queda de «Primeras 4 semanas» y las de su rutina hasta la novena)
let u = await ultima();
let guard = 0;
while (guard++ < 20) {
  const { pr, w } = u;
  if (pr.bloque?.nombre !== 'Primeras 4 semanas' && Number(w.numero) >= 9) break;
  u = await semana();
}
const lunes = String(u.w.fecha_inicio).slice(0, 10), hoy = sumarDias(lunes, 2);
check(u.pr.bloque?.nombre !== 'Primeras 4 semanas' && Number(u.pr.actual?.numero) === 9, `en la novena semana de su rutina (${u.pr.bloque?.nombre}, semana ${u.pr.actual?.numero})`);
check((await O.ofertaDescarga(api, bd, yo.id, { hoy })) === null, 'pero en su primer año (dijo que nunca había entrenado), no se ofrece');

await bd.update('cuestionarios', { experiencia: '1_3' }, { eq: { atleta_id: yo.id } });
const o = await O.ofertaDescarga(api, bd, yo.id, { hoy });
check(o?.semanas === 8, `con más de un año entrenando: «Llevas 8 semanas seguidas apretando» (${JSON.stringify(o)})`);

check(await O.contestarDescarga(bd, yo.id, { si: false, estado: o.estado, hoy }), '«Sigo una semana más» se guarda');
check((await O.ofertaDescarga(api, bd, yo.id, { hoy: sumarDias(lunes, 4) })) === null, 'y esa semana ya no vuelve a salir');
const e1 = (await estadosArbol(bd, yo.id, 'periodo'))[CLAVE_DESCARGA];
check(e1?.noes?.length === 1 && e1.noes[0] === hoy, 'lo guardado: la fecha del «no»');

u = await semana();
const lunes2 = String(u.w.fecha_inicio).slice(0, 10), hoy2 = sumarDias(lunes2, 1);
const o2 = await O.ofertaDescarga(api, bd, yo.id, { hoy: hoy2 });
check(o2?.semanas === 9, 'la semana siguiente, otra vez (nueve seguidas)');
check(await O.contestarDescarga(bd, yo.id, { si: true, estado: o2.estado, hoy: hoy2 }), '«Sí, la que viene suave» se guarda');
const suaves = (await bd.select('esencial_notas', { eq: { atleta_id: yo.id, tipo: 'suave' } })).map((x) => String(x.desde).slice(0, 10));
check(suaves.includes(sumarDias(lunes2, 7)), 'y apunta como suave el lunes siguiente (la misma nota que «Necesito una semana suave»)');
check((await O.ofertaDescarga(api, bd, yo.id, { hoy: sumarDias(lunes2, 3) })) === null && (await estadosArbol(bd, yo.id, 'periodo'))[CLAVE_DESCARGA]?.aceptada === sumarDias(lunes2, 7),
  'después, no se ofrece (la aceptada, guardada)');

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
