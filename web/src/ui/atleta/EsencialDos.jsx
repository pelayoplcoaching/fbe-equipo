// (27/12/2026, las seis mejoras de FBE Esencial, 5; clave 'dos_regalo', migración 158) El plan para dos y el regalo:
//   DosRegaloHoy: en Hoy, lo que toca (invitar a la otra persona, su enlace, el regalo y hasta cuándo dura, o el código del enlace que
//   acaba de abrir). GrupoDosRegalo: lo mismo, siempre a mano, en Ajustes. HojaDos: invitar, mandar el enlace y separarse.
//   HojaCodigo: usar un código en la cuenta que ya tiene. AvisoPagoDos y BajaDos: lo que se dice en «Tu suscripción» a quien va en el
//   plan de otra persona o de regalo.
// Las frases y las reglas, en logica/dos-esencial.js. Aquí no se compra nada: se compra en la web. Estilos: dos-esencial.css (dos-*).
import { useEffect, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, GrupoIos, FilaIos } from '../comunes.jsx';
import { esApp, plataformaApp } from '../nativo.js';
import { hoyISO } from '../../logica/fechas.js';
import { WEB_APP } from '../../logica/version-nativa.js';
import { CORREO_CONTACTO } from '../../logica/esencial.js';
import { URL_ESENCIAL } from '../../logica/plan-navegador.js';
import { encendido } from '../../logica/esencial-respuestas.js';
import { conPrevia } from '../../logica/manual-ruta.js';
import { CLAVE_DOS, avisoDos, avisoRegalo, mensajeDos, resultadoCodigo, TEXTOS_DOS as D, TEXTOS_REGALO as R, TEXTOS_CODIGO as C } from '../../logica/dos-esencial.js';
import { dosYRegalo, invitarSegunda, separarse, usarCodigo, valeCodigo } from '../../datos/api-dos.js';
import { invitacionDelEnlace, olvidarEnlace } from '../enlace-codigo.js';
import { Arte } from './EsencialArte.jsx';

const pila = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
export function useDosRegalo() {
  const { backend, atleta } = useApp();
  return useCarga(() => dosYRegalo(backend).catch(() => null), [atleta?.id]);
}

// Cómo seguir cuando se acaba: en la web, la página de FBE Esencial; en una app de tienda, sin mandar a otra forma de pago
function Seguir({ vale = null }) {
  if (esApp()) return <><span class="peq secundario">Si tienes cualquier duda, escribe a <a href={`mailto:${CORREO_CONTACTO}`}>{CORREO_CONTACTO}</a>.</span>{vale}</>;
  return (
    <>
      <span class="peq secundario">{R.seguir}</span>
      <span class="fila-envolver">
        <a class="btn btn-peq" href={URL_ESENCIAL} target="_blank" rel="noopener"><Icono n="enlace" /> Ver FBE Esencial</a>
        {vale}
      </span>
    </>
  );
}

// ---------- En Hoy ----------
export function DosRegaloHoy() {
  const { atleta, backend } = useApp();
  const d = useDosRegalo();
  const [codigo, setCodigo] = useState(null);
  const [hoja, setHoja] = useState(null);   // 'dos' | 'codigo'
  const [visto, setVisto] = useState(0);
  // el código del enlace que acaba de abrir: solo si vale (quien vuelve a abrir el de su propia invitación no ve nada)
  useEffect(() => {
    const c = invitacionDelEnlace()?.codigo;
    if (c) valeCodigo(backend, c).then((si) => { if (si) setCodigo(c); else olvidarEnlace(); });
  }, []);
  if (!d.datos) return null;   // (al releer se queda lo que había: la hoja abierta no se cierra)
  const hoy = hoyISO(), { dos, regalo } = d.datos;
  const aDos = avisoDos(dos), aReg = avisoRegalo(regalo, hoy);
  const k = aReg ? `fbe-regalo-visto:${atleta.id}:${aReg}:${String(regalo.hasta).slice(0, 10)}` : null;
  const cerrar = () => { setHoja(null); };
  const releer = () => d.recargar?.();
  const vale = aReg && aReg !== 'acabado' ? <button type="button" class="btn btn-peq plano dos-bt" onClick={() => { guardar(k, '1'); setVisto(1); }}>Vale</button> : null;
  return (
    <>
      {codigo && (
        <section class="dos-caja" aria-label={C.titulo} data-dos="codigo">
          <Arte id="esencial-codigo" />
          <strong>{C.titulo}</strong>
          <span class="peq">{C.cuerpo}</span>
          <span class="fila-envolver">
            <button type="button" class="btn btn-primario btn-peq" onClick={() => setHoja('codigo')}>{C.boton}</button>
            <button type="button" class="btn btn-peq plano" onClick={() => { olvidarEnlace(); setCodigo(null); }}>Ahora no</button>
          </span>
        </section>
      )}
      {aDos && (
        <section class="dos-caja" aria-label={D.titulo} data-dos={aDos}>
          <Arte id={aDos === 'invitar' ? 'esencial-dos' : 'esencial-dos-esperando'} />
          <strong>{D.titulo}</strong>
          <span class="peq">{aDos === 'invitar' ? D.sin : aDos === 'esperando' ? D.esperando(dos) : D.caducada(dos)}</span>
          <button type="button" class={aDos === 'esperando' ? 'btn btn-peq dos-bt' : 'btn btn-primario btn-peq dos-bt'} onClick={() => setHoja('dos')}>{aDos === 'invitar' ? 'Invitar a la otra persona' : aDos === 'esperando' ? 'Ver su invitación' : 'Hacer otro enlace'}</button>
        </section>
      )}
      {aReg && !visto && leer(k) !== '1' && (
        <section class="dos-caja" aria-label={aReg === 'empieza' ? R.titulo(regalo) : R.tituloFin(aReg)} data-dos={`regalo-${aReg}`}>
          <Arte id={aReg === 'empieza' ? 'esencial-regalo' : 'esencial-regalo-acaba'} />
          <strong>{aReg === 'empieza' ? R.titulo(regalo) : R.tituloFin(aReg)}</strong>
          <span class="peq">{aReg === 'empieza' ? R.dura(regalo) : aReg === 'acaba' ? R.acaba(regalo) : R.acabado(regalo)}</span>
          {aReg === 'empieza' ? vale : <Seguir vale={vale} />}
        </section>
      )}
      {hoja === 'dos' && <HojaDos dos={dos} alCerrar={cerrar} alCambiar={releer} />}
      {hoja === 'codigo' && <HojaCodigo inicial={codigo} alCerrar={cerrar} alUsar={() => { olvidarEnlace(); setCodigo(null); releer(); }} />}
    </>
  );
}

// ---------- En Ajustes ----------
// (solo encendido: se mira aquí, y no en Ajustes, para no engordar lo que se descarga al abrir la app)
export const GrupoDosRegalo = () => (encendido(CLAVE_DOS, conPrevia()) ? <GrupoEncendido /> : null);
function GrupoEncendido() {
  const d = useDosRegalo();
  const [hoja, setHoja] = useState(null);
  if (!d.datos) return null;   // (al releer se queda lo que había: la hoja abierta no se cierra)
  const { dos, regalo } = d.datos, vivo = regalo && !regalo.acabado;
  // (28/12/2026) En la app de iPhone, sin la fila del código: Apple no deja activar con un código lo que se paga fuera (norma 3.1.1).
  // Quien tenga uno lo usa en el navegador, con su cuenta, y la app ya lo ve
  const conCodigo = plataformaApp() !== 'ios';
  if (!dos && !vivo && !conCodigo) return null;
  const detalle = !dos ? '' : dos.soy === 'segunda' ? `En el plan de ${pila(dos.otra)}` : dos.estado === 'sin' ? 'Falta invitar a la otra persona' : dos.estado === 'dentro' ? `Con ${pila(dos.otra)}` : `${pila(dos.otra)} aún no ha entrado`;
  return (
    <GrupoIos titulo="Tu FBE Esencial" id="grupo-esencial-dos">
      {dos && <FilaIos icono="equipo" titulo={D.titulo} detalle={detalle} alTocar={() => setHoja('dos')} etiqueta={D.titulo} />}
      {vivo && <FilaIos icono="estrella" titulo={R.titulo(regalo)} detalle={R.dura(regalo)} />}
      {conCodigo && <FilaIos icono="candado" titulo="Tengo un código" detalle="De un regalo o del plan de otra persona" alTocar={() => setHoja('codigo')} etiqueta="Tengo un código" />}
      {hoja === 'dos' && <HojaDos dos={dos} alCerrar={() => setHoja(null)} alCambiar={() => d.recargar?.()} />}
      {hoja === 'codigo' && <HojaCodigo alCerrar={() => setHoja(null)} alUsar={() => d.recargar?.()} />}
    </GrupoIos>
  );
}

// ---------- La hoja del plan para dos ----------
export function HojaDos({ dos, alCerrar, alCambiar }) {
  const { backend, aviso, recargar } = useApp();
  const [nombre, setNombre] = useState(dos?.estado === 'invitada' || dos?.estado === 'caducada' ? dos.otra || '' : '');
  const [inv, setInv] = useState(null);       // lo que devuelve la invitación (el código solo se sabe ahora)
  const [quita, setQuita] = useState(false);
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const soySegunda = dos?.soy === 'segunda', dentro = dos?.estado === 'dentro';
  const invitar = (e) => { e?.preventDefault?.(); return una(async () => {
    setError(null);
    try { setInv(await invitarSegunda(backend, nombre)); alCambiar?.(); } catch (x) { setError(x?.sinConexion ? 'Sin conexión: prueba cuando vuelva.' : x?.message || 'No se ha podido hacer la invitación.'); }
  }); };
  const separar = () => una(async () => {
    setError(null);
    try { await separarse(backend); aviso(soySegunda ? 'Ya no estás en su plan' : 'Hecho: puedes invitar a otra persona'); alCambiar?.(); recargar?.(); alCerrar(); } catch (x) { setError(x?.message || 'No se ha podido hacer.'); }
  });
  const texto = inv ? mensajeDos(inv, WEB_APP) : '';
  const mandar = async () => {
    try {
      if (navigator.share) { await navigator.share({ text: texto }); return; }
      await navigator.clipboard.writeText(texto); aviso('Copiado: pégalo en un mensaje');
    } catch (x) { if (x?.name !== 'AbortError') setError('No se ha podido copiar. Mantén pulsado el mensaje y cópialo.'); }
  };
  return (
    <Hoja titulo={D.titulo} alCerrar={alCerrar}>
      <div class="pila">
        {error && <div class="error" role="alert">{error}</div>}
        <Arte id={soySegunda || dentro ? 'esencial-dos-dentro' : 'esencial-dos-invitar'} />
        {soySegunda || dentro ? <p class="secundario">{soySegunda ? D.segunda(dos) : D.dentro(dos)}</p> : inv ? (
          <>
            <p class="secundario">Mándaselo a {pila(inv.nombre)}. {D.mandado}</p>
            <p class="dos-mensaje" data-dos-mensaje="">{texto}</p>
            <button type="button" class="btn btn-primario" onClick={mandar}><Icono n="enviar" /> Mandar el enlace</button>
          </>
        ) : (
          <form class="pila" onSubmit={invitar}>
            <p class="secundario">{dos?.estado === 'invitada' ? D.esperando(dos) : dos?.estado === 'caducada' ? D.caducada(dos) : D.sin}</p>
            <div class="campo">
              <label for="dos-nombre">Su nombre</label>
              <input id="dos-nombre" class="entrada" maxLength={60} required autoComplete="off" value={nombre} onInput={(e) => setNombre(e.currentTarget.value)} />
            </div>
            <button class="btn btn-primario" disabled={ocupado || !nombre.trim()}>{dos?.estado === 'sin' ? 'Hacer su enlace' : 'Hacer otro enlace'}</button>
            {dos?.estado === 'invitada' && <p class="peq secundario">El enlace que le mandaste dejará de valer.</p>}
          </form>
        )}
        {dos && dos.estado !== 'sin' && !inv && (quita ? (
          <div class="dos-quita" role="group" aria-label={soySegunda ? 'Salir de su plan' : 'Quitar a la otra persona'}>
            <p class="peq">{soySegunda ? D.salir : D.quitar(dos)}</p>
            <span class="fila-envolver">
              <button type="button" class="btn btn-peligro btn-peq" disabled={ocupado} onClick={separar}>{soySegunda ? 'Sí, salir' : `Sí, quitar a ${pila(dos.otra)}`}</button>
              <button type="button" class="btn btn-peq plano" onClick={() => setQuita(false)}>No</button>
            </span>
          </div>
        ) : <button type="button" class="btn-texto dos-bt" onClick={() => setQuita(true)}>{soySegunda ? `Salir del plan de ${pila(dos.otra)}` : dentro ? `Quitar a ${pila(dos.otra)} del plan` : 'Quitar la invitación'}</button>)}
      </div>
    </Hoja>
  );
}

// ---------- Usar un código en la cuenta que ya tiene ----------
export function HojaCodigo({ inicial = '', alCerrar, alUsar }) {
  const { backend, recargar } = useApp();
  const [codigo, setCodigo] = useState(inicial || '');
  const [r, setR] = useState(null);
  const [ocupado, una] = useUnaVez();
  const usar = (e) => { e.preventDefault(); return una(async () => {
    try { const x = resultadoCodigo(await usarCodigo(backend, codigo)); setR(x); if (x.ok) { alUsar?.(); recargar?.(); } } catch (x) { setR({ ok: false, texto: x?.sinConexion ? 'Sin conexión: prueba cuando vuelva.' : x?.message || 'No se ha podido usar el código.' }); }
  }); };
  return (
    <Hoja titulo="Usar un código" alCerrar={alCerrar}>
      {r?.ok ? (
        <div class="pila" role="status">
          <p class="dos-listo"><Icono n="hecho" /> {r.texto}</p>
          {r.ojo && <p class="secundario">{r.ojo}</p>}
          <button type="button" class="btn btn-primario" onClick={alCerrar}>Vale</button>
        </div>
      ) : (
        <form class="pila" onSubmit={usar}>
          <Arte id="esencial-codigo" />
          {r && <div class="error" role="alert">{r.texto}</div>}
          <p class="secundario">{C.cuerpo}</p>
          <div class="campo">
            <label for="dos-codigo">Código</label>
            <input id="dos-codigo" class="entrada num" autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellcheck={false} maxLength={24} required placeholder="FBE-XXXXX-XXXXX"
              value={codigo} onInput={(e) => setCodigo(e.currentTarget.value.toUpperCase())} />
          </div>
          <button class="btn btn-primario" disabled={ocupado || !codigo.trim()}>{C.boton}</button>
        </form>
      )}
    </Hoja>
  );
}

// ---------- «Tu suscripción» y el pago de quien va en el plan de otra persona o de regalo ----------
// Lo que se dice en lugar de cómo darse de baja; hijos: lo de siempre, para quien paga lo suyo
export function BajaDos({ children }) {
  const { atleta } = useApp();
  const d = useDosRegalo();
  const [hoja, setHoja] = useState(false);
  if (d.cargando && !d.datos) return null;
  const { dos, regalo } = d.datos || {};
  if (dos?.soy === 'segunda') {
    return (
      <>
        <p class="secundario">{D.segunda(dos)}</p>
        <button type="button" class="btn dos-bt" onClick={() => setHoja(true)}>Ver el plan para dos</button>
        {hoja && <HojaDos dos={dos} alCerrar={() => setHoja(false)} alCambiar={() => d.recargar?.()} />}
      </>
    );
  }
  if (regalo && !regalo.acabado && !atleta.esencial_stripe && !atleta.esencial_apple) return <p class="secundario">{R.sinBaja} {R.acaba(regalo).split('. ')[0]}.</p>;
  return children;
}
export function PagoDos({ children }) {
  const d = useDosRegalo();
  if (d.cargando && !d.datos) return null;
  return d.datos?.dos?.soy === 'segunda' ? <span class="peq" data-pago="dos">{D.pago(d.datos.dos)}</span> : children;
}
