// (23/12/2026, encargo de Pelayo) «Tu próximo bloque»: su tarjeta de Hoy. Todos empiezan bloque nuevo a la vez; cada uno cuenta sus
// días, su objetivo, sus músculos, dónde entrena y los ejercicios que quiere y los que no. Con eso la app le prepara el bloque a
// su coach, en borrador: lo publica él. Lógica en logica/bloque-nuevo.js. (24/12/2026) Con el lobo, y el cuestionario a pantalla
// completa en su propio trozo (BloqueCuestionario.jsx), que solo se baja al abrirlo; igual el bloque ya publicado (BloqueListo.jsx, en el mismo trozo: comparten la pantalla y sus estilos).
import { useState } from 'preact/hooks';
import { useApp, useCarga } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { anadirImagenes } from '../../logica/imagenes.js';
import LISTA_LOBOS from '../../datos/imagenes-cuest.json';
import { perezoso } from '../perezoso.jsx';
import { hoyISO, desdeISO } from '../../logica/fechas.js';
import { BLOQUE, estado, empezado } from '../../logica/bloque-nuevo.js';
import { estadoCromo } from '../../logica/cromo.js';
import { leerBloqueNuevo, bloqueListo } from '../../datos/api-bloque-nuevo.js';

anadirImagenes(LISTA_LOBOS);
const HojaBloqueNuevo = perezoso(() => import('./BloqueCuestionario.jsx'), 'HojaBloqueNuevo', { mientras: null });
const HojaCromo = perezoso(() => import('./BloqueCuestionario.jsx'), 'HojaCromo', { mientras: null });
const HojaNuevo = perezoso(() => import('./BloqueCuestionario.jsx'), 'HojaNuevo', { mientras: null });
const DIA_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const conDia = (f) => `${DIA_LARGO[desdeISO(f).getDay()]} ${desdeISO(f).getDate()}`;
export const EMPIEZA = `${desdeISO(BLOQUE.inicio).getDate()} de enero`;

export function TarjetaBloqueNuevo({ salud }) {
  const { backend, atleta } = useApp();
  // (en la demo solo sale con «&bloque» en la dirección, y entonces a cualquier fecha: para verlo antes de que llegue el día)
  const demo = backend.modo === 'demo', hoy = hoyISO();
  const sale = demo ? new URLSearchParams(location.search).has('bloque') : hoy >= BLOQUE.abre && hoy < BLOQUE.inicio;
  // (fuera de esas fechas no se pregunta nada a la base; dentro, al volver a Hoy se enseña lo recordado)
  const pide = (fn) => (sale ? fn().catch(() => null) : Promise.resolve(null));
  const r = useCarga(() => pide(() => leerBloqueNuevo(backend, atleta.id)), [atleta.id], { recuerdo: `bloque-nuevo:${atleta.id}` });
  const listo = useCarga(() => pide(() => bloqueListo(backend, atleta.id, hoy)), [atleta.id], { recuerdo: `bloque-listo:${atleta.id}` });
  const [viendo, setViendo] = useState(false);
  const [abierta, setAbierta] = useState(false);
  const [cromo, setCromo] = useState(false);
  const d = r.datos, elCromo = estadoCromo(d?.cromo);
  const como = sale && d ? estado(d.datos, demo ? BLOQUE.abre : hoy) : null;
  // Ya publicado: que lo vea antes de empezarlo (hasta ese lunes, en Hoy sigue el de ahora)
  if (sale && listo.datos && !abierta) {
    return (
      <>
        <Tarjeta como="listo" etiqueta="Tu bloque nuevo" lobo="cuest-listo" arriba="Tu bloque nuevo está listo" fecha={EMPIEZA}
          texto={`Empieza el lunes ${EMPIEZA}. Hasta entonces, sigue con el de ahora.`} boton="Abrir mi bloque" alTocar={() => setViendo(true)} />
        {viendo && <HojaNuevo bloque={listo.datos} alCerrar={() => setViendo(false)} />}
      </>
    );
  }
  if (!como && !abierta) return null;
  const enviado = como === 'enviado', aMedias = empezado(d?.datos);
  return (
    <>
      <Tarjeta como={como} etiqueta="Tu próximo bloque" lobo={enviado ? 'cuest-enviado' : aMedias ? 'cuest-a-medias' : 'cuest-tarjeta'}
        arriba={enviado ? 'Tu coach ya tiene tus respuestas' : 'Tu próximo bloque empieza el'} fecha={enviado ? null : EMPIEZA}
        texto={enviado ? `El ${EMPIEZA} tendrás tu bloque nuevo en Hoy. Puedes cambiarlas hasta el ${conDia(BLOQUE.cambia)}.`
          : 'Cuéntale a tu coach cómo lo quieres y te lo prepara a tu medida. Son unos 5 minutos y puedes dejarlo a medias.'}
        boton={enviado ? 'Ver o cambiar' : aMedias ? 'Seguir' : 'Empezar'} alTocar={() => setAbierta(true)}
        otro={enviado ? (elCromo === 'hecho' ? 'Ver mi cromo' : elCromo ? 'Acabar mi cromo' : 'Hacer mi cromo') : null} alOtro={() => setCromo(true)} />
      {abierta && <HojaBloqueNuevo inicial={d?.datos} marcasIniciales={d?.marcas || {}} gimnasio={d?.gimnasio || null} salud={salud} cromo={elCromo !== 'hecho'} alCerrar={() => { setAbierta(false); r.recargar(true); }} />}
      {cromo && <HojaCromo alCerrar={() => { setCromo(false); r.recargar(true); }} />}
    </>
  );
}

function Tarjeta({ como, etiqueta, lobo, arriba, fecha, texto, boton, alTocar, otro = null, alOtro = null }) {
  return (
    <section class="bqn-hoy" aria-label={etiqueta} data-bloque-nuevo={como}>
      <div class="bqn-hoy-txt">
        <strong>{arriba}{fecha && como !== 'listo' && <>{' '}<b class="num">{fecha}</b></>}</strong>
        <span class="peq">{texto}</span>
        <button class={`btn btn-peq ${como === 'enviado' ? 'bqn-claro' : 'btn-primario'}`} onClick={alTocar}>{boton}</button>
        {otro && <button class="btn btn-peq btn-primario" onClick={alOtro}>{otro}</button>}
      </div>
      <Imagen id={lobo} clase="bqn-hoy-lobo" tamanos="160px" />
    </section>
  );
}
