import { useState } from 'preact/hooks';
import { AjustesDispositivo, AjustesMensajes, Interruptor } from '../Ajustes.jsx';
import { SeccionNotificaciones } from '../Notificaciones.jsx';
import { CabeceraGrande, useApp, useCarga, Icono, Hoja, Cargando, HojaExportar, copiar, Avatar, cuando } from '../comunes.jsx';
import { num } from '../../logica/calculos.js';
import { BandaDemo } from '../App.jsx';
import { hoyISO, fmtConDia, fechaMadrid } from '../../logica/fechas.js';
import { CobrosTodos } from './Cobros.jsx';
import { SeccionNegocio } from './Negocio.jsx';
/* global __APP_VERSION__ */
import { FilaFoto, FilaNombre } from '../FotoPerfil.jsx';
import { AvisoAlmacenamiento, LimpiarVideos } from '../tecnica/Limpieza.jsx';
import { RendimientoApp } from './Rendimiento.jsx';
import { VocesCoach } from './VocesCoach.jsx';
import { MensajesAutomaticos, AvisosZona, MusicaCoach } from './PersonalCoach.jsx';
import { AtajosCoach } from './Integraciones.jsx';
import { perezoso } from '../perezoso.jsx';
import { saleGarmin } from '../../logica/garmin.js';
import { FilaAnioCoach } from './TuAnioCoach.jsx';
import { separarErrores, agruparErrores } from '../../logica/errores-app.js';
import { pendientes as solicitudesPendientes, cerrar as cerrarSolicitudBorrado, retirarApple } from '../../datos/api-borrado.js';

const GarminCuenta = perezoso(() => import('./GarminAtleta.jsx'), 'GarminCuenta', { mientras: null });

export function Cuenta({ abrirAtleta, alCambiarComunidad } = {}) {
  const { perfil, backend, salir, api, aviso } = useApp();
  const [copia, setCopia] = useState(null);
  const [preparando, setPreparando] = useState(false);
  return (
    <div class="contenido coach coach-medio">
      <CabeceraGrande><Avatar nombre={perfil?.nombre || 'Coach'} foto={perfil?.foto} clase="grande" lleno ampliable perfilId={perfil?.id} /><div class="titulo"><h1>{perfil?.nombre || 'Cuenta'}</h1><div class="sub">{backend.auth.sesion()?.user.email}</div></div></CabeceraGrande>
      <BandaDemo />
      <AvisoMigraciones />
      <SolicitudesBorrado abrirAtleta={abrirAtleta} />
      <div class="panel">
        <ul class="lista">
          <FilaNombre />
          <FilaFoto nombre={perfil?.nombre || 'Coach'} coach />
          <li class="panel-pad separa"><span>Cerrar sesión en este dispositivo</span><button class="btn btn-peq" onClick={salir}><Icono n="salir" /> Salir</button></li>
        </ul>
      </div>
      {/* (19/12/2026) «Tu año como coach», en diciembre y enero */}
      <FilaAnioCoach />
      {backend.auth.mfa && <DosPasos />}
      <SeccionComunidad alCambiar={alCambiarComunidad} />
      {/* (v0.104) lo que les sale a sus atletas en los momentos importantes */}
      <MensajesAutomaticos />
      <AvisosZona />
      <MusicaCoach />
      {/* (sonido, tanda 3) sus frases, con su voz, en la sesión de sus atletas */}
      <VocesCoach />
      <AtajosCoach />
      {/* (28/12/2026) el reloj Garmin: a quién le sale y quién lo tiene conectado */}
      {saleGarmin(backend.modo, location.search) && <GarminCuenta />}
      <SeccionNotificaciones coach />
      <AjustesDispositivo coach />
      <AjustesMensajes coach />
      <CobrosTodos abrirAtleta={abrirAtleta} />
      <SeccionNegocio abrirAtleta={abrirAtleta} />
      <Espacio />
      <ErroresApp />
      <RendimientoApp />
      <section class="seccion">
        <h2>Copia de seguridad</h2>
        <div class="panel panel-pad pila-s">
          <p class="peq secundario">Supabase guarda copias diarias de toda la base durante 7 días, pero recuperar una deshace también lo de los demás. Descarga esta copia una vez por semana y guárdala tú (sin subirla a ningún sitio compartido: lleva datos de salud): con ella se recupera a un solo atleta (scripts/restaurar-atleta.html).</p>
          <button class="btn" style="justify-self:start" disabled={preparando} onClick={async () => {
            setPreparando(true);
            try { setCopia(JSON.stringify(await api.copiaCompleta(), null, 1)); } catch (e) { aviso(e.message, 'error'); } finally { setPreparando(false); }
          }}><Icono n="descargar" /> {preparando ? 'Preparando…' : 'Descargar copia completa'}</button>
        </div>
      </section>
      <p class="mini terciario">FBE Equipo, versión {String(__APP_VERSION__)}.</p>
      {copia && <HojaExportar titulo="Copia completa" nombre={`fbe-atletas-copia-${hoyISO()}.json`} contenido={copia} tipo="application/json" alCerrar={() => setCopia(null)} />}
    </div>
  );
}

// (v0.209, 087) Si a tu base le falta alguna migración, lo dice arriba: lo nuevo de esas versiones no funciona hasta
// pegarlas. (Sin la 087, la base no sabe decir por cuál va: falta al menos esa; cada migración avisa si le falta la anterior)
function AvisoMigraciones() {
  const { api, modo } = useApp();
  const m = useCarga(() => (modo === 'demo' || !api.migracionesPendientes ? Promise.resolve(null) : api.migracionesPendientes()), []);
  const d = m.datos;
  if (!d || (!d.faltan.length && !d.alMenos)) return null;
  const f = d.faltan;
  const texto = d.alMenos ? `A tu base le falta al menos la migración ${d.alMenos}.`
    : f.length === 1 ? `A tu base le falta la migración ${f[0]}.` : `A tu base le faltan ${f.length} migraciones: de la ${f[0]} a la ${f[f.length - 1]}.`;
  return (
    <div class="panel panel-pad aviso-almacen" role="status" id="aviso-migraciones">
      <Icono n="alerta" />
      <span class="peq"><strong>{texto}</strong> Pégalas en orden en el SQL Editor de Supabase (están en supabase/migraciones; si te saltas alguna, la propia migración te dice cuál toca). Hasta entonces, lo nuevo de esas versiones no funciona.</span>
    </div>
  );
}

// La comunidad del equipo (v0.43): abrirla o cerrarla. Cerrada, ningún atleta ve la pestaña Equipo (lo que haya
// dentro se guarda). Sin la migración 027, lo dice.
function SeccionComunidad({ alCambiar }) {
  const { api, aviso } = useApp();
  const estado = useCarga(() => Promise.all([api.comunidad(), api.miembrosComunidad()]), []);
  const [ocupado, setOcupado] = useState(false);
  const [c, miembros] = estado.datos || [null, []];
  const dentro = (miembros || []).filter((m) => !m.salido_en).length;
  return (
    <section class="seccion">
      <h2>Comunidad</h2>
      <div class="panel">
        {!c ? <div class="panel-pad"><Cargando /></div> : !c.disponible ? (
          <p class="panel-pad peq secundario">Para abrir la comunidad del equipo falta ejecutar la migración 027 en Supabase (supabase/migraciones/027_comunidad.sql).</p>
        ) : (
          <ul class="lista">
            <Interruptor id="comunidad-activa" texto="Comunidad del equipo" valor={c.activa} desactivado={ocupado}
              ayuda={c.activa ? `Abierta: tus atletas ven la pestaña Equipo. ${dentro === 1 ? '1 ha entrado' : `${dentro} han entrado`}.` : 'Cerrada: nadie ve la pestaña Equipo (lo que haya dentro se guarda).'}
              alCambiar={async (v) => {
                setOcupado(true);
                try { await api.abrirComunidad(v); await estado.recargar(true); alCambiar?.(); aviso(v ? 'Comunidad abierta: tus atletas ya ven la pestaña Equipo' : 'Comunidad cerrada'); }
                catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
              }} />
            <li class="panel-pad mini terciario">Es voluntaria: cada atleta decide si entra (con su propio consentimiento) y puede salir cuando quiera. Dentro se ven los que han entrado y tú: nombre, foto de perfil, lo que publican y sus sesiones hechas en los retos y el ranking. Nunca su peso, medidas, nutrición, check-ins, molestias, vídeos ni vuestros mensajes.</li>
          </ul>
        )}
      </div>
    </section>
  );
}

// Verificación en dos pasos (TOTP). Con ella activada, tus permisos de coach solo valen tras escribir el código.
function DosPasos() {
  const { backend, api, aviso, modo } = useApp();
  const factores = useCarga(() => backend.auth.mfa.factores(), []);
  const [alta, setAlta] = useState(false);
  const [quitar, setQuitar] = useState(null);
  const verificados = (factores.datos || []).filter((f) => f.estado === 'verified');
  return (
    <section class="seccion">
      <h2>Verificación en dos pasos</h2>
      <div class="panel panel-pad pila">
        {factores.cargando && !factores.datos ? <Cargando /> : verificados.length ? (
          <>
            <p class="estado-escudo"><Icono n="escudo" /><span><strong>Activada.</strong> Al entrar, la app te pedirá el código de tu app de verificación; sin él, tu cuenta no ve ningún dato.</span></p>
            <ul class="lista">
              {verificados.map((f) => (
                <li key={f.id} class="separa" style="padding:8px 0"><span class="fila" style="gap:8px"><Icono n="movil" width="18" height="18" style="flex:none" />{f.nombre}</span><button class="btn btn-peq btn-peligro" onClick={() => setQuitar(f)}>Quitar</button></li>
              ))}
            </ul>
            <button class="btn btn-peq" style="justify-self:start" onClick={() => setAlta(true)}><Icono n="mas" /> Añadir otro dispositivo</button>
            <p class="mini terciario">Consejo: añade un segundo dispositivo o guarda el código secreto en tu gestor de contraseñas, por si pierdes el móvil.</p>
          </>
        ) : (
          <>
            <p class="secundario">Tu cuenta ve los datos de salud de todos tus atletas. Con la verificación en dos pasos, aunque alguien supiera tu contraseña no podría entrar sin el código de tu móvil.</p>
            <button class="btn btn-primario" style="justify-self:start" onClick={() => setAlta(true)}><Icono n="escudo" /> Activar</button>
          </>
        )}
      </div>
      {alta && <AltaFactor demo={modo === 'demo'} alCerrar={(hecho) => { setAlta(false); if (hecho) { factores.recargar(true); aviso('Verificación en dos pasos activada'); } }} />}
      {quitar && (
        <Hoja titulo="¿Quitar este dispositivo?" alCerrar={() => setQuitar(null)}>
          <p>{verificados.length === 1 ? 'Es el único: tu cuenta volverá a entrar solo con la contraseña.' : 'Los demás dispositivos seguirán funcionando.'}</p>
          <div class="fila-envolver">
            <button class="btn" onClick={() => setQuitar(null)}>Cancelar</button>
            <button class="btn btn-peligro" onClick={async () => {
              const ultimo = verificados.length === 1;
              try {
                // Si es el último, primero se deja de exigir (solo se puede con el segundo paso hecho)
                if (ultimo) await api.exigirDosPasos(false);
                try { await backend.auth.mfa.quitar(quitar.id); } catch (e) { if (ultimo) await api.exigirDosPasos(true).catch(() => {}); throw e; }
                setQuitar(null); factores.recargar(true); aviso('Dispositivo quitado');
              } catch (e) { aviso(e.message, 'error'); }
            }}>Quitar</button>
          </div>
        </Hoja>
      )}
    </section>
  );
}

function AltaFactor({ alCerrar, demo }) {
  const { backend, api, aviso } = useApp();
  const [nombre, setNombre] = useState('Móvil');
  const [factor, setFactor] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const secreto = factor?.secreto?.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
  return (
    <Hoja titulo="Activar la verificación en dos pasos" alCerrar={() => alCerrar(false)}>
      {!factor ? (
        <form class="pila" onSubmit={async (e) => {
          e.preventDefault(); setOcupado(true); setError(null);
          try { setFactor(await backend.auth.mfa.inscribir(nombre.trim() || 'Móvil')); } catch (err) { setError(err.message); } finally { setOcupado(false); }
        }}>
          <p class="secundario">Necesitas una app de códigos: Google Authenticator, Microsoft Authenticator, 1Password, Authy…</p>
          {error && <div class="error" role="alert">{error}</div>}
          <div class="campo"><label for="mfa-nombre">Nombre del dispositivo</label><input id="mfa-nombre" class="entrada" value={nombre} onInput={(e) => setNombre(e.currentTarget.value)} /></div>
          <button class="btn btn-primario btn-grande" disabled={ocupado}>Continuar</button>
        </form>
      ) : (
        <form class="pila" onSubmit={async (e) => {
          e.preventDefault(); setOcupado(true); setError(null);
          try {
            await backend.auth.mfa.verificar(factor.id, codigo);
            // Desde ahora la base exige siempre el segundo paso a esta cuenta
            await api.exigirDosPasos(true);
            alCerrar(true);
          } catch (err) { setError(err.message); setOcupado(false); }
        }}>
          <p class="secundario">1. En tu app de códigos, añade una cuenta escaneando este código QR:</p>
          <img class="qr" src={factor.qr} alt="Código QR para la app de verificación" />
          <p class="peq secundario">¿No puedes escanearlo? Escribe esta clave a mano:</p>
          <div class="codigo-grande num" style="font-size:1.0625rem">{secreto}</div>
          <button type="button" class="btn-texto" onClick={async () => aviso((await copiar(factor.secreto)) ? 'Clave copiada' : 'Selecciónala y cópiala')}><Icono n="copiar" /> Copiar la clave</button>
          <p class="secundario">2. Escribe el código de 6 cifras que muestra la app:</p>
          {error && <div class="error" role="alert">{error}</div>}
          <div class="campo"><label for="mfa-codigo">Código</label>
            <input id="mfa-codigo" class="entrada num codigo-mfa" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required value={codigo} onInput={(e) => setCodigo(e.currentTarget.value.replace(/\D/g, ''))} />
            {demo && <span class="ayuda">En la demo, el código es 123456.</span>}</div>
          <button class="btn btn-primario btn-grande" disabled={ocupado || codigo.length < 6}>{ocupado ? 'Comprobando…' : 'Activar'}</button>
        </form>
      )}
    </Hoja>
  );
}

// Lo que ocupan los vídeos y fotos de todos en Storage, por atleta, frente al plan de Supabase
const GB = 1024 ** 3;
const fmtTam = (b) => (b >= GB ? `${num(b / GB, 2)} GB` : b >= 1048576 ? `${num(b / 1048576, 0)} MB` : `${num(b / 1024, 0)} KB`);
function Espacio() {
  const { api } = useApp();
  const [plan, setPlan] = useState(() => { try { return Number(localStorage.getItem('fbe-plan-gb')) || 1; } catch { return 1; } });
  const esp = useCarga(() => api.espacioUsado().catch(() => null), []);
  const [limpiar, setLimpiar] = useState(false);
  const d = esp.datos;
  const cambiarPlan = (gb) => { setPlan(gb); try { localStorage.setItem('fbe-plan-gb', String(gb)); } catch { /* */ } };
  const pct = d ? Math.min(100, (d.total / (plan * GB)) * 100) : 0;
  return (
    <section class="seccion">
      <h2>Espacio de vídeos y fotos</h2>
      <div class="panel panel-pad pila">
        {!d ? <Cargando /> : (
          <>
            <div class="separa"><span><strong class="num">{fmtTam(d.total)}</strong> <span class="secundario peq">de {plan} GB, en {d.archivos} {d.archivos === 1 ? 'archivo' : 'archivos'}</span></span>
              <select class="selector" style="width:auto;min-height:36px;padding:4px 8px" aria-label="Plan de Supabase" value={plan} onChange={(e) => cambiarPlan(Number(e.currentTarget.value))}><option value={1}>Plan gratuito (1 GB)</option><option value={100}>Plan Pro (100 GB)</option></select></div>
            <div class="espacio-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(pct)} aria-label="Espacio usado"><span class={pct > 85 ? 'lleno' : ''} style={{ width: `${Math.max(1, pct)}%` }} /></div>
            <AvisoAlmacenamiento bytes={d.total} planGb={plan} />
            <div class="fila-envolver"><button type="button" class="btn btn-peq" onClick={() => setLimpiar(true)}><Icono n="basura" /> Limpiar vídeos antiguos</button></div>
            {d.lista.filter((x) => x.bytes > 0).slice(0, 8).map((x) => (
              <div class="espacio-fila" key={x.atleta.id}><Avatar nombre={x.atleta.nombre} foto={x.atleta.foto} clase="peq" /><span>{x.atleta.nombre} <span class="mini terciario">({x.n} {x.n === 1 ? 'archivo' : 'archivos'})</span></span><strong class="num">{fmtTam(x.bytes)}</strong></div>
            ))}
            <p class="mini terciario">Un vídeo de una serie (30–40 s) pesa 30–60 MB (recortado en el móvil, unos 10). El plan gratuito de Supabase da 1 GB; el Pro, 100 GB y después 0,021 $ por GB al mes. Nada se borra solo: si hace falta sitio, «Limpiar vídeos antiguos» (o borra alguno desde el diario de cada atleta).</p>
          </>
        )}
      </div>
      {limpiar && <LimpiarVideos alCerrar={() => setLimpiar(false)} alTerminar={() => esp.recargar(true)} />}
    </section>
  );
}

// Errores de la app (v0.21): lo que ha fallado en los móviles de tus atletas (y en el tuyo), para arreglarlo
// sin esperar a que te lo cuenten. «Copiar» lo deja listo para pegárselo a Claude.
function ErroresApp() {
  const { api, aviso, modo } = useApp();
  const [abierto, setAbierto] = useState(false);
  const lista = useCarga(() => (modo === 'demo' ? Promise.resolve([]) : api.erroresApp().catch(() => [])), []);
  const errores = lista.datos || [];
  // (v0.207) los avisos que se arreglan solos (notificaciones) y los del reproductor del iPhone, aparte
  const { reales, avisos } = separarErrores(errores);
  // (v0.207) agrupados por mensaje: cuántas veces, a cuántas personas, en qué versiones y si es nuevo de la última
  const grupos = agruparErrores(reales);
  const rango = (vs) => (vs.length ? (vs.length === 1 ? `v${vs[0]}` : `v${vs[0]}–${vs[vs.length - 1]}`) : '');
  const linea = (e) => `${new Date(e.creado_en).toLocaleString('es-ES')} · ${e.quien} · ${e.version || '?'} · ${e.pantalla || ''}\n${e.mensaje}${e.detalle ? `\n${e.detalle.split('\n').slice(0, 4).join('\n')}` : ''}\n${e.navegador || ''}`;
  const texto = () => [grupos.length ? `Agrupados (${grupos.length}):\n${grupos.slice(0, 30).map((g) => `${g.veces}× · ${g.personas} ${g.personas === 1 ? 'persona' : 'personas'} · ${rango(g.versiones)}${g.nuevo ? ' · NUEVO' : ''}\n  ${g.mensaje}`).join('\n')}` : '',
    reales.slice(0, 50).map(linea).join('\n\n'), avisos.length ? `Avisos que se arreglan solos (${avisos.length}):\n${avisos.slice(0, 10).map((e) => `${new Date(e.creado_en).toLocaleString('es-ES')} · ${e.version || '?'} · ${e.mensaje}`).join('\n')}` : ''].filter(Boolean).join('\n\n');
  const resumen = lista.cargando && !lista.datos ? 'Cargando…' : modo === 'demo' ? 'En la demo no se apuntan.'
    : !errores.length ? 'Ninguno en los últimos 60 días.'
    : `${reales.length ? `${reales.length} en los últimos 60 días` : 'Ningún fallo en los últimos 60 días'}${avisos.length ? ` (y ${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'} que se arreglan solos)` : ''}`;
  const fila = (e) => (
    <li key={e.id} class="panel-pad pila-xs">
      <span class="mini terciario">{cuando(e.creado_en)} · {e.quien}{e.pantalla ? ` · ${e.pantalla}` : ''}{e.version ? ` · v${e.version}` : ''}</span>
      <span class="peq">{e.mensaje}</span>
    </li>
  );
  return (
    <section class="seccion">
      <h2>Errores de la app</h2>
      <div class="panel panel-pad pila-s">
        <div class="separa">
          <span class="peq secundario">{resumen}</span>
          {errores.length > 0 && <button class="btn btn-peq" onClick={() => setAbierto(!abierto)} aria-expanded={abierto ? 'true' : 'false'}>{abierto ? 'Ocultar' : 'Ver'}</button>}
        </div>
        <p class="mini terciario">Cuando algo falla en el móvil de alguien, la app lo apunta aquí sola (sin nada de lo que estaba escribiendo). Si ves alguno, cópialo y pégaselo a Claude.</p>
        {abierto && errores.length > 0 && (
          <>
            {grupos.length > 0 && (
              <ul class="lista errores-app">
                {grupos.slice(0, 30).map((g) => (
                  <li key={g.clave} class="panel-pad pila-xs">
                    <span class="mini terciario">{g.veces} {g.veces === 1 ? 'vez' : 'veces'} · {g.personas} {g.personas === 1 ? 'persona' : 'personas'}{g.versiones.length ? ` · ${rango(g.versiones)}` : ''}{g.ultimo ? ` · ${cuando(g.ultimo)}` : ''}</span>
                    <span class="peq">{g.mensaje}</span>
                    {g.nuevo && <span class="chip" style="justify-self:start">Nuevo en la v{g.versiones[0]}</span>}
                  </li>
                ))}
              </ul>
            )}
            {avisos.length > 0 && (
              <>
                <p class="mini terciario">Avisos que se arreglan solos: la suscripción a las notificaciones se rehízo al abrir la app, o lo dijo el reproductor de vídeo del iPhone. No hace falta hacer nada.</p>
                <ul class="lista errores-app errores-avisos">{avisos.slice(0, 10).map(fila)}</ul>
              </>
            )}
            <div class="fila-acciones" style="justify-content:flex-start">
              <button class="btn btn-peq" onClick={async () => aviso((await copiar(texto())) ? 'Copiados: pégaselos a Claude' : 'No se ha podido copiar')}><Icono n="copiar" /> Copiar para Claude</button>
              <button class="btn btn-peq plano" onClick={async () => { try { await api.borrarErroresApp(); lista.recargar(true); aviso('Errores borrados'); } catch (err) { aviso(err.message, 'error'); } }}>Borrar todos</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// (112) «Borrar mi cuenta»: las solicitudes que le llegan (decisión de Pelayo del 29/11/2026: las cierra él en unos días).
// Al cerrarla, primero la ficha con sus archivos (como «Borrar atleta») y después la cuenta de acceso (la base). Sin
// solicitudes pendientes (o en la demo, o sin la 112), no sale nada.
function SolicitudesBorrado({ abrirAtleta }) {
  const { api, backend, aviso, modo } = useApp();
  const lista = useCarga(() => (modo === 'demo' ? Promise.resolve([]) : solicitudesPendientes(backend).catch(() => [])), []);
  const [confirmar, setConfirmar] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  if (!lista.datos?.length) return null;
  async function borrar(s) {
    setOcupado(true);
    try {
      // (134) primero, el permiso de Apple (si entró con Apple): después ya no se sabe de qué cuenta era
      await retirarApple(backend, s.id);
      if (s.atleta_id) await api.borrarAtleta(s.atleta_id);
      const r = await cerrarSolicitudBorrado(backend, s.id);
      aviso(r === 'sin_cuenta_acceso' ? 'Ficha borrada. La cuenta de acceso bórrala en Supabase → Authentication → Users' : 'Cuenta y datos borrados');
      setConfirmar(null); lista.recargar(true);
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }
  return (
    <section class="seccion solicitudes-borrado">
      <h2>Quieren borrar su cuenta</h2>
      <div class="panel panel-pad pila">
        <p class="peq secundario">Lo han pedido desde la app. Al cerrarla se borran su ficha con todo lo suyo (entrenos, check-ins, mensajes, fotos y vídeos) y su cuenta de acceso. No se puede deshacer.</p>
        <ul class="lista">
          {lista.datos.map((s) => (
            <li key={s.id} class="pila-s separa">
              <span><strong>{s.nombre || 'Sin nombre'}</strong> <span class="peq terciario">· lo pidió el {fmtConDia(fechaMadrid(new Date(s.creada_en)))}</span></span>
              {s.motivo && <span class="peq secundario">«{s.motivo}»</span>}
              {confirmar === s.id ? (
                <div class="nota pila-s">
                  <span class="peq">¿Borrar la cuenta de {s.nombre || 'este atleta'} y todos sus datos? No se puede deshacer.</span>
                  <span class="fila"><button type="button" class="btn btn-peq" onClick={() => setConfirmar(null)}>Cancelar</button><button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={() => borrar(s)}>Borrar todo</button></span>
                </div>
              ) : (
                <span class="fila">
                  {s.atleta_id && abrirAtleta && <button type="button" class="btn btn-peq" onClick={() => abrirAtleta(s.atleta_id)}>Ver su ficha</button>}
                  <button type="button" class="btn btn-peq btn-peligro" onClick={() => setConfirmar(s.id)}><Icono n="basura" /> Borrar su cuenta y sus datos</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
