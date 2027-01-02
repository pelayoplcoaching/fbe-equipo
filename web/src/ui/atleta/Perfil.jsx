import { hoyISO } from '../../logica/fechas.js';
import { HojaVideo } from '../Videos.jsx';
import { esYoutube } from '../../logica/youtube.js';
import { useState, useEffect, useRef } from 'preact/hooks';
import { AjustesDispositivo, AjustesMensajes, VERSION_APP } from '../Ajustes.jsx';
import { SeccionNotificaciones } from '../Notificaciones.jsx';
import { CabeceraGrande, useApp, useCarga, Icono, Hoja, HojaExportar, Avatar, GrupoIos, FilaIos, IcoIos, usePreferencia, Pestanas, CifraSube } from '../comunes.jsx';
import { vistaPedida } from './perfil-vista.js';
import { conEntrenamiento } from '../../logica/nivel.js';
import { urlSegura } from '../../logica/diseno.js';
import { BandaDemo } from '../App.jsx';
import { TextoPrivacidad } from '../Acceso.jsx';
import { TEXTO_CONSENTIMIENTO_SALUD } from '../../legal-version.js';
import { CATEGORIAS_RECURSO } from '../../logica/calculos.js';
import { FilaCuestionario } from './Cuestionario.jsx';
import { FilaSuplementos } from './Suplementos.jsx';
import { FilaCobro } from './Cobro.jsx';
import { FilaFoto } from '../FotoPerfil.jsx';
import { Carnet } from './Carnet.jsx';
import { useImagenPropia } from './AMedida.jsx';
import { LoTuyo } from './LoTuyo.jsx';
import { Conexiones } from './Conexiones.jsx';
import { PortadaPerfil, FotoConAnillo } from '../PerfilVisual.jsx';
import { PerfilSecciones, EnElEquipo } from './PerfilSocial.jsx';
import { usePersonal } from './Personal.jsx';
import { PORTADAS, portadaValida, PORTADAS_IMG, imagenPortadaPerfil } from '../../logica/perfil.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import LISTA_TROZOS from '../../datos/imagenes-trozos.json';
import { anadirImagenes } from '../../logica/imagenes.js';
import { LoCompartido } from '../Compartir.jsx';
import { GrupoReloj } from './Reloj.jsx';
import { CompletaPerfil, IndicePerfil, FilaCorrecciones, FilaEvitados, FilaMaterial, FilaGuardados, recortarPortada, AtajosPerfil, FilaPrivacidad, FilasCuentaSegura, FilaHojaCalculo } from './PerfilMas.jsx';
import { perezoso } from '../perezoso.jsx';
import { esPorSuCuenta, nombreBloque } from '../../logica/esencial.js';
import { pluginNativo } from '../nativo.js';

// (belleza 189) las portadas ilustradas: su lista viaja con esta pantalla (datos/imagenes-trozos.json), no con el arranque
anadirImagenes(LISTA_TROZOS);
// (alta, 52 y 53) las preguntas frecuentes de FBE Esencial y el correo para lo que falle en la app o en el cobro
const FaqEsencial = perezoso(() => import('./Esencial.jsx'), 'FaqEsencial', { mientras: null });
// (099) «Tu rutina»: cuál lleva y cambiarla
const TuRutina = perezoso(() => import('./EsencialRutinas.jsx'), 'TuRutina', { mientras: null });
// (112) «Borrar mi cuenta»: la solicitud, que cierra Pelayo (en su trozo)
const HojaBorrarCuenta = perezoso(() => import('./BorrarCuenta.jsx'), 'HojaBorrarCuenta', { mientras: null });
const HojaMedicacion = perezoso(() => import('./EsencialHerramientas.jsx'), 'HojaMedicacion', { mientras: null });
const FilaRacha = perezoso(() => import('./RachaCompartida.jsx'), 'FilaRacha', { mientras: null });
// (1.0.5, punto 9) preparar (FBE Esencial) o pedir (FBE Equipo) un plan de carrera: apagado hasta después del lanzamiento
const FilaCarrera = perezoso(() => import('./CarreraEsencial.jsx'), 'FilaCarrera', { mientras: null });
// (ajustes, 17/12/2026) «Tu suscripción», también en Cuenta (la misma hoja que en «¿Qué necesitas?»)
const HojaSuscripcion = perezoso(() => import('./EsencialAyuda.jsx'), 'HojaBaja', { mientras: null });
// (ajustes, 17/12/2026) «Lo que la app sabe de ti» (FBE Esencial)
const HojaSabeDeTi = perezoso(() => import('./SabeDeTi.jsx'), 'HojaSabeDeTi', { mientras: null });

// (tanda de diciembre, 14/12/2026; Pelayo: «Opción B») «Tu medicación y el ejercicio» para FBE Equipo: sale si en su
// cuestionario dice que toma medicación a diario o, en la app de iPhone con iOS 26, para traerla de Salud. La hoja es la de
// FBE Esencial (EsencialHerramientas.jsx), con «tu coach» en vez de Pelayo y sin guardar si no hay consentimiento de salud.
function FilaMedicacion({ salud }) {
  const { api, atleta } = useApp();
  const c = useCarga(() => api.cuestionario(atleta.id).catch(() => null), [atleta.id]);
  const [abierta, setAbierta] = useState(false);
  const S = pluginNativo('FbeSalud');
  const enSalud = useCarga(() => (S?.medicacionDisponible ? S.medicacionDisponible().then((r) => !!r?.si, () => false) : Promise.resolve(false)), []);
  const toma = Array.isArray(c.datos?.otras) && c.datos.otras.includes('medicacion');
  if (!toma && !enSalud.datos) return null;
  return (
    <li class="panel-pad pila-s">
      <div class="separa">
        <div class="fila-ios-izq"><IcoIos n="escudo" /><div><div>Tu medicación y el ejercicio</div>
          <div class="peq terciario">Qué tener en cuenta al entrenar, con Pauta Activa</div></div></div>
        <button class="btn btn-peq" disabled={c.cargando && !c.datos} onClick={() => setAbierta(true)}>Ver</button>
      </div>
      {abierta && <HojaMedicacion cuestionario={c.datos} consentimiento={!!salud} alCerrar={() => setAbierta(false)} />}
    </li>
  );
}

export function Perfil({ programa, salud, recargarConsentimientos, irA }) {
  const { api, atleta, perfil, backend, salir, aviso, modo, propio } = useApp();
  const [borrarCuenta, setBorrarCuenta] = useState(false);
  const consentimientos = useCarga(() => api.consentimientos(), [salud]);
  const [verPrivacidad, setVerPrivacidad] = useState(false);
  const [verSuscripcion, setVerSuscripcion] = useState(false);
  const [verSabe, setVerSabe] = useState(false);
  const [exportado, setExportado] = useState(null);
  const [cambiarPass, setCambiarPass] = useState(false);
  const [confirmarRetirada, setConfirmarRetirada] = useState(false);
  // (visual 3) dos vistas: «Tú» y «Ajustes» (antes, todo seguido: unos 9.700 px)
  const [vista, setVista] = useState(() => vistaPedida() || 'tu');
  const cambiarVista = (v) => { setVista(v); window.scrollTo(0, 0); };
  useEffect(() => {
    const pide = () => { const v = vistaPedida(); if (v) cambiarVista(v); };
    window.addEventListener('fbe-perfil-vista', pide);
    return () => window.removeEventListener('fbe-perfil-vista', pide);
  }, []);
  const p = programa.datos;
  const consSalud = (consentimientos.datos || []).find((c) => c.tipo === 'datos_salud' && !c.revocado_en);
  const recursos = useCarga(() => api.recursos().catch(() => []), [], { recuerdo: `recursos:${api.uid()}` });
  // (FBE Esencial) quien va por su cuenta no ve las guías ni las preguntas frecuentes que hablan de «tu coach» (Pelayo, 25/11)
  const suyo = esPorSuCuenta(atleta);
  // (17/12/2026) ni los directos: FBE Esencial no tiene directos (Pelayo, 26/11/2026; en Hoy ya no salían)
  const lista = (recursos.datos || []).filter((x) => !suyo || (!/coach/i.test(`${x.titulo || ''} ${x.descripcion || ''}`) && !x.directo_en));
  const guias = lista.filter((x) => x.categoria !== 'faq');
  const faq = lista.filter((x) => x.categoria === 'faq');

  async function descargar() {
    try { setExportado(JSON.stringify(await api.exportar(atleta.id), null, 2)); } catch (e) { aviso(e.message, 'error'); }
  }

  return (
    <div class="contenido perfil">
      <CabeceraGrande>
        <button class="btn btn-icono plano solo-estrecho" onClick={() => irA?.('hoy')} aria-label="Volver a Hoy"><Icono n="atras" /></button>
        <div class="titulo"><h1>Tu perfil</h1></div>
      </CabeceraGrande>
      <BandaDemo />
      <Pestanas clase="perfil-vistas" etiqueta="Tu perfil" idBase="perfil-vista" opciones={[['tu', 'Tú'], ['ajustes', 'Ajustes']]} valor={vista} alCambiar={cambiarVista} />
      <div class="perfil-cuerpo" id="perfil-vista-panel" role="tabpanel" aria-labelledby={`perfil-vista-${vista}`}>
      {vista === 'tu' ? <>
      <CabezaPerfil p={p} correo={backend.auth.sesion()?.user.email} />
      {/* (perfil, tanda 4) lo que le falta por rellenar y el índice con buscador */}
      <AtajosPerfil irA={irA} />
      <CompletaPerfil />
      <IndicePerfil vista={vista} cambiarVista={cambiarVista} />
      {/* v0.52: el carné de atleta (como una tarjeta de Apple Wallet) */}
      <Carnet bloque={p?.bloque || null} />
      {/* v0.114: tu actividad (cifras, 12 semanas, constancia, vitrina, medallas, hitos y entrenos) y tu sitio en el equipo */}
      {conEntrenamiento(atleta) && <PerfilSecciones salud={salud} irA={irA} />}
      <EnElEquipo />

      {suyo && p?.bloque && <TuRutina p={p} recargarPrograma={() => programa.recargar?.(true)} />}
      <GrupoIos titulo={suyo ? 'Tu plan' : 'Tu asesoría'} id="grupo-asesoria">
        <FilaFoto nombre={atleta.nombre} />
        {atleta.objetivo && <FilaIos icono="diana" titulo="Objetivo" detalle={atleta.objetivo} />}
        {p?.bloque && <FilaIos icono="semana" titulo="Bloque actual" detalle={`Bloque ${p.bloque.numero}: ${nombreBloque(p.bloque.nombre)}`} />}
        <FilaCuestionario salud={salud} recargarConsentimientos={recargarConsentimientos} />
        {/* (ajustes, 17/12/2026) lo que usa para tu rutina y tu semana, qué cambia cada cosa y dónde se cambia */}
        {suyo && conEntrenamiento(atleta) && <FilaIos icono="perfil" titulo="Lo que la app sabe de ti" detalle="Lo que usa para tu rutina y tu semana, y qué cambia cada cosa"
          alTocar={() => setVerSabe(true)} etiqueta="Lo que la app sabe de ti" dentro={verSabe && <HojaSabeDeTi alCerrar={() => setVerSabe(false)} />} />}
        {/* (tanda de diciembre) «Tu medicación y el ejercicio» también en FBE Equipo (en FBE Esencial sigue en «¿Qué necesitas?») */}
        {!suyo && conEntrenamiento(atleta) && <FilaMedicacion salud={salud} />}
        {/* (v0.174, 077) sus suplementos: verlos, añadir el primero y poner su aviso */}
        <FilaSuplementos />
        <FilaCarrera />
        {/* (FBE Esencial) su cuota va por Stripe (está en sus preguntas frecuentes): sin el control de pagos del coach */}
        {!suyo && <FilaCobro />}
        {conEntrenamiento(atleta) && !suyo && <FilaCorrecciones />}
        {/* (alta, 53) quien va por su cuenta no tiene Mensajes: su contacto va en «FBE Esencial: preguntas frecuentes» (Ajustes) */}
        {!suyo && <FilaIos icono="mensaje" titulo="Mensajes con tu coach" detalle="Para lo que no es de una sesión concreta" alTocar={() => irA?.('mensajes')} />}
        {urlSegura(atleta.notion_url) && <FilaIos icono="enlace" titulo="Tu página de Notion" detalle="Lo de antes de la app" href={urlSegura(atleta.notion_url)} etiqueta="Tu página de Notion (se abre aparte)" />}
      </GrupoIos>

      {/* (perfil, tanda 4) lo que evita, su material (los ve su coach) y sus guardados, juntos */}
      <GrupoIos titulo="Tu forma de entrenar" id="grupo-tu-forma">
        {conEntrenamiento(atleta) && <FilaEvitados />}
        {conEntrenamiento(atleta) && <FilaMaterial />}
        <FilaGuardados irA={irA} />
        {/* (1.0.5, punto 13) la racha compartida */}
        {conEntrenamiento(atleta) && atleta.estado !== 'baja' && <FilaRacha />}
      </GrupoIos>

      {/* v0.104: lo que elige para su app (cómo le llamamos, su porqué, sus ejercicios, su música y su cumpleaños) */}
      <LoTuyo salud={salud} />
      <button type="button" class="btn ancho perfil-a-ajustes" onClick={() => cambiarVista('ajustes')}><Icono n="ajustes" /> Ajustes, guías y cuenta</button>
      </> : <>
      <IndicePerfil vista={vista} cambiarVista={cambiarVista} />
      <IndiceAjustes />
      {/* v0.105: Salud del iPhone y el calendario que se actualiza solo */}
      <Conexiones salud={salud} />
      {/* (compartir, tanda 2) lo que has compartido desde este móvil */}
      <LoCompartido />
      {/* (058) el modo reloj: el entreno desde el Apple Watch */}
      <GrupoReloj />

      <AjustesDispositivo antes={<SeccionNotificaciones fila />} />
      {/* (FBE Esencial) sin chat, sin los ajustes de los mensajes */}
      {!suyo && <AjustesMensajes />}

      {guias.length > 0 && <Recursos titulo="Guías y recursos" id="grupo-guias" lista={guias} />}
      {faq.length > 0 && <Recursos titulo="Preguntas frecuentes" id="grupo-faq" lista={faq} />}
      {suyo && <FaqEsencial />}

      <GrupoIos titulo="Cuenta" id="grupo-cuenta" pie={`FBE Equipo, versión ${VERSION_APP}. Hola, ${perfil?.nombre || atleta.nombre}.`}>
        {/* (ajustes, 17/12/2026) donde se busca: «Tu suscripción», arriba de Cuenta (FBE Esencial) */}
        {suyo && <FilaIos icono="calendario" titulo="Tu suscripción" detalle="Cómo cambiarla o darte de baja" alTocar={() => setVerSuscripcion(true)} etiqueta="Tu suscripción"
          dentro={verSuscripcion && <HojaSuscripcion alCerrar={() => setVerSuscripcion(false)} />} />}
        <FilaIos icono="privacidad" titulo="Política de privacidad" detalle="Aceptada" alTocar={() => setVerPrivacidad(true)} etiqueta="Política de privacidad: leerla" />
        {/* (perfil, tanda 4) qué ve cada uno, de un vistazo */}
        <FilaPrivacidad salud={!!consSalud} />
        <li class="fila-ios fila-ios-bloque">
          <IcoIos n="escudo" tono={consSalud ? 'ok' : 'aviso'} />
          <span class="fila-ios-texto"><span class="fila-ios-titulo">Datos de salud</span><span class="peq terciario">{consSalud ? 'Consentimiento dado' : 'Sin consentimiento: no puedes registrar peso, check-in ni cómo llegas a cada sesión'}</span></span>
          <span class="fila-ios-fin">
            {consSalud
              ? <button class="btn btn-peq btn-peligro" onClick={() => setConfirmarRetirada(true)}>Retirar</button>
              : <button class="btn btn-peq btn-primario" onClick={async () => { await api.darConsentimientos(['datos_salud']); recargarConsentimientos(); consentimientos.recargar(true); }}>Dar</button>}
          </span>
          {confirmarRetirada && (
            <div class="fila-ios-control nota pila-s">
              <span>Si lo retiras, no podrás registrar peso, check-in, molestias ni cómo llegas a cada sesión, y la app dejará de usar lo que ya apuntaste. Lo ya registrado se conserva hasta que pidas borrarlo. Si tienes conectada Salud del iPhone, se desconecta y se borra lo que llegó de ahí (y lo que puso en tus hábitos y pesos, si no lo cambiaste tú).</span>
              <span class="fila">
                <button class="btn btn-peq" onClick={() => setConfirmarRetirada(false)}>Cancelar</button>
                <button class="btn btn-peq btn-peligro" onClick={async () => { await api.revocarConsentimiento(consSalud.id); setConfirmarRetirada(false); recargarConsentimientos(); consentimientos.recargar(true); aviso('Consentimiento retirado'); }}>Retirar consentimiento</button>
              </span>
            </div>
          )}
        </li>
        <FilaIos icono="descargar" titulo="Descargar mis datos" detalle="Todo lo que has registrado, en un archivo JSON">
          <button class="btn btn-peq" onClick={descargar}><Icono n="descargar" /> Descargar</button>
        </FilaIos>
        <FilaHojaCalculo />
        {modo !== 'demo' && <FilaIos icono="candado" titulo="Contraseña" alTocar={() => setCambiarPass(true)} valor="Cambiar" etiqueta="Cambiar la contraseña" />}
        <FilasCuentaSegura correo={backend.auth.sesion()?.user.email} />
        <FilaIos icono="salir" tono="alerta" titulo="Cerrar sesión en este dispositivo">
          <button class="btn btn-peq" onClick={salir}><Icono n="salir" /> Salir</button>
        </FilaIos>
        {!propio && <FilaIos icono="basura" tono="alerta" titulo="Borrar mi cuenta" detalle="Tu cuenta y todos tus datos" alTocar={() => setBorrarCuenta(true)} etiqueta="Borrar mi cuenta" />}
      </GrupoIos>
      </>}
      </div>

      {verPrivacidad && <Hoja titulo="Política de privacidad" alCerrar={() => setVerPrivacidad(false)} medio>{suyo && <p class="aviso-suave peq">En este texto, «tu coach» (y «mi coach» en el consentimiento) es Pelayo Fernández Cidón (FBE): en FBE Esencial nadie te hace un seguimiento personal, y es él quien responde de tus datos.</p>}<TextoPrivacidad /><p class="peq secundario">{TEXTO_CONSENTIMIENTO_SALUD}</p></Hoja>}
      {exportado && <HojaExportar titulo="Tus datos" nombre={`mis-datos-fbe-${hoyISO()}.json`} contenido={exportado} tipo="application/json" alCerrar={() => setExportado(null)} />}
      {cambiarPass && <CambiarPassword alCerrar={() => setCambiarPass(false)} />}
      {borrarCuenta && <HojaBorrarCuenta alCerrar={() => setBorrarCuenta(false)} />}
    </div>
  );
}

// La cabecera del perfil (v0.50): la foto en grande, el nombre, su bloque y su semana, y tres cifras de lo que lleva
// (semanas completas, sesiones hechas y récords). Solo con lo que ya hay: su constancia, cuántas sesiones ha hecho
// (solo sus identificadores) y sus récords (de su historial, el mismo que usa la vitrina).
function CabezaPerfil({ p, correo }) {
  const { api, atleta, perfil } = useApp();
  const entrena = conEntrenamiento(atleta);
  // (2/1/2027) recordado mientras la app está abierta (mem:): al volver a esta pantalla sale al momento y se pone al día por detrás
  const mem = (que) => ({ recuerdo: `mem:perfil:${api.uid()}:${atleta.id}:${que}:${entrena ? 1 : 0}` });
  const constancia = useCarga(() => (entrena ? api.constancia(atleta.id).catch(() => null) : Promise.resolve(null)), [atleta.id, entrena], mem('constancia'));
  const sesiones = useCarga(() => (entrena ? api.cuantasSesionesHechas(atleta.id).catch(() => null) : Promise.resolve(null)), [atleta.id, entrena], mem('sesiones'));
  const records = useCarga(() => (entrena ? api.cuantosRecords(atleta.id).catch(() => null) : Promise.resolve(null)), [atleta.id, entrena], mem('records'));
  const cifras = entrena ? [
    ['semanas', 'Semanas completas', constancia.datos?.semanasCompletas],
    ['sesiones', 'Sesiones', sesiones.datos],
    ['records', 'Récords', records.datos],
  ] : [];
  const bloque = p?.bloque ? `Bloque ${p.bloque.numero}: ${nombreBloque(p.bloque.nombre)}${p.actual ? ` · Semana ${p.actual.numero}` : ''}` : null;
  // v0.114: la portada (un dibujo que sale de tu nombre), el aro de tu racha alrededor de la foto y tu porqué
  const personal = usePersonal();
  const porque = personal.datos?.porque?.trim();
  const apodo = personal.datos?.apodo?.trim();
  // v0.116: la portada que eliges (cinco colores; solo en este móvil)
  const [portada, setPortada] = usePreferencia('fbe-portada-perfil', 'noche');
  const [elegir, setElegir] = useState(false);
  // (perfil, tanda 4, migración 073) su foto de portada (la ven su coach y, si estáis en la comunidad, el equipo)
  const { aviso, propio } = useApp();
  // (a medida, 080) la imagen que le ha puesto su coach: su portada mientras no ponga una foto suya
  const imagenSuya = useImagenPropia('perfil');
  const portadaFoto = useCarga(() => (propio || !api.portadaFoto ? Promise.resolve(undefined) : api.portadaFoto().catch(() => null)), [atleta.id]);
  const [subiendo, setSubiendo] = useState(false);
  const ponerFoto = async (archivo) => {
    if (!archivo) return;
    setSubiendo(true);
    try { const b = await recortarPortada(archivo); await api.ponerPortadaFoto(b); setElegir(false); aviso('Portada puesta'); portadaFoto.recargar(true); } catch (e) { aviso(e.message, 'error'); }
    setSubiendo(false);
  };
  const quitarFoto = async () => {
    try { await api.quitarPortadaFoto(); setElegir(false); aviso('Portada quitada'); portadaFoto.recargar(true); } catch (e) { aviso(e.message, 'error'); }
  };
  // (belleza 189) la portada ilustrada que has elegido (manda sobre la imagen que te puso tu coach; tu foto, sobre las dos)
  const ilus = PORTADAS_IMG.filter(([id]) => hayImagen(id));
  const ilu = imagenPortadaPerfil(portada) && hayImagen(portada) ? portada : null;
  const elegida = ilu ? portada : portadaValida(portada);
  return (
    <section class="perfil-cabeza con-portada" data-portada={portadaValida(portada)} aria-label={`${atleta.nombre}${bloque ? `, ${bloque}` : ''}`}>
      <PortadaPerfil texto={atleta.nombre} foto={portadaFoto.datos || (ilu ? null : imagenSuya) || null} imagen={portadaFoto.datos ? null : ilu} />
      <button type="button" class="btn-icono perfil-portada-btn" aria-label={ilus.length ? 'Cambiar la portada' : 'Cambiar el color de la portada'} aria-expanded={elegir ? 'true' : 'false'} onClick={() => setElegir(!elegir)}><Icono n="paleta" /></button>
      {elegir && (
        <div class={`perfil-portadas${ilus.length ? ' pp-con-ilus' : ''}`} role="radiogroup" aria-label={ilus.length ? 'Portada' : 'Color de la portada'}>
          {PORTADAS.map(([k, t]) => (
            <button key={k} type="button" role="radio" aria-checked={elegida === k ? 'true' : 'false'} data-portada={k} class="pp-muestra" onClick={() => { setPortada(k); setElegir(false); }}>
              <span class="pp-color" aria-hidden="true" /><span class="pp-nombre">{t}</span>
            </button>
          ))}
          {ilus.length > 0 && (
            <div class="pp-ilus">
              {ilus.map(([id, t]) => (
                <button key={id} type="button" role="radio" aria-checked={elegida === id ? 'true' : 'false'} class="pp-muestra pp-ilu" onClick={() => { setPortada(id); setElegir(false); }}>
                  <Imagen id={id} clase="pp-ilu-img" tamanos="96px" /><span class="pp-nombre">{t}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {elegir && portadaFoto.datos !== undefined && (
        <div class="perfil-portada-foto">
          <label class={`btn btn-peq${subiendo ? ' ocupado' : ''}`}><Icono n="camara" />{subiendo ? 'Subiendo…' : portadaFoto.datos ? 'Cambiar tu foto' : 'Poner tu foto'}
            <input type="file" accept="image/*" class="sr" disabled={subiendo} onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; ponerFoto(f); }} aria-label="Elegir una foto de portada" /></label>
          {portadaFoto.datos && <button type="button" class="btn btn-peq" onClick={quitarFoto}><Icono n="basura" />Quitar</button>}
        </div>
      )}
      <FotoConAnillo nombre={atleta.nombre} foto={perfil?.foto_grande || perfil?.foto} racha={constancia.datos?.racha || 0} clase="enorme" lleno ampliable />
      <div class="perfil-quien">
        <p class="perfil-nombre">{atleta.nombre}</p>
        {apodo && apodo !== atleta.nombre && <p class="peq secundario perfil-apodo">Te llamamos {apodo}</p>}
        {porque && <p class="perfil-frase">«{porque}»</p>}
        {correo && <p class="peq secundario perfil-correo">{correo}</p>}
        {bloque && <p class="perfil-bloque"><Icono n="semana" />{bloque}</p>}
      </div>
      {cifras.length > 0 && (
        <dl class="perfil-cifras">
          {cifras.map(([k, t, v]) => (
            <div key={k} data-k={k}>
              <dt>{t}</dt>
              {/* (belleza 638) al entrar en el perfil, cada cifra sube hasta su valor (una vez; quieta con «reducir movimiento») */}
              <dd class="num">{v == null ? <span class="sil" style="width:2ch;height:1em;display:inline-block" /> : <CifraSube texto={v} />}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function CambiarPassword({ alCerrar }) {
  const { backend, aviso } = useApp();
  const [pass, setPass] = useState('');
  const [error, setError] = useState(null);
  return (
    <Hoja titulo="Cambiar contraseña" alCerrar={alCerrar}>
      <form class="pila" onSubmit={async (e) => {
        e.preventDefault();
        if (pass.length < 10) { setError('Al menos 10 caracteres.'); return; }
        try { await backend.auth.cambiarPassword(pass); aviso('Contraseña cambiada'); alCerrar(); } catch (err) { setError(err.message); }
      }}>
        {error && <div class="error" role="alert">{error}</div>}
        <div class="campo"><label for="np">Nueva contraseña</label><input id="np" class="entrada" type="password" autoComplete="new-password" value={pass} onInput={(e) => setPass(e.currentTarget.value)} /></div>
        <button class="btn btn-primario btn-grande">Guardar</button>
      </form>
    </Hoja>
  );
}

// Guías, enlaces y preguntas frecuentes que publica el coach (v0.50: cada una en su lista agrupada; las guías, por
// categorías)
function Recursos({ titulo, id, lista }) {
  const { atleta } = useApp();
  const [video, setVideo] = useState(null);  // (YouTube) un recurso de vídeo se ve aquí, en su hoja
  const orden = CATEGORIAS_RECURSO.map(([c]) => c);
  const grupos = CATEGORIAS_RECURSO.map(([c, t]) => [c, t, lista.filter((x) => x.categoria === c)]).filter(([, , xs]) => xs.length)
    .sort(([a], [b]) => orden.indexOf(a) - orden.indexOf(b));
  const sinCategoria = lista.filter((x) => !orden.includes(x.categoria));
  if (sinCategoria.length) grupos.push(['otra', 'Otros', sinCategoria]);
  const varias = grupos.length > 1;
  return (
    <section class="seccion grupo-ios" aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      {grupos.map(([c, t, xs]) => (
        <div class="panel" key={c}>
          {varias && <div class="panel-pad peq secundario recursos-cab">{t}</div>}
          <ul class="lista">
            {xs.map((x) => (
              <li key={x.id} class="recurso">
                {x.url && esYoutube(x.url) ? (
                  <button type="button" class="recurso-enlace" onClick={() => setVideo(x)}>
                    <IcoIos n="video" />
                    <span><span class="nombre">{x.titulo}</span>{x.atleta_id === atleta.id && <span class="chip morado">Para ti</span>}{x.descripcion && <><br /><span class="detalle">{x.descripcion}</span></>}</span>
                    <Icono n="play" class="fila-ios-chevron" />
                  </button>
                ) : x.url ? (
                  <a class="recurso-enlace" href={x.url} target="_blank" rel="noopener">
                    <IcoIos n={c === 'faq' ? 'pregunta' : 'enlace'} />
                    <span><span class="nombre">{x.titulo}</span>{x.atleta_id === atleta.id && <span class="chip morado">Para ti</span>}{x.descripcion && <><br /><span class="detalle">{x.descripcion}</span></>}</span>
                    <Icono n="enlace" class="fila-ios-chevron" />
                  </a>
                ) : (
                  <details>
                    <summary><IcoIos n={c === 'faq' ? 'pregunta' : 'biblioteca'} /><span class="nombre">{x.titulo}</span>{x.atleta_id === atleta.id && <span class="chip morado">Para ti</span>}<Icono n="abajo" class="fila-ios-chevron" /></summary>
                    {x.descripcion && <p class="secundario peq" style="white-space:pre-line">{x.descripcion}</p>}
                  </details>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {video && <HojaVideo titulo={video.titulo} url={video.url} descripcion={video.descripcion || ''} alCerrar={() => setVideo(null)} />}
    </section>
  );
}

// (visual 4) El índice de los ajustes: una fila de accesos, pegada arriba, que salta a cada grupo. Sale de los grupos
// que hay (según la cuenta, unos están y otros no).
function IndiceAjustes() {
  const ref = useRef(null);
  const [grupos, setGrupos] = useState([]);
  useEffect(() => {
    const panel = ref.current?.closest('.perfil-cuerpo');
    if (!panel) return undefined;
    const leer = () => setGrupos([...panel.querySelectorAll(':scope > .grupo-ios > h2[id]')].map((h) => [h.id, h.textContent.trim()]));
    leer();
    const obs = new MutationObserver(leer);
    obs.observe(panel, { childList: true });
    return () => obs.disconnect();
  }, []);
  const ir = (id) => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.closest('.grupo-ios')?.scrollIntoView({ block: 'start', behavior: quieto ? 'auto' : 'smooth' });
  };
  return (
    <nav ref={ref} class="ajustes-indice" aria-label="Ir a un grupo de ajustes">
      {grupos.map(([id, t]) => <button key={id} type="button" class="chip" onClick={() => ir(id)}>{t}</button>)}
    </nav>
  );
}
