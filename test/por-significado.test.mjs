// (21/12/2026) Buscar por lo que quieres decir (logica/por-significado.js), con el manual, las guías de muestra y los protocolos
import { indexar, parecidos, documentos, recetasDe, leerIntencion } from '../web/src/logica/por-significado.js';
import { fichasParaBuscar } from '../web/src/logica/manual.js';
import { PROTOCOLOS } from '../web/src/logica/protocolos.js';
import { parrafosDeGuias } from '../web/src/logica/ia-guias.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const s = semillaDemo();
const docs = documentos({ manual: fichasParaBuscar({}), parrafos: parrafosDeGuias(s.guias, s.fichas_ejercicio), protocolos: PROTOCOLOS });
const t0 = performance.now(); const I = indexar(docs); const ms = performance.now() - t0;
// Segunda tanda de frases, escrita antes de afinar con la primera (y sin tocar nada después de verla)
const B2 = [
  ['duermo fatal últimamente', /dormir|sue[nñ]o|duerm/i], ['cuántos minutos paro entre una serie y otra', /descanso/i], ['cómo pongo la app en la pantalla de inicio', /pantalla de inicio|instal/i],
  ['quién puede ver mis datos', /datos|privacidad/i], ['me he saltado dos semanas por gripe', /par[oó]n/i], ['cuánta proteína necesito', /prote[ií]na/i], ['enviar una foto a Pelayo', /foto|escribir|adjunt/i],
  ['grabar un audio', /voz/i], ['es malo beber cerveza por la noche', /alcohol|dormir/i], ['cuántos pasos al día debo andar', /camin|pasos/i], ['el móvil en la cama', /m[oó]vil|dormir/i],
  ['cómo sé si voy bien de esfuerzo', /esfuerzo|RPE/i], ['correr y hacer pesas a la vez', /cardio/i], ['aprender a respirar para relajarme', /suspiro|medit|respir/i], ['comer más verdura', /verdura/i],
  ['tomar el sol sin quemarme', /sol/i], ['ver mis marcas', /r[eé]cord/i], ['cambiar mi contraseña o mis datos', /perfil|datos|cuenta/i], ['me siento muy cansado esta semana, ¿bajo el ritmo?', /descarga|cansad/i], ['apuntar cuánto peso esta mañana', /peso/i],
];
const B = [
  ['no pego ojo por las noches', /dormir|sue[nñ]o|duerm/i], ['me despierto cansado', /dormir|sue[nñ]o|descarga|siesta/i], ['cuánto descanso entre series', /descanso/i],
  ['el ejercicio está cogido por otra persona, la máquina ocupada', /ocupada/i], ['no hay wifi en el gimnasio', /cobertura/i], ['cómo le mando un vídeo a mi entrenador', /v[ií]deo|coach|grabar/i],
  ['quiero ver cuánto he progresado', /progres|r[eé]cord|fotos/i], ['cambiar el tamaño de la letra', /letra/i], ['dejar de recibir notificaciones', /aviso/i], ['llevo dos meses parado y quiero volver', /par[oó]n/i],
  ['calentar antes de levantar pesado', /aproximaci/i], ['qué es el RPE', /RPE/], ['no tengo ganas de entrenar', /ganas/i], ['cuánta agua tengo que beber', /agua/i], ['estoy muy nervioso y agobiado', /suspiro|medit|respir|calma/i],
  ['me voy de viaje a otro huso horario', /jet|viaj/i], ['me tomo un café por la tarde', /caf[eé]/i], ['perder grasa sin perder músculo', /dieta|grasa|cardio/i], ['ducha de agua fría', /fr[ií]/i], ['mover la sesión del martes al jueves', /sesi[oó]n|semana/i],
];
const pasa = (l) => l.filter(([q, re]) => { const r = parecidos(I, q, 3); const si = r.some((x) => re.test(`${x.d.titulo}`)); if (!si) console.log('    ', q, '→', r.map((x) => x.d.titulo).join(' | ') || 'nada'); return si; }).length;
const n = pasa(B);
check(n >= 18, `primera tanda, ${n} de ${B.length}, con lo suyo entre los tres primeros`);
// Tercera, escrita después de afinar con las dos primeras: es la que mide de verdad (no se ha tocado nada tras verla)
const B3 = [
  ['me acuesto tardísimo', /dormir|sue[nñ]o|duerm|acost/i], ['no sé qué hacer si alguien usa el banco', /ocupada/i], ['se me va la conexión en el sótano', /cobertura/i], ['¿puedo entrenar con fiebre?', /par[oó]n|enferm/i],
  ['quiero estar más fuerte', /fuerza/i], ['cuánto pescado tengo que comer', /pescado/i], ['cambiar los colores de la app', /tema|color|letra/i], ['mandar una nota de audio', /voz/i],
  ['cada cuánto me hago las fotos de progreso', /fotos/i], ['cuánto tardo en recuperarme entre series pesadas', /descanso/i], ['cómo llegar al fallo', /esfuerzo|RPE|fallo/i], ['bajar el estrés del trabajo', /suspiro|medit|respir|calma/i],
  ['¿sirve de algo tomar suplementos para dormir?', /suplement|dormir/i], ['vuelo de diez horas a Nueva York', /jet|viaj/i], ['aceite para cocinar', /aceite|oliva/i], ['estirar la cadera', /movilidad/i],
  ['no me concentro estudiando', /concentra/i], ['¿la luz del día ayuda a dormir?', /luz/i], ['repetir el check-in de la otra semana', /check-in|igual/i], ['qué rutina me conviene con cuatro días', /rutina/i],
];
const n2 = pasa(B2);
const n3 = pasa(B3);
// (antes de tocar nada más, 14 de 20; el tope guarda que no empeore)
check(n3 >= 14, `tercera tanda, ${n3} de ${B3.length}`);
check(n2 >= 18, `segunda tanda, ${n2} de ${B2.length}`);
const nada = ['asdf qwer', 'el tiempo en Madrid mañana', 'capital de Francia', 'ñu', ''];
const cuela = nada.filter((q) => parecidos(I, q, 3).length);
check(cuela.length === 0, `lo que no es de la app no saca nada (${cuela.join(', ') || 'bien'})`);
check(ms < 1500, `el índice se hace en ${Math.round(ms)} ms (${docs.length} textos)`);
check(leerIntencion('duele duele dolor').length <= 2 && leerIntencion('de la y').length === 0, 'sin repetir ni palabras vacías');
const r3 = parecidos(I, 'dormir mejor', 8);
check(new Set(r3.map((x) => x.d.unico)).size === r3.length, 'cada apartado sale una vez');
console.log('Recetas');
const R = s.recetas;
check(recetasDe('algo rápido con pollo', R).every((r) => /pollo/i.test(JSON.stringify(r.ingredientes))) && recetasDe('cena con salmón', R).length === 1, 'con lo que pide');
check(recetasDe('me molesta el hombro con la barra', R).length === 0 && recetasDe('pollo', R).length === 0 && recetasDe('qué hago con la rodilla', R).length === 0, 'si no va de comida, ninguna');
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
