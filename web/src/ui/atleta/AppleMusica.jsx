// (1.0.4, 15/12/2026) Tu música en la sesión, con Apple Music (solo en la app de iPhone, compilación 1.0.4 en adelante).
// Pelayo, 09:15: «la de tu música en la sesión». Lo nativo, en nativa/ios/App/App/Musica.swift (MusicKit): sus listas de
// Apple Music suenan con la app Música del iPhone, que sigue al bloquear o al salir de la app y pone sus mandos en la
// pantalla bloqueada. Aquí:
//   · AppleMusica: en la hoja «Tu música», conectar, elegir una de sus listas (se recuerda en este móvil) y «Que empiece al
//     empezar la sesión».
//   · MandoAppleMusica: durante la sesión, pausar, seguir y pasar a la siguiente; y, si lo pidió, la pone al abrir la sesión
//     (una vez por sesión).
import { useEffect, useState } from 'preact/hooks';
import { Icono } from '../comunes.jsx';
import { Interruptor } from '../Interruptor.jsx';
import { pluginNativo } from '../nativo.js';
import { vibrar } from '../hapticos.js';
import { Imagen, hayImagen } from '../Imagen.jsx';

const CLAVE = 'fbe-apple-musica';            // { id, nombre, auto }
const CLAVE_PUESTA = 'fbe-apple-musica-sesion'; // la sesión en la que ya se puso sola
export const leerElegida = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || 'null') || {}; } catch { return {}; } };
const guardarElegida = (d) => { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* */ } return d; };
const A = () => pluginNativo('FbeApp');
export const conAppleMusica = () => !!A()?.musicaEstado;

export function AppleMusica() {
  const [estado, setEstado] = useState(null);   // { permiso, sonando, titulo }
  const [listas, setListas] = useState(null);
  const [elegida, setElegida] = useState(leerElegida);
  const [error, setError] = useState(null);
  const cargar = async () => {
    const e = await A()?.musicaEstado?.().catch(() => null);
    setEstado(e || { permiso: 'no' });
    if (e?.permiso === 'si') setListas(((await A().musicaListas().catch(() => null))?.listas || []).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es')));
  };
  useEffect(() => { cargar(); }, []);
  if (!estado || estado.permiso === 'version') return null;
  const conectar = async () => { vibrar('toque'); await A().musicaPermiso().catch(() => null); cargar(); };
  const poner = async (l) => {
    vibrar('toque'); setError(null);
    const r = await A().musicaPoner({ id: l.id }).catch(() => null);
    if (r?.ok) { vibrar('hecho'); setElegida(guardarElegida({ ...elegida, id: l.id, nombre: l.nombre })); setEstado({ ...estado, sonando: true }); }
    else setError('No se ha podido poner esa lista. Comprueba que está en tu biblioteca de Apple Music.');
  };
  return (
    <section class="pila-s am-caja" aria-labelledby="am-tit">
      <div class="am-cab">
        {hayImagen('nat-musica') && <Imagen id="nat-musica" clase="ico-ilu" tamanos="44px" />}
        <h3 class="etq" id="am-tit">Apple Music</h3>
      </div>
      {estado.permiso === 'sin-pedir' && (
        <button type="button" class="btn btn-peq" onClick={conectar}><Icono n="altavoz" /> Conectar Apple Music</button>
      )}
      {estado.permiso === 'no' && <p class="peq secundario">Sin permiso para Apple Music: dalo en Ajustes del iPhone → FBE Equipo → Contenido multimedia y Apple Music.</p>}
      {estado.permiso === 'si' && (
        <>
          {listas && !listas.length && <p class="peq secundario">No tienes listas en tu biblioteca de Apple Music.</p>}
          {listas?.length > 0 && (
            <ul class="lista am-listas">
              {listas.map((l) => (
                <li key={l.id}>
                  <button type="button" class={`am-lista${elegida.id === l.id ? ' am-elegida' : ''}`} aria-pressed={elegida.id === l.id ? 'true' : 'false'} onClick={() => poner(l)}>
                    <Icono n={elegida.id === l.id ? 'hecho' : 'altavoz'} /> <span>{l.nombre}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {elegida.id && (
            <Interruptor id="am-auto" texto="Que empiece al empezar la sesión" valor={!!elegida.auto}
              alCambiar={(v) => setElegida(guardarElegida({ ...elegida, auto: !!v }))} />
          )}
          <p class="mini terciario">Suena con la app Música: sigue aunque bloquees el iPhone y la manejas también desde la pantalla bloqueada.</p>
        </>
      )}
      {error && <p class="peq aviso-texto" role="status">{error}</p>}
    </section>
  );
}

// Durante la sesión: pausar, seguir y la siguiente; y, si lo pidió, la pone al abrir la sesión (una vez por sesión)
export function MandoAppleMusica({ sesionId }) {
  const [sonando, setSonando] = useState(null);
  const elegida = leerElegida();
  useEffect(() => {
    let vivo = true;
    (async () => {
      const e = await A()?.musicaEstado?.().catch(() => null);
      if (!vivo || e?.permiso !== 'si') return;
      let puesta = null;
      try { puesta = sessionStorage.getItem(CLAVE_PUESTA); } catch { /* */ }
      if (elegida.auto && elegida.id && !e.sonando && puesta !== String(sesionId)) {
        try { sessionStorage.setItem(CLAVE_PUESTA, String(sesionId)); } catch { /* */ }
        const r = await A().musicaPoner({ id: elegida.id }).catch(() => null);
        if (vivo) setSonando(!!r?.ok);
        return;
      }
      setSonando(!!e.sonando);
    })();
    return () => { vivo = false; };
  }, [sesionId]);
  if (sonando == null || !elegida.id) return null;
  const mando = async (que) => { vibrar('toque'); const r = await A().musicaMando({ que }).catch(() => null); if (r) setSonando(!!r.sonando); };
  return (
    <span class="am-mando" role="group" aria-label={`Apple Music: ${elegida.nombre || 'tu lista'}`}>
      <button type="button" class="btn btn-icono plano" aria-label={sonando ? 'Pausar la música' : 'Seguir con la música'} onClick={() => mando(sonando ? 'pausa' : 'sigue')}><Icono n={sonando ? 'pausa' : 'play'} /></button>
      <button type="button" class="btn btn-icono plano" aria-label="Siguiente canción" onClick={() => mando('siguiente')}><Icono n="siguiente" /></button>
    </span>
  );
}
