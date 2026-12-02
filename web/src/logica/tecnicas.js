// (2/12/2026) Las técnicas de intensidad de las rutinas de hipertrofia y la superserie: su ficha en la sesión (textos
// aprobados por Pelayo el 2/12/2026). La nota del ejercicio nombra la técnica así: «Técnica (última serie): parciales en
// estiramiento.» (la escribe el SQL de las plantillas; en FBE Esencial la migración 118 la quita). Las imágenes
// (tecnica-*) entran cuando estén; sin ellas, la ficha va solo con el texto.
export const TECNICAS = [
  { id: 'superserie', nombre: 'Superserie', imagen: 'tecnica-superserie', ultima: false,
    texto: 'Dos ejercicios seguidos, sin descanso entre ellos; descansas al acabar los dos. Ahorra tiempo, sobre todo si trabajan músculos distintos (bíceps y tríceps, por ejemplo).' },
  { id: 'myo-reps', nombre: 'Myo-reps', imagen: 'tecnica-myo-reps', ultima: true,
    texto: 'Al acabar la serie, descansa unas pocas respiraciones (15-20 segundos) y haz 3-5 repeticiones más; repítelo 2 o 3 veces. Mucho trabajo útil en poco tiempo.' },
  { id: 'serie-descendente', nombre: 'Serie descendente', imagen: 'tecnica-serie-descendente', ultima: true,
    texto: 'Al acabar la serie, baja el peso un 20-30 % y sigue sin descansar hasta que vuelva a costar. Mejor en máquinas y mancuernas, donde cambiar el peso es rápido.' },
  { id: 'parciales', nombre: 'Parciales en estiramiento', imagen: 'tecnica-parciales', ultima: true,
    texto: 'Cuando ya no sale una repetición completa, haz unas cuantas cortas en la parte del recorrido en la que el músculo está más estirado. Cargar el músculo estirado parece sumar estímulo.' },
  { id: 'impulso', nombre: 'Repeticiones con impulso', imagen: 'tecnica-impulso', ultima: true,
    texto: 'Al final de la serie, una o dos repeticiones más con un pequeño impulso del cuerpo para pasar el punto difícil, bajando siempre despacio. Solo en ejercicios seguros, como los encogimientos; nunca en los grandes con barra.' },
];
export const tecnicaDe = (id) => TECNICAS.find((t) => t.id === id) || null;

// La técnica que nombra la nota del ejercicio (o null)
export function tecnicaDeNota(nota) {
  const m = /T\u00e9cnica \(\u00faltima serie\): ([^.]+)\./.exec(String(nota || ''));
  if (!m) return null;
  const n = m[1].trim().toLocaleLowerCase('es');
  return TECNICAS.find((t) => t.ultima && t.nombre.toLocaleLowerCase('es') === n) || null;
}

// Lo que se enseña bajo el ejercicio: la técnica de su nota y, si va en superserie, la superserie
export const tecnicasDe = (pauta) => [tecnicaDeNota(pauta?.notas_coach), pauta?.superserie ? tecnicaDe('superserie') : null].filter(Boolean);
