// (App Store, 15/12/2026) Aparte de logica/apuntes.js (que se carga al abrir la app): solo lo piden la pantalla de los
// apuntes y, en la app de iPhone, el aviso de «Apuntes por repasar».
import { RECORDABLES } from './apuntes.js';

// (App Store, 15/12/2026) La tarjeta de un apunte para repasarlo desde el aviso del iPhone («Apuntes por repasar»): la
// pregunta que lo tapa (como al recordarlo antes de leerlo) y la respuesta, cortas. Solo los que se pueden recordar.
export function tarjetaDeRepaso(a) {
  if (!a || a.efimero || a.vuelta || !RECORDABLES.includes(a.tipo) || !a.texto || !a.id) return null;
  const de = a.de ? `${a.de.charAt(0).toLocaleLowerCase('es')}${a.de.slice(1)}` : '';
  const q = a.tipo === 'clave' ? (de ? `¿Qué era lo clave en ${de}?` : '¿Qué era lo clave aquí?')
    : a.tipo === 'glosario' ? `¿Qué es «${a.titulo}»?`
    : a.tipo === 'musculo' ? (a.de ? `${a.de}: ¿qué deberías notar?` : '¿Qué deberías notar?')
    : a.tipo === 'duda' ? String(a.titulo || '') : (a.titulo ? `${a.titulo}: ¿recuerdas por qué?` : '¿Recuerdas por qué?');
  if (!q.trim()) return null;
  const r = String(a.texto).replace(/\s+/g, ' ').trim();
  return { id: String(a.id).slice(0, 120), q: q.slice(0, 160), r: r.length > 400 ? `${r.slice(0, 399).replace(/\s+\S*$/, '')}…` : r };
}
