// (1.0.5, punto 13; migración 134) La racha compartida (la racha de cada uno es Racha.jsx): hasta cinco personas (de FBE Esencial o de FBE Equipo) unidas por
// un código. Una semana suma si cada uno hace al menos la mitad de sus sesiones (una semana en pausa o sin sesiones no la
// rompe). De los demás solo se ve su nombre de pila y si ha cumplido su semana. Un toque por semana a cada uno.
//   RachaHoy: en Hoy, sus rachas (si está en alguna) y, si llega por el enlace de invitación (#hoy/racha-<código>), la hoja
//   para unirse. FilaRacha: la entrada de Perfil (crear, unirse, invitar). HojaRacha: todo lo demás.
// Estilos: en línea (objeto R), para no engordar la hoja común.
import { useEffect, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, IcoIos } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import * as juntos from '../../datos/api-juntos.js';
import { RACHA, limpiarCodigo, codigoValido, codigoDeEnlace, enlaceRacha, textoSemanas, todosCumplen, lesFalta, RESULTADO_UNIRSE, RESULTADO_TOQUE } from '../../logica/juntos.js';
import { WEB_APP } from '../../logica/version-nativa.js';

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const claveEn = (id) => `fbe-racha-en:${id}`;
const R = {
  caja: 'display:grid;gap:10px',
  cabeza: 'display:flex;align-items:center;gap:10px',
  cifra: 'font-variant-numeric:tabular-nums;font-weight:700;font-size:1.35rem;line-height:1',
  gente: 'display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:0;padding:0',
  persona: 'display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;border-radius:999px;background:color-mix(in srgb, currentColor 7%, transparent)',
  punto: (si) => `display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;box-sizing:border-box;${si ? 'background:var(--ok-solido);color:#fff' : 'border:2px dashed color-mix(in srgb, currentColor 35%, transparent)'}`,
  codigo: 'font-family:ui-monospace,Menlo,monospace;font-size:1.4rem;letter-spacing:.2em;font-weight:700',
};

function Personas({ r, tocar = null, ocupado = false }) {
  return (
    <ul style={R.gente} aria-label="Cómo va cada uno esta semana">
      {r.miembros.map((m) => (
        <li key={m.id} style={R.persona}>
          <span style={R.punto(m.cumplida)} aria-hidden="true">{m.cumplida && <Icono n="hecho" width="12" height="12" />}</span>
          <span class="peq">{m.yo ? 'Tú' : m.nombre || 'Sin nombre'}<span class="sr">{m.cumplida ? ': semana cumplida' : ': aún no'}</span></span>
          {tocar && !m.yo && !m.cumplida && (m.toque
            ? <span class="mini terciario">· toque dado</span>
            : <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => tocar(r, m)}>Dar un toque</button>)}
        </li>
      ))}
    </ul>
  );
}

// La tarjeta de una racha: semanas seguidas, quién ha cumplido y los toques
function TarjetaRacha({ r, recargar, abrir = null }) {
  const { backend, aviso } = useApp();
  const [ocupado, una] = useUnaVez();
  const tocar = (rr, m) => una(async () => {
    try { const x = await juntos.toqueRacha(backend, rr.id, m.id); aviso((RESULTADO_TOQUE[x] || RESULTADO_TOQUE.no)(m.nombre)); recargar(); } catch (e) { aviso(e.message, 'error'); }
  });
  const todos = todosCumplen(r), falta = lesFalta(r);
  return (
    <section class="panel panel-pad" style={R.caja} aria-label="Racha compartida">
      <div style={R.cabeza}>
        <Icono n="llama" width="22" height="22" />
        <span style={R.cifra}>{r.semanas}</span>
        <span class="pila-xs" style="flex:1">
          <strong class="peq">{r.semanas === 1 ? 'semana seguida juntos' : 'semanas seguidas juntos'}</strong>
          <span class="mini terciario">{todos ? 'Esta semana ya suma: la habéis cumplido todos.' : falta.length ? 'Suma cuando cada uno haga al menos la mitad de sus sesiones.' : 'Te falta a ti: con la mitad de tus sesiones, suma.'}</span>
        </span>
        {abrir && <button type="button" class="btn btn-icono plano" onClick={abrir} aria-label="Ver la racha"><Icono n="derecha" /></button>}
      </div>
      <Personas r={r} tocar={tocar} ocupado={ocupado} />
    </section>
  );
}

export function RachaHoy() {
  const { backend, atleta } = useApp();
  const [codigo, setCodigo] = useState(() => (typeof location !== 'undefined' ? codigoDeEnlace(location.hash) : null));
  useEffect(() => {
    const oir = () => { const c = codigoDeEnlace(location.hash); if (c) setCodigo(c); };
    window.addEventListener('hashchange', oir);
    return () => window.removeEventListener('hashchange', oir);
  }, []);
  // (solo pregunta a la base si está en alguna racha o llega con un código: al resto no le cuesta nada)
  const en = leer(claveEn(atleta.id)) === '1';
  const rachas = useCarga(() => (en ? juntos.misRachas(backend).catch(() => null) : Promise.resolve(null)), [atleta.id, en], { recuerdo: en ? `rachas:${atleta.id}` : null });
  const [hoja, setHoja] = useState(false);
  useEffect(() => { if (Array.isArray(rachas.datos) && !rachas.datos.length) guardar(claveEn(atleta.id), null); }, [rachas.datos]);
  const cerrar = () => {
    setHoja(false); setCodigo(null); rachas.recargar(true);
    try { if (codigoDeEnlace(location.hash)) history.replaceState(history.state, '', '#hoy'); } catch { /* */ }
  };
  const lista = rachas.datos || [];
  return (
    <>
      {lista.map((r) => <TarjetaRacha key={r.id} r={r} recargar={() => rachas.recargar(true)} abrir={() => setHoja(true)} />)}
      {(hoja || codigo) && <HojaRacha codigo={codigo} alCerrar={cerrar} />}
    </>
  );
}

export function FilaRacha() {
  const [abierta, setAbierta] = useState(false);
  return (
    <li class="panel-pad pila-s">
      <div class="separa">
        <div class="fila-ios-izq"><IcoIos n="llama" /><div><div>Racha compartida</div>
          <div class="peq terciario">Con hasta cuatro personas más: cada semana que cumplís todos, suma</div></div></div>
        <button class="btn btn-peq" onClick={() => setAbierta(true)}>Ver</button>
      </div>
      {abierta && <HojaRacha alCerrar={() => setAbierta(false)} />}
    </li>
  );
}

export function HojaRacha({ codigo = null, alCerrar }) {
  const { backend, atleta, aviso } = useApp();
  const rachas = useCarga(() => juntos.misRachas(backend).catch(() => null), [atleta.id]);
  const [escrito, setEscrito] = useState(codigo || '');
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const [saliendo, setSaliendo] = useState(null);
  useEffect(() => { if (Array.isArray(rachas.datos)) guardar(claveEn(atleta.id), rachas.datos.length ? '1' : null); }, [rachas.datos]);
  const sin134 = !rachas.cargando && rachas.datos === null;
  const lista = rachas.datos || [];
  const c = limpiarCodigo(escrito);
  const unirse = () => una(async () => {
    setError(null);
    try {
      const x = await juntos.unirseRacha(backend, c);
      if (x === 'ok' || x === 'ya') { aviso(RESULTADO_UNIRSE[x]); setEscrito(''); rachas.recargar(true); } else setError(RESULTADO_UNIRSE[x] || RESULTADO_UNIRSE.no);
    } catch (e) { setError(e.message); }
  });
  const crear = () => una(async () => { try { await juntos.crearRacha(backend); rachas.recargar(true); aviso('Racha creada: invita con el código o el enlace'); } catch (e) { aviso(e.message, 'error'); } });
  const invitar = async (r) => {
    const url = enlaceRacha(WEB_APP, r.codigo);
    const texto = `¿Hacemos racha en FBE? Cada semana que los dos cumplamos nuestras sesiones, suma. Únete con el código ${r.codigo}:`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Racha compartida', text: texto, url }); return; }
      await navigator.clipboard.writeText(`${texto} ${url}`); aviso('Invitación copiada: pégala en un mensaje');
    } catch (e) { if (e?.name !== 'AbortError') aviso('No se ha podido compartir: dale el código a mano', 'error'); }
  };
  const salir = (r) => una(async () => { try { await juntos.salirRacha(backend, r.id); setSaliendo(null); rachas.recargar(true); aviso('Has salido de la racha'); } catch (e) { aviso(e.message, 'error'); } });
  const silencio = (r, si) => una(async () => { try { await juntos.silencioRacha(backend, r.id, si); rachas.recargar(true); } catch (e) { aviso(e.message, 'error'); } });
  return (
    <Hoja titulo="Racha compartida" alCerrar={alCerrar}>
      <div class="pila">
        <Imagen id="esencial-racha-compartida" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
        <p class="secundario">Entrenad «juntos» aunque cada uno vaya a lo suyo. Cada semana en que todos hacéis al menos la mitad de vuestras sesiones, la racha suma. Una semana en pausa o sin sesiones no la rompe. Va por semanas, no por días: descansar también cuenta.</p>
        <p class="mini terciario">Los demás solo ven tu nombre de pila y si has cumplido tu semana: ni tus kilos ni tus sesiones. Puedes darle un toque a quien le falte, una vez por semana.</p>
        {sin134 ? <p class="peq secundario">La racha compartida aún no está lista. Vuelve a mirarlo en unos días.</p> : <>
          {lista.map((r) => {
            const yo = r.miembros.find((m) => m.yo);
            return (
              <div key={r.id} class="pila-s">
                <TarjetaRacha r={r} recargar={() => rachas.recargar(true)} />
                {r.miembros.length < RACHA.max && (
                  <div class="pila-xs">
                    <span class="mini terciario">Código para invitar ({RACHA.max - r.miembros.length === 1 ? 'cabe 1 persona más' : `caben ${RACHA.max - r.miembros.length} personas más`})</span>
                    <span class="fila-envolver" style="align-items:center"><span style={R.codigo}>{r.codigo}</span><button type="button" class="btn btn-peq" onClick={() => invitar(r)}><Icono n="compartir" /> Invitar</button></span>
                  </div>
                )}
                <label class="peq" style="display:flex;gap:8px;align-items:center"><input type="checkbox" checked={!!yo?.silencio} disabled={ocupado} onChange={(e) => silencio(r, e.currentTarget.checked)} /> Sin toques (no te llegan avisos de los demás)</label>
                {saliendo === r.id
                  ? <span class="fila-envolver"><span class="peq">¿Salir de esta racha?</span><button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={() => salir(r)}>Salir</button><button type="button" class="btn btn-peq" onClick={() => setSaliendo(null)}>Cancelar</button></span>
                  : <button type="button" class="btn-texto mini" style="justify-self:start" onClick={() => setSaliendo(r.id)}>Salir de la racha</button>}
              </div>
            );
          })}
          <section class="pila-s" aria-labelledby="racha-unir-t">
            <strong id="racha-unir-t">{lista.length ? 'Unirte a otra' : 'Unirte con un código'}</strong>
            <span class="fila-envolver">
              <input class="entrada" style="max-width:10rem;text-transform:uppercase;letter-spacing:.15em" value={escrito} maxlength="8" autocapitalize="characters" autocomplete="off" onInput={(e) => setEscrito(e.currentTarget.value)} placeholder="ABC234" aria-label="Código de la racha" />
              <button type="button" class="btn btn-primario btn-peq" disabled={ocupado || !codigoValido(c)} onClick={unirse}>Unirme</button>
            </span>
            {error && <p class="error" role="alert">{error}</p>}
          </section>
          {lista.length < RACHA.rachasPorPersona && (
            <button type="button" class={lista.length ? 'btn' : 'btn btn-primario btn-grande'} disabled={ocupado || rachas.cargando} onClick={crear}><Icono n="llama" /> {lista.length ? 'Crear otra racha' : 'Crear una racha'}</button>
          )}
        </>}
      </div>
    </Hoja>
  );
}
