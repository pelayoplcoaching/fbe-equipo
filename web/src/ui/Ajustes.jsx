/* global __APP_VERSION__ */
import { useEstadoMicro, ActivarMicro, AyudaMicro } from './chat/NotaVoz.jsx';
import { puedeVozNativa } from './chat/voz-nativa.js';
import { textoMicro } from '../logica/notasVoz.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Segmentos, Icono, useApp, Hoja, GrupoIos, FilaIos, IcoIos } from './comunes.jsx';
import { leerAjustes, guardarAjustes, TAMANOS_LETRA, temaConSol, leerLento } from './ajustes.js';
import { OPCIONES_LIGERO, lentoVigente, DIAS_LENTO } from '../logica/ligero.js';
import { hoyISO, diasEntre } from '../logica/fechas.js';
import { prepararAudio, pitar, sonarSerie, SONIDOS_DESCANSO } from './atleta/sesion-comun.jsx';
import { hayVoz, hablar, vocesEspanol } from './voz.js';
import { PruebaSonido } from './PruebaSonido.jsx';
import { OndaSonido, PerfilesSonido, Volumen, duracionSonido } from './SonidoVista.jsx';
import { sonarFBE, sonarTanda, empezarPaisaje } from './sonido.js';
import { APARTADOS, PERFILES, perfilDe, ESCUCHAR } from '../logica/sonido.js';
import { plataformaPistaAqui, prepararPista, probarPista, frasesDelCoach, pararPista, descansoSonando } from './pista-descanso.js';
import { ACENTOS } from '../logica/acentos.js';
import { puedeVibrar, puedeTocar, vibrar } from './hapticos.js';
// (belleza 611) las cinco palabras del tacto, con su nombre (el orden, de menos a más)
const PALABRAS_TACTO = [['elegir', 'Elegir'], ['hecho', 'Hecho'], ['no', 'No'], ['aviso', 'Aviso'], ['celebrar', 'Celebrar']];
import { sinMovimiento } from './transiciones.js';
import { DESCANSOS_ATLETA, mmss } from '../logica/calculos.js';
import { puedeDifuminar } from './tecnica/Difuminar.jsx';
import { leerRed, mostrarOpcionWifi } from '../logica/red.js';

// (diseño, tanda 21) con su icono: el sol y la luna giran al elegirse (diseno.css, bloque 64)
// (v0.200) «Con el sol»: claro de día y oscuro desde la puesta de sol (la de Madrid de cada mes)
const TEMAS = [['sistema', <><Icono n="movil" class="seg-ico" /> Sistema</>], ['claro', <><Icono n="sol" class="seg-ico" /> Claro</>], ['oscuro', <><Icono n="luna" class="seg-ico" /> Oscuro</>], ['sol', <><Icono n="reloj" class="seg-ico" /> Con el sol</>]];
export const VERSION_APP = typeof __APP_VERSION__ === 'undefined' ? '' : String(__APP_VERSION__);

// (v0.207) Interruptor, en su propio archivo (Hoy y las notificaciones lo usan y así no cargan los ajustes al abrir la app)
import { Interruptor } from './Interruptor.jsx';
import { esIOS } from './pulido.js';
import { esApp, esAppAndroid, pluginNativo } from './nativo.js';
import { perezoso } from './perezoso.jsx';
import { verManual, conPrevia } from '../logica/manual-ruta.js';
// (belleza 343) la hoja «Gestos», en su propio trozo
const HojaGestos = perezoso(() => import('./HojaGestos.jsx'), 'HojaGestos', { mientras: null });
// (IA del iPhone, 13/12/2026) «Lo que hace tu iPhone», solo en la app
const HojaIAiPhone = perezoso(() => import('./HojaIAiPhone.jsx'), 'HojaIAiPhone', { mientras: null });
// (nativas, 14/12/2026) «Tu iPhone y tu reloj», solo en la app
const HojaNativas = perezoso(() => import('./HojaNativas.jsx'), 'HojaNativas', { mientras: null });
// (28/12/2026) «Widgets», solo en la app de Android que los trae
const HojaWidgetsAndroid = perezoso(() => import('./HojaWidgetsAndroid.jsx'), 'HojaWidgetsAndroid', { mientras: null });
// (manual de la app, 14/12/2026) el manual: al atleta se le abre con #manual (AtletaApp); al coach, aquí (su vista previa)
const HojaManual = perezoso(() => import('./Manual.jsx'), 'HojaManual', { mientras: null });
// (FBE Esencial en el App Store, 16/12/2026) «Tu suscripción», con su estado y sus ofertas: en su trozo (EsencialSuscripcion.jsx)
const GrupoDosRegalo = perezoso(() => import('./atleta/EsencialDos.jsx'), 'GrupoDosRegalo', { mientras: null });   // (158)
const GrupoSuscripcionApple = perezoso(() => import('./EsencialSuscripcion.jsx'), 'GrupoSuscripcionApple', { mientras: null });
export { Interruptor };

// Ajustes de este dispositivo (v0.50, en lista agrupada): tema, negro puro, acento y tamaño de la letra; en el móvil
// del atleta, además, «Sonido y vibración» (en su hoja), la pantalla encendida y los kilos en Hoy. El coach solo ve
// lo de la pantalla. antes: filas que van al principio del grupo (las notificaciones de este móvil).
// (belleza 438) «Bienvenida del día»: siempre (de serie), solo con algo que contar o nunca
const OPCIONES_BIENVENIDA = [['siempre', 'Siempre'], ['algo', 'A veces'], ['nunca', 'Nunca']];
const DETALLE_BIENVENIDA = {
  siempre: 'Te saluda la primera vez que abres la app cada día.',
  algo: 'Solo si hay algo que contar: un récord, un hito o tu vuelta.',
  nunca: 'Al abrir la app, directo a lo tuyo.',
};
// (v0.209) Lo que dice la fila del modo ligero: qué hace y cómo está ahora en este móvil
function detalleLigero(a) {
  const que = 'Sin cristal, cielo ni brillos: más quieto y más suelto.';
  if (a.ligero === 'si') return `${que} Puesto siempre.`;
  if (a.ligero === 'no') return `${que} Apagado siempre.`;
  const l = leerLento();
  const hoy = hoyISO();
  if (!lentoVigente(l, hoy)) return `${que} Automático: solo si el móvil va lento (ahora va bien).`;
  const quedan = Math.max(1, DIAS_LENTO - diasEntre(l.desde, hoy));
  return `${que} Ahora, puesto: ${l.por === 'memoria' ? 'poca memoria' : 'iba lento al abrir'} (se vuelve a mirar en ${quedan === 1 ? '1 día' : `${quedan} días`}).`;
}

export function AjustesDispositivo({ coach = false, antes = null }) {
  const { modo, atleta } = useApp() || {};
  // (FBE Esencial) quien va por su cuenta no tiene coach: lo suyo lo puede ver Pelayo
  const suyo = !coach && atleta?.modalidad === 'por_su_cuenta';
  const [a, setA] = useState(leerAjustes);
  const [cristal, setCristal] = useState(false);
  useEffect(() => { if (esApp()) import('./barra-cristal.js').then(async (m) => { m.arrancarCristal(); setCristal(await m.hayCristal()); }).catch(() => {}); }, []);
  const [sonido, setSonido] = useState(false);
  const [gestos, setGestos] = useState(false);
  const [iaHoja, setIaHoja] = useState(false);
  const [natHoja, setNatHoja] = useState(false);
  const [widHoja, setWidHoja] = useState(false);
  // (28/12/2026) lo del iPhone, solo en el iPhone: en la app de Android salían también, y allí no hacen nada
  const enIphone = esApp() && !esAppAndroid();
  const [manualHoja, setManualHoja] = useState(false);
  const conManual = verManual({ coach, demo: modo === 'demo', previa: conPrevia(), porSuCuenta: suyo });
  const cambiar = (k, v) => { const n = { ...a, [k]: v }; setA(n); guardarAjustes(n); };
  // (sonido, tanda 1) varios a la vez (un perfil de sonido)
  const cambiarVarios = (o) => { const n = { ...a, ...o }; setA(n); guardarAjustes(n); };
  // (v0.200) el color de acento nuevo entra con un barrido en círculo desde la muestra elegida (transición de vista)
  const cambiarAcento = (id, ev) => {
    const r = typeof document !== 'undefined' ? document.documentElement : null;
    if (!r || typeof document.startViewTransition !== 'function' || sinMovimiento() || r.dataset.vt) { cambiar('acento', id); return; }
    const caja = ev?.currentTarget?.closest?.('.acento-op')?.getBoundingClientRect?.();
    if (caja) { r.style.setProperty('--vt-x', `${Math.round(caja.left + caja.width / 2)}px`); r.style.setProperty('--vt-y', `${Math.round(caja.top + caja.height / 2)}px`); }
    r.dataset.vt = 'acento';
    let vt;
    try { vt = document.startViewTransition(() => cambiar('acento', id)); } catch { delete r.dataset.vt; cambiar('acento', id); return; }
    vt.finished.catch(() => {}).finally(() => { if (r.dataset.vt === 'acento') delete r.dataset.vt; });
  };
  // (diseño, tanda 21) el tema cambia fundiéndose (transición de vista de todo el documento), no a golpe
  const cambiarTema = (t) => {
    const r = typeof document !== 'undefined' ? document.documentElement : null;
    if (!r || typeof document.startViewTransition !== 'function' || sinMovimiento() || r.dataset.vt) { cambiar('tema', t); return; }
    r.dataset.vt = 'tema';
    let vt;
    try { vt = document.startViewTransition(() => cambiar('tema', t)); } catch { delete r.dataset.vt; cambiar('tema', t); return; }
    const fin = () => { if (r.dataset.vt === 'tema') delete r.dataset.vt; };
    vt.finished.then(fin, fin);
  };
  const resumenSonido = [a.sonido ? 'Sonido' : 'Sin sonido', a.voz && hayVoz() ? 'voz' : null, a.sonido && a.vozBloqueo && plataformaPistaAqui() ? 'avisa con el móvil bloqueado' : null, a.vibracion ? 'vibración' : null,
    a.descansoDefecto ? `descanso ${mmss(a.descansoDefecto)}` : 'sin descanso automático'].filter(Boolean).join(', ');
  // (FBE Esencial en el App Store) quien lo compró con Apple: su suscripción se cambia o se cancela en su cuenta de Apple
  // (16/12/2026) con su plan, hasta cuándo, sus avisos y sus ofertas (añadir la nutrición, pasarse al anual): EsencialSuscripcion.jsx
  const conApple = !coach && !!atleta?.esencial_apple && !!pluginNativo('FbeApp')?.comprasProductos;
  return (
    <>
    {conApple && <GrupoSuscripcionApple />}
    {suyo && <GrupoDosRegalo />}
    {conManual && (
      <GrupoIos titulo="Ayuda" id="grupo-ayuda">
        <FilaIos icono="documento" titulo="Manual de la app" detalle="Cómo se usa cada parte de la app, paso a paso, con dibujos y capturas"
          alTocar={() => (coach ? setManualHoja(true) : (location.hash = '#manual'))} etiqueta="Manual de la app" />
      </GrupoIos>
    )}
    {/* (ajustes y seguimiento, 17/12/2026) «Este móvil» en cuatro apartados, con su acceso arriba (el índice de Ajustes):
        Apariencia, Lectura y accesibilidad, Durante la sesión y Privacidad y vídeos. Una línea por opción. En la misma página
        (no en hojas aparte) para que el buscador del perfil, el de la app y los enlaces lleguen a cada ajuste como antes. */}
    <GrupoIos titulo={`Este ${coach ? 'dispositivo' : 'móvil'}`} id="grupo-este-movil">
      {antes}
      {enIphone && <FilaIos icono="estrella" titulo="Lo que hace tu iPhone" detalle="Dictar, entender tu comida, pasar audios a texto y Siri, en tu propio móvil" alTocar={() => setIaHoja(true)} etiqueta="Lo que hace tu iPhone" />}
      {enIphone && <FilaIos icono="movil" titulo="Tu iPhone y tu reloj" detalle={coach ? 'Bloquear con Face ID y los widgets al momento' : 'Cámara lenta, Apple Watch, Face ID, la sesión en la pantalla bloqueada y Salud'} alTocar={() => setNatHoja(true)} etiqueta="Tu iPhone y tu reloj" />}
      {!coach && !!pluginNativo('FbeWidgetsAndroid') && <FilaIos icono="movil" titulo="Widgets" detalle="Tu sesión, lo de hoy y tu semana en la pantalla de inicio" alTocar={() => setWidHoja(true)} etiqueta="Widgets" />}
    </GrupoIos>
    <GrupoIos titulo="Apariencia" id="grupo-apariencia">
      <FilaIos icono="tema" titulo="Tema" detalle={a.tema === 'sol' ? `Claro de día y oscuro desde la puesta de sol (ahora, ${temaConSol() === 'oscuro' ? 'oscuro' : 'claro'}).` : 'Sistema: como tu móvil. Con el sol: oscuro al anochecer.'}
        bloque={<Segmentos opciones={TEMAS} valor={a.tema} etiqueta="Tema" clase="amb-seg-pila" alCambiar={(v) => cambiarTema(v || 'sistema')} />} />
      {/* v0.49: negro puro para pantallas OLED, cuando se ve el tema oscuro */}
      {a.tema !== 'claro' && (
        <Interruptor id="aj-oled" icono="sueno" texto="Negro puro (OLED)" valor={!!a.oled} alCambiar={(v) => cambiar('oled', v)}
          ayuda={a.tema === 'oscuro' ? 'Fondo negro del todo: gasta menos batería.' : a.tema === 'sol' ? 'De noche, fondo negro del todo: gasta menos batería.' : 'Con el móvil en oscuro, fondo negro del todo.'} />
      )}
      {/* (iPhone 1.0.12) solo donde se puede: la app con iOS 26 */}
      {cristal && <Interruptor id="aj-cristal" icono="movil" texto="Barra de cristal" valor={!!a.cristal} alCambiar={(v) => cambiar('cristal', v)}
        ayuda="La barra de abajo, con el cristal de tu iPhone. En pruebas." />}
      {/* (vista 282) la luz cálida de noche */}
      <Interruptor id="aj-calida" icono="luna" texto="Luz cálida de noche" valor={a.calida === true} alCambiar={(v) => cambiar('calida', v)}
        ayuda={a.altoContraste ? 'Con el alto contraste no se aplica.' : 'De 22:00 a 7:00, los blancos más cálidos.'} />
      <li class="fila-ios fila-ios-bloque">
        <IcoIos n="paleta" />
        <fieldset class="acentos fila-ios-texto">
          <legend class="fila-ios-titulo">Color de acento</legend>
          <div class="acentos-lista">
            {ACENTOS.map((c) => (
              <label key={c.id} class="acento-op" style={{ '--m-claro': c.claro.morado, '--m-oscuro': c.oscuro.morado }}>
                <input type="radio" name="aj-acento" class="sr" value={c.id} checked={(a.acento || 'morado') === c.id} onChange={(e) => cambiarAcento(c.id, e)} />
                <span class="acento-muestra" aria-hidden="true"><Icono n="hecho" /></span>
                <span class="acento-nombre">{c.nombre}</span>
              </label>
            ))}
          </div>
          <span class="peq terciario">El de los botones y los enlaces. Todos se leen bien en claro y en oscuro.</span>
        </fieldset>
      </li>
      {/* (v0.200) la decoración de temporada: copos finos arriba en Navidad (del 20 de diciembre al 6 de enero) y en invierno */}
      <Interruptor id="aj-temporada" icono="nieve" texto="Decoración de temporada" ayuda="Copos en Navidad y en invierno; estrellas tenues de noche." valor={a.temporada !== false} alCambiar={(v) => cambiar('temporada', v)} />
      {/* (belleza 438 y 439) la bienvenida del día: cuándo sale y, para el atleta, con la portada de su perfil de fondo */}
      <FilaIos icono="sol" titulo="Bienvenida del día" detalle={DETALLE_BIENVENIDA[a.bienvenida] || DETALLE_BIENVENIDA.siempre}
        bloque={<Segmentos opciones={OPCIONES_BIENVENIDA} valor={a.bienvenida || 'siempre'} etiqueta="Bienvenida del día" alCambiar={(v) => cambiar('bienvenida', v || 'siempre')} />} />
      {!coach && <Interruptor id="aj-bienvenida-portada" icono="imagen" texto="Tu portada, en la bienvenida" ayuda="De fondo, la portada de tu perfil (si es de imagen)." valor={!!a.bienvenidaPortada} alCambiar={(v) => cambiar('bienvenidaPortada', v)} />}
    </GrupoIos>
    <GrupoIos titulo="Lectura y accesibilidad" id="grupo-lectura">
      {/* v0.50: el tamaño de la letra de toda la app (se guarda en este móvil, como el tema) */}
      <FilaIos icono="letra" titulo="Tamaño de la letra" detalle="Para toda la app, con sus cifras y sus botones."
        bloque={<Segmentos clase="segmentos-letra" opciones={TAMANOS_LETRA.map(([k, t]) => [k, t])} valor={a.letra || 'normal'} etiqueta="Tamaño de la letra" alCambiar={(v) => cambiar('letra', v || 'normal')} />} />
      {/* (color, mejoras 17 y 18) más contraste y ayuda para daltonismo */}
      <Interruptor id="aj-contraste" icono="ojo-abierto" texto="Alto contraste" ayuda="Textos y líneas al máximo, para ver mejor o con mucha luz." valor={!!a.altoContraste} alCambiar={(v) => cambiar('altoContraste', v)} />
      <Interruptor id="aj-daltonismo" icono="paleta" texto="Ayuda para daltonismo" ayuda="Azul y naranja en vez de verde y rojo." valor={!!a.daltonismo} alCambiar={(v) => cambiar('daltonismo', v)} />
      {/* (v0.209) el modo ligero: sin lo decorativo que más cuesta, solo si el móvil va lento (o siempre, o nunca) */}
      <FilaIos icono="rayo" titulo="Modo ligero" detalle={detalleLigero(a)}
        bloque={<Segmentos opciones={OPCIONES_LIGERO} valor={a.ligero || 'auto'} etiqueta="Modo ligero" alCambiar={(v) => cambiar('ligero', v || 'auto')} />} />
      {/* (tacto 205) modo zurdo */}
      {!coach && <Interruptor id="aj-zurdo" icono="intercambiar" texto="Modo zurdo" valor={a.zurdo === true} alCambiar={(v) => cambiar('zurdo', v)}
        ayuda="En la sesión, el ✓ y las teclas de acción, a la izquierda." />}
      {/* (belleza 343) lo que se hace con el dedo, en una lista, y «Solo botones» para quien lo prefiera */}
      {!coach && <FilaIos icono="gesto" titulo="Gestos" detalle={a.soloBotones ? 'Solo botones: todo se hace tocando' : 'Lo que puedes hacer con el dedo'} alTocar={() => setGestos(true)}
        etiqueta={`Gestos: ${a.soloBotones ? 'solo botones' : 'con gestos'}`} />}
    </GrupoIos>
    {!coach && (
      <GrupoIos titulo="Durante la sesión" id="grupo-en-sesion">
        {/* v0.66: modo gimnasio */}
        <Interruptor id="aj-gimnasio" icono="hoy" texto="Modo gimnasio" valor={!!a.gimnasio} alCambiar={(v) => cambiar('gimnasio', v)}
          ayuda="Cifras y botones más grandes, con más contraste." />
        {/* (belleza 538, v0.298) la sesión, en oscuro aunque el resto vaya en claro */}
        <Interruptor id="aj-sesion-noche" icono="luna" texto="La sesión, siempre de noche" ayuda="En oscuro, aunque el resto vaya en claro." valor={!!a.sesionNoche} alCambiar={(v) => cambiar('sesionNoche', v)} />
        <Interruptor id="aj-pantalla" icono="movil" texto="Pantalla encendida durante la sesión" ayuda="Sin desbloquear el móvil entre series." valor={a.pantalla} alCambiar={(v) => cambiar('pantalla', v)} />
        {/* v0.63 (1): el teclado de la app al apuntar las series (apagado, el del móvil, como antes) */}
        <Interruptor id="aj-teclado" icono="teclado" texto="Teclado de la app al apuntar las series" ayuda="Teclas grandes, −/+ y «Siguiente». Apagado, el del móvil." valor={a.tecladoApp !== false} alCambiar={(v) => cambiar('tecladoApp', v)} />
        <FilaIos icono="altavoz" titulo="Sonido y vibración" detalle={resumenSonido} alTocar={() => setSonido(true)} etiqueta={`Sonido y vibración: ${resumenSonido}`} />
        {/* v0.112: kilos o libras para las cargas del entreno (en este móvil; la base y tu coach, en kilos) */}
        <FilaIos icono="disco" titulo="Unidad de las cargas" detalle={a.unidadPeso === 'lb' ? `En libras: se guarda en kilos${suyo ? '' : ' y tu coach lo ve en kilos'}. Tu peso corporal, en kilos.` : 'Si tus discos y mancuernas van en libras.'}
          bloque={<Segmentos opciones={[['kg', 'Kilos (kg)'], ['lb', 'Libras (lb)']]} valor={a.unidadPeso === 'lb' ? 'lb' : 'kg'} etiqueta="Unidad de las cargas" alCambiar={(v) => cambiar('unidadPeso', v || 'kg')} />} />
      </GrupoIos>
    )}
    {!coach && (
      <GrupoIos titulo="Privacidad y vídeos" id="grupo-privacidad-videos">
        <Interruptor id="aj-peso-cifra" icono="bascula" texto="Ver los kilos en Hoy" ayuda="Y en el resumen de tu semana. Si no, Hoy dice cómo va tu peso, sin la cifra." valor={a.pesoCifra} alCambiar={(v) => cambiar('pesoCifra', v)} />
        {/* v0.60 (13): «Difuminar la cara» encendido de serie al enviar un vídeo (en este móvil) */}
        {puedeDifuminar(modo === 'demo') && <Interruptor id="aj-difuminar" icono="cara" texto="Difuminar la cara al enviar un vídeo" ayuda="Puesto de serie al enviarlo. Se hace en el móvil: el original no sale de él." valor={!!a.difuminarCara} alCambiar={(v) => cambiar('difuminarCara', v)} />}
        {/* v0.61 (20): solo donde el navegador dice si la conexión es wifi o datos móviles (Chrome de Android); en el iPhone
            y en el ordenador no se puede saber, así que no sale (no funcionaría) */}
        {mostrarOpcionWifi(leerRed()) && <Interruptor id="aj-solo-wifi" icono="enviar" texto="Subir los vídeos solo con wifi" ayuda={`Con datos móviles, el vídeo espera a una wifi («Subir ahora» lo manda antes).${leerRed().ahorro ? ' Con tu ahorro de datos, así no los gasta.' : ''}`} valor={!!a.soloWifi} alCambiar={(v) => cambiar('soloWifi', v)} />}
      </GrupoIos>
    )}
    {sonido && <HojaSonido a={a} cambiar={cambiar} cambiarVarios={cambiarVarios} alCerrar={() => setSonido(false)} />}
    {gestos && <HojaGestos a={a} cambiar={cambiar} alCerrar={() => setGestos(false)} />}
    {iaHoja && <HojaIAiPhone coach={coach} alCerrar={() => setIaHoja(false)} />}
    {natHoja && <HojaNativas coach={coach} alCerrar={() => setNatHoja(false)} />}
    {widHoja && <HojaWidgetsAndroid alCerrar={() => setWidHoja(false)} />}
    {manualHoja && <HojaManual q={{ todo: true, app: enIphone }} alCerrar={() => setManualHoja(false)} />}
    </>
  );
}

// Sonido, voz y vibración del descanso (v0.50: en su hoja, para que el perfil se lea de un vistazo). v0.52.2: y el
// descanso que arranca solo si el coach no ha puesto uno
function HojaSonido({ a, cambiar, cambiarVarios, alCerrar }) {
  const { aviso, atleta } = useApp();
  const suyo = atleta?.modalidad === 'por_su_cuenta';
  // (sonido, tanda 1) «Escuchar todos»: la familia entera, en orden, con el nombre de lo que suena
  const [oyendo, setOyendo] = useState(null);
  const pararTanda = useRef(null);
  useEffect(() => () => pararTanda.current?.(), []);
  const escucharTodos = () => {
    if (pararTanda.current) { pararTanda.current(); pararTanda.current = null; return; }
    prepararAudio();
    const lista = ESCUCHAR.flatMap(([k, nombre, datos]) => (datos || [{}]).map((d, i) => [k, d, nombre + (datos && datos.length > 1 ? ` (${i + 1})` : '')]));
    pararTanda.current = sonarTanda(lista, { cada: 950, alSonar: (n) => { setOyendo(n); if (!n) pararTanda.current = null; } });
  };
  const perfil = perfilDe(a);
  const [prueba, setPrueba] = useState(false);
  // (las voces del móvil a veces llegan tarde: «voiceschanged»)
  const [voces, setVoces] = useState(vocesEspanol);
  useEffect(() => {
    const ss = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (!ss?.addEventListener) return undefined;
    const al = () => setVoces(vocesEspanol());
    ss.addEventListener('voiceschanged', al);
    return () => ss.removeEventListener?.('voiceschanged', al);
  }, []);
  const probarApartado = (k) => { prepararAudio(); sonarFBE({ entreno: 'serie', juego: 'cuenta', chat: 'recibido', avisos: 'animo' }[k], k === 'juego' ? { segundo: 1 } : { n: 2, total: 4 }, { forzar: true }); };
  const nombreSonido = (k) => (SONIDOS_DESCANSO.find(([v]) => v === k) || [])[1] || k;
  // Suena el que se ve elegido (no el guardado: por si este navegador no deja guardar) y lo dice. (sonido 91) Su onda avanza
  // mientras suena y el botón lleva un anillo que se llena con lo que dura
  const [toque, setToque] = useState(0);
  const [dura, setDura] = useState(1);
  const tocarSonido = (k = a.sonidoDescanso) => { prepararAudio(); pitar(k); setToque((t) => t + 1); duracionSonido(k).then(setDura).catch(() => {}); };
  const probar = (k = a.sonidoDescanso) => { tocarSonido(k); aviso(`Suena: ${nombreSonido(k)}`); };
  const plataforma = plataformaPistaAqui();
  return (
    <Hoja titulo="Sonido y vibración" alCerrar={alCerrar}>
      {/* (sonido, tanda 1) tres perfiles de un toque */}
      <div class="panel panel-pad pila-s aj-perfil-sonido">
        <span id="aj-perfil-t">Cuánto suena la app</span>
        {/* (sonido 93) como tarjetas, con su ilustración */}
        <PerfilesSonido perfil={perfil}
          alElegir={(v) => { cambiarVarios(PERFILES[v].ajustes); prepararAudio(); sonarFBE('ui', {}, { forzar: true }); aviso(`${PERFILES[v].nombre}: ${PERFILES[v].ayuda.toLowerCase()}`); }} />
        {!perfil && <span class="peq terciario">A tu manera: lo has elegido tú, uno a uno, aquí abajo.</span>}
        <button type="button" class="btn btn-peq aj-escuchar" onClick={escucharTodos} aria-pressed={oyendo ? 'true' : 'false'}><Icono n="altavoz" />{oyendo ? 'Parar' : 'Escuchar todos'}</button>
        {oyendo && <span class="peq secundario" role="status">Suena: {oyendo}</span>}
        <button type="button" class="btn btn-peq plano" style="justify-self:start" onClick={() => setPrueba(true)}><Icono n="altavoz" /> Prueba de sonido</button>
      </div>
      {prueba && <PruebaSonido alCerrar={() => { setPrueba(false); cambiarVarios(leerAjustes()); }} />}
      <div class="panel grupo-ios-hoja">
        <ul class="lista">
          <li class="panel-pad pila-s">
            <label for="aj-descanso-defecto">{suyo ? 'Descanso si el ejercicio no lo lleva' : 'Descanso si tu coach no lo pone'}</label>
            <select id="aj-descanso-defecto" class="selector" aria-describedby="aj-descanso-defecto-ayuda" value={a.descansoTipo ? 'tipo' : String(a.descansoDefecto)}
              onChange={(e) => { const v = e.currentTarget.value; if (v === 'tipo') cambiar('descansoTipo', true); else cambiarVarios({ descansoTipo: false, descansoDefecto: Number(v) }); }}>
              <option value="tipo">Según el ejercicio</option>
              {DESCANSOS_ATLETA.map((v) => <option key={v} value={String(v)}>{v ? mmss(v) : 'Sin descanso automático'}</option>)}
            </select>
            <span class="peq terciario" id="aj-descanso-defecto-ayuda">Arranca solo al marcar una serie de un ejercicio {suyo ? 'sin descanso pautado' : 'en el que tu coach no te ha puesto descanso'}. {a.descansoTipo ? 'Según el ejercicio: 1:30 en los pequeños, 2:00 en máquinas y ejercicios de varios músculos y 3:00 en los grandes con barra. ' : ''}Para un ejercicio en concreto, elige otro en su «Más», en «Descanso».</span>
          </li>
          <Interruptor id="aj-sonido" icono="altavoz" texto="Sonido al acabar el descanso" ayuda="Y al batir un récord o ganar un disco" valor={a.sonido} alCambiar={(v) => cambiar('sonido', v)} />
          {/* pulido 7 */}
          <Interruptor id="aj-sonido-serie" icono="altavoz" texto="Sonido al marcar una serie" ayuda="Un tic suave, y unas notas al terminar la sesión. No corta tu música" valor={a.sonidoSerie !== false}
            alCambiar={(v) => { cambiar('sonidoSerie', v); if (v) { prepararAudio(); sonarSerie(); } }} />
          {a.sonido && (
            <li class="panel-pad pila-s">
              <label for="aj-sonido-descanso">Qué suena</label>
              <div class="fila-envolver">
                <select id="aj-sonido-descanso" class="selector" style="flex:1;min-width:11rem" value={a.sonidoDescanso} onChange={(e) => { const v = e.currentTarget.value; cambiar('sonidoDescanso', v); probar(v); }}>
                  {SONIDOS_DESCANSO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
                <button class="btn btn-peq aj-probar" onClick={() => probar()} style={`--dur:${dura}s`}>
                  {toque > 0 ? <svg key={toque} class="aj-probar-aro" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" pathLength="100" /></svg> : <Icono n="altavoz" />} Probar
                </button>
              </div>
              <OndaSonido k={a.sonidoDescanso} toque={toque} />
              <label for="aj-volumen" class="separa"><span>Volumen</span><span class="peq terciario num">{Math.round((Number(a.volumen) || 1) * 100)} %</span></label>
              {/* (sonido 94) suena al soltarlo y marca el de serie */}
              <Volumen id="aj-volumen" min={0.1} max={1} valor={a.volumen} alCambiar={(v) => cambiar('volumen', v)} alSoltar={() => tocarSonido()} />
              <span class="peq terciario">«FBE» es el motivo de la app; los demás, los de FBE Timer. Si se oye bajo, sube también el volumen del móvil.</span>
              {/* (sonido, tanda 1) el volumen de cada apartado (por debajo del general) */}
              <fieldset class="aj-apartados">
                <legend class="peq secundario">Cada apartado</legend>
                {APARTADOS.map(([k, t]) => (
                  <div key={k} class="aj-apartado">
                    <label for={`aj-vol-${k}`}><span>{t}</span><span class="peq terciario num">{Math.round((a.volumenes?.[k] ?? 1) * 100)} %</span></label>
                    <Volumen id={`aj-vol-${k}`} valor={a.volumenes?.[k] ?? 1} alCambiar={(v) => cambiar('volumenes', { ...a.volumenes, [k]: v })} alSoltar={() => probarApartado(k)} />
                    <button type="button" class="btn btn-peq btn-icono plano" onClick={() => probarApartado(k)} aria-label={`Probar: ${t}`}><Icono n="altavoz" /></button>
                  </div>
                ))}
              </fieldset>
            </li>
          )}
          {a.sonido && <Interruptor id="aj-brillante" icono="altavoz" texto="Modo gimnasio con ruido" ayuda="Sonidos más brillantes y un poco más fuertes, para oírlos por encima de la música de la sala" valor={!!a.sonidoBrillante}
            alCambiar={(v) => { cambiar('sonidoBrillante', v); prepararAudio(); setTimeout(() => sonarFBE('serie', { n: 4, total: 4 }, { forzar: true, ajustes: { ...leerAjustes(), sonidoBrillante: v } }), 30); }} />}
          {a.sonido && <Interruptor id="aj-mitad" icono="reloj" texto="Aviso a mitad del descanso" ayuda="Una nota grave y suave, en los descansos de 40 segundos o más" valor={!!a.avisoMitad} alCambiar={(v) => { cambiar('avisoMitad', v); if (v) { prepararAudio(); sonarFBE('mitad', {}, { forzar: true }); } }} />}
          {a.sonido && <Interruptor id="aj-diez" icono="reloj" texto="Aviso a falta de 10 segundos" ayuda="Dos notas suaves, para ir preparándote (con la voz, lo dice ella)" valor={a.avisoDiez !== false} alCambiar={(v) => { cambiar('avisoDiez', v); if (v) { prepararAudio(); sonarFBE('diez', {}, { forzar: true }); } }} />}
          {a.sonido && <Interruptor id="aj-respira-sonido" icono="sueno" texto="Sonido de «Respira»" ayuda="Con «Respira» puesto en el descanso, un soplo suave que sube al inspirar y baja al soltar" valor={a.respiraSonido !== false} alCambiar={(v) => { cambiar('respiraSonido', v); if (v) { prepararAudio(); sonarFBE('respira-dentro', { dura: 2 }, { forzar: true }); } }} />}
          <Interruptor id="aj-avisos" icono="trofeo" texto="Sonidos de logros y comunidad" ayuda="Al conseguir un logro, recibir un ánimo o cumplir un reto del equipo, con la app abierta" valor={a.sonidosAvisos !== false} alCambiar={(v) => { cambiar('sonidosAvisos', v); if (v) { prepararAudio(); sonarFBE('logro', { nivel: 2 }, { forzar: true }); } }} />
          <Interruptor id="aj-interfaz" icono="hecho" texto="Sonidos de la interfaz" ayuda="Un toque casi imperceptible al marcar algo como hecho (un hábito, el check-in, una tarea, el peso), un tic al cambiar de pestaña, el clic de los interruptores, un susurro al abrir una hoja y la regla, salto a salto" valor={!!a.sonidosInterfaz} alCambiar={(v) => { cambiar('sonidosInterfaz', v); if (v) { prepararAudio(); sonarFBE('ui', {}, { forzar: true }); } }} />
          {/* (v0.305) el aullido del lobo con sonido al abrir: solo donde puede sonar sin un toque antes (no en Safari del iPhone; sí en la app) */}
          {(!esIOS() || esApp()) && <Interruptor id="aj-aullido" icono="altavoz" texto="Aullido al abrir" ayuda="El lobo de la portada aúlla con sonido la primera vez que abres la app cada día" valor={a.aullido === true} alCambiar={(v) => { cambiar('aullido', v); if (v) { prepararAudio(); import('./aullido-voz.js').then((m) => m.sonarAullido()).catch(() => {}); } }} />}
          {/* (sonido 2) el clic del teclado, «¿Seguimos?», el paisaje sonoro del descanso y el horario sin sonidos */}
          <Interruptor id="aj-teclado-clic" icono="teclado" texto="Clic del teclado" ayuda="Un clic casi imperceptible en cada tecla del teclado de la app" valor={!!a.sonidoTeclado} alCambiar={(v) => { cambiar('sonidoTeclado', v); if (v) { prepararAudio(); sonarFBE('tecla', {}, { forzar: true }); } }} />
          {a.sonido && <Interruptor id="aj-seguimos" icono="reloj" texto="«¿Seguimos?»" ayuda="Si acaba el descanso y pasa un minuto sin marcar la serie, un recordatorio suave (y otro a los tres minutos)" valor={a.avisoSeguimos !== false} alCambiar={(v) => { cambiar('avisoSeguimos', v); if (v) { prepararAudio(); sonarFBE('seguimos', {}, { forzar: true }); } }} />}
          {a.sonido && (
            <li class="panel-pad pila-s">
              <label for="aj-paisaje">Sonido de fondo en el descanso</label>
              <div class="fila-envolver">
                <select id="aj-paisaje" class="selector" style="flex:1;min-width:11rem" value={a.paisajeDescanso || ''} onChange={(e) => { const v = e.currentTarget.value || null; cambiar('paisajeDescanso', v); if (v) { prepararAudio(); const parar = empezarPaisaje(v); setTimeout(parar, 3500); } }}>
                  <option value="">Ninguno</option><option value="marron">Ruido marrón</option><option value="lluvia">Lluvia</option><option value="bosque">Bosque</option>
                </select>
              </div>
              <span class="peq terciario">Muy suave, mientras dura el descanso, y se apaga al acabar. Para quien entrena en casa o en silencio. Gasta algo más de batería.</span>
            </li>
          )}
          <Interruptor id="aj-silencio" icono="sueno" texto="Horario sin sonidos" ayuda="En esas horas no suenan el chat, los logros, la comunidad ni la interfaz; lo del entreno, sí" valor={!!a.silencioActivo} alCambiar={(v) => cambiar('silencioActivo', v)} />
          {a.silencioActivo && (
            <li class="panel-pad aj-horario">
              <label for="aj-silencio-desde">De</label><input id="aj-silencio-desde" type="time" class="entrada" value={a.silencioDesde} onChange={(e) => cambiar('silencioDesde', e.currentTarget.value || '23:00')} />
              <label for="aj-silencio-hasta">a</label><input id="aj-silencio-hasta" type="time" class="entrada" value={a.silencioHasta} onChange={(e) => cambiar('silencioHasta', e.currentTarget.value || '08:00')} />
            </li>
          )}
          {a.sonido && <Interruptor id="aj-cuenta" icono="reloj" texto="Cuenta atrás en los últimos segundos" ayuda="Notas que suben en los cinco últimos (tres en los descansos cortos), para saber que se acaba sin mirar el móvil" valor={a.cuentaAtras} alCambiar={(v) => { cambiar('cuentaAtras', v); if (v) { prepararAudio(); [5, 4, 3, 2, 1].forEach((sg, i) => setTimeout(() => sonarFBE('cuenta', { segundo: sg }, { forzar: true }), i * 260)); } }} />}
          {/* v0.48: el entrenador por voz (Web Speech), apagado de entrada; donde el navegador no habla, desactivado */}
          <Interruptor id="aj-voz" icono="mensaje" texto="Entrenador por voz" desactivado={!hayVoz()}
            ayuda={hayVoz() ? 'Te dice la siguiente serie («Serie 3 de press banca: 80 kilos por 6»), los últimos segundos del descanso y la última serie. La música sigue sonando (baja un momento mientras habla).' : 'Este navegador no puede hablar: los avisos del descanso siguen con su sonido.'}
            valor={!!a.voz && hayVoz()} alCambiar={(v) => { cambiar('voz', v); if (v) hablar('Serie 1 de press banca: 60 kilos por 8.', { forzar: true }); }} />
          {a.voz && hayVoz() && <li class="panel-pad separa"><span class="peq secundario">¿Se oye bien?</span><button class="btn btn-peq" onClick={() => hablar('Serie 3 de sentadilla: 80 kilos por 6. Última serie.', { forzar: true })}><Icono n="altavoz" /> Probar la voz</button></li>}
          {/* (sonido 2, tanda 6) la voz del móvil: cuál (de las que tenga en español) y a qué velocidad; y contar las repeticiones */}
          {a.voz && hayVoz() && (
            <li class="panel-pad pila-s">
              {voces.length > 1 && <><label for="aj-voz-nombre">Qué voz</label>
                <select id="aj-voz-nombre" class="selector" value={a.vozNombre || ''} onChange={(e) => { cambiar('vozNombre', e.currentTarget.value || null); setTimeout(() => hablar('Serie 2 de remo: 50 kilos por 10.', { forzar: true }), 50); }}>
                  <option value="">La del móvil</option>
                  {voces.map((v) => <option key={v.nombre} value={v.nombre}>{v.nombre} ({v.idioma})</option>)}
                </select></>}
              <span id="aj-voz-vel-t">Velocidad</span>
              <Segmentos etiqueta="Velocidad de la voz" valor={Number(a.vozVelocidad) || 1} opciones={[[0.85, 'Más despacio'], [1, 'Normal'], [1.15, 'Más rápido']]} alCambiar={(v) => { if (v == null) return; cambiar('vozVelocidad', v); setTimeout(() => hablar('Serie 2 de remo: 50 kilos por 10.', { forzar: true }), 50); }} />
            </li>
          )}
          {hayVoz() && <Interruptor id="aj-contar" icono="mensaje" texto="Contar las repeticiones con el metrónomo" ayuda="Con el metrónomo de tempo, la voz dice cada repetición al empezarla" valor={!!a.contarReps} alCambiar={(v) => cambiar('contarReps', v)} />}
          {/* (sonido, tanda 3) las frases que grabe el coach, con su voz */}
          <Interruptor id="aj-voz-coach" icono="micro" texto={suyo ? 'Frases de Pelayo, con su voz' : 'Frases de tu coach, con su voz'} ayuda={`Si ${suyo ? 'Pelayo' : 'tu coach'} las ha grabado: «¡Vamos!», «Última serie», «¡Récord!»… en su momento de la sesión`} valor={a.vozCoach !== false} alCambiar={(v) => cambiar('vozCoach', v)} />
          {/* v0.62: el aviso con el móvil bloqueado (la pista del descanso). Solo donde puede funcionar: iPhone con Safari 16.4 o
              más (la app de inicio o Safari) y Android; en el ordenador no sale. Apagado de serie: pausa la música de otras apps */}
          {a.sonido && plataforma && (
            <Interruptor id="aj-bloqueo" icono="candado" texto="Avisar aunque bloquees el móvil" valor={!!a.vozBloqueo}
              ayuda={`Suena el aviso al acabar el descanso aunque el móvil esté bloqueado${plataforma === 'ios' ? ' o en silencio' : ''}, y la pantalla de bloqueo enseña lo que queda. A cambio, tu música (${plataforma === 'ios' ? 'Spotify, Apple Music' : 'Spotify, YouTube Music'}…) se pausa en cada descanso y tienes que volver a darle a play.${a.voz && frasesDelCoach() ? ' Con el móvil bloqueado, la cuenta y el final los dice la voz grabada de tu coach.' : ' Con el móvil bloqueado suena el aviso (un sonido), no la voz: la voz del móvil solo habla con la app delante.'}`}
              alCambiar={(v) => { cambiar('vozBloqueo', v); if (v) setTimeout(() => prepararPista(), 0); else pararPista(); }} />
          )}
          {/* (sonido 2, tanda 7) con la pista, marcar la serie desde el botón de los auriculares */}
          {a.sonido && plataforma && a.vozBloqueo && (
            <Interruptor id="aj-auriculares" icono="play" texto="Marcar la serie desde los auriculares" valor={!!a.auricularesSerie}
              ayuda="Pasado el aviso del descanso, el botón de pausa de los auriculares (o de la pantalla de bloqueo) marca la serie que toca con lo propuesto, y la voz lo confirma. La pista sigue minuto y medio más en silencio para que llegue el botón (tu música sigue en pausa ese rato). Depende del móvil y de los auriculares."
              alCambiar={(v) => cambiar('auricularesSerie', v)} />
          )}
          {a.sonido && plataforma && a.vozBloqueo && (() => {
            // (con un descanso de verdad sonando, no: la prueba lo cambiaría por la suya)
            const ocupado = descansoSonando();
            return (
              <li class="panel-pad separa">
                <span class="peq secundario" id="aj-probar-bloqueo-ayuda">{ocupado ? 'Tienes un descanso en marcha: pruébalo cuando acabe' : 'Bloquea el móvil y espera 10 segundos'}</span>
                <button class="btn btn-peq" disabled={ocupado} aria-describedby="aj-probar-bloqueo-ayuda" onClick={() => {
                  prepararAudio();
                  const r = probarPista(10);
                  if (r === 'ocupado') aviso('Tienes un descanso en marcha: pruébalo cuando acabe', 'error');
                  else aviso(r ? 'Bloquea el móvil: en 10 segundos suena el aviso' : 'Aún se está preparando: vuelve a probar en un momento', r ? undefined : 'error');
                }}><Icono n="candado" /> Probar con el móvil bloqueado</button>
              </li>
            );
          })()}
          <Interruptor id="aj-vibracion" icono="vibrar" texto="Vibración al acabar el descanso" ayuda="Y en el metrónomo y los intervalos, en los móviles que la permiten" valor={a.vibracion} alCambiar={(v) => cambiar('vibracion', v)} />
          {/* v0.49: la vibración al tocar, con su propio interruptor (de serie, encendida) */}
          {/* pulido 6: también en los interruptores, las casillas y los «+» y «−»; en iPhone, donde iOS lo deja */}
          <Interruptor id="aj-hapticos" icono="vibrar" texto="Vibración al tocar" desactivado={!puedeTocar()}
            ayuda={puedeVibrar() ? 'Un toque corto al marcar una serie o una casilla, al cambiar un interruptor, al batir un récord y al enviar el check-in.'
              : puedeTocar() ? 'Un toque corto al marcar una serie o una casilla y al cambiar un interruptor. En iPhone depende de la versión de iOS: si no lo notas, tu iPhone no lo permite.'
                : 'Este navegador no deja vibrar a las webs (en iPhone, Safari no lo permite).'}
            valor={a.hapticos !== false && puedeTocar()} alCambiar={(v) => { cambiar('hapticos', v); if (v) vibrar('serie'); }} />
          {/* (belleza 610 ◆, v0.301) la intensidad del tacto: donde el móvil vibra de verdad (en el iPhone solo hay un toque) */}
          {puedeVibrar() && a.hapticos !== false && (
            <li class="panel-pad pila-s" id="aj-tacto">
              <span class="peq secundario">Intensidad del tacto</span>
              <Segmentos opciones={[['suave', 'Suave'], ['normal', 'Normal'], ['marcado', 'Marcado']]} valor={a.tacto || 'normal'} etiqueta="Intensidad del tacto"
                alCambiar={(v) => { cambiar('tacto', v || a.tacto || 'normal'); vibrar('hecho', { sonido: false }); }} />
            </li>
          )}
          {/* (belleza 611 ✎) «Probar el tacto»: las cinco palabras de la app, para sentirlas en tu móvil */}
          {puedeTocar() && a.hapticos !== false && (
            <li class="panel-pad pila-s" id="aj-probar-tacto">
              <span class="peq secundario">Probar el tacto</span>
              <div class="tl-probar" role="group" aria-label="Probar el tacto">
                {PALABRAS_TACTO.map(([k, t]) => <button type="button" class="btn btn-peq" key={k} onClick={() => vibrar(k, { sonido: false })}>{t}</button>)}
              </div>
            </li>
          )}
          <li class="panel-pad separa">
            <span class="peq secundario">¿Se oye y vibra bien?</span>
            <button class="btn btn-peq" onClick={() => probar()}>Probar el aviso</button>
          </li>
        </ul>
      </div>
    </Hoja>
  );
}

// v0.54: los mensajes. «Mostrar cuándo estoy en línea» se guarda en la cuenta (la base la respeta: sin ella, no se
// guarda tu última conexión ni compartes «en línea», y tampoco ves la de la otra parte, como en WhatsApp); «Fondo del
// chat», en este móvil.
export function AjustesMensajes({ coach = false }) {
  const { api, aviso } = useApp();
  const [a, setA] = useState(leerAjustes);
  const [visible, setVisible] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { let vivo = true; api.miPresencia().then((p) => vivo && setVisible(p.visible !== false)).catch(() => vivo && setVisible(true)); return () => { vivo = false; }; }, []);
  const cambiar = (k, v) => { const n = { ...a, [k]: v }; setA(n); guardarAjustes(n); };
  async function cambiarVisible(v) {
    setOcupado(true);
    try {
      const r = await api.marcarPresencia(v);
      setVisible(r?.visible !== false);
      api.reiniciarChats?.();
      window.dispatchEvent(new Event('fbe-presencia'));
      aviso(v ? 'Ahora se ve cuándo estás en línea' : 'Ya no se ve cuándo estás en línea');
    } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  }
  const otro = coach ? 'tus atletas' : 'tu coach';
  // (v0.180) el micro de las notas de voz: cómo está, y activarlo o probarlo con un botón
  const micro = useEstadoMicro();
  const tm = textoMicro(micro.estado, micro.recordado);
  const [hojaMicro, setHojaMicro] = useState(null);
  return (
    <GrupoIos titulo="Mensajes" id="grupo-mensajes" pie="El fondo, los sonidos y las fotos en HD se guardan en este móvil; lo de «en línea», en tu cuenta.">
      <Interruptor id="aj-en-linea" icono="ojo" texto="Mostrar cuándo estoy en línea" valor={visible !== false} desactivado={visible === null || ocupado}
        ayuda={`Con esto, ${otro} ve${coach ? 'n' : ''} cuándo estás en el chat y tu última conexión («últ. vez hoy a las 18:42»). Si lo apagas, no se guarda y tú tampoco verás la suya.`}
        alCambiar={cambiarVisible} />
      <FilaIos icono="imagen" titulo="Fondo del chat" detalle={a.fondoChat === 'liso' ? 'Liso' : 'Con dibujos de FBE, muy suaves (con el negro puro, liso)'}
        bloque={<Segmentos opciones={[['dibujos', 'Con dibujos'], ['liso', 'Liso']]} valor={a.fondoChat || 'dibujos'} etiqueta="Fondo del chat" alCambiar={(v) => cambiar('fondoChat', v || 'dibujos')} />} />
      <FilaIos icono="micro" titulo={`Micrófono: ${tm.titulo.toLowerCase()}`} detalle={tm.detalle}
        bloque={<button type="button" class="btn btn-peq" onClick={() => setHojaMicro(tm.clave === 'bloqueado' ? 'ayuda' : tm.clave === 'activado' ? 'probar' : 'activar')}>{tm.boton}</button>} />
      <Interruptor id="aj-voz-revisar" icono="play" texto="Escuchar las notas de voz antes de enviarlas" valor={a.vozRevisar === true}
        ayuda="Apagado, la nota sale al soltar el micro (como en WhatsApp). Encendido, siempre la escuchas primero y la envías tú." alCambiar={(v) => cambiar('vozRevisar', v)} />
      {/* (iPhone 1.0.10, F24, en pruebas) la grabadora del iPhone: la nota sigue con el móvil bloqueado */}
      {puedeVozNativa() && (
        <Interruptor id="aj-voz-fondo" icono="micro" texto="Seguir grabando con el móvil bloqueado (en pruebas)" valor={a.vozFondo === true}
          ayuda="Las notas de voz se graban con el micro del iPhone y siguen aunque bloquees el móvil o cambies de app. Mientras está en pruebas, viene apagado: si algo falla, quítalo." alCambiar={(v) => cambiar('vozFondo', v)} />
      )}
      {hojaMicro === 'ayuda' && <AyudaMicro alCerrar={() => setHojaMicro(null)} />}
      {(hojaMicro === 'activar' || hojaMicro === 'probar') && <ActivarMicro soloProbar={hojaMicro === 'probar'} alCerrar={() => setHojaMicro(null)} />}
      {/* (21/12/2026, W7) dos toques en un mensaje: una reacción */}
      <FilaIos icono="cara" titulo="Dos toques en un mensaje" detalle={a.dobleToque === '' ? 'Apagado' : `Reacciona con ${a.dobleToque || '💪'}`}
        bloque={<Segmentos opciones={[['💪', '💪'], ['❤️', '❤️'], ['👍', '👍'], ['🔥', '🔥'], ['', 'No']]} valor={a.dobleToque ?? '💪'} etiqueta="Reacción con dos toques" alCambiar={(v) => { if (v !== null) cambiar('dobleToque', v); }} />} />
      {/* (audios, A1) en la app de iPhone: el texto y el resumen de las notas de voz, solos */}
      {!!pluginNativo('FbeApp')?.vozTranscribir && (
        <Interruptor id="aj-resumir-voz" icono="micro" texto="Resumir las notas de voz al abrir el chat" valor={a.resumirVoz === true}
          ayuda="Tu iPhone pasa a texto y resume las que te mandan, sin que toques nada. Se hace en el propio móvil y se guarda solo en él." alCambiar={(v) => cambiar('resumirVoz', v)} />
      )}
      <Interruptor id="aj-sonidos-chat" icono="altavoz" texto="Sonidos del chat" valor={a.sonidosChat !== false}
        ayuda="Un tono suave al enviar y al recibir un mensaje, solo con el chat abierto (nunca en una conversación silenciada)." alCambiar={(v) => cambiar('sonidosChat', v)} />
      <Interruptor id="aj-fotos-hd" icono="imagen" texto="Enviar las fotos en HD" valor={a.fotosHd === true}
        ayuda="Más grandes (y más pesadas). Siempre se envían sin los datos de la foto (ubicación, móvil)." alCambiar={(v) => cambiar('fotosHd', v)} />
    </GrupoIos>
  );
}
