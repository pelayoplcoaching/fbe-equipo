// (belleza 454 a 470, v0.294) Las piezas de la puerta: van con el trozo de la entrada (las usa ui/Entrada.jsx). Nada de
// aquí cambia lo que se pide ni lo que se envía: son los mismos campos, con su icono, su etiqueta que sube, sus casillas y
// sus gestos. Todo gesto tiene su versión quieta («reducir movimiento» lo decide la hoja de estilos).
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { avatarDe } from '../logica/paleta.js';

// Los trazos de la puerta que no están en los iconos de la app (así no pesan en el arranque)
const TRAZOS = {
  sobre: 'M4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9A1.5 1.5 0 0 1 4.5 6zM3.5 7.5l8.5 6 8.5-6',
  persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  llave: 'M8 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM11.5 12H21M18 12v3M15 12v2',
};
function Trazo({ n }) {
  if (!TRAZOS[n]) return <Icono n={n} />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={TRAZOS[n]} />
    </svg>
  );
}

// (454) Un campo de la puerta: su icono delante y la etiqueta dentro, que sube al escribir o al entrar en él
export function CampoPuerta({ id, etiqueta, icono = 'sobre', valor, alCambiar, ayuda = null, clase = '', children = null, ...resto }) {
  return (
    <div class={`campo pta-campo ${clase}`.trim()}>
      <span class="pta-marco" data-lleno={valor ? '' : undefined}>
        <span class="pta-ico" aria-hidden="true"><Trazo n={icono} /></span>
        <input id={id} class="entrada pta-entrada" value={valor} onInput={(e) => alCambiar(e.currentTarget.value)} {...resto} />
        <label for={id} class="pta-etq">{etiqueta}</label>
      </span>
      {children}
      {ayuda && <span class="ayuda">{ayuda}</span>}
    </div>
  );
}

// (460) El requisito de la contraseña nueva, a la vista: diez puntos que se van llenando (uno por carácter) y, al llegar,
// su marca. Con forma, no solo con color: el punto vacío es un aro y el lleno, un disco. Es un adorno de la frase
// «Al menos 10 caracteres.», que sigue escrita al lado.
export function DiezPuntos({ n = 0 }) {
  const hechos = Math.min(10, n);
  return (
    <span class="pta-diez" aria-hidden="true" data-ok={hechos >= 10 ? '' : undefined}>
      {Array.from({ length: 10 }, (_, i) => <i key={i} class={i < hechos ? 'pta-punto pta-punto-si' : 'pta-punto'} />)}
      <Icono n="hecho" />
    </span>
  );
}

// (461) Un código en casillas grandes. Debajo sigue habiendo un solo campo de verdad (el que rellena el móvil cuando
// propone el código del SMS o de la app, el que recibe lo pegado y el que lee el lector de pantalla): las casillas solo lo
// enseñan, cifra a cifra, con la siguiente marcada.
export function Casillas({ id, valor, alCambiar, n = 6, ...resto }) {
  const [foco, setFoco] = useState(false);
  const aqui = Math.min(valor.length, n - 1);
  return (
    <span class="pta-casillas" data-foco={foco ? '' : undefined} data-llenas={valor.length >= n ? '' : undefined}>
      <span class="pta-casillas-fila" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} class={`pta-casilla${i < valor.length ? ' pta-casilla-si' : ''}${foco && i === aqui ? ' pta-casilla-aqui' : ''}`}>{valor[i] || ''}</span>
        ))}
      </span>
      <input id={id} class="pta-casillas-campo" value={valor} maxLength={n + 1}
        onInput={(e) => alCambiar(e.currentTarget.value)} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)} {...resto} />
    </span>
  );
}

// (459) «Reenviar el enlace», con su cuenta atrás a la vista: el botón se va llenando mientras espera (una vez por minuto,
// como deja el servidor) y dice los segundos que faltan.
export function Reenviar({ alReenviar, segundos = 60 }) {
  const [espera, setEspera] = useState(0);
  const [hecho, setHecho] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!espera) return undefined;
    const t = setTimeout(() => setEspera((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [espera]);
  const reenviar = async () => {
    setError(null);
    try { await alReenviar(); setHecho(true); setEspera(segundos); } catch (e) { setError(e.message); }
  };
  return (
    <>
      {error && <div class="error" role="alert">{error}</div>}
      {hecho && <p class="peq" role="status">Te lo hemos vuelto a enviar.</p>}
      <button type="button" class={`btn pta-reenviar${espera > 0 ? ' pta-espera' : ''}`} disabled={espera > 0} onClick={reenviar} style={espera > 0 ? { '--pta-queda': String(espera / segundos) } : undefined}>
        <span class="pta-llena" aria-hidden="true" />
        <Icono n="enviar" /> {espera > 0 ? `Reenviar el enlace (${espera} s)` : 'Reenviar el enlace'}
      </button>
    </>
  );
}

// (459) El dibujo de «Revisa tu correo»: el sobre con el sello del lobo
export function DibujoCorreo() {
  if (!hayImagen('correo-enviado')) return null;
  return <Imagen id="correo-enviado" clase="pta-dibujo" tamanos="(min-width: 700px) 360px, 80vw" />;
}

// (463) Una persona de la demo, en su ficha: el avatar con su color (el mismo que tendrá dentro) y su papel en una pastilla
export function PersonaDemo({ nombre, rol, inicial, alEntrar }) {
  const corte = rol.indexOf(': ');
  const papel = corte > 0 ? rol.slice(0, corte) : '';
  const que = corte > 0 ? rol.slice(corte + 2) : rol;
  return (
    <button class="persona pta-persona" onClick={alEntrar}>
      <span class="avatar" aria-hidden="true" style={{ '--av': `var(--av-${avatarDe(nombre)})` }}>{inicial}</span>
      <span class="pta-persona-t">
        <strong>{nombre}</strong>
        <span class="rol">{papel && <span class="pta-papel">{papel}</span>} {que.charAt(0).toUpperCase() + que.slice(1)}</span>
      </span>
      <Icono n="derecha" width="20" height="20" />
    </button>
  );
}

// (457) Cuando el email o la contraseña no son: el campo tiembla una vez (al cambiar «fallo»)
export function useTiembla(fallo) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!fallo || !el) return undefined;
    el.classList.remove('pta-tiembla');
    void el.offsetWidth;
    el.classList.add('pta-tiembla');
    const t = setTimeout(() => el.classList.remove('pta-tiembla'), 600);
    return () => clearTimeout(t);
  }, [fallo]);
  return ref;
}

// (468) Los pasos de activar la cuenta, en una barra de tres tramos que se van encendiendo según se completa el formulario
export function BarraPasos({ pasos, hechos }) {
  return (
    <ol class="pta-pasos" aria-label={`Paso ${Math.min(pasos.length, hechos + 1)} de ${pasos.length}`}>
      {pasos.map((p, i) => (
        <li key={p} class={i < hechos ? 'pta-paso pta-paso-si' : i === hechos ? 'pta-paso pta-paso-aqui' : 'pta-paso'} aria-current={i === hechos ? 'step' : undefined}>
          <span class="pta-paso-b" aria-hidden="true" />
          <span class="pta-paso-t">{p}</span>
        </li>
      ))}
    </ol>
  );
}
