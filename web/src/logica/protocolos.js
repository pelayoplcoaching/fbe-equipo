// Protocolos FBE (propuesta del 1/12/2026, Claude Doc «Protocolos FBE: el marco y el primero»): hábitos con evidencia que
// cada atleta podrá activar, con su recordatorio según el protocolo, su «Hecho» y, si quiere, «¿Me sirve?» con su check-in.
// Salen de los tipos del libro de protocolos que lee Pelayo, pasados por la evidencia y escritos con nuestras palabras (sin
// el nombre del autor ni textos del libro). Seis secciones de los diez tipos: Relaciones, Creatividad y Aprendizaje se
// quedan fuera (se salen de FBE) y el microbioma va dentro de Alimentación.
//
// De momento, solo las secciones, vacías («Pronto»), con sus ilustraciones (datos/imagenes-trozos.json). La pantalla
// (ui/Protocolos.jsx) no la ve ningún atleta hasta que haya al menos un protocolo; en la demo, con #protocolos
// (logica/protocolos-ver.js, aparte para que el catálogo no viaje con el arranque).

export const IMG_PORTADA = 'protocolos';
export const IMG_PRONTO = 'protocolos-pronto';

export const SECCIONES_PROTOCOLOS = [
  { id: 'sueno', titulo: 'Sueño', frase: 'Dormir mejor para recuperar mejor', img: 'protocolos-sueno' },
  { id: 'luz', titulo: 'Luz', frase: 'La luz del día ordena tu reloj', img: 'protocolos-luz' },
  { id: 'estres', titulo: 'Control del estrés', frase: 'Bajar revoluciones cuando lo necesitas', img: 'protocolos-estres' },
  { id: 'movimiento', titulo: 'Movimiento y entrenamiento', frase: 'Lo que suma a lo que ya entrenas', img: 'protocolos-movimiento' },
  { id: 'alimentacion', titulo: 'Alimentación', frase: 'Hábitos que valen con o sin plan de comida', img: 'protocolos-alimentacion' },
  { id: 'motivacion', titulo: 'Motivación y constancia', frase: 'Ponértelo fácil para no fallar', img: 'protocolos-motivacion' },
];

// Las del marco, para cuando se programe (el recordatorio, el «Hecho», «¿Me sirve?») y la del primer protocolo
export const IMG_MARCO = { recordatorio: 'protocolos-recordatorio', hecho: 'protocolos-hecho', meSirve: 'protocolos-me-sirve' };

// Los protocolos aprobados: { id, seccion, titulo, img? }. Vacío hasta que Pelayo dé el visto bueno al primero (la luz por
// la mañana, con su imagen «protocolo-luz-manana» ya colocada).
export const PROTOCOLOS = [];

export const protocolosDe = (seccion, lista = PROTOCOLOS) => lista.filter((p) => p.seccion === seccion);
export const hayProtocolos = (lista = PROTOCOLOS) => lista.length > 0;
export function resumenSeccion(seccion, lista = PROTOCOLOS) {
  const n = protocolosDe(seccion, lista).length;
  return n ? `${n} ${n === 1 ? 'protocolo' : 'protocolos'}` : 'Pronto';
}
