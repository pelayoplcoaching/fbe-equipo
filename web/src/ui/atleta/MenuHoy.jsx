// El menú de hoy en Hoy (y los accesos a la foto del plato y a comer fuera). (v0.207) En su propio archivo: así Hoy no
// arrastra Comidas entera (el recetario, la semana del menú) al abrir la app.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, useApuntar } from '../comunes.jsx';
import { NOMBRE_TOMA, ordenarTomas, totalesDia, textoMacros, tomaDeLaHora } from '../../logica/comidas.js';
import { usePlatos, BotonesPlato, HojaFotoPlato, HojaFuera } from '../Platos.jsx';
import { planVigente, objetivoDelDia, fmtKcal } from '../../logica/nutricion.js';
import { hoyISO } from '../../logica/fechas.js';
import { num } from '../../logica/calculos.js';

// En Hoy: lo que tienes en el menú para hoy, para ir marcando. Sin nada (y si solo llevas la nutrición), un
// acceso para organizarlo. compacto: sin menú, no sale.
export function MenuHoy({ irA, salud, darConsentimiento, compacto = false }) {
  const { api, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const menu = useCarga(() => (salud ? api.menuSemana(atleta.id, hoy).catch(() => []) : Promise.resolve([])), [atleta.id, salud], { recuerdo: `menu-hoy:${atleta.id}:${hoy}:${!!salud}` });
  // (pulido 2.4) aquí basta con saber qué comidas hace y si tiene recetas: el recetario entero (hasta 1,4 MB) no se baja
  const recetario = useCarga(() => api.recetarioDeHoy(atleta.id).catch(() => null), [atleta.id], { recuerdo: `recetario-hoy:${atleta.id}` });
  // (079) la foto del plato y comer fuera, desde Hoy: en la comida que toca por la hora
  const conPlatos = usePlatos();
  const [plato, setPlato] = useState(null);   // 'foto' | 'fuera'
  // (el plan solo hace falta entero; en compacto, al abrir «Como fuera», para decirle cuánta proteína buscar)
  const pidePlan = !compacto || plato === 'fuera';
  const planes = useCarga(() => (pidePlan ? api.planesNutricion(atleta.id).catch(() => []) : Promise.resolve([])), [atleta.id, pidePlan], { recuerdo: `planes-menu:${atleta.id}:${pidePlan}` });
  const [ocupado, una] = useUnaVez();
  const deHoy = (menu.datos || []).filter((e) => e.fecha === hoy);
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
    return <section class="seccion seccion-platos-hoy" aria-labelledby="platos-hoy-t"><div class="seccion-cab"><h2 id="platos-hoy-t">Lo que comes hoy</h2><button class="btn-texto" onClick={() => irA('comidas')}><Icono n="calendario" /> Tu semana</button></div>{platos}</section>;
  }
  const t = totalesDia(deHoy);
  const obj = objetivoDelDia(planVigente(planes.datos || [], hoy), true);
  // (pulido 5) la casilla se marca al tocarla y se guarda por detrás (si no se puede guardar, se desmarca y se avisa)
  // (pulido 3.9) sin conexión, lo marcado se guarda en el móvil y se envía al volver
  const apuntar = useApuntar();
  const marcar = (e) => { const hecho = !e.hecho; menu.alMomento((xs) => xs.map((x) => (x.id === e.id ? { ...x, hecho } : x)), () => apuntar(atleta.id, 'comida', { id: e.id, hecho }, () => api.cambiarMenu(e, { hecho }))).catch((err) => aviso(err.message, 'error')); };
  return (
    <section class="seccion seccion-menu-hoy">
      <div class="seccion-cab"><h2>Tu menú de hoy</h2><button class="btn-texto" onClick={() => irA('comidas')}><Icono n="calendario" /> Tu semana</button></div>
      {!deHoy.length ? (
        <button class="panel panel-pad menu-hoy-vacio" onClick={() => irA('comidas')}>
          <Icono n="receta" />
          <span class="pila-xs"><strong>Organiza lo que vas a comer</strong><span class="peq secundario">{recetario.datos?.asignaciones.length ? 'Elige de tus recetas para cada comida del día.' : atleta?.modalidad === 'por_su_cuenta' ? 'Elige del recetario o escríbelo tú.' : 'Cuando tu coach te ponga recetas, las elegirás de aquí. También puedes escribirlo.'}</span></span>
          <Icono n="derecha" />
        </button>
      ) : (
        <div class="panel">
          <ul class="lista">
            {tomas.filter((x) => deHoy.some((e) => e.toma === x)).map((x) => (
              <li key={x} class="panel-pad pila-xs">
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
      {platos}
    </section>
  );
}
