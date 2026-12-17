// (18/12/2026) La ficha pública de un enlace de música (nombre y portada) y el nombre de una lista, aparte de Musica.jsx:
// Hoy los usa (el reto del mes) y así el resto de la música no se carga al abrir la app. Musica.jsx los reexporta.
import { useCarga } from '../comunes.jsx';
import { spotify, fichaVigente, portadaYoutube } from '../../logica/musica.js';
import { nombreMusica } from '../../logica/personal.js';

// ---------- La ficha pública de un enlace de Spotify (nombre y portada), recordada una semana en el dispositivo ----------
const CLAVE_FICHAS = 'fbe-fichas-musica';
const leerFichas = () => { try { return JSON.parse(localStorage.getItem(CLAVE_FICHAS) || '{}') || {}; } catch { return {}; } };
async function fichaSpotify(url) {
  if (!spotify(url)) return null;
  const todas = leerFichas();
  // (v0.129) la de hace más de una semana se pide otra vez, pero si no se puede (sin cobertura), vale la vieja
  const { usar, pedir } = fichaVigente(todas[url]);
  if (usar && !pedir) return usar;
  // (solo el enlace limpio: sin el ?si= de quien lo compartió)
  const s = spotify(url);
  let j;
  try {
    const r = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/${s.tipo}/${s.id}`)}`, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) return usar;
    j = await r.json();
  } catch { return usar; }
  const thumb = /^https:\/\/[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)\//i.test(String(j.thumbnail_url || '')) ? j.thumbnail_url : null;
  const f = { titulo: String(j.title || '').slice(0, 120), thumb, t: Date.now() };
  const nuevas = Object.fromEntries(Object.entries({ ...todas, [url]: f }).sort((a, b) => b[1].t - a[1].t).slice(0, 40));
  try { localStorage.setItem(CLAVE_FICHAS, JSON.stringify(nuevas)); } catch { /* sin almacenamiento: se pide otra vez */ }
  return f;
}
export function useFicha(url) {
  // (música 3) de un vídeo de YouTube, su portada (sin pedir nada: i.ytimg.com); el nombre, el del servicio
  return useCarga(() => (spotify(url) ? fichaSpotify(url).catch(() => null) : Promise.resolve(portadaYoutube(url) ? { titulo: null, thumb: portadaYoutube(url), t: Date.now() } : null)), [url]);
}

export function useNombreLista(url) {
  const ficha = useFicha(url);
  return url ? ficha.datos?.titulo || nombreMusica(url) : null;
}
