// Control del estrés (8/12/2026): la entrada de la sección (tu balancín, qué lo mueve, lo que sabemos, los dichos, cuándo
// pedir ayuda) y el protocolo 17, «El suspiro que calma», con su «Hazlo conmigo» y «Calma en 30 s» en Hoy.
// Uso: node test/protocolos-estres.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import * as E from '../web/src/logica/estres.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fuenteOk = (d) => /^10\.\d{4,}\//.test(d) || /^pmid:\d+$/.test(d) || /^https:\/\/[a-z.]+\.(gov|org|eu)\//.test(d);

console.log('El protocolo 17');
const p = P.protocoloPorId('suspiro');
check(!!p && p.seccion === 'estres' && p.titulo === 'El suspiro que calma' && p.img === 'protocolo-suspiro', 'está, en Control del estrés, con su portada');
check(p.sello === 'prometedora' && /no se ha medido/.test(p.selloPor), 'sello «Evidencia prometedora», diciendo que un solo suspiro no se ha medido en ensayos');
check(p.pasos.length === 5 && p.preguntas.length === 8 && p.consulta.includes('112') && p.porque.length > 100, 'cinco pasos, ocho preguntas, cuándo consultar (con el 112) y por qué funciona');
check(p.fuentes.length === 5 && p.fuentes.every(([, , d]) => fuenteOk(d)) && p.fuentes.some(([c]) => /Balban/.test(c)), 'cinco fuentes con su DOI o su PubMed (el ensayo de un mes, entre ellas)');
check(p.recordatorio.defecto === '19:00' && /cinco minutos/.test(p.recordatorio.pregunta) && !p.semanal, 'recordatorio a las 19:00 para los cinco minutos, cada día');
check(p.momento === 'ahora' && P.MOMENTOS.ahora[0] === 'Cuando lo necesites' && /30 segundos/.test(p.dura) && p.cifra[2] === 'Balban 2023', 'momento «Cuando lo necesites», lo que lleva y la cifra');
check(P.resumenSeccion('estres') !== 'Pronto' && P.PROTOCOLOS.length >= 17, 'la sección deja de estar en «Pronto» (17 protocolos o más en total)');
check(p.preguntas.find(([q]) => /bolsa/.test(q))?.[1].startsWith('Ya no se aconseja') && p.preguntas[0][1].startsWith('Coger aire acelera'), 'la bolsa de papel y «respira hondo» salen para corregirlos');
const visible = JSON.stringify([p, E.ENTRADA_ESTRES, E.BALANCIN, E.MUEVE, E.SABEMOS, E.DICHOS, E.AYUDA, E.PREGUNTAS_ESTRES]);
check(!/stanford|georgetown|ucla|(el|del) libro|ratones|perro/i.test(visible), 'sin el libro, sus laboratorios ni los datos de animales');
check(!/pulso en reposo.*mejor|mejora el sueño/i.test(visible), 'no promete pulso en reposo ni sueño');

console.log('\n«Hazlo conmigo»');
check(P.segundosSuspiro() === 9 && P.FASES_SUSPIRO[2][2] > P.FASES_SUSPIRO[0][2] + P.FASES_SUSPIRO[1][2], 'cada suspiro, 9 s, con la espiración más larga que las dos inspiraciones juntas');
check(P.ciclosSuspiro('ahora') === 3 && P.ciclosSuspiro('cinco') * P.segundosSuspiro() >= 290 && P.ciclosSuspiro('cinco') * P.segundosSuspiro() <= 310, '«Ahora», tres suspiros; «Cinco minutos», unos 300 s');
check(P.MODOS_SUSPIRO.ahora.boton === 'Calma en 30 s', 'el botón de Hoy: «Calma en 30 s»');
const ap = p.apoyo;
check(Array.isArray(ap.pasos[0]) && ap.pasos[0].length === 2 && ap.pasos[2] === 'protocolo-suspiro-momento' && ap.pasos[3] === 'protocolo-suspiro-cinco' && ap.preguntas[1] === 'protocolo-suspiro-caja', 'sus ilustraciones: la pareja, el escenario, el reloj de arena y la caja');

console.log('\nLa entrada');
check(E.BALANCIN.length === 7 && E.ELEGIBLES.length === 6 && !E.ELEGIBLES.some((x) => x.id === 'dormido'), 'el balancín: siete puntos; se eligen seis (dormido, no)');
check(E.puntoBalancin('calma').ang === 0 && E.BALANCIN.every((x, i, a) => !i || x.ang > a[i - 1].ang), 'en calma, nivelado; y se inclina más cuanto más arriba');
check(['leve', 'intenso', 'panico'].every((id) => E.puntoBalancin(id).accion === 'suspiro') && E.puntoBalancin('panico').ayuda, 'del estrés leve para arriba, «Suspiro ahora»; en pánico, también cuándo pedir ayuda');
check(E.BALANCIN.flatMap((x) => x.ir || []).every(([id]) => P.protocoloPorId(id)), 'adormilado lleva a protocolos que existen');
check(E.MUEVE.length === 4 && E.MUEVE.every((x) => x.ir.every(([t, id]) => (t === 'seccion' ? P.SECCIONES_PROTOCOLOS.some((s) => s.id === id) : P.protocoloPorId(id)))), 'qué mueve tu balancín: cuatro tarjetas, con enlaces que existen');
check(E.SABEMOS.length >= 6 && E.SABEMOS.every((x) => P.SELLOS[x.sello] && x.fuentes.length && x.fuentes.every(([, , d]) => fuenteOk(d))), 'lo que sabemos: seis tarjetas o más, cada una con su sello y su fuente');
check(E.DICHOS.length >= 6 && E.DICHOS.every(([, v, pq, f]) => E.VEREDICTOS_DICHO[v] && pq && E.fuentesDicho(f).every((x) => fuenteOk(x[2]))), 'los dichos revisados: seis o más, con su veredicto');
check(E.AYUDA.urgente[1] === '112' && E.AYUDA.dano[1] === '024' && /médico/.test(E.AYUDA.texto), 'cuándo pedir ayuda: el médico, el 112 y el 024');
check(E.PREGUNTAS_ESTRES.length >= 5 && E.FUENTES_ESTRES.length >= 10 && new Set(E.FUENTES_ESTRES.map((f) => f[2])).size === E.FUENTES_ESTRES.length && E.FUENTES_ESTRES.every(([, , d]) => fuenteOk(d)), 'cinco preguntas o más y diez fuentes distintas o más');

console.log('\nSus 17 ilustraciones');
{
  const lista = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  const cuad = ['estres-reloj', 'estres-sentidos', 'estres-tomas', 'estres-respiracion', 'protocolo-suspiro-dos', 'protocolo-suspiro-largo'];
  const apais = ['protocolo-suspiro', 'protocolo-suspiro-momento', 'protocolo-suspiro-cinco', 'protocolo-suspiro-caja', ...E.SABEMOS.filter((x) => x.id !== 'cortisol').map((x) => x.img), 'estres-dichos'];
  check(cuad.length + apais.length === 17 && [...cuad, ...apais].every((id) => lista[id]), '17, todas en la lista');
  check(cuad.every((id) => lista[id].proporcion.join(':') === '1:1' && ['240', '480', '720'].every((a) => lista[id].archivos[a])), 'las seis cuadradas, a 240, 480 y 720');
  check(apais.every((id) => lista[id].proporcion.join(':') === '16:9' && ['240', '720', '1080'].every((a) => lista[id].archivos[a])), 'las once apaisadas, a 240, 720 y 1080');
  check(E.MUEVE.every((x) => cuad.includes(x.img)), 'las del balancín, cuadradas');
}

console.log('\nEn la app');
{
  const jsx = lee('web/src/ui/Protocolos.jsx'), hoyT = lee('web/src/ui/TarjetaProtocolos.jsx'), ent = lee('web/src/ui/EstresEntrada.jsx'), guia = lee('web/src/ui/RespiracionGuiada.jsx');
  check(/sec\.id === 'estres'/.test(jsx) && /<EntradaEstres alIr=\{alIr\}>/.test(jsx), 'la sección abre con su entrada y sus protocolos dentro');
  check(/p\.id === 'suspiro'/.test(jsx) && /sp: 'ahora'/.test(jsx) && /sp: 'cinco'/.test(jsx) && /hoja\.sp === 'cinco' && st\.activo/.test(jsx), 'en la ficha, «Calma en 30 s» y los cinco minutos (solo estos se marcan)');
  check(/conSuspiro/.test(hoyT) && /RespiracionGuiada modo="ahora"/.test(hoyT) && /prot-hoy-con-calma/.test(hoyT), 'en Hoy, «Calma en 30 s» si lo tiene activado (también con todo hecho)');
  check(/role="radiogroup"/.test(ent) && /Suspiro ahora/.test(ent) && /tel:\$\{n\}/.test(ent) && /No se guarda nada/.test(ent), 'la entrada: el balancín se toca, propone el suspiro y los números se llaman con un toque; no guarda nada');
  check(/prefers-reduced-motion/.test(lee('web/src/protocolos.css')) && /Que me lo diga en voz alta/.test(guia) && /Marcar hecho hoy/.test(guia), 'el guiado: con voz si quieres, se marca al acabar los cinco minutos y respeta «reducir movimiento»');
  check(!/localStorage|ponerLocal/.test(ent) && !/rpc\(|backend/.test(ent + guia), 'ni la entrada ni el guiado guardan nada');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
