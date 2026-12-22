// Ajustes de este dispositivo (se guardan en el propio navegador, no en la cuenta): tema, sonido (cuál, a qué
// volumen y los pitidos de los 3 últimos segundos), vibración, pantalla encendida durante la sesión y si Hoy
// enseña la cifra del peso o solo cómo va. Si el almacenamiento no está disponible, valen los de serie.
// v0.49: color de acento, negro puro (OLED) en el tema oscuro y la vibración al tocar (marcar una serie, un récord,
// enviar el check-in), aparte de la del descanso.
// v0.50: el tamaño de la letra (Normal, Grande o Muy grande), que cambia el tamaño de la raíz (todo va en rem).
// v0.52: «Respira» en el descanso (un círculo que acompasa la respiración), apagado de entrada.
// v0.52.2: el descanso si el coach no lo pone (de serie, 2:00; 0 = sin descanso automático).
// v0.54: el fondo del chat («Con dibujos», de serie, o «Liso»).
// v0.62: «Avisar aunque bloquees el móvil», apagado de serie.
// v0.63: el teclado de la app para apuntar las series (encendido de serie; apagado, el del móvil, como antes).
import { momentoDelDia, horaDecimal, horaCalida } from '../logica/cielo.js';
import { hoyISO } from '../logica/fechas.js';
import { limpiarOcultar } from '../logica/respeto.js';
import { limpiarCelebrar } from '../logica/trato.js';
import { cssAcento, acentoDe, ACENTO_DEFECTO } from '../logica/acentos.js';
import { superficiesDe } from '../logica/paleta.js';
import { descansoValido, DESCANSO_DEFECTO } from '../logica/calculos.js';

import { limpiarVolumenes, horaValida } from '../logica/sonido.js';
import { opcionLigero, lentoVigente, ligeroActivo } from '../logica/ligero.js';
const CLAVE = 'fbe-ajustes';
// voz (v0.48): el entrenador por voz, apagado de entrada
export const AJUSTES_DEFECTO = { tema: 'sistema', sonido: true, sonidoDescanso: 'tres-beeps', volumen: 1, cuentaAtras: true, vibracion: true, pantalla: true, pesoCifra: false, voz: false,
  acento: ACENTO_DEFECTO, oled: false, calida: false, hapticos: true, letra: 'normal', respira: false, juegoDescanso: false, apunteDescanso: false, calmaJuego: false, sonidoJuego: false, loboJuego: 'tiza', descansoDefecto: DESCANSO_DEFECTO, fondoChat: 'dibujos',
  // v0.56: los sonidos del chat (al enviar y al recibir, con el chat abierto) y las fotos en HD (más grandes) de serie
  sonidosChat: true, fotosHd: false,
  // (iPhone 1.0.12, en pruebas) la barra de abajo con el cristal de iOS 26 (ui/barra-cristal.js)
  cristal: false,
  // (mensajes con la app oficial, F29) el número del icono, solo con lo que te han escrito (apagado: todo lo pendiente)
  insigniaMensajes: false,
  // (iPhone 1.0.10, F24, en pruebas) las notas de voz con la grabadora del iPhone (siguen con el móvil bloqueado)
  vozFondo: false,
  // (21/12/2026, W7) dos toques en un mensaje reaccionan con este emoji ('' = apagado). Como en Instagram o iMessage
  dobleToque: '💪',
  // (audios, 21/12/2026, A1) en la app de iPhone: pasar a texto y resumir solas las notas de voz al abrir el chat
  resumirVoz: false,
  // (v0.180) notas de voz: escucharlas siempre antes de enviarlas (apagado: al soltar el micro, salen, como en WhatsApp)
  vozRevisar: false,
  // v0.60: «Difuminar la cara» al enviar un vídeo, encendido de serie en este móvil (apagado si no se elige)
  difuminarCara: false,
  // v0.61: «Subir los vídeos solo con wifi» (solo sale donde el navegador dice si es wifi: Chrome de Android)
  soloWifi: false,
  // v0.66: «Modo gimnasio» (en la sesión, cifras y botones más grandes y más contraste)
  gimnasio: false,
  // (belleza 538, v0.298) «La sesión, siempre de noche»: mientras se ve la sesión, el tema oscuro aunque el resto vaya en
  // claro (menos reflejo bajo los focos). Apagado de serie
  sesionNoche: false,
  // (belleza 610, v0.301) «Intensidad del tacto»: suave, normal o marcado (ui/hapticos.js)
  tacto: 'normal',
  // (color, mejoras 17 y 18) alto contraste (AAA) y la ayuda para daltonismo (verde/rojo → azul/naranja)
  altoContraste: false, daltonismo: false,
  // v0.62: «Avisar aunque bloquees el móvil» (la pista del descanso, ui/pista-descanso.js): apagado de serie, porque en el
  // iPhone (y en Android) pausa la música de otras apps mientras dura el descanso. Solo sale donde puede funcionar
  vozBloqueo: false,
  // v0.63: «Teclado de la app al apuntar las series» (ui/atleta/Teclado.jsx): de serie, sí
  tecladoApp: true,
  // pulido 7: «Sonido al marcar una serie» (un tic suave, y unas notas al terminar la sesión). De serie, como tenga
  // puesto el sonido del descanso: quien lo tenía apagado no oye nada nuevo
  sonidoSerie: true,
  // v0.112: la unidad de las cargas del entreno, kilos o libras (logica/unidades.js); la base guarda siempre kilos
  unidadPeso: 'kg',
  // (sonido, tanda 1) la familia sonora de FBE (logica/sonido.js): el volumen de cada apartado, «Modo gimnasio con ruido»
  // (sonidos más brillantes), los de logros y comunidad (sí), los de la interfaz (no), los avisos a mitad del descanso (no)
  // y a falta de diez segundos (sí) y el soplo de «Respira» (sí, si «Respira» está puesto)
  volumenes: { entreno: 1, juego: 1, chat: 1, avisos: 1 }, sonidoBrillante: false, sonidosAvisos: true, sonidosInterfaz: false, avisoMitad: false, avisoDiez: true, respiraSonido: true,
  // (sonido, tanda 3) las frases grabadas por el coach, con su voz (si las hay)
  vozCoach: true,
  // (v0.305) el aullido del lobo con sonido, la primera vez del día (no): ui/aullido.js
  aullido: false,
  // (sonido 2) el horario sin sonidos (apagado; de 23:00 a 8:00), el clic del teclado de la app (no), «¿Seguimos?» (sí), la
  // prueba de sonido (aún no hecha), la voz del móvil elegida y su velocidad, contar las repeticiones con el metrónomo (no),
  // el paisaje sonoro del descanso (ninguno) y marcar la serie desde los auriculares (no)
  silencioActivo: false, silencioDesde: '23:00', silencioHasta: '08:00', sonidoTeclado: false, avisoSeguimos: true, pruebaSonido: false,
  vozNombre: null, vozVelocidad: 1, contarReps: false, paisajeDescanso: null, auricularesSerie: false,
  // (v0.209) el modo ligero: Automático (si este móvil va lento), Siempre o Nunca (logica/ligero.js)
  ligero: 'auto' };
// (color, mejora 19; color 2, 14) la barra del sistema, del color exacto del fondo de cada tema con el acento elegido
// (los neutros siguen al acento: logica/paleta.js)
const coloresBarra = (acento) => ({ claro: superficiesDe(acento, 'claro').tiza, oscuro: superficiesDe(acento, 'oscuro').tiza, oled: '#000000' });
// (color 2, 8) «Alto contraste» también si lo pide el sistema (Aumentar contraste); si cambia con la app abierta, se aplica
const pideContraste = () => { try { return typeof matchMedia === 'function' && matchMedia('(prefers-contrast: more)').matches; } catch { return false; } };
let escuchaContraste = false;

// Copia en memoria: si el navegador no deja guardar (almacenamiento lleno o bloqueado), lo elegido vale
// igual mientras la app esté abierta (antes se volvía a los de serie: «elijo otro sonido y suena el de siempre»)
let enMemoria = null;
// (v0.200) «con el sol»: claro de día y oscuro de noche, con la puesta de sol de Madrid de cada mes (logica/cielo.js)
const TEMAS = ['sistema', 'claro', 'oscuro', 'sol'];
// El tamaño de la letra: su nombre y cuánto crece la raíz (100 % son los 16 px del navegador)
export const TAMANOS_LETRA = [['normal', 'Normal', 100], ['grande', 'Grande', 112.5], ['muy-grande', 'Muy grande', 125]];
const LETRAS = TAMANOS_LETRA.map(([k]) => k);
// Lo guardado, completado con los de serie y saneado (sin pantalla, para poder probarlo):
// - v0.49: quien apagó la vibración en la v0.48 (solo había una) la tiene apagada también al tocar;
// - un tema, un acento o un negro puro que no sean de los que hay vuelven a los de serie (alguien pudo tocar el
//   almacenamiento a mano, y el tema acaba en el color de la barra del sistema);
// - v0.50: un tamaño de letra que no es de los tres vuelve al normal;
// - v0.52.2: un descanso de por defecto que no es de la lista (1:00 a 5:00 o sin descanso) vuelve a 2:00.
export function normalizarAjustes(guardado = {}) {
  const g = guardado && typeof guardado === 'object' && !Array.isArray(guardado) ? guardado : {};
  const a = { ...AJUSTES_DEFECTO, ...g };
  if (!('hapticos' in g) && 'vibracion' in g) a.hapticos = g.vibracion !== false;
  a.hapticos = a.hapticos !== false;
  if (!TEMAS.includes(a.tema)) a.tema = AJUSTES_DEFECTO.tema;
  if (typeof a.acento !== 'string' || !/^[a-z]{1,20}$/.test(a.acento)) a.acento = AJUSTES_DEFECTO.acento;
  a.oled = a.oled === true;
  a.cristal = a.cristal === true;
  a.calida = a.calida === true;   // (vista 282) la luz cálida de noche
  a.sesionNoche = a.sesionNoche === true;   // (belleza 538) la sesión, siempre de noche
  if (!['suave', 'normal', 'marcado'].includes(a.tacto)) a.tacto = 'normal';   // (belleza 610) la intensidad del tacto
  a.soloBotones = a.soloBotones === true;   // (belleza 343) «Solo botones»: sin gestos
  // (belleza 438 y 439) la bienvenida del día: siempre, solo con algo que contar o nunca; y con su portada de fondo
  a.bienvenida = ['algo', 'nunca'].includes(a.bienvenida) ? a.bienvenida : 'siempre';
  a.bienvenidaPortada = a.bienvenidaPortada === true;
  if (!LETRAS.includes(a.letra)) a.letra = AJUSTES_DEFECTO.letra;
  a.respira = a.respira === true;
  // «La travesía»: si jugó en el último descanso, el juego se abre solo en el siguiente (hasta que lo cierre a mano)
  a.juegoDescanso = a.juegoDescanso === true;
  // «Apuntes»: lo mismo con la formación (o el juego o los apuntes, no los dos)
  a.apunteDescanso = a.apunteDescanso === true && !a.juegoDescanso;
  // (tanda 1) el juego: el modo calma y el sonido (apagados de entrada)
  a.calmaJuego = a.calmaJuego === true; a.sonidoJuego = a.sonidoJuego === true;
  a.loboJuego = /^[a-z]{2,12}$/.test(a.loboJuego || '') ? a.loboJuego : 'tiza';   // (tanda 3) el lobo elegido en La travesía
  if (!descansoValido(a.descansoDefecto)) a.descansoDefecto = DESCANSO_DEFECTO;
  // (capítulo de descansos) «Según el ejercicio»: de serie, y para quien nunca cambió el de siempre (2:00); quien eligió otro, sigue con el suyo
  a.descansoTipo = a.descansoTipo == null ? a.descansoDefecto === DESCANSO_DEFECTO : a.descansoTipo === true;
  // v0.54: el fondo del chat, con dibujos o liso
  if (!['dibujos', 'liso'].includes(a.fondoChat)) a.fondoChat = AJUSTES_DEFECTO.fondoChat;
  a.sonidosChat = a.sonidosChat !== false;
  a.vozRevisar = a.vozRevisar === true;
  // (personalización 2) qué celebrar y cómo (récords, rachas, semanas, bloques y lo demás: con todo, solo vibración o nada)
  a.celebrar = limpiarCelebrar(a.celebrar);
  // (personalización 3) lo que no quiere ver: sin báscula, sin calorías, sin rankings
  a.ocultar = limpiarOcultar(a.ocultar);
  // pulido 7: sin elegirlo, el sonido de la serie sigue al del descanso
  a.sonidoSerie = 'sonidoSerie' in g ? g.sonidoSerie !== false : a.sonido !== false;
  a.fotosHd = a.fotosHd === true;
  a.difuminarCara = a.difuminarCara === true;
  a.soloWifi = a.soloWifi === true;
  a.vozBloqueo = a.vozBloqueo === true;
  a.tecladoApp = a.tecladoApp !== false;
  a.unidadPeso = a.unidadPeso === 'lb' ? 'lb' : 'kg';
  a.volumenes = limpiarVolumenes(a.volumenes);
  a.sonidoBrillante = a.sonidoBrillante === true; a.sonidosAvisos = a.sonidosAvisos !== false; a.sonidosInterfaz = a.sonidosInterfaz === true;
  a.avisoMitad = a.avisoMitad === true; a.avisoDiez = a.avisoDiez !== false; a.respiraSonido = a.respiraSonido !== false; a.vozCoach = a.vozCoach !== false;
  a.aullido = a.aullido === true;
  a.silencioActivo = a.silencioActivo === true;
  if (!horaValida(a.silencioDesde)) a.silencioDesde = '23:00';
  if (!horaValida(a.silencioHasta)) a.silencioHasta = '08:00';
  a.sonidoTeclado = a.sonidoTeclado === true; a.avisoSeguimos = a.avisoSeguimos !== false; a.pruebaSonido = a.pruebaSonido === true;
  a.vozNombre = typeof a.vozNombre === 'string' && a.vozNombre.length <= 120 ? a.vozNombre : null;
  a.vozVelocidad = [0.85, 1, 1.15].includes(Number(a.vozVelocidad)) ? Number(a.vozVelocidad) : 1;
  a.contarReps = a.contarReps === true; a.auricularesSerie = a.auricularesSerie === true;
  a.paisajeDescanso = ['marron', 'lluvia', 'bosque'].includes(a.paisajeDescanso) ? a.paisajeDescanso : null;
  // (v0.200) la decoración de temporada (copos en Navidad y en invierno), encendida de serie
  a.temporada = a.temporada !== false;
  a.ligero = opcionLigero(a.ligero);
  return a;
}
// (v0.209) Si este móvil va lento (lo decide ui/ligero.js y lo guarda aquí, en el propio móvil)
export const CLAVE_LENTO = 'fbe-lento';
export function leerLento() {
  try { return JSON.parse(localStorage.getItem(CLAVE_LENTO) || 'null'); } catch { return null; }
}
export const conLigero = (a = leerAjustes()) => ligeroActivo(a.ligero, lentoVigente(leerLento(), hoyISO()));
export function leerAjustes() {
  let guardado = {};
  try {
    const t = localStorage.getItem(CLAVE);
    if (t) guardado = JSON.parse(t);
  } catch { /* sin almacenamiento (o lo guardado no se entiende): los de serie */ }
  return normalizarAjustes({ ...(guardado || {}), ...(enMemoria || {}) });
}
export const ajuste = (k) => leerAjustes()[k];
// (belleza 343) «Solo botones» (Ajustes, «Gestos»): deslizar, arrastrar y mantener pulsado no hacen nada; todo se hace
// tocando (cada gesto tiene su botón). Se mira en la raíz, que pone aplicarTema, para no leer el almacenamiento en cada toque
export const soloBotones = () => typeof document !== 'undefined' && document.documentElement.hasAttribute('data-solo-botones');

export function guardarAjustes(a) {
  enMemoria = { ...a };
  try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch { /* sin almacenamiento: vale para esta visita */ }
  aplicarTema(a.tema, a);
  // v0.63: para lo que ya está en pantalla y depende de un ajuste (el teclado de la sesión)
  try { window.dispatchEvent(new Event(EVENTO_AJUSTES)); } catch { /* sin ventana */ }
}
export const EVENTO_AJUSTES = 'fbe-ajustes';

// El tema usa el mismo atributo que el visor que aloja la demo (data-theme); con «sistema» se respeta lo que hubiera.
let temaPrevio;
// (v0.200) El tema que toca «con el sol» ahora mismo: oscuro desde media hora después de la puesta hasta el amanecer
export const temaConSol = (d = new Date()) => (momentoDelDia(horaDecimal(d), hoyISO()) === 'noche' ? 'oscuro' : 'claro');
// (vista 282) lo que depende de la hora («con el sol» y la luz cálida de noche) se mira cada cinco minutos con la app a
// la vista, y al volver a ella
let relojLuz = null;
function alVolverLuz() { if (document.visibilityState === 'visible') aplicarTema(); }
let tinteBarra = null;
export function tenirBarraDe(color) { tinteBarra = color || null; try { aplicarTema(); } catch { /* */ } }
export function aplicarTema(temaPedido = leerAjustes().tema, a = leerAjustes()) {
  const pedido = TEMAS.includes(temaPedido) ? temaPedido : 'sistema';
  if (typeof document === 'undefined') return;
  if (!relojLuz) {
    relojLuz = setInterval(() => { if (document.visibilityState === 'visible') aplicarTema(); }, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', alVolverLuz);
  }
  const r = document.documentElement;
  // (belleza 538) con «La sesión, siempre de noche», mientras se ve la sesión (la marca la pone Sesion.jsx), el oscuro
  const tema = a.sesionNoche === true && r.hasAttribute('data-sesion-noche') ? 'oscuro' : pedido === 'sol' ? temaConSol() : pedido;
  if (temaPrevio === undefined) temaPrevio = r.getAttribute('data-theme');
  if (tema === 'claro') r.setAttribute('data-theme', 'light');
  else if (tema === 'oscuro') r.setAttribute('data-theme', 'dark');
  else if (temaPrevio) r.setAttribute('data-theme', temaPrevio);
  else r.removeAttribute('data-theme');
  // Negro puro: solo cambia algo cuando el tema que se ve es el oscuro (las reglas están en estilos.css)
  const oled = !!a.oled && tema !== 'claro';
  if (oled) r.setAttribute('data-oled', ''); else r.removeAttribute('data-oled');
  // v0.50: el tamaño de la letra, en la raíz (estilos.css lo traduce a su font-size)
  if (a.letra && a.letra !== 'normal' && LETRAS.includes(a.letra)) r.setAttribute('data-letra', a.letra); else r.removeAttribute('data-letra');
  // v0.66: el modo gimnasio (las reglas, en estilos.css, solo tocan la sesión y el descanso)
  if (a.gimnasio) r.setAttribute('data-gimnasio', ''); else r.removeAttribute('data-gimnasio');
  // (tacto 205) modo zurdo: el ✓ de las series y las teclas de acción, a la izquierda (tacto-b.css)
  r.toggleAttribute('data-zurdo', a.zurdo === true);
  // (belleza 343) «Solo botones»: lo miran los gestos (soloBotones, abajo) al bajar el dedo
  r.toggleAttribute('data-solo-botones', a.soloBotones === true);
  // (personalización 3) lo que no quiere ver (las reglas, en personal.css)
  for (const k of ['peso', 'kcal', 'ranking']) { if (a.ocultar?.[k]) r.setAttribute(`data-sin-${k}`, ''); else r.removeAttribute(`data-sin-${k}`); }
  // (color) alto contraste y daltonismo: sus tokens, en color.css (generado desde logica/paleta.js)
  const alto = !!a.altoContraste || pideContraste();
  if (alto) r.setAttribute('data-contraste', 'alto'); else r.removeAttribute('data-contraste');
  if (!escuchaContraste) { escuchaContraste = true; try { matchMedia('(prefers-contrast: more)').addEventListener?.('change', () => aplicarTema()); } catch { /* */ } }
  if (a.daltonismo) r.setAttribute('data-daltonismo', ''); else r.removeAttribute('data-daltonismo');
  // (vista 282) la luz cálida de noche: de 22:00 a 7:00, los blancos un punto más cálidos (sus fichas, en vista-c.css); con
  // alto contraste, no
  r.toggleAttribute('data-calida', a.calida === true && !alto && horaCalida(horaDecimal(new Date())));
  // (v0.209) el modo ligero (las reglas, al final de belleza.css)
  if (conLigero(a)) r.setAttribute('data-ligero', ''); else r.removeAttribute('data-ligero');
  // El acento: sus variables en una hoja propia al final del <head> (con los mismos selectores que el tema)
  let hoja = document.getElementById('fbe-acento');
  const css = cssAcento(a.acento, { alto });
  if (css && !hoja) { hoja = document.createElement('style'); hoja.id = 'fbe-acento'; document.head.appendChild(hoja); }
  if (hoja && hoja.textContent !== css) hoja.textContent = css;   // (cada cinco minutos: sin rehacer los estilos si no cambia)
  const COLOR = coloresBarra(acentoDe(a.acento));
  // Color de la barra del sistema en la app instalada (la de la portada de arranque se queda en morado hasta que se va). Con algo
  // que llena la pantalla de otro color (barra-color.js), el suyo: esto se vuelve a pasar cada cinco minutos
  for (const m of document.querySelectorAll('meta[name="theme-color"]:not(#tc-portada)')) {
    m.dataset.original ||= m.getAttribute('content');
    const oscura = /dark/.test(m.getAttribute('media') || '');
    const noche = oled ? COLOR.oled : COLOR.oscuro;
    m.setAttribute('content', tinteBarra || (tema === 'sistema' ? (oscura ? noche : COLOR.claro) : tema === 'oscuro' ? noche : COLOR.claro));
  }
}
