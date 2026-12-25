// Comer fuera (v0.174, migración 079; aparte del arranque desde el 24/12/2026): la hoja de apuntarla y su pauta, según el tipo de sitio
// (logica/fuera-sitios.js), la cadena (logica/cadenas-fuera.js) o el súper, para comer sin cocinar (logica/super-fuera.js).
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Hoja, Icono, Segmentos } from './comunes.jsx';
import { NOMBRE_TOMA, ordenarTomas } from '../logica/comidas.js';
import { pautaFuera, proteinaPorComida, FUERA_POR_SITIO, SITIOS_FUERA, sitioDeTexto, nombreDeSitio, esComidaPrincipal } from '../logica/platos.js';
import { pautaDeSitio, CIERRE_FUERA } from '../logica/fuera-sitios.js';
import { CADENAS, cadenaDeTexto, cadenaPorId, pautaDeCadena } from '../logica/cadenas-fuera.js';
import { momentoDe, pautaDeSuper, superDeTexto, superPorId } from '../logica/super-fuera.js';
import SUPER from '../datos/super.json';
import SIN_FOTO from '../datos/super-sin-foto.json';
import { objetivoDelDia } from '../logica/nutricion.js';
import { hoyISO } from '../logica/fechas.js';
// (24/12/2026) la foto de cada plato de las cadenas (genéricas, sin marca: orientativas), con este trozo
import { Imagen, hayImagen } from './Imagen.jsx';
import { anadirImagenes } from '../logica/imagenes.js';
import LISTA_CADENAS from '../datos/imagenes-cadenas.json';
import FOTOS_CADENAS from '../datos/cadenas-fotos.json';
anadirImagenes(LISTA_CADENAS);

const cifra = (x) => <>{x.llega && <span class="cad-marca"><Icono n="hecho" /><span class="sr">Llega: </span></span>}<b class="cad-cifra-b">{x.proteina} g</b> prot. · {x.kcal.toLocaleString('es-ES')} kcal</>;
const Platos = ({ xs, fotos }) => (
  <ul class="cad-lista">{xs.map((x) => (
    <li key={x.nombre} class="cad-fila">
      {hayImagen(fotos?.[x.nombre]) && <span class="cad-marco" aria-hidden="true"><Imagen id={fotos?.[x.nombre]} tamanos="56px" inmediata /></span>}
      <span class="cad-plato"><span class="cad-nombre">{x.nombre}{x.sinCarne && <span class="cad-sin">sin carne</span>}</span>{x.kcal != null && <span class="cad-cifra">{cifra(x)}</span>}</span>
    </li>))}</ul>
);

// La pauta de una cadena. Las cifras, solo a quien cuenta kcal y sin antecedente de TCA (mientras no se sabe, sin ellas)
function PautaCadena({ cadena, g, conKcal, atletaId }) {
  const { api } = useApp();
  const tca = useCarga(() => (conKcal && api.esencialTca ? api.esencialTca(atletaId).catch(() => null) : Promise.resolve(null)), [atletaId, conKcal]);
  const p = pautaDeCadena(cadena, { cifras: conKcal && !tca.cargando && tca.datos !== true, g });
  const acompanar = p.acompanar.filter((x) => x.nombre), fotos = FOTOS_CADENAS[cadena.id];
  return (
    <section class="panel panel-pad pila-s pauta-fuera" aria-labelledby="pauta-fuera-t">
      <h3 id="pauta-fuera-t" class="h-panel">{p.titulo}</h3>
      <p class="peq">Lo que más proteína lleva para lo que suma{p.por ? <span class="terciario"> ({p.por})</span> : ''}:</p>
      <Platos xs={p.platos} fotos={fotos} />
      {p.llega && <p class="peq cad-llega">{p.llega}</p>}
      {acompanar.length > 0 && <><p class="peq">Para acompañar:</p><Platos xs={acompanar} fotos={fotos} /></>}
      <p class="peq">{p.consejo}</p>
      <p class="peq">{CIERRE_FUERA}</p>
      <p class="mini terciario">{p.fuente} <a href={p.url} target="_blank" rel="noopener noreferrer">{p.tabla}<span class="sr"> (se abre fuera de la app)</span></a>. Las fotos son orientativas.</p>
    </section>
  );
}

// (las fotos del súper van en la app, en super/: no se piden a nadie. En la demo de un solo archivo no están; si una no llega, sin hueco)
const CON_FOTOS = typeof __MAQUINAS__ === 'undefined' || !!__MAQUINAS__;
const fotoSuper = (codigo) => (CON_FOTOS && !SIN_FOTO.includes(codigo) ? `super/${codigo}.webp` : null);
// (25/12/2026) Lo que se puede coger en un súper sin cocinar: primero una propuesta entera y después la lista, para elegir. Con las cifras
// por la misma puerta que las cadenas
function PautaSuper({ s, toma, g, conKcal, atletaId }) {
  const { api } = useApp();
  const tca = useCarga(() => (conKcal && api.esencialTca ? api.esencialTca(atletaId).catch(() => null) : Promise.resolve(null)), [atletaId, conKcal]);
  const cifras = conKcal && !tca.cargando && tca.datos !== true;
  const p = pautaDeSuper(s, { momento: momentoDe(toma), cifras, g, visto: SUPER.visto }), j = p.juntos;
  return (
    <section class="panel panel-pad pila-s pauta-fuera cad-super" aria-labelledby="pauta-fuera-t">
      <h3 id="pauta-fuera-t" class="h-panel">{p.titulo}</h3>
      <div class="cad-juntos"><p class="peq"><b>Si no quieres pensar:</b></p>
        <ul class="cad-cosas">{j.cosas.map((x) => <li key={x.nombre}>{x.nombre}: <span class="secundario">{x.racion}</span></li>)}<li>{j.con}</li></ul>
        {j.kcal != null && <p class="cad-cifra">{cifra(j)}, <span class="terciario">sin contar {j.sin}</span></p>}</div>
      <p class="peq">O elige. Lo que más proteína lleva para lo que suma:</p>
      <ul class="cad-lista">{p.xs.map((x) => (
        <li key={x.nombre} class="cad-fila">{!CON_FOTOS ? null : !fotoSuper(x.codigo) ? <span class="cad-marco cad-vacio" aria-hidden="true"><Icono n="proteina" /></span> : <span class="cad-marco" aria-hidden="true"><img src={fotoSuper(x.codigo)} alt="" width="56" height="56" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.parentElement.hidden = true; }} /></span>}
          <span class="cad-plato"><span class="cad-nombre">{x.nombre}{x.sinCarne && toma !== 'desayuno' && momentoDe(toma) === 'c' && <span class="cad-sin">sin carne</span>}</span>
          <span class="cad-cifra">{x.kcal != null ? <>{cifra(x)} · <span class="terciario">{x.racion}</span></> : x.racion}</span></span></li>))}</ul>
      <p class="mini terciario">Su marca: {p.marca}. No está todo lo que venden. {p.fuente} <a href="https://es.openfoodfacts.org" target="_blank" rel="noopener noreferrer">Open Food Facts<span class="sr"> (se abre fuera de la app)</span></a>.{CON_FOTOS && <> Las fotos son de sus colaboradores, recortadas (<a href="https://creativecommons.org/licenses/by-sa/3.0/deed.es" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0<span class="sr"> (se abre fuera de la app)</span></a>).</>}</p>
    </section>
  );
}

// La pauta corta de comer fuera (en la hoja de apuntarla y al abrir esa comida). sitio: el tipo de sitio elegido; cadena: la elegida;
// texto: lo escrito al apuntarla (de ahí salen los dos al abrirla después)
export function PautaFuera({ toma, plan = null, tomas = [], sitio = null, cadena = null, elSuper = null, texto = null, atletaId = null }) {
  const { atleta } = useApp();
  const elSitio = FUERA_POR_SITIO ? (sitio || sitioDeTexto(texto)) : null;
  const o = objetivoDelDia(plan, true), g = proteinaPorComida(o?.proteina, tomas);
  const s = elSuper || superDeTexto(SUPER.supers, texto);
  if (s) return <PautaSuper s={s} toma={toma} g={g} conKcal={!!o?.kcal} atletaId={atletaId || atleta?.id} />;
  const c = esComidaPrincipal(toma) ? cadena || cadenaDeTexto(texto) : null;
  if (c) return <PautaCadena cadena={c} g={g} conKcal={!!o?.kcal} atletaId={atletaId || atleta?.id} />;
  const p = pautaFuera({ toma, proteina: g, sitio: elSitio, deSitio: pautaDeSitio });
  return (
    <section class="panel panel-pad pila-s pauta-fuera" aria-labelledby="pauta-fuera-t">
      <h3 id="pauta-fuera-t" class="h-panel">{p.titulo}</h3>
      <ol class="pauta-fuera-lista">{p.puntos.map((x) => <li key={x}>{x}</li>)}</ol>
    </section>
  );
}

const SITIOS = [...SITIOS_FUERA, ['cadena', 'Una cadena'], ['super', 'Un súper']];
// Comer fuera: la pauta y el botón de apuntarla (cuenta como hecha)
export function HojaFuera({ atletaId, fecha, toma = null, tomas = [], plan = null, alCerrar, alGuardado }) {
  const { api, aviso, atleta: yo } = useApp();
  const opciones = ordenarTomas(tomas.length ? tomas : [toma || 'comida']);
  const [laToma, setLaToma] = useState(opciones.includes(toma) ? toma : opciones[0]);
  const [texto, setTexto] = useState('');
  // (suelta 11) el tipo de sitio, solo en las comidas principales; si no escribe nada, queda apuntado con su nombre (o el de la cadena)
  const [sitio, setSitio] = useState(null);
  const [idCadena, setIdCadena] = useState(null);
  const conSitios = FUERA_POR_SITIO && esComidaPrincipal(laToma);
  const cadena = conSitios && sitio === 'cadena' ? cadenaPorId(idCadena) : null;
  // (25/12/2026) el súper vale para cualquier comida del día: es comer sin cocina
  const [idSuper, setIdSuper] = useState(null);
  const elSuper = sitio === 'super' ? superPorId(SUPER.supers, idSuper) : null;
  const [ocupado, una] = useUnaVez();
  // Un día que aún no ha llegado se apunta sin hacer (la marcará ese día)
  const futura = fecha > hoyISO();
  const guardar = () => una(async () => {
    try {
      await api.apuntarFuera(atletaId, { fecha, toma: laToma, texto: texto.trim() || (sitio === 'super' ? elSuper?.nombre || 'Del súper' : conSitios && (cadena?.nombre || nombreDeSitio(sitio))) || '', hecho: !futura });
      aviso(futura ? 'Apuntada en tu menú' : 'Apuntada: cuenta como hecha', 'ok');
      alGuardado?.(); alCerrar();
    } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <Hoja titulo="Como fuera" alCerrar={alCerrar}>
      <div class="pila">
        {opciones.length > 1 && <Segmentos etiqueta="Qué comida es" clase="plato-tomas" opciones={opciones.map((t) => [t, NOMBRE_TOMA[t]])} valor={laToma} alCambiar={(v) => v && setLaToma(v)} />}
        {conSitios ? <Segmentos etiqueta="Qué tipo de sitio es" clase="plato-tomas plato-sitios" opciones={SITIOS} valor={sitio} alCambiar={(v) => setSitio(v || null)} />
          : <button type="button" class="btn" onClick={() => setSitio(sitio === 'super' ? null : 'super')}>{sitio === 'super' ? 'No es del súper' : 'Coger algo en un súper'}</button>}
        {sitio === 'super' && <Segmentos etiqueta="Qué súper es" clase="plato-tomas plato-sitios" opciones={SUPER.supers.map((x) => [x.id, x.nombre])} valor={idSuper} alCambiar={(v) => setIdSuper(v || null)} />}
        {conSitios && sitio === 'cadena' && <Segmentos etiqueta="Qué cadena es" clase="plato-tomas plato-sitios" opciones={CADENAS.map((c) => [c.id, c.nombre])} valor={idCadena} alCambiar={(v) => setIdCadena(v || null)} />}
        {conSitios && sitio === 'cadena' && !cadena && hayImagen('cadenas-cabecera') && <span class="cad-bandeja" aria-hidden="true"><Imagen id="cadenas-cabecera" tamanos="(min-width: 700px) 600px, 100vw" inmediata /></span>}
        <PautaFuera toma={laToma} plan={plan} tomas={tomas} sitio={conSitios && sitio !== 'cadena' && sitio !== 'super' ? sitio : null} cadena={cadena} elSuper={elSuper} atletaId={atletaId} />
        <label class="campo"><span class="etq">Dónde o qué <span class="terciario">(si quieres)</span></span>
          <input class="entrada" maxLength={120} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Cena con amigos, menú del día, boda…" /></label>
        <button type="button" class="btn btn-primario" disabled={ocupado} onClick={guardar}><Icono n="hecho" /> {futura ? 'Apuntarla en el menú' : 'Apuntarla como hecha'}</button>
        <p class="mini terciario">{futura ? 'Ese día la marcas y cuenta como una comida hecha.' : 'Cuenta como una comida hecha de tu día.'}{yo?.modalidad === 'por_su_cuenta' ? '' : ' Tu coach verá que es fuera de casa.'}</p>
      </div>
    </Hoja>
  );
}
