// (tanda del fin de semana, 18/12/2026, punto 8) Lo de la capa de datos que solo usa el coach, aparte: quien entra como
// atleta ya no lo descarga al abrir la app. crearApi (api.js) pone en su lugar un método que, al primer uso, carga este
// archivo y le pasa lo suyo (C): lo que no cambia se toma una vez; lo que cambia (los recuerdos de un minuto de los mensajes,
// los contactos y la música) se lee siempre de C. Salió de api.js con los métodos que solo usan las pantallas del coach (lo
// que alcanza CoachApp.jsx y no alcanza la app sin pasar por ella); uno nuevo del coach puede ir aquí (con su nombre en
// METODOS_COACH de api.js) o en api.js: los dos funcionan.
import { LIMITES, MOMENTO_VALIDO, urlMusica } from '../logica/personal.js';
import { claveValida } from '../logica/musica.js';
import { limpiarEvento as limpiarEventoCarrera, limpiarPerfil as limpiarPerfilCarrera, limpiarRevision as limpiarRevisionCarrera, limpiarSemana as limpiarSemanaCarrera, sesionDesdePlan } from '../logica/carrera.js';
import { fechaMadrid, hoyISO, lunesDe, sumarDias } from '../logica/fechas.js';
import { resumenCorredor } from '../logica/carrera-avisos.js';
import { cardioHechoValido, cardioValido } from '../logica/cardio.js';
import { diasSemanaValido } from '../logica/semana-natural.js';
import { URL_ATAJO, limpiarTelefono } from '../logica/integraciones.js';
import { limpiarReceta } from '../logica/comidas.js';
import { CLAVES_HUECO, imagenValida, paraGuardarPropio } from '../logica/a-medida.js';
import { APARTADOS_CHECKIN } from '../logica/preguntas.js';
import { objetivoDePropuesta } from '../logica/objetivos-atleta.js';
import { textoVisible } from '../logica/texto.js';
import { limpiarResumen } from '../logica/sesionVideos.js';
import { e1rm, eventosRecord, seriesACsv, seriesPorGrupo, NOMBRE_ZONA } from '../logica/calculos.js';
import { resumenAnioCoach } from '../logica/anio-coach.js';
import { TABLAS_COPIA, TABLAS_OPCIONALES } from './copia-tablas.js';
import { migracionesQueFaltan } from './migracion.js';
import { diasInvitacion } from '../logica/esencial.js';
import { planVigente } from '../logica/nutricion.js';
import { cobradoEnMes, resumenCobros, sumarMeses } from '../logica/cobros.js';
import { revisarVariante, varianteSinMaterial } from '../logica/variantes.js';
import { escribirNotaEjercicio, leerNotaEjercicio } from '../logica/editor-notas.js';

export function metodosCoach(C) {
  const {
    AVISO_051, AVISO_070, AVISO_071, AVISO_072, AVISO_076, AVISO_080, CAMPOS_SE, FRASES_071, NOMBRE_GUARDADAS, agrupar,
    api, b, bloqueActual, comprobarCupoPreguntas, deNEnN, duplicado, falta018, falta020, falta022, falta023, falta026,
    falta027, falta031, falta032, falta033, falta035, falta049, falta050, falta051, falta056, falta072, falta076,
    falta079, falta080, falta091, falta097, focoSemana, huecosMemo, logicaActividad, logicaAjustesRadar,
    logicaBorradorRadar, logicaPanelAtletas, logicaProgresoRevision, logicaRevisar, logicaRevision, porId, uid, unicos,
  } = C;
  return {
    // Los errores de los últimos días, con el nombre de quien los tuvo (solo el coach)
    async erroresApp({ limite = 200 } = {}) {
      const [errores, perfiles, atletas] = await Promise.all([
        b.select('errores_app', { order: [['creado_en', 'desc']], limit: limite }),
        b.select('perfiles', { cols: 'id,nombre,rol' }).catch(() => []),
        b.select('atletas', { cols: 'perfil_id,nombre' }).catch(() => []),
      ]);
      const P = porId(perfiles);
      const nombreDe = (id) => atletas.find((a) => a.perfil_id === id)?.nombre || (P[id]?.rol === 'coach' ? 'Tú' : P[id]?.nombre) || 'Alguien';
      return errores.map((e) => ({ ...e, quien: nombreDe(e.perfil_id) }));
    },
    async borrarErroresApp() {
      return b.delete('errores_app', { gte: { creado_en: '2000-01-01' } });
    },
    // Lo de todos los dispositivos en los últimos días (solo el coach), sin nombres: una fila por dispositivo y día.
    // null si falta la migración 049
    async rendimientoEquipo(dias = 14) {
      try { return (await b.rpc('rendimiento_resumen', { p_dias: dias })) || []; } catch (e) { if (falta049(e)) return null; throw e; }
    },
    async borrarRendimiento() { return b.rpc('rendimiento_borrar'); },
    // (personalización 3, tanda 8; migración 070) la voz del coach en sus mensajes y el compañero afín
    async subirVozCoach(archivo, tipo = 'audio/webm') {
      const ext = /wav/.test(tipo) ? 'wav' : /ogg/.test(tipo) ? 'ogg' : /mp4|m4a/.test(tipo) ? 'm4a' : /mpeg|mp3/.test(tipo) ? 'mp3' : /aac/.test(tipo) ? 'aac' : 'webm';
      const ruta = `voz/${crypto.randomUUID()}.${ext}`;
      await b.storage.subir(ruta, archivo, tipo.split(';')[0], { bucket: 'coach-voz' }).catch((e) => {
        if (/bucket|not found|no existe/i.test(`${e?.message || ''}`)) throw new Error(AVISO_070);
        throw e;
      });
      return ruta;
    },
    async guardarAudioMensaje(momento, ruta, segundos) {
      try { await b.rpc('mensaje_coach_audio', { p_momento: momento, p_ruta: ruta, p_segundos: ruta ? Math.max(1, Math.min(120, Math.round(segundos || 1))) : null }); C.mensajesMemo = null; }
      catch (e) { if (/mensaje_coach_audio|PGRST202|42883|could not find|schema cache/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw new Error(AVISO_070); throw e; }
    },
    async guardarMensajeCoach(momento, texto) {
      if (!MOMENTO_VALIDO.has(momento)) throw new Error('Momento no válido');
      const t = String(texto ?? '').trim();
      if (t.length > LIMITES.mensaje) throw new Error(`Como mucho ${LIMITES.mensaje} caracteres`);
      try { await b.rpc('mensaje_coach_guardar', { p_momento: momento, p_texto: t }); } catch (e) {
        // (v0.155) un momento nuevo (066/067) en una base que aún no lo tiene: que lo diga claro
        if (/Momento no v\u00e1lido|mensajes_coach_momento_check|check constraint/i.test(`${e?.message || ''}`)) throw new Error('Este momento aún no está disponible: falta ejecutar en Supabase las migraciones 066 y 067');
        if (falta050(e)) throw new Error('Esto aún no está disponible: falta poner al día la base (migración 050)'); throw e; }
      C.mensajesMemo = null;
    },
    async guardarMusicaCoach(clave, url) {
      if (!claveValida(clave)) throw new Error('No se puede enlazar ahí');
      const u = String(url ?? '').trim();
      if (u && !urlMusica(u)) throw new Error('Tiene que ser un enlace de Spotify, Apple Music, YouTube Music, Amazon Music, Deezer o Tidal');
      try { await b.rpc('musica_coach_guardar', { p_clave: clave, p_url: u ? urlMusica(u) : '' }); } catch (e) {
        // (072) las claves nuevas (fases, test, pódcast) necesitan la 072
        if (/^(fase:|test$|podcast$)/.test(clave) && /musica_coach_valida|Clave no v/i.test(`${e?.message || ''}`)) throw new Error(AVISO_072);
        if (falta050(e)) throw new Error('Esto aún no está disponible: falta poner al día la base (migración 050)'); throw e;
      }
      C.musicaMemo = new Map();
    },
    async bibliotecaMusica() {
      try { const r = await b.rpc('musica_biblioteca', {}); return Array.isArray(r) ? r : []; } catch (e) { if (falta072(e)) return null; throw e; }
    },
    async guardarBibliotecaMusica(d) {
      try { return await b.rpc('musica_biblioteca_guardar', { p_datos: { ...d, url: urlMusica(d.url) || String(d.url || '').trim() } }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    async borrarBibliotecaMusica(id) {
      try { await b.rpc('musica_biblioteca_borrar', { p_id: id }); } catch (e) { if (falta072(e)) throw new Error(AVISO_072); throw e; }
    },
    // (coach) qué música funciona desde un mes («AAAA-MM»): { listas: [{ url, n, atletas }], sesiones, con_musica }; sin la 072, null
    async usoMusicaCoach(desde) {
      try { return await b.rpc('musica_coach_uso', { p_desde: desde }); } catch (e) { if (falta072(e)) return null; throw e; }
    },
    async guardarCarreraPerfil(atletaId, datos) {
      const { perfil, error } = limpiarPerfilCarrera(datos);
      if (error) throw new Error(error);
      return (await b.upsert('carrera_atleta', [{ ...perfil, atleta_id: atletaId }], 'atleta_id').catch(falta056))[0];
    },
    // (v0.228, R44) La ficha de salud para correr (solo la cambia el coach). Sin el consentimiento de salud del atleta, la base
    // no la guarda: { fila, sinConsentimiento }
    async guardarCarreraSalud(atletaId, datos = {}) {
      if ((await api.carrera089().catch(() => null)) === false) throw new Error('Falta la migración 089 en la base: pídesela a quien la lleva.');
      const fecha = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? x : null);
      const fila = { atleta_id: atletaId, salud_riesgo: datos.salud_riesgo === true, salud_visto_bueno: datos.salud_riesgo === true ? fecha(datos.salud_visto_bueno) : null,
        farmaco_pulso: datos.farmaco_pulso === true, farmaco_cambio: datos.farmaco_pulso === true ? fecha(datos.farmaco_cambio) : null, prudente: datos.prudente === true };
      const r = (await b.upsert('carrera_atleta', [fila], 'atleta_id'))[0] || null;
      const sinConsentimiento = !!r && (fila.salud_riesgo || fila.farmaco_pulso || fila.prudente) && r.salud_riesgo == null && r.farmaco_pulso == null && r.prudente == null;
      return { fila: r, sinConsentimiento };
    },
    async guardarCarreraEvento(atletaId, datos, id = null) {
      const { evento, error } = limpiarEventoCarrera(datos);
      if (error) throw new Error(error);
      if (id) return (await b.update('carrera_eventos', evento, { eq: { id } }).catch(falta056))[0];
      return (await b.insert('carrera_eventos', [{ ...evento, atleta_id: atletaId }]).catch(falta056))[0];
    },
    async borrarCarreraEvento(id) { return b.delete('carrera_eventos', { eq: { id } }).catch(falta056); },
    // (v0.218) si es la semana en curso y su carrera va por calendario, lo que tiene puesto se pone al día con el plan
    async guardarCarreraSemana(atletaId, datos) {
      const { semana, error } = limpiarSemanaCarrera(datos);
      if (error) throw new Error(error);
      const r = (await b.upsert('carrera_semanas', [{ ...semana, atleta_id: atletaId }], 'atleta_id,lunes').catch(falta056))[0];
      if (semana.lunes === lunesDe(hoyISO())) await api.carreraAlDia(atletaId, { refrescar: true }).catch(() => null);
      return r;
    },
    // (v0.221) Muchas semanas a la vez (el asistente de plan, «Rehacer desde aquí», «Repetir esta semana»): se limpian como
    // una a una y van en una sola escritura; con borrarDesde, las que ya tenía desde ese lunes y no están en la lista se
    // quitan (el plan nuevo las sustituye). Si entre ellas está la semana en curso, lo de esa semana se pone al día.
    async guardarSemanasCarrera(atletaId, lista = [], { borrarDesde = null } = {}) {
      const limpias = [];
      for (const x of lista) {
        const { semana, error } = limpiarSemanaCarrera(x);
        if (error) throw new Error(`Semana del ${x?.lunes || '?'}: ${error}`);
        limpias.push({ ...semana, atleta_id: atletaId });
      }
      if (!limpias.length && !borrarDesde) return [];
      const lunesNuevos = new Set(limpias.map((s) => s.lunes));
      if (borrarDesde) {
        const tenia = await b.select('carrera_semanas', { eq: { atleta_id: atletaId }, gte: { lunes: lunesDe(borrarDesde) }, cols: 'lunes' }).catch(falta056);
        const fuera = tenia.map((s) => s.lunes).filter((l) => !lunesNuevos.has(l));
        if (fuera.length) await b.delete('carrera_semanas', { eq: { atleta_id: atletaId }, in: { lunes: fuera } }).catch(falta056);
      }
      const r = limpias.length ? await b.upsert('carrera_semanas', limpias, 'atleta_id,lunes').catch(falta056) : [];
      const esta = lunesDe(hoyISO());
      if (lunesNuevos.has(esta) || (borrarDesde && lunesDe(borrarDesde) <= esta)) await api.carreraAlDia(atletaId, { refrescar: true }).catch(() => null);
      return r;
    },
    // (v0.222) El panel de corredores: de cada atleta con la carrera encendida, lo de esta semana frente a su plan, sus
    // semáforos, su próxima carrera y sus avisos (logica/carrera-avisos.js). Todo de una vez, con lo de las 4 últimas semanas.
    async panelCorredores() {
      if ((await api.carrera056().catch(() => null)) === false) return [];
      const yo = uid();
      const atletas = (await b.select('atletas', { eq: { carrera: true }, order: [['nombre', 'asc']] })).filter((a) => a.entrenamiento !== false && (!yo || a.perfil_id !== yo));
      if (!atletas.length) return [];
      const ids = atletas.map((a) => a.id);
      const hoy = hoyISO();
      const desde = sumarDias(lunesDe(hoy), -21);
      const [semanas, eventos, bloques, mananas] = await Promise.all([
        b.select('carrera_semanas', { in: { atleta_id: ids }, gte: { lunes: desde } }).catch(() => []),
        b.select('carrera_eventos', { in: { atleta_id: ids }, gte: { fecha: hoy } }).catch(() => []),
        b.select('bloques', { in: { atleta_id: ids }, eq: { es_plantilla: false }, cols: 'id,atleta_id' }).catch(() => []),
        // (v0.228, 089) las mañanas siguientes de las dos últimas semanas (para sus avisos)
        api.carrera089().catch(() => null).then((v) => (v ? b.select('carrera_mananas', { in: { atleta_id: ids }, gte: { fecha: sumarDias(hoy, -14) } }).catch(() => []) : [])),
      ]);
      const ws = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id' }).catch(() => []) : [];
      const ses = ws.length ? await b.select('sesiones', { in: { semana_id: ws.map((x) => x.id) }, eq: { completada: true }, gte: { fecha_realizada: desde }, cols: 'id,semana_id,fecha_realizada,completada,cardio,cardio_hecho' }).catch(() => []) : [];
      const deBloque = new Map(bloques.map((x) => [x.id, x.atleta_id]));
      const deSemana = new Map(ws.map((w) => [w.id, deBloque.get(w.bloque_id)]));
      return atletas.map((a) => ({
        atleta: { id: a.id, nombre: a.nombre },
        ...resumenCorredor({ semanas: semanas.filter((s) => s.atleta_id === a.id), eventos: eventos.filter((e) => e.atleta_id === a.id), hoy, mananas: mananas.filter((m) => m.atleta_id === a.id),
          hechas: ses.filter((s) => deSemana.get(s.semana_id) === a.id && cardioHechoValido(s.cardio_hecho) && s.cardio_hecho.modalidad === 'carrera') }),
      }));
    },
    async borrarCarreraSemana(atletaId, lunes) {
      const r = await b.delete('carrera_semanas', { eq: { atleta_id: atletaId, lunes } }).catch(falta056);
      if (lunes === lunesDe(hoyISO())) await api.carreraAlDia(atletaId, { refrescar: true }).catch(() => null);
      return r;
    },
    async guardarCarreraRevision(atletaId, datos, id = null) {
      const { revision, error } = limpiarRevisionCarrera(datos);
      if (error) throw new Error(error);
      if (id) return (await b.update('carrera_revisiones', revision, { eq: { id } }).catch(falta056))[0];
      return (await b.insert('carrera_revisiones', [{ ...revision, atleta_id: atletaId }]).catch(falta056))[0];
    },
    async borrarCarreraRevision(id) { return b.delete('carrera_revisiones', { eq: { id } }).catch(falta056); },
    // La biblioteca de sesiones de calidad del coach
    async carreraRecetas() { return b.select('carrera_recetas', { order: [['orden', 'asc'], ['nombre', 'asc']] }).catch(falta056); },
    async guardarCarreraReceta({ nombre, pauta }, id = null) {
      const n = String(nombre ?? '').trim().slice(0, 80);
      if (!n) throw new Error('Ponle nombre a la sesión de la biblioteca.');
      if (!pauta || !cardioValido(pauta) || !Array.isArray(pauta.partes) || !pauta.partes.length) throw new Error('Para guardarla en la biblioteca, la sesión necesita sus partes.');
      try {
        if (id) return (await b.update('carrera_recetas', { nombre: n, pauta }, { eq: { id } }))[0];
        const ult = await b.select('carrera_recetas', { cols: 'orden', order: [['orden', 'desc']], limit: 1 });
        return (await b.insert('carrera_recetas', [{ nombre: n, pauta, orden: (ult[0]?.orden || 0) + 1 }]))[0];
      } catch (e) {
        if (duplicado(e)) throw new Error(`Ya tienes en la biblioteca una sesión que se llama «${n}». Cámbiale el nombre.`);
        return falta056(e);
      }
    },
    async borrarCarreraReceta(id) { return b.delete('carrera_recetas', { eq: { id } }).catch(falta056); },
    // Pasa a una semana de entreno las sesiones de carrera previstas en el plan para ese lunes (las de descanso, no).
    // Devuelve cuántas ha añadido. Las que ya estén (mismo nombre y de cardio) no se repiten.
    async anadirCarreraASemana(semanaId, items = []) {
      const [semana] = await b.select('semanas', { eq: { id: semanaId } });
      if (!semana) throw new Error('No encuentro esa semana.');
      const ya = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'desc']] });
      let orden = ya[0]?.orden || 0;
      // El día previsto, del lunes de esa semana; solo si cae dentro de la semana (como la 008: de su inicio a 6 días después)
      const lunes = semana.fecha_inicio ? lunesDe(semana.fecha_inicio) : null;
      const diaDe = (d) => { if (!lunes || !d) return null; const x = sumarDias(lunes, d - 1); return x >= semana.fecha_inicio && x <= sumarDias(semana.fecha_inicio, 6) ? x : null; };
      const nombres = new Set(ya.filter((x) => x.tipo === 'cardio').map((x) => x.nombre));
      const filas = [];
      for (const it of items) {
        const s = sesionDesdePlan(it);
        if (!s || nombres.has(s.nombre)) continue;
        nombres.add(s.nombre);
        orden++;
        filas.push({ semana_id: semanaId, orden, nombre: s.nombre, tipo: 'cardio', cardio: s.cardio, ...(s.dinamica ? { dinamica: s.dinamica } : {}),
          ...(diaDe(s.dia) ? { dia_previsto: diaDe(s.dia) } : {}) });
      }
      if (filas.length) await b.insert('sesiones', filas).catch(falta056);
      return filas.length;
    },
    // Lo mismo para todos los atletas a los que les va la carrera por calendario (la app del coach, al abrir)
    async carrerasAlDia({ hoy = hoyISO() } = {}) {
      const atletas = (await b.select('atletas', { eq: { carrera: true } }).catch(() => [])).filter((a) => diasSemanaValido(a.dias_semana));
      const out = {};
      for (const a of atletas) {
        try { out[a.id] = await api.carreraAlDia(a.id, { hoy }); } catch (e) { out[a.id] = { motivo: 'error', error: String(e?.message || e) }; }
      }
      return out;
    },
    async guardarAtajo(clave, url) {
      const u = String(url ?? '').trim();
      if (u && !URL_ATAJO.test(u)) throw new Error('Tiene que ser el enlace de iCloud del atajo (https://www.icloud.com/shortcuts/…)');
      try { await b.rpc('atajo_guardar', { p_clave: clave, p_url: u }); } catch (e) { if (falta051(e)) throw new Error(AVISO_051); throw e; }
    },
    async guardarContacto(atletaId, telefono) {
      const t = limpiarTelefono(telefono);
      try { await b.rpc('contacto_guardar', { p_atleta: atletaId, p_telefono: t }); } catch (e) { if (falta051(e)) throw new Error(AVISO_051); throw e; }
      C.contactosMemo = null;
    },
    // Modo atleta del coach (v0.37): su propia ficha de atleta, vinculada a su cuenta (como la de un atleta a la suya),
    // para programarse y entrenar con la app sin otra cuenta. Solo entrenamiento.
    async crearAtletaPropio() {
      const ya = await api.miAtleta();
      if (ya) return ya;
      const yo = await api.perfil();
      if (yo?.rol !== 'coach') throw new Error('Solo el coach tiene modo atleta');
      const fila = { nombre: yo.nombre || 'Yo', perfil_id: yo.id, estado: 'activo', nutricion: false };
      const creada = (await b.insert('atletas', [fila]).catch(falta018).catch(falta022))[0];
      // Sus datos son suyos: al crearla deja constancia de sus consentimientos (sin ellos, la base no guarda
      // cómo llega a cada sesión: sueño, energía y molestias)
      const tiene = new Set((await api.consentimientos()).filter((c) => !c.revocado_en).map((c) => c.tipo));
      const faltan = ['privacidad', 'datos_salud'].filter((t) => !tiene.has(t));
      if (faltan.length) await api.darConsentimientos(faltan);
      return creada;
    },
    // El coach, en la ficha: qué versión ha visto ese atleta (null: ninguna o sin la 034)
    async privacidadVistaDe(perfilId) {
      if (!perfilId) return null;
      return (await b.select('privacidad_vista', { eq: { usuario_id: perfilId }, cols: 'version,vista_en', limit: 1 }).catch(() => []))[0] || null;
    },
    async guardarHabito(atletaId, fila, id = null) {
      const campos = ['nombre', 'tipo', 'objetivo', 'unidad', 'sentido', 'dias_semana', 'icono', 'orden', 'activo'];
      const limpio = Object.fromEntries(campos.filter((c) => c in fila).map((c) => [c, fila[c]]));
      if (limpio.tipo === 'si_no') { limpio.objetivo = null; limpio.unidad = null; limpio.sentido = 'al_menos'; }
      if (id) return (await b.update('habitos', limpio, { eq: { id } }))[0];
      const actuales = await api.habitos(atletaId);
      return (await b.insert('habitos', [{ ...limpio, atleta_id: atletaId, orden: limpio.orden ?? Math.min(99, actuales.length) }]))[0];
    },
    // Quitar un hábito: si ya tiene días apuntados, se archiva (no se pierde lo hecho); si no, se borra
    async quitarHabito(id) {
      const hay = await b.select('registros_habito', { eq: { habito_id: id }, cols: 'id', limit: 1 });
      if (hay.length) return { archivado: true, habito: (await b.update('habitos', { activo: false }, { eq: { id } }))[0] };
      await b.delete('habitos', { eq: { id } });
      return { archivado: false };
    },
    // Un plan vale desde una fecha; si ya hay uno ese mismo día, se sustituye (es la misma versión, corregida)
    async guardarPlanNutricion(atletaId, fila) {
      const cifras = ['kcal', 'proteina_g', 'carbos_g', 'grasa_g', 'fibra_g', 'kcal_descanso', 'carbos_descanso_g', 'grasa_descanso_g'];
      const campos = ['desde', 'modo', 'fase', 'ritmo_pct', ...cifras, 'pautas', 'motivo'];
      const limpio = Object.fromEntries(campos.map((c) => [c, fila[c] === '' || fila[c] === undefined ? null : fila[c]]));
      if (limpio.modo === 'sin_contar') for (const c of cifras) limpio[c] = null;
      if (limpio.modo === 'kcal_proteina') for (const c of ['carbos_g', 'grasa_g', 'carbos_descanso_g', 'grasa_descanso_g']) limpio[c] = null;
      // Sin kcal de descanso no hay día de descanso: sus hidratos y grasa sobran
      if (limpio.kcal_descanso == null) { limpio.carbos_descanso_g = null; limpio.grasa_descanso_g = null; }
      for (const c of ['pautas', 'motivo']) if (limpio[c] != null) limpio[c] = String(limpio[c]).trim() || null;
      return (await b.upsert('planes_nutricion', [{ ...limpio, atleta_id: atletaId }], 'atleta_id,desde'))[0];
    },
    async borrarPlanNutricion(id) {
      return b.delete('planes_nutricion', { eq: { id } });
    },
    async guardarReceta(datos, id = null) {
      const { fila, error } = limpiarReceta(datos);
      if (error) throw new Error(error);
      if (id) return (await b.update('recetas', fila, { eq: { id } }).catch(falta022))[0];
      return (await b.insert('recetas', [fila]).catch(falta022))[0];
    },
    async borrarReceta(id) {
      return b.delete('recetas', { eq: { id } });
    },
    // Copia de una receta (para cambiarle algo a un atleta sin tocar la original)
    async duplicarReceta(id) {
      const r = await api.receta(id);
      if (!r) throw new Error('No se encuentra la receta.');
      // (055) la copia no hereda el «para todo el equipo» (es para cambiarle algo a alguien)
      const { id: _i, creada_en: _c, actualizada_en: _a, para_todos: _p, ...resto } = r;
      return (await b.insert('recetas', [{ ...resto, nombre: `${r.nombre} (copia)`.slice(0, 80) }]))[0];
    },
    async cambiarAsignacion(id, cambios) {
      const c = {};
      for (const k of ['factor', 'nota', 'orden', 'toma', 'variante']) if (k in cambios) c[k] = cambios[k] === '' ? null : cambios[k];
      if ('nota' in c && typeof c.nota === 'string') c.nota = c.nota.trim() || null;
      return (await b.update('recetas_atleta', c, { eq: { id } }).catch(falta023))[0];
    },
    async quitarReceta(asignacionId) {
      return b.delete('recetas_atleta', { eq: { id: asignacionId } });
    },
    // Coach: dar por resuelta la petición
    async resolverCambioReceta(asignacionId) {
      return (await b.update('recetas_atleta', { cambio_pedido_en: null, cambio_nota: null }, { eq: { id: asignacionId } }))[0];
    },
    // La foto entera de una comida (null si ya no se guarda)
    // (coach) cuántas fotos de platos ha subido cada atleta en una semana: { atleta_id: n }
    async platosDeLaSemana(lunes) {
      try {
        const out = {};
        for (const f of await b.select('menu_fotos', { gte: { fecha: lunes }, lte: { fecha: sumarDias(lunes, 6) }, cols: 'atleta_id' })) out[f.atleta_id] = (out[f.atleta_id] || 0) + 1;
        return out;
      } catch (e) { if (falta079(e)) return {}; throw e; }
    },
    // ------------------------------------------------------------ «A su medida» (migración 080)
    // Lo que el coach le escribe a ese atleta (frases por momento, las de sus ejercicios y sus márgenes de peso): va en
    // su ficha (atletas.propio). Vacío, se queda en null y el atleta ve lo de siempre. Devuelve lo guardado.
    async guardarPropio(atletaId, propio) {
      const valor = paraGuardarPropio(propio);
      // (la base admite 40 kB; con todas las frases al tope y llenas de tildes se podría pasar)
      if (valor && new TextEncoder().encode(JSON.stringify(valor)).length > 38000) throw new Error('Son demasiadas frases (o demasiado largas) para guardarlas todas: quita alguna.');
      try { await b.update('atletas', { propio: valor }, { eq: { id: atletaId } }); } catch (e) { if (falta080(e)) throw new Error(AVISO_080); throw e; }
      return valor;
    },
    // (coach) pone o cambia la imagen de un hueco (ya reducida, como data URL) y la quita
    async ponerImagenPropia(atletaId, hueco, imagen) {
      if (!CLAVES_HUECO.includes(hueco)) throw new Error('Ese hueco no vale.');
      if (!imagenValida(imagen)) throw new Error('Esa imagen no vale: tiene que ser una foto o un dibujo (JPEG o WebP) y no pesar demasiado.');
      try { await b.rpc('a_medida_imagen_poner', { p_atleta: atletaId, p_hueco: hueco, p_imagen: imagen }); } catch (e) { if (falta080(e)) throw new Error(AVISO_080); throw e; }
      huecosMemo.delete(atletaId);
    },
    async quitarImagenPropia(atletaId, hueco) {
      try { await b.rpc('a_medida_imagen_quitar', { p_atleta: atletaId, p_hueco: hueco }); } catch (e) { if (falta080(e)) throw new Error(AVISO_080); throw e; }
      huecosMemo.delete(atletaId);
    },
    // Crea o cambia una pregunta (atleta_id null = para todos). La unidad solo va en las de número y las
    // etiquetas, en las de escala.
    async guardarPregunta(fila, id = null) {
      const t = (v) => { const x = String(v ?? '').replace(/\s+/g, ' ').trim(); return x || null; };
      const tipo = fila.tipo || 'escala';
      const limpio = {
        texto: t(fila.texto), tipo,
        unidad: tipo === 'numero' ? t(fila.unidad) : null,
        ayuda: t(fila.ayuda),
        etiqueta_min: tipo === 'escala' ? t(fila.etiqueta_min) : null,
        etiqueta_max: tipo === 'escala' ? t(fila.etiqueta_max) : null,
      };
      if (!limpio.texto) throw new Error('Escribe la pregunta');
      if (!id) await comprobarCupoPreguntas(fila.atleta_id || null);
      if (id) {
        if ('atleta_id' in fila) limpio.atleta_id = fila.atleta_id || null;
        if ('activa' in fila) limpio.activa = !!fila.activa;
        return (await b.update('preguntas_checkin', limpio, { eq: { id } }))[0];
      }
      // Al final de las que ya tiene
      const ya = fila.atleta_id ? await api.preguntasCheckin(fila.atleta_id, { archivadas: true }) : await b.select('preguntas_checkin', { nulo: ['atleta_id'] });
      const orden = Math.min(99, ya.reduce((m, p) => Math.max(m, (p.orden ?? 0) + 1), 0));
      return (await b.insert('preguntas_checkin', [{ ...limpio, atleta_id: fila.atleta_id || null, orden }]))[0];
    },
    // Quitar una pregunta: si ya tiene respuestas, se archiva (para no perderlas); si no, se borra. La base no
    // deja borrar una con respuestas: si alguien la responde justo ahora, se archiva igual.
    async quitarPregunta(id) {
      const [p] = await b.select('preguntas_checkin', { eq: { id } });
      if (!p) return { archivado: false };
      const archivar = async () => ({ archivado: true, pregunta: (await b.update('preguntas_checkin', { activa: false }, { eq: { id } }))[0] });
      const checkins = await b.select('checkins', { ...(p.atleta_id ? { eq: { atleta_id: p.atleta_id } } : {}), cols: 'id,respuestas' });
      if (checkins.some((c) => c.respuestas && id in c.respuestas)) return archivar();
      try { await b.delete('preguntas_checkin', { eq: { id } }); } catch (e) { if (/para no perderlas/.test(e.message || '')) return archivar(); throw e; }
      return { archivado: false };
    },
    async recuperarPregunta(id) {
      const [p] = await b.select('preguntas_checkin', { eq: { id } });
      if (p && p.activa === false) await comprobarCupoPreguntas(p.atleta_id ?? null);
      return (await b.update('preguntas_checkin', { activa: true }, { eq: { id } }))[0];
    },
    // El peso: 'diario' (en «Tu día», de entrada) o 'semanal' (en el check-in). Migración 026.
    async guardarFrecuenciaPeso(atletaId, frecuencia) {
      if (!['diario', 'semanal'].includes(frecuencia)) throw new Error('El peso va a diario o una vez a la semana');
      return (await b.update('atletas', { peso_frecuencia: frecuencia }, { eq: { id: atletaId } }).catch(falta026))[0];
    },
    // Qué apartados del check-in se le preguntan (null o todos = todos)
    async guardarApartadosCheckin(atletaId, lista) {
      const validos = lista == null ? null : APARTADOS_CHECKIN.map(([k]) => k).filter((k) => lista.includes(k));
      const valor = validos == null || validos.length === APARTADOS_CHECKIN.length ? null : validos;
      return (await b.update('atletas', { checkin_apartados: valor }, { eq: { id: atletaId } }))[0];
    },
    // El coach le pide que lo rellene (o que lo actualice): le llega un aviso y lo ve en Hoy
    async pedirCuestionario(atletaId) {
      return (await b.upsert('cuestionarios', [{ atleta_id: atletaId, pedido_en: new Date().toISOString() }], 'atleta_id'))[0];
    },
    async revisarCuestionario(id, revisado = true) {
      return (await b.update('cuestionarios', { revisado_en: revisado ? new Date().toISOString() : null }, { eq: { id } }))[0];
    },
    // El coach acepta una propuesta: crea el objetivo (con lo que haya ajustado en `cambios`) y la da por aceptada.
    // En los de fuerza y de peso, el punto de partida es el de hoy (su 1RM estimado o su tendencia de peso)
    async aceptarPropuesta(p, cambios = {}, nota = null, hoy = hoyISO()) {
      const fila = { ...objetivoDePropuesta(p), ...cambios, atleta_id: p.atleta_id };
      if (fila.tipo === 'fuerza' && fila.ejercicio_id) fila.e1rm_inicio = await api.e1rmActual(p.atleta_id, fila.ejercicio_id, hoy).catch(() => null);
      if (fila.tipo === 'peso') fila.peso_inicio = await api.tendenciaPesoActual(p.atleta_id, hoy).catch(() => null);
      const creado = await api.crear('objetivos', fila);
      try { await b.rpc('objetivo_propuesta_resolver', { p_id: p.id, p_aceptar: true, p_objetivo: creado.id, p_nota: nota || null }); }
      catch (e) {
        // (revisión) si la respuesta se perdió pero la base sí la aceptó, el objetivo se queda; solo se deshace si sigue esperando
        const sigue = await api.propuestasPendientes(p.atleta_id).then((l) => l.some((x) => x.id === p.id)).catch(() => null);
        if (sigue === false) return creado;
        if (sigue === true) await api.borrar('objetivos', creado.id).catch(() => {});
        if (falta076(e)) throw new Error(AVISO_076);
        throw e;
      }
      return creado;
    },
    async descartarPropuesta(id, nota = null) {
      try { return await b.rpc('objetivo_propuesta_resolver', { p_id: id, p_aceptar: false, p_objetivo: null, p_nota: nota || null }); } catch (e) { if (falta076(e)) throw new Error(AVISO_076); throw e; }
    },
    // El chat (v0.18): todos los mensajes con un atleta en un solo hilo, con su contexto (sesión, check-in o vídeo)
    // y el archivo si lo hay. Los más antiguos primero.
    // v0.54: cada mensaje, además, con sus reacciones ([{ usuario_id, emoji }]), si lo he destacado yo, qué lleva
    // (medio: 'foto' | 'video' | 'archivo') y si se editó o se eliminó. Sin la migración 032, sin reacciones ni destacados.
    // (personalización 2, tanda 4) cuándo le escribió el coach por última vez (para «Para hablarle»); null si nunca
    async ultimoDelCoach(atletaId) {
      const [c] = await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, order: [['creado_en', 'desc']], limit: 5, cols: 'creado_en,eliminado_en' }).catch(() => []);
      return c?.creado_en || null;
    },
    // Buscar en los mensajes de todas las conversaciones (el coach)
    async buscarMensajes(texto, limite = 40) {
      const t = String(texto || '').trim();
      if (t.length < 2) return [];
      return (await b.rpc('chat_buscar', { p_texto: t.slice(0, 100), p_limite: limite }).catch(falta032)) || [];
    },
    // (21/12/2026, «Busca en lo que te escriben») Lo que han escrito los atletas entre dos días: sus mensajes, la nota de sus
    // sesiones, la de su check-in y las de sus molestias: [{ id, tipo, atleta_id, texto, en, … }]. Se filtra en el móvil
    // (logica/busca-atletas.js). deVoz(archivo_id): el texto de una nota de voz ya pasada en este móvil (o null)
    async loEscrito({ desde, hasta, deVoz = null, atletaId = null }) {
      const suyo = atletaId ? { atleta_id: atletaId } : {};   // (el bloque, resumido) solo lo de uno
      const [com, ses, che, mol] = await Promise.all([
        b.select('comentarios', { eq: { autor: 'atleta', ...suyo }, nulo: ['eliminado_en'], gte: { creado_en: `${desde}T00:00:00` }, lte: { creado_en: `${hasta}T23:59:59.999` }, order: [['creado_en', 'desc']], limit: 4000, cols: 'id,atleta_id,texto,creado_en,archivo_id' }),
        b.select('sesiones', { nonulo: ['nota_atleta'], gte: { fecha_realizada: desde }, lte: { fecha_realizada: hasta }, order: [['fecha_realizada', 'desc']], limit: 2000, cols: 'id,semana_id,nombre,nota_atleta,fecha_realizada' }).catch(() => []),
        b.select('checkins', { eq: suyo, nonulo: ['notas'], gte: { creado_en: `${desde}T00:00:00` }, lte: { creado_en: `${hasta}T23:59:59.999` }, limit: 1000, cols: 'id,atleta_id,notas,creado_en' }).catch(() => []),
        b.select('molestias', { eq: suyo, nonulo: ['notas'], gte: { semana_inicio: desde }, lte: { semana_inicio: hasta }, limit: 1000, cols: 'id,atleta_id,zona,notas,semana_inicio' }).catch(() => []),
      ]);
      const semanas = ses.length ? await b.select('semanas', { in: { id: [...new Set(ses.map((s) => s.semana_id))] }, cols: 'id,bloque_id' }).catch(() => []) : [];
      const bloques = semanas.length ? await b.select('bloques', { in: { id: [...new Set(semanas.map((s) => s.bloque_id))] }, cols: 'id,atleta_id' }).catch(() => []) : [];
      const B = Object.fromEntries(bloques.map((x) => [x.id, x.atleta_id]));
      const S = Object.fromEntries(semanas.map((s) => [s.id, B[s.bloque_id]]));
      const filas = [];
      for (const c of com) {
        const voz = c.archivo_id && c.texto === 'Nota de voz';
        const texto = voz ? deVoz?.(c.archivo_id) || '' : c.texto;
        if (texto && !(c.archivo_id && ['Foto', 'Vídeo', 'Documento'].includes(texto))) filas.push({ id: c.id, tipo: voz ? 'voz' : 'mensaje', atleta_id: c.atleta_id, texto, en: c.creado_en });
      }
      for (const s of ses) if (S[s.semana_id] && String(s.nota_atleta || '').trim()) filas.push({ id: s.id, tipo: 'sesion', atleta_id: S[s.semana_id], texto: s.nota_atleta, en: s.fecha_realizada, sesion: s.nombre });
      for (const c of che) if (String(c.notas || '').trim()) filas.push({ id: c.id, tipo: 'checkin', atleta_id: c.atleta_id, texto: c.notas, en: c.creado_en });
      for (const m of mol) if (String(m.notas || '').trim()) filas.push({ id: m.id, tipo: 'molestia', atleta_id: m.atleta_id, texto: m.notas, en: m.semana_inicio, zona: NOMBRE_ZONA[m.zona] || m.zona });
      return atletaId ? filas.filter((f) => f.atleta_id === atletaId) : filas;
    },
    // cambios: { fijada?: bool, archivada?: bool, noLeida?: bool }
    async cambiarEstadoConversacion(atletaId, cambios = {}) {
      const fila = { atleta_id: atletaId };
      if ('fijada' in cambios) fila.fijada_en = cambios.fijada ? new Date().toISOString() : null;
      if ('archivada' in cambios) fila.archivada_en = cambios.archivada ? new Date().toISOString() : null;
      if ('noLeida' in cambios) fila.no_leida = !!cambios.noLeida;
      // (155, W10) sus etiquetas (de las cinco de logica/etiquetas-chat.js)
      if ('etiquetas' in cambios) fila.etiquetas = [...new Set(cambios.etiquetas || [])];
      return (await b.upsert('conversacion_estado', [fila], 'atleta_id').catch(falta032))[0];
    },
    // (155, W8) El aviso de ausencia: hasta qué día (de hoy a seis meses) y una nota corta. Quitarlo, lo borra
    async ponerAusencia({ hasta, texto = '' }) {
      return (await b.upsert('coach_ausencia', [{ id: 1, hasta, texto: String(texto || '').trim().slice(0, 200) }], 'id'))[0];
    },
    async quitarAusencia() {
      await b.delete('coach_ausencia', { eq: { id: 1 } });
      return null;
    },
    // Las listas de difusión (solo el coach): [{ id, nombre, miembros: [atleta_id] }]
    async listasDifusion() {
      const [listas, miembros] = await Promise.all([
        b.select('listas_difusion', { order: [['nombre', 'asc']] }).catch(falta033),
        b.select('listas_difusion_miembros', {}).catch(falta033),
      ]);
      const M = agrupar(miembros, 'lista_id');
      return listas.map((l) => ({ ...l, miembros: (M[l.id] || []).map((m) => m.atleta_id) }));
    },
    async guardarListaDifusion({ id = null, nombre, miembros = [] }) {
      await api.exigir033();
      const n = String(nombre || '').replace(/\s+/g, ' ').trim();
      if (!n || !textoVisible(n)) throw new Error('Ponle un nombre a la lista');
      if (n.length > 40) throw new Error('El nombre, hasta 40 letras');
      const ids = [...new Set(miembros)];
      if (ids.length > 256) throw new Error('Una lista, como mucho 256 atletas');
      const lista = id ? (await b.update('listas_difusion', { nombre: n }, { eq: { id } }).catch(falta033))[0] : (await b.insert('listas_difusion', [{ nombre: n }]).catch((e) => {
        if (duplicado(e)) throw new Error('Ya tienes una lista con ese nombre');
        return falta033(e);
      }))[0];
      if (!lista) throw new Error('Esa lista ya no está');
      const antes = id ? (await b.select('listas_difusion_miembros', { eq: { lista_id: lista.id } })).map((m) => m.atleta_id) : [];
      const quitar = antes.filter((x) => !ids.includes(x));
      const poner = ids.filter((x) => !antes.includes(x));
      if (quitar.length) await b.delete('listas_difusion_miembros', { eq: { lista_id: lista.id }, in: { atleta_id: quitar } });
      if (poner.length) await b.insert('listas_difusion_miembros', poner.map((atleta_id) => ({ lista_id: lista.id, atleta_id })));
      return { ...lista, miembros: ids };
    },
    async borrarListaDifusion(id) { await b.delete('listas_difusion', { eq: { id } }).catch(falta033); },
    // (v0.57) Lo que ocupa todo, sin más (para el aviso del panel: una consulta de una columna)
    async bytesUsados() {
      return (await b.select('archivos', { cols: 'bytes' }).catch(() => [])).reduce((t, a) => t + (Number(a.bytes) || 0), 0);
    },
    // Espacio ocupado en Storage, por atleta (para que el coach sepa por dónde va el plan)
    async espacioUsado() {
      const [archivos, atletas] = await Promise.all([b.select('archivos', { cols: 'atleta_id,bytes,tipo' }), api.atletas()]);
      const por = {};
      for (const a of archivos) { const x = (por[a.atleta_id] ||= { bytes: 0, n: 0 }); x.bytes += Number(a.bytes) || 0; x.n++; }
      const lista = atletas.map((a) => ({ atleta: a, bytes: por[a.id]?.bytes || 0, n: por[a.id]?.n || 0 })).sort((x, y) => y.bytes - x.bytes);
      return { total: lista.reduce((t, x) => t + x.bytes, 0), archivos: archivos.length, lista };
    },
    // Limpieza (el coach): lo que se borraría ({ n, bytes, lista: [{ id, atleta, fecha, bytes }] }) y borrarlo
    async limpiezaVideos({ meses, dias = 30 }) {
      await api.exigir035();
      const r = await b.rpc('videos_limpieza', { p_meses: meses, p_dias: dias }).catch(falta035);
      const A = porId(await api.atletas().catch(() => []));
      const lista = (r?.lista || []).map((x) => ({ ...x, atleta: A[x.atleta_id] || null }));
      // La base enseña (y borra) como mucho 300 de una vez, los más antiguos: lo que se borra ahora es «lote»
      return { n: Number(r?.n) || 0, bytes: Number(r?.bytes) || 0, lista, lote: { n: lista.length, bytes: lista.reduce((t, x) => t + (Number(x.bytes) || 0), 0) } };
    },
    async borrarVideosViejos({ meses, dias = 30, ids }) {
      await api.exigir035();
      let n = 0, bytes = 0;
      for (let i = 0; i < ids.length; i += 300) {
        const r = await b.rpc('videos_limpiar', { p_meses: meses, p_dias: dias, p_ids: ids.slice(i, i + 300) }).catch(falta035);
        n += Number(r?.n) || 0; bytes += Number(r?.bytes) || 0;
      }
      const quitados = await api.limpiarAlmacenamiento().catch(() => 0);
      return { n, bytes, almacenamiento: quitados >= 0 ? 'borrado' : 'pendiente' };
    },

    // ------------------------------------------------------------ v0.61: los vídeos de técnica, tanda B (segunda mitad)
    // 5. «Revisar la sesión»: lo que hace falta para revisar los vídeos de una sesión seguidos (la sesión, sus ejercicios
    // en orden con sus series y si ya se le mandó el resumen) y mandarle ese resumen, una vez, en el hilo de la sesión
    // (avisa una vez, sin el texto, como cualquier respuesta del coach en una sesión)
    async sesionParaRevisar(sesionId) {
      const [s] = await b.select('sesiones', { eq: { id: sesionId }, cols: 'id,nombre,fecha_realizada,semana_id,completada' }).catch(() => []);
      if (!s) return null;
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'asc']], cols: 'id,ejercicio_id,orden,series' }).catch(() => []);
      const [series, ejercicios, coment] = await Promise.all([
        pautas.length ? b.select('series', { in: { sesion_ejercicio_id: pautas.map((p) => p.id) }, order: [['numero', 'asc']], cols: 'sesion_ejercicio_id,numero,kg,reps,rpe,rir' }).catch(() => []) : [],
        pautas.length ? b.select('ejercicios', { in: { id: unicos(pautas.map((p) => p.ejercicio_id)) }, cols: 'id,nombre' }).catch(() => []) : [],
        api.resumenesDeSesion(sesionId),
      ]);
      const EJ = porId(ejercicios), S = agrupar(series, 'sesion_ejercicio_id');
      return { sesion: s, pautas: pautas.map((p) => ({ ...p, ejercicio: EJ[p.ejercicio_id] || null, hechas: S[p.id] || [] })), resumen: coment[0] || null };
    },
    async enviarResumenSesion({ atletaId, sesionId, texto }) {
      const t = limpiarResumen(texto);
      if (!t) throw new Error('Escribe el resumen (hasta 4000 letras)');
      const marca = (await api.video039().catch(() => null)) === true;
      if ((await api.resumenesDeSesion(sesionId)).length) throw new Error('Ya le has mandado el resumen de esta sesión: lo tiene en el hilo de la sesión');
      try {
        return await api.comentar({ atletaId, sesionId, texto: t, autor: 'coach', resumenSesion: marca });
      } catch (e) {
        if (duplicado(e) || /Ya le has mandado el resumen/.test(e?.message || '')) throw new Error('Ya le has mandado el resumen de esta sesión: lo tiene en el hilo de la sesión');
        throw e;
      }
    },
    // (v0.192, 082) los ajustes de la revisión del coach (sus frases, su orden, cómo la ve): la fila, o null si aún no
    // hay nada guardado; undefined si falta la 082 (se quedan en el aparato)
    async revisionAjustes() {
      if ((await api.revision082()) !== true) return undefined;
      const [x] = await b.select('revision_ajustes', { limit: 1 });
      return x ? { frases: x.frases || [], orden: x.orden || [], modo: x.modo || null, vista: x.vista || null } : null;
    },
    async guardarRevisionAjustes(ajustes) {
      const { ajustesParaGuardar } = await logicaRevision();
      if ((await api.revision082()) !== true) return false;
      await b.upsert('revision_ajustes', [ajustesParaGuardar(ajustes)], 'usuario_id');
      return true;
    },
    // (v0.191) una semana pasada, solo para verla: quién quedó revisado y con qué nota
    async revisionDeSemana(lunes) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(lunes))) throw new Error('Esa semana no vale');
      const [atletas, revs] = await Promise.all([api.atletas(), b.select('revisiones_semanales', { eq: { lunes } }).catch(() => [])]);
      const R = Object.fromEntries(revs.map((r) => [r.atleta_id, r]));
      return { lunes, filas: atletas.filter((a) => a.estado !== 'baja' || R[a.id]).map((a) => ({ atleta_id: a.id, nombre: a.nombre, foto: a.foto || null, hecha: !!R[a.id]?.hecha, nota: R[a.id]?.nota || '' }))
        .sort((x, y) => String(x.nombre).localeCompare(String(y.nombre), 'es')) };
    },
    // (v0.191) la última nota de la revisión de un atleta (para tenerla delante al programar): { lunes, nota } o null
    async notaDeRevision(atletaId) {
      if (!atletaId || (await api.revision040().catch(() => null)) === false) return null;
      const filas = await b.select('revisiones_semanales', { eq: { atleta_id: atletaId }, order: [['lunes', 'desc']], limit: 6 }).catch(() => []);
      const x = filas.find((r) => String(r.nota || '').trim());
      return x ? { lunes: x.lunes, nota: String(x.nota).trim() } : null;
    },
    // (v0.191) todo lo de un atleta en la semana, para revisarlo sin salir: su check-in (el de esta semana o, si aún no
    // lo ha enviado, el de la pasada) con el anterior, sus sesiones una a una, récords y parones, lo que escribió y el
    // resumen de la semana. Nada nuevo: lo mismo que el coach ya ve en la ficha
    async detalleRevision(atletaId, lunes) {
      const { progresoSemana, comentariosSemana, compararSemanas, quedoCorto, carreraDeLaSemana } = await logicaRevision();
      const [ck0, series, bloques, resumen] = await Promise.all([
        api.checkin(atletaId, lunes).catch(() => null),
        api.historial(atletaId).catch(() => []),
        b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' }).catch(() => []),
        api.resumenSemanaAtleta(atletaId).catch(() => null),
      ]);
      let ck = ck0, deEsta = !!ck0?.checkin;
      if (!deEsta) { ck = await api.checkin(atletaId, sumarDias(lunes, -7)).catch(() => null); }
      const fin = sumarDias(lunes, 6);
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,fecha_inicio,programacion,numero,foco' }).catch(() => []) : [];
      const todas = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, cols: 'id,semana_id,nombre,tipo,orden,completada,fecha_realizada,duracion_min,rpe_sesion,nota_atleta,cardio_hecho' }).catch(() => []) : [];
      const deLaSemana = new Set(semanas.filter((w) => w.programacion === 'programada' && w.fecha_inicio && lunesDe(w.fecha_inicio) === lunes).map((w) => w.id));
      // (4/12/2026, capítulo de periodización, punto 12) las semanas seguidas sin descarga de su bloque, hasta esta
      const baseSem = semanas.find((w) => deLaSemana.has(w.id)) || null;
      const sinDescargaP = baseSem ? import('../logica/periodo-equipo.js').then((m) => m.semanasSinDescarga({ semanas: semanas.filter((w) => w.bloque_id === baseSem.bloque_id), sesiones: agrupar(todas, 'semana_id') }, baseSem)).catch(() => null) : Promise.resolve(null);
      const cuenta = {};
      for (const x of series) if (x.sesion_id && Number(x.reps) > 0) cuenta[x.sesion_id] = (cuenta[x.sesion_id] || 0) + 1;
      const hechas = todas.filter((x) => x.completada && x.fecha_realizada && x.fecha_realizada >= lunes && x.fecha_realizada <= fin);
      const pendientes = todas.filter((x) => !x.completada && deLaSemana.has(x.semana_id));
      // (v0.192) las pautas de las sesiones hechas (para ver dónde se quedó corto), sus mensajes sin leer, sus vídeos sin
      // revisar, cuántas fotos de progreso ha subido (no se cargan aquí) y, si corre, lo previsto de carrera
      // (su esfuerzo de la semana: se va pidiendo a la vez que lo demás)
      const esfuerzoP = import('./api-esfuerzo.js').then((m) => m.preparar(b, atletaId));
      esfuerzoP.catch(() => {});
      const [pautasSem, sinLeer, videos, fotos, atleta] = await Promise.all([
        hechas.length ? b.select('sesion_ejercicios', { in: { sesion_id: hechas.map((x) => x.id) }, cols: 'id,sesion_id,series,reps_min,reps_max' }).catch(() => []) : [],
        b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'atleta' }, nulo: ['leido_en'], order: [['creado_en', 'asc']], limit: 30 }).then((xs) => xs.filter((c) => !c.eliminado_en)).catch(() => []),
        b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'video_tecnica' }, nulo: ['revisado_en'], order: [['creado_en', 'asc']], limit: 12 }).catch(() => []),
        b.select('archivos', { eq: { atleta_id: atletaId, tipo: 'foto_progreso' }, gte: { fecha: lunes }, cols: 'id,fecha' }).then((xs) => xs.filter((x) => x.fecha <= fin).length).catch(() => 0),
        b.select('atletas', { eq: { id: atletaId } }).then((x) => x[0] || null).catch(() => null),
      ]);
      // (v0.193) las notas de voz que aún no ha escuchado el coach (para oírlas en la tarjeta)
      const idsAudio = unicos(sinLeer.map((c) => c.archivo_id).filter(Boolean));
      const audios = idsAudio.length ? (await b.select('archivos', { in: { id: idsAudio } }).catch(() => [])).filter((a) => a.tipo === 'audio') : [];
      const mensajeDeAudio = Object.fromEntries(sinLeer.filter((c) => c.archivo_id).map((c) => [c.archivo_id, c]));
      const ejDeVideo = videos.length ? porId(await b.select('ejercicios', { in: { id: unicos(videos.map((v) => v.ejercicio_id).filter(Boolean)) }, cols: 'id,nombre' }).catch(() => [])) : {};
      const planCarrera = atleta?.carrera ? await b.select('carrera_semanas', { eq: { atleta_id: atletaId, lunes } }).then((x) => x[0] || null).catch(() => null) : null;
      const sesiones = [...hechas.sort((x, y) => (x.fecha_realizada < y.fecha_realizada ? -1 : 1)), ...pendientes.sort((x, y) => (x.orden || 0) - (y.orden || 0))]
        .map((x) => ({ id: x.id, nombre: x.nombre, tipo: x.tipo, completada: !!x.completada, fecha: x.fecha_realizada || null, duracion_min: x.duracion_min ?? null, rpe_sesion: x.rpe_sesion ?? null,
          nota_atleta: x.nota_atleta || '', cardio_hecho: x.cardio_hecho || null, series: cuenta[x.id] || 0 }));
      return {
        lunes, checkin: ck?.checkin || null, checkinDeEstaSemana: deEsta, anterior: ck?.anterior || null, molestias: ck?.checkin ? ck.molestias || [] : [],
        sesiones, progreso: progresoSemana(series, lunes), comentarios: comentariosSemana(sesiones, series, lunes), resumen,
        // (v0.192)
        comparacion: compararSemanas(series, lunes), cortos: quedoCorto(series, pautasSem, lunes),
        // (4/12/2026, capítulo de esfuerzo, punto 19) su esfuerzo de la semana (datos/api-esfuerzo.js, fuera del arranque)
        esfuerzo: await esfuerzoP.then((f) => f(series, lunes, atleta?.nombre)).catch(() => null),
        sinDescarga: await sinDescargaP,
        mensajes: sinLeer.filter((c) => String(c.texto || '').trim() || c.archivo_id).map((c) => ({ id: c.id, texto: String(c.texto || '').trim(), adjunto: !!c.archivo_id, creado_en: c.creado_en })),
        videos: videos.map((v) => ({ id: v.id, poster_ruta: v.poster_ruta || null, ejercicio: ejDeVideo[v.ejercicio_id]?.nombre || null, fecha: v.fecha || null, duracion_seg: v.duracion_seg ?? null, nota_atleta: v.nota_atleta || '' })),
        fotos, carrera: atleta?.carrera ? carreraDeLaSemana(sesiones, planCarrera) : null,
        // (v0.193)
        checkinId: ck?.checkin?.id || null,
        audios: audios.map((a) => ({ id: a.id, ruta: a.ruta, duracion_seg: a.duracion_seg ?? null, onda: a.onda || null, mime: a.mime || null, comentario_id: mensajeDeAudio[a.id]?.id || null, creado_en: mensajeDeAudio[a.id]?.creado_en || a.creado_en })),
        atleta: atleta ? { id: atleta.id, nivel: atleta.nivel || null, volumen_objetivo: atleta.volumen_objetivo ?? null, carrera: !!atleta.carrera, entrenamiento: atleta.entrenamiento !== false, perfil_id: atleta.perfil_id || null } : null,
      };
    },
    // (v0.194) el progreso de cada atleta para la revisión: peso, medidas, comida y descanso comparados con las semanas
    // anteriores, con su semáforo. Una consulta por tabla para todo el equipo (y la de Salud del iPhone, una por atleta).
    // filas: las de revisionSemanal. Devuelve { atleta_id: progreso } (de logica/progreso-revision.js)
    async progresoEquipo(filas, lunes, hoy = null) {
      const { progresoAtleta } = await logicaProgresoRevision();
      const xs = (filas || []).filter((f) => f?.atleta_id);
      const ids = xs.map((f) => f.atleta_id);
      if (!ids.length) return {};
      const fin = sumarDias(lunes, 6), desde = sumarDias(lunes, -63);
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const idsBloque = unicos(xs.map((f) => f.bloque?.id).filter(Boolean));
      const [pesos, medidas, objetivos, planes, registros, menu, checkins, habitos, bloques, salud] = await Promise.all([
        sel('pesos', { in: { atleta_id: ids }, gte: { fecha: desde }, lte: { fecha: fin }, order: [['fecha', 'asc']], cols: 'atleta_id,fecha,kg' }),
        sel('medidas', { in: { atleta_id: ids }, order: [['fecha', 'asc']] }),
        sel('objetivos', { in: { atleta_id: ids, estado: ['no_iniciado', 'en_curso'] } }).then((o) => o.filter((x) => x.tipo === 'peso' && x.peso_objetivo != null)),
        sel('planes_nutricion', { in: { atleta_id: ids }, lte: { desde: fin }, order: [['desde', 'asc']], cols: 'atleta_id,desde,fase,ritmo_pct,kcal,modo' }),
        sel('registros_nutricion', { in: { atleta_id: ids }, gte: { fecha: sumarDias(lunes, -7) }, lte: { fecha: fin }, cols: 'atleta_id,fecha,kcal,completo,cumplido' }),
        sel('menu_comidas', { in: { atleta_id: ids }, gte: { fecha: sumarDias(lunes, -7) }, lte: { fecha: fin }, cols: 'atleta_id,fecha,hecho' }),
        sel('checkins', { in: { atleta_id: ids }, gte: { semana_inicio: desde }, order: [['semana_inicio', 'asc']] }),
        sel('habitos', { in: { atleta_id: ids }, cols: 'atleta_id,icono,unidad,objetivo,activo' }),
        idsBloque.length ? sel('bloques', { in: { id: idsBloque }, cols: 'id,fecha_inicio' }) : [],
        // Salud del iPhone: solo de quien lo tiene conectado (y con su consentimiento); si no, null
        Promise.all(xs.map((f) => api.saludDiaria(f.atleta_id, sumarDias(lunes, -35), fin).catch(() => null))),
      ]);
      const G = (lista) => agrupar(lista, 'atleta_id');
      const P = G(pesos), M = G(medidas), O = G(objetivos), PL = G(planes), R = G(registros), MN = G(menu), C = G(checkins), H = G(habitos);
      const BI = Object.fromEntries(bloques.map((x) => [x.id, x.fecha_inicio || null]));
      const out = {};
      xs.forEach((f, i) => {
        const id = f.atleta_id;
        const obj = (O[id] || []).sort((a, z) => String(z.creado_en || '').localeCompare(String(a.creado_en || '')))[0] || null;
        const plan = (PL[id] || []).filter((x) => x.desde <= fin).pop() || null;
        const habPasos = (H[id] || []).find((h) => h.activo !== false && (h.icono === 'pasos' || h.unidad === 'pasos'));
        const sl = Array.isArray(salud[i]) ? salud[i] : Array.isArray(salud[i]?.dias) ? salud[i].dias : null;
        out[id] = progresoAtleta({
          pesos: P[id] || [], medidas: M[id] || [], objetivo: obj, plan, registros: R[id] || [], menu: MN[id] || [], checkins: C[id] || [],
          salud: sl, pasosObjetivo: habPasos?.objetivo != null ? Number(habPasos.objetivo) : null,
          bloqueInicio: f.bloque?.id ? BI[f.bloque.id] || null : null, nutricion: f.servicio !== 'entrenamiento',
        }, { lunes, hoy: hoy || hoyISO(), nombre: f.nombre });
      });
      return out;
    },
    // (v0.193) el vídeo anterior de ese mismo ejercicio (para compararlo con el nuevo), o null
    async videoAnterior(video) {
      if (!video?.atleta_id || !video?.ejercicio_id) return null;
      const filas = await b.select('archivos', { eq: { atleta_id: video.atleta_id, ejercicio_id: video.ejercicio_id, tipo: 'video_tecnica' }, order: [['creado_en', 'desc']], limit: 12 }).catch(() => []);
      return filas.find((x) => x.id !== video.id && x.creado_en < video.creado_en) || null;
    },
    // (v0.193, opcional) al dar a un atleta por revisado, dar también por revisado lo suyo que espera en «Revisar»
    // (sesiones, check-ins y vídeos). Devuelve lo marcado, para poder deshacerlo: [{ tipo, id }]
    async revisarLoDe(atletaId) {
      const bj = await api.bandeja();
      const suyo = (xs) => (xs || []).filter((x) => (x.atleta?.id || x.atleta_id) === atletaId);
      const lista = [...suyo(bj.sesiones).map((x) => ({ tipo: 'sesion', id: x.id })), ...suyo(bj.checkins).map((x) => ({ tipo: 'checkin', id: x.id })), ...suyo(bj.archivos).map((x) => ({ tipo: 'archivo', id: x.id }))];
      const hechos = [];
      for (const x of lista) { try { await api.marcarRevisado(x.tipo, x.id); hechos.push(x); } catch { /* lo que no se pueda, se queda en «Revisar» */ } }
      return hechos;
    },
    async deshacerRevisados(lista) {
      for (const x of lista || []) { try { await api.marcarRevisado(x.tipo, x.id, false); } catch { /* */ } }
    },
    // (v0.195) Revisar: de cada atleta, en qué semana del bloque va y cuándo le contestaste por última vez.
    // { atleta_id: { semana, total, bloque, bloqueId, ultima } } (ultima: instante o null si nunca)
    async contextoRevisar(ids, hoy = hoyISO()) {
      const { semanaDelBloque } = await logicaRevisar();
      const xs = unicos(ids || []);
      if (!xs.length) return {};
      const [bloques, coment] = await Promise.all([
        b.select('bloques', { in: { atleta_id: xs }, eq: { es_plantilla: false }, cols: 'id,atleta_id,nombre,fecha_inicio,creado_en' }).catch(() => []),
        b.select('comentarios', { in: { atleta_id: xs }, eq: { autor: 'coach' }, order: [['creado_en', 'desc']], limit: 600, cols: 'atleta_id,creado_en,enviar_en,eliminado_en' }).catch(() => []),
      ]);
      const semanas = bloques.length ? await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,numero,fecha_inicio,programacion' }).catch(() => []) : [];
      const B = agrupar(bloques, 'atleta_id');
      const ahora = Date.now();
      const ultima = {};
      for (const c of coment) if (!c.eliminado_en && (!c.enviar_en || Date.parse(c.enviar_en) <= ahora) && !(c.atleta_id in ultima)) ultima[c.atleta_id] = c.creado_en;
      const out = {};
      for (const id of xs) {
        const bs = B[id] || [];
        const ids2 = new Set(bs.map((x) => x.id));
        const s = semanaDelBloque(bs, semanas.filter((w) => ids2.has(w.bloque_id)), hoy);
        out[id] = { semana: s?.semana ?? null, total: s?.total ?? null, bloque: s?.bloque || null, bloqueId: s?.bloqueId || null, ultima: ultima[id] || null };
      }
      return out;
    },
    // (v0.195) Revisar: los récords y lo que bajó de cada sesión por revisar (con su historial). { sesion_id: { records, bajas } }
    async marcasSesiones(sesiones) {
      const { marcasSesion, principalSesion, pasosSesion, atascosSesion } = await logicaRevisar();
      const xs = (sesiones || []).filter((s) => s?.id && (s.atleta?.id || s.atleta_id));
      const porAtleta = agrupar(xs.map((s) => ({ ...s, _a: s.atleta?.id || s.atleta_id })), '_a');
      const out = {};
      // (v0.207) de cuatro en cuatro atletas (antes, uno detrás de otro: con diez en la bandeja, Revisar tardaba segundos)
      await deNEnN(Object.entries(porAtleta), 4, async ([atletaId, lista]) => {
        const series = await api.historial(atletaId).catch(() => null);
        if (!series) return;
        // (3/12/2026, motor 4) y el siguiente paso de lo que lo pide (la plancha que ya aguanta, la goblet que no da para más…)
        // (3/12/2026, capítulo de selección) y lo que lleva tres semanas sin mejorar
        for (const s of lista) {
          const pasos = pasosSesion(series, s);
          out[s.id] = { ...marcasSesion(series, s), principal: principalSesion(series, s), pasos, atascos: atascosSesion(series, s).filter((x) => !pasos.some((p) => p.ejercicio_id === x.ejercicio_id)),
            volumen: s.fecha_realizada ? seriesPorGrupo(series, lunesDe(s.fecha_realizada)) : null };
        }
      });
      return out;
    },
    // (v0.196, 083) lo apartado y fijado del coach: { clave: { hasta, fijada } }, o null sin la 083 (entonces, en el aparato).
    // Lo que ya volvió (y no está fijado) se borra de paso
    async apartadosRevisar(hoy = fechaMadrid()) {
      const { mapaApartados } = await logicaRevisar();
      if ((await api.revisar083()) !== true) return null;
      const con084 = (await api.revisar084()) === true;
      const filas = await b.select('revisar_apartados', { cols: con084 ? 'clave,hasta,fijada,etiqueta' : 'clave,hasta,fijada' });
      const { mapa, viejas } = mapaApartados(filas, hoy);
      if (viejas.length) b.delete('revisar_apartados', { in: { clave: viejas } }).catch(() => {});
      return mapa;
    },
    // (v0.196, 083) apartar una tarjeta hasta un día y/o fijarla arriba (sin nada, se quita). false sin la 083
    async guardarApartado(clave, { hasta = null, fijada = false, etiqueta = null } = {}) {
      const { limpiarEtiqueta } = await logicaRevisar();
      if ((await api.revisar083()) !== true) return false;
      const et = etiqueta ? limpiarEtiqueta(etiqueta) : null;
      if (et && (await api.revisar084()) !== true) throw new Error('Para guardar etiquetas falta ejecutar la migración 084 en Supabase (supabase/migraciones/084_revisar_etiquetas_urgente.sql).');
      await b.delete('revisar_apartados', { eq: { clave } });
      if (hasta || fijada || et) await b.insert('revisar_apartados', [{ usuario_id: uid(), clave, hasta: hasta || null, fijada: !!fijada, ...(et ? { etiqueta: et } : {}) }]);
      return true;
    },
    // (v0.198, 085) Lo del coach en la lista de Atletas: { atletas: { id: { fijado, etiquetas, nota } }, ajustes } o
    // undefined si falta la 085 (entonces se queda en el aparato)
    async panelAtletas() {
      if ((await api.panel085()) !== true) return undefined;
      const [filas, aj, { limpiarPanelAtleta, limpiarAjustesPanel }] = await Promise.all([b.select('atletas_panel', {}), b.select('panel_ajustes', { limit: 1 }), logicaPanelAtletas()]);
      const atletas = {};
      for (const f of filas) { const l = limpiarPanelAtleta(f); if (l) atletas[f.atleta_id] = l; }
      return { atletas, ajustes: limpiarAjustesPanel(aj[0]?.datos) };
    },
    // Lo de un atleta (fijado, etiquetas, nota): si no queda nada, se borra su fila
    async guardarPanelAtleta(atletaId, x) {
      const { limpiarPanelAtleta } = await logicaPanelAtletas();
      if ((await api.panel085()) !== true) throw new Error('Para guardarlo igual en el móvil y en el ordenador falta ejecutar la migración 085 en Supabase (supabase/migraciones/085_atletas_a_tu_gusto.sql).');
      const fila = limpiarPanelAtleta(x);
      if (!fila) { await b.delete('atletas_panel', { eq: { atleta_id: atletaId } }); return null; }
      await b.upsert('atletas_panel', [{ usuario_id: uid(), atleta_id: atletaId, ...fila }], 'usuario_id,atleta_id');
      return fila;
    },
    async guardarPanelAjustes(datos) {
      const { limpiarAjustesPanel } = await logicaPanelAtletas();
      if ((await api.panel085()) !== true) return false;
      await b.upsert('panel_ajustes', [{ usuario_id: uid(), datos: limpiarAjustesPanel(datos) }], 'usuario_id');
      return true;
    },
    async guardarEstiloRadar(estilo) {
      const { limpiarEstilo } = await logicaBorradorRadar();
      if ((await api.radar086()) !== true) return false;
      const [x] = await b.select('radar_ajustes', { limit: 1 }).catch(() => []);
      const datos = { ...(x?.datos && typeof x.datos === 'object' ? x.datos : {}), estilo: limpiarEstilo(estilo) };
      await b.upsert('radar_ajustes', [{ usuario_id: uid(), datos }], 'usuario_id');
      return true;
    },
    // (v0.202) Todo lo tuyo de «A quién escribir» (limpiarAjustesRadar): undefined sin la 086
    async radarAjustes() {
      if ((await api.radar086()) !== true) return undefined;
      const [[x], { limpiarAjustesRadar }] = await Promise.all([b.select('radar_ajustes', { limit: 1 }), logicaAjustesRadar()]);
      return limpiarAjustesRadar(x?.datos);
    },
    // Cambiar parte (por ejemplo { objetivos }): se lee lo que hay y se guarda junto. → lo guardado, o false sin la 086
    async guardarRadarAjustes(cambios = {}) {
      const { limpiarAjustesRadar } = await logicaAjustesRadar();
      if ((await api.radar086()) !== true) return false;
      const [x] = await b.select('radar_ajustes', { limit: 1 }).catch(() => []);
      const datos = limpiarAjustesRadar({ ...(x?.datos && typeof x.datos === 'object' ? x.datos : {}), ...cambios });
      await b.upsert('radar_ajustes', [{ usuario_id: uid(), datos }], 'usuario_id');
      return datos;
    },
    // Guardar una respuesta tuya (desde el chat o desde «A quién escribir»), con su situación si la base la tiene
    async crearRespuesta({ titulo, texto, situacion = null, orden = 0 }) {
      const fila = { titulo: String(titulo || '').trim().slice(0, 80), texto: String(texto || '').trim().slice(0, 4000), orden };
      if (situacion && (await api.radar086()) === true) fila.situacion = String(situacion).slice(0, 40);
      return api.crear('respuestas_guardadas', fila);
    },
    // (v0.199) Para el próximo hito: su cumpleaños (con la 050) y sus carreras de las próximas semanas (con la 056)
    async hitosEquipo(ids, hoy = hoyISO()) {
      if (!ids?.length) return { cumples: {}, carreras: {} };
      const [personal, carreras] = await Promise.all([
        api.personalAtletas().catch(() => []),
        b.select('carrera_eventos', { in: { atleta_id: ids }, gte: { fecha: hoy }, lte: { fecha: sumarDias(hoy, 21) }, cols: 'atleta_id,nombre,fecha,decision', order: [['fecha', 'asc']] }).catch(() => []),
      ]);
      const cumples = {};
      for (const p of personal || []) if (p?.atleta_id && p.cumple_mes && p.cumple_dia) cumples[p.atleta_id] = { mes: p.cumple_mes, dia: p.cumple_dia };
      return { cumples, carreras: agrupar((carreras || []).filter((e) => e.decision !== 'no'), 'atleta_id') };
    },
    // (19/12/2026) «Tu año como coach» (logica/anio-coach.js): los recuentos del año de todo el equipo (sin el atleta propio
    // del coach). Lo que falte por una migración sin ejecutar cuenta 0. Los récords, del historial de cada atleta que entrenó
    // ese año (de cuatro en cuatro).
    async anioCoach(anio, hoy = hoyISO()) {
      const desde = `${anio}-01-01`, hasta = `${anio}-12-31`, t0 = `${desde}T00:00:00`, t1 = `${hasta}T23:59:59.999`;
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const atletas = await api.atletas();
      const ids = atletas.map((a) => a.id);
      if (!ids.length) return resumenAnioCoach({ atletas: [] }, anio, hoy);
      const mios = new Set(ids);
      const bloques = await sel('bloques', { in: { atleta_id: ids }, eq: { es_plantilla: false }, cols: 'id,atleta_id' });
      const deBloque = Object.fromEntries(bloques.map((x) => [x.id, x.atleta_id]));
      const semanas = bloques.length ? await sel('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,fecha_inicio,programacion' }) : [];
      const deSemana = Object.fromEntries(semanas.map((w) => [w.id, deBloque[w.bloque_id]]));
      // (lo programado por el coach: sin las semanas de FBE Esencial, que salen de las rutinas)
      const esencial = new Set(atletas.filter((a) => a.modalidad === 'por_su_cuenta').map((a) => a.id));
      const semProg = semanas.filter((w) => w.programacion === 'programada' && w.fecha_inicio >= desde && w.fecha_inicio <= hasta && !esencial.has(deSemana[w.id]));
      const [hechas, deProg, sesRev, chkRev, vidRev, tarRev, mensajes] = await Promise.all([
        sel('sesiones', { eq: { completada: true }, gte: { fecha_realizada: desde }, lte: { fecha_realizada: hasta }, cols: 'id,semana_id,fecha_realizada' }),
        semProg.length ? sel('sesiones', { in: { semana_id: semProg.map((w) => w.id) }, cols: 'id' }) : [],
        sel('sesiones', { gte: { revisada_en: t0 }, lte: { revisada_en: t1 }, cols: 'id,semana_id' }),
        sel('checkins', { gte: { revisado_en: t0 }, lte: { revisado_en: t1 }, cols: 'id,atleta_id' }),
        sel('archivos', { eq: { tipo: 'video_tecnica' }, gte: { revisado_en: t0 }, lte: { revisado_en: t1 }, cols: 'id,atleta_id' }),
        sel('tareas', { gte: { revisada_en: t0 }, lte: { revisada_en: t1 }, cols: 'id,atleta_id' }),
        sel('comentarios', { eq: { autor: 'coach' }, gte: { creado_en: t0 }, lte: { creado_en: t1 }, cols: 'id,atleta_id,eliminado_en' }),
      ]);
      const deEllos = (xs) => xs.filter((x) => mios.has(x.atleta_id)).length;
      const lasHechas = hechas.map((x) => ({ atleta_id: deSemana[x.semana_id] || null, fecha_realizada: x.fecha_realizada })).filter((x) => x.atleta_id);
      // Los récords: de quien entrenó ese año
      const records = [];
      const entrenaron = [...new Set(lasHechas.map((x) => x.atleta_id))];
      for (let i = 0; i < entrenaron.length; i += 4) {
        const trozo = await Promise.all(entrenaron.slice(i, i + 4).map((id) => api.historial(id).then((h) => eventosRecord(h).eventos).catch(() => [])));
        for (const ev of trozo) for (const e of ev) records.push({ fecha: e.fecha, ejercicio_id: e.ejercicio_id });
      }
      return resumenAnioCoach({
        atletas,
        hechas: lasHechas,
        programadas: { sesiones: deProg.length, semanas: semProg.length },
        revisadas: { sesiones: sesRev.filter((x) => mios.has(deSemana[x.semana_id])).length, checkins: deEllos(chkRev), videos: deEllos(vidRev), tareas: deEllos(tarRev) },
        records,
        mensajes: mensajes.filter((x) => mios.has(x.atleta_id) && !x.eliminado_en).length,
      }, anio, hoy);
    },
    // (v0.199) Preparar la semana que viene de varios a la vez, en borrador (lo mismo que «Preparar las siguientes» desde
    // su última semana; respeta los candados; no publica nada). → [{ atleta_id, estado: 'hecha'|'ya'|'sin_bloque'|'error', numero, error }]
    async prepararSiguienteVarios(ids, progresion = {}, hoy = hoyISO()) {
      const out = [];
      const siguiente = sumarDias(lunesDe(hoy), 7);
      for (const id of ids || []) {
        try {
          const candidatos = await b.select('bloques', { eq: { atleta_id: id, es_plantilla: false }, in: { estado: ['activo', 'ajustado', 'planificado'] } });
          const bl = bloqueActual(candidatos);
          if (!bl) { out.push({ atleta_id: id, estado: 'sin_bloque' }); continue; }
          const semanas = await b.select('semanas', { eq: { bloque_id: bl.id }, order: [['numero', 'asc']] });
          if (!semanas.length) { out.push({ atleta_id: id, estado: 'sin_bloque' }); continue; }
          if (semanas.some((w) => w.fecha_inicio && lunesDe(w.fecha_inicio) >= siguiente)) { out.push({ atleta_id: id, estado: 'ya' }); continue; }
          const origen = semanas[semanas.length - 1];
          const notas = await api.notasDeEjercicio(id).catch(() => ({}));
          const fijos = Object.entries(notas || {}).filter(([, x]) => x?.fijado).map(([k]) => k);
          const [nueva] = await api.prepararSemanas(origen.id, { n: 1, kg: progresion.kg ?? 'salto', rpe: progresion.rpe ?? 0, rir: 0, reps: progresion.reps ?? 0, fijos });
          out.push({ atleta_id: id, estado: 'hecha', numero: nueva?.numero ?? null });
        } catch (e) { out.push({ atleta_id: id, estado: 'error', error: e?.message || 'No se ha podido' }); }
      }
      return out;
    },
    // (v0.197) los avisos de patrón de cada atleta: energía baja varias semanas, la misma molestia que vuelve y sesiones
    // de semanas ya pasadas que se quedaron sin hacer. { atleta_id: [{ clave, nivel, texto }] }
    async patronesRevisar(ids, hoy = fechaMadrid()) {
      const { patronesAtleta } = await logicaRevisar();
      const xs = unicos(ids || []);
      if (!xs.length) return {};
      const desde = sumarDias(lunesDe(hoy), -28), esteLunes = lunesDe(hoy);
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const [cks, mols, bloques] = await Promise.all([
        sel('checkins', { in: { atleta_id: xs }, gte: { semana_inicio: desde }, cols: 'atleta_id,semana_inicio,energia,recuperacion' }),
        sel('molestias', { in: { atleta_id: xs }, gte: { semana_inicio: desde }, cols: 'atleta_id,semana_inicio,zona,intensidad' }),
        sel('bloques', { in: { atleta_id: xs }, eq: { es_plantilla: false }, cols: 'id,atleta_id' }),
      ]);
      const semanas = bloques.length ? (await sel('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, gte: { fecha_inicio: sumarDias(esteLunes, -21) }, cols: 'id,bloque_id,fecha_inicio,programacion' }))
        .filter((w) => w.programacion === 'programada' && w.fecha_inicio && lunesDe(w.fecha_inicio) < esteLunes) : [];
      const pend = semanas.length ? await sel('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, eq: { completada: false }, cols: 'id,semana_id,nombre,tipo' }) : [];
      const W = porId(semanas), BA = Object.fromEntries(bloques.map((x) => [x.id, x.atleta_id]));
      const C = agrupar(cks, 'atleta_id'), M = agrupar(mols, 'atleta_id');
      const S = {};
      for (const x of pend) { const w = W[x.semana_id]; const a = w && BA[w.bloque_id]; if (a) (S[a] ||= []).push({ nombre: x.nombre || 'Sesión', lunes: lunesDe(w.fecha_inicio) }); }
      return Object.fromEntries(xs.map((id) => [id, patronesAtleta({ checkins: C[id] || [], molestias: M[id] || [], saltadas: S[id] || [] })]));
    },
    // (v0.197) en su próxima sesión con ese ejercicio (sin hacer, de esta semana en adelante), sube o baja la carga.
    // Devuelve { sesion, semana, antes, despues } o null si no hay ninguna por delante
    async ajustarProxima(atletaId, ejercicioId, deltaKg, hoy = fechaMadrid()) {
      const bloques = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, cols: 'id' });
      if (!bloques.length) return null;
      const semanas = (await b.select('semanas', { in: { bloque_id: bloques.map((x) => x.id) }, cols: 'id,bloque_id,numero,fecha_inicio,programacion' }))
        .filter((w) => !w.fecha_inicio || lunesDe(w.fecha_inicio) >= lunesDe(hoy));
      if (!semanas.length) return null;
      const sesiones = await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, eq: { completada: false }, cols: 'id,semana_id,nombre,orden' });
      if (!sesiones.length) return null;
      const pautas = await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, eq: { ejercicio_id: ejercicioId } });
      if (!pautas.length) return null;
      const W = porId(semanas), SE = porId(sesiones);
      const clave = (p) => { const se = SE[p.sesion_id], w = W[se?.semana_id]; return [w?.fecha_inicio || '9999', w?.numero ?? 999, se?.orden ?? 999, p.orden ?? 999]; };
      const p = [...pautas].sort((a, z) => { const x = clave(a), y = clave(z); for (let i = 0; i < 4; i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; } return 0; })[0];
      const redondear = (v) => Math.max(0, Math.round(v * 4) / 4);
      let antes, despues;
      if (Array.isArray(p.series_detalle) && p.series_detalle.some((x) => Number(x.kg) > 0)) {
        antes = Math.max(...p.series_detalle.map((x) => Number(x.kg) || 0));
        await api.guardarDetalle(p.id, p.series_detalle.map((x) => (Number(x.kg) > 0 ? { ...x, kg: redondear(Number(x.kg) + deltaKg) } : x)));
        despues = redondear(antes + deltaKg);
      } else {
        let base = Number(p.carga_sugerida_kg) || null;
        if (base == null) {
          const ult = (await api.ultimasPorEjercicio(atletaId, [ejercicioId], null).catch(() => ({})))[ejercicioId];
          base = ult ? Math.max(0, ...ult.series.map((x) => Number(x.kg) || 0)) || null : null;
        }
        if (base == null) throw new Error('No sé con qué carga empezar: ponla a mano en su programa.');
        antes = base;
        despues = redondear(base + deltaKg);
        await b.update('sesion_ejercicios', { carga_sugerida_kg: despues }, { eq: { id: p.id } });
      }
      const se = SE[p.sesion_id];
      return { sesion: se?.nombre || 'Sesión', semana: W[se?.semana_id]?.numero ?? null, antes, despues };
    },

    // (v0.196) una nota para la revisión semanal de esta semana (se suma a la que haya)
    async notaParaRevision(atletaId, texto, hoy = fechaMadrid()) {
      const { notaConMas } = await logicaRevisar();
      const lunes = lunesDe(hoy);
      const [fila] = await b.select('revisiones_semanales', { eq: { atleta_id: atletaId, lunes } }).catch(() => []);
      return api.marcarRevision(atletaId, lunes, { nota: notaConMas(fila?.nota, texto) });
    },
    // (v0.196) tus tiempos en «Revisar», de todo (30 días): de que llega a que lo das por revisado (o lo contestas)
    // { sesiones, checkins, videos, mensajes, todo: { mediana, p90, n }, semana }
    async tiemposRevisar({ ahora = Date.now() } = {}) {
      const { tiemposDe } = await logicaRevisar();
      const desde = new Date(ahora - 30 * 864e5).toISOString();
      const lunes = new Date(`${lunesDe(hoyISO(new Date(ahora)))}T00:00:00`).toISOString();
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const [ses, cks, arcs, msgs] = await Promise.all([
        sel('sesiones', { gte: { revisada_en: desde }, cols: 'id,fecha_realizada,revisada_en' }),
        sel('checkins', { gte: { revisado_en: desde }, cols: 'id,creado_en,revisado_en' }),
        sel('archivos', { gte: { revisado_en: desde }, eq: { tipo: 'video_tecnica' }, cols: 'id,creado_en,revisado_en' }),
        sel('comentarios', { eq: { autor: 'atleta' }, gte: { leido_en: desde }, cols: 'id,creado_en,leido_en' }),
      ]);
      const P = {
        sesiones: ses.filter((x) => x.fecha_realizada).map((x) => ({ llega: x.fecha_realizada, hecho: x.revisada_en })),
        checkins: cks.filter((x) => x.creado_en).map((x) => ({ llega: x.creado_en, hecho: x.revisado_en })),
        videos: arcs.map((x) => ({ llega: x.creado_en, hecho: x.revisado_en })),
        mensajes: msgs.map((x) => ({ llega: x.creado_en, hecho: x.leido_en })),
      };
      const out = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, tiemposDe(v)]));
      out.todo = tiemposDe(Object.values(P).flat());
      out.semana = [...ses.map((x) => x.revisada_en), ...cks.map((x) => x.revisado_en), ...arcs.map((x) => x.revisado_en)].filter((x) => x && x >= lunes).length;
      return out;
    },
    // (v0.196) la foto de progreso anterior a esta, del mismo atleta (o null)
    async fotoAnterior(foto) {
      if (!foto?.atleta_id) return null;
      const filas = await b.select('archivos', { eq: { atleta_id: foto.atleta_id, tipo: 'foto_progreso' }, order: [['creado_en', 'desc']], limit: 12 }).catch(() => []);
      return filas.find((x) => x.id !== foto.id && x.creado_en < foto.creado_en) || null;
    },
    // (v0.195) Revisar: lo que has dado por revisado hoy (para devolverlo a pendiente si fue sin querer).
    // [{ tipo, id, atleta, titulo, revisado_en }], lo último primero
    async revisadosHoy(hoy = hoyISO(), dias = 1) {
      const desde = new Date(`${sumarDias(hoy, 1 - Math.max(1, dias))}T00:00:00`).toISOString();
      const sel = (t, o) => b.select(t, o).catch(() => []);
      const [ses, cks, arcs, tars, atletas] = await Promise.all([
        sel('sesiones', { gte: { revisada_en: desde }, cols: 'id,semana_id,nombre,fecha_realizada,revisada_en' }),
        sel('checkins', { gte: { revisado_en: desde }, cols: 'id,atleta_id,semana_inicio,revisado_en' }),
        sel('archivos', { gte: { revisado_en: desde }, cols: 'id,atleta_id,tipo,ejercicio_id,fecha,revisado_en' }).then((xs) => xs.filter((a) => a.tipo === 'video_tecnica' || a.tipo === 'foto_progreso')),
        sel('tareas', { gte: { revisada_en: desde }, cols: 'id,atleta_id,titulo,revisada_en' }),
        api.atletas().catch(() => []),
      ]);
      const A = porId(atletas);
      const W = ses.length ? porId(await sel('semanas', { in: { id: unicos(ses.map((x) => x.semana_id)) }, cols: 'id,bloque_id' })) : {};
      const BL = Object.keys(W).length ? porId(await sel('bloques', { in: { id: unicos(Object.values(W).map((w) => w.bloque_id)) }, cols: 'id,atleta_id' })) : {};
      const EJ = arcs.some((a) => a.ejercicio_id) ? porId(await sel('ejercicios', { in: { id: unicos(arcs.map((a) => a.ejercicio_id).filter(Boolean)) }, cols: 'id,nombre' })) : {};
      const out = [
        ...ses.map((x) => ({ tipo: 'sesion', id: x.id, atleta: A[BL[W[x.semana_id]?.bloque_id]?.atleta_id] || null, titulo: x.nombre || 'Sesión', revisado_en: x.revisada_en })),
        ...cks.map((x) => ({ tipo: 'checkin', id: x.id, atleta: A[x.atleta_id] || null, titulo: 'Check-in', revisado_en: x.revisado_en })),
        ...arcs.map((x) => ({ tipo: 'archivo', id: x.id, atleta: A[x.atleta_id] || null, titulo: x.tipo === 'foto_progreso' ? 'Foto de progreso' : EJ[x.ejercicio_id]?.nombre ? `Vídeo: ${EJ[x.ejercicio_id].nombre}` : 'Vídeo de técnica', revisado_en: x.revisado_en })),
        ...tars.map((x) => ({ tipo: 'tarea', id: x.id, atleta: A[x.atleta_id] || null, titulo: x.titulo ? `Tarea: ${x.titulo}` : 'Tarea', revisado_en: x.revisado_en || x.revisada_en })),
      ].filter((x) => x.atleta);
      // (v0.197) si ha leído lo último que le contestaste ahí (sesión, check-in o vídeo): true, false o null si no contestaste
      const col = { sesion: 'sesion_id', checkin: 'checkin_id', archivo: 'archivo_id' };
      const resp = await Promise.all(Object.entries(col).map(([t, c]) => {
        const ids = out.filter((x) => x.tipo === t).map((x) => x.id);
        return ids.length ? sel('comentarios', { in: { [c]: ids }, eq: { autor: 'coach' }, order: [['creado_en', 'desc']], cols: `${c},leido_en,eliminado_en` }) : [];
      }));
      const leido = {};
      Object.keys(col).forEach((t, i) => { for (const r of resp[i]) { const k = `${t}:${r[col[t]]}`; if (!(k in leido) && !r.eliminado_en) leido[k] = !!r.leido_en; } });
      for (const x of out) x.leido = leido[`${x.tipo}:${x.id}`] ?? null;
      return out.sort((a, z) => String(z.revisado_en || '').localeCompare(String(a.revisado_en || '')));
    },
    async guardarVozCoach(clave, audio, duracionMs = 0) {
      const tipo = String(audio?.type || '').split(';')[0];
      const ext = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/aac': 'aac' }[tipo];
      if (!ext) throw new Error('Este navegador graba en un formato que no se puede guardar');
      const ruta = `voces/${clave}-${(globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`)}.${ext}`;
      try { await b.storage.subir(ruta, audio, tipo, { bucket: 'voces-coach' }); } catch (e) {
        if (/bucket|not found|404/i.test(`${e?.message || ''} ${e?.statusCode || ''}`)) throw new Error('Para grabar tus frases falta ejecutar la migración 068 en Supabase (supabase/migraciones/068_voces_coach.sql).');
        // (071, revisión) con la 068 sola, Storage no deja subir las cuatro frases nuevas (su nombre no está en la política)
        if (/row-level security|violates row-level|403|unauthorized/i.test(`${e?.message || ''} ${e?.statusCode || ''}`) && FRASES_071.includes(clave)) throw new Error(AVISO_071);
        throw e;
      }
      let antes = null;
      try { antes = await b.rpc('voces_coach_guardar', { p_clave: clave, p_ruta: ruta, p_duracion_ms: Math.round(duracionMs) }); } catch (e) {
        // (revisión) si la respuesta se perdió pero la base sí la guardó, el audio nuevo se queda: solo se borra si la frase
        // no apunta a él (si no se puede comprobar, se deja: un audio de más no se oye; uno de menos deja la frase muda)
        const fila = await b.select('voces_coach', { eq: { clave } }).then((r) => r?.[0] || null, () => undefined);
        if (fila !== undefined && fila?.ruta !== ruta) await b.storage.borrar([ruta], 'voces-coach').catch(() => {});
        else if (fila?.ruta === ruta) return ruta;
        if (/voces_coach_guardar|schema cache|could not find|PGRST20[0-9]|42883/i.test(`${e?.message || ''} ${e?.code || ''}`)) throw new Error('Para grabar tus frases falta ejecutar la migración 068 en Supabase (supabase/migraciones/068_voces_coach.sql).');
        // (071) las cuatro frases nuevas, en una base que solo tiene la 068
        if (/voces_coach_valida|23514/i.test(`${e?.message || ''} ${e?.code || ''}`) && FRASES_071.includes(clave)) throw new Error(AVISO_071);
        throw e;
      }
      if (antes) await b.storage.borrar([antes], 'voces-coach').catch(() => {});
      return ruta;
    },
    async quitarVozCoach(clave) {
      const ruta = await b.rpc('voces_coach_quitar', { p_clave: clave });
      if (ruta) await b.storage.borrar([ruta], 'voces-coach').catch(() => {});
      return true;
    },
    // El coach la abre o la cierra (Cuenta → Comunidad)
    async abrirComunidad(activa) {
      const r = await b.update('comunidad_ajustes', { activa: !!activa }, { eq: { id: true } }).catch(falta027);
      if (!r?.length) throw new Error('No se ha podido cambiar: solo el coach puede abrir o cerrar la comunidad.');
      return { disponible: true, activa: !!r[0].activa };
    },
    // Darlo por resuelto. Si lo avisado ya no está, su foto (que la base guardaba para el coach) se borra
    async resolverReporte(r) {
      const id = typeof r === 'object' ? r.id : r;
      const fila = (await b.update('comunidad_reportes', { resuelto_en: new Date().toISOString() }, { eq: { id } }))[0] || null;
      let copias = [...new Set([fila?.copia_foto, ...(fila?.copia_fotos || [])].filter(Boolean))];
      // (v0.73, revisión) no la que guarda otro aviso abierto (dos avisos de un mismo momento: se borra al resolver el último)
      // (114) ni el de un comentario con foto que ya se ha borrado (su publicación sigue, pero la foto ya no la usa nadie)
      if (copias.length && (!fila.post_id || (fila.de_comentario && !fila.comentario_id))) {
        const abiertos = await b.select('comunidad_reportes', { nulo: ['resuelto_en'], cols: 'id,copia_foto,copia_fotos' }).catch(() => null);
        copias = abiertos ? copias.filter((r) => !abiertos.some((k) => k.id !== id && (k.copia_foto === r || (k.copia_fotos || []).includes(r)))) : [];
        if (copias.length) await b.storage.borrar(copias, 'comunidad').catch(() => {});
      }
      return fila;
    },
    // El coach saca a alguien de la comunidad (y no le deja volver) o le vuelve a admitir
    async expulsarDeComunidad(atletaId, bloquear = true) {
      return b.rpc('comunidad_expulsar', { p_atleta: atletaId, p_bloquear: !!bloquear });
    },
    async seriesCsv(atletaId) {
      return seriesACsv(await api.historial(atletaId));
    },
    // Copia de todo (coach): para guardarla tú una vez al mes, además de las copias de Supabase
    async copiaCompleta() {
      const out = { exportado_en: new Date().toISOString(), version: 2 };
      // (los cobros, si la base aún no tiene la migración 020, vacíos: la copia no se queda a medias)
      // Solo si la tabla no existe: cualquier otro fallo (un corte, un tiempo de espera) para la copia, para que
      // nunca parezca completa sin estarlo
      const noExiste = (e) => /schema cache|does not exist|no existe|PGRST205|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`);
      for (const t of TABLAS_COPIA) out[t] = await b.select(t, t === 'recetas' ? { pagina: 50 } : {}).catch((e) => { if (TABLAS_OPCIONALES.includes(t) && noExiste(e)) return []; throw e; });
      // (revisión) las tablas que solo se abren con funciones (las de la 050 y la 051): sin la 051, nada
      out.privado = await b.rpc('copia_privada', {}).catch((e) => { if (falta051(e)) return null; throw e; });
      return out;
    },
    // (v0.209, 087) Las migraciones que le faltan a la base, para avisar en Cuenta. Sin la 087 la base no lo puede decir:
    // falta al menos esa. null si no se sabe (sin red, o la cuenta aún no ha escrito su código de verificación)
    async migracionesPendientes() {
      try {
        return migracionesQueFaltan(await b.rpc('migracion_actual', {}));
      } catch (e) {
        const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''}`;
        if (/migracion_actual/.test(m) && /schema cache|does not exist|no existe|PGRST202|42883|function|funci\u00f3n/i.test(m)) return migracionesQueFaltan(null);
        return null;
      }
    },
    async actualizarAtleta(id, cambios) {
      // Fecha de contratación del servicio (v0.73): un día válido y no futuro (cuenta para los aniversarios)
      if ('fecha_alta' in cambios) {
        const v = String(cambios.fecha_alta || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T12:00:00Z`)) || v > fechaMadrid()) throw new Error('La fecha de contratación tiene que ser un día válido, hoy o antes');
      }
      // Días de entreno por semana (v0.53): de 1 a 7, o vacío / null para «Automático»
      if ('dias_semana' in cambios) {
        const v = diasSemanaValido(cambios.dias_semana);
        if (v == null && cambios.dias_semana != null && cambios.dias_semana !== '') throw new Error('Los días de entreno por semana van de 1 a 7 (o «Automático»)');
        cambios = { ...cambios, dias_semana: v };
      }
      return (await b.update('atletas', cambios, { eq: { id } }).catch(falta018).catch(falta022).catch(falta031).catch(falta056))[0];
    },
    // (alta, 097) El coach: el alta de cada uno de FBE Esencial (invitación, cuenta, avisos, cuestionario, visto bueno, plan
    // y primera sesión). Sin la 097: null.
    async esencialAltaEstado() {
      try { return await b.rpc('esencial_alta_estado', {}); } catch (e) { if (falta097(e)) return null; throw e; }
    },
    // ------------------------------------------------------------ FBE Esencial (migración 091)
    // Sin la 091: { falta091: true } (la app lo dice sin romperse)
    // El coach da de alta a quien va por su cuenta: la ficha (modalidad, nivel, servicio y el lunes en que empieza su tanda)
    // y su código de invitación. inicio: 'AAAA-MM-DD' (un lunes); nutricion: el nivel «Entrenamiento y nutrición».
    async crearAtletaEsencial({ nombre, email = null, nutricion = false, inicio = null }) {
      if (!String(nombre || '').trim()) throw new Error('Falta el nombre.');
      if (inicio && (!/^\d{4}-\d{2}-\d{2}$/.test(inicio) || lunesDe(inicio) !== inicio)) throw new Error('La fecha de inicio tiene que ser un lunes.');
      const atleta = await api.crearAtleta({ nombre: String(nombre).trim(), email: email ? String(email).trim() : null, nivel: 'novato', nutricion: !!nutricion,
        objetivo: nutricion ? 'FBE Esencial · Entrenamiento y nutrición' : 'FBE Esencial · Entrenamiento' });
      try {
        await b.update('atletas', { modalidad: 'por_su_cuenta', esencial_inicio: inicio || null }, { eq: { id: atleta.id } });
      } catch (e) {
        await b.delete('atletas', { eq: { id: atleta.id } }).catch(() => {});
        if (falta091(e)) return { falta091: true };
        throw e;
      }
      // (alta, 9) su código vale hasta una semana después de su lunes (las altas se hacen semanas antes)
      const dias = diasInvitacion({ esencial: true, inicio, hoy: fechaMadrid() });
      const codigo = await api.crearInvitacion(atleta.id, dias);
      return { atleta: { ...atleta, modalidad: 'por_su_cuenta', esencial_inicio: inicio || null }, codigo, caduca: sumarDias(fechaMadrid(), dias) };
    },
    // El coach confirma el visto bueno médico y, si ya tiene el cuestionario, le asigna su plan
    async esencialConfirmarVistoBueno(atletaId) {
      try {
        await b.update('atletas', { visto_bueno_en: new Date().toISOString() }, { eq: { id: atletaId } });
      } catch (e) { if (falta091(e)) return { falta091: true }; throw e; }
      return api.esencialAsignarPlan(atletaId).catch((e) => ({ error: e.message }));
    },
    // (098, el panel del coach) Las semanas de quienes van por su cuenta con algo elegido al cerrarlas desde ese lunes:
    // [{ atleta_id, nombre, numero, bloque, cierre, lunes, repetida }]
    async esencialCierres(desde) { return (await import('./api-esencial.js')).cierres(b, desde); },
    async esencialRutinas() { return (await import('./api-esencial.js')).rutinas(b); },
    async esencialPlantillaEnCatalogo(id, valor) { return (await import('./api-esencial.js')).plantillaEnCatalogo(b, id, valor); },
    // (piloto de FBE Esencial) La encuesta de las semanas 6 y 12: una tarea de texto a cada uno (030). Las que ya tienen,
    // por su título (la más reciente de cada atleta va primero).
    async encuestaEsencial(ids = [], titulos) {
      if (!ids.length) return [];
      return b.select('tareas', { in: { atleta_id: ids, titulo: [].concat(titulos) }, order: [['creada_en', 'desc']] }).catch(() => []);
    },
    async enviarEncuestaEsencial(ids = [], { titulo, detalle }) {
      const fecha = fechaMadrid();
      let n = 0;
      for (const id of ids) { await api.ponerTarea(id, { tipo: 'texto', titulo, detalle, fecha }); n++; }
      return n;
    },
    // Lo que tiene puesto este atleta (para que el coach vea de un vistazo cuánto le pide la app y lo mantenga sencillo)
    async funcionesAtleta(atletaId) {
      const [habitos, planes, preguntas, cuestionario, atleta] = await Promise.all([
        b.select('habitos', { eq: { atleta_id: atletaId, activo: true }, cols: 'id' }).catch(() => []),
        api.planesNutricion(atletaId).catch(() => []),
        api.preguntasCheckin(atletaId).catch(() => []),
        api.cuestionario(atletaId).catch(() => null),
        b.select('atletas', { eq: { id: atletaId } }).then((x) => x[0]).catch(() => null),
      ]);
      const hoy = hoyISO();
      return {
        habitos: habitos.length,
        nutricion: planVigente(planes, hoy)?.modo || null,
        conNutricion: atleta?.nutricion !== false,
        preguntas: preguntas.length,
        apartados: atleta?.checkin_apartados ?? null,
        cuestionario: cuestionario?.completado_en ? 'hecho' : cuestionario?.pedido_en ? 'pedido' : 'no',
      };
    },
    // ------------------------------------------------------------ coach: cobros (v0.24, solo el coach)
    async cobrosAtleta(atletaId) {
      const [acuerdo, pagos] = await Promise.all([
        b.select('cobros_atletas', { eq: { atleta_id: atletaId } }).then((x) => x[0] || null),
        b.select('pagos', { eq: { atleta_id: atletaId }, order: [['periodo_desde', 'desc']] }),
      ]).catch(falta020);
      return { acuerdo, pagos };
    },
    async guardarAcuerdoCobro(atletaId, campos) {
      const fila = { atleta_id: atletaId, servicio: campos.servicio?.trim() || null, precio_mes: campos.precio_mes ?? null, ciclo: campos.ciclo || 'mensual',
        desde: campos.desde || null, nota: campos.nota?.trim() || null, actualizado_en: new Date().toISOString() };
      return (await b.upsert('cobros_atletas', [fila], 'atleta_id').catch(falta020))[0];
    },
    async guardarPago(fila) {
      const limpio = {
        atleta_id: fila.atleta_id, periodo_desde: fila.periodo_desde, periodo_hasta: fila.periodo_hasta, importe: Number(fila.importe),
        estado: fila.estado || 'pendiente', fecha_pago: fila.estado === 'pagado' ? fila.fecha_pago || hoyISO() : null,
        metodo: fila.metodo || null, nota: fila.nota?.trim() || null,
      };
      if (fila.id) return (await b.update('pagos', limpio, { eq: { id: fila.id } }).catch(falta020))[0];
      return (await b.insert('pagos', [limpio]).catch(falta020))[0];
    },
    async marcarPagado(id, { fecha_pago = hoyISO(), metodo = null } = {}) {
      return (await b.update('pagos', { estado: 'pagado', fecha_pago, ...(metodo ? { metodo } : {}) }, { eq: { id } }))[0];
    },
    async borrarPago(id) {
      return b.delete('pagos', { eq: { id } });
    },
    // Todos los atletas de un vistazo (Cuenta → Cobros): cómo va cada uno y lo cobrado este mes
    async cobrosTodos(hoy = hoyISO()) {
      const [atletas, acuerdos, pagos] = await Promise.all([
        b.select('atletas', { cols: 'id,nombre,estado,perfil_id', order: [['nombre', 'asc']] }).then((xs) => xs.filter((a) => a.perfil_id == null || a.perfil_id !== uid())),
        b.select('cobros_atletas', {}),
        b.select('pagos', {}), // pocos: todos (una deuda vieja o un pago atrasado de hace un año también cuentan)
      ]).catch(falta020);
      const A = Object.fromEntries(acuerdos.map((x) => [x.atleta_id, x]));
      const P = agrupar(pagos, 'atleta_id');
      // Los de baja, solo si aún deben algo
      const filas = atletas.filter((a) => A[a.id] || P[a.id]?.length).map((a) => ({ atleta: a, acuerdo: A[a.id] || null, ...resumenCobros(P[a.id] || [], hoy) }))
        .filter((x) => x.atleta.estado !== 'baja' || x.debe > 0);
      return { filas, cobradoMes: cobradoEnMes(pagos, hoy.slice(0, 7)), cobradoMesAnterior: cobradoEnMes(pagos, sumarMeses(`${hoy.slice(0, 7)}-01`, -1).slice(0, 7)) };
    },
    async borrarNota(id) {
      return b.delete('notas_coach', { eq: { id } });
    },
    // Deja las semanas de un bloque seguidas desde la 1 (y, con fecha de inicio, una por semana desde ella)
    async renumerarSemanas(bloqueId) {
      const [bloque] = await b.select('bloques', { eq: { id: bloqueId } });
      const semanas = await b.select('semanas', { eq: { bloque_id: bloqueId }, order: [['numero', 'asc']] });
      for (const [i, w] of semanas.entries()) {
        const cambios = { numero: i + 1, ...(bloque?.fecha_inicio ? { fecha_inicio: sumarDias(bloque.fecha_inicio, 7 * i) } : {}) };
        if (cambios.numero !== w.numero || (cambios.fecha_inicio && cambios.fecha_inicio !== w.fecha_inicio)) await b.update('semanas', cambios, { eq: { id: w.id } });
      }
    },
    // Borrar una semana de un bloque: las de después suben un puesto (la 4 pasa a ser la 3) y una semana antes,
    // para que el bloque siga siendo seguido (antes, al borrar las 3 primeras, la que quedaba seguía siendo la «semana 4»)
    async borrarSemana(semanaId) {
      const [s] = await b.select('semanas', { eq: { id: semanaId } });
      await b.delete('semanas', { eq: { id: semanaId } });
      if (!s) return [];
      const despues = (await b.select('semanas', { eq: { bloque_id: s.bloque_id }, order: [['numero', 'asc']] })).filter((w) => w.numero > s.numero);
      const movidas = [];
      for (const w of despues) {
        const [x] = await b.update('semanas', { numero: w.numero - 1, ...(w.fecha_inicio ? { fecha_inicio: sumarDias(w.fecha_inicio, -7) } : {}) }, { eq: { id: w.id } });
        movidas.push(x);
      }
      return movidas;
    },

    // Variantes de material (v0.30): los ejercicios de los bloques en marcha o por empezar cuya variante nombra un
    // material distinto del ejercicio («Press militar sentado con mancuernas», variante «En máquina»). Uno por bloque,
    // ejercicio y variante (se repite en cada semana), con las propuestas de la biblioteca.
    async variantesPorRevisar() {
      const [bloques, atletas, biblioteca] = await Promise.all([
        b.select('bloques', { eq: { es_plantilla: false }, in: { estado: ['planificado', 'activo', 'ajustado'] } }),
        api.atletas(),
        api.biblioteca(),
      ]);
      const A = porId(atletas), E = porId(biblioteca);
      const vivos = bloques.filter((x) => A[x.atleta_id] && A[x.atleta_id].estado !== 'baja');
      if (!vivos.length) return [];
      // (pulido 3.3) solo las columnas que hacen falta: las pautas enteras de todos los bloques vivos eran 430 kB
      const semanas = await b.select('semanas', { in: { bloque_id: vivos.map((x) => x.id) }, cols: 'id,bloque_id' });
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, cols: 'id,semana_id,nombre' }) : [];
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, nonulo: ['variante'], cols: 'id,sesion_id,ejercicio_id,variante' }) : [];
      const S = porId(sesiones), W = porId(semanas), B = porId(vivos);
      const grupos = new Map();
      for (const p of pautas) {
        const ej = E[p.ejercicio_id];
        const r = ej && revisarVariante(ej, p.variante, biblioteca);
        if (!r) continue;
        const bloque = B[W[S[p.sesion_id]?.semana_id]?.bloque_id];
        if (!bloque) continue;
        const clave = `${bloque.id}|${ej.id}|${p.variante}`;
        if (!grupos.has(clave)) grupos.set(clave, { clave, atleta: A[bloque.atleta_id], bloque, ejercicio: ej, variante: p.variante, revision: r, pautas: 0, sesion: S[p.sesion_id]?.nombre || null });
        grupos.get(clave).pautas++;
      }
      return [...grupos.values()].sort((x, y) => x.atleta.nombre.localeCompare(y.atleta.nombre, 'es') || x.ejercicio.nombre.localeCompare(y.ejercicio.nombre, 'es'));
    },
    // Cambia en todo el bloque (todas las semanas) el ejercicio con esa variante: por el ejercicio que cuadra (lo ya
    // registrado pasa a él, que es el que se hizo) y la variante sin el material; o, sin ejercicio nuevo, quita la variante.
    async corregirVariante({ bloqueId, ejercicioId, variante, nuevoEjercicioId = null }) {
      // Un bloque cerrado es historia: no se le cambia nada de golpe
      const [bloque] = await b.select('bloques', { eq: { id: bloqueId }, cols: 'id,estado' });
      if (!bloque) throw new Error('No se encuentra el bloque.');
      if (['finalizado', 'cancelado'].includes(bloque.estado)) throw new Error('Ese bloque ya está cerrado: cámbialo a mano si hace falta.');
      const semanas = await b.select('semanas', { eq: { bloque_id: bloqueId }, cols: 'id' });
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, cols: 'id' }) : [];
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, eq: { ejercicio_id: ejercicioId, variante }, cols: 'id' }) : [];
      if (!pautas.length) return 0;
      const cambios = nuevoEjercicioId ? { ejercicio_id: nuevoEjercicioId, variante: varianteSinMaterial(variante) } : { variante: null };
      const ids = pautas.map((p) => p.id);
      await b.update('sesion_ejercicios', cambios, { in: { id: ids } });
      // Los vídeos de esas series pasan también al ejercicio nuevo (si no, en su diario saldrían con el viejo)
      if (nuevoEjercicioId) await b.update('archivos', { ejercicio_id: nuevoEjercicioId }, { in: { sesion_ejercicio_id: ids }, eq: { ejercicio_id: ejercicioId } }).catch(() => {});
      return pautas.length;
    },
    // (v0.218) al publicar a quien le va la carrera por calendario, sus carreras de esta semana, al día (si se acaba de
    // publicar el microciclo siguiente, las que aún no tenga)
    async publicarSemana(semanaId, publicar = true) {
      const r = (await b.update('semanas', { programacion: publicar ? 'programada' : 'en_programacion' }, { eq: { id: semanaId } }))[0];
      if (publicar && r?.bloque_id) {
        const [bl] = await b.select('bloques', { eq: { id: r.bloque_id }, cols: 'id,atleta_id,es_plantilla' }).catch(() => []);
        if (bl?.atleta_id && !bl.es_plantilla) await api.carreraAlDia(bl.atleta_id).catch(() => null);
      }
      return r;
    },
    // Una plantilla a varios atletas a la vez: un bloque (en borrador) para cada uno, uno detrás de otro
    async asignarPlantilla(plantillaId, atletaIds, fecha_inicio, alAvanzar = null) {
      const res = [];
      for (const atleta_id of atletaIds) {
        try { res.push({ atleta_id, ok: true, bloque: await api.copiarBloque(plantillaId, { atleta_id, fecha_inicio }) }); }
        catch (e) { res.push({ atleta_id, ok: false, error: e.message }); }
        alAvanzar?.(res.length);
      }
      return res;
    },
    async nuevoBloque(atletaId, { nombre, foco = null, objetivo = null, fecha_inicio, semanas = 4, sesionesPorSemana = 3 }) {
      fecha_inicio = fecha_inicio ? lunesDe(fecha_inicio) : null; // las semanas van de lunes a domingo
      const previos = await api.bloquesDe(atletaId);
      const numero = Math.max(0, ...previos.map((x) => x.numero || 0)) + 1;
      const [bloque] = await b.insert('bloques', [{ atleta_id: atletaId, numero, nombre, foco, objetivo, fecha_inicio, estado: 'planificado' }]);
      for (let i = 1; i <= semanas; i++) {
        const [s] = await b.insert('semanas', [{ bloque_id: bloque.id, numero: i, foco: focoSemana(foco), fecha_inicio: fecha_inicio ? sumarDias(fecha_inicio, (i - 1) * 7) : null, programacion: 'en_programacion' }]);
        if (i === 1) {
          await b.insert('sesiones', Array.from({ length: sesionesPorSemana }, (_, k) => ({ semana_id: s.id, orden: k + 1, nombre: `Día ${k + 1}` })));
        }
      }
      return bloque;
    },
    async nuevaPlantilla({ nombre, foco = null, semanas = 4, sesionesPorSemana = 3 }) {
      const [bloque] = await b.insert('bloques', [{ es_plantilla: true, atleta_id: null, nombre, foco, estado: 'planificado' }]);
      for (let i = 1; i <= semanas; i++) {
        const [s] = await b.insert('semanas', [{ bloque_id: bloque.id, numero: i, foco: focoSemana(foco), programacion: 'no_iniciada' }]);
        if (i === 1) await b.insert('sesiones', Array.from({ length: sesionesPorSemana }, (_, k) => ({ semana_id: s.id, orden: k + 1, nombre: `Día ${k + 1}` })));
      }
      return bloque;
    },
    async nuevaSemana(bloqueId) {
      const hermanas = await b.select('semanas', { eq: { bloque_id: bloqueId }, order: [['numero', 'desc']] });
      const [bloque] = await b.select('bloques', { eq: { id: bloqueId } });
      const ultima = hermanas[0];
      return (await b.insert('semanas', [{
        bloque_id: bloqueId, numero: (ultima?.numero || 0) + 1, foco: ultima?.foco ?? focoSemana(bloque.foco),
        fecha_inicio: ultima?.fecha_inicio ? sumarDias(ultima.fecha_inicio, 7) : bloque.fecha_inicio,
        programacion: bloque.es_plantilla ? 'no_iniciada' : 'en_programacion',
      }]))[0];
    },
    async nuevaSesion(semanaId) {
      const ss = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'desc']], limit: 1 });
      const orden = (ss[0]?.orden || 0) + 1;
      return (await b.insert('sesiones', [{ semana_id: semanaId, orden, nombre: `Día ${orden}` }]))[0];
    },
    async nuevaPauta(sesionId, ejercicioId, base = {}) {
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      return (await b.insert('sesion_ejercicios', [{
        sesion_id: sesionId, ejercicio_id: ejercicioId, orden: (ps[0]?.orden || 0) + 1,
        prioridad: 'media', series: 3, reps_min: 8, reps_max: 10, rir_objetivo: 2, descanso_seg: 120, ...base,
      }]))[0];
    },
    // Cambiar el lunes en que empieza un bloque mueve con él todas sus semanas
    async cambiarInicioBloque(bloqueId, fecha) {
      const lunes = fecha ? lunesDe(fecha) : null;
      const [bloque] = await b.update('bloques', { fecha_inicio: lunes }, { eq: { id: bloqueId } });
      if (lunes) {
        const semanas = await b.select('semanas', { eq: { bloque_id: bloqueId } });
        await Promise.all(semanas.map((w) => b.update('semanas', { fecha_inicio: sumarDias(lunes, (w.numero - 1) * 7) }, { eq: { id: w.id } })));
      }
      return bloque;
    },
    async activarBloque(bloqueId, atletaId) {
      const otros = await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, in: { estado: ['activo', 'ajustado'] } });
      for (const o of otros) if (o.id !== bloqueId) await b.update('bloques', { estado: 'finalizado' }, { eq: { id: o.id } });
      return (await b.update('bloques', { estado: 'activo' }, { eq: { id: bloqueId } }))[0];
    },
    // (v0.184) varios ejercicios de una vez, cada uno con sus valores de partida: [{ ejercicio_id, ...base }]
    async nuevasPautas(sesionId, lista = []) {
      if (!lista.length) return [];
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      const desde = ps[0]?.orden || 0;
      return b.insert('sesion_ejercicios', lista.slice(0, 20).map((x, i) => ({
        sesion_id: sesionId, orden: desde + i + 1, prioridad: 'media', series: 3, reps_min: 8, reps_max: 10, rir_objetivo: 2, descanso_seg: 120, ...x,
      })));
    },
    async ordenarSesiones(semanaId, ids = []) {
      const sesiones = await b.select('sesiones', { eq: { semana_id: semanaId }, order: [['orden', 'asc']] });
      const pos = Object.fromEntries(ids.map((id, k) => [id, k + 1]));
      sesiones.filter((x) => !(x.id in pos)).forEach((x, k) => { pos[x.id] = ids.length + k + 1; });
      // La base no deja dos sesiones de una semana con el mismo orden (unique (semana_id, orden)): las que cambian pasan
      // primero a un puesto de paso, lejos de los de verdad, y despues a su sitio, una a una
      const cambian = sesiones.filter((x) => x.orden !== pos[x.id]);
      const paso = Math.max(1000, ...sesiones.map((x) => x.orden || 0)) + 1;
      for (const [k, x] of cambian.entries()) await b.update('sesiones', { orden: paso + k }, { eq: { id: x.id } });
      for (const x of cambian) await b.update('sesiones', { orden: pos[x.id] }, { eq: { id: x.id } });
    },
    // (v0.184) el mismo ejercicio otra vez, justo debajo, con su prescripcion
    async duplicarPauta(pautaId) {
      const [p] = await b.select('sesion_ejercicios', { eq: { id: pautaId } });
      if (!p) return null;
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: p.sesion_id }, order: [['orden', 'asc']] });
      const fila = Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || c in p).map((c) => [c, p[c] ?? null]));
      const [copia] = await b.insert('sesion_ejercicios', [{ ...fila, sesion_id: p.sesion_id, orden: pautas.length + 1 }]);
      const ids = pautas.map((x) => x.id);
      ids.splice(ids.indexOf(pautaId) + 1, 0, copia.id);
      await api.ordenarPautas(p.sesion_id, ids);
      return copia;
    },
    // (v0.206) su ritmo: entrenos y duración media de las 4 últimas semanas frente a las 4 de antes
    async ritmoEntreno(atletaId, hoy = hoyISO()) {
      const [{ ritmoEntrenos }, entrenos] = await Promise.all([logicaActividad(), api.entrenamientos(atletaId)]);
      return ritmoEntrenos(entrenos, hoy);
    },
    // (v0.186) cuantos comentarios escribio el atleta en cada sesion: { sesionId: n }
    // (v0.205) las sesiones a las que ya le has escrito algo en su hilo (Registro: «Ya le has escrito»)
    async sesionesConTuyo(atletaId, ids = []) {
      if (!ids.length) return new Set();
      const filas = await b.select('comentarios', { eq: { atleta_id: atletaId, autor: 'coach' }, in: { sesion_id: ids }, cols: 'sesion_id,eliminado_en' }).catch(() => []);
      return new Set(filas.filter((c) => c.sesion_id && !c.eliminado_en).map((c) => c.sesion_id));
    },
    async comentariosDeSesiones(ids = []) {
      if (!ids.length) return {};
      const filas = await b.select('comentarios', { in: { sesion_id: ids }, eq: { autor: 'atleta' }, cols: 'sesion_id,eliminado_en' });
      const out = {};
      for (const c of filas) if (!c.eliminado_en && c.sesion_id) out[c.sesion_id] = (out[c.sesion_id] || 0) + 1;
      return out;
    },
    async guardarNotaDeEjercicio(atletaId, ejercicioId, { nota = '', fijado = false } = {}) {
      const texto = escribirNotaEjercicio(ejercicioId, { nota, fijado });
      const viejas = (await b.select('notas_coach', { eq: { atleta_id: atletaId } })).filter((n) => leerNotaEjercicio(n.texto)?.ejercicioId === String(ejercicioId));
      // primero la nueva y despues se quitan las viejas: si algo falla a medias, no se pierde lo que habia
      const nueva = texto ? (await b.insert('notas_coach', [{ atleta_id: atletaId, texto }]))[0] : null;
      for (const v of viejas) await b.delete('notas_coach', { eq: { id: v.id } });
      return nueva ? { id: nueva.id, ...leerNotaEjercicio(nueva.texto) } : null;
    },
    // (v0.186) las sesiones del programa de un atleta, para traer una al de otro: las de sus 4 ultimas semanas con
    // sesiones, de la mas nueva a la mas vieja. [{ numero, sesiones: [{ id, nombre, tipo, ejercicios, series }] }]
    async sesionesDeAtleta(atletaId) {
      const bloque = bloqueActual(await b.select('bloques', { eq: { atleta_id: atletaId, es_plantilla: false }, in: { estado: ['activo', 'ajustado', 'planificado'] } }));
      if (!bloque) return [];
      const semanas = await b.select('semanas', { eq: { bloque_id: bloque.id }, order: [['numero', 'desc']] });
      const sesiones = semanas.length ? await b.select('sesiones', { in: { semana_id: semanas.map((w) => w.id) }, order: [['orden', 'asc']] }) : [];
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'sesion_id,series' }) : [];
      return semanas.map((w) => ({ numero: w.numero, sesiones: sesiones.filter((x) => x.semana_id === w.id).map((x) => {
        const suyas = pautas.filter((p) => p.sesion_id === x.id);
        return { id: x.id, nombre: x.nombre, tipo: x.tipo, ejercicios: suyas.length, series: suyas.reduce((t, p) => t + (Number(p.series) || 0), 0) };
      }) })).filter((w) => w.sesiones.length).slice(0, 4);
    },
    // (v0.186) su mejor 1RM estimado en cada ejercicio, de todo su historial: { ejercicioId: kg }
    async mejoresRm(atletaId) {
      const out = {};
      for (const x of await api.historial(atletaId)) {
        const v = e1rm(x) || 0;
        if (v > 0 && x.ejercicio_id && v > (out[x.ejercicio_id] || 0)) out[x.ejercicio_id] = v;
      }
      return out;
    },
    // (v0.185) un ejercicio a otra sesion: lo mueve (con lo que el atleta tenga registrado en el) o lo copia, al final
    async moverPautaA(pautaId, sesionId) {
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      const [p] = await b.update('sesion_ejercicios', { sesion_id: sesionId, orden: (ps[0]?.orden || 0) + 1, superserie: null }, { eq: { id: pautaId } });
      return p;
    },
    async copiarPautaA(pautaId, sesionId) {
      const [p] = await b.select('sesion_ejercicios', { eq: { id: pautaId } });
      if (!p) return null;
      const ps = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'desc']], limit: 1 });
      const fila = Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || c in p).map((c) => [c, p[c] ?? null]));
      return (await b.insert('sesion_ejercicios', [{ ...fila, superserie: null, sesion_id: sesionId, orden: (ps[0]?.orden || 0) + 1 }]))[0];
    },
    // (v0.185) Sesiones guardadas: viven en una plantilla mas, «Sesiones guardadas» (una semana con una sesion por cada
    // una), asi que se editan en Plantillas como cualquier otra y no hace falta tabla nueva. Se crea al guardar la primera.
    async sesionesGuardadas() {
      const [bloque] = await b.select('bloques', { eq: { es_plantilla: true, nombre: NOMBRE_GUARDADAS }, limit: 1 });
      if (!bloque) return [];
      const [semana] = await b.select('semanas', { eq: { bloque_id: bloque.id }, order: [['numero', 'asc']], limit: 1 });
      if (!semana) return [];
      const sesiones = await b.select('sesiones', { eq: { semana_id: semana.id }, order: [['orden', 'asc']] });
      const pautas = sesiones.length ? await b.select('sesion_ejercicios', { in: { sesion_id: sesiones.map((x) => x.id) }, cols: 'sesion_id,series' }) : [];
      return sesiones.map((x) => ({ id: x.id, nombre: x.nombre, tipo: x.tipo, ejercicios: pautas.filter((p) => p.sesion_id === x.id).length, series: pautas.filter((p) => p.sesion_id === x.id).reduce((t, p) => t + (Number(p.series) || 0), 0) }));
    },
    async guardarSesion(sesionId, nombre = null) {
      let [bloque] = await b.select('bloques', { eq: { es_plantilla: true, nombre: NOMBRE_GUARDADAS }, limit: 1 });
      if (!bloque) [bloque] = await b.insert('bloques', [{ es_plantilla: true, atleta_id: null, nombre: NOMBRE_GUARDADAS, foco: null, estado: 'planificado' }]);
      let [semana] = await b.select('semanas', { eq: { bloque_id: bloque.id }, order: [['numero', 'asc']], limit: 1 });
      if (!semana) [semana] = await b.insert('semanas', [{ bloque_id: bloque.id, numero: 1, foco: null, programacion: 'no_iniciada' }]);
      const copia = await api.copiarSesion(sesionId, semana.id);
      const n = String(nombre || '').trim().slice(0, 80);
      if (copia && n && n !== copia.nombre) return (await b.update('sesiones', { nombre: n }, { eq: { id: copia.id } }))[0];
      return copia;
    },
    // (v0.184) deshacer «quitar un ejercicio»: vuelve a crearlo con su prescripcion (solo sus campos de siempre) en su sitio
    async restaurarPauta(fila, idsAntes = []) {
      const limpia = Object.fromEntries(CAMPOS_SE.filter((c) => c !== 'series_detalle' || fila[c] != null).map((c) => [c, fila[c] ?? null]));
      const [n] = await b.insert('sesion_ejercicios', [{ ...limpia, sesion_id: fila.sesion_id }]);
      const ids = idsAntes.filter((x) => x !== fila.id);
      ids.splice(Math.max(0, Math.min(ids.length, (fila.orden || 1) - 1)), 0, n.id);
      await api.ordenarPautas(fila.sesion_id, ids);
      return n;
    },
    async moverPauta(sesionId, pautaId, delta) {
      const pautas = await b.select('sesion_ejercicios', { eq: { sesion_id: sesionId }, order: [['orden', 'asc']] });
      const i = pautas.findIndex((p) => p.id === pautaId);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= pautas.length) return;
      [pautas[i], pautas[j]] = [pautas[j], pautas[i]];
      await Promise.all(pautas.map((p, k) => (p.orden !== k + 1 ? b.update('sesion_ejercicios', { orden: k + 1 }, { eq: { id: p.id } }) : null)));
    },
  };
}
