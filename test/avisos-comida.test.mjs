// Nutrición, suelta 10 (migración 129): los recordatorios que enciende cada atleta, sus comidas a su hora y pesarse. Lo que
// se elige y cómo se guarda (lógica pura), contra la base de la demo y que la app lo tenga enchufado. Los avisos en sí los
// crea la base: test/nutricion-129.test.mjs. Uso: node test/avisos-comida.test.mjs
import { readFileSync } from 'node:fs';
import { CLAVE_AVISOS, HORA_COMIDA, HORA_PESO, DIAS_AVISO, horaValida, limpiarAvisos, hayAlgunAviso, valorDeAvisos, conComida, conPeso, alternarDiaPeso, textoComidas, textoPeso, tomasConAviso } from '../web/src/logica/avisos-comida.js';
import { CLAVES_TOMA } from '../web/src/logica/comidas.js';
import { hay129, misAvisosComida, guardarAvisosComida } from '../web/src/datos/api-avisos-comida.js';
import { MIGRACION_ULTIMA } from '../web/src/datos/migracion.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const src = (r) => readFileSync(new URL(`../web/src/${r}`, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('Lo que se guarda');
{
  check(CLAVE_AVISOS === 'comida:avisos' && /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/.test(CLAVE_AVISOS) && CLAVES_TOMA.every((t) => horaValida(HORA_COMIDA[t])) && horaValida(HORA_PESO) && DIAS_AVISO.length === 7,
    'una clave del árbol, y una hora de partida para cada comida y para pesarse');
  check(horaValida('07:30') && horaValida('23:55') && !horaValida('7:30') && !horaValida('24:00') && !horaValida('12:60') && !horaValida('') && !horaValida(null), 'una hora es «HH:MM», de 00:00 a 23:59');
  const x = limpiarAvisos({ comidas: { comida: '14:30:00', cena: '21:00', desayuno: 'pronto', brunch: '11:00' }, peso: { dias: [4, '1', 9, 4, 0], hora: '07:30' }, otra: 1 });
  check(igual(x, { comidas: { comida: '14:30', cena: '21:00' }, peso: { dias: [1, 4], hora: '07:30' } }), 'lo guardado se limpia: solo comidas que existen con su hora bien escrita, y los días de 1 a 7, sin repetir y en orden');
  check(igual(limpiarAvisos(null), { comidas: {}, peso: null }) && igual(limpiarAvisos({ peso: { dias: [], hora: '07:30' } }).peso, null) && igual(limpiarAvisos({ peso: { dias: [2], hora: 'tarde' } }).peso, null)
    && igual(limpiarAvisos({ peso: { dias: 'todos', hora: '07:30' } }).peso, null), 'sin días o sin hora, el de pesarse no está');
  check(!hayAlgunAviso(null) && !hayAlgunAviso({ comidas: {} }) && hayAlgunAviso({ comidas: { cena: '21:00' } }) && hayAlgunAviso({ peso: { dias: [1], hora: '07:30' } }), 'se sabe si hay alguno encendido');
  check(valorDeAvisos({ comidas: {} }) === null && igual(valorDeAvisos({ comidas: { cena: '21:00' } }), { comidas: { cena: '21:00' } })
    && igual(valorDeAvisos({ comidas: {}, peso: { dias: [1], hora: '07:30' } }), { comidas: {}, peso: { dias: [1], hora: '07:30' } }), 'sin ninguno, la fila se quita; con alguno, se guarda lo justo');
}

console.log('\nEncender, apagar y cambiar');
{
  let v = conComida(null, 'comida', true);
  check(igual(v.comidas, { comida: HORA_COMIDA.comida }), 'al encender el de una comida, su hora de partida');
  v = conComida(v, 'comida', '14:45');
  v = conComida(v, 'cena', true);
  check(igual(v.comidas, { comida: '14:45', cena: HORA_COMIDA.cena }), 'se le cambia la hora y se enciende otro');
  check(igual(conComida(v, 'comida', 'ahora').comidas.comida, '14:45') && igual(conComida(v, 'brunch', true).comidas, v.comidas), 'una hora rara no cambia nada, ni una comida que no existe');
  v = conComida(v, 'comida', null);
  check(igual(v.comidas, { cena: HORA_COMIDA.cena }), 'y se apaga');
  let p = conPeso(v, {});
  check(igual(p.peso, { dias: [1], hora: HORA_PESO }) && igual(p.comidas, v.comidas), 'al encender el de pesarse: los lunes, a su hora de partida (lo de las comidas no se toca)');
  p = alternarDiaPeso(alternarDiaPeso(p, 4), 6);
  p = conPeso(p, { hora: '08:15' });
  check(igual(p.peso, { dias: [1, 4, 6], hora: '08:15' }), 'se le ponen días y se le cambia la hora');
  p = alternarDiaPeso(alternarDiaPeso(p, 1), 6);
  check(igual(p.peso.dias, [4]) && igual(alternarDiaPeso(p, 4).peso.dias, [4]) && igual(alternarDiaPeso(p, 9).peso.dias, [4]), 'se le quitan días; el último no se quita (para eso está el interruptor)');
  check(conPeso(p, null).peso === null && igual(alternarDiaPeso({ comidas: {} }, 3), { comidas: {}, peso: null }), 'y se apaga');
}

console.log('\nDicho en claro');
{
  const v = { comidas: { cena: '21:00', comida: '14:00', desayuno: '08:05' }, peso: { dias: [1, 3, 5], hora: '07:30' } };
  check(textoComidas(v) === 'Desayuno a las 8:05, comida a las 14:00 y cena a las 21:00' && textoComidas(v, ['comida', 'cena']) === 'Comida a las 14:00 y cena a las 21:00' && textoComidas(null) === '',
    'las comidas, en su orden («Desayuno a las 8:05, comida a las 14:00 y cena a las 21:00»)');
  check(textoPeso(v) === 'Lunes, miércoles y viernes a las 7:30' && textoPeso({ peso: { dias: [1, 2, 3, 4, 5, 6, 7], hora: '07:00' } }) === 'Todos los días a las 7:00' && textoPeso({ peso: { dias: [7], hora: '09:00' } }) === 'Domingo a las 9:00'
    && textoPeso(null) === '', 'y pesarse («Lunes, miércoles y viernes a las 7:30»)');
  check(igual(tomasConAviso({ comidas: { recena: '22:30' } }, ['cena', 'desayuno', 'comida']), ['desayuno', 'comida', 'cena', 'recena']) && igual(tomasConAviso(null, []), []),
    'se ofrecen sus comidas del día y, además, la que tenga un aviso encendido aunque ya no la haga');
}

console.log('\nContra la base (la de la demo)');
{
  const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
  const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
  check(MIGRACION_ULTIMA >= 129, 'la app pide la 129');
  check(await hay129(b) === true, 'la demo dice que tiene la 129');
  check((await misAvisosComida(b, null)) === null, 'sin atleta, nada');
  // una base sin la 129: no se ofrecen y no se guarda
  const sin = { rpc: async () => { throw new Error('function nutricion_avisos_129 does not exist'); } };
  check(await hay129(sin) === false && (await misAvisosComida(sin, 'a')) === null && (await guardarAvisosComida(sin, 'a', { comidas: { cena: '21:00' } })) === false, 'sin la 129, no se ofrecen ni se guardan');
}

console.log('\nEnchufado en la app');
{
  const not = src('ui/NotificacionesHoja.jsx'), ui = src('ui/AvisosComida.jsx'), api = src('datos/api-avisos-comida.js'), css = src('productos.css'), mem = src('datos/backend-memoria.js');
  const sql = readFileSync(new URL('../supabase/migraciones/129_nutricion_avisos.sql', import.meta.url), 'utf8');
  check(/perezoso\(\(\) => import\('\.\/AvisosComida\.jsx'\), 'AvisosComida'/.test(not) && /\{!coach && atleta && conNut && quiere\('nutricion'\) && <AvisosComida atleta=\{atleta\} \/>\}/.test(not),
    'en Ajustes → Avisos, para quien lleva la nutrición y tiene «Nutrición» encendido, en su propio trozo');
  check(/if \(!d\.datos\) return null;/.test(ui) && /b\.rpc\('nutricion_avisos_129', \{\}\)/.test(api) && /if \(!atletaId \|\| !\(await hay129\(b\)\)\) return null;/.test(api), 'sin la 129, no sale nada');
  check(/\{\(peso \|\| avisos\.peso\) && \(/.test(ui) && /b\.rpc\('nutricion_aviso_peso', \{ p_atleta: atletaId \}\)/.test(api) && /c\.tca === false/.test(mem), 'el de pesarse solo se ofrece si la base dice que se puede (o si ya lo tenía, para poder apagarlo)');
  check(/Sin nada en el menú, no llega\./.test(ui) && /si ese día aún no has apuntado tu peso/.test(ui), 'dice cuándo llega cada uno');
  check(/c\.tca is false/.test(sql) && (sql.match(/c\.tca is false/g) || []).length === 2 && /'nutricion' = any \(d\.desactivados\)/.test(sql) && /where d\.salud and/.test(sql) && /fbe_privado\.recordatorios_comida\(p_ahora\)/.test(sql)
    && /values \(129\)/.test(sql), 'la migración: con consentimiento, con «Nutrición» encendido, el de pesarse sin antecedente de TCA, y en la pasada de siempre');
  check(/\.avc-fila:not\(#n\) \{/.test(css) && /\.avc-dia:not\(#n\) \{ width: 44px;/.test(css) && /prefers-reduced-motion: reduce\) \{ \.avc-dia/.test(css) && !/[^\x00-\x7F]/.test(css.slice(css.indexOf('(10/12/2026, nutricion, suelta 10)'))),
    'sus estilos: toques de 44 px, sin movimiento si no se quiere y en ASCII');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
