// (21/12/2026) Lo de alto nivel, primera tanda (doc del proyecto «claude/propuesta-alto-nivel-fable.md»): «Busca en lo que te
// escriben» (3), las notas de voz marcadas (4), dictar varias series seguidas (5) y las semanas de descarga y las pausas en
// las gráficas (28). Uso: node test/alto-nivel-1.test.mjs
import { readFileSync } from 'node:fs';
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const B = await import('../web/src/logica/busca-atletas.js');
const S = await import('../web/src/logica/ia-serie.js');
const Vi = await import('../web/src/logica/visual.js');
const HOY = '2026-12-21';

console.log('Busca en lo que te escriben: la pregunta');
{
  const r = B.leerBusqueda('¿Quién me habló de la rodilla este mes?', HOY);
  check(r.zona === 'rodilla' && !r.palabras.length && !r.tema && r.pregunta && r.desde === '2026-12-01' && r.hasta === HOY, 'zona y periodo («este mes»), sin palabras de más');
  const d = B.leerBusqueda('a quién le duele el hombro', HOY);
  check(d.zona === 'hombro' && d.tema === 'dolor' && !d.palabras.length && !d.periodo && d.desde === '2026-09-23', 'tema (dolor) y zona; sin periodo, los tres últimos meses');
  const v = B.leerBusqueda('¿Quién se va de viaje la semana pasada?', HOY);
  check(v.tema === 'viaje' && !v.palabras.length && v.desde === '2026-12-14' && v.hasta === '2026-12-20', '«de viaje la semana pasada»');
  const s = B.leerBusqueda('quién duerme mal', HOY);
  check(s.tema === 'sueno' && !s.palabras.length, '«quién duerme mal»: el tema, no la palabra «mal»');
  const c = B.leerBusqueda('¿quién me preguntó por la creatina en noviembre?', HOY);
  check(c.palabras.join() === 'creatina' && c.desde === '2026-11-01' && c.hasta === '2026-11-30', 'las demás palabras se buscan tal cual («creatina»)');
  check(B.leerBusqueda('quién me ha escrito', HOY) === null, 'sin nada que buscar, nada (no devuelve a todos)');
  const w = B.leerBusqueda('rodilla', HOY);
  check(!w.pregunta && w.zona === 'rodilla' && !B.esPreguntaDeAtletas('rodilla') && B.esPreguntaDeAtletas('¿Qué atletas van de viaje?') && !B.esPreguntaDeAtletas('quiero ver a Ana'), 'una palabra suelta es una búsqueda, no una pregunta');
  check(B.textoBusqueda(r) === 'rodilla · este mes' && B.textoBusqueda(d) === 'hombro · dolor o molestias · en los últimos 3 meses', 'dice lo que ha entendido');
}
console.log('\nLo que se encuentra');
{
  const b = B.leerBusqueda('a quién le duele la rodilla', HOY);
  const filas = [
    { id: 1, tipo: 'mensaje', atleta_id: 'ana', texto: 'La rodilla va mejor, hoy sentadilla sin problema', en: '2026-12-20T10:00:00Z' },
    { id: 2, tipo: 'sesion', atleta_id: 'leo', texto: 'Me duele la rodilla al bajar', en: '2026-12-10', sesion: 'Pierna A' },
    { id: 3, tipo: 'molestia', atleta_id: 'eva', texto: 'al correr cuesta abajo', zona: 'Rodilla', en: '2026-12-14' },
    { id: 4, tipo: 'mensaje', atleta_id: 'eva', texto: 'Hoy hombro perfecto', en: '2026-12-20T10:00:00Z' },
    { id: 5, tipo: 'voz', atleta_id: 'leo', texto: 'otra vez molestias en las rodillas', en: '2026-12-18T10:00:00Z' },
  ];
  const g = B.quienLoDice(filas, b);
  check(g.map((x) => x.atleta_id).join() === 'leo,eva,ana' && g[0].veces === 2 && g[0].filas[0].id === 5, 'por atleta: antes quien dice que le duele, y de lo más reciente a lo más antiguo');
  check(g[1].filas[0].id === 3 && !g.some((x) => x.filas.some((f) => f.id === 4)), 'las molestias cuentan por su zona; lo demás, fuera');
  check(B.dondeLoDice(filas[1]) === 'En la nota de «Pierna A»' && B.dondeLoDice(filas[4]) === 'En una nota de voz', 'dice dónde lo ha escrito');
  const p = B.leerBusqueda('quién tiene dudas con la creatina', HOY);
  check(p.palabras.join() === 'dudas,creatina' && B.loDice('Una duda: ¿la creatina con agua?', p) === 1 && B.loDice('La creatina va bien', p) === 0, '«dudas» encuentra «duda»; tienen que salir todas las palabras');
  const largo = `${'Hoy todo normal en el trabajo y en casa. '.repeat(6)}Al final me molestó la rodilla en la prensa y paré. ${'Mañana descanso. '.repeat(6)}`;
  const e = B.extracto(largo, b);
  check(e.length <= 143 && /rodilla/.test(e) && e.startsWith('…') && e.endsWith('…') && B.extracto('corto', b) === 'corto', 'un trozo alrededor de lo encontrado');
  check(B.loDice('Ya no me duele la rodilla', b) === 1, '«ya no me duele» no cuenta como dolor (sale, pero después)');
}
console.log('\nVarias series dictadas');
{
  const t = (x, o) => S.leerSeries(x, o).map((r) => `${r.reps}${r.kg != null ? `x${r.kg}` : ''}${r.rpe != null ? `@${r.rpe}` : ''}`).join(' ');
  const casos = [
    ['8 con 100, 8 con 100 y 7 con 100', '8x100 8x100 7x100'],
    ['ocho con cien ocho con cien siete con cien', '8x100 8x100 7x100'],
    ['8, 8 y 7 con 100', '8x100 8x100 7x100'],
    ['ocho, ocho y siete con cien, esfuerzo nueve', '8x100 8x100 7x100@9'],
    ['8 con 100, 8 y 7', '8x100 8x100 7x100'],
    ['tres series de diez con cuarenta kilos', '10x40 10x40 10x40'],
    ['100 kilos por 8, 95 kilos por 8', '8x100 8x95'],
    ['8 con 100 esfuerzo 8, 7 con 100 esfuerzo 9', '8x100@8 7x100@9'],
    ['8 con 82,5 y 7 con 82,5', '8x82.5 7x82.5'],
    ['la primera 8 con 100 la segunda 8 con 100 la tercera 6 con 100 al fallo', '8x100 8x100 6x100@10'],
    ['4 series de 8 con 60, 60, 62,5 y 65', '8x60 8x60 8x62.5 8x65'],
    ['10, 10 y 8', '10 10 8'],
  ];
  for (const [d, r] of casos) check(t(d) === r, `«${d}» → ${r}${t(d) === r ? '' : ` (sale ${t(d)})`}`);
  check(t('30, 30 y 25 segundos', { porTiempo: true }) === '30 30 25', 'por tiempo: «30, 30 y 25 segundos»');
  check(t('cien por cinco, tres series') === '5x100 5x100 5x100' && t('cinco con cien en las tres series') === '5x100 5x100 5x100' && t('cien por cinco, 3 series iguales') === t('tres series de cien por cinco') && t('me faltan tres series') === '', 'y dicho al revés: «cien por cinco, tres series»');
  check(['ocho con cien, me sobraba una', 'ocho, no, siete con cien', '8 con 100 no 7 con 100', '6 con 60, me sobraban dos', 'ochenta y dos y medio por ocho', '3 series de 8 con 60 y 65', 'hola qué tal', ''].every((x) => S.leerSeries(x).length === 0), 'una sola serie, una corrección o algo que no cuadra: ninguna lista (y nada inventado)');
  check(S.numerosEnCifras('ciento ocho') === '108' && S.numerosEnCifras('cien ocho') === '100 8' && S.numerosEnCifras('cien y medio') === '100.5', '«ciento ocho» es 108; «cien ocho» son dos cifras');
  check(S.leerSerie('ocho con cien').kg === 100 && S.leerSerie('100 kilos, 8 repeticiones, esfuerzo 9').rpe === 9, 'la de una sola serie, como siempre');
}
console.log('\nLas gráficas');
{
  const n = Vi.notasGrafica({ descargas: ['2026-11-02', '2026-06-01', '2026-11-02'], pausas: [{ desde: '2026-11-20', hasta: null }, { desde: '2026-01-01', hasta: '2026-01-10' }] }, '2026-10-05', '2026-12-14');
  check(n.length === 2 && n[0].tipo === 'descarga' && n[0].hasta === '2026-11-08' && n[1].tipo === 'pausa' && n[1].hasta === '2026-12-14', 'las descargas y las pausas del rango (una sin acabar llega hasta el final)');
  check(Vi.textoNotas(n) === '1 semana de descarga y 1 pausa' && Vi.textoNotas([]) === '' && Vi.notasGrafica(null || {}, null, null).length === 0, 'y se dicen en palabras');
}
console.log('\nLa API y la demo');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const { crearApi } = await import('../web/src/datos/api.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  const api = crearApi(b);
  await b.auth.entrar('pelayo@fbe.demo', 'demo');
  const filas = await api.loEscrito({ desde: '2020-01-01', hasta: '2030-01-01', deVoz: () => 'me duele el codo' });
  const tipos = new Set(filas.map((f) => f.tipo));
  check(filas.length > 0 && tipos.has('mensaje') && filas.every((f) => f.atleta_id && f.texto && f.en), `lo escrito por los atletas, con su atleta, su texto y su fecha (${[...tipos].join(', ')})`);
  const [coachMsg] = await b.select('comentarios', { eq: { autor: 'coach' }, limit: 1 });
  check(!coachMsg || !filas.some((f) => f.id === coachMsg.id), 'lo que escribe el coach, no');
  const at = (await api.atletas())[0];
  const ng = await api.notasGraficas(at.id);
  check(Array.isArray(ng.descargas) && Array.isArray(ng.pausas), 'las semanas de descarga y las pausas de un atleta');
}
console.log('\nLas pantallas');
{
  const conv = leer('web/src/ui/coach/Conversaciones.jsx'), le = leer('web/src/ui/coach/LoEscrito.jsx'), tv = leer('web/src/ui/chat/TextoVoz.jsx');
  const ds = leer('web/src/ui/atleta/DictarSerie.jsx'), se = leer('web/src/ui/atleta/Sesion.jsx'), pr = leer('web/src/ui/atleta/Progreso.jsx');
  check(/<LoEscrito q=\{q\}/.test(conv) && conv.includes('esPreguntaDeAtletas(q)') && conv.includes("import('./LoEscrito.jsx')"), 'en el buscador de Mensajes del coach (en su trozo aparte)');
  check(le.includes('Quién lo ha dicho') && le.includes('textoBusqueda(b)') && le.includes('Nadie lo ha escrito'), 'enseña lo que ha entendido, quién lo dijo y, si nadie, lo dice');
  check(tv.includes("perfil?.rol === 'coach'") && tv.includes('marcasDeTexto(texto)'), 'las marcas de la nota de voz, solo para el coach');
  check(ds.includes('leerSeries(r.texto, opciones)') && ds.includes('quedan > 1') && se.includes('alEntenderVarias={') && !/alEntenderVarias[\s\S]{0,900}guardar\(/.test(se), 'dictar varias rellena las que quedan, sin marcar ninguna');
  check(pr.includes('notas={notasF}') && pr.includes('notas={notasTon}') && pr.includes('es normal que ahí baje'), 'las gráficas de la fuerza y del tonelaje, con sus descargas');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
