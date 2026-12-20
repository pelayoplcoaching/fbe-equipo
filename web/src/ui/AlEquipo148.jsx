// (148, 20/12/2026) «Compartir en el equipo» desde una guía de Aprende o desde un protocolo: solo con la 148 en la base y a
// quien está en la comunidad. Pequeño a propósito (lo cargan Aprende y Protocolos): lo que lo publica (datos/api-comunidad1219.js)
// se pide al compartir.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from './comunes.jsx';
import { MAX_POST } from '../logica/comunidad.js';
import { protocoloCompartible } from '../logica/comunidad-148.js';

function usePuedeCompartir148(activo) {
  const { api } = useApp() || {};
  const r = useCarga(async () => {
    if (!activo || !api || (await api.comunidad148?.().catch(() => false)) !== true) return false;
    const m = await api.miembroComunidad().catch(() => null);
    return !!m && !m.salido_en && !m.bloqueado;
  }, [activo]);
  return !!r.datos;
}
function useHoja148() {
  const [hoja, setHoja] = useState(null);
  const abrir = (props) => setHoja(props);
  const pintar = hoja ? <HojaCompartir148 {...hoja} alCerrar={() => setHoja(null)} /> : null;
  return [abrir, pintar];
}

export function BotonGuiaAlEquipo({ guia }) {
  const puede = usePuedeCompartir148(!!guia?.id);
  const [abrir, hoja] = useHoja148();
  if (!puede) return null;
  return (
    <>
      <button type="button" class="btn btn-peq c48-al-equipo" onClick={() => abrir({ tipo: 'guia', id: guia.id, titulo: guia.titulo })}><Icono n="equipo" /> Compartir en el equipo</button>
      {hoja}
    </>
  );
}

// En la barra de la ficha de un protocolo, redondo como los de al lado (solo los que se comparten)
export function BotonProtocoloAlEquipo({ p, clase = '', estilo = null }) {
  const puede = usePuedeCompartir148(protocoloCompartible(p?.id));
  const [abrir, hoja] = useHoja148();
  if (!puede) return null;
  return (
    <>
      <button type="button" class={clase} aria-label="Compartir en el equipo" onClick={() => abrir({ tipo: 'protocolo', id: p.id, titulo: p.titulo })}><Icono n="equipo" style={estilo} /></button>
      {hoja}
    </>
  );
}

// La hoja: unas palabras, si quiere, y al muro
function HojaCompartir148({ tipo, id, titulo, alCerrar }) {
  const { api, backend, aviso } = useApp();
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const compartir = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        const { comunidad1219 } = await import('../datos/api-comunidad1219.js');
        const c19 = comunidad1219(api, backend);
        if (tipo === 'guia') await c19.compartirGuia(id, texto); else await c19.compartirProtocolo(id, texto);
        aviso(tipo === 'guia' ? 'Guía compartida en el muro del equipo' : 'Protocolo compartido en el muro del equipo');
        alCerrar();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo="Compartir en el equipo" alCerrar={alCerrar}>
      <form class="pila" onSubmit={compartir}>
        <p class="secundario peq">{tipo === 'guia' ? `«${titulo}» sale en el muro con su tarjeta, para que quien quiera la abra.` : `«${titulo}» sale en el muro con su tarjeta. Solo el protocolo: nada de lo que llevas marcado.`}</p>
        <div class="campo"><label for="c48-comp">Unas palabras (si quieres)</label>
          <textarea id="c48-comp" class="area" rows={3} maxLength={MAX_POST} value={texto} placeholder={tipo === 'guia' ? 'Me ha aclarado mucho lo del volumen' : 'Llevo una semana y lo noto'} onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        <button class="btn btn-primario" disabled={ocupado}><Icono n="enviar" /> Compartir</button>
      </form>
    </Hoja>
  );
}
