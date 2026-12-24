// (24/12/2026, encargo de Pelayo) Una máquina, en pantalla: qué ejercicios de la biblioteca se hacen en ella (se abren desde aquí) y qué
// modelos hay de cada marca, con el enlace a su página. La usan la biblioteca del coach y «Tu gimnasio», donde quien entrena dice cuál es
// la suya. Los nombres son los de cada marca; las fotos, las que manda Pelayo, y las demás en la web de cada marca. Lógica en logica/maquinas.js.
import { useMemo, useState } from 'preact/hooks';
import { useCarga, Hoja, Icono, Cargando } from './comunes.jsx';
import { Imagen } from './Imagen.jsx';
import { anadirImagenes, imagenEjercicio } from '../logica/imagenes.js';
import LISTA_MAQUINAS from '../datos/imagenes-maquinas.json';
import { buscarMaquinas, deUnCarro, ejerciciosDe, imagenMaquina, kilosVacio, tipoMaquina } from '../logica/maquinas.js';
import { cargarMaquinas, fotoMaquina } from '../datos/api-maquinas.js';
import { vibrar } from './hapticos.js';

anadirImagenes(LISTA_MAQUINAS);

export const deQue = (y, nombre = '') => [nombre, y.serie, y.carga && y.carga.toLowerCase(), y.codigo].filter(Boolean).join(', ');
export const DibujoMaquina = ({ tipos, clase, tamanos = '64px' }) => <span class={clase} aria-hidden="true"><Imagen id={imagenMaquina(tipos)} clase="maq-img" tamanos={tamanos} alternativa={<Icono n="disco" />} /></span>;

// tipos: los de la máquina (o los de una casilla de «Tu gimnasio»). modelo: uno en concreto, o null. ejercicios: los de la biblioteca.
// alEjercicio(e): abrir su ficha. elegida / alElegir(y): solo en «Tu gimnasio», cuál es la suya
export function HojaMaquina({ tipos, titulo = null, modelo = null, ejercicios = null, alEjercicio, alCerrar, elegida = null, alElegir = null }) {
  const [uno, setUno] = useState(modelo);              // el modelo que está mirando
  const c = useCarga(() => cargarMaquinas(), []);
  const suyos = uno ? uno.tipos : tipos, marca = c.datos && uno && c.datos.marcas.find((m) => m.clave === uno.marca);
  const aqui = useMemo(() => (ejercicios ? ejerciciosDe(suyos, ejercicios) : []), [ejercicios, uno]);
  const foto = uno && fotoMaquina(uno);
  return (
    <Hoja titulo={uno ? uno.nombre : titulo || tipoMaquina(tipos[0])?.nombre} alCerrar={alCerrar}>
      <div class="pila maq-hoja">
        {foto ? <figure class="maq-foto"><img src={foto} alt={`${uno.nombre}, de ${marca?.nombre || ''}`} loading="eager" /><figcaption class="mini terciario">Foto: {uno.foto}</figcaption></figure>
          : imagenMaquina(suyos) && <DibujoMaquina tipos={suyos} clase="maq-grande" tamanos="240px" />}
        {uno && marca && (
          <>
            <p class="maq-de"><strong>{marca.nombre}</strong><span class="peq secundario">{[deQue(uno), suyos.map((k) => tipoMaquina(k)?.nombre).join(' y ')].filter(Boolean).join('. ')}</span></p>
            {uno.vacio && <p class="peq" data-vacio=""><strong>Sin discos pesa {kilosVacio(uno)}</strong>{uno.vacio.segun && ` (${uno.vacio.segun})`}. Es el dato de {marca.nombre}{deUnCarro(uno) && ', que lo da por brazo aunque el carro es uno solo'}. Sirve para comparar una máquina con otra: los kilos se apuntan como siempre.</p>}
            <div class="fila-envolver">
              {alElegir && (elegida === uno.id ? <button type="button" class="btn btn-peq" onClick={() => alElegir(null)}><Icono n="hecho" /> Es la de mi gimnasio</button> : <button type="button" class="btn btn-peq btn-primario" onClick={() => alElegir(uno)}>Es la de mi gimnasio</button>)}
              <a class="btn btn-peq" href={uno.url} target="_blank" rel="noopener">{foto ? `La página de ${marca.nombre}` : `Verla en la web de ${marca.nombre}`}</a>
            </div>
          </>
        )}
        {ejercicios && (
          <div><h3 class="maq-t">Lo que se hace en ella</h3>
            {aqui.length ? <ul class="maq-filas maq-ejs">{aqui.map((e) => <li key={e.id}><button type="button" class="maq-ej" onClick={() => { vibrar('elegir'); alEjercicio(e); }}><Imagen id={imagenEjercicio(e)} clase="maq-mini" tamanos="44px" alternativa={<span class="maq-mini" />} /><span>{e.nombre}</span><Icono n="derecha" /></button></li>)}</ul>
              : <p class="peq secundario">En la biblioteca no hay todavía ningún ejercicio en esta máquina.</p>}</div>
        )}
        {uno ? <button type="button" class="btn btn-peq maq-otras" onClick={() => setUno(null)}>Ver las demás de este tipo</button>
          : <ModelosDe carga={c} tipos={tipos} elegida={elegida} alElegir={alElegir} alVer={setUno} />}
      </div>
    </Hoja>
  );
}

// Los modelos de esos tipos, por marcas
function ModelosDe({ carga: c, tipos, elegida, alElegir, alVer }) {
  const [marca, setMarca] = useState('');
  const x = c.datos;
  if (c.error) return <div class="error" role="alert">{c.error.message} <button type="button" class="btn btn-peq" onClick={() => c.recargar()}>Probar otra vez</button></div>;
  if (!x) return <Cargando texto="Bajando la lista" />;
  const todas = [...new Set(tipos.flatMap((tipo) => buscarMaquinas(x, '', { tipo })))], marcas = x.marcas.filter((m) => todas.some((y) => y.marca === m.clave));
  return (
    <div class="pila">
      <h3 class="maq-t">{alElegir ? '¿Cuál es la de tu gimnasio?' : `${todas.length} ${todas.length === 1 ? 'modelo' : 'modelos'}`}</h3>
      {alElegir && <p class="peq secundario">El nombre suele estar en la propia máquina. Si no sale o no lo sabes, déjalo así.</p>}
      {marcas.length > 1 && <select class="entrada" aria-label="Marca" value={marca} onChange={(e) => setMarca(e.currentTarget.value)}><option value="">Todas las marcas</option>{marcas.map((m) => <option key={m.clave} value={m.clave}>{m.nombre} ({todas.filter((y) => y.marca === m.clave).length})</option>)}</select>}
      {marcas.filter((m) => !marca || m.clave === marca).map((m) => (
        <div key={m.clave}><h4 class="maq-marca">{m.nombre}</h4>
          <Modelos xs={todas.filter((y) => y.marca === m.clave)} elegida={elegida} alVer={alVer} /></div>
      ))}
    </div>
  );
}
// suelta: dentro de una tarjeta. marcaDe(y): su marca, cuando salen de varias
export const Modelos = ({ xs, elegida = null, marcaDe = null, suelta = false, alVer }) => <ul class={`maq-filas maq-lista${suelta ? ' maq-suelta' : ''}`}>{xs.map((y) => <FilaModelo key={y.id} y={y} marca={marcaDe?.(y) || ''} suya={elegida === y.id} alVer={() => alVer(y)} />)}</ul>;
function FilaModelo({ y, marca, suya, alVer }) {
  const foto = fotoMaquina(y, true);
  return (
    <li><button type="button" class={`maq-fila${foto ? ' maq-con-foto' : ''}`} data-maq={y.id} onClick={() => { vibrar('elegir'); alVer(); }}>
      {foto && <img class="maq-mini-foto" src={foto} alt="" width="84" height="66" loading="lazy" />}
      <span class="maq-nombre"><strong>{y.nombre}</strong>{deQue(y, marca) && <span class="peq secundario">{deQue(y, marca)}</span>}{y.vacio && <span class="peq secundario">Sin discos, {kilosVacio(y)}</span>}</span>{suya ? <span class="chip"><Icono n="hecho" /> La tuya</span> : <Icono n="derecha" />}
    </button></li>
  );
}
