// (24/12/2026, encargo de Pelayo: «que a cada ejercicio le añadiéramos un apartado de material necesario») Lo que hace falta para un
// ejercicio, con su imagen: las piezas sueltas (hechas en 3D, scripts/material/) y, si es de máquina, las fotos de las del directorio
// donde se hace. Sale en la ficha del ejercicio, en su técnica durante la sesión y en la biblioteca del coach. Lógica en logica/piezas.js.
import { useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from './comunes.jsx';
import { Imagen } from './Imagen.jsx';
import { HojaMaquina, DibujoMaquina } from './Maquina.jsx';
import { anadirImagenes } from '../logica/imagenes.js';
import { kilosVacio, tipoMaquina } from '../logica/maquinas.js';
import { PIEZAS, imagenPieza, maquinasPara, materialDeEjercicio } from '../logica/piezas.js';
import { cargarMaquinas, fotoMaquina } from '../datos/api-maquinas.js';
import { copia } from '../datos/copia.js';
import { alliDe, apuntarAjustes, LISTA_MATERIAL as MATERIAL } from '../datos/api-ajustes.js';
import { ajusteEn, camposDe, sitioDe, textoAjuste } from '../logica/ajustes-maquina.js';
import { avisoSitio } from '../logica/alli.js';
import { AjustesPuestos, HojaAjustes } from './AjustesMaquina.jsx';
import LISTA from '../datos/imagenes-material.json';
import { vibrar } from './hapticos.js';

anadirImagenes(LISTA);
const MAX = 12;

// atletaId: de quién es la ficha (para poner delante la máquina de su gimnasio, si ha dicho cuál es). titulo: el de la sección, o null
export function MaterialEjercicio({ ejercicio, atletaId = null, titulo = 'Material' }) {
  const [ver, setVer] = useState(null);           // { tipos, modelo, titulo }
  const { backend, atleta, cola } = useApp(), suyo = !!atletaId && atleta?.id === atletaId;
  const m = useMemo(() => materialDeEjercicio(ejercicio, MATERIAL), [ejercicio.id, ejercicio.nombre]);
  // (24/12/2026) su gimnasio: cuál es su máquina, si allí falta algo y los ajustes que tiene apuntados
  const a = useCarga(() => (atletaId ? alliDe(backend, atletaId, { cola, movil: copia() }).catch(() => null) : Promise.resolve(null)), [atletaId]);
  const [ajustando, setAjustando] = useState(false);
  const gim = a.datos?.gim || null, sitio = sitioDe('gimnasio', gim), puestos = a.datos?.ajustes[ejercicio.id] || null, sePuedeAjustar = suyo && a.datos && camposDe(ejercicio, MATERIAL).length > 0;
  const falta = gim ? avisoSitio(ejercicio, MATERIAL, { tipo: 'gimnasio', hay: gim.hay }, { coach: !suyo }) : '';
  if (!m) return titulo ? null : <p class="peq secundario">De este ejercicio no sabemos qué material pide.</p>;
  const nada = m.opciones.length === 1 && !m.opciones[0].piezas.length && !m.opciones[0].tipos.length;
  return (
    <section class="mat-sec" aria-label="Material necesario">
      {titulo && <h3 class="mat-t">{titulo}</h3>}
      {nada ? <p class="peq">{m.nota || 'Nada: solo tu cuerpo.'}</p> : m.opciones.map((op, i) => (
        <div key={i} class="mat-op">
          {i > 0 && <p class="mat-o">{op.tipos.length ? 'O en máquina' : 'O bien'}</p>}
          {op.tipos.length > 0 ? <EnMaquina tipos={op.tipos} suyas={Object.values(gim?.maquinas || {})} alVer={setVer} />
            : <ul class="mat-piezas">{op.piezas.map((k) => <Pieza key={k} k={k} alVer={setVer} />)}</ul>}
        </div>
      ))}
      {!nada && m.nota && <p class="peq secundario">{m.nota}</p>}
      {falta && <p class="mat-falta"><Icono n="ubicacion" width="16" height="16" /><span>{falta}.</span></p>}
      {ajusteEn(puestos, sitio) ? (suyo ? <AjustesPuestos valor={puestos} sitio={sitio} alAbrir={() => setAjustando(true)} /> : <p class="peq">Sus ajustes: {textoAjuste(ajusteEn(puestos, sitio))}.</p>)
        : sePuedeAjustar && !falta && <button type="button" class="btn btn-peq mat-todas" onClick={() => setAjustando(true)}><Icono n="ajustes" /> Apuntar tus ajustes</button>}
      {ajustando && <HojaAjustes ejercicio={ejercicio} lista={MATERIAL} valor={puestos} sitio={sitio} alCerrar={() => setAjustando(false)}
        alGuardar={async (d) => { await apuntarAjustes({ backend, cola }, atletaId, ejercicio.id, sitio, d); a.recargar(true); }} />}
      {ver && <HojaMaquina key={ver.modelo?.id || ver.tipos.join()} {...ver} alCerrar={() => setVer(null)} />}
    </section>
  );
}

function Pieza({ k, alVer }) {
  const [nombre, tipo] = PIEZAS[k];
  const dentro = <><Imagen id={imagenPieza(k)} clase="mat-img" tamanos="112px" /><span class="mat-n">{nombre}</span></>;
  // (las que son una máquina del directorio se abren: qué modelos hay)
  return <li>{tipo ? <button type="button" class="mat-pieza mat-abre" data-pieza={k} onClick={() => { vibrar('elegir'); alVer({ tipos: [tipo], titulo: nombre }); }}>{dentro}</button> : <div class="mat-pieza" data-pieza={k}>{dentro}</div>}</li>;
}

function EnMaquina({ tipos, suyas, alVer }) {
  const x = useCarga(() => cargarMaquinas().catch(() => null), []);
  const v = useMemo(() => (x.datos ? maquinasPara(x.datos, tipos, suyas) : null), [x.datos, tipos.join(), suyas.join()]);
  const marca = (y) => x.datos.marcas.find((m) => m.clave === y.marca)?.nombre;
  // (sin la lista, sin conexión o sin ninguna con foto todavía: el dibujo de la casa de cada tipo)
  if (!v || !v.vistas.length) {
    return <ul class="mat-piezas">{tipos.map((t) => <li key={t}><button type="button" class="mat-pieza mat-abre" data-tipo={t} onClick={() => { vibrar('elegir'); alVer({ tipos: [t] }); }}><DibujoMaquina tipos={t} clase="mat-img mat-dibujo" tamanos="112px" /><span class="mat-n">{tipoMaquina(t).nombre}</span></button></li>)}</ul>;
  }
  return (
    <>
      <ul class="mat-piezas mat-fotos">{v.vistas.slice(0, MAX).map((y) => (
        <li key={y.id}><button type="button" class="mat-pieza mat-abre" data-maquina={y.id} onClick={() => { vibrar('elegir'); alVer({ tipos: y.tipos, modelo: y }); }}>
          {fotoMaquina(y) ? <img class="mat-img" src={fotoMaquina(y, true)} alt="" width="112" height="88" loading="lazy" /> : <DibujoMaquina tipos={y.tipos} clase="mat-img mat-dibujo" tamanos="112px" />}
          <span class="mat-n">{marca(y)}<span class="mini secundario">{y.nombre}</span></span>
          {suyas.includes(y.id) && <span class="mat-tuya"><Icono n="hecho" width="16" height="16" /> La de tu gimnasio</span>}
          {suyas.includes(y.id) && y.vacio && <span class="mini secundario">Sin discos, {kilosVacio(y)}</span>}
        </button></li>
      ))}</ul>
      <button type="button" class="btn-texto mat-todas" onClick={() => { vibrar('elegir'); alVer({ tipos }); }}>Ver las {v.total} máquinas donde se hace</button>
    </>
  );
}
