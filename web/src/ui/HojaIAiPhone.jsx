// (IA del iPhone, 13/12/2026) Ajustes → «Lo que hace tu iPhone»: lo que la app hace con la inteligencia del propio iPhone,
// si en este se puede (Apple Intelligence activada, iOS 27 para la foto) y las órdenes que entiende Siri. Solo en la app.
import { useEffect, useState } from 'preact/hooks';
import { Hoja, Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { estadoIA } from '../datos/ia-iphone.js';
import { pluginNativo } from './nativo.js';
import { anadirImagenes } from '../logica/imagenes.js';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
// (IA del iPhone, 13/12/2026) sus ilustraciones viajan con este trozo (datos/imagenes-trozos.json), no con el arranque
anadirImagenes(LISTA_TROZOS);

const FRASES_SIRI = [
  'Empieza mi sesión en FBE Equipo',
  'Qué me toca hoy en FBE Equipo',
  'Cuánta proteína llevo hoy en FBE Equipo',
  'Apunta mi peso en FBE Equipo',
  'Salta el descanso en FBE Equipo',
  'Treinta segundos más en FBE Equipo',
];

export function HojaIAiPhone({ coach = false, alCerrar }) {
  const [e, setE] = useState(null);
  useEffect(() => { let vivo = true; estadoIA({ fresco: true }).then((x) => { if (vivo) setE(x); }).catch(() => {}); return () => { vivo = false; }; }, []);
  const modelo = e?.modelo || 'no';
  const voz = e?.voz && e.voz !== 'no';
  // (segunda tanda, 14/12/2026) la inteligencia visual y Siri para abrir una receta, solo con la app que ya las trae
  const conRecetas = !!pluginNativo('FbeApp')?.recetasVisual;
  // (tercera tanda) las recetas con una foto dentro de la app, leer una captura y las dos órdenes nuevas de Siri
  const conTercera = !!pluginNativo('FbeApp')?.leerTextoFoto;
  const frases = [...FRASES_SIRI, ...(conRecetas ? ['Busca una receta en FBE Equipo'] : []), ...(conTercera ? ['Qué ceno hoy en FBE Equipo', 'Pregunta a FBE Equipo'] : [])];
  const fila = (si, titulo, texto, falta, ilu) => (
    <li class="fila" key={titulo}>
      {ilu && hayImagen(ilu) && <Imagen id={ilu} clase="ico-ilu" tamanos="44px" />}
      <span class="pila-xs" style="flex:1;min-width:0">
        <strong>{titulo}</strong>
        <span class="peq secundario">{texto}</span>
        {!si && falta && <span class="mini terciario">{falta}</span>}
      </span>
    </li>
  );
  const sinIA = modelo === 'apagado' ? 'Activa Apple Intelligence en Ajustes del iPhone (Apple Intelligence y Siri).'
    : modelo === 'preparando' ? 'Tu iPhone está preparando Apple Intelligence: estará en un rato.'
      : 'Necesita un iPhone con Apple Intelligence (iPhone 15 Pro o posterior).';
  return (
    <Hoja titulo="Lo que hace tu iPhone" alCerrar={alCerrar}>
      <div class="pila-s">
        {hayImagen(modelo === 'si' ? 'ia-en-tu-iphone' : 'ia-apagado') && <Imagen id={modelo === 'si' ? 'ia-en-tu-iphone' : 'ia-apagado'} clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />}
        <p class="peq">Algunas cosas las hace la inteligencia de tu propio iPhone. Todo se queda en tu móvil: no se envía nada.</p>
        {e && modelo !== 'si' && <p class="peq secundario" role="status">{sinIA}</p>}
        <ul class="lista pila-xs">
          {fila(voz, 'Dictar la serie', 'En la sesión, dices «8 con 100, me sobraba una» y se rellena la serie que toca.', 'Este iPhone no reconoce la voz sin internet.', 'ia-dictar-serie')}
          {fila(modelo === 'si', 'Con tus palabras', 'Al apuntar la comida, escribes lo que has comido y lo entiende.', sinIA, 'ia-con-tus-palabras')}
          {fila(!!e?.fotos, 'Foto del plato', 'Al apuntar la comida, le haces una foto al plato y te dice qué ve, con gramos a ojo para revisar.', modelo === 'si' ? 'Necesita iOS 27.' : sinIA, 'ia-foto-plato')}
          {fila(voz, 'Pasar a texto y resumir las notas de voz', 'En Mensajes, las notas de voz que te llegan, escritas (y resumidas, con Apple Intelligence).', 'Este iPhone no reconoce la voz sin internet.', 'ia-voz-texto')}
          {!coach && fila(true, 'Pregunta a tu historial', 'En «Buscar en la app», preguntas «¿cuánto hice en sentadilla en octubre?» y sale el dato, con su ficha.', null, 'ia-historial')}
          {!coach && fila(true, '¿Qué ceno?', 'En las recetas, tres de las tuyas que encajan con lo que te queda hoy y con lo que te apetece.', null, 'ia-que-ceno')}
          {!coach && conTercera && fila(true, 'Recetas con una foto', `En el recetario, «Buscar con una foto» te enseña las recetas parecidas a un plato.${conRecetas ? ' Y con la inteligencia visual del iPhone, desde una foto o una captura.' : ''}`, null, 'ia-recetas-foto')}
          {!coach && !conTercera && conRecetas && fila(modelo === 'si', 'Recetas con una foto', 'Con la inteligencia visual del iPhone, una foto o una captura de un plato te enseña recetas parecidas del recetario.', sinIA, 'ia-recetas-foto')}
          {/* (tercera tanda, 14/12/2026) */}
          {!coach && fila(modelo === 'si' && voz, 'El check-in, hablando', 'Cuentas tu semana de viva voz y se rellenan las preguntas de las que hablas, para repasarlo antes de enviar.', sinIA, 'ia-checkin-voz')}
          {!coach && fila(modelo === 'si', 'Tu nota, en limpio', 'Al terminar la sesión, dictas la nota para tu coach y la deja sin muletillas, con lo que has dicho y nada más.', sinIA, 'ia-nota-limpia')}
          {!coach && fila(modelo === 'si', 'Pregunta a las guías', 'En «Buscar en la app», «¿cómo respiro en la sentadilla?» te lleva al párrafo de la guía que lo explica, tal cual.', sinIA, 'ia-guias')}
          {coach && fila(modelo === 'si', 'Su semana, resumida', 'En la revisión semanal, lo que ha escrito cada atleta en tres líneas y lo que pide respuesta.', sinIA, 'ia-resumen-semana')}
          {coach && fila(modelo === 'si', 'Contestar con tus frases', 'En el chat y en los comentarios, elige de tus respuestas guardadas las que encajan con lo que te han escrito; la retocas y la mandas.', sinIA, 'ia-frases-coach')}
          {coach && fila(true, 'Importar una rutina', `En «Nuevo bloque», «Importar»: pegas una rutina${conTercera ? ' o la lees de una foto o una captura' : ''} y se crean sus sesiones para revisarlas.`, null, 'ia-importar-rutina')}
        </ul>
        <h3 class="etq h-con-ilu">{hayImagen('ia-siri') && <Imagen id="ia-siri" clase="ico-ilu" tamanos="44px" />}Pídeselo a Siri</h3>
        <ul class="lista pila-xs">{frases.map((f) => <li key={f} class="fila peq"><Icono n="micro" /> «Oye Siri, {f.charAt(0).toLowerCase() + f.slice(1)}»</li>)}</ul>
        <p class="mini terciario">Siri no dice tu peso en voz alta. Lo que le pides se apunta en cuanto abres la app.</p>
      </div>
    </Hoja>
  );
}
