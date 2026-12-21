// (1.0.11, W15) Las pegatinas del lobo FBE, a WhatsApp: en paquetes de 20 (los de cada chat de imágenes, p001-p020…), con
// los que ya tienen imagen (WhatsApp pide de 3 a 30 por paquete, de 512 × 512 y de 100 KB como mucho, y un icono de 96 × 96).
// Lo lleva el iPhone (Pegatinas.swift): el paquete va por el portapapeles y WhatsApp pregunta si lo quieres añadir.
import LISTA_PEG from '../../datos/imagenes-pegatinas.json';
import { conImagen, GRUPOS_PEGATINA } from '../../logica/pegatinas.js';
import { pluginNativo } from '../nativo.js';

const POR_PAQUETE = 20;
const nombreGrupo = (k) => GRUPOS_PEGATINA.find((g) => g.k === k)?.t || '';
const emojisDe = (e) => [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(String(e || ''))].map((x) => x.segment).filter((x) => x.trim()).slice(0, 3);

// Los paquetes que se pueden llevar: [{ n, id, nombre, pegatinas: [{ k, t, e }] }] (los que tienen 3 o más con imagen)
export function paquetesWhatsApp(lista = LISTA_PEG) {
  const con = conImagen(lista);
  const por = new Map();
  for (const p of con) {
    const n = Math.ceil(Number(p.k.slice(1)) / POR_PAQUETE);
    if (!por.has(n)) por.set(n, []);
    por.get(n).push(p);
  }
  return [...por].filter(([, ps]) => ps.length >= 3).sort(([a], [b]) => a - b).map(([n, ps]) => {
    const grupos = [...new Set(ps.map((p) => p.g))].map(nombreGrupo).filter(Boolean);
    return { n, id: `fbe-pegatinas-${n}`, nombre: `FBE · ${grupos.slice(0, 2).join(' y ')}`.slice(0, 60), pegatinas: ps.slice(0, 30) };
  });
}

async function base64De(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('No se ha podido leer una pegatina');
  const b = new Uint8Array(await r.arrayBuffer());
  if (b.length > 100 * 1024) throw new Error('Una pegatina pasa de 100 KB');
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
async function iconoDe(url) {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 96; c.height = 96;
  c.getContext('2d').drawImage(img, 0, 0, 96, 96);
  return c.toDataURL('image/png').split(',')[1];
}

// Lleva un paquete a WhatsApp. Devuelve { ok, error }
export async function llevarAWhatsApp(paquete) {
  const pl = pluginNativo('FbeApp');
  if (typeof pl?.pegatinasWhatsApp !== 'function') return { ok: false, error: 'Solo desde la app del iPhone' };
  const archivos = paquete.pegatinas.map((p) => LISTA_PEG[p.k]?.archivos || {});
  const stickers = await Promise.all(paquete.pegatinas.map(async (p, i) => ({ image_data: await base64De(archivos[i]['512']), emojis: emojisDe(p.e) })));
  const tray = await iconoDe(archivos[0]['256'] || archivos[0]['512']);
  return pl.pegatinasWhatsApp({ paquete: { identifier: paquete.id, name: paquete.nombre, publisher: 'Fuerza Basada en Evidencia', tray_image: tray, stickers } });
}
