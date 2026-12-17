// Ajustes y seguimiento (17/12/2026, propuesta «claude/propuesta-esencial-siguiente.md», puntos 1-4 y 8-10, aprobados por
// Pelayo a las 15:06 con sus textos por adelantado). La lógica pura y dónde se usa cada pieza.
//   node test/ajustes-seguimiento.test.mjs
import { readFileSync } from 'node:fs';
import { loQueSabe } from '../web/src/logica/sabe-de-ti.js';
import { pruebasEnProgreso, comparar } from '../web/src/logica/esencial-pruebas.js';
import { AVISO_ABRE, NECESITAS } from '../web/src/logica/esencial-respuestas.js';
import { tiposAtleta } from '../web/src/logica/notificaciones.js';
import { trimestreDe, tarjetaLlevas, TITULO_ANTES } from '../web/src/logica/esencial-cerca.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

console.log('\n1 · «Este móvil», en cuatro apartados');
{
  const aj = leer('web/src/ui/Ajustes.jsx');
  const ids = ['grupo-este-movil', 'grupo-apariencia', 'grupo-lectura', 'grupo-en-sesion', 'grupo-privacidad-videos'];
  check(ids.every((id) => aj.includes(`id="${id}"`)), 'cinco grupos: Este móvil (notificaciones y el iPhone) y los cuatro apartados');
  const pos = (s) => aj.indexOf(s);
  check(pos('id="grupo-apariencia"') < pos('id="aj-oled"') && pos('id="aj-oled"') < pos('id="grupo-lectura"'), 'el negro OLED, en Apariencia');
  check(pos('id="grupo-lectura"') < pos('id="aj-contraste"') && pos('id="aj-zurdo"') < pos('id="grupo-en-sesion"'), 'el contraste y el modo zurdo, en Lectura y accesibilidad');
  check(pos('id="grupo-en-sesion"') < pos('id="aj-gimnasio"') && pos('id="aj-teclado"') < pos('id="grupo-privacidad-videos"'), 'el modo gimnasio y el teclado, en Durante la sesión');
  check(pos('id="grupo-privacidad-videos"') < pos('id="aj-peso-cifra"') && pos('id="aj-peso-cifra"') < pos('id="aj-difuminar"'), 'ver los kilos y difuminar la cara, en Privacidad y vídeos');
  check(['aj-oled', 'aj-calida', 'aj-temporada', 'aj-contraste', 'aj-daltonismo', 'aj-zurdo', 'aj-gimnasio', 'aj-sesion-noche', 'aj-pantalla', 'aj-teclado', 'aj-peso-cifra', 'aj-difuminar']
    .every((id) => (aj.match(new RegExp(`id="${id}"`, 'g')) || []).length === 1), 'cada ajuste, una sola vez y con su id de siempre (el buscador y los enlaces llegan igual)');
  // (una línea por opción: ninguna ayuda de los cuatro apartados pasa de 90 letras)
  const bloque = aj.slice(pos('id="grupo-apariencia"'), pos('{sonido && <HojaSonido'));
  const ayudas = [...bloque.matchAll(/ayuda="([^"]+)"/g)].map((m) => m[1]);
  check(ayudas.length >= 10 && ayudas.every((t) => t.length <= 90), `las explicaciones, cortas (${ayudas.length}; la más larga, ${Math.max(...ayudas.map((t) => t.length))} letras)`);
  check(/Durante la sesión/.test(aj) && /!coach && \(\s*<GrupoIos titulo="Durante la sesión"/.test(aj), 'el coach no ve Durante la sesión ni Privacidad y vídeos');
}

console.log('\n2 · Un solo sitio para el Apple Watch');
{
  const r = leer('web/src/ui/atleta/Reloj.jsx');
  check(/if \(esApp\(\) && !r\.activo\) return null;/.test(r), 'en la app, el atajo de antes solo a quien ya lo tiene conectado');
  check(/Tu iPhone y tu reloj/.test(leer('web/src/ui/Ajustes.jsx')), 'y en la app, «Tu iPhone y tu reloj» (la app del Apple Watch)');
}

console.log('\n3 · «Tu suscripción», en Cuenta, y dos detalles');
{
  const pf = leer('web/src/ui/atleta/Perfil.jsx');
  check(/titulo="Tu suscripción"/.test(pf) && pf.indexOf('titulo="Tu suscripción"') < pf.indexOf('titulo="Política de privacidad"'), '«Tu suscripción», arriba de Cuenta');
  check(/HojaSuscripcion = perezoso\(\(\) => import\('\.\/EsencialAyuda\.jsx'\), 'HojaBaja'/.test(pf), 'abre la misma hoja que «¿Qué necesitas?»');
  check(/!x\.directo_en/.test(pf), 'los directos no salen en «Guías y recursos» de FBE Esencial');
  const n = leer('web/src/ui/Notificaciones.jsx');
  const corto = (nombre) => { const w = nombre.split(' '); return (/^tus?$/i.test(w[0]) && w[1] ? w[1] : w[0]).toLowerCase(); };
  const palabras = tiposAtleta(true).map(([, x]) => corto(x));
  check(/\^tus\?\$/.test(n) && palabras.includes('cuestionario') && !palabras.includes('tu'), `el resumen de las notificaciones dice «cuestionario», no «tu» (${palabras.join(', ')})`);
}

console.log('\n4 · «Lo que la app sabe de ti»');
{
  const c = { experiencia: 'menos_1', dias_semana: 3, minutos_sesion: 45, lugar: 'gimnasio', material: ['barra', 'mancuernas'], objetivos: ['musculo', 'salud'],
    gustos: { prioridad: 'gluteo', otro: 'correr', mayor: 'no' } };
  const s = loQueSabe(c);
  check(s.map((x) => x.id).join() === 'rutina,semana,nada', 'tres apartados: para elegir tu rutina, para cada semana y lo que no cambia tu plan');
  const r = Object.fromEntries(s[0].datos.map((d) => [d.id, d]));
  check(r.experiencia.v === 'Menos de un año' && r.dias.v === '3 días' && r.minutos.v === '45 minutos', 'con sus respuestas: experiencia, días y tiempo');
  check(r.lugar.v === 'Gimnasio completo: barra y discos y mancuernas' && r.objetivo.v === 'Ganar músculo · Salud y bienestar', `dónde y con qué, y su objetivo (${r.lugar.v} · ${r.objetivo.v})`);
  check(r.prioridad.v === 'Glúteo y pierna' && r.otro.v === 'Corro' && r.mayor.v === 'No', 'y «Tus gustos»');
  const vacio = loQueSabe({});
  check(vacio[0].datos.every((d) => d.v === null), 'sin cuestionario, sin valores (la hoja dice «Sin contestar»)');
  check(s.every((x) => x.datos.every((d) => d.t && d.cambia && d.cambia.length <= 230)), 'cada dato con lo que cambia, en una o dos frases');
  // (cada botón lleva a una hoja que existe en «¿Qué necesitas?»)
  const tipos = new Set(['dias', 'sitio', 'viaje', 'temporada', 'ejercicios', 'rutina', 'molestia']);
  const claves = [...s.flatMap((x) => x.datos.map((d) => d.ir)), ...s.map((x) => x.ir)].filter(Boolean);
  check(claves.length >= 6 && claves.every((k) => /^[a-z_]{2,20}$/.test(k) && tipos.has(AVISO_ABRE[k])), `cada «Cambiar» abre su hoja (${claves.join(', ')})`);
  const nec = new Set(NECESITAS.map(([id]) => id));
  check(['dias', 'sitio', 'viaje', 'temporada', 'rutina'].every((k) => nec.has(k)), 'y son las de «¿Qué necesitas?»');
  // (nada que la app no haga: lo que evitas no cambia la rutina de FBE Esencial; mayor de 60, como mucho cuatro días)
  check(/No quita ejercicios de tu rutina/.test(s[2].datos.find((d) => d.id === 'evitar').cambia), 'lo que prefieres evitar, honesto: no quita ejercicios');
  check(/nunca más de cuatro días/.test(r.mayor.cambia) && /como mucho 4/.test(r.dias.cambia), 'con 60 o más y con poca experiencia, como mucho cuatro días (como recomendar())');
  const cat = leer('web/src/logica/esencial-catalogo.js');
  check(/export const DIAS_MAYORES = 4;/.test(cat) && /const tope = nEfectivo <= 1 \? 4/.test(cat), 'y eso es lo que hace el catálogo');
  const pf = leer('web/src/ui/atleta/Perfil.jsx');
  check(/titulo="Lo que la app sabe de ti"/.test(pf) && /suyo && conEntrenamiento\(atleta\) && <FilaIos icono="perfil" titulo="Lo que la app sabe de ti"/.test(pf), 'en Perfil → Tu plan, solo en FBE Esencial');
}

console.log('\n8 · Tus pruebas, en Progreso');
{
  const filas = [
    { prueba: 'silla', fecha: '2026-09-01', valor: 11, edad: 62, sexo: 'mujer', creado_en: '2026-09-01T10:00:00Z' },
    { prueba: 'silla', fecha: '2026-11-24', valor: 13, edad: 62, sexo: 'mujer', creado_en: '2026-11-24T10:00:00Z' },
    { prueba: 'silla', fecha: '2026-11-24', valor: 14, edad: 62, sexo: 'mujer', creado_en: '2026-11-24T10:05:00Z' },
    { prueba: 'cintura', fecha: '2026-09-01', valor: 0.55, detalle: { cintura: 90, altura: 164 }, creado_en: '2026-09-01T10:00:00Z' },
    { prueba: 'cintura', fecha: '2026-11-24', valor: 0.53, detalle: { cintura: 87, altura: 164 }, creado_en: '2026-11-24T10:00:00Z' },
    { prueba: 'equilibrio', fecha: '2026-11-24', valor: 10, detalle: { intentos: [10] }, edad: 62, creado_en: '2026-11-24T10:00:00Z' },
    { prueba: 'otra', fecha: '2026-11-24', valor: 3 }, { prueba: 'silla', fecha: 'ayer', valor: 3 },
  ];
  const xs = pruebasEnProgreso(filas);
  check(xs.map((x) => x.prueba).join() === 'silla,equilibrio,cintura', 'en el orden de siempre, solo las que ha hecho (y sin filas raras)');
  const silla = xs[0];
  check(silla.serie.length === 2 && silla.serie[1].valor === 14, 'una vez por día: la última de ese día');
  check(silla.c === 'mejor' && silla.texto === '11 veces al empezar · 14 veces ahora', `de la primera a la última (${silla.texto})`);
  check(silla.resultado?.zona && /normal|encima/.test(silla.resultado.titulo), 'con el resultado de la última (sus cortes de la web)');
  check(xs[2].c === 'mejor' && comparar('cintura', { valor: 0.53 }, { valor: 0.55 }) === 'mejor', 'en la cintura/altura, bajar es mejorar');
  check(xs[1].serie.length === 1 && xs[1].c === null && xs[1].texto === '10 s', 'con una sola vez, sin comparación');
  check(pruebasEnProgreso([]).length === 0 && pruebasEnProgreso(null).length === 0, 'sin pruebas, nada');
  const pr = leer('web/src/ui/atleta/Progreso.jsx');
  check(/PruebasProgreso = perezoso\(\(\) => import\('\.\/EsencialPruebas\.jsx'\)/.test(pr) && /<Grupo g="cuerpo">[\s\S]{0,200}<PruebasProgreso \/>/.test(pr), 'en Progreso → Cuerpo, en su trozo');
  const ep = leer('web/src/ui/atleta/EsencialPruebas.jsx');
  check(/Los resultados no cambian tu plan\./.test(ep.slice(ep.indexOf('export function PruebasProgreso'))), 'y dice que los resultados no cambian el plan');
}

console.log('\n7 · Tu semana base, también en Progreso');
{
  const sb = leer('web/src/ui/SemanaBase.jsx');
  check(/export function SemanaBaseProgreso\(/.test(sb) && /useSemanaBase\(\{ atletaId: atleta\?\.id, salud \}\)/.test(sb.slice(sb.indexOf('export function SemanaBaseProgreso'))), 'la de esta semana (fuerza, cardio, caminar y movilidad)');
  check(/apuntarProtocolo\('seccion:movimiento'\); irA\?\.\('protocolos'\)/.test(sb.slice(sb.indexOf('export function SemanaBaseProgreso'))), 'con su enlace a Movimiento para completarla');
  const pr = leer('web/src/ui/atleta/Progreso.jsx');
  check(/SemanaBaseProgreso = perezoso\(\(\) => import\('\.\.\/SemanaBase\.jsx'\)/.test(pr) && /<Grupo g="resumen">[\s\S]*<SemanaBaseProgreso irA=\{irA\} salud=\{salud\} \/>[\s\S]*<\/Grupo>\s*<Grupo g="logros">/.test(pr), 'en Progreso → Resumen, en su trozo');
  const lb = leer('web/src/logica/semana-base.js');
  check(/CARDIO_META = 150/.test(lb) && /edad >= 60 \? \[6000, 8000\] : \[8000, 10000\]/.test(lb), 'con las cifras de siempre (OMS 2020 y Paluch 2022)');
}

console.log('\n9 · Tu primer mes y tus 12 semanas, en una imagen');
{
  const t = trimestreDe({ filas: [
    { nombre: 'Prensa de piernas', antes: { kg: 60 }, ahora: { kg: 85 } },
    { nombre: 'Jalón al pecho', antes: { kg: 35 }, ahora: { kg: 42.5 } },
    { nombre: 'Press de pecho en máquina', antes: { kg: 30 }, ahora: { kg: 30 } },
    { nombre: 'Remo en máquina', antes: { kg: 30 }, ahora: { kg: 40 } },
    { nombre: 'Plancha abdominal', por_tiempo: true, antes: { max: 30 }, ahora: { max: 50 } },
  ], sesiones: 24, semanas: 12, cuerpo: { peso: { antes: 80, ahora: 78 } } });
  const c = tarjetaLlevas(t);
  check(c.titulo === 'Mis 12 semanas' && c.cifras[0][0] === 24 && c.cifras[1][0] === 12, `el título y sus dos cifras (${c.titulo}: ${c.cifras.map(([v, k]) => `${v} ${k}`).join(', ')})`);
  check(c.lineas.length === 3 && c.lineas[0].nombre === 'Prensa de piernas' && c.lineas[0].texto === '+25 kg' && c.lineas[1].texto === '+20 s', `los tres que más han subido (${c.lineas.map((l) => `${l.nombre} ${l.texto}`).join(' · ')})`);
  check(c.lineas[0].detalle === 'de 60 a 85 kg', 'con de cuánto a cuánto');
  check(c.suben === 4 && c.de === 5, 'y en cuántos ha subido');
  check(!JSON.stringify(c).includes('78') && !/peso|cintura/i.test(JSON.stringify(c)), 'nunca el peso corporal ni la cintura');
  check(tarjetaLlevas(t, { tipo: 'mes' }).titulo === 'Mi primer mes' && tarjetaLlevas({ ...t, semanas: 5 }).titulo === 'Mis 5 semanas', 'el primer mes y lo que lleve');
  check(tarjetaLlevas({ ...t, sesiones: 0 }) === null && tarjetaLlevas(null) === null, 'sin sesiones, nada que compartir');
  const ec = leer('web/src/ui/atleta/EsencialCerca.jsx');
  check(/tarjetaLlevas\(t\) && \(/.test(ec) && /import\('\.\/TarjetaLlevas\.js'\)\.then\(\(m\) => m\.dibujarLlevas\(c\)\)/.test(ec) && /titulo === TITULO_ANTES\.mes \? 'mes'/.test(ec), 'en la hoja de «Tu primer mes» y «Tu trimestre», con su dibujo al pulsar');
  const tl = leer('web/src/ui/atleta/TarjetaLlevas.js');
  check(/W = 1080, H = 1350/.test(tl) && !/peso|cintura/.test(tl.replace(/^\/\/.*$/gm, '')), 'la imagen: 1080 × 1350 y sin peso ni cintura');
  check(TITULO_ANTES.mes === 'Tu primer mes', 'y reconoce «Tu primer mes»');
}

console.log('\n10 · Perfil y Progreso, sin repetirse (FBE Esencial)');
{
  const ps = leer('web/src/ui/atleta/PerfilSocial.jsx');
  check(/\{!suyo && <CifrasPerfil/.test(ps) && /\{!suyo && <SemanasPerfil/.test(ps) && /\{!suyo && \(\s*<section class="seccion perfil-sec" aria-labelledby="perfil-constancia-t">/.test(ps), 'sus cifras, sus 12 semanas y su constancia, solo en Progreso');
  check(/\{!suyo && <DescansoPasos/.test(ps) && /<SaludProgreso \/>/.test(leer('web/src/ui/atleta/Progreso.jsx')), 'su descanso y sus pasos de Salud, en Progreso → Cuerpo');
  check(/Tus cifras, tus semanas y tu constancia/.test(ps) && /irA\('progreso'\)/.test(ps), 'y el camino hasta allí');
}

console.log('\nEstilos');
{
  const css = leer('web/src/seguimiento.css');
  const reglas = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}@]+\{[^{}]*\}/g) || [];
  check(reglas.length > 10 && reglas.every((r) => /:not\(#ex#ex#ex#ex#ex#ex#ex#ex#ex#ex#ex\)/.test(r)), 'cada regla con su especificidad propia (no empata con las del coach)');
  check(/^[\x00-\x7F]*$/.test(css), 'solo ASCII');
  check(/import '\.\/seguimiento\.css';/.test(leer('web/src/main.jsx')), 'y se carga');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
