// (10/12/2026) La tarjeta que invita a pasar a la app del App Store, en Hoy (donde va «Ponla en tu pantalla de inicio»).
// Va en su propio trozo (Hoy.jsx la pide con perezoso): solo sale en un iPhone, fuera de la app, a los atletas de la
// asesoría y cuando el enlace está puesto (logica/app-store.js).
import { Icono } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { AVISO_APP_STORE } from '../../logica/app-store.js';

export function AvisoAppStore({ enlace, alCerrar }) {
  const conImg = hayImagen('estado-instalar');
  return (
    <div class={`aviso-instalar${conImg ? ' amb-con-img' : ''}`} data-aviso-appstore="">
      {conImg ? <Imagen id="estado-instalar" clase="amb-instalar-img" tamanos="72px" alternativa={<Icono n="movil" />} /> : <Icono n="movil" />}
      <div class="pila-s">
        <strong>{AVISO_APP_STORE.titulo}</strong>
        <span class="peq secundario">{AVISO_APP_STORE.texto}</span>
        <span class="fila-envolver">
          <a class="btn btn-peq btn-primario" href={enlace} target="_blank" rel="noopener noreferrer" onClick={alCerrar}>{AVISO_APP_STORE.boton}</a>
          <button class="btn btn-peq plano" onClick={alCerrar}>Ahora no</button>
        </span>
      </div>
    </div>
  );
}
