// (28/12/2026) Ajustes → «Widgets»: los tres de la app de Android («Hoy», «Lo de hoy» y «Tu semana»), con un botón para
// poner cada uno en la pantalla de inicio (Android lo pregunta con su propia ventana). Si el móvil no deja ponerlos desde
// la app, cómo se ponen a mano. Solo con una compilación que los traiga (nativa/android/.../FbeWidgetsPlugin.kt).
import { useEffect, useState } from 'preact/hooks';
import { Hoja, Icono, useApp } from './comunes.jsx';
import { pluginNativo } from './nativo.js';
import { Imagen } from './Imagen.jsx';
import { anadirImagenes } from '../logica/imagenes.js';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
anadirImagenes(LISTA_TROZOS);

const WIDGETS = [
  ['hoy', 'hoy', 'Hoy', 'Tu sesión de hoy y lo que te falta.'],
  ['lodehoy', 'hecho', 'Lo de hoy', 'Tus suplementos y protocolos. Los marcas ahí mismo, sin abrir la app.'],
  ['semana', 'semana', 'Tu semana', 'Las sesiones que llevas y tu racha.'],
];

export function HojaWidgetsAndroid({ alCerrar }) {
  const { aviso } = useApp();
  const [estado, setEstado] = useState(null);   // { puede, puestos }
  const P = pluginNativo('FbeWidgetsAndroid');
  useEffect(() => {
    let vivo = true;
    const leer = () => { Promise.resolve(P?.estado?.()).then((e) => { if (vivo && e) setEstado(e); }).catch(() => {}); };
    leer();
    // (al volver de la ventana de Android, si se ha puesto)
    const alVolver = () => { if (document.visibilityState === 'visible') leer(); };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', alVolver);
    return () => { vivo = false; document.removeEventListener('visibilitychange', alVolver); window.removeEventListener('focus', alVolver); };
  }, []);
  const poner = async (cual) => {
    const r = await Promise.resolve(P?.poner?.({ cual })).catch(() => null);
    if (!r?.ok) { setEstado((e) => ({ ...(e || {}), puede: false })); aviso('Tu móvil no deja ponerlo desde la app. Abajo tienes cómo hacerlo.'); }
  };
  return (
    <Hoja titulo="Widgets" alCerrar={alCerrar}>
      <Imagen id="widgets-android" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
      <p class="peq secundario">Tu sesión y tu semana en la pantalla de inicio del móvil, sin abrir la app.</p>
      <ul class="lista pila-xs">
        {WIDGETS.map(([id, icono, titulo, texto]) => (
          <li key={id} class="fila" style="padding-block:var(--esp-12)">
            <Icono n={icono} />
            <span class="pila-xs" style="flex:1;min-width:0">
              <strong>{titulo}</strong>
              <span class="peq secundario">{texto}</span>
              {estado?.puestos?.[id] > 0 && <span class="mini secundario">Ya lo tienes puesto.</span>}
            </span>
            {estado?.puede && <button type="button" class="btn btn-peq" aria-label={`Poner el widget «${titulo}»`} onClick={() => poner(id)}>Poner</button>}
          </li>
        ))}
      </ul>
      {estado && !estado.puede && <p class="peq">Para ponerlos, mantén el dedo en un hueco de tu pantalla de inicio, toca «Widgets» y busca FBE Equipo.</p>}
      {estado?.puede && <p class="mini secundario">Para cambiarle el tamaño, mantén el dedo sobre el widget y estira de sus bordes.</p>}
    </Hoja>
  );
}
