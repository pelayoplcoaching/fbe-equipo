// Los vídeos que cierran el círculo (2/1/2027), encima de la caja de respuesta de un vídeo de técnica (solo el coach): lo que le
// dijiste la última vez de ese ejercicio y cómo va, con un toque. Se guarda al tocarlo y deja la respuesta escrita, para
// cambiarla o enviarla tal cual; lo que ya hubieras escrito no se toca. Lo pone Hilo.jsx, así que sale igual en Revisar,
// «Revisar la sesión», «Revisar seguidos», la revisión semanal y la ficha.
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icono, useApp, useCarga } from '../comunes.jsx';
import { circuloDe, guardarEstado, hay165 } from '../../datos/api-circulo.js';
import { AVISO_IGUAL, NOMBRE_ESTADO, citaDe, esDeFabrica, estadosPara, textoDe, vecesIgual } from '../../logica/circulo-tecnica.js';
import { fmtCorta } from '../../logica/fechas.js';

export function EstadoTecnica({ video, alTexto }) {
  const { api, backend, aviso } = useApp();
  const d = useCarga(async () => ((await hay165(backend)) ? circuloDe(api, backend, video) : null), [video.id]);
  const [tocado, setTocado] = useState(undefined);
  // En el ordenador va debajo del vídeo, con la respuesta: el vídeo le deja sitio (revision.css, --revdos-video, menos lo que ocupa esto)
  const caja = useRef(null);
  useLayoutEffect(() => {
    // (la columna: lo más cercano que tenga el vídeo dentro y baje por su cuenta; sin nombrar su clase, que es solo del coach)
    let col = caja.current?.parentElement;
    while (col && !col.querySelector('video')) col = col.parentElement;
    if (!col || getComputedStyle(col).overflowY !== 'auto') return undefined;
    const suyo = getComputedStyle(col.parentElement).getPropertyValue('--revdos-video').trim() || 'calc(100dvh - 26rem)';
    col.style.setProperty('--revdos-video', `calc(${suyo} - ${caja.current.offsetHeight + 10}px)`);
    return () => col.style.removeProperty('--revdos-video');
  });
  const x = d.datos;
  if (!x || !video.ejercicio_id) return null;
  const previo = x.anteriores.find((v) => v.texto) || null;
  const cita = previo ? citaDe(previo.texto) : '';
  const estado = tocado === undefined ? x.estado : tocado;
  const opciones = estadosPara(previo);
  const veces = vecesIgual(estado, x.anteriores);
  async function elegir(e) {
    const nuevo = estado === e ? null : e;
    const antes = estado;
    setTocado(nuevo);
    alTexto((t) => (esDeFabrica(t, previo?.texto) ? textoDe(nuevo, previo?.texto) : t));
    try { await guardarEstado(backend, video, nuevo); } catch (err) { setTocado(antes); aviso(err.message, 'error'); }
  }
  return (
    <div class="pila-xs estado-tecnica" ref={caja}>
      {cita && <p class="peq secundario">La última vez ({fmtCorta(previo.fecha)}) le dijiste: «{cita}»</p>}
      <div class="fila-envolver" role="group" aria-label={opciones.length === 3 ? 'Cómo va lo que le corregiste' : 'Cómo lo hace'}>
        {opciones.map((e) => (
          <button key={e} type="button" class="btn btn-peq" aria-pressed={estado === e ? 'true' : 'false'} onClick={() => elegir(e)}>{estado === e && <Icono n="hecho" />}{NOMBRE_ESTADO[e]}</button>
        ))}
      </div>
      {veces >= AVISO_IGUAL && <p class="peq" role="status"><Icono n="alerta" /> Van {veces} vídeos igual. Prueba con otra indicación o cambia el ejercicio.</p>}
    </div>
  );
}
