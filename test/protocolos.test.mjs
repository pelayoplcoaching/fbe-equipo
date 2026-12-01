// Protocolos FBE (1/12/2026): las seis secciones (logica/protocolos.js), sus ilustraciones en datos/imagenes-trozos.json y
// cuándo se ve la pestaña (con algún protocolo, para todos; si no, solo en la demo abierta con #protocolos).
//   node test/protocolos.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import { verProtocolos, CLAVE_PREVIA, HAY_PROTOCOLOS } from '../web/src/logica/protocolos-ver.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('Las secciones');
{
  const ids = P.SECCIONES_PROTOCOLOS.map((s) => s.id);
  check(ids.join(',') === 'sueno,luz,estres,movimiento,alimentacion,motivacion', 'seis, en su orden: sueño, luz, estrés, movimiento, alimentación y motivación');
  check(P.SECCIONES_PROTOCOLOS.every((s) => s.titulo && s.frase && s.frase.length <= 50), 'cada una con su título y una frase corta');
  check(!P.SECCIONES_PROTOCOLOS.some((s) => /relaci|creativ|aprendiz|microbio/i.test(s.titulo)), 'sin Relaciones, Creatividad ni Aprendizaje, y el microbioma sin sección propia');
  check(P.PROTOCOLOS.length === 0 && P.resumenSeccion('luz') === 'Pronto' && !P.hayProtocolos(), 'de momento, todas vacías: «Pronto»');
  const uno = [{ id: 'luz-manana', seccion: 'luz', titulo: 'Luz natural por la mañana' }];
  check(P.resumenSeccion('luz', uno) === '1 protocolo' && P.resumenSeccion('sueno', uno) === 'Pronto' && P.resumenSeccion('luz', [...uno, { ...uno[0], id: 'x' }]) === '2 protocolos',
    'con protocolos, cuántos hay en cada una');
}

console.log('\nSus ilustraciones');
{
  const lista = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  const ids = [P.IMG_PORTADA, P.IMG_PRONTO, ...P.SECCIONES_PROTOCOLOS.map((s) => s.img), ...Object.values(P.IMG_MARCO), 'protocolo-luz-manana'];
  check(ids.length === 12 && ids.every((id) => lista[id]?.proporcion.join(':') === '16:9' && ['240', '720', '1080'].every((a) => lista[id].archivos[a]?.startsWith('imagenes/protocolos/'))),
    'las doce de Pelayo, apaisadas, a 240, 720 y 1080, en imagenes/protocolos');
  check(lee('web/src/ui/Protocolos.jsx').includes("import LISTA_TROZOS from '../datos/imagenes-trozos.json'"), 'su lista viaja con la pantalla (se carga aparte), no con el arranque');
}

console.log('\nCuándo se ve la pestaña');
{
  const guardado = new Map();
  const guardar = (k, v) => guardado.set(k, v), leer = (k) => guardado.get(k) ?? null;
  check(verProtocolos({ demo: false, hash: '#protocolos', guardar, leer }) === false && guardado.size === 0, 'un atleta de verdad no la ve (aunque abra #protocolos) mientras no haya protocolos');
  check(verProtocolos({ demo: true, hash: '', guardar, leer }) === false, 'en la demo tampoco, salvo que se abra con #protocolos');
  check(verProtocolos({ demo: true, hash: '#protocolos', guardar, leer }) === true && guardado.get(CLAVE_PREVIA) === '1', 'con #protocolos en la demo, sí, y lo recuerda');
  check(verProtocolos({ demo: true, hash: '#hoy', guardar, leer }) === true, 'después, en la demo, sigue a mano');
  check(verProtocolos({ demo: true, hash: '#protocolos', guardar: () => { throw new Error('sin almacenamiento'); }, leer: () => { throw new Error('x'); } }) === true
    && verProtocolos({ demo: true, hash: '', leer: () => { throw new Error('x'); } }) === false, 'sin almacenamiento en el navegador, no se rompe');
  check(verProtocolos({ demo: false, hay: true }) === true, 'con un protocolo aprobado, la ven todos');
  check(HAY_PROTOCOLOS === P.hayProtocolos(), 'el interruptor del arranque va a la par con el catálogo');
  const app = lee('web/src/ui/atleta/AtletaApp.jsx');
  check(app.includes("['protocolos', 'Protocolos', 'sol']") && app.includes("(t !== 'protocolos' || protocolos)") && app.includes("{tab === 'protocolos' && <Protocolos />}"),
    'en la app: su pestaña (detrás de Aprende, en «Más» en el móvil), filtrada y con su pantalla');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
