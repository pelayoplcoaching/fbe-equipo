// Comidas (v0.26): lo que comparten el atleta y su coach. El recetario (sus recetas por toma, con su foto, sus
// macros ya ajustados a él, los ingredientes y la preparación) y el menú de la semana (lo que va a comer cada
// día, con los totales frente a su plan, copiar semanas y la lista de la compra). Sustituye a las bases de datos
// de Desayuno, Comida, Merienda y Cena y al «Planificador semanal» de Notion.
import { Imagen, hayImagen } from './Imagen.jsx';
import { imagenComida, imagenReceta } from '../logica/imagenes.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Reserva, useUnaVez, Icono, Hoja, Vacio, Paso, Siluetas, ErrorCaja, usePreferencia, copiar, Segmentos, usePorTramos, useApuntar, pistaHecha } from './comunes.jsx';
import { COLOR_MACRO, MacrosDia } from './NutricionComun.jsx';
import { NOMBRE_TOMA, TOMAS, CLAVES_TOMA, ordenarTomas, macrosDe, textoMacros, textoIngrediente, menuPorDia, totalesDia, diasDeSemana, valeParaDia, textoVariante, tomasDelDia, paraElDia, tomaDeLaHora, factorDeEntrada, kcalPorToma } from '../logica/comidas.js';
import { planVigente, objetivoDelDia, fmtKcal } from '../logica/nutricion.js';
import { hoyISO, lunesDe, sumarDias, fmtConDia, rangoSemana } from '../logica/fechas.js';
import { LETRAS_DIA } from '../logica/plan.js';
import { num } from '../logica/calculos.js';
import { HojaRellenar } from './RellenarSemana.jsx';
import { perezoso } from './perezoso.jsx';
import { hayPeticionDeRellenar } from './pedir-rellenar.js';
import { leerPreferencia, guardarPreferencia } from './preferencias.js';
import { macrosDia } from '../logica/diseno.js';
import { tardeDeTaper } from '../logica/compra.js';
import { Ilustracion, iluDeToma } from './Ilustraciones.jsx';
import { deslizarHecho } from './deslizar.js';
import { vibrar } from './hapticos.js';
import { HojaRecetaEquipo } from './RecetarioEquipo.jsx';

const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// La foto de una receta (o un hueco con el icono, si no tiene)
// (diseño, tanda 21) sin foto, la escena de su toma del día (Ilustraciones.jsx) en vez del icono del plato
import { usePlatos, BotonesPlato, HojaFotoPlato, HojaFuera, FotoDeEntrada, PautaFuera, MiniPlato } from './Platos.jsx';
import { parecidas, textoDiferencia } from '../logica/cambiamela.js';
import { frecuentesDe, textoVeces, filaRepetida, SEMANAS_FRECUENTES } from '../logica/menu-frecuentes.js';
import { MAX_PLATOS, normalPlato } from '../logica/mis-platos.js';
import { limpiarNoComo, llevaAlgo } from '../logica/recetario-equipo.js';
import { useFotoEquipo } from './fotos-equipo.js';
import { useFotoCasa } from './fotos-casa.js';
import { fechaAdmiteFoto } from '../logica/platos.js';
// (9/12/2026) La foto de una receta. Si tiene foto de la casa (ui/fotos-casa.js: la misma mesa y la misma luz en todo el
// recetario), esa; si no (o si no carga), la que tenía: la suya, el plato tipo o la escena de su toma. `sinCasa`: solo la
// suya (el coach, al editarla, ve la foto que subió)
export function FotoReceta({ receta, grande = false, src = null, toma = null, espera = false, sinCasa = false, tamanos = null }) {
  const casa = useFotoCasa(sinCasa ? null : receta?.nombre);
  const suya = <FotoSuya receta={receta} grande={grande} src={src} toma={toma} espera={espera} />;
  return casa && hayImagen(casa)
    ? <Imagen id={casa} clase={`receta-foto de-casa ${grande ? 'grande' : ''}`} tamanos={tamanos || (grande ? '(min-width: 640px) 560px, 92vw' : '104px')} alternativa={suya} />
    : suya;
}
// (10/12/2026, belleza) En el menú del día, la receta enseña su miniatura a la derecha: su foto de la casa o, si aún no la
// tiene, el plato tipo que se reconoce por su nombre. Sin ninguna de las dos, la fila se queda como estaba
function MiniCasa({ nombre }) {
  const casa = useFotoCasa(nombre);
  const plato = imagenReceta(nombre);
  const tipo = plato && hayImagen(plato) ? <Imagen id={plato} clase="entrada-mini-casa" tamanos="44px" /> : null;
  return casa && hayImagen(casa) ? <Imagen id={casa} clase="entrada-mini-casa" tamanos="44px" alternativa={tipo} /> : tipo;
}
// Para el coach, al editar una receta que lleva foto de la casa: cuál se ve en el recetario
export function AvisoFotoCasa({ nombre }) {
  return useFotoCasa(nombre) ? <p class="mini terciario" data-foto-casa="">Esta receta lleva foto de la casa: es la que se ve en el recetario y en el menú, en lugar de la que subas aquí.</p> : null;
}
function FotoSuya({ receta, grande = false, src = null, toma = null, espera = false }) {
  const foto = src || (grande ? receta?.foto || receta?.foto_mini : receta?.foto_mini);
  if (foto) return <img class={`receta-foto ${grande ? 'grande' : ''}`} src={foto} alt="" loading="lazy" decoding="async" />;
  // (9/12/2026) su foto está en camino (el recetario del equipo las pide por partes): un hueco neutro, no el dibujo, para que
  // la lista no mezcle dibujos y fotos mientras cargan
  if (espera) return <span class={`receta-foto vacia espera ${grande ? 'grande' : ''}`} aria-hidden="true" />;
  // (imágenes, tanda 11) sin foto, el plato tipo que se reconoce por su nombre; si no se reconoce, la escena de su toma
  const escena = <span class={`receta-foto vacia ${grande ? 'grande' : ''} toma-${toma || 'sin'}`} aria-hidden="true"><Ilustracion n={iluDeToma(toma)} clase="receta-escena" /></span>;
  const plato = imagenReceta(receta?.nombre);
  return plato && hayImagen(plato)
    ? <Imagen id={plato} clase={`receta-foto plato-tipo ${grande ? 'grande' : ''}`} tamanos={grande ? '(min-width: 640px) 560px, 92vw' : '104px'} alternativa={escena} />
    : escena;
}

// Una receta del recetario, en tarjeta: foto, nombre y sus macros (ya con el factor del atleta)
export function TarjetaReceta({ a, alAbrir, mostrarFactor = false, opcional = null }) {
  const r = a.receta;
  const m = macrosDe(r, a.factor);
  return (
    <button type="button" class="tarjeta-receta" onClick={() => alAbrir(a)}>
      <FotoReceta receta={r} toma={a.toma} />
      <span class="pila-xs tarjeta-receta-texto">
        <span class="nombre">{a.favorita && <Icono n="estrella" class="favorita" titulo="Favorita" />}{r.nombre}</span>
        {/* (belleza 186 y B99) la proteína, en su pastilla (y fuera de la línea de macros, para no decirla dos veces) */}
        <span class="mini secundario num">{(m?.proteina_g != null ? textoMacros({ ...m, proteina_g: null }, true) : textoMacros(m, true)) || (m?.proteina_g != null ? '' : 'Sin macros')}</span>
        <span class="fila-chips">
          {m?.proteina_g != null && <span class="chip amb-prot num"><b>{num(m.proteina_g, 0)} g</b>prot.</span>}
          {mostrarFactor && Number(a.factor) !== 1 && <span class="chip morado num">×{num(a.factor, 2)}</span>}
          {textoVariante(a.variante, opcional) && <span class="chip">{textoVariante(a.variante, opcional)}</span>}
          {r.minutos ? <span class="chip"><Icono n="reloj" />{r.minutos} min</span> : null}
          {a.cambio_pedido_en && <span class="chip aviso">Pide cambio</span>}
        </span>
      </span>
    </button>
  );
}

// El recetario de un atleta, por toma (sus comidas del día y las tomas en las que tenga recetas)
export function VistaRecetario({ recetario, alAbrir, esCoach = false, vacio = null }) {
  // (FBE Esencial) a quien va por su cuenta nadie le pone recetas
  const suyo = useApp()?.atleta?.modalidad === 'por_su_cuenta';
  const op = recetario.opcional;
  // Con una comida opcional y recetas para cada tipo de día, se puede ver solo lo de un tipo de día (v0.27)
  const conVariantes = !!op && recetario.asignaciones.some((a) => a.variante);
  const [tipo, setTipo] = usePreferencia(`fbe-recetario-dia-${esCoach ? 'coach' : 'atleta'}`, 'todos');
  const filtro = conVariantes && tipo !== 'todos' ? tipo : null;
  const tomas = tomasDelDia(ordenarTomas([...recetario.tomas, ...recetario.conRecetas]), op, filtro === 'sin');
  // (ilustraciones vivas) la comida que toca por la hora: su cabecera lo dice y su ilustración se acerca despacio
  const ahora = esCoach ? null : tomaDeLaHora(new Date().getHours(), tomas);
  if (!recetario.asignaciones.length) return vacio;
  return (
    <div class="pila">
      {conVariantes && (
        <Segmentos etiqueta="Qué días" clase="segmentos-dia" valor={filtro || 'todos'} alCambiar={(v) => setTipo(v || 'todos')}
          opciones={[['todos', 'Todas'], ['con', `Con ${NOMBRE_TOMA[op].toLowerCase()}`], ['sin', `Sin ${NOMBRE_TOMA[op].toLowerCase()}`]]} />
      )}
      {tomas.map((t) => {
        // (el atleta sin comida opcional no ve las versiones «sin» que hayan quedado; tú sí, para corregirlas)
        const xs = filtro ? paraElDia(recetario.porToma[t] || [], filtro === 'sin') : !op && !esCoach ? paraElDia(recetario.porToma[t] || [], false) : recetario.porToma[t] || [];
        return (
          <section class="seccion" key={t} aria-labelledby={`toma-${t}`}>
            {/* (imágenes) con ilustración de su comida, la cabecera ilustrada; si no, el título de siempre */}
            {hayImagen(imagenComida(t)) ? (
              <div class={`cab-ilu toma-ilu${t === ahora ? ' ahora' : ''}`}>
                <div class="cab-ilu-texto"><h2 id={`toma-${t}`}>{NOMBRE_TOMA[t]}</h2><span>{t === ahora ? 'Ahora · ' : ''}{xs.length === 1 ? '1 opción' : `${xs.length} opciones`}{!recetario.tomas.includes(t) ? ' · no está entre sus comidas' : ''}</span></div>
                <Imagen key={t} id={imagenComida(t)} clase="cab-ilu-img" tamanos="10rem" />
              </div>
            ) : <div class="seccion-cab"><h2 id={`toma-${t}`}>{NOMBRE_TOMA[t]}</h2><span class="mini terciario">{xs.length === 1 ? '1 opción' : `${xs.length} opciones`}{!recetario.tomas.includes(t) ? ' · no está entre sus comidas' : ''}</span></div>}
            {xs.length ? (
              <RejillaRecetas xs={xs} toma={t} filtro={filtro} alAbrir={alAbrir} esCoach={esCoach} opcional={op} />
            ) : <p class="peq terciario">{esCoach ? 'Sin recetas para esta comida.' : suyo ? `Aún no tienes recetas para ${NOMBRE_TOMA[t].toLowerCase()}.` : `Tu coach aún no te ha puesto opciones para ${NOMBRE_TOMA[t].toLowerCase()}.`}</p>}
          </section>
        );
      })}
    </div>
  );
}

// Las opciones de una comida, por tramos (pulido 3.6): las primeras y, al bajar, las demás (hay comidas con casi 50)
function RejillaRecetas({ xs, toma, filtro, alAbrir, esCoach, opcional }) {
  const tramos = usePorTramos(xs.length, { tramo: 12, reinicio: filtro || '', clave: `recetario-${esCoach ? 'coach' : 'atleta'}-${toma}`, nombre: 'opciones más' });
  return (
    <>
      <div class="rejilla-recetas">{xs.slice(0, tramos.hasta).map((a) => <TarjetaReceta key={a.id} a={a} alAbrir={alAbrir} mostrarFactor={esCoach} opcional={opcional} />)}</div>
      {tramos.mas}
    </>
  );
}

// Una receta entera: foto, macros, ingredientes (para las raciones que elijas) y preparación. El atleta la puede
// añadir al menú, marcarla como favorita o pedir que se la cambien.
export function HojaReceta({ a, esCoach = false, opcional = null, alCerrar, alCambiar, alAnadir = null }) {
  const { api, aviso } = useApp();
  const completa = useCarga(() => api.receta(a.receta.id).catch(() => null), [a.receta.id]);
  const r = completa.datos || a.receta;
  const [raciones, setRaciones] = useState(1);
  const [pedir, setPedir] = useState(false);
  const [nota, setNota] = useState(a.cambio_nota || '');
  const [ocupado, una] = useUnaVez();
  const escala = Number(a.factor || 1) * Number(raciones || 1) / Number(r.raciones || 1);
  const m = macrosDe(r, a.factor, raciones);
  const hacer = (fn, texto) => una(async () => { try { await fn(); aviso(texto); alCambiar?.(); } catch (e) { aviso(e.message, 'error'); } });
  return (
    <Hoja titulo={r.nombre} alCerrar={alCerrar} ancho>
      <div class="pila receta-detalle">
        <FotoReceta receta={r} grande toma={a.toma} />
        <div class="fila-chips">
          <span class="chip morado">{NOMBRE_TOMA[a.toma]}</span>
          {textoVariante(a.variante, opcional) && <span class="chip morado">{textoVariante(a.variante, opcional)}</span>}
          {r.minutos ? <span class="chip"><Icono n="reloj" />{r.minutos} min</span> : null}
          {(r.etiquetas || []).map((e) => <span class="chip" key={e}>{e}</span>)}
          {esCoach && Number(a.factor) !== 1 && <span class="chip morado num">×{num(a.factor, 2)} las cantidades</span>}
        </div>
        {a.nota && <div class="nota-coach"><Icono n="mensaje" /><div><strong>{esCoach ? 'Tu nota: ' : 'Tu coach: '}</strong>{a.nota}</div></div>}
        <div class="panel panel-pad pila-s">
          <div class="separa">
            <span class="peq">{raciones === 1 ? 'Una ración' : `${num(raciones, 2)} raciones`}</span>
            <div style="max-width:150px"><Paso valor={raciones} paso={0.5} min={0.5} max={10} dec={2} etiqueta="raciones" alCambiar={(v) => v && setRaciones(v)} /></div>
          </div>
          <div class="cifras-receta num" aria-label={textoMacros(m)}>
            <span><b>{m.kcal == null ? '—' : num(m.kcal, 0)}</b><span class="mini terciario">kcal</span></span>
            <span style={{ '--c': COLOR_MACRO.proteina }}><b>{m.proteina_g == null ? '—' : num(m.proteina_g, 0)}</b><span class="mini terciario">g prot.</span></span>
            <span style={{ '--c': COLOR_MACRO.carbos }}><b>{m.carbos_g == null ? '—' : num(m.carbos_g, 0)}</b><span class="mini terciario">g hidr.</span></span>
            <span style={{ '--c': COLOR_MACRO.grasa }}><b>{m.grasa_g == null ? '—' : num(m.grasa_g, 0)}</b><span class="mini terciario">g grasa</span></span>
          </div>
        </div>
        {(r.ingredientes || []).length > 0 && (
          <section class="pila-s">
            <h3 class="etq">Ingredientes</h3>
            <ul class="ingredientes">{r.ingredientes.map((i, k) => <li key={k}>{textoIngrediente(i, escala)}</li>)}</ul>
          </section>
        )}
        {r.preparacion && (
          <section class="pila-s">
            <h3 class="etq">Preparación</h3>
            <div class="pautas">{r.preparacion.split('\n').filter((l) => l.trim()).map((l, k) => <p key={k}>{l}</p>)}</div>
          </section>
        )}
        {!esCoach && (
          <div class="pila-s">
            {alAnadir && <button class="btn btn-primario btn-grande" onClick={() => alAnadir(a, raciones)}><Icono n="calendario" /> Añadir a tu menú</button>}
            <div class="fila-envolver">
              <button class="btn" aria-pressed={a.favorita ? 'true' : 'false'} disabled={ocupado} onClick={() => hacer(() => api.recetaFavorita(a.id, !a.favorita), a.favorita ? 'Ya no es favorita' : 'Favorita')}>
                <Icono n="estrella" class={a.favorita ? 'favorita' : ''} /> {a.favorita ? 'Favorita' : 'Marcar favorita'}
              </button>
              {a.cambio_pedido_en
                ? <button class="btn plano" disabled={ocupado} onClick={() => hacer(() => api.pedirCambioReceta(a.id, false), 'Petición retirada')}>Retirar la petición de cambio</button>
                : !pedir && <button class="btn plano" onClick={() => setPedir(true)}><Icono n="intercambiar" /> Pedir un cambio</button>}
            </div>
            {a.cambio_pedido_en && <p class="mini terciario">Has pedido a tu coach que te la cambie{a.cambio_nota ? `: «${a.cambio_nota}»` : ''}.</p>}
            {pedir && !a.cambio_pedido_en && (
              <form class="pila-s" onSubmit={(e) => { e.preventDefault(); hacer(() => api.pedirCambioReceta(a.id, nota), 'Se lo hemos dicho a tu coach').then(() => setPedir(false)); }}>
                <label class="peq" for="cambio-nota">¿Qué le cambiarías? <span class="terciario">(opcional)</span></label>
                <input id="cambio-nota" class="entrada" maxLength={300} value={nota} onInput={(e) => setNota(e.currentTarget.value)} placeholder="No me gusta el atún, me sobra cantidad…" />
                <span class="fila-envolver"><button class="btn btn-primario" disabled={ocupado}>Pedir el cambio</button><button type="button" class="btn plano" onClick={() => setPedir(false)}>Cancelar</button></span>
              </form>
            )}
          </div>
        )}
      </div>
    </Hoja>
  );
}

// Elegir un día de una semana y una toma (para añadir una receta al menú desde el recetario)
// ajustar(toma): el factor a su medida para otra comida (las del equipo ajustadas al atleta)
export function HojaElegirDia({ a, raciones = 1, tomas, ajustar = null, alCerrar, alGuardado }) {
  const { api, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const [lunes, setLunes] = useState(lunesDe(hoy));
  const [dia, setDia] = useState(hoy);
  const [toma, setToma] = useState(tomas.includes(a.toma) ? a.toma : tomas[0]);
  const [ocupado, una] = useUnaVez();
  const guardar = () => una(async () => {
    try {
      await api.apuntarMenu(atleta.id, { fecha: dia, toma, asignacion: ajustar ? { ...a, factor: ajustar(toma) ?? a.factor } : a, raciones });
      aviso(`Añadida al ${fmtConDia(dia)}`); alGuardado?.(); alCerrar();
    } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <Hoja titulo="Añadir a tu menú" alCerrar={alCerrar}>
      <p class="peq"><strong>{a.receta.nombre}</strong>{raciones !== 1 ? `, ${num(raciones, 2)} raciones` : ''}</p>
      <NavSemana lunes={lunes} setLunes={(l) => { setLunes(l); setDia(l === lunesDe(hoy) ? hoy : l); }} />
      <DiasSemana lunes={lunes} dia={dia} setDia={setDia} />
      <div class="campo"><label for="elegir-toma">Comida</label>
        <select id="elegir-toma" class="selector" value={toma} onChange={(e) => setToma(e.currentTarget.value)}>
          {ordenarTomas([...tomas, a.toma]).map((t) => <option key={t} value={t}>{NOMBRE_TOMA[t]}</option>)}
        </select>
      </div>
      <button class="btn btn-primario btn-grande" disabled={ocupado} onClick={guardar}>Añadir el {fmtConDia(dia)}</button>
    </Hoja>
  );
}

function NavSemana({ lunes, setLunes }) {
  const actual = lunesDe(hoyISO());
  return (
    <div class="nav-semana">
      <button type="button" class="btn btn-icono plano" aria-label="Semana anterior" onClick={() => setLunes(sumarDias(lunes, -7))}><Icono n="atras" /></button>
      <span class="peq"><strong>{lunes === actual ? 'Esta semana' : lunes === sumarDias(actual, 7) ? 'La semana que viene' : lunes === sumarDias(actual, -7) ? 'La semana pasada' : 'Semana'}</strong> <span class="terciario">{rangoSemana(lunes)}</span></span>
      <button type="button" class="btn btn-icono plano" aria-label="Semana siguiente" onClick={() => setLunes(sumarDias(lunes, 7))}><Icono n="derecha" /></button>
    </div>
  );
}

function DiasSemana({ lunes, dia, setDia, conDatos = null, cae = false }) {
  const hoy = hoyISO();
  return (
    <div class={`semana-habito dias-menu${cae ? ' kd-rellena' : ''}`} role="group" aria-label="Día">
      {diasDeSemana(lunes).map((iso, i) => (
        <button key={iso} type="button" aria-pressed={iso === dia ? 'true' : 'false'} onClick={() => setDia(iso)} class={`${conDatos?.(iso) ? 'cumple' : ''} ${iso === hoy ? 'hoy' : ''}`} style={{ '--c': 'var(--morado)', '--kd-i': i }} aria-label={`${fmtConDia(iso)}${conDatos?.(iso) ? ', con comidas' : ''}`}>
          <span aria-hidden="true" data-l={LETRAS_DIA[i]} />
          <span class="punto-dia num" aria-hidden="true">{iso.slice(8).replace(/^0/, '')}</span>
        </button>
      ))}
    </div>
  );
}

// (belleza 577) La barra de kcal se abre: al tocarla, unos cortes la parten en las comidas del día (en su orden) y debajo
// sale cada una con sus kcal. Otro toque la recoge. Nada se mueve: los cortes y la lista están o no están.
function BarraPorTomas({ barra, escala, texto, tramos }) {
  const [abierta, setAbierta] = useState(false);
  let suma = 0;
  const cortes = tramos.slice(0, -1).map((x) => { suma += x.kcal; return Math.min(100, (suma / escala) * 100); });
  return (
    <>
      <button type="button" class="kd-barra" aria-expanded={abierta ? 'true' : 'false'} aria-label={`${texto}. Ver por comidas`} onClick={() => { vibrar('elegir'); setAbierta((x) => !x); }}>
        {barra}
        {abierta && cortes.map((c, i) => <i key={i} class="kd-corte" style={{ left: `${c}%` }} />)}
      </button>
      {abierta && (
        <ol class="kd-tomas">
          {tramos.map((x) => <li key={x.toma}><span>{NOMBRE_TOMA[x.toma]}</span><b class="num">{fmtKcal(x.kcal)}</b></li>)}
        </ol>
      )}
    </>
  );
}

// Lo apuntado frente al objetivo del día (si su plan tiene cifras); sin plan, solo los totales
function TotalesDia({ entradas, plan, porToma = null }) {
  const t = totalesDia(entradas);
  const obj = objetivoDelDia(plan, true);
  // (10/12/2026, belleza) los totales del día, plegados en una línea (lo que lleva el menú frente a su plan); al tocarla, la
  // barra y los medidores de siempre. Se recuerda cómo lo dejó, en este navegador
  const [abierto, setAbierto] = useState(() => leerPreferencia('fbe-menu-totales', 0) === 1);
  if (!t.total) return null;
  if (!t.conDatos) return <p class="mini terciario">Sin kcal apuntadas en las comidas de este día.</p>;
  if (!obj) return <p class="peq secundario num">En el menú: {textoMacros(t)}</p>;
  const m = macrosDia(t, obj);
  const alternar = () => { const v = !abierto; setAbierto(v); guardarPreferencia('fbe-menu-totales', v ? 1 : 0); };
  return (
    <div class="pila-xs totales-menu">
      {m && (
        <button type="button" class="totales-linea" data-totales-ver="" aria-expanded={abierto ? 'true' : 'false'} aria-controls={abierto ? 'totales-dia' : undefined} onClick={alternar}>
          <span class="totales-textos">
            <span class="totales-kcal num"><b>{fmtKcal(m.kcal.valor)}</b> de {fmtKcal(m.kcal.objetivo)} kcal</span>
            <span class="totales-macros mini num">{m.macros.map((x) => `${x.nombre[0]} ${x.valor == null ? '—' : Math.round(x.valor)}`).join(' · ')}</span>
          </span>
          <Icono n={abierto ? 'arriba' : 'abajo'} />
        </button>
      )}
      {(abierto || !m) && (
        <div id="totales-dia" class="pila-xs">
          {/* v0.50: el mismo día que en Hoy: la barra de kcal y los anillos de macros */}
          <MacrosDia reg={t} obj={obj} titulo="En el menú de este día" gira
            envolver={porToma && porToma.length > 1 ? (barra, m) => <BarraPorTomas barra={barra} tramos={porToma} {...m} /> : null} />
          {plan?.kcal_descanso != null && <span class="mini terciario">Objetivo de día de entreno; los de descanso, {fmtKcal(plan.kcal_descanso)} kcal.</span>}
        </div>
      )}
      {t.conDatos < t.total && <span class="mini terciario">{t.total - t.conDatos === 1 ? 'Una comida' : `${t.total - t.conDatos} comidas`} sin kcal no cuentan.</span>}
    </div>
  );
}

// El menú de la semana: los días, cada toma con lo que va a comer, los totales frente a su plan, añadir desde su
// recetario o escribiendo, marcar lo comido, copiar semanas, vaciar y la lista de la compra.
// (9/12/2026, tanda 4) Desde Hoy, «Proponme la semana»: se deja dicho y Comidas abre «Rellenar la semana» al llegar

export function MenuSemana({ atletaId, recetario, planes = [], esCoach = false, alCambiarComidas = null }) {
  const { api, backend, aviso, atleta: yo } = useApp();
  // (10/12/2026, tus platos) lo que come a menudo y no es una receta, guardado con sus cifras (null: esta base no los tiene)
  const platos = useCarga(() => import('../datos/api-platos.js').then((m) => m.misPlatos(backend, atletaId)).catch(() => null), [atletaId], { recuerdo: `mis-platos:${atletaId}` });
  const susPlatos = platos.datos || [];
  const hayPlatos = Array.isArray(platos.datos);
  const recargarPlatos = () => platos.recargar(true);
  const hoy = hoyISO();
  const [lunes, setLunes] = useState(lunesDe(hoy));
  const [dia, setDia] = useState(hoy);
  // (pulido 2.3) al volver a Comidas, el menú ya cargado sale al momento (y se pone al día por detrás)
  const menu = useCarga(() => api.menuSemana(atletaId, lunes), [atletaId, lunes], { recuerdo: `menu:${atletaId}:${lunes}` });
  const op = recetario.opcional;
  const diasSin = useCarga(() => (op ? api.diasSin(atletaId, lunes) : Promise.resolve([])), [atletaId, lunes, op], { recuerdo: `dias-sin:${atletaId}:${lunes}:${op || ''}` });
  const [hoja, setHoja] = useState(null); // 'rellenar' | { tipo: 'anadir', toma } | { tipo: 'entrada', e } | { tipo: 'foto', toma, entrada } | { tipo: 'fuera', toma } | 'compra' | 'copiar' | 'receta'
  const menuListo = !!menu.datos;
  useEffect(() => { if (menuListo && !esCoach && hayPeticionDeRellenar()) setHoja('rellenar'); }, [menuListo]);
  // (079) la foto del plato y comer fuera: las miniaturas de la semana, si la base ya las tiene
  const conPlatos = usePlatos();
  const fotos = useCarga(() => (conPlatos ? api.fotosPlatos(atletaId, lunes, sumarDias(lunes, 6)) : Promise.resolve([])), [atletaId, lunes, conPlatos], { recuerdo: `platos:${atletaId}:${lunes}:${conPlatos}` });
  const miniDe = Object.fromEntries((fotos.datos || []).map((f) => [f.entrada_id, f.mini]));
  const [ocupado, una] = useUnaVez();
  const entradas = menu.datos || [];
  // (tanda 2) ¿hay algo en el menú que convenga dejar hecho de una vez? Y el nombre para la hoja en papel (el suyo)
  const hayTaper = tardeDeTaper(entradas, [...recetario.recetas, ...(recetario.equipo || [])]).length > 0;
  const nombrePapel = esCoach ? '' : (yo?.nombre || '');
  const porDia = menuPorDia(entradas, lunes);
  const delDia = porDia[dia] || {};
  const sin = !!op && (diasSin.datos || []).includes(dia);
  const tomas = tomasDelDia(ordenarTomas([...recetario.tomas, ...Object.keys(delDia)]), op, sin, Object.keys(delDia));
  const plan = planVigente(planes, dia);
  const recargar = () => { menu.recargar(true); diasSin.recargar(true); fotos.recargar(true); };
  // (belleza 584) «Rellenar la semana» rellena delante de ti: cuando llega el menú nuevo, el punto de cada día con comidas
  // cae en su sitio, uno detrás de otro (una vez; si el menú nuevo no llega en cuatro segundos, ya no se espera)
  const [cae, setCae] = useState(false);
  const esperaCae = useRef(false);
  useEffect(() => {
    if (!esperaCae.current || !menu.datos) return undefined;
    esperaCae.current = false;
    setCae(true);
    const t = setTimeout(() => setCae(false), 1500);
    return () => clearTimeout(t);
  }, [menu.datos]);
  // (pulido 5) el interruptor y las casillas cambian al tocarlos y se guardan por detrás (si no se puede guardar, se
  // deshace y se avisa)
  const cambiarSin = () => { const pon = !sin, d = dia; diasSin.alMomento((xs) => (pon ? [...xs.filter((x) => x !== d), d] : xs.filter((x) => x !== d)), () => api.marcarDiaSin(atletaId, d, pon)).catch((err) => aviso(err.message, 'error')); };
  const cambiarSemana = (l) => { setLunes(l); setDia(l === lunesDe(hoy) ? hoy : l); };
  // (pulido 3.9) sin conexión, lo marcado se guarda en el móvil y se envía al volver
  const apuntar = useApuntar();
  const marcar = (e) => { const hecho = !e.hecho; menu.alMomento((xs) => xs.map((x) => (x.id === e.id ? { ...x, hecho } : x)), () => apuntar(atletaId, 'comida', { id: e.id, hecho }, () => api.cambiarMenu(e, { hecho }))).catch((err) => aviso(err.message, 'error')); };
  return (
    <div class="pila menu-semana">
      <NavSemana lunes={lunes} setLunes={cambiarSemana} />
      <DiasSemana lunes={lunes} dia={dia} setDia={setDia} conDatos={(iso) => Object.keys(porDia[iso] || {}).length > 0} cae={cae} />
      <ErrorCaja error={menu.error} reintentar={recargar} />
      {/* (pulido 2.3) mientras carga, el día guarda el sitio que ocupó la última vez: los botones de debajo no se mueven */}
      <Reserva id="menu-dia" inicial={460} cargando={menu.cargando && !menu.datos}>
      {menu.cargando && !menu.datos ? <Siluetas forma="lista" n={3} texto="Cargando el menú" /> : (
        <section class="panel" aria-labelledby="menu-dia">
          <div class="panel-pad pila-s">
            <div class="separa"><h2 id="menu-dia" class="h-panel">{dia === hoy ? 'Hoy' : mayus(fmtConDia(dia))}</h2>
              {!plan && Object.keys(delDia).length > 0 && <span class="mini terciario num">{totalesDia(Object.values(delDia).flat()).kcal ? `${fmtKcal(totalesDia(Object.values(delDia).flat()).kcal)} kcal` : ''}</span>}</div>
            <TotalesDia entradas={Object.values(delDia).flat()} plan={plan} porToma={kcalPorToma(delDia, tomas)} />
            {op && (
              <label class="interruptor-fila interruptor-dia"><span class="peq">{dia === hoy ? 'Hoy' : 'Este día'} sin {NOMBRE_TOMA[op].toLowerCase()}</span>
                <input type="checkbox" role="switch" class="interruptor" checked={sin} disabled={diasSin.cargando && !diasSin.datos} onChange={cambiarSin} /></label>
            )}
            {sin && <span class="mini terciario">{(delDia[op] || []).length ? `Tienes algo apuntado en ${NOMBRE_TOMA[op].toLowerCase()}: quítalo si al final no la haces. ` : ''}Al añadir, te enseñamos las recetas para los días sin {NOMBRE_TOMA[op].toLowerCase()}.</span>}
          </div>
          <ul class="lista tomas-dia">
            {tomas.map((t) => (
              <li key={t} class="toma-dia">
                <div class="separa toma-cab"><span class="etq"><Ilustracion n={iluDeToma(t)} clase="toma-escena" />{NOMBRE_TOMA[t]}</span>
                  <button type="button" class="btn-texto" onClick={() => setHoja({ tipo: 'anadir', toma: t })} aria-label={`Añadir a ${NOMBRE_TOMA[t].toLowerCase()}`}><Icono n="mas" /> Añadir</button>
                </div>
                {(delDia[t] || []).map((e) => (
                  <div class={`entrada-menu ${e.hecho ? 'hecha' : ''}${e.con_foto ? ' con-foto' : ''}`} key={e.id} {...deslizarHecho(() => marcar(e))}>
                    <button type="button" class="casilla-redonda" aria-pressed={e.hecho ? 'true' : 'false'} aria-label={`${e.texto}: ${e.hecho ? 'comida' : 'sin comer'}`} onClick={() => marcar(e)}>{e.hecho && <Icono n="hecho" />}</button>
                    <button type="button" class="entrada-texto" onClick={() => setHoja({ tipo: 'entrada', e })}>
                      <span class={e.hecho ? 'tachado' : ''}>{e.texto}{Number(e.raciones) !== 1 ? <span class="terciario num"> ×{num(e.raciones, 2)}</span> : ''}</span>
                      {(e.kcal != null || e.proteina_g != null) && <span class="mini terciario num">{textoMacros(e, true)}</span>}
                      {e.fuera && <span class="chip chip-fuera"><Icono n="ubicacion" /> Fuera</span>}
                    </button>
                    {e.con_foto && <button type="button" class="plato-mini-boton" onClick={() => setHoja({ tipo: 'entrada', e })} aria-label={`Ver la foto de ${e.texto}`}><MiniPlato mini={miniDe[e.id]} /></button>}
                    {!e.con_foto && e.receta_id && <MiniCasa nombre={e.texto} />}
                  </div>
                ))}
                {/* (belleza 585) el hueco sin comida, con su plato vacío dibujado */}
                {!(delDia[t] || []).length && <span class="mini terciario kd-plato"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9.2" /><circle cx="12" cy="12" r="5.4" /></svg>Nada todavía</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      </Reserva>
      {esCoach && entradas.length > 0 && <CalidadSemana entradas={entradas} recetas={recetario.recetas} />}
      <div class="fila-envolver menu-acciones">
        <button class="btn" onClick={() => setHoja('rellenar')} disabled={menu.cargando && !menu.datos}><Icono n="mas" /> Rellenar la semana</button>
        <button class="btn" onClick={() => setHoja('compra')} disabled={!entradas.length}><Icono n="carrito" /> Lista de la compra</button>
        {/* (tanda 2) lo que conviene dejar hecho de una vez, si el menú tiene algo así, y la semana en una página */}
        {hayTaper && <button class="btn" data-menu-taper="" onClick={() => setHoja('taper')}><Icono n="reloj" /> Tarde de táper</button>}
        <button class="btn plano" data-menu-papel="" onClick={() => setHoja('papel')} disabled={!entradas.length}><Icono n="descargar" /> En papel o PDF</button>
        {hayPlatos && <button class="btn plano" data-menu-platos="" onClick={() => setHoja('platos')}><Icono n="receta" /> {esCoach ? 'Sus platos' : 'Tus platos'}{susPlatos.length ? ` (${susPlatos.length})` : ''}</button>}
        <button class="btn plano" onClick={() => setHoja('copiar')}><Icono n="copiar" /> Copiar o vaciar</button>
        {alCambiarComidas && <button class="btn plano" onClick={alCambiarComidas}><Icono n="ajustes" /> {recetario.tomas.length} comidas al día</button>}
      </div>
      {hoja?.tipo === 'anadir' && <HojaAnadir atletaId={atletaId} fecha={dia} toma={hoja.toma} recetario={recetario} sin={sin} yaPuesto={delDia[hoja.toma] || []} alCerrar={() => setHoja(null)} alGuardado={recargar}
        platos={hayPlatos ? susPlatos : null} esCoach={esCoach} alPlatos={recargarPlatos} alGestionar={() => setHoja('platos')}
        alFoto={conPlatos && !esCoach && fechaAdmiteFoto(dia, hoy) ? () => setHoja({ tipo: 'foto', toma: hoja.toma, entrada: null }) : null}
        alFuera={conPlatos && !esCoach ? () => setHoja({ tipo: 'fuera', toma: hoja.toma }) : null} />}
      {hoja?.tipo === 'entrada' && <HojaEntrada e={hoja.e} recetario={recetario} esCoach={esCoach} plan={plan} alCerrar={() => setHoja(null)} alCambiar={recargar} platos={hayPlatos ? susPlatos : null} alPlatos={recargarPlatos}
        atletaId={atletaId} sin={!!op && (diasSin.datos || []).includes(hoja.e.fecha)} delDia={entradas.filter((x) => x.fecha === hoja.e.fecha)}
        alFoto={conPlatos && !esCoach && fechaAdmiteFoto(hoja.e.fecha, hoy) ? () => setHoja({ tipo: 'foto', toma: hoja.e.toma, entrada: hoja.e }) : null} />}
      {hoja?.tipo === 'foto' && <HojaFotoPlato atletaId={atletaId} fecha={hoja.entrada?.fecha || dia} toma={hoja.toma} entrada={hoja.entrada} alCerrar={() => setHoja(null)} alGuardado={recargar} />}
      {hoja?.tipo === 'fuera' && <HojaFuera atletaId={atletaId} fecha={dia} toma={hoja.toma} tomas={recetario.tomas} plan={plan} alCerrar={() => setHoja(null)} alGuardado={recargar} />}
      {hoja === 'rellenar' && <HojaRellenar atletaId={atletaId} lunes={lunes} entradas={entradas} recetario={recetario} diasSin={diasSin.datos || []} planes={planes} esCoach={esCoach} alCerrar={() => setHoja(null)} alGuardado={() => { esperaCae.current = true; setTimeout(() => { esperaCae.current = false; }, 4000); recargar(); }} />}
      {hoja === 'compra' && <HojaCompra entradas={entradas} recetario={recetario} lunes={lunes} esCoach={esCoach} platos={susPlatos} alCerrar={() => setHoja(null)} />}
      {hoja === 'platos' && <HojaPlatos atletaId={atletaId} platos={susPlatos} esCoach={esCoach} alCerrar={() => setHoja(null)} alCambiar={recargarPlatos} />}
      {hoja === 'taper' && <HojaTaper entradas={entradas} recetario={recetario} lunes={lunes} esCoach={esCoach} casa={leerPreferencia('fbe-compra-casa', 1)} alCerrar={() => setHoja(null)} />}
      {hoja === 'papel' && <HojaMenuPapel entradas={entradas} recetario={recetario} lunes={lunes} planes={planes} esCoach={esCoach} nombre={nombrePapel} alCerrar={() => setHoja(null)} />}
      {hoja === 'copiar' && <HojaCopiar atletaId={atletaId} lunes={lunes} entradas={entradas} esCoach={esCoach} alOtro={() => setHoja('otro')} alCerrar={() => setHoja(null)} alCambiar={recargar} />}
      {hoja === 'otro' && esCoach && <HojaMenuDeOtro atletaId={atletaId} lunes={lunes} alCerrar={() => setHoja(null)} alTraido={recargar} />}
    </div>
  );
}

// Añadir a una toma: una receta de su recetario (primero las de esa comida) o lo que escriba
function HojaAnadir({ atletaId, fecha, toma, recetario, sin = false, yaPuesto = [], alCerrar, alGuardado, alFoto = null, alFuera = null, platos = null, esCoach = false, alPlatos = null, alGestionar = null }) {
  const { api, backend, aviso, atleta: yo } = useApp();
  // (10/12/2026, tus platos) lo escrito se puede quedar guardado como plato, para la proxima vez
  const [aPlatos, setAPlatos] = useState(false);
  const yaEsPlato = (t) => !!platos && platos.some((p) => normalPlato(p.nombre) === normalPlato(t));
  // (9/12/2026, unir lo que hay) «Lo que sueles poner»: lo de ayer en esta comida y lo que más repite, de un toque
  const previas = useCarga(() => api.menuEntre(atletaId, sumarDias(fecha, -7 * SEMANAS_FRECUENTES), sumarDias(fecha, -1)).catch(() => []), [atletaId, fecha]);
  const sueles = frecuentesDe(previas.datos || [], toma, { fecha, yaPuesto });
  const enRecetario = (id) => !!id && (recetario.asignaciones.some((a) => a.receta_id === id) || (recetario.equipo || []).some((r) => r.id === id));
  const suyo = yo?.modalidad === 'por_su_cuenta';   // (FBE Esencial) nadie le pone recetas
  // Solo las que valen para ese día (con o sin su comida opcional), si las hay de los dos tipos (v0.27)
  const delDia = (xs) => paraElDia(xs, !!recetario.opcional && sin);
  const propias = delDia(recetario.porToma[toma] || []);
  const vistas = new Set(propias.map((a) => a.receta_id));
  const otras = [];
  for (const t of CLAVES_TOMA) for (const a of delDia(recetario.porToma[t] || [])) if (!vistas.has(a.receta_id)) { vistas.add(a.receta_id); otras.push(a); }
  // (055) las del recetario del equipo que encajan en esta comida y no están ya en el suyo (plegadas: pueden ser muchas)
  const delEquipo = (recetario.equipo || []).filter((r) => (r.tomas || []).includes(toma) && !vistas.has(r.id))
    .map((r) => ({ id: `equipo-${r.id}`, receta_id: r.id, receta: r, toma, factor: recetario.ajusteEquipo?.(r, toma)?.factor || 1, favorita: false }));
  const [verEquipo, setVerEquipo] = useState(false);
  const [elegida, setElegida] = useState(null);
  const [raciones, setRaciones] = useState(1);
  const [texto, setTexto] = useState('');
  const [kcal, setKcal] = useState(null);
  const [prot, setProt] = useState(null);
  const [ocupado, una] = useUnaVez();
  const guardar = (datos) => una(async () => {
    try { await api.apuntarMenu(atletaId, { fecha, toma, ...datos }); pistaHecha('menu-semana'); aviso('Añadido al menú'); alGuardado(); alCerrar(); } catch (e) { aviso(e.message, 'error'); }
  });
  const repetir = (g) => una(async () => {
    try { await api.repetirMenu(atletaId, filaRepetida(g.e, { fecha, toma, conReceta: enRecetario(g.e.receta_id) })); aviso('Añadido al menú'); alGuardado(); alCerrar(); } catch (e) { aviso(e.message, 'error'); }
  });
  const fila = (a) => (
    <li key={a.id}>
      <button type="button" class={`respuesta opcion-receta ${elegida?.id === a.id ? 'elegida' : ''}`} aria-pressed={elegida?.id === a.id ? 'true' : 'false'} onClick={() => { setElegida(a); setRaciones(1); }}>
        <FotoReceta receta={a.receta} toma={a.toma || toma} />
        <span class="pila-xs"><span class="nombre">{a.favorita && <Icono n="estrella" class="favorita" titulo="Favorita" />}{a.receta.nombre}</span><span class="mini terciario num">{textoMacros(macrosDe(a.receta, a.factor), true)}</span></span>
      </button>
    </li>
  );
  return (
    <Hoja titulo={`${NOMBRE_TOMA[toma]}, ${fmtConDia(fecha)}`} alCerrar={alCerrar}>
      {/* (079) lo más rápido, arriba: la foto de lo que come o que come fuera */}
      <BotonesPlato alFoto={alFoto} alFuera={alFuera} />
      {recetario.opcional && recetario.asignaciones.some((a) => a.variante) && <p class="mini terciario">{sin ? `Día sin ${NOMBRE_TOMA[recetario.opcional].toLowerCase()}: las opciones un poco más grandes.` : `Día con ${NOMBRE_TOMA[recetario.opcional].toLowerCase()}.`}</p>}
      {sueles.length > 0 && (
        <section class="pila-s" aria-labelledby="sueles-t" data-sueles="">
          <h3 class="etq" id="sueles-t">Lo que sueles poner</h3>
          <div class="panel"><ul class="lista">
            {sueles.map((g) => (
              <li key={g.e.receta_id || g.e.texto}>
                <button type="button" class="respuesta opcion-frecuente" disabled={ocupado} onClick={() => repetir(g)}>
                  <span class="pila-xs"><span class="nombre">{g.e.texto}{Number(g.e.raciones) !== 1 ? <span class="terciario num"> ×{num(g.e.raciones, 2)}</span> : ''}</span>
                    {(g.e.kcal != null || g.e.proteina_g != null) && <span class="mini terciario num">{textoMacros(g.e, true)}</span>}</span>
                  <span class="chip">{textoVeces(g)}</span>
                </button>
              </li>
            ))}
          </ul></div>
        </section>
      )}
      {platos && platos.length > 0 && <PlatosAlAnadir platos={platos} atletaId={atletaId} fecha={fecha} toma={toma} yaPuesto={yaPuesto} esCoach={esCoach} alGuardado={alGuardado} alCerrar={alCerrar} alGestionar={alGestionar} />}
      {propias.length > 0 && <><h3 class="etq">De tu recetario para {NOMBRE_TOMA[toma].toLowerCase()}</h3><div class="panel"><ul class="lista">{propias.map(fila)}</ul></div></>}
      {otras.length > 0 && <><h3 class="etq">{propias.length ? 'Otras de tu recetario' : 'De tu recetario'}</h3><div class="panel"><ul class="lista">{otras.map(fila)}</ul></div></>}
      {delEquipo.length > 0 && (verEquipo
        ? <><h3 class="etq">Del recetario del equipo</h3><div class="panel"><ul class="lista">{delEquipo.map(fila)}</ul></div></>
        : <button type="button" class="btn plano" onClick={() => setVerEquipo(true)}><Icono n="receta" /> Del recetario del equipo ({delEquipo.length})</button>)}
      {elegida && (
        <div class="panel panel-pad pila-s sticky-abajo">
          <div class="separa"><span class="peq"><strong>{elegida.receta.nombre}</strong></span>
            <div style="max-width:150px"><Paso valor={raciones} paso={0.5} min={0.5} max={10} dec={2} etiqueta="raciones" alCambiar={(v) => v && setRaciones(v)} /></div></div>
          <span class="mini terciario num">{raciones === 1 ? 'Una ración' : `${num(raciones, 2)} raciones`}: {textoMacros(macrosDe(elegida.receta, elegida.factor, raciones), true)}</span>
          <button class="btn btn-primario" disabled={ocupado} onClick={() => guardar({ asignacion: elegida, raciones })}>Añadir</button>
        </div>
      )}
      <form class="pila-s" onSubmit={(e) => {
        e.preventDefault();
        // (si lo pide, se guarda tambien como plato; si eso falla, lo del menu se apunta igual)
        if (aPlatos && platos && !yaEsPlato(texto)) import('../datos/api-platos.js').then((m) => m.guardarPlato(backend, atletaId, { nombre: texto, kcal, proteina_g: prot })).then(() => alPlatos?.()).catch((err) => aviso(err.message, 'error'));
        guardar({ texto, macros: { kcal, proteina_g: prot } });
      }}>
        <h3 class="etq">O escríbelo</h3>
        <input class="entrada" maxLength={120} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Comida fuera, sobras del lunes, un bocadillo…" aria-label="Qué vas a comer" />
        <div class="rejilla-campos">
          <div class="campo"><label for="lib-kcal">Kcal <span class="terciario">(si lo sabes)</span></label><Paso id="lib-kcal" valor={kcal} paso={50} min={0} max={5000} dec={0} etiqueta="kcal" alCambiar={setKcal} /></div>
          <div class="campo"><label for="lib-prot">Proteína (g)</label><Paso id="lib-prot" valor={prot} paso={5} min={0} max={500} dec={0} etiqueta="gramos de proteína" alCambiar={setProt} /></div>
        </div>
        {platos && platos.length < MAX_PLATOS && texto.trim() && !yaEsPlato(texto) && (
          <label class="casilla mip-guardar" data-plato-guardar=""><input type="checkbox" checked={aPlatos} onChange={() => setAPlatos(!aPlatos)} /><span>Guardarlo en {esCoach ? 'sus' : 'tus'} platos, para ponerlo otro día de un toque</span></label>
        )}
        <button class="btn" disabled={ocupado || !texto.trim()}>Añadir lo escrito</button>
      </form>
      {!propias.length && !otras.length && !delEquipo.length && <p class="mini terciario">{suyo ? 'Aún no hay recetas: escribe lo que vas a comer.' : 'Cuando tu coach te ponga recetas, las elegirás de aquí.'}</p>}
    </Hoja>
  );
}

// (9/12/2026, unir lo que hay) Las recetas que se pueden poner en una comida de un día: las de su recetario para esa toma y
// las del equipo que encajan en ella (ajustadas a esa comida), como en «Añadir»
function candidatasDe(recetario, toma, sin) {
  const propias = paraElDia(recetario.porToma[toma] || [], !!recetario.opcional && sin);
  const vistas = new Set(propias.map((a) => a.receta_id));
  const delEquipo = (recetario.equipo || []).filter((r) => (r.tomas || []).includes(toma) && !vistas.has(r.id))
    .map((r) => ({ id: `equipo-${r.id}`, receta_id: r.id, receta: r, toma, factor: recetario.ajusteEquipo?.(r, toma)?.factor || 1, favorita: false }));
  return [...propias, ...delEquipo];
}

// (9/12/2026) la foto de una candidata: si es del recetario del equipo, su miniatura se pide al acercarse (fotos-equipo.js)
function FotoCandidata({ a, toma }) {
  const { backend, api } = useApp();
  const deEquipo = String(a.id).startsWith('equipo-');
  const [verla, foto, estado] = useFotoEquipo(deEquipo ? a.receta_id : null, { backend, uid: api.uid() });
  return <span class="foto-candidata" ref={verla}><FotoReceta receta={a.receta} toma={toma} src={deEquipo ? foto : null} espera={deEquipo && estado === 'espera'} /></span>;
}

// Algo del menú: cambiar las raciones, verlo, marcarlo, cambiarlo por otra parecida y borrarlo
function HojaEntrada({ e, recetario, esCoach, plan = null, alCerrar, alCambiar, alFoto = null, atletaId = null, sin = false, delDia = [], platos = null, alPlatos = null }) {
  const { api, aviso } = useApp();
  const [raciones, setRaciones] = useState(Number(e.raciones));
  const [ver, setVer] = useState(false);
  const [ocupado, una] = useUnaVez();
  // (9/12/2026, unir lo que hay) «Cámbiamela»: otras recetas de esa comida con kcal y proteína parecidas, de tres en tres
  const [cambio, setCambio] = useState(null);   // null | cuántas se enseñan
  const [noComoPref] = usePreferencia('fbe-no-como', []);
  const noComo = esCoach ? [] : limpiarNoComo(noComoPref);
  const otras = !e.hecho && !e.fuera && e.kcal != null
    ? parecidas(e, candidatasDe(recetario, e.toma, sin).filter((c) => !llevaAlgo(c.receta, noComo)), { excluir: delDia.filter((x) => x.id !== e.id && x.receta_id).map((x) => x.receta_id) }) : [];
  const cambiarPor = (o) => una(async () => {
    try {
      // primero la nueva y después quitar la vieja: si algo falla a medias, no se queda sin comida
      await api.apuntarMenu(atletaId || e.atleta_id, { fecha: e.fecha, toma: e.toma, asignacion: o.a, raciones: 1, orden: e.orden || 0 });
      await api.borrarMenu(e.id);
      aviso(`Cambiada por «${o.a.receta.nombre}»`); alCambiar(); alCerrar();
    } catch (err) { aviso(err.message, 'error'); alCambiar(); }
  });
  const asignacion = e.receta_id ? recetario.asignaciones.find((a) => a.receta_id === e.receta_id) : null;
  const a = asignacion ? { ...asignacion, receta: recetario.recetas.find((r) => r.id === e.receta_id) } : null;
  // (055) una del recetario del equipo (que no está en el suyo): su ficha del recetario
  const delEquipo = !a && e.receta_id ? (recetario.equipo || []).find((r) => r.id === e.receta_id) || null : null;
  const hacer = (fn, texto) => una(async () => { try { await fn(); aviso(texto); alCambiar(); alCerrar(); } catch (err) { aviso(err.message, 'error'); } });
  if (ver && a?.receta) return <HojaReceta a={a} esCoach={esCoach} opcional={recetario.opcional} alCerrar={() => setVer(false)} />;
  if (ver && delEquipo) { const f = factorDeEntrada(e, delEquipo); return <HojaRecetaEquipo r={delEquipo} esCoach={esCoach} ajuste={f && f !== 1 ? { factor: f, desdeMenu: true } : null} alCerrar={() => setVer(false)} />; }
  return (
    <Hoja titulo={e.texto} alCerrar={alCerrar}>
      <p class="peq secundario">{NOMBRE_TOMA[e.toma]}, {fmtConDia(e.fecha)}{e.kcal != null ? ` · ${textoMacros(cambiarMacros(e, raciones), true)}` : ''}</p>
      {/* (079) su foto, la pauta de comer fuera y hacerle la foto a lo que ya estaba apuntado */}
      {e.con_foto && <FotoDeEntrada e={e} />}
      {e.con_foto && esCoach && atletaId && <ContestarPlato e={e} atletaId={atletaId} />}
      {e.fuera && !esCoach && <PautaFuera toma={e.toma} plan={plan} tomas={recetario.tomas} texto={e.texto} />}
      {e.fuera && esCoach && <p class="peq"><span class="chip chip-fuera"><Icono n="ubicacion" /> Fuera</span> Esta comida la hizo fuera de casa.</p>}
      {alFoto && <button class="btn" disabled={ocupado} onClick={alFoto}><Icono n="camara" /> {e.con_foto ? 'Cambiar la foto' : 'Hacerle la foto al plato'}</button>}
      {e.con_foto && <button class="btn plano" disabled={ocupado} onClick={() => hacer(() => api.quitarFotoPlato(e.id), 'Foto quitada')}><Icono n="basura" /> Quitar la foto</button>}
      {!e.fuera && !(e.con_foto && !e.receta_id && e.kcal == null) && <div class="separa"><span class="peq">Raciones</span><div style="max-width:150px"><Paso valor={raciones} paso={0.5} min={0.25} max={10} dec={2} etiqueta="raciones" alCambiar={(v) => v && setRaciones(v)} /></div></div>}
      {raciones !== Number(e.raciones) && <button class="btn btn-primario" disabled={ocupado} onClick={() => hacer(() => api.cambiarMenu(e, { raciones }), 'Raciones cambiadas')}>Guardar las raciones</button>}
      <button class="btn" disabled={ocupado} onClick={() => hacer(() => api.cambiarMenu(e, { hecho: !e.hecho }), e.hecho ? 'Marcada sin comer' : '¡Bien!')}><Icono n="hecho" /> {e.hecho ? 'Marcar como no comida' : 'Ya me la he comido'}</button>
      {(a?.receta || delEquipo) && <button class="btn plano" onClick={() => setVer(true)}><Icono n="receta" /> Ver la receta</button>}
      {platos && !e.receta_id && platos.length < MAX_PLATOS && <GuardarComoPlato e={e} platos={platos} atletaId={atletaId || e.atleta_id} alGuardado={alPlatos} />}
      {otras.length > 0 && cambio == null && <button class="btn plano" disabled={ocupado} data-cambiamela="" onClick={() => setCambio(3)}><Icono n="intercambiar" /> Cambiarla por otra parecida</button>}
      {otras.length > 0 && cambio != null && (
        <section class="pila-s cambiamela" aria-labelledby="cambiamela-t">
          <h3 class="etq" id="cambiamela-t">Parecidas para {NOMBRE_TOMA[e.toma].toLowerCase()}</h3>
          <p class="mini terciario">Las que más se acercan en kcal y en proteína a la que tenías. Toca una y ocupa su sitio.</p>
          <div class="panel"><ul class="lista">
            {otras.slice(0, cambio).map((o) => (
              <li key={o.a.id}>
                <button type="button" class="respuesta opcion-receta" disabled={ocupado} onClick={() => cambiarPor(o)}>
                  <FotoCandidata a={o.a} toma={e.toma} />
                  <span class="pila-xs"><span class="nombre">{o.a.receta.nombre}</span><span class="mini terciario num">{textoMacros(o.m, true)}</span><span class="mini secundario num cambiamela-dif">{textoDiferencia(o)}</span></span>
                </button>
              </li>
            ))}
          </ul></div>
          {otras.length > cambio && <button type="button" class="btn btn-peq plano" onClick={() => setCambio(cambio + 3)}>Ver otras tres</button>}
        </section>
      )}
      <button class="btn btn-peligro" disabled={ocupado} onClick={() => hacer(() => api.borrarMenu(e.id), 'Quitado del menú')}><Icono n="basura" /> Quitar del menú</button>
    </Hoja>
  );
}
const cambiarMacros = (e, raciones) => {
  const k = Number(raciones) / Number(e.raciones || 1);
  return { kcal: e.kcal == null ? null : e.kcal * k, proteina_g: e.proteina_g == null ? null : e.proteina_g * k, carbos_g: e.carbos_g == null ? null : e.carbos_g * k, grasa_g: e.grasa_g == null ? null : e.grasa_g * k };
};

// (9/12/2026, tanda 2: la compra y la cocina) la lista de la compra, «Tu tarde de táper» y la semana en papel, en su propio
// trozo (ui/CompraCocina.jsx): se piden al abrirlas
const HojaCompra = perezoso(() => import('./CompraCocina.jsx'), 'HojaCompra', { mientras: null });
const HojaTaper = perezoso(() => import('./CompraCocina.jsx'), 'HojaTaper', { mientras: null });
const HojaMenuPapel = perezoso(() => import('./CompraCocina.jsx'), 'HojaMenuPapel', { mientras: null });
// (9/12/2026, tanda 5: para el coach) la semana de un vistazo, contestar a un plato y traer el menú de otro atleta
const CalidadSemana = perezoso(() => import('./coach/NutricionCoachMas.jsx'), 'CalidadSemana', { mientras: null });
const ContestarPlato = perezoso(() => import('./coach/NutricionCoachMas.jsx'), 'ContestarPlato', { mientras: null });
const HojaMenuDeOtro = perezoso(() => import('./coach/NutricionCoachMas.jsx'), 'HojaMenuDeOtro', { mientras: null });
// (10/12/2026, suelta 9) tus platos: lo que come a menudo y no es una receta, con sus cifras
const PlatosAlAnadir = perezoso(() => import('./MisPlatos.jsx'), 'PlatosAlAnadir', { mientras: null });
const GuardarComoPlato = perezoso(() => import('./MisPlatos.jsx'), 'GuardarComoPlato', { mientras: null });
const HojaPlatos = perezoso(() => import('./MisPlatos.jsx'), 'HojaPlatos', { mientras: null });

// Copiar la semana pasada a esta, esta a la siguiente, o vaciarla
function HojaCopiar({ atletaId, lunes, entradas, esCoach = false, alOtro = null, alCerrar, alCambiar }) {
  const { api, aviso } = useApp();
  const [vaciar, setVaciar] = useState(false);
  const [ocupado, una] = useUnaVez();
  const hacer = (fn, texto) => una(async () => { try { const r = await fn(); aviso(typeof texto === 'function' ? texto(r) : texto); alCambiar(); alCerrar(); } catch (e) { aviso(e.message, 'error'); } });
  const n = (r) => (Array.isArray(r) ? r.length : 0);
  return (
    <Hoja titulo={`Semana del ${rangoSemana(lunes)}`} alCerrar={alCerrar}>
      <button class="btn" disabled={ocupado} onClick={() => hacer(() => api.copiarMenuSemana(atletaId, sumarDias(lunes, -7), lunes), (r) => (n(r) ? `${n(r)} comidas copiadas de la semana anterior` : 'Nada que copiar: la semana anterior está vacía o ya estaba copiada'))}>
        <Icono n="copiar" /> Traer el menú de la semana anterior
      </button>
      <button class="btn" disabled={ocupado || !entradas.length} onClick={() => hacer(() => api.copiarMenuSemana(atletaId, lunes, sumarDias(lunes, 7)), (r) => (n(r) ? `${n(r)} comidas copiadas a la semana siguiente` : 'Ya estaban en la semana siguiente'))}>
        <Icono n="duplicar" /> Repetir este menú la semana siguiente
      </button>
      {esCoach && alOtro && <button class="btn" data-traer-de-otro="" disabled={ocupado} onClick={alOtro}><Icono n="equipo" /> Traer el menú de otro atleta</button>}
      <p class="mini terciario">Lo que ya tengas en la semana de destino se queda; lo copiado llega sin marcar como comido.</p>
      {!vaciar ? <button class="btn plano" disabled={!entradas.length} onClick={() => setVaciar(true)}><Icono n="basura" /> Vaciar esta semana</button> : (
        <div class="panel panel-pad pila-s">
          <p class="peq">¿Quitas las {entradas.length} comidas de esta semana?</p>
          <span class="fila-envolver"><button class="btn btn-peligro" disabled={ocupado} onClick={() => hacer(() => api.vaciarMenuSemana(atletaId, lunes), 'Semana vaciada')}>Sí, vaciarla</button><button class="btn plano" onClick={() => setVaciar(false)}>Cancelar</button></span>
        </div>
      )}
    </Hoja>
  );
}

// Cuántas comidas hace al día (y cuáles)
export function HojaTusComidas({ atletaId, tomas, opcional = null, esCoach = false, alCerrar, alGuardado }) {
  const { api, aviso, atleta: yo } = useApp();
  const suyo = yo?.modalidad === 'por_su_cuenta';
  const [elegidas, setElegidas] = useState(tomas);
  const [op, setOp] = useState(opcional);
  const opValida = op && elegidas.includes(op) && elegidas.length >= 2 ? op : null;
  const [ocupado, una] = useUnaVez();
  const alternar = (t) => setElegidas(elegidas.includes(t) ? elegidas.filter((x) => x !== t) : ordenarTomas([...elegidas, t]));
  return (
    <Hoja titulo={esCoach ? 'Sus comidas del día' : 'Tus comidas del día'} alCerrar={alCerrar}>
      <p class="peq secundario">{esCoach ? 'Las que verá en su menú. Él también las puede cambiar.' : suyo ? 'Las que verás cada día en tu menú.' : 'Las que verás cada día en tu menú. Tu coach te pone recetas para cada una.'}</p>
      <div class="pila-xs">
        {TOMAS.map(([t, nombre]) => (
          <label class="casilla" key={t}><input type="checkbox" checked={elegidas.includes(t)} onChange={() => alternar(t)} /><span>{nombre}</span></label>
        ))}
      </div>
      {esCoach && elegidas.length >= 2 && (
        <div class="campo"><label for="comida-opcional">Comida que algunos días no hace</label>
          <select id="comida-opcional" class="selector" value={opValida || ''} onChange={(e) => setOp(e.currentTarget.value || null)}>
            <option value="">Ninguna (hace todas cada día)</option>
            {elegidas.map((t) => <option key={t} value={t}>{NOMBRE_TOMA[t]}</option>)}
          </select>
          <span class="ayuda">Como los planes con y sin merienda: él marca en su semana los días que no la hace y, en cada receta de su recetario, eliges para qué días es.</span></div>
      )}
      <button class="btn btn-primario btn-grande" disabled={ocupado || !elegidas.length} onClick={() => una(async () => {
        try { await api.guardarComidas(atletaId, elegidas, esCoach && (opValida || opcional) ? opValida : undefined); aviso(`${elegidas.length} comidas al día`); alGuardado(); alCerrar(); } catch (e) { aviso(e.message, 'error'); }
      })}>Guardar ({elegidas.length} al día)</button>
    </Hoja>
  );
}

export { mayus };
