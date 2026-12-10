// (4/12/2026) Capítulo de periodización, entrega 1: la ficha 23 «El plan a meses vista» (punto 1), la ficha 4 completada
// (punto 2) y «Dónde estás» (punto 3).
import { readFileSync } from 'node:fs';
const { conceptoDe, FUENTES, SEMANAS_EQUIPO, ORDEN } = await import('../web/src/logica/conceptos.js');
const { dondeEstas } = await import('../web/src/logica/donde-estas.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('La ficha 23 (punto 1)');
const f = conceptoDe('plan');
check(f?.numero === 23 && f.titulo === 'El plan a meses vista' && f.pasos.length === 4 && f.pasos.every((p) => p.imagen) && f.imagen === 'concepto-plan' && f.porque.imagen && f.pregunta.imagen, 'cuatro pasos, por qué y pregunta, con sus siete imágenes');
check(/^Entrenar bien es repetir semanas buenas\./.test(f.idea) && /^Piensa en tres tamaños\./.test(f.pasos[0].texto) && /^Pon primero lo que más te importa/.test(f.pasos[3].texto)
  && /en músculo no se ve diferencia/.test(f.porque.texto) && f.pregunta.p === 'Mi vida no es regular: ¿me sirve un plan?' && /como un mapa y no como un contrato/.test(f.pregunta.r), 'con los textos aprobados');
check(f.fuentes.join() === 'moesgaard2022' && FUENTES.moesgaard2022[1] === '35044672' && FUENTES.coleman2024[1] === '38274324', 'su fuente, con su PMID (y la de la semana sin entrenar, en la ficha 4)');
check(SEMANAS_EQUIPO[11].join() === 'avanzadas,plan' && ORDEN[ORDEN.indexOf('avanzadas') + 1] === 'plan', 'en FBE Equipo, en la semana 12 con «Técnicas avanzadas»; en FBE Esencial, detrás de ella');
check(/'plan', 12\]/.test(readFileSync(new URL('../web/src/ui/Conceptos.jsx', import.meta.url), 'utf8')) && /(Veinticuatro|Veintiséis) fichas/.test(readFileSync(new URL('../web/src/ui/Conceptos.jsx', import.meta.url), 'utf8')), 'con su aviso «Nuevo en Aprende» (y el total de fichas al día)');

console.log('\nLa ficha 4, completada (punto 2)');
const d = conceptoDe('descarga');
const t = d.pasos.map((p) => p.texto).join(' ');
check(d.pasos.length === 5 && /^Fíjate en las señales/.test(d.pasos[0].texto) && /Si no estás apretando, no la necesitas/.test(t) && /Suave no es parado\./.test(t) && /Puedes hacerla a tu aire/.test(t), 'lo de antes y las tres ideas nuevas');
check(d.fuentes.includes('coleman2024') && /tres o cuatro semanas/.test(d.pregunta.r), 'con la fuente de la semana sin entrenar; lo que ya decía, igual');

console.log('\n«Dónde estás» (punto 3)');
const ws = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ numero: n, foco: n === 8 ? 'descarga' : 'volumen' }));
check(dondeEstas({ semana: ws[4], semanas: ws }) === 'Semana 5 de 8 · Volumen · descarga en la semana 8', 'FBE Equipo: «Semana 5 de 8 · Volumen · descarga en la semana 8»');
check(dondeEstas({ semana: ws[7], semanas: ws }) === 'Semana 8 de 8 · Descarga', 'en la de descarga, sin anunciarla otra vez');
check(dondeEstas({ semana: { numero: 2, foco: null }, semanas: ws.slice(0, 2), bloque: { fecha_inicio: '2026-11-23', fecha_fin: '2026-12-20' } }) === 'Semana 2 de 4', 'el total sale de las fechas del bloque si son más que las semanas publicadas');
check(dondeEstas({ semana: ws[1], semanas: ws, fase: 'Ganar músculo' }) === 'Semana 2 de 8 · Ganar músculo · descarga en la semana 8', '(con el plan del año, la fase en vez del foco)');
check(dondeEstas({ semana: { numero: 1 }, semanas: [{ numero: 1 }] }) === 'Semana 1', 'un bloque de una semana, sin «de 1»');
check(dondeEstas({ semana: { numero: 7 }, esencial: true }) === 'Semana 7 de 12 con esta rutina' && dondeEstas({ semana: { numero: 14 }, esencial: true }) === 'Semana 14 con esta rutina', 'FBE Esencial: «Semana 7 de 12 con esta rutina»; pasadas las 12, «Semana 14 con esta rutina»');
check(dondeEstas({ semana: { numero: 2 }, esencial: true, primeras: true }) === null && dondeEstas({}) === null, 'en «Primeras 4 semanas», como siempre (y sin semana, nada)');
const hoy = readFileSync(new URL('../web/src/ui/atleta/Hoy.jsx', import.meta.url), 'utf8');
check(/data-donde-estas/.test(hoy) && /bloque: dias \? null : p\.bloque/.test(hoy), 'en la tarjeta del día (con microciclos, sin contar por fechas)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
