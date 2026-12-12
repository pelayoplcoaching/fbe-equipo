// FBE Equipo, migración 119, contra el esquema real (PGlite, con RLS): el cuestionario inicial completo (lo nuevo que no es
// de salud y lo que sí, con su consentimiento), las medidas de partida y lo leído de «Entrenar con cabeza». Lo que acepta la
// base es lo mismo que limpia la app (limpiarInicial y limpiarSaludExtra) y que comprueba la base en memoria.
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO } from '../web/src/logica/fechas.js';
import { limpiarInicial, limpiarSaludExtra, inicialValido, saludExtraValida, pasosEquipo, faltaEquipo, edadDe } from '../web/src/logica/cuestionario-inicial.js';
import { avisosFicha, filasFicha, plantillasSugeridas } from '../web/src/logica/cuestionario-ficha.js';
import { VERSION_LEGAL, VERSION_LEGAL_SIN_119 } from '../web/src/legal.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const superusuario = `reset role; select set_config('request.jwt.claim.sub', '', false); select set_config('request.jwt.claims', '', false);`;
const hoy = hoyISO();

console.log('La 119');
await db.exec(superusuario);
check(Number((await db.query('select count(*) n from fbe_migraciones where numero = 119')).rows[0].n) === 1, 'queda apuntada');

console.log('\nLo que acepta la base, lo mismo que la app');
const SQLv = async (fn, j) => (await db.query(`select public.${fn}($1::jsonb) v`, [j == null ? null : JSON.stringify(j)])).rows[0].v;
const casosInicial = [
  null, {}, { nacimiento: '1990-05-01', sexo: 'h', altura: 172 }, { sexo: 'x' }, { altura: 90 }, { altura: '172' }, { nacimiento: '1990-02-30' },
  { nacimiento: '01/05/1990' }, { dias: ['L', 'X'] }, { dias: ['L', 'Z'] }, { como: ['crossfit', 'otro'] }, { porque: 'a'.repeat(301) }, { porque: '   ' },
  { series: { sentadilla: { kg: 100, reps: 5 }, dominadas: { kg: 0, reps: 8, goma: true }, banca: { no: true } } }, { series: { sentadilla: { kg: 100, reps: 5.5 } } },
  { series: { press: { kg: 50, reps: 5 } } }, { series: { muerto: { kg: '140', reps: 3 } } }, { mancuernas_max: 22.5 }, { mancuernas_max: 200 }, { otra: 1 },
  { comidas: '3', suplementos: ['creatina', 'cafeina'], forma: 'vegana', agua: '1_2', no_come: 'Pescado' }, { comidas: 3 },
];
let igualesI = 0;
for (const c of casosInicial) if ((await SQLv('cuestionario_inicial_valido', c)) === inicialValido(c)) igualesI++; else console.log('    distinto:', JSON.stringify(c));
check(igualesI === casosInicial.length, `inicial: la base y la app dicen lo mismo en los ${casosInicial.length} casos`);
const casosSalud = [
  null, {}, { familia_cv: 'si', tabaco: 'dejado', alcohol: '1_2' }, { familia_cv: 'quizá' }, { cirugias: [{ que: 'Menisco', anio: 2015 }] }, { cirugias: [{ que: '' }] },
  { cirugias: [{ que: 'Hernia', anio: 1900 }] }, { cirugias: [{ que: 'Hernia', anio: 2015.5 }] }, { lesiones_pasadas: [{ zona: 'rodilla', anio: 2018, paro: true }] },
  { lesiones_pasadas: [{ zona: 'pie' }] }, { tratando: true, tratamiento: 'Fisio dos veces por semana' }, { tratando: 'si' }, { grasa: 18.5, grasa_metodo: 'dexa' },
  { grasa: 80 }, { sin_cinta: true }, { nota: 'x' },
];
let igualesS = 0;
for (const c of casosSalud) if ((await SQLv('cuestionario_salud_extra_valida', c)) === saludExtraValida(c)) igualesS++; else console.log('    distinto:', JSON.stringify(c));
check(igualesS === casosSalud.length, `salud_extra: la base y la app dicen lo mismo en los ${casosSalud.length} casos`);
check(inicialValido(limpiarInicial({ nacimiento: '1990-05-01', sexo: 'h', altura: '172', series: { sentadilla: { kg: '100', reps: '5' } }, dias: ['L', 'Z'], porque: '  Quiero  ' }))
  && saludExtraValida(limpiarSaludExtra({ cirugias: [{ que: 'Menisco', anio: '2015' }, { que: '' }], grasa: '18,5', grasa_metodo: 'dexa', lesiones_pasadas: [{ zona: 'x' }] })),
'lo que limpia la app siempre lo acepta la base');

console.log('\nUn atleta de FBE Equipo rellena el completo');
await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const lucas = await api.crearAtleta({ nombre: 'Lucas Prueba', email: 'lucas@test', nivel: 'intermedio' });
const marta = await api.crearAtleta({ nombre: 'Marta Prueba', email: 'marta@test' });
const codL = await api.crearInvitacion(lucas.id);
const codM = await api.crearInvitacion(marta.id);
const entrar = async (n, cod, consentimiento = true) => {
  await b.auth.registrar(`${n}@test`, `clave-${n}@test`, n);
  await api.canjearCodigo(typeof cod === 'string' ? cod : cod?.codigo || cod);
  await api.darConsentimientos(consentimiento ? undefined : ['privacidad']);
};
await entrar('lucas', codL);
const inicial = { nacimiento: '1990-05-01', sexo: 'h', altura: 180, trabajo: 'sentado', horario: 'turnos', sueno: 'menos_6', estres: 'mucho', entrena_ahora: 'si',
  dias: ['L', 'X', 'V'], hora: 'tarde', series: { sentadilla: { kg: 100, reps: 5 }, banca: { kg: 80, reps: 6 } }, comidas: '4', porque: 'Quiero estar fuerte' };
await api.guardarCuestionario(lucas.id, { objetivos: ['musculo'], experiencia: '1_3', dias_semana: 3, minutos_sesion: 60, lugar: 'gimnasio', material: ['barra', 'rack'], inicial });
await api.guardarCuestionario(lucas.id, { activo: true, enfermedad: false, sintomas: [], otras: [], salud_extra: { familia_cv: 'si', tabaco: 'nunca', cirugias: [{ que: 'Menisco', anio: 2015 }] } });
await api.guardarPeso(lucas.id, hoy, 81.4);
await api.guardarMedidas(lucas.id, hoy, { cintura_cm: 88 });
await api.guardarCuestionario(lucas.id, { lesiones: [], tca: false, inicial: { ...inicial, agua: '1_2' } }, { completar: true });
let c = await api.cuestionario(lucas.id);
check(c.inicial?.altura === 180 && c.inicial.series.sentadilla.kg === 100 && c.inicial.agua === '1_2' && c.salud_extra?.familia_cv === 'si' && c.tca === false && !!c.completado_en,
  'se guarda lo nuevo (lo que no es de salud y lo que sí) y se da por enviado');
check(await falla(() => api.guardarCuestionario(lucas.id, { inicial: { sexo: 'x' } })) == null && (await api.cuestionario(lucas.id)).inicial === null,
  'lo que no vale, la app lo limpia antes de mandarlo (no llega a la base)');
await api.guardarCuestionario(lucas.id, { inicial });
check(/cuestionarios_inicial_valido|violates|viola/i.test((await falla(() => b.update('cuestionarios', { inicial: { sexo: 'x' } }, { eq: { atleta_id: lucas.id } })))?.message || ''),
  'y si llega algo que no vale, la base lo rechaza');

console.log('\nLo de salud, con su consentimiento');
await entrar('marta', codM, false);
check(/consentimiento/.test((await falla(() => api.guardarCuestionario(marta.id, { salud_extra: { tabaco: 'si' } })))?.message || ''), 'sin consentimiento de salud, lo nuevo de salud no se guarda');
const sinSalud = await api.guardarCuestionario(marta.id, { objetivos: ['salud'], inicial: { nacimiento: '1985-01-10', sexo: 'm', altura: 165 } });
check(sinSalud.inicial?.sexo === 'm', 'lo que no es de salud, sí (sin consentimiento)');

console.log('\nEl coach: la ficha inicial');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
await api.revisarCuestionario(c.id);
c = await api.cuestionario(lucas.id);
check(!!c.revisado_en, 'el coach lo marca revisado');
const m = await api.medidasDePartida(lucas.id, c.completado_en);
check(m.peso === 81.4 && m.cintura === 88, 'su peso y su cintura de partida');
const avisos = avisosFicha(c, { hoy }).map((a) => a.texto);
check(avisos.some((t) => /Infarto o muerte súbita/.test(t)) && avisos.includes('Duerme menos de 6 horas') && avisos.includes('Mucho estrés últimamente'), 'avisos arriba: la familia, el sueño y el estrés');
const filas = Object.fromEntries(filasFicha(c, { hoy, peso: m.peso, cintura: m.cintura }));
check(filas['Lo básico'].some(([e, v]) => e === 'Edad' && v === `${edadDe('1990-05-01', hoy)} años`) && filas['Lo básico'].some(([e, v]) => e === 'Peso de partida' && /81,4 kg \(IMC 25,1\)/.test(v))
  && filas['Para programar'].some(([e, v]) => e === 'Días que le vienen bien' && v === 'lunes, miércoles, viernes') && filas['Para programar'].some(([e, v]) => e === 'Sentadilla' && v === '100 kg × 5'),
'filas: edad, peso con su IMC, sus días y sus series');
const sug = plantillasSugeridas(c, { hoy });
check(sug.length >= 2 && sug.length <= 3 && sug.every((x) => x.rutina.dias === 3 && x.porque.length), 'dos o tres plantillas que encajan (de sus 3 días), con su porqué');

console.log('\nSi cambia lo de salud, vuelve a estar por revisar');
await b.auth.entrar('lucas@test', 'clave-lucas@test');
await api.guardarCuestionario(lucas.id, { salud_extra: { familia_cv: 'no', tabaco: 'nunca' } });
check((await api.cuestionario(lucas.id)).revisado_en === null, 'al cambiar lo nuevo de salud, se quita la revisión');
await api.guardarCuestionario(lucas.id, { inicial: { ...inicial, comidas: '3' } });
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
await api.revisarCuestionario(c.id);
await b.auth.entrar('lucas@test', 'clave-lucas@test');
await api.guardarCuestionario(lucas.id, { inicial: { ...inicial, comidas: '5_mas' } });
check(!!(await api.cuestionario(lucas.id)).revisado_en, 'lo que no es de salud no quita la revisión');
const borrado = await api.borrarSaludCuestionario(lucas.id);
check(borrado.salud_extra === null && borrado.activo === null && borrado.inicial?.altura === 180, '«Borrar mis respuestas de salud» borra también lo nuevo de salud (y deja lo demás)');

console.log('\nLo leído de «Entrenar con cabeza»');
await b.insert('conceptos_leidos', [{ atleta_id: lucas.id, concepto: 'marco' }]);
await b.insert('conceptos_leidos', [{ atleta_id: lucas.id, concepto: 'seguro' }]);
check((await b.select('conceptos_leidos', { eq: { atleta_id: lucas.id } })).length === 2, 'el atleta marca dos como leídas');
check(!!(await falla(() => b.insert('conceptos_leidos', [{ atleta_id: marta.id, concepto: 'marco' }]))), 'no puede marcar las de otro');
check(!!(await falla(() => b.insert('conceptos_leidos', [{ atleta_id: lucas.id, concepto: 'Nada Válido' }]))), 'ni un nombre que no vale');
await b.delete('conceptos_leidos', { eq: { atleta_id: lucas.id, concepto: 'seguro' } });
check((await b.select('conceptos_leidos', { eq: { atleta_id: lucas.id } })).length === 1, 'y la puede desmarcar');
await b.auth.entrar('coach@fbe.test', 'contraseña-coach');
check((await b.select('conceptos_leidos', { eq: { atleta_id: lucas.id } })).length === 1, 'el coach ve las que lleva');

console.log('\nLa política');
check(VERSION_LEGAL === '2026-12.56' && VERSION_LEGAL_SIN_119 === '2026-12.50' && await api.equipo119() === true && await api.versionLegal() === '2026-12.56', 'con la 119 (y la 120, la 128 y la 131), la 2026-12.56');

console.log('\nLos pasos y lo que falta');
check(pasosEquipo('1_3').length === 9 && pasosEquipo('ninguna').length === 8 && !pasosEquipo('ninguna').some(([k]) => k === 'fuerza'), 'nueve pasos (ocho sin «Tu fuerza ahora» si nunca ha entrenado)');
check(faltaEquipo('tu', { inicial: { nacimiento: '1990-05-01', sexo: 'h' } }) === 'Pon tu altura en centímetros (por ejemplo, 172).'
  && faltaEquipo('medidas', { salud_extra: {} }, { medidas: { peso: '72,5' } }) === 'Pon tu cintura en centímetros, o marca «No tengo cinta ahora».'
  && faltaEquipo('medidas', { salud_extra: { sin_cinta: true } }, { medidas: { peso: '72,5' } }) === null && faltaEquipo('medidas', {}, { salud: false }) === null,
'obligatorios: fecha de nacimiento, sexo, altura, peso y cintura (o «No tengo cinta ahora»); sin consentimiento, las medidas no');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
