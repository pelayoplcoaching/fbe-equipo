// El aniversario en FBE (v0.73, migración 045): «¡Hoy hace 1 año que entrenas con FBE!», en Hoy y arriba de Equipo, con la
// ficha propia (no hace falta la base) y un poco de confeti (nunca con «reducir movimiento»).
// Lo demás de la quinta tanda de la comunidad («momentos y celebración»: la tarjeta del aniversario en el muro, «<Mes> en el
// equipo», los hitos, las reacciones y pegatinas y los momentos de 24 horas) va en CelebracionEquipo.jsx, que solo se carga con
// la pantalla Equipo: Hoy, que se abre al arrancar, solo usa esta tarjeta (belleza de la comunidad, 30/11/2026).
import { useEffect, useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from './comunes.jsx';
import { lanzarConfeti } from './confeti.js';
import { leerPreferencia, guardarPreferencia } from './preferencias.js';
import { hoyISO } from '../logica/fechas.js';
import { resumenDesdeAlta } from '../logica/rumbo.js';
import { MensajeCoach } from './atleta/Personal.jsx';
import { IMAGEN_ANIVERSARIO, imagenAniversarioMeses } from '../logica/imagenes.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { aniversarioDe, tituloAniversario, textoAniversario, inicioEnFBE } from '../logica/celebracion.js';

// ---------------------------------------------------------------- 1. El aniversario en FBE
// En Hoy y arriba de Equipo, todo el día de su aniversario (hasta que lo oculta). El confeti, una vez al día en este móvil
export function TarjetaAniversario() {
  const { api, atleta, propio } = useApp();
  const hoy = hoyISO();
  // (18/12/2026) en FBE Esencial, desde su lunes de inicio si es después del alta (logica/celebracion.js, inicioEnFBE)
  const desde = inicioEnFBE(atleta);
  const an = !propio && atleta?.estado !== 'baja' ? aniversarioDe(desde, hoy) : null;
  const clave = `fbe-aniversario:${api.uid() || ''}`;
  const [oculta, setOculta] = useState(() => leerPreferencia(clave, null) === `${hoy}:oculta`);
  useEffect(() => {
    if (!an || oculta || leerPreferencia(clave, null)?.startsWith(hoy)) return undefined;
    guardarPreferencia(clave, `${hoy}:visto`);
    const t = setTimeout(() => lanzarConfeti({ vibracion: null, momento: 'otros', sonido: ['hito', { tipo: 'aniversario' }] }), 400);   // (sonido 2) con su fanfarria
    return () => clearTimeout(t);
  }, [an?.meses, oculta]);
  // (personalización 2, tanda 2) lo que ha hecho en este tiempo y, si lo ha escrito, el mensaje de su coach
  const entrenos = useCarga(() => (an ? api.entrenamientos(atleta.id).catch(() => []) : Promise.resolve([])), [an?.meses, atleta?.id]);
  const hecho = an ? resumenDesdeAlta({ entrenos: entrenos.datos || [], fechaAlta: desde }) : null;
  if (!an || oculta) return null;
  const medalla = hayImagen(imagenAniversarioMeses(an.meses)) ? imagenAniversarioMeses(an.meses) : null;
  return (
    <section class={`panel panel-pad aniversario ${hayImagen(IMAGEN_ANIVERSARIO) ? 'con-ilu' : ''}${medalla ? ' con-medalla' : ''}`} aria-labelledby="aniversario-t">
      {/* (imágenes, bloque R) la tarta con su vela, en una franja arriba; con ella, sin el 🎉 */}
      <Imagen id={IMAGEN_ANIVERSARIO} clase="franja-ilu franja-pegada aniversario-ilu" tamanos="(min-width: 720px) 640px, 100vw" />
      {!hayImagen(IMAGEN_ANIVERSARIO) && !medalla && <span class="aniversario-ico" aria-hidden="true">🎉</span>}
      {/* (imágenes de las 48 h) el hito que cumple: la vela con la luna, las seis lunas o el laurel */}
      {medalla && <Imagen id={medalla} clase="aniversario-medalla" tamanos="64px" />}
      <div class="pila-xs">
        <h2 id="aniversario-t" class="aniversario-t">{tituloAniversario(an.meses)}</h2>
        <p class="peq secundario">{an.meses >= 12 ? 'Gracias por la constancia: un año más entrenando con cabeza.' : 'Gracias por la constancia: lo difícil es empezar, y ya llevas ' + textoAniversario(an.meses) + '.'}</p>
        {hecho && <p class="peq aniversario-hecho"><strong>{hecho.texto}</strong></p>}
        <MensajeCoach momento="aniversario" tiempo={textoAniversario(an.meses)} clase="aniversario-coach" />
      </div>
      <button type="button" class="btn btn-icono plano aniversario-cerrar" aria-label="Ocultar la tarjeta del aniversario" onClick={() => { guardarPreferencia(clave, `${hoy}:oculta`); setOculta(true); }}><Icono n="cerrar" /></button>
    </section>
  );
}
