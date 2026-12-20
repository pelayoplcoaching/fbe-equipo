// (151, 20/12/2026) «Entrenamos a la vez», en la sesión: si estás en uno que está en marcha, una tira con cuántas series
// lleva cada uno (solo cuántas) y un 👋 para chocarle la mano; y si alguien te la choca, un aviso. Lo carga la sesión
// aparte (perezoso) y pide lo de la comunidad solo si la base tiene la 151. Pregunta cada medio minuto mientras está en
// marcha; si no estás en ninguno, cada cinco.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from './comunes.jsx';
import { enMarchaMio, companeros, lineaSesion, textoChoque } from '../logica/comunidad-151.js';

export function JuntosSesion() {
  const { api, backend, aviso } = useApp() || {};
  const [j, setJ] = useState(null);
  const c19 = useRef(null);
  const desde = useRef(new Date().toISOString());
  const [chocando, setChocando] = useState('');
  useEffect(() => {
    let vivo = true, t = null;
    const otraVez = (ms) => { if (vivo) t = setTimeout(mirar, ms); };
    async function mirar() {
      try {
        if (!c19.current) {
          if (!api || (await api.comunidad151?.().catch(() => false)) !== true) return;
          const { comunidad1219 } = await import('../datos/api-comunidad1219.js');
          c19.current = comunidad1219(api, backend);
        }
        const mia = enMarchaMio(await c19.current.juntos());
        if (!vivo) return;
        setJ(mia);
        if (mia) {
          const llegan = await c19.current.choquesMios(desde.current);
          if (llegan.length && vivo) {
            desde.current = llegan[llegan.length - 1].en;
            for (const c of llegan.slice(-2)) aviso?.(textoChoque(c));
          }
        }
        otraVez(mia ? 30000 : 300000);
      } catch { otraVez(120000); }
    }
    mirar();
    return () => { vivo = false; clearTimeout(t); };
  }, []);
  if (!j) return null;
  const chocar = async (m) => {
    if (chocando) return;
    setChocando(m.perfil_id);
    try { await c19.current.chocar(j.id, m.perfil_id); aviso?.(`Mano chocada con ${m.nombre} 👋`); } catch (err) { aviso?.(err.message, 'error'); }
    setChocando('');
  };
  return (
    <section class="c51s" aria-label="Entrenando a la vez">
      <span class="c51s-punto" aria-hidden="true" />
      <span class="peq c51s-t">{lineaSesion(j)}</span>
      <span class="c51s-manos">
        {companeros(j).slice(0, 4).map((m) => (
          <button key={m.perfil_id} type="button" class="c51s-mano" disabled={!!chocando} aria-label={`Chocar la mano a ${m.nombre}`} onClick={() => chocar(m)}>
            👋 <span class="mini">{m.nombre.split(' ')[0]}</span>
          </button>
        ))}
      </span>
    </section>
  );
}
