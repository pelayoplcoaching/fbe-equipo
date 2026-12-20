// (mensajes con la app oficial, B62) Con la app abierta en otra pantalla, lo nuevo del chat llega en un aviso de la propia app,
// arriba, con la foto de quien escribe: tocarlo abre el chat; se aparta deslizándolo hacia arriba (o sola a los 5 s).
// n: lo sin leer del chat ahora; solo avisa cuando sube (nunca al abrir la app). En la app de iPhone, solo si la app ya no
// enseña el aviso del sistema con ella abierta (FbeApp.avisoPropio, desde la 1.0.9): así nunca salen dos.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, Avatar, Icono } from './comunes.jsx';
import { esApp, pluginNativo } from './nativo.js';
import { sinMovimiento } from './transiciones.js';
import { vibrar } from './hapticos.js';
import { extractoCita } from '../logica/mensajes.js';

export function AvisoDentro({ n = 0, listo = true, en = '', titulo = 'Tu coach te ha escrito', ultimo = null, texto = '', foto = null, nombre = 'Tu coach', alAbrir }) {
  const { api } = useApp();
  const antes = useRef(null);
  const [ver, setVer] = useState(null);
  const [fuera, setFuera] = useState(false);
  const dedo = useRef(null);
  const caja = useRef(null);
  const puede = !esApp() || !!pluginNativo('FbeApp')?.avisoPropio;
  useEffect(() => {
    const previo = antes.current;
    antes.current = listo ? n : null;
    if (previo == null || n <= previo || en === 'mensajes' || !puede || document.visibilityState !== 'visible') return;
    setFuera(false);
    setVer({ id: Date.now(), texto: ultimo ? extractoCita(ultimo, 90) : texto });
    vibrar('chat-llega', { sonido: false });
  }, [n, listo]);
  useEffect(() => { if (en === 'mensajes') setVer(null); }, [en]);
  useEffect(() => {
    if (!ver) return undefined;
    const t = setTimeout(() => setFuera(true), 5000);
    const t2 = setTimeout(() => setVer(null), 5300);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [ver?.id]);
  // la foto del coach (la misma que el chat), solo si hace falta
  const [fotoCoach, setFotoCoach] = useState(foto);
  useEffect(() => { if (ver && nombre === 'Tu coach' && !fotoCoach && !foto && api.fotoCoach) api.fotoCoach().then((f) => f && setFotoCoach(f)).catch(() => {}); }, [!!ver]);
  if (!ver) return null;
  const cerrar = () => { setFuera(true); setTimeout(() => setVer(null), sinMovimiento() ? 0 : 220); };
  const bajar = (e) => { dedo.current = { y0: e.clientY, dy: 0 }; };
  const mover = (e) => {
    const d = dedo.current;
    if (!d) return;
    d.dy = Math.min(0, e.clientY - d.y0);
    if (caja.current) caja.current.style.transform = `translateY(${d.dy}px)`;
  };
  const soltar = () => {
    const d = dedo.current;
    dedo.current = null;
    if (caja.current) caja.current.style.transform = '';
    if (d && d.dy < -28) cerrar();
  };
  return (
    <div ref={caja} class={`msjd ${fuera ? 'fuera' : ''}`} role="status" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
      <button type="button" class="msjd-b" onClick={() => { setVer(null); alAbrir?.(); }}>
        <Avatar nombre={nombre} foto={fotoCoach || foto} clase="msjd-foto" />
        <span class="pila-xs msjd-t"><strong>{titulo}</strong>{ver.texto && <span class="peq secundario">{ver.texto}</span>}</span>
      </button>
      <button type="button" class="btn btn-icono plano msjd-x" aria-label="Cerrar el aviso" onClick={cerrar}><Icono n="cerrar" /></button>
    </div>
  );
}
