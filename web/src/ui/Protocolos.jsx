// Protocolos FBE (1/12/2026): la pantalla con las seis secciones y sus ilustraciones (logica/protocolos.js). Las secciones
// están vacías («Pronto») hasta que Pelayo apruebe el primer protocolo; entonces cada una enseña los suyos. Se carga aparte
// y su lista de imágenes viaja con ella (datos/imagenes-trozos.json), no con el arranque.
import { useState } from 'preact/hooks';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
import { anadirImagenes } from '../logica/imagenes.js';
import { Imagen } from './Imagen.jsx';
import { CabeceraGrande, Icono } from './comunes.jsx';
import { SECCIONES_PROTOCOLOS, IMG_PORTADA, IMG_PRONTO, protocolosDe, resumenSeccion } from '../logica/protocolos.js';

anadirImagenes(LISTA_TROZOS);

const arriba = () => window.scrollTo?.(0, 0);

export function Protocolos() {
  const [abierta, setAbierta] = useState(null);
  const sec = SECCIONES_PROTOCOLOS.find((s) => s.id === abierta) || null;
  return (
    <div class="contenido">
      <CabeceraGrande>
        <div class="titulo">
          <h1>{sec ? sec.titulo : 'Protocolos'}</h1>
          <div class="sub">{sec ? sec.frase : 'Hábitos con evidencia para dormir, recuperarte y rendir mejor'}</div>
        </div>
      </CabeceraGrande>
      {sec ? <Seccion sec={sec} alVolver={() => { setAbierta(null); arriba(); }} /> : (
        <div class="pila">
          <figure class="prot-portada"><Imagen id={IMG_PORTADA} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>
          <p class="secundario">Cada protocolo, revisado con los estudios: qué tiene base, cómo aplicarlo y cuándo te lo recuerda la app.</p>
          <ul class="prot-secciones" aria-label="Secciones">
            {SECCIONES_PROTOCOLOS.map((s) => {
              const n = protocolosDe(s.id).length;
              return (
                <li key={s.id}>
                  <button type="button" class="prot-tarjeta" data-seccion={s.id} onClick={() => { setAbierta(s.id); arriba(); }}>
                    <span class="prot-tarjeta-img"><Imagen id={s.img} clase="prot-img" tamanos="(min-width: 720px) 300px, 44vw" /></span>
                    <span class="prot-tarjeta-txt">
                      <strong>{s.titulo}</strong>
                      <span class="mini terciario">{s.frase}</span>
                      <span class={`chip ${n ? 'morado' : ''}`}>{resumenSeccion(s.id)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function Seccion({ sec, alVolver }) {
  const lista = protocolosDe(sec.id);
  return (
    <div class="pila">
      <button type="button" class="btn-texto" onClick={alVolver}><Icono n="atras" /> Todos los protocolos</button>
      <figure class="prot-portada"><Imagen id={sec.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>
      {lista.length ? (
        <ul class="prot-lista">{lista.map((p) => <li key={p.id}><strong>{p.titulo}</strong></li>)}</ul>
      ) : (
        <div class="panel prot-pronto">
          <span class="prot-pronto-img"><Imagen id={IMG_PRONTO} clase="prot-img" tamanos="(min-width: 720px) 420px, 80vw" /></span>
          <p class="prot-pronto-titulo"><strong>Pronto</strong></p>
          <p class="secundario">Aquí irán los protocolos de esta sección, revisados con la evidencia y listos para activar.</p>
        </div>
      )}
    </div>
  );
}
