// (3/12/2026, capítulo de esfuerzo) La serie de referencia contra la demo (datos/api-referencia.js): quién puede, cuándo
// toca en FBE Esencial y en qué ejercicio, apuntarla y su calibración.   node test/referencia-api.test.mjs
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const { crearApi } = await import('../web/src/datos/api.js');
const { hoyISO, sumarDias } = await import('../web/src/logica/fechas.js');
const R = await import('../web/src/datos/api-referencia.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const hoy = hoyISO();
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoy, { esencial: true }), persistir: false });
const api = crearApi(bd);
const ctx = { api, backend: bd };

console.log('Quién puede');
check(R.puedeCon(null) === false && R.puedeCon({ otras: [], resultado: 'sin_valoracion' }) === true && R.puedeCon({ otras: ['tension_alta'], resultado: 'sin_valoracion' }) === false
  && R.puedeCon({ otras: ['embarazo'] }) === false && R.puedeCon({ otras: ['posparto'] }) === false && R.puedeCon({ otras: [], resultado: 'valoracion' }) === false
  && R.puedeCon({ otras: ['tension_alta'] }, true) === true && R.puedeCon({ otras: [] }, false) === false,
  'con su cuestionario: nunca con la tensión alta, embarazo, posparto o visto bueno médico; sin cuestionario, tampoco; lo que ponga su coach manda');

console.log('\nUn atleta de FBE Esencial');
await bd.auth.entrar('tomas@fbe.demo', 'demo');
const yo = (await bd.select('atletas', { eq: { email: 'tomas@fbe.demo' } }))[0];
check(await R.hay122(bd) === true && (await R.referencias(bd, yo.id)).length === 0 && await R.calibracion(ctx, yo.id) === null && await R.permisoDe(bd, yo.id) === null, 'sin series de referencia: sin calibración y sin permiso puesto a mano');
const pr = await api.programa(yo.id);
const sesionId = (pr.sesiones[pr.actual.id] || [])[0].id;
check(await R.paraSesion(ctx, yo, sesionId, { hoy }) === null, `en «${pr.bloque.nombre}» no toca`);
const det = await api.sesion(sesionId, yo.id);
const p = det.ejercicios.find((e) => !e.ejercicio.por_tiempo);
const { fila, lectura } = await R.apuntar(ctx, { atletaId: yo.id, ejercicioId: p.ejercicio_id, sesionEjercicioId: p.id, numero: p.series, usuales: 12, hechas: 18, dicho: 2, nombre: p.ejercicio.nombre });
check(fila?.id && fila.real === 6 && fila.origen === 'app' && lectura.clave === 'mucho' && lectura.semanas === 2, 'apunta una (12 de siempre, 18 hechas, decía 2): le sobraban 6, muy corto');
const cal = await R.calibracion(ctx, yo.id);
check(cal?.clave === 'corto4' && cal.puntos === 2 && cal.fecha === hoy, 'su calibración: «Se queda corto 4 o más», dos puntos');
check(!!(await falla(() => R.apuntar(ctx, { atletaId: yo.id, ejercicioId: p.ejercicio_id, sesionEjercicioId: p.id, numero: p.series, usuales: 12, hechas: 15, dicho: 2 }))), 'la misma serie no se apunta dos veces');
const [c2] = await R.contestar(ctx, fila.id, true);
check(c2?.subir === true, 'contesta «Subir»');
check(!!(await falla(() => R.ponerPermiso(ctx, yo.id, true))), 'el permiso no se lo pone él');
await R.quitar(ctx, p.id, p.series);
check((await R.referencias(bd, yo.id)).length === 0, 'si quita la serie, se va su referencia');

console.log('\nSu coach');
await bd.auth.entrar('pelayo@fbe.demo', 'demo').catch(() => bd.auth.entrar('marina@fbe.demo', 'demo'));
await R.ponerPermiso(ctx, yo.id, false);
check(await R.permisoDe(bd, yo.id) === false, 'le quita el permiso a mano');
await R.ponerPermiso(ctx, yo.id, null);
check(await R.permisoDe(bd, yo.id) === null, 'y lo deja otra vez en automático');
await bd.insert('series_referencia', [{ atleta_id: yo.id, ejercicio_id: p.ejercicio_id, usuales: 10, hechas: 13, dicho: 1, real: 3, origen: 'coach', fecha: sumarDias(hoy, -3) }]);
const cc = await R.calibracion(ctx, yo.id);
check(cc?.clave === 'corto2' && cc.ojo === true, 'apunta lo que vio en un vídeo: cuenta para su calibración');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
