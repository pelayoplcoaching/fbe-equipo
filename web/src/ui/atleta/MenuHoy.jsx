// El menú de hoy en Hoy (y los accesos a la foto del plato y a comer fuera). (v0.207) En su propio archivo: así Hoy no
// arrastra Comidas entera (el recetario, la semana del menú) al abrir la app.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, useApuntar } from '../comunes.jsx';
import { NOMBRE_TOMA, ordenarTomas, totalesDia, textoMacros, tomaDeLaHora } from '../../logica/comidas.js';
import { usePlatos, BotonesPlato, HojaFotoPlato, HojaFuera } from '../Platos.jsx';
import { planVigente, objetivoDelDia, fmtKcal } from '../../logica/nutricion.js';
import { hoyISO } from '../../logica/fechas.js';
import { num } from '../../logica/calculos.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenComida } from '../../logica/imagenes.js';
import { CieloHora } from '../Cielo.jsx';
import { menuAlDia, textoMenuAlDia } from '../../logica/menu-al-dia.js';
import { useNutricionHoyEstado, EVENTO_APUNTAR_MENU } from './nutricion-hoy-estado.js';
import { pedirRellenar } from '../pedir-rellenar.js';
import { usePiezaWidget } from '../nativo.js';

// En Hoy: lo que tienes en el menú para hoy, para ir marcando. Sin nada (y si solo llevas la nutrición), un
// acceso para organizarlo. compacto: sin menú, no sale.
export function MenuHoy({ irA, salud, darConsentimiento, compacto = false, heroe = false }) {
  const { api, backend, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const menu = useCarga(() => (salud ? api.menuSemana(atleta.id, hoy).catch(() => []) : Promise.resolve([])), [atleta.id, salud], { recuerdo: `menu-hoy:${atleta.id}:${hoy}:${!!salud}` });
  // (pulido 2.4) aquí basta con saber qué comidas hace y si tiene recetas: el recetario entero (hasta 1,4 MB) no se baja
  const recetario = useCarga(() => api.recetarioDeHoy(atleta.id).catch(() => null), [atleta.id], { recuerdo: `recetario-hoy:${atleta.id}` });
  // (079) la foto del plato y comer fuera, desde Hoy: en la comida que toca por la hora
  const conPlatos = usePlatos();
  const [plato, setPlato] = useState(null);   // 'foto' | 'fuera'
  // (el plan solo hace falta entero; en compacto, al abrir «Como fuera», para decirle cuánta proteína buscar)
  const pidePlan = !compacto || plato === 'fuera';
  const planes = useCarga(() => (pidePlan ? api.planesNutricion(atleta.id).then((ps) => import('../../datos/api-pausa.js').then((m) => m.planesConPausa(backend, atleta.id, ps, hoyISO())).catch(() => ps)).catch(() => []) : Promise.resolve([])), [atleta.id, pidePlan], { recuerdo: `planes-menu:${atleta.id}:${pidePlan}` });
  const [ocupado, una] = useUnaVez();
  // (9/12/2026, tanda 4) quien va por su cuenta y no tiene recetas puestas: la app le propone la semana (Comidas la abre)
  const proponer = atleta?.modalidad === 'por_su_cuenta' && !!recetario.datos && !recetario.datos.asignaciones.length;
  // (9/12/2026, unir lo que hay) si su plan cuenta kcal y hoy no está apuntado, lo comido del menú se apunta de un toque
  const nutricionHoy = useNutricionHoyEstado();
  const deHoy = (menu.datos || []).filter((e) => e.fecha === hoy);
  const sumaMenu = nutricionHoy?.fecha === hoy && nutricionHoy.cuenta && !nutricionHoy.apuntado ? menuAlDia(deHoy, hoy) : null;
  // (Widgets) la comida que toca, para «Menú de hoy» en la app de iPhone (las cifras, solo si su plan las cuenta)
  const objW = objetivoDelDia(planVigente(planes.datos || [], hoy), true);
  const conEntradasW = ordenarTomas([...(recetario.datos?.tomas || []), ...deHoy.map((e) => e.toma)]).filter((x) => deHoy.some((e) => e.toma === x));
  usePiezaWidget('menu', salud && menu.datos ? {
    deHoy: deHoy.map((e) => ({ id: e.id, toma: e.toma, texto: e.texto, hecho: !!e.hecho, proteina_g: e.proteina_g ?? null, fuera: !!e.fuera })),
    tomaAhora: tomaDeLaHora(new Date().getHours(), conEntradasW), nombres: NOMBRE_TOMA, objetivo: objW?.proteina ?? null,
  } : null);
  // (079) sin menú, en compacto salen solo los dos accesos, y solo cuando ya se sabe que hoy no hay nada (mientras carga, nada: Hoy no salta)
  if (compacto && !deHoy.length && !(salud && conPlatos && menu.datos)) return null;
  if (!salud) {
    return compacto ? null : (
      <section class="seccion seccion-menu-hoy"><div class="seccion-cab"><h2>Tu menú de hoy</h2></div>
        <div class="panel panel-pad pila-s"><p class="peq">Para organizar tu menú hace falta tu consentimiento de datos de salud.</p>
          <button class="btn" disabled={ocupado} onClick={() => una(darConsentimiento)}>Dar el consentimiento</button></div></section>
    );
  }
  const tomas = ordenarTomas([...(recetario.datos?.tomas || []), ...deHoy.map((e) => e.toma)]);
  const susTomas = recetario.datos?.tomas || [];
  const tomaAhora = tomaDeLaHora(new Date().getHours(), susTomas) || susTomas[0] || 'comida';
  // (belleza 558 ◆, v0.300) «Ahora»: la comida que toca a esta hora, si está en el menú de hoy y le queda algo sin comer,
  // lleva una marca fina junto a su nombre. No cambia el orden.
  const conEntradas = tomas.filter((x) => deHoy.some((e) => e.toma === x));
  const deEstaHora = tomaDeLaHora(new Date().getHours(), conEntradas);
  const tomaMarcada = deEstaHora && deHoy.some((e) => e.toma === deEstaHora && !e.hecho) ? deEstaHora : null;
  const platos = conPlatos && (
    <>
      <BotonesPlato clase="en-hoy" alFoto={() => setPlato('foto')} alFuera={() => setPlato('fuera')} />
      {plato === 'foto' && <HojaFotoPlato atletaId={atleta.id} fecha={hoy} toma={tomaAhora} tomas={susTomas} alCerrar={() => setPlato(null)} alGuardado={() => menu.recargar(true)} />}
      {plato === 'fuera' && <HojaFuera atletaId={atleta.id} fecha={hoy} toma={tomaAhora} tomas={susTomas} plan={planVigente(planes.datos || [], hoy)} alCerrar={() => setPlato(null)} alGuardado={() => menu.recargar(true)} />}
    </>
  );
  // (079) en Hoy, sin nada en el menú: solo los dos accesos (la foto de lo que come ya le vale de apunte)
  if (compacto && !deHoy.length) {
    return <section class="seccion seccion-platos-hoy" aria-labelledby="platos-hoy-t"><div class="seccion-cab"><h2 id="platos-hoy-t">Lo que comes hoy</h2><button class="btn-texto" onClick={() => irA('comidas')}><Icono n="calendario" /> Tu semana</button></div>
      {/* (9/12/2026, tanda 4) quien va por su cuenta y no tiene recetas puestas: la app le propone la semana */}
      {proponer && <button type="button" class="btn" data-proponme="" onClick={() => { pedirRellenar(); irA('comidas'); }}><Icono n="receta" /> Proponme la semana</button>}
      {platos}</section>;
  }
  const t = totalesDia(deHoy);
  const obj = objetivoDelDia(planVigente(planes.datos || [], hoy), true);
  // (pulido 5) la casilla se marca al tocarla y se guarda por detrás (si no se puede guardar, se desmarca y se avisa)
  // (pulido 3.9) sin conexión, lo marcado se guarda en el móvil y se envía al volver
  const apuntar = useApuntar();
  const marcar = (e) => { const hecho = !e.hecho; menu.alMomento((xs) => xs.map((x) => (x.id === e.id ? { ...x, hecho } : x)), () => apuntar(atleta.id, 'comida', { id: e.id, hecho }, () => api.cambiarMenu(e, { hecho }))).catch((err) => aviso(err.message, 'error')); };
  // (análisis 8/12, 11) quien solo lleva nutrición abre Hoy con su tarjeta grande, como quien entrena: la comida de esta
  // hora (con su dibujo), cuántas lleva y «Ya la he comido»; sin menú, organizarlo. Con los mismos datos que la lista
  const tarjeta = heroe && (() => {
    const pend = deHoy.filter((e) => !e.hecho);
    const hechas = deHoy.filter((e) => e.hecho).length;
    const tomaH = deEstaHora && deHoy.some((e) => e.toma === deEstaHora && !e.hecho) ? deEstaHora : (pend[0]?.toma || null);
    const plato = tomaH ? pend.find((e) => e.toma === tomaH) : null;
    const img = imagenComida(tomaH || tomaAhora);
    const todo = deHoy.length > 0 && !pend.length;
    return (
      <section class="hero-dia hero-nutri" aria-label="Tu comida de ahora">
        <CieloHora clase="hero-cielo" />
        {hayImagen(img) && <Imagen key={img} id={img} clase="hero-arte hero-escena-img" tamanos="(min-width: 640px) 480px, 80vw" />}
        <div class="titular">
          <div class="contexto"><span>Tu menú de hoy</span>{deHoy.length > 0 && <span class="num">{hechas} de {deHoy.length} hechas</span>}</div>
          {plato && <span class="chip toca-hoy"><Icono n="reloj" />{tomaH === deEstaHora ? 'Ahora toca' : 'Lo siguiente'}: {NOMBRE_TOMA[tomaH]?.toLowerCase()}</span>}
          {todo && <span class="chip toca-hoy hecha"><Icono n="hecho" />Todo comido</span>}
          {(() => { const h = plato ? plato.texto : todo ? 'Hoy, todo hecho' : 'Organiza lo que vas a comer'; return <h2 class={h.length > 20 ? 'amb-h2-estrecho amb-h2-largo' : h.length > 12 ? 'amb-h2-estrecho' : undefined}>{h}</h2>; })()}
          {/* (Hoy bello 1106) cada cifra con su nombre, sin partir, y sin un punto colgando al final de la línea */}
          {plato && plato.kcal != null && <p class="peq secundario num hb-macros">{textoMacros(plato).split(' · ').map((t, i) => <span key={i}>{t}</span>)}</p>}
          {!deHoy.length && <p class="peq secundario">Elige qué comes en cada comida del día y ve marcándolo aquí.</p>}
        </div>
        <div class="hero-acciones">
          {plato ? <button class="btn btn-grande btn-hero" onClick={() => marcar(plato)}><Icono n="hecho" /> Ya la he comido</button>
            : <button class="btn btn-grande btn-hero" data-proponme={!deHoy.length && proponer ? '' : undefined} onClick={() => { if (!deHoy.length && proponer) pedirRellenar(); irA('comidas'); }}><Icono n="calendario" /> {deHoy.length ? 'Ver tu semana' : proponer ? 'Proponme la semana' : 'Organizar mi menú'}</button>}
          {plato && <button class="btn btn-sobre-hero" onClick={() => irA('comidas')}><Icono n="calendario" /> Tu semana</button>}
        </div>
      </section>
    );
  })();
  if (tarjeta && !deHoy.length) return <>{tarjeta}{platos}</>;
  return (
    <>
    {tarjeta}
    <section class="seccion seccion-menu-hoy">
      <div class="seccion-cab"><h2>Tu menú de hoy</h2><button class="btn-texto" onClick={() => irA('comidas')}><Icono n="calendario" /> Tu semana</button></div>
      {!deHoy.length ? (
        <button class="panel panel-pad menu-hoy-vacio" data-proponme={proponer ? '' : undefined} onClick={() => { if (proponer) pedirRellenar(); irA('comidas'); }}>
          <Icono n="receta" />
          <span class="pila-xs"><strong>{proponer ? 'Tu menú de la semana, en un toque' : 'Organiza lo que vas a comer'}</strong><span class="peq secundario">{recetario.datos?.asignaciones.length ? 'Elige de tus recetas para cada comida del día.' : proponer ? 'Te propongo la semana con recetas del recetario, a tus calorías. También puedes elegirlas tú.' : atleta?.modalidad === 'por_su_cuenta' ? 'Elige del recetario o escríbelo tú.' : 'Cuando tu coach te ponga recetas, las elegirás de aquí. También puedes escribirlo.'}</span></span>
          <Icono n="derecha" />
        </button>
      ) : (
        <div class="panel">
          <ul class="lista">
            {tomas.filter((x) => deHoy.some((e) => e.toma === x)).map((x) => (
              <li key={x} class="panel-pad pila-xs" data-widget={`toma-${x}`}>
                <span class="etq">{NOMBRE_TOMA[x]}{x === tomaMarcada && <span class="kd-ahora">Ahora</span>}</span>
                {deHoy.filter((e) => e.toma === x).map((e) => (
                  <div class={`entrada-menu ${e.hecho ? 'hecha' : ''}`} key={e.id}>
                    <button type="button" class="casilla-redonda" aria-pressed={e.hecho ? 'true' : 'false'} aria-label={`${e.texto}: ${e.hecho ? 'comida' : 'sin comer'}`} onClick={() => marcar(e)}>{e.hecho && <Icono n="hecho" />}</button>
                    <span class="entrada-texto"><span class={e.hecho ? 'tachado' : ''}>{e.texto}{Number(e.raciones) !== 1 ? <span class="terciario num"> ×{num(e.raciones, 2)}</span> : ''}</span>{e.kcal != null && <span class="mini terciario num">{textoMacros(e, true)}</span>}
                      {(e.con_foto || e.fuera) && <span class="mini terciario plato-marca"><Icono n={e.con_foto ? 'camara' : 'ubicacion'} /> {e.con_foto ? 'Con foto' : 'Fuera'}</span>}</span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          {t.conDatos > 0 && <div class="panel-pad mini secundario num">En el menú: {fmtKcal(t.kcal)} kcal y {num(t.proteina_g, 0)} g de proteína{obj ? <> <span class="terciario">(tu objetivo: {fmtKcal(obj.kcal)} y {num(obj.proteina, 0)} g)</span></> : ''}</div>}
        </div>
      )}
      {sumaMenu && (
        <button type="button" class="btn-texto menu-apuntar" data-menu-apuntar="" onClick={() => window.dispatchEvent(new CustomEvent(EVENTO_APUNTAR_MENU))}>
          <Icono n="nutricion" /> <span>Apuntar el día con tu menú <span class="num terciario">({textoMenuAlDia(sumaMenu)})</span></span>
        </button>
      )}
      {platos}
    </section>
    </>
  );
}
