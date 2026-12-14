// (Tanda de diciembre, 14/12/2026) Escuchar con la voz del iPhone (Lectura.swift): la guía, el apunte o el protocolo se lee
// en partes y sigue con la pantalla bloqueada, con sus mandos en la pantalla de bloqueo y en el centro de control. Solo en
// la app de iPhone; en el navegador, los apuntes y los protocolos siguen con la voz del navegador (ui/voz.js).
//   <Escuchar clave="guia:fuerza" titulo="…" de="Guía" partes={() => partesDeGuia(g)} />
//   escuchar({ clave, titulo, de, partes }) · mandoEscucha('pausa' | 'seguir' | 'siguiente' | 'anterior' | 'parar')
//   useEscucha(clave) → { parte, total, pausa } mientras se escucha eso, o null
import { useEffect, useState } from 'preact/hooks';
import { pluginNativo } from './nativo.js';
import { Icono } from './comunes.jsx';

const P = () => pluginNativo('FbeApp');
export const hayEscuchaNativa = () => !!P()?.leerEnVoz;

let estado = { clave: null, leyendo: false, pausa: false, parte: 0, total: 0 };
const subs = new Set();
const avisar = () => subs.forEach((f) => f(estado));
let oyendo = false;
function oir() {
  const p = P();
  if (oyendo || !p?.addListener) return;
  oyendo = true;
  Promise.resolve(p.addListener('lectura', (d) => {
    const acaba = d?.estado === 'fin' || d?.estado === 'parada';
    estado = acaba ? { ...estado, leyendo: false, pausa: false }
      : { ...estado, leyendo: true, pausa: d?.estado === 'pausa', parte: Number(d?.parte) || 0, total: Number(d?.total) || estado.total };
    avisar();
  })).catch(() => { oyendo = false; });
}

export async function escuchar({ clave, titulo = '', de = '', partes = [], desde = 0 }) {
  const p = P();
  const lista = (typeof partes === 'function' ? partes() : partes) || [];
  if (!p?.leerEnVoz || !lista.length) return false;
  oir();
  try { await p.leerEnVoz({ titulo, de, partes: lista, desde }); } catch { return false; }
  estado = { clave, leyendo: true, pausa: false, parte: desde, total: Math.min(lista.length, 80) };
  avisar();
  return true;
}

export function mandoEscucha(accion) {
  const p = P();
  if (!p?.lecturaMando) return;
  Promise.resolve(p.lecturaMando({ accion })).catch(() => {});
  if (accion === 'parar') { estado = { ...estado, leyendo: false, pausa: false }; avisar(); }
}

export function useEscucha(clave) {
  const [e, setE] = useState(estado);
  useEffect(() => {
    subs.add(setE);
    setE(estado);
    // (al volver a la pantalla: si ya acabó mientras no se veía, se dice)
    const p = P();
    if (p?.lecturaEstado && estado.clave === clave && estado.leyendo) {
      Promise.resolve(p.lecturaEstado()).then((d) => { if (!d?.leyendo && estado.clave === clave) { estado = { ...estado, leyendo: false, pausa: false }; avisar(); } }).catch(() => {});
    }
    return () => { subs.delete(setE); };
  }, [clave]);
  return e.clave === clave && e.leyendo ? e : null;
}

// El botón y, mientras se escucha, sus mandos (pausa, la parte siguiente y parar)
export function Escuchar({ clave, titulo, de = '', partes, etiqueta = 'Escuchar' }) {
  const e = useEscucha(clave);
  if (!hayEscuchaNativa()) return null;
  if (!e) {
    return <button type="button" class="btn btn-peq escuchar-b" onClick={() => escuchar({ clave, titulo, de, partes })}><Icono n="altavoz" /> {etiqueta}</button>;
  }
  return (
    <div class="escuchar-mandos" role="group" aria-label={`Escuchando ${titulo}`}>
      <Icono n="altavoz" />
      <span class="mini num escuchar-parte">{e.total > 1 ? `Parte ${e.parte + 1} de ${e.total}` : 'Escuchando'}</span>
      <button type="button" class="btn btn-icono plano" onClick={() => mandoEscucha(e.pausa ? 'seguir' : 'pausa')} aria-label={e.pausa ? 'Seguir escuchando' : 'Pausar'}><Icono n={e.pausa ? 'play' : 'pausa'} /></button>
      {e.parte + 1 < e.total && <button type="button" class="btn btn-icono plano" onClick={() => mandoEscucha('siguiente')} aria-label="Parte siguiente"><Icono n="derecha" /></button>}
      <button type="button" class="btn btn-icono plano" onClick={() => mandoEscucha('parar')} aria-label="Dejar de escuchar"><Icono n="parar" /></button>
    </div>
  );
}
