// (9/12/2026, nutricion, tanda 5: para el coach) Tres piezas del menu de un atleta visto por su coach, en su propio trozo:
//   - CalidadSemana: «La semana, de un vistazo» (verdura, fruta, legumbre, pescado y proteina por comida; solo cuenta);
//   - ContestarPlato: bajo la foto de un plato, una frase de un toque o la suya, que le llega por el chat;
//   - HojaMenuDeOtro: traer a este atleta el menu de la semana de otro, ajustado a sus kcal.
// La logica, en logica/calidad-dieta.js, logica/nutricion-equipo.js y logica/menu-de-otro.js.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Hoja, Icono, Avatar, Siluetas, ErrorCaja } from '../comunes.jsx';
import { NOMBRE_TOMA } from '../../logica/comidas.js';
import { hoyISO, fmtConDia, rangoSemana } from '../../logica/fechas.js';
import { fmtKcal } from '../../logica/nutricion.js';
import { calidadSemana, lineasCalidad } from '../../logica/calidad-dieta.js';
import { RESPUESTAS_PLATO, LARGO_RESPUESTA_PLATO, mensajeDePlato } from '../../logica/nutricion-equipo.js';
import { textoTraido } from '../../logica/menu-de-otro.js';

export function CalidadSemana({ entradas = [], recetas = [] }) {
  const lineas = lineasCalidad(calidadSemana(entradas, recetas));
  if (!lineas.length) return null;
  return (
    <section class="panel panel-pad pila-s calidad-semana" aria-label="La semana, de un vistazo" data-calidad="">
      <h3 class="etq" style={{ margin: 0 }}>La semana, de un vistazo</h3>
      <dl class="calidad-lista">
        {lineas.map((l) => <div key={l.clave} data-calidad-linea={l.clave}><dt>{l.titulo}</dt><dd class="num">{l.valor}</dd></div>)}
      </dl>
      <p class="mini terciario" style={{ margin: 0 }}>Cuenta lo que hay en su menú de esta semana, por los ingredientes de cada receta. No es una nota.</p>
    </section>
  );
}

export function ContestarPlato({ e, atletaId }) {
  const { api, aviso } = useApp();
  const [texto, setTexto] = useState('');
  const [enviado, setEnviado] = useState(null);
  const [ocupado, una] = useUnaVez();
  const enviar = (frase) => una(async () => {
    const t = mensajeDePlato(e, frase, { cuando: fmtConDia(e.fecha), toma: NOMBRE_TOMA[e.toma] || '' });
    if (!t) return;
    try {
      await api.enviarMensaje(atletaId, { texto: t, autor: 'coach', clienteId: globalThis.crypto?.randomUUID?.() || `plato-${Date.now()}` });
      setEnviado(t); setTexto(''); aviso('Enviado por el chat', 'ok');
    } catch (err) { aviso(err?.message || 'No se ha podido enviar', 'error'); }
  });
  return (
    <section class="pila-s contestar-plato" aria-label="Contestar a este plato" data-contestar-plato="">
      <h3 class="etq" style={{ margin: 0 }}>Contéstale</h3>
      <div class="alim-chips" role="group" aria-label="Respuestas de un toque">
        {RESPUESTAS_PLATO.map((r) => <button type="button" key={r} class="alim-chip compra-chip" data-respuesta-plato="" disabled={ocupado} onClick={() => enviar(r)}>{r}</button>)}
      </div>
      <form class="compra-anadir" onSubmit={(ev) => { ev.preventDefault(); enviar(texto); }}>
        <label class="sr" for={`plato-r-${e.id}`}>O escríbele tú</label>
        <input id={`plato-r-${e.id}`} class="entrada" type="text" maxLength={LARGO_RESPUESTA_PLATO} autocomplete="off" enterkeyhint="send" placeholder="O escríbele tú…" value={texto} onInput={(ev) => setTexto(ev.currentTarget.value)} />
        <button type="submit" class="btn" disabled={ocupado || !texto.trim()}><Icono n="enviar" /> Enviar</button>
      </form>
      {enviado ? <p class="mini secundario" data-plato-enviado="" role="status">Le ha llegado por el chat: «{enviado}»</p> : <p class="mini terciario">Le llega por el chat, diciendo de qué plato hablas.</p>}
    </section>
  );
}

export function HojaMenuDeOtro({ atletaId, lunes, alCerrar, alTraido }) {
  const entorno = useApp();
  const { api, backend, aviso } = entorno;
  const hoy = hoyISO();
  const datos = () => import('../../datos/menu-de-otro.js');
  const d = useCarga(() => Promise.all([api.atletas(), datos().then((m) => m.menusDeLaSemana(backend, lunes))])
    .then(([atletas, n]) => atletas.filter((a) => a.id !== atletaId && n[a.id] > 0).map((a) => ({ id: a.id, nombre: a.nombre, foto: a.foto || null, n: n[a.id] })).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'))), [atletaId, lunes]);
  const [elegido, setElegido] = useState(null);
  const previa = useCarga(() => (elegido ? datos().then((m) => m.prepararMenuDeOtro(entorno, { origenId: elegido.id, destinoId: atletaId, lunes, hoy })) : Promise.resolve(null)), [elegido?.id]);
  const [ocupado, una] = useUnaVez();
  const traer = () => una(async () => {
    try {
      const r = await datos().then((m) => m.traerMenuDeOtro(entorno, { origenId: elegido.id, destinoId: atletaId, lunes, hoy }));
      aviso(textoTraido(r.n, elegido.nombre.split(' ')[0], r.ajuste, fmtKcal), r.n ? 'ok' : undefined);
      alTraido?.(); alCerrar();
    } catch (e) { aviso(e?.message || 'No se ha podido traer', 'error'); }
  });
  const p = previa.datos;
  return (
    <Hoja titulo="Traer el menú de otro atleta" alCerrar={alCerrar}>
      <p class="peq secundario" style={{ margin: 0 }}>Semana del {rangoSemana(lunes)}. Monta el menú una vez y repártelo: llega ajustado a las kcal de su plan y solo rellena las comidas que tenga vacías.</p>
      {d.error ? <ErrorCaja error={d.error} reintentar={() => d.recargar(true)} /> : !d.datos ? <Siluetas forma="lista" n={3} texto="Mirando quién tiene menú esta semana" />
        : !d.datos.length ? <p class="peq secundario">Ningún otro atleta tiene menú esta semana.</p> : (
          <ul class="nutri-equipo" data-menu-de-otro="">
            {d.datos.map((a) => (
              <li key={a.id}>
                <button type="button" class="nutri-eq-fila" data-otro={a.id} aria-pressed={elegido?.id === a.id ? 'true' : 'false'} onClick={() => setElegido(elegido?.id === a.id ? null : a)}>
                  <Avatar nombre={a.nombre} foto={a.foto} />
                  <span class="pila-xs nutri-eq-datos"><strong>{a.nombre}</strong><span class="mini secundario num">{a.n === 1 ? '1 comida' : `${a.n} comidas`} esta semana</span></span>
                  <Icono n={elegido?.id === a.id ? 'hecho' : 'derecha'} />
                </button>
              </li>
            ))}
          </ul>
        )}
      {elegido && (
        <div class="panel panel-pad pila-s" data-otro-previa="" aria-live="polite">
          {previa.error ? <p class="peq">No se ha podido leer su menú. Prueba otra vez.</p> : !p ? <p class="peq secundario">Preparándolo…</p> : !p.filas.length ? <p class="peq">Nada que traer: este atleta ya tiene algo en todas las comidas que {elegido.nombre.split(' ')[0]} tiene en su menú.</p> : (
            <>
              <p class="peq num" style={{ margin: 0 }}>
                {p.filas.length === 1 ? 'Se trae 1 comida' : `Se traen ${p.filas.length} comidas`} del menú de {elegido.nombre.split(' ')[0]}
                {p.ajuste.fuera ? `, sin ajustar: sus kcal (${fmtKcal(p.ajuste.deKcal)}) y las de este atleta (${fmtKcal(p.ajuste.aKcal)}) son muy distintas.`
                  : p.ajuste.k !== 1 ? `, ajustadas de ${fmtKcal(p.ajuste.deKcal)} a ${fmtKcal(p.ajuste.aKcal)} kcal (×${String(p.ajuste.k).replace('.', ',')}).`
                  : p.ajuste.deKcal && p.ajuste.aKcal ? ', tal cual: sus planes tienen las mismas kcal.' : ', tal cual: alguno de los dos no cuenta kcal.'}
                {p.faltan.length > 0 && ` ${p.faltan.length === 1 ? 'Una receta que no tiene se añade' : `${p.faltan.length} recetas que no tiene se añaden`} a su recetario.`}
              </p>
              <span class="fila-envolver"><button type="button" class="btn btn-primario" disabled={ocupado} onClick={traer}>{ocupado ? 'Trayéndolo…' : 'Traerlo'}</button><button type="button" class="btn plano" disabled={ocupado} onClick={() => setElegido(null)}>Cancelar</button></span>
            </>
          )}
        </div>
      )}
    </Hoja>
  );
}
