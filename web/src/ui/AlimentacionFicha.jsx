// (9/12/2026) Lo de cada protocolo de Alimentación en su ficha (aprobado por Pelayo el 9/12, en el formulario: los tres extras):
//   · «Agua repartida en el día»: el contador de vasos (ContadorAgua.jsx).
//   · «Proteína en cada comida»: tu ración (la de tu plan; sin plan, 0,4 g por kilo con tu último peso; sin peso, «una ración
//     generosa»), «Recetas con tu ración» (abre el recetario del equipo con las que llegan, de más a menos proteína) y, si tu
//     coach te puso el hábito «Proteína», lo de hoy.
//   · «Medio plato de verdura y fruta entera»: lo de hoy del hábito «Raciones de fruta y verdura», si lo tienes.
//   · «Comida de verdad, casi siempre»: «¿Es ultraprocesado?», el escáner de la app con el grupo NOVA de Open Food Facts y los
//     ingredientes del producto (solo se manda el código; no se guarda nada).
// Solo enseña: nada de aquí cambia tu plan (si llevas plan de comida, tu plan manda).
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja } from './comunes.jsx';
import { Imagen } from './Imagen.jsx';
import { guardarPreferencia } from './preferencias.js';
import { pedirBusqueda } from './busqueda-pedida.js';
import { ContadorAgua } from './ContadorAgua.jsx';
import { leerAlimentacion } from '../datos/api-alimentacion.js';
import { hayRecetarioEquipo } from '../datos/recetario-equipo.js';
import { novaPorCodigo } from '../datos/productos.js';
import { codigoValido, limpiarCodigo } from '../logica/alimentos.js';
import { textoValor, fraccionHabito } from '../logica/habitos.js';
import { textoRacion, notaRacion, textoNova, NOVA, SIN_NOVA } from '../logica/alimentacion.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });

// Tu ración y tus hábitos de comida (recordados entre visitas)
export function useAlimentacion(activo = true) {
  const { backend, atleta } = useApp();
  const id = atleta?.id || null;
  return useCarga(() => (activo && id ? leerAlimentacion(backend, id) : Promise.resolve(null)), [activo, id], { recuerdo: activo && id ? `alimentacion:${id}` : null });
}

// «Tu ración: 35 g de proteína», con de dónde sale
export function Racion({ racion, clase = '' }) {
  return (
    <p class={`ali-racion ${clase}`}>
      <span class="ali-racion-ico" aria-hidden="true"><Icono n="proteina" style={ico(16)} /></span>
      <span class="pila-xs"><span class="peq"><span class="secundario">Tu ración: </span><strong class="num">{textoRacion(racion)}</strong></span>
        <span class="mini terciario">{notaRacion(racion)}</span></span>
    </p>
  );
}

// Lo de hoy de un hábito de comida que te puso tu coach: «Tu hábito «Proteína»: hoy llevas 60 g de 120 g», con su barra
export function HabitoDeHoy({ h }) {
  if (!h) return null;
  const f = h.hoy == null ? 0 : fraccionHabito(h, Number(h.hoy));
  return (
    <div class="ali-habito" data-icono={h.icono}>
      <span class="peq"><Icono n={h.icono === 'verdura' ? 'verdura' : 'proteina'} style={ico(14, 'tinta-2')} /> {h.hoy == null
        ? `Tu hábito «${h.nombre}»: hoy, aún sin apuntar (meta, ${textoValor(h, h.objetivo)})`
        : `Tu hábito «${h.nombre}»: hoy llevas ${textoValor(h, Number(h.hoy))} de ${textoValor(h, h.objetivo)}`}</span>
      <span class="ali-habito-barra" style={`--f:${f}`} role="progressbar" aria-label={`Hábito «${h.nombre}» de hoy`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(f * 100)} />
    </div>
  );
}

// «Recetas con tu ración»: con la pestaña Recetas, allí; con Comidas, en su vista del recetario del equipo (si lo hay)
function BotonRecetas({ g, pestanas = [], irA = null }) {
  const { backend, atleta, propio } = useApp();
  const conComidas = pestanas.includes('comidas');
  const conRecetas = pestanas.includes('recetas');
  const hay = useCarga(() => (propio || !g ? Promise.resolve(false) : conRecetas ? Promise.resolve(true) : conComidas ? hayRecetarioEquipo({ backend }).catch(() => false) : Promise.resolve(false)),
    [propio, g, conRecetas, conComidas], { recuerdo: `ali-recetas:${atleta?.id}:${conRecetas ? 'r' : conComidas ? 'c' : '-'}` });
  if (!hay.datos || !irA) return null;
  const ir = () => {
    pedirBusqueda('recetas-proteina', String(g));
    if (!conRecetas) guardarPreferencia('fbe-comidas-vista', 'equipo');
    irA(conRecetas ? 'recetas' : 'comidas');
  };
  return <button type="button" class="btn btn-peq ali-recetas-b" onClick={ir}><Icono n="receta" style={ico(16)} /> Recetas con tu ración</button>;
}

// pestanas e irPestana: las de la app y cómo ir a una (adónde llevar «Recetas con tu ración»); puedeMarcar y alMarcar, para el agua
export function ExtraAlimentacion({ p, puedeMarcar = false, alMarcar = null, pestanas = [], irPestana = null }) {
  const { atleta } = useApp();
  const conDatos = ['proteina', 'verdura'].includes(p.id);
  const d = useAlimentacion(conDatos && !!atleta?.id);
  if (!atleta || atleta.estado === 'baja') return p.id === 'comida-real' ? <BotonNova /> : null;
  if (p.id === 'agua') return <ContadorAgua puedeMarcar={puedeMarcar} alMarcar={alMarcar} />;
  if (p.id === 'comida-real') return <BotonNova />;
  if (p.id === 'proteina') {
    const x = d.datos;
    return (
      <section class="panel panel-pad pila-s ali-ficha" aria-label="Tu ración">
        <Racion racion={x?.racion || null} />
        {x?.habitos?.proteina && <HabitoDeHoy h={x.habitos.proteina} />}
        {x?.racion && <BotonRecetas g={x.racion.g} pestanas={pestanas} irA={irPestana} />}
      </section>
    );
  }
  if (p.id === 'verdura') return d.datos?.habitos?.verdura ? <section class="panel panel-pad pila-s ali-ficha" aria-label="Lo de hoy"><HabitoDeHoy h={d.datos.habitos.verdura} /></section> : null;
  return null;
}

// «¿Es ultraprocesado?»: el botón y su hoja
function BotonNova() {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button type="button" class="btn btn-primario ali-nova-b" onClick={() => setAbierta(true)}><Icono n="camara" style={ico(16)} /> ¿Es ultraprocesado?</button>
      {abierta && <HojaNova alCerrar={() => setAbierta(false)} />}
    </>
  );
}

// El grupo NOVA en su escala (1 a 4), con el suyo marcado
function EscalaNova({ g }) {
  return (
    <ol class="ali-nova-escala" aria-label="Los cuatro grupos, de menos a más procesado">
      {[1, 2, 3, 4].map((k) => <li key={k} data-g={k} data-suyo={k === g ? '' : undefined} aria-current={k === g ? 'true' : undefined}><span class="num">{k}</span><span class="mini">{NOVA[k][0]}</span></li>)}
    </ol>
  );
}

function HojaNova({ alCerrar }) {
  const { backend } = useApp();
  const [vista, setVista] = useState('inicio');   // inicio | escanear | producto
  const [Escaner, setEscaner] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [prod, setProd] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const porCodigo = async (c) => {
    const limpio = limpiarCodigo(c);
    setError(null);
    if (!codigoValido(limpio)) { setError('Ese código no es de un producto: revisa los números (8 o 13 cifras).'); return; }
    setOcupado(true);
    try {
      const x = await novaPorCodigo(backend, limpio);
      if (x) { setProd(x); setVista('producto'); } else { setVista('inicio'); setError(`El código ${limpio} no está en Open Food Facts. Mira la etiqueta: si la lista es larga, lleva cosas que no tendrías en tu cocina o el azúcar sale entre los primeros, es ultraprocesado.`); }
    } catch (e) { setVista('inicio'); setError(e.message); }
    setOcupado(false);
  };
  // El escáner de la app (el de «Apuntar la nutrición»), que se carga solo al abrirlo
  const escanear = async () => {
    setError(null);
    try { const m = await import('./atleta/Productos.jsx'); setEscaner(() => m.Escaner); setVista('escanear'); } catch { setError('No se ha podido abrir el escáner: escribe los números del código.'); }
  };
  const n = prod ? textoNova(prod.nova) : null;
  return (
    <Hoja titulo="¿Es ultraprocesado?" alCerrar={alCerrar}>
      <div class="pila ali-nova">
        {vista === 'escanear' && Escaner ? (
          <Escaner alLeer={(c) => { setCodigo(c); setVista('inicio'); porCodigo(c); }} alCancelar={(msg) => { setVista('inicio'); if (msg) setError(msg); }} />
        ) : vista === 'producto' && prod ? (
          <>
            <button type="button" class="btn-texto ali-nova-otro" onClick={() => { setProd(null); setCodigo(''); setVista('inicio'); }}><Icono n="atras" style={ico(16)} /> Otro producto</button>
            <div class="producto-cab">
              {prod.imagen ? <img class="producto-foto" src={prod.imagen} alt="" width="56" height="56" loading="lazy" referrerpolicy="no-referrer" /> : <span class="producto-foto producto-foto-vacia" aria-hidden="true"><Icono n="carrito" /></span>}
              <div class="pila-xs"><strong>{prod.nombre}</strong>
                {(prod.marca || prod.cantidad) && <span class="mini terciario">{[prod.marca, prod.cantidad].filter(Boolean).join(' · ')}</span>}</div>
            </div>
            {n ? (
              <div class="ali-nova-res pila-s" data-g={n.grupo} role="status">
                <p class="ali-nova-grupo"><span class="ali-nova-n num" aria-hidden="true">{n.grupo}</span><span class="pila-xs"><strong>{n.titulo}</strong><span class="peq secundario">{n.texto}</span></span></p>
                <EscalaNova g={n.grupo} />
              </div>
            ) : <p class="peq ali-nova-sin" role="status">{SIN_NOVA}</p>}
            <section class="pila-xs" aria-label="Ingredientes">
              <h3 class="etq">Ingredientes</h3>
              <p class="peq secundario ali-nova-ing">{prod.ingredientes || 'Open Food Facts no trae sus ingredientes: míralos en la etiqueta.'}</p>
            </section>
            <p class="mini terciario">Clasificación (grupos NOVA) e ingredientes de <a href={`https://world.openfoodfacts.org/product/${prod.codigo}`} target="_blank" rel="noopener noreferrer">Open Food Facts</a>, una base abierta: revisa que cuadren con la etiqueta.</p>
          </>
        ) : (
          <>
            <p class="peq secundario">Escanea el código de barras de un producto: verás cómo lo clasifica Open Food Facts y qué ingredientes lleva. Solo se manda el código; no se guarda nada.</p>
            <Imagen id="escaner" clase="franja-ilu franja-hoja franja-escaner" tamanos="(min-width: 640px) 560px, 92vw" />
            <button type="button" class="btn btn-primario" disabled={ocupado} onClick={escanear}><Icono n="camara" style={ico(16)} /> Escanear el código</button>
            <form class="fila" onSubmit={(e) => { e.preventDefault(); porCodigo(codigo); }}>
              <label class="sr" for="ali-nova-codigo">Código de barras</label>
              <input id="ali-nova-codigo" class="entrada" inputMode="numeric" autocomplete="off" maxLength={20} value={codigo} onInput={(e) => setCodigo(e.currentTarget.value)} placeholder="O escribe los números del código" />
              <button type="submit" class="btn" disabled={ocupado || limpiarCodigo(codigo).length < 8}>Ver</button>
            </form>
            {ocupado && <p class="peq secundario" role="status">Buscando el producto…</p>}
            {error && <div class="error" role="alert">{error}</div>}
          </>
        )}
      </div>
    </Hoja>
  );
}
