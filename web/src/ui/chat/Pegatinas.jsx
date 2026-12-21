// Las pegatinas del chat (W1-W3, migración 154; doc del proyecto «claude/propuesta-whatsapp-pegatinas.md»), como WhatsApp:
//   · el panel, junto a los emojis: recientes, favoritas (mantener pulsada una, o su menú en el chat), las de texto, las
//     clásicas de la Comunidad y las del lobo por grupos, con buscador (por palabra o por emoji). Tocar una la manda.
//   · el dibujo de una pegatina (en el chat, sin burbuja; en el panel; en las sugerencias)
//   · las sugerencias: si escribes un emoji solo, hasta tres pegatinas que lo llevan, encima del cuadro de escribir.
// Las del lobo entran cuando llega su imagen (datos/imagenes-pegatinas.json); mientras, el panel no las enseña.
import { useMemo, useRef, useState } from 'preact/hooks';
import { Icono } from '../comunes.jsx';
import { Pegatina } from '../pegatina-svg.jsx';
import LISTA_PEG from '../../datos/imagenes-pegatinas.json';
import { fuenteImagen } from '../../logica/imagenes.js';
import {
  GRUPOS_PEGATINA, CLASICAS, ESTILOS_TEXTO, MAX_TEXTO_PEGATINA, conImagen, buscarPegatinas, sugerenciasPorEmoji, rotuloPegatina,
  leerRecientesPeg, leerFavoritasPeg, alternarFavoritaPeg, textoParaPegatina, datosPegatina, pegatinaValida,
} from '../../logica/pegatinas.js';

const almacen = () => { try { return window.localStorage; } catch { return null; } };
const CON_IMAGEN = conImagen(LISTA_PEG);
const TODAS = [...CON_IMAGEN, ...CLASICAS];

// El dibujo de una pegatina. texto: lo que lleva el mensaje (el de una de texto; en las otras, por si no hay imagen)
export function DibujoPegatina({ k, texto = '', clase = '' }) {
  const rotulo = rotuloPegatina(k, texto) || String(texto || '').trim();
  if (k?.[0] === 'c' && pegatinaValida(k)) return <span class={`chp-dibujo ${clase}`}><Pegatina k={k.slice(2)} clase="chp-svg" /></span>;
  const f = k?.[0] === 'p' ? fuenteImagen(k, LISTA_PEG) : null;
  if (f) {
    return (
      <span class={`chp-dibujo ${clase}`}>
        <img class="chp-img" src={f.src} srcset={f.srcset} sizes="160px" width={f.ancho} height={f.alto} alt={`Pegatina: ${rotulo}`} loading="lazy" decoding="async" draggable={false} />
      </span>
    );
  }
  // Una de texto (o una del lobo que este móvil aún no tiene dibujada): lo que pone, con su estilo
  const estilo = /^t[1-4]$/.test(k || '') ? k : 't1';
  return <span class={`chp-dibujo chp-texto chp-${estilo} ${clase}`} role="img" aria-label={`Pegatina: ${rotulo}`}><span aria-hidden="true">{rotulo}</span></span>;
}

// (W3) Si lo escrito es un emoji solo: hasta tres pegatinas que lo llevan
export function SugerenciasPegatina({ texto, alEnviar }) {
  const lista = useMemo(() => sugerenciasPorEmoji(texto, CON_IMAGEN), [texto]);
  if (!lista.length) return null;
  return (
    <div class="chp-sugerencias" role="group" aria-label="Pegatinas para ese emoji">
      {lista.map((p) => (
        <button key={p.k} type="button" class="chp-boton chp-boton-peq" onMouseDown={(e) => e.preventDefault()} onClick={() => alEnviar(p.k, p.t)} aria-label={`Mandar la pegatina «${p.t}»`}>
          <DibujoPegatina k={p.k} texto={p.t} />
        </button>
      ))}
    </div>
  );
}

// Mantener pulsada una pegatina del panel (o el botón derecho): favorita sí o no
function usePulsacionLarga(alLarga) {
  const t = useRef(null);
  const larga = useRef(false);
  const parar = () => { clearTimeout(t.current); t.current = null; };
  return {
    onPointerDown: (e) => { if (e.button > 0) return; larga.current = false; parar(); t.current = setTimeout(() => { larga.current = true; alLarga(); }, 480); },
    onPointerUp: parar, onPointerLeave: parar, onPointerCancel: parar,
    onContextMenu: (e) => { e.preventDefault(); parar(); if (!larga.current) { larga.current = true; alLarga(); } },
    // el clic que sigue a una pulsación larga no manda la pegatina
    fueLarga: () => { const x = larga.current; larga.current = false; return x; },
  };
}

function BotonPegatina({ p, favorita, alEnviar, alFavorita }) {
  const pl = usePulsacionLarga(() => alFavorita(p.k));
  const { fueLarga, ...gestos } = pl;
  return (
    <button type="button" class={`chp-boton ${favorita ? 'chp-fav' : ''}`} {...gestos} onMouseDown={(e) => e.preventDefault()}
      onClick={() => { if (!fueLarga()) alEnviar(p.k, p.t); }}
      aria-label={`Mandar la pegatina «${p.t}»${favorita ? ' (favorita)' : ''}`}>
      <DibujoPegatina k={p.k} texto={p.t} />
      {favorita && <span class="chp-estrella" aria-hidden="true"><Icono n="estrella" /></span>}
    </button>
  );
}

// El panel. uid: de quién son las recientes y las favoritas (en este móvil). alEnviar(k, texto)
export function PanelPegatinas({ uid, alEnviar, alAviso = () => {} }) {
  const [recientes] = useState(() => leerRecientesPeg(almacen(), uid));
  const [favoritas, setFavoritas] = useState(() => leerFavoritasPeg(almacen(), uid));
  const grupos = useMemo(() => GRUPOS_PEGATINA.filter((g) => CON_IMAGEN.some((p) => p.g === g.k)), []);
  const pestanas = [
    ...(recientes.length ? [['recientes', 'Recientes', '🕘']] : []),
    ...(favoritas.length ? [['favoritas', 'Favoritas', '⭐']] : []),
    ['texto', 'De texto', 'Aa'],
    ['clasicas', 'Clásicas', '✨'],
    ...grupos.map((g) => [g.k, g.t, g.ico]),
  ];
  const [pest, setPest] = useState(() => (recientes.length ? 'recientes' : grupos[0]?.k || 'clasicas'));
  const actual = pestanas.find(([k]) => k === pest) || pestanas[0];
  const [q, setQ] = useState('');
  const [texto, setTexto] = useState('');
  const favorita = (k) => {
    const n = alternarFavoritaPeg(almacen(), uid, k);
    setFavoritas(n);
    alAviso(n.includes(k) ? 'Añadida a tus favoritas' : 'Quitada de tus favoritas');
  };
  const deClave = (k) => datosPegatina(k);
  const lista = q.trim() ? buscarPegatinas(q, TODAS)
    : actual[0] === 'recientes' ? recientes.map(deClave).filter(Boolean)
    : actual[0] === 'favoritas' ? favoritas.map(deClave).filter(Boolean)
    : actual[0] === 'clasicas' ? CLASICAS
    : CON_IMAGEN.filter((p) => p.g === actual[0]);
  const tx = textoParaPegatina(texto);
  const tecla = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = pestanas.findIndex(([k]) => k === actual[0]);
    const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + pestanas.length) % pestanas.length;
    setPest(pestanas[j][0]);
    setTimeout(() => document.getElementById(`chp-tab-${pestanas[j][0]}`)?.focus(), 0);
  };
  return (
    <div class="chp-panel" role="group" aria-label="Pegatinas">
      <div class="chp-busca">
        <Icono n="buscar" />
        <input type="search" class="chp-busca-campo" value={q} placeholder="Buscar pegatinas" aria-label="Buscar pegatinas (por palabra o por emoji)"
          enterkeyhint="search" onInput={(e) => setQ(e.currentTarget.value)} />
      </div>
      {!q.trim() && (
        <div class="chp-pestanas" role="tablist" aria-label="Grupos de pegatinas" onKeyDown={tecla}>
          {pestanas.map(([k, t, ico]) => (
            <button key={k} type="button" role="tab" id={`chp-tab-${k}`} aria-selected={k === actual[0] ? 'true' : 'false'} aria-controls="chp-rejilla"
              tabIndex={k === actual[0] ? 0 : -1} aria-label={t} title={t} onClick={() => setPest(k)}>
              <span aria-hidden="true">{ico}</span>
            </button>
          ))}
        </div>
      )}
      <div class="chp-cuerpo" role={q.trim() ? undefined : 'tabpanel'} id="chp-rejilla" aria-labelledby={q.trim() ? undefined : `chp-tab-${actual[0]}`}>
        {!q.trim() && actual[0] === 'texto' ? (
          <div class="chp-texto-hacer">
            <label class="mini secundario" for="chp-texto-campo">Escribe lo que pondrá (hasta {MAX_TEXTO_PEGATINA} letras) y toca un estilo para mandarla</label>
            <textarea id="chp-texto-campo" class="area chp-texto-campo" rows={2} maxLength={MAX_TEXTO_PEGATINA + 20} value={texto} placeholder="¡Vamos, a por ello!"
              onInput={(e) => setTexto(e.currentTarget.value)} />
            {texto.trim() && tx.error && <p class="mini chp-error" role="alert">{tx.error}</p>}
            <div class="chp-estilos" role="group" aria-label="Estilos">
              {ESTILOS_TEXTO.map((s) => (
                <button key={s.k} type="button" class="chp-boton chp-estilo" disabled={!tx.texto} onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { if (tx.texto) { alEnviar(s.k, tx.texto); setTexto(''); } }} aria-label={`Mandar «${tx.texto || 'tu texto'}» con el estilo ${s.t}`}>
                  <DibujoPegatina k={s.k} texto={tx.texto || 'Tu texto'} />
                </button>
              ))}
            </div>
          </div>
        ) : lista.length ? (
          <div class="chp-rejilla">
            {lista.map((p) => <BotonPegatina key={p.k} p={p} favorita={favoritas.includes(p.k)} alEnviar={alEnviar} alFavorita={favorita} />)}
          </div>
        ) : (
          <p class="peq secundario chp-vacio">{q.trim() ? 'Ninguna pegatina con eso. Prueba con otra palabra o con un emoji.' : 'Mantén pulsada una pegatina para tenerla aquí.'}</p>
        )}
        {!q.trim() && actual[0] !== 'texto' && lista.length > 0 && <p class="mini terciario chp-pista">Mantén pulsada una para añadirla a tus favoritas.</p>}
      </div>
    </div>
  );
}
