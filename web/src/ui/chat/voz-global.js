// (W11, 21/12/2026) Como WhatsApp: si sales del chat con una nota de voz sonando, sigue sonando con una barrita arriba
// (pausa, cuánto va y cerrar). Al salir, la burbuja se desmonta (y su audio se para); aquí se sigue con otro, desde donde
// iba y a la misma velocidad. Al tocar otra nota, o al acabar, la barrita se va. Sin dependencias: se pinta a mano.
let actual = null;   // { audio, barra }

const mmss = (s) => { const n = Math.max(0, Math.floor(Number(s) || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

export function pararVozGlobal() {
  if (!actual) return;
  const { audio, barra } = actual;
  actual = null;
  try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch { /* */ }
  try { barra.remove(); } catch { /* */ }
}

export const vozGlobalSonando = () => !!actual && !actual.audio.paused;

// src: el enlace que ya sonaba; desde: el segundo; vel: la velocidad; titulo: «Nota de voz de Pelayo»
export function seguirSonando({ src, desde = 0, vel = 1, titulo = 'Nota de voz', total = 0 }) {
  if (!src || typeof document === 'undefined') return false;
  pararVozGlobal();
  const audio = new Audio();
  audio.preload = 'auto';
  audio.src = src;
  audio.playbackRate = vel;
  const barra = document.createElement('div');
  barra.className = 'cht2-mini-voz';
  barra.setAttribute('role', 'region');
  barra.setAttribute('aria-label', 'Nota de voz sonando');
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'cht2-mini-voz-b';
  const nombre = document.createElement('span');
  nombre.className = 'cht2-mini-voz-t';
  nombre.textContent = titulo;
  const tiempo = document.createElement('span');
  tiempo.className = 'cht2-mini-voz-n';
  tiempo.setAttribute('aria-live', 'off');
  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'cht2-mini-voz-x';
  cerrar.setAttribute('aria-label', 'Parar la nota de voz');
  cerrar.textContent = '\u2715';
  // (audios, A5) retroceder y adelantar 10 s
  const salto = (d, etq, txt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cht2-mini-voz-s';
    b.setAttribute('aria-label', etq);
    b.textContent = txt;
    b.addEventListener('click', () => { try { const fin = Number.isFinite(audio.duration) ? audio.duration : total || 0; audio.currentTime = Math.max(0, Math.min(fin || audio.currentTime + d, audio.currentTime + d)); } catch { /* */ } });
    return b;
  };
  const atras = salto(-10, 'Retroceder 10 segundos', '\u221210');
  const alante = salto(10, 'Adelantar 10 segundos', '+10');
  const pintar = () => {
    const sonando = !audio.paused;
    boton.textContent = sonando ? '\u275A\u275A' : '\u25B6';
    boton.setAttribute('aria-label', sonando ? 'Pausar la nota de voz' : 'Seguir escuchando la nota de voz');
    const t = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : total;
    tiempo.textContent = t ? `${mmss(audio.currentTime)} / ${mmss(t)}` : mmss(audio.currentTime);
  };
  boton.addEventListener('click', () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });
  cerrar.addEventListener('click', pararVozGlobal);
  audio.addEventListener('play', pintar);
  audio.addEventListener('pause', pintar);
  audio.addEventListener('timeupdate', pintar);
  audio.addEventListener('ended', pararVozGlobal);
  audio.addEventListener('error', pararVozGlobal);
  audio.addEventListener('loadedmetadata', () => { try { if (desde > 0.3) audio.currentTime = desde; } catch { /* */ } }, { once: true });
  barra.append(boton, nombre, atras, tiempo, alante, cerrar);
  document.body.appendChild(barra);
  actual = { audio, barra };
  pintar();
  audio.play().catch(() => pintar());
  return true;
}

// Al cerrar la sesión, nada sigue sonando
if (typeof window !== 'undefined') window.addEventListener('fbe-voz-olvidar', pararVozGlobal);
