// (24/12/2026) El material de cada ejercicio (logica/piezas.js, datos/material-ejercicios.json): ninguno sin el suyo, y que case con su nombre
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { anadirImagenes, cargarListaImagenes, imagenEjercicio, fuenteImagen } from '../web/src/logica/imagenes.js';
import { PIEZAS, imagenPieza, materialDeEjercicio, maquinasPara, tiposDeEjercicio } from '../web/src/logica/piezas.js';
import { abrirMaquinas, tipoMaquina } from '../web/src/logica/maquinas.js';
import { materialNecesario } from '../web/src/logica/material.js';
let ok = 0, mal = 0; const check = (c, m) => { if (c) ok++; else mal++; console.log(`  ${c ? '✓' : '✗'} ${m}`); };
const raiz = new URL('..', import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(raiz + f, 'utf8'));
await cargarListaImagenes(); const IMG = json('web/src/datos/imagenes-material.json'); anadirImagenes(IMG); anadirImagenes(json('web/src/datos/imagenes-maquinas.json'));
const MAT = json('web/src/datos/material-ejercicios.json'), E = [...json('web/src/datos/biblioteca-generica.json'), ...json('web/src/datos/biblioteca-ampliacion.json')];
const m = (nombre) => materialDeEjercicio(E.find((e) => e.nombre === nombre) || { nombre }, MAT), dice = (nombre) => { const x = m(nombre); return x && x.opciones.map((o) => (o.tipos.length ? 'M' : o.piezas.join('+') || '-')).join('|'); };

console.log('\nTodos los ejercicios');
const sin = E.filter((e) => !MAT[imagenEjercicio(e)]);
check(E.length >= 305 && !sin.length, `los ${E.length} tienen su material escrito${sin.length ? `: faltan ${sin.map((e) => e.nombre).join(', ')}` : ''}`);
const claves = new Set(E.map(imagenEjercicio)); check(Object.keys(MAT).every((k) => claves.has(k)), 'y no sobra ninguno');
const lineas = readFileSync(`${raiz}scripts/material/material.txt`, 'utf8').split('\n').filter((l) => /^[a-z]/.test(l));
check(lineas.length === Object.keys(MAT).length && lineas.every((l) => { const [, k, v] = /^([a-z0-9-]+): (.+)$/.exec(l), [q, ...n] = v.split('; '); return MAT[k] === q.replace(/\s/g, '') + (n.length ? `;${n.join('; ')}` : ''); }), 'el archivo de la app es el de la lista escrita a mano (scripts/material/hacer.mjs)');
const todos = E.map((e) => [e, materialDeEjercicio(e, MAT)]);
check(todos.every(([, x]) => x.opciones.every((o) => o.piezas.every((k) => PIEZAS[k]))) && todos.every(([e, x]) => !MAT[imagenEjercicio(e)].split(';')[0].split('|').includes('M') || x.opciones.some((o) => o.tipos.length)), 'cada pieza existe, y cada «en máquina» sabe en cuáles');
check(todos.every(([, x]) => !x.nota || (/\.$/.test(x.nota) && x.nota.length < 90)), 'las notas, cortas');

console.log('\nQue case con el nombre');
const pide = [[/\bmancuernas?\b/i, ['mancuerna', 'mancuernas']], [/\bkettlebells?\b/i, ['kettlebell', 'kettlebells']], [/\bgoma\b/i, ['goma', 'minigoma']], [/\bmultipower\b|\bMP\b/i, ['multipower']], [/\bpoleas?\b|\bcable\b/i, ['polea', 'poleas2', 'remopolea', 'jalon']], [/barra Z\b/, ['barraz']], [/trap bar/i, ['trapbar']], [/safety/i, ['safety']], [/landmine/i, ['landmine']], [/banco inclinado(?! 45)/i, ['inclinable', 'declinado']], [/banco declinado/i, ['declinado']], [/45º/, ['banco45']], [/scott/i, ['scott']], [/cuerda/i, ['cuerda']], [/en paralelas(?! asistidos)/i, ['paralelas']], [/caj[oó]n/i, ['cajon']]];
for (const [re, ks] of pide) { const xs = todos.filter(([e]) => re.test(e.nombre)), no = xs.filter(([, x]) => !x.opciones.some((o) => o.piezas.some((k) => ks.includes(k)))); check(xs.length > 0 && !no.length, `${ks[0]}: ${xs.length}${no.length ? `, y no la llevan ${no.map(([e]) => e.nombre).join(', ')}` : ''}`); }
const maq = todos.filter(([e]) => /\ben m[aá]quina\b|\bprensa\b|leg curl|leg ext|pec-deck|hack squat|pendulum|belt squat/i.test(e.nombre) && !/\/.*m[aá]quina|goma/.test(e.nombre)); check(maq.length > 35 && maq.every(([, x]) => x.opciones.some((o) => o.tipos.length)), `en máquina: ${maq.length}`);
const barra = todos.filter(([e, x]) => x.opciones.some((o) => o.piezas.some((k) => ['barra', 'barraz', 'trapbar', 'safety'].includes(k)))); check(barra.every(([, x]) => x.opciones.every((o) => !o.piezas.some((k) => ['barra', 'barraz', 'trapbar', 'safety'].includes(k)) || o.piezas.includes('discos'))), `las ${barra.length} de barra llevan también discos`);
check(dice('Press banca') === 'barra+discos+bancopress' && dice('Sentadilla frontal') === 'barra+discos+rack' && dice('Curl martillo con mancuernas') === 'mancuernas' && dice('Flexiones') === '-' && dice('Hack squat') === 'M' && dice('Platz sq en Multipower/hack') === 'multipower+discos|M', 'unos cuantos, tal cual');
check(tiposDeEjercicio({ nombre: 'Pendulum squat' }).join() === 'pendulo' && tiposDeEjercicio({ nombre: 'Leg curl sentado' }).includes('curl_sentado') && !tiposDeEjercicio({ nombre: 'Hip thrust en multipower' }).length, 'en qué máquinas se hace');
check(materialNecesario('Elevaciones laterales butterfly de pie/sentado')?.flat().includes('maquinas') !== true && materialNecesario('Pec-fly/Pec-deck').flat().includes('maquinas'), 'las laterales «butterfly» son con mancuernas, no una máquina');

console.log('\nLos que añada Pelayo, sin ilustración');
check(dice('Mi press raro con mancuernas') === 'mancuernas' && dice('Mi remo con barra nuevo') === 'barra+discos' && dice('Invento con goma') === 'goma' && m('Un ejercicio cualquiera') === null, 'lo que dice su nombre, o nada si no se sabe');

console.log('\nLas imágenes');
const ks = Object.keys(PIEZAS); check(ks.every((k) => fuenteImagen(imagenPieza(k)) && PIEZAS[k][0] && (!PIEZAS[k][1] || tipoMaquina(PIEZAS[k][1]))) && Object.keys(IMG).length === ks.length, `las ${ks.length} piezas, con su imagen y su nombre`);
check(ks.every((k) => todos.some(([, x]) => x.opciones.some((o) => o.piezas.includes(k)))), 'todas salen en algún ejercicio');
const peso = readdirSync(`${raiz}web/imagenes/piezas`).map((f) => statSync(`${raiz}web/imagenes/piezas/${f}`).size); check(peso.length === ks.length * 2 && Math.max(...peso) < 45e3, `ligeras: ${Math.round(peso.reduce((a, b) => a + b, 0) / 1024)} KB todas`);

console.log('\nLas fotos de las máquinas');
const x = abrirMaquinas(json(`web/maquinas/lista-${json('web/src/datos/maquinas-version.json').v}.json`)), v = maquinasPara(x, ['prensa', 'prensa_sentado']);
check(v.total > 40 && v.vistas.length >= 6 && v.vistas.every((y) => y.foto) && new Set(v.vistas.slice(0, 3).map((y) => y.marca)).size === 3, `de prensa: ${v.vistas.length} con foto de ${v.total}, y las primeras de marcas distintas`);
const mia = x.maquinas.find((y) => y.tipos.includes('prensa') && !y.foto); check(maquinasPara(x, ['prensa'], [mia.id]).vistas[0].id === mia.id, 'la de su gimnasio, la primera, aunque no tenga foto');
const deM = todos.filter(([, y]) => y.opciones.some((o) => o.tipos.length)), sinFoto = deM.filter(([, y]) => !y.opciones.some((o) => o.tipos.length && maquinasPara(x, o.tipos).vistas.length));
const DIEZ = /^(Zancadas|Press declinado|Encogimientos|Peso muerto|Tibial|Rotación de tronco|Extensión de cuello|Agarre) en máquina$|^Viking press$|jammer$/;   // (los de las máquinas poco comunes: aún con el dibujo de la casa)
check(deM.length >= 56 && sinFoto.every(([e]) => DIEZ.test(e.nombre)), `los que se hacen en máquina, con alguna foto, menos los diez nuevos [${deM.length}] ${sinFoto.filter(([e]) => !DIEZ.test(e.nombre)).map(([e]) => e.nombre).join(', ')}`);
console.log(`\n${ok} correctas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
