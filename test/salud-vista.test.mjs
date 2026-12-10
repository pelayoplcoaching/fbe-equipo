// (salud 1) Lo que se enseña de Salud del iPhone (logica/salud-vista.js) y las piezas nuevas de ui/salud-nativa.js:
// la media y la banda, «Cómo llegas hoy», las series con huecos, por semanas y por meses, 60 días en dos envíos, la pausa,
// de dónde llega cada dato, «Apuntar cada sesión al terminar» y el peso a Salud.
import { readFileSync } from 'node:fs';
import {
  DATOS_SALUD, FC_SUBE, HRV_BAJA, SUENO_VERDE, SUENO_AMBAR, cifraSalud, lecturaSalud, serieDias, ultimoDato, baseSalud,
  estadoFrente, comoLlegasHoy, fraseHrvPulso, porSemanas, porMeses, queLlega, puntosMini, mediasInforme,
} from '../web/src/logica/salud-vista.js';
import { UMBRALES_PROGRESO } from '../web/src/logica/progreso-revision.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const sumar = (iso, d) => { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };

console.log('Los umbrales, los de la revisión semanal del coach');
check(FC_SUBE === UMBRALES_PROGRESO.fcSube && HRV_BAJA === UMBRALES_PROGRESO.hrvBaja && SUENO_VERDE === UMBRALES_PROGRESO.suenoVerde && SUENO_AMBAR === UMBRALES_PROGRESO.suenoAmbar,
  'el pulso (+5 lpm), la HRV (−15 %) y las horas de sueño (7 y 6) son los mismos que usa la revisión');
check(DATOS_SALUD.map((d) => d.k).join() === 'sueno_min,pasos,fc_reposo,hrv' && DATOS_SALUD.every((d) => ['sueno', 'pasos', 'pulso', 'hrv'].includes(d.color)), 'los cuatro datos, cada uno con su color');

console.log('Cómo se ve y cómo se lee');
check(cifraSalud('sueno_min', 452) === '7 h 32 min' && cifraSalud('pasos', 8432) === '8.432' && cifraSalud('fc_reposo', 54.4) === '54' && cifraSalud('hrv', null) === '—', 'cifras: 7 h 32 min, 8.432, 54 y «—» sin dato');
check(lecturaSalud('sueno_min', 452) === '7 horas y 32 minutos' && lecturaSalud('sueno_min', 60) === '1 hora' && lecturaSalud('fc_reposo', 54) === '54 pulsaciones por minuto' && lecturaSalud('hrv', 45) === '45 milisegundos',
  'VoiceOver lo lee entero: «7 horas y 32 minutos», «54 pulsaciones por minuto»');

console.log('Las series, con huecos');
const hoy = '2026-12-10';
const dias = [];
for (let i = 0; i < 40; i++) {
  const f = sumar(hoy, -i);
  if (i === 3) continue;   // un día sin nada
  dias.push({ fecha: f, pasos: 8000 + (i % 5) * 300, sueno_min: 420 + (i % 3) * 20, fc_reposo: 55 + (i % 2), hrv: i === 0 ? null : 50 + (i % 4) });
}
const s7 = serieDias(dias, 'pasos', hoy, 7);
check(s7.length === 7 && s7[0].fecha === sumar(hoy, -6) && s7[6].fecha === hoy && s7[3].v === null && s7[6].v === 8000, 'siete días, del más antiguo a hoy, y el que falta es un hueco (null), no un cero');
const pts = puntosMini(s7);
check(pts[3] === null && pts.filter(Boolean).length === 6 && pts.every((p) => !p || (p[0] >= 0 && p[0] <= 100 && p[1] >= 0 && p[1] <= 100)), 'la minigráfica corta la línea en el hueco');
check(ultimoDato(dias, 'hrv', hoy)?.cual === 'ayer' && ultimoDato(dias, 'pasos', hoy)?.cual === 'hoy' && ultimoDato([], 'pasos', hoy) === null, 'si el dato de hoy aún no ha llegado (la HRV), se usa el de ayer y lo dice');

console.log('La media y la banda (las 4 semanas anteriores, sin el día)');
const b = baseSalud(dias, 'fc_reposo', hoy);
check(b && b.n >= 20 && Math.abs(b.media - 55.5) < 0.2 && Math.abs(b.alto - b.media - FC_SUBE) < 1e-9, 'el pulso: su media y ±5 lpm');
const bh = baseSalud(dias, 'hrv', hoy);
check(bh && Math.abs(bh.bajo - bh.media * 0.85) < 1e-9, 'la HRV: ±15 % de su media');
check(baseSalud(dias.slice(0, 5), 'pasos', hoy) === null, 'con menos de 7 días con dato, no hay media');
check(estadoFrente('fc_reposo', 61, { media: 55 }) === 'alto' && estadoFrente('fc_reposo', 59, { media: 55 }) === 'media' && estadoFrente('fc_reposo', 49, { media: 55 }) === 'bajo', 'el pulso: 6 lpm por encima, «alto»; 4, en su media');
check(estadoFrente('hrv', 42, { media: 50 }) === 'bajo' && estadoFrente('hrv', 45, { media: 50 }) === 'media' && estadoFrente('hrv', 58, { media: 50 }) === 'alto', 'la HRV: un 16 % por debajo, «bajo»; un 10 %, en su media');

console.log('«Cómo llegas hoy»');
const ll = comoLlegasHoy(dias, hoy);
check(ll.sueno?.estado === 'bien' && ll.hrv?.cual === 'ayer' && ['media', 'alto', 'bajo'].includes(ll.fc?.estado), 'sueño de anoche con las horas de siempre, la HRV de ayer y el pulso frente a su media');
check(fraseHrvPulso({ estado: 'bajo' }, { estado: 'alto' })?.texto.includes('por debajo de tu media y tu pulso en reposo, por encima') && fraseHrvPulso({ estado: 'bajo' }, null).nivel === 'regular',
  'HRV baja y pulso alto: lo dice, y que se lo cuente a su coach si se nota cansado');
check(fraseHrvPulso({ estado: 'media' }, { estado: 'media' })?.texto === 'Tu HRV y tu pulso en reposo están en tu media.' && fraseHrvPulso(null, null) === null, 'en su media: lo dice; sin datos, nada');
check(!/sube|baja la carga|no entrenes|descansa hoy/i.test(JSON.stringify([fraseHrvPulso({ estado: 'bajo' }, { estado: 'alto' }), fraseHrvPulso({ estado: 'alto' }, { estado: 'bajo' })])), 'nunca dice que cambie la sesión (en FBE Equipo solo informa)');

console.log('Por semanas, por meses, qué llega y el informe');
const ps = porSemanas(dias, 'pasos', hoy, 4);
check(ps.length === 4 && ps[3].lunes === '2026-12-07' && ps.every((x) => x.v > 0), 'cuatro semanas, de lunes a domingo, la última la de hoy');
const pm = porMeses(dias, 'sueno_min', hoy, 3);
check(pm.map((x) => x.mes).join() === '2026-10,2026-11,2026-12' && pm[0].v === null && pm[1].v > 0 && pm[2].dias >= 9, 'tres meses naturales (el que no tiene datos, como hueco)');
const ql = queLlega(dias, hoy);
check(ql.length === 4 && ql.find((x) => x.k === 'hrv').dias === 5 && ql.find((x) => x.k === 'pasos').dias === 6, 'qué ha llegado en los 7 últimos días, dato a dato');
const mi = mediasInforme(dias, sumar(hoy, -13), hoy);
check(mi.pasos?.dias === 13 && mi.hrv?.dias === 12 && mi.fc_reposo?.media > 54, 'el informe para el médico: la media de cada dato y cuántos días han llegado');

console.log('Salud desde la app: 60 días, la pausa, el origen, apuntar solo y el peso');
{
  const almacen = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: (k) => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k) } });
  const http = [], escritos = [], permisos = [];
  const dia = (f, extra = {}) => ({ startDate: `${f}T00:00:00+01:00`, endDate: `${f}T23:59:59+01:00`, ...extra });
  const hoyL = new Date(); const ff = (i) => { const d = new Date(hoyL); d.setDate(d.getDate() - i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const Health = {
    isAvailable: async () => ({ available: true }),
    requestAuthorization: async (o) => { permisos.push(o); },
    queryAggregated: async (o) => ({ samples: Array.from({ length: 45 }, (_, i) => dia(ff(i), { value: o.dataType === 'steps' ? 7000 + i : 54 })) }),
    readSamples: async (o) => ({ samples: o.dataType === 'heartRateVariability' ? [{ startDate: `${ff(1)}T07:00:00+01:00`, value: 48, sourceName: 'Apple Watch de Ana' }]
      : o.dataType === 'sleep' ? [{ startDate: `${ff(1)}T23:30:00+01:00`, endDate: `${ff(0)}T07:00:00+01:00`, sleepState: 'asleepCore', sourceName: 'Apple Watch de Ana' }]
        : [{ startDate: `${ff(0)}T10:00:00+01:00`, value: 1, sourceName: o.dataType === 'steps' ? 'iPhone de Ana' : 'Apple Watch de Ana' }] }),
    saveSample: async (o) => { escritos.push(o); },
  };
  const FbeSalud = { pedirPermisos: async () => ({ ok: true }), guardarEntreno: async (o) => ({ ok: true, o }) };
  const CapacitorHttp = { request: async (o) => { http.push(o); return { status: 200, data: { ok: true } }; } };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { Health, FbeSalud, CapacitorHttp } };
  const sn = await import('../web/src/ui/salud-nativa.js');
  const api = { urlIntegraciones: () => 'https://x.supabase.co', crearIntegracion: async () => 'b'.repeat(64) };
  const r = await sn.conectarSaludNativa(api, 'a1');
  check(r.dias === 45 && http.length === 2 && http[0].data.dias.length === 30 && http[1].data.dias.length === 15, 'al conectar, hasta 60 días, de 30 en 30 (la función acepta 31 por envío)');
  const fu = sn.fuentesSalud('a1');
  check(fu.pasos?.[0] === 'iPhone de Ana' && fu.hrv?.[0] === 'Apple Watch de Ana' && fu.sueno_min?.[0] === 'Apple Watch de Ana', 'de dónde llega cada dato, apuntado en este móvil');
  check(!JSON.stringify(http.map((x) => x.data)).includes('Ana'), 'y el origen no se manda (se queda en el móvil)');
  sn.pausarSalud('a1', true);
  const luego = new Date(Date.now() + 3 * 3600000);
  check(sn.saludEnPausa('a1') && (await sn.sincronizarSiToca(api, 'a1', luego))?.pausa === true && http.length === 2, 'en pausa, al abrir la app no se manda nada');
  check((await sn.sincronizarSaludNativa(api, 'a1', { forzar: true }))?.dias > 0 && http.length > 2, '«Mandar ahora» sí manda (a propósito)');
  sn.pausarSalud('a1', false);
  check(!sn.saludEnPausa('a1'), 'y se reanuda');
  check(!sn.apuntarSolo('a1'), '«Apuntar cada sesión al terminar», apagado de serie');
  sn.ponerApuntarSolo('a1', true);
  check(sn.apuntarSolo('a1') && !sn.apuntarSolo('a2'), 'encendido para esta cuenta y no para otra');
  check(await sn.pesoASalud('a1', '2026-12-10', 72.46) === true && escritos[0]?.dataType === 'weight' && escritos[0].value === 72.5 && escritos[0].unit === 'kilogram' && permisos.some((p) => p.write?.includes('weight')),
    'el peso que apunta va a Salud (pidiendo permiso para apuntar el peso), redondeado a 0,1 kg');
  check(await sn.pesoASalud('a1', '2026-12-10', 72.2) === false && escritos.length === 1, 'una vez por día: si lo corrige ese día, no se apunta otra vez');
  check(await sn.pesoASalud('a2', '2026-12-11', 70) === false && escritos.length === 1, 'y nunca para otra cuenta (sin Salud conectada en este móvil)');
}

console.log('Dónde sale todo');
{
  const src = (f) => readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');
  const app = src('ui/atleta/SaludApp.jsx');
  check(/queLlega\(/.test(app) && /Pausar el envío/.test(app) && /Tu coach ve lo mismo que tú/.test(app) && /Apuntar cada sesión al terminar/.test(app) && /EXPLICA_SALUD/.test(app), 'la hoja de Salud: qué llega, lo que ve su coach, pausar, apuntar solo y qué es cada dato');
  check(/MedidorLuna/.test(src('ui/atleta/Conocerte.jsx')) && /comoLlegasHoy/.test(src('ui/atleta/Conocerte.jsx')), '«Cómo llegas hoy», con sus medidores, en la portada de la sesión');
  check(/<SaludProgreso \/>/.test(src('ui/atleta/Progreso.jsx')), 'su Salud, en Progreso › Cuerpo');
  check(/<InformeSalud /.test(src('ui/atleta/Respeto.jsx')) && /TarjetaSalud/.test(src('ui/coach/Integraciones.jsx')) && /<DesdeSalud /.test(src('ui/atleta/Checkin.jsx')), 'el informe, la ficha del coach y el check-in, con sus tarjetas y minigráficas');
  check(/fbe-pasos-destello/.test(src('ui/atleta/Diales.jsx')), 'el dial de pasos, con su destello una vez al día');
  check(/'fbe-peso'/.test(src('datos/api.js')) && /pesoASalud/.test(src('ui/App.jsx')), 'el peso que se guarda avisa, y la app de iPhone lo pasa a Salud');
  const css = src('salud.css');
  check(!/infinite/.test(css) && /prefers-reduced-motion: no-preference/.test(css), 'nada se mueve sin parar; lo que entra una vez, solo sin «reducir movimiento»');
  check(!/\[data-sc/.test(css) && /scSalud/.test(src('ui/salud-graficas.jsx')), 'el color de cada dato va en el elemento (sin reglas generales que obliguen a dejar estilos en el común)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
