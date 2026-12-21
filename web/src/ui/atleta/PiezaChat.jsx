// (iPhone 1.0.10, F28) «Tu coach»: deja para el widget (logica/widgets.js, piezaChat) cuántos mensajes suyos tienes sin leer,
// cuándo te escribió por última vez y su nombre de pila. Nunca el texto. Solo en la app, con coach (FBE Esencial y el modo
// atleta del coach, no). Al llegarle un mensaje del coach con la app cerrada, la extensión de avisos suma uno
// (AlmacenWidgets.sumarMensajeCoach); al abrir la app, esto vuelve a poner lo de verdad.
import { useApp, useCarga } from '../comunes.jsx';
import { useEffect, useState } from 'preact/hooks';
import { usePiezaWidget, esApp } from '../nativo.js';

export function PiezaChat({ noLeidos = null, dia = '' }) {
  const { api, atleta } = useApp();
  const app = esApp() && Array.isArray(noLeidos);
  const primero = app ? noLeidos[0]?.creado_en || '' : '';
  const d = useCarga(() => (app ? Promise.all([
    primero ? Promise.resolve(primero) : api.ultimaVezDeTuCoach?.(atleta.id).catch(() => null),
    api.nombreCoach?.().catch(() => null),
  ]).then(([ultimo, nombre]) => ({ ultimo: ultimo || null, nombre: nombre || null })) : Promise.resolve(null)), [app, atleta?.id, dia, primero]);
  usePiezaWidget('chat', app && d.datos ? { sinLeer: noLeidos.length, ultimo: d.datos.ultimo, nombre: d.datos.nombre } : null);
  // (1.0.10, F27) y, si lo ha encendido, los últimos mensajes al Apple Watch (al abrir, al llegar uno nuevo y al encenderlo)
  const [encendido, setEncendido] = useState(0);
  useEffect(() => {
    const f = () => setEncendido((n) => n + 1);
    window.addEventListener('fbe-reloj-mensajes', f);
    return () => window.removeEventListener('fbe-reloj-mensajes', f);
  }, []);
  useEffect(() => {
    if (!app || !d.datos) return;
    import('../reloj-mensajes.js').then(async (r) => {
      if (!r.relojMensajesActivo(api.uid?.())) return;
      const lista = await api.ultimosDelChatReloj?.(atleta.id).catch(() => null);
      if (lista) await r.mandarAlReloj({ uid: api.uid?.(), lista, coach: d.datos.nombre });
    }).catch(() => {});
  }, [app, d.datos, primero, dia, encendido]);
  return null;
}
