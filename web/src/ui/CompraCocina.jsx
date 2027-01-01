// (9/12/2026, nutricion, tanda 2: la compra y la cocina) Tres hojas del menu de la semana, en su propio trozo:
//   - HojaCompra: la lista de la compra de los dias que se elijan, para cuantos se cocina, sin lo que siempre hay en casa,
//     con lo anadido a mano, para ir tachando y para compartirla o copiarla;
//   - HojaTaper: «Tu tarde de taper», lo que conviene dejar hecho de una vez y en que orden;
//   - HojaMenuPapel: la semana en una pagina, para guardarla en PDF o imprimirla.
// La logica, en logica/compra.js. Lo que elige el atleta (para cuantos, lo que siempre tiene, lo anadido y lo tachado) se
// guarda en su movil; el coach, que mira la lista de otro, no lo ve ni lo cambia.
import { useRef, useState } from 'preact/hooks';
import { useApp, Hoja, Icono, Paso, usePreferencia, copiar } from './comunes.jsx';
import { Escena } from './Escena.jsx';
import { porSecciones, lineaCompra } from '../logica/comidas.js';
import { hoyISO, desdeISO, fmtConDia, rangoSemana } from '../logica/fechas.js';
import { planVigente, objetivoDelDia, fmtKcal } from '../logica/nutricion.js';
import { num } from '../logica/calculos.js';
import { CLAVE_TENGO, CLAVE_CASA, claveMano, MAX_CASA, LARGO_MANO, diasConMenu, diasDeSerie, deLosDias, limpiarCasa, limpiarTengo, alternarTengo, limpiarMano, anadirAMano, quitarDeMano,
  listaDeLaCasa, textoParaCompartir, textoPendiente, tardeDeTaper, textoVecesTaper, porQueTaper, menuEnPapel, clavePlatoCompra } from '../logica/compra.js';
import { platosEnElMenu, normalPlato } from '../logica/mis-platos.js';

const DIA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const diaCorto = (iso) => { const d = desdeISO(iso); return `${DIA[d.getDay()]} ${d.getDate()}`; };
const enFrase = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
const puedeCompartir = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

// Los dias que entran, de un toque cada uno
function DiasDeLista({ conMenu, dias, alCambiar }) {
  if (conMenu.length < 2) return null;
  const tocar = (d) => { const x = dias.includes(d) ? dias.filter((y) => y !== d) : [...dias, d].sort(); if (x.length) alCambiar(x); };
  return (
    <div class="alim-chips compra-dias" role="group" aria-label={'Qué días entran'}>
      {conMenu.map((d) => (
        <button type="button" key={d} class="alim-chip compra-chip" data-dia={d} data-estado={dias.includes(d) ? 'si' : ''} aria-pressed={dias.includes(d) ? 'true' : 'false'} onClick={() => tocar(d)}>
          {dias.includes(d) && <Icono n="hecho" />}<span>{diaCorto(d)}</span>
        </button>
      ))}
    </div>
  );
}

export function HojaCompra({ entradas, recetario, lunes, esCoach = false, platos = [], alCerrar }) {
  const { aviso } = useApp();
  const hoy = hoyISO();
  const conMenu = diasConMenu(entradas, lunes);
  const [dias, setDias] = useState(() => { const d = diasDeSerie(entradas, lunes, hoy); return d.length ? d : conMenu; });
  const [casaPref, setCasa] = usePreferencia(CLAVE_CASA, 1);
  const [tengoPref, setTengo] = usePreferencia(CLAVE_TENGO, []);
  const [manoPref, setMano] = usePreferencia(claveMano(lunes), []);
  const [tachados, setTachados] = usePreferencia(`fbe-compra-${lunes}`, []);
  const [abiertos, setAbiertos] = useState([]);
  const [nuevo, setNuevo] = useState('');
  const [taper, setTaper] = useState(false);
  const casa = esCoach ? 1 : limpiarCasa(casaPref), tengo = esCoach ? [] : limpiarTengo(tengoPref), mano = esCoach ? [] : limpiarMano(manoPref);
  const lista = listaDeLaCasa({ entradas, recetas: recetario.recetas, asignaciones: recetario.asignaciones, dias, casa, tengo, mano });
  const alternar = (k) => setTachados(tachados.includes(k) ? tachados.filter((x) => x !== k) : [...tachados, k]);
  const desplegar = (k) => setAbiertos(abiertos.includes(k) ? abiertos.filter((x) => x !== k) : [...abiertos, k]);
  const anadir = (ev) => { ev?.preventDefault?.(); if (!nuevo.trim()) return; setMano(anadirAMano(mano, nuevo)); setNuevo(''); };
  const titulo = `Lista de la compra, ${dias.length === conMenu.length ? rangoSemana(lunes) : enFrase(dias.map(diaCorto))}`;
  // (10/12/2026, tus platos) lo que llevan sus platos de esos dias (los que tienen «Que lleva»); lo demas escrito, «sin receta»
  const dePlatos = platosEnElMenu(deLosDias(entradas, dias), platos);
  const conLineas = new Set(dePlatos.map((g) => normalPlato(g.plato.nombre)));
  const libres = lista.libres.filter((t) => !conLineas.has(normalPlato(t)));
  const texto = () => textoParaCompartir({ ...lista, libres }, { titulo, tachados, casa, platos: dePlatos });
  const compartir = async () => {
    try { await navigator.share({ title: 'Lista de la compra', text: texto() }); } catch (e) {
      // (si cierra la hoja de compartir no pasa nada; si el movil no deja, se copia)
      if (e?.name !== 'AbortError') aviso((await copiar(texto())) ? 'Lista copiada: pégala donde quieras' : 'No se ha podido compartir');
    }
  };
  const paraTaper = tardeDeTaper(deLosDias(entradas, dias), [...recetario.recetas, ...(recetario.equipo || [])], { casa });
  const quedan = textoPendiente(lista, tachados, dePlatos);
  const vacia = !lista.items.length && !lista.libres.length && !mano.length;
  let n = 0;
  return (
    <Hoja titulo="Lista de la compra" alCerrar={alCerrar}>
      <DiasDeLista conMenu={conMenu} dias={dias} alCambiar={setDias} />
      {!esCoach && (
        <div class="separa compra-casa">
          <span class="peq">Compras para{casa > 1 ? <span class="mini terciario" data-compra-casa=""> · los demás, la ración de la receta en comida y cena</span> : null}</span>
          <div style="max-width:150px"><Paso valor={casa} paso={1} min={1} max={MAX_CASA} dec={0} etiqueta="personas en casa" alCambiar={(v) => v && setCasa(limpiarCasa(v))} /></div>
        </div>
      )}
      {vacia ? <><Escena id="man-comida-compra" /><p class="peq secundario">{'No hay comidas en el menú para esos días.'}</p></> : (
        <>
          {quedan && <p class="mini secundario num compra-quedan" data-compra-quedan="" aria-live="polite">{quedan}</p>}
          {porSecciones(lista.comprar).map(({ seccion, items }) => (
            <div class="compra-seccion" key={seccion}>
              <h3 class="etq">{seccion}</h3>
              <ul class="lista-compra">
                {items.map((i) => {
                  const k = i.clave;
                  const id = `compra-detalle-${n++}`;
                  const abierto = abiertos.includes(k);
                  const varias = i.recetas.length > 1;
                  return (
                    <li key={k} class="compra-item">
                      <label class="casilla"><input type="checkbox" checked={tachados.includes(k)} onChange={() => alternar(k)} />
                        <span class={tachados.includes(k) ? 'tachado' : ''}>{i.nombre}{i.texto && <>: <strong class="compra-total">{i.texto}</strong></>}
                          {!varias && <span class="mini terciario compra-de"><span class="compra-pt"> · </span>{i.recetas[0]}</span>}</span>
                      </label>
                      {varias && (
                        <button type="button" class="btn-texto compra-recetas" aria-expanded={abierto ? 'true' : 'false'} aria-controls={abierto ? id : undefined}
                          aria-label={`${i.nombre}: en ${i.recetas.length} recetas`} onClick={() => desplegar(k)}>
                          en {i.recetas.length} recetas <Icono n={abierto ? 'arriba' : 'abajo'} />
                        </button>
                      )}
                      {varias && abierto && (
                        <ul id={id} class="compra-detalle">
                          {i.detalle.map((d) => <li key={d.receta}>{d.receta}{d.texto ? `: ${d.texto}` : ''}</li>)}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {!esCoach && (
            <div class="compra-seccion compra-mano" data-compra-mano="">
              <h3 class="etq">{'Además'}</h3>
              {mano.length > 0 && (
                <ul class="lista-compra">
                  {mano.map((t) => {
                    const k = `mano:${t}`;
                    return (
                      <li key={k} class="compra-item">
                        <label class="casilla"><input type="checkbox" checked={tachados.includes(k)} onChange={() => alternar(k)} /><span class={tachados.includes(k) ? 'tachado' : ''}>{t}</span></label>
                        <button type="button" class="btn-texto compra-recetas" aria-label={`Quitar ${t} de la lista`} onClick={() => { setMano(quitarDeMano(mano, t)); if (tachados.includes(k)) alternar(k); }}>Quitar</button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <form class="compra-anadir" onSubmit={anadir}>
                <label class="sr" for="compra-nuevo">{'Añadir algo más a la lista'}</label>
                <input id="compra-nuevo" class="entrada" type="text" maxLength={LARGO_MANO * 4} autocomplete="off" enterkeyhint="done" placeholder={'Añadir algo más: café, papel de cocina…'} value={nuevo} onInput={(ev) => setNuevo(ev.currentTarget.value)} />
                <button type="submit" class="btn" disabled={!nuevo.trim()}><Icono n="mas" /> {'Añadir'}</button>
              </form>
            </div>
          )}
          {dePlatos.length > 0 && (
            <div class="compra-seccion mip-compra" data-compra-platos="">
              <h3 class="etq">{esCoach ? 'De sus platos' : 'De tus platos'}</h3>
              {dePlatos.map((g) => (
                <div key={g.plato.id} class="mip-compra-plato">
                  <p class="mini secundario"><strong>{g.plato.nombre}</strong>{g.veces > 1 ? <span class="num"> · {g.veces} veces</span> : ''}</p>
                  <ul class="lista-compra">
                    {g.lineas.map((l) => {
                      const k = clavePlatoCompra(g.plato.id, l);
                      return <li key={k} class="compra-item"><label class="casilla"><input type="checkbox" checked={tachados.includes(k)} onChange={() => alternar(k)} /><span class={tachados.includes(k) ? 'tachado' : ''}>{l}</span></label></li>;
                    })}
                  </ul>
                </div>
              ))}
              <p class="mini terciario">{'Las cantidades son las de una vez, como las escribiste: no se suman con las de las recetas.'}</p>
            </div>
          )}
          {libres.length > 0 && <p class="mini terciario">Sin receta (no suman ingredientes): {libres.join(', ')}.</p>}
          {!esCoach && lista.items.length > 0 && (
            <details class="compra-tengo" data-compra-tengo="">
              <summary><span>Lo que siempre tienes en casa{lista.enCasa.length ? ` (${lista.enCasa.length})` : ''}</span><Icono n="abajo" /></summary>
              <div class="pila-s">
                <p class="mini secundario">{'Toca lo que nunca te falta (el aceite, la sal, las especias…) y dejará de salir en tus listas. Se guarda en este móvil.'}</p>
                <div class="alim-chips" role="group" aria-label="Lo que siempre tienes en casa">
                  {[...lista.enCasa, ...lista.comprar].map((i) => {
                    const si = tengo.includes(i.clave);
                    return (
                      <button type="button" key={i.clave} class="alim-chip compra-chip" data-tengo={i.clave} data-estado={si ? 'si' : ''} aria-pressed={si ? 'true' : 'false'} onClick={() => setTengo(alternarTengo(tengo, i.clave))}>
                        {si && <Icono n="hecho" />}<span>{i.nombre}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </details>
          )}
          <div class="fila-envolver compra-acciones">
            {puedeCompartir() && <button type="button" class="btn btn-primario" data-compra-compartir="" onClick={compartir}><Icono n="compartir" /> Compartir</button>}
            <button type="button" class="btn" onClick={async () => aviso((await copiar(texto())) ? 'Lista copiada: pégala donde quieras' : 'No se ha podido copiar')}><Icono n="copiar" /> Copiar la lista</button>
            {paraTaper.length > 0 && <button type="button" class="btn" data-compra-taper="" onClick={() => setTaper(true)}><Icono n="reloj" /> {'Tarde de táper'}</button>}
          </div>
          <p class="mini terciario">{'Las cantidades salen de tus recetas y de las raciones que has puesto en el menú, sumadas aunque cada receta lo escriba a su manera (las cucharadas, en ml) y redondeadas para comprar.'}</p>
        </>
      )}
      {taper && <HojaTaper entradas={deLosDias(entradas, dias)} recetario={recetario} lunes={lunes} casa={casa} alCerrar={() => setTaper(false)} />}
    </Hoja>
  );
}

// «Tu tarde de taper»: lo que conviene dejar hecho de una vez con el menu de esos dias, de lo que mas tarda a lo que menos
export function HojaTaper({ entradas, recetario, lunes, casa = 1, esCoach = false, alCerrar }) {
  const lista = tardeDeTaper(entradas, [...recetario.recetas, ...(recetario.equipo || [])], { casa: esCoach ? 1 : casa });
  const [hechas, setHechas] = usePreferencia(`fbe-taper-${lunes}`, []);
  const alternar = (id) => setHechas(hechas.includes(id) ? hechas.filter((x) => x !== id) : [...hechas, id]);
  return (
    <Hoja titulo={'Tu tarde de táper'} alCerrar={alCerrar}>
      <Escena id="comida-taper" />
      {!lista.length ? <p class="peq secundario">{'Con el menú de estos días no hay nada que convenga dejar hecho de antemano.'}</p> : (
        <div class="pila">
          <p class="peq">{lista.length === 1 ? 'Una receta de tu menú se puede dejar hecha de una vez.' : `${lista.length} recetas de tu menú se pueden dejar hechas de una vez.`} {lista.length > 1 && 'Empieza por la que más tarda y, mientras se hace, prepara las demás.'}</p>
          <ol class="taper-lista" data-taper="">
            {lista.map((x) => {
              const hecha = hechas.includes(x.id);
              return (
                <li key={x.id} class="taper-item" data-taper-receta={x.id}>
                  <label class="casilla"><input type="checkbox" checked={hecha} onChange={() => alternar(x.id)} />
                    <span class="pila-xs">
                      <strong class={hecha ? 'tachado' : ''}>{x.nombre}</strong>
                      <span class="mini secundario num">{[x.tiempo, `${num(x.raciones, 2)} ${x.raciones === 1 ? 'ración' : 'raciones'}`, `${textoVecesTaper(x)}: ${enFrase(x.dias.map(diaCorto))}`].filter(Boolean).join(' · ')}</span>
                      <span class="mini terciario">{porQueTaper(x)}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ol>
          <p class="mini terciario">{'Sale de lo que dice cada receta del recetario (si es para varios días) y de las que repites en el menú. Cómo guardarla y cuánto aguanta, en la nota de cada receta.'}</p>
        </div>
      )}
    </Hoja>
  );
}

// Imprimir un trozo de la pantalla: una copia suya, sola en la pagina (dentro de una hoja se cortaria al pasar de pagina)
function imprimirNodo(nodo) {
  if (!nodo || typeof window === 'undefined') return;
  document.querySelector('body > .papel-imprimir')?.remove();
  const papel = document.createElement('div');
  papel.className = 'papel-imprimir';
  papel.appendChild(nodo.cloneNode(true));
  document.body.appendChild(papel);
  document.documentElement.setAttribute('data-imprimir-papel', '');
  const fin = () => { document.documentElement.removeAttribute('data-imprimir-papel'); papel.remove(); window.removeEventListener('afterprint', fin); };
  window.addEventListener('afterprint', fin);
  window.print();
  setTimeout(fin, 60000);
}

// La semana en una pagina: el plan, el menu de cada dia y, si se quiere, la lista de la compra
export function HojaMenuPapel({ entradas, recetario, lunes, planes = [], nombre = '', esCoach = false, alCerrar }) {
  const hoy = hoyISO();
  const [conLista, setConLista] = useState(true);
  const [casaPref] = usePreferencia(CLAVE_CASA, 1);
  const [tengoPref] = usePreferencia(CLAVE_TENGO, []);
  const [manoPref] = usePreferencia(claveMano(lunes), []);
  const casa = esCoach ? 1 : limpiarCasa(casaPref);
  const dias = menuEnPapel(entradas, lunes, recetario.tomas);
  const lista = listaDeLaCasa({ entradas, recetas: recetario.recetas, asignaciones: recetario.asignaciones, casa, tengo: esCoach ? [] : tengoPref, mano: esCoach ? [] : manoPref });
  const obj = objetivoDelDia(planVigente(planes, hoy), true);
  const papel = useRef(null);
  return (
    <Hoja titulo={'Tu semana, en papel'} alCerrar={alCerrar} ancho>
      <div class="pila">
        <Escena id="comida-semana-papel" />
        <article class="menu-papel" ref={papel} aria-label={'El menú de la semana'}>
          <h3>{'Menú de la semana'}</h3>
          <p class="peq">{[nombre, rangoSemana(lunes)].filter(Boolean).join(' · ')}</p>
          {obj?.kcal != null && <p class="peq num">Tu plan: {fmtKcal(obj.kcal)} kcal{obj.proteina != null ? ` · ${num(obj.proteina, 0)} g de proteína` : ''} al día.</p>}
          <table class="informe-tabla menu-papel-tabla">
            <tbody>
              {dias.map((d) => (
                <tr key={d.fecha}>
                  <th scope="row">{fmtConDia(d.fecha)}{d.total.conDatos > 0 && <span class="mini num menu-papel-total">{fmtKcal(d.total.kcal)} kcal · P {num(d.total.proteina_g, 0)} g</span>}</th>
                  <td>{d.tomas.map((t) => <p key={t.toma}><strong>{t.nombre}:</strong> {t.lineas.join(' + ')}</p>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {conLista && (lista.comprar.length > 0 || lista.mano.length > 0) && (
            <section class="menu-papel-lista">
              <h3>Lista de la compra{casa > 1 ? ` (para ${casa})` : ''}</h3>
              {porSecciones(lista.comprar).map(({ seccion, items }) => <p key={seccion} class="peq"><strong>{seccion}:</strong> {items.map(lineaCompra).join('; ')}.</p>)}
              {lista.mano.length > 0 && <p class="peq"><strong>{'Además:'}</strong> {lista.mano.join('; ')}.</p>}
            </section>
          )}
        </article>
        <label class="casilla"><input type="checkbox" checked={conLista} onChange={() => setConLista(!conLista)} /><span>Con la lista de la compra</span></label>
        <p class="peq secundario">{'Se prepara en tu móvil y no se manda a nadie: guárdalo en PDF para enviárselo a quien cocina, o imprímelo para la nevera.'}</p>
        <button type="button" class="btn btn-primario" data-menu-imprimir="" disabled={!dias.length} onClick={() => imprimirNodo(papel.current)}><Icono n="descargar" /> Guardar en PDF o imprimir</button>
      </div>
    </Hoja>
  );
}
