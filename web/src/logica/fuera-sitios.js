// (10/12/2026, nutrición, suelta 11) Comer fuera, por tipo de sitio: los textos. La misma pauta de logica/platos.js (primero
// la proteína, algo de verdura, el hidrato a ojo y uno de los tres caprichos), dicha con lo que hay en cada carta. No añade
// cifras ni reglas: solo ejemplos de qué pedir. Va en su propio trozo (se pide al elegir un sitio). Textos aprobados por
// Pelayo el 10/12/2026 (el interruptor, FUERA_POR_SITIO, en logica/platos.js).
export const CIERRE_FUERA = 'Come sin prisa y para cuando estés bien. En la siguiente comida sigues con tu plan tal cual: una comida no cambia la semana.';
const PALMA = ' Una ración como la palma de tu mano, o algo más.';
// g: « Busca unos 40 g.» o la medida de la mano, como en la pauta general
const POR_SITIO = {
  menu: {
    titulo: 'De menú del día, sin salirte del plan',
    puntos: (g) => [
      `De segundo, la proteína: carne o pescado a la plancha, al horno o guisado, huevos o legumbre.${g}`,
      'De primero, verdura, ensalada, legumbre o una sopa.',
      'El hidrato, a ojo: el pan o la guarnición de patata o de arroz. No hace falta pesar nada.',
      'Fritos, salsa y postre: elige uno, no los tres. De postre también vale fruta o un café.',
    ],
  },
  italiano: {
    titulo: 'En un italiano, sin salirte del plan',
    puntos: (g) => [
      `Busca la proteína: un plato de carne o de pescado, o una pasta o una pizza que lleve pollo, atún, marisco, huevo o jamón.${g}`,
      'Una ensalada o un plato de verdura, de entrante o para compartir.',
      'La pasta y la pizza ya son el hidrato: no hace falta añadir pan.',
      'Salsas de nata, entrantes fritos y postre: elige uno, no los tres.',
    ],
  },
  japones: {
    titulo: 'En un japonés, sin salirte del plan',
    puntos: (g) => [
      `La proteína está en el pescado: sashimi, nigiris o tataki; también el edamame y los platos de pollo o de ternera a la plancha.${g}`,
      'Ensalada de algas, edamame o verdura a la plancha para acompañar.',
      'El arroz es el hidrato, y el de los nigiris y los makis ya cuenta: no hace falta un bol aparte.',
      'Tempura, rollos con salsas y postre: elige uno, no los tres.',
    ],
  },
  tapas: {
    titulo: 'De tapas, sin salirte del plan',
    puntos: (g) => [
      `Pide primero las de proteína: jamón, pulpo, sepia o gambas a la plancha, tortilla, pinchos de carne o legumbres.${g}`,
      'Añade una de verdura: ensalada, tomate aliñado, pimientos o parrillada de verduras.',
      'El hidrato, a ojo: el pan y las patatas de las raciones. No hace falta pesar nada.',
      'Fritos, salsas y postre: elige uno, no los tres. Al compartir, sírvete en tu plato: así ves cuánto comes.',
    ],
  },
  rapida: {
    titulo: 'Hamburguesa o bocadillo, sin salirte del plan',
    puntos: (g) => [
      `La proteína va dentro: hamburguesa de carne o de pollo a la plancha, o bocadillo de lomo, pollo, atún o tortilla.${g}`,
      'Si se puede, ensalada de acompañamiento o verdura dentro.',
      'El pan ya es el hidrato: las patatas, pequeñas o para compartir.',
      'Salsas, fritos y postre: elige uno, no los tres.',
    ],
  },
};

// La pauta de ese sitio: { titulo, puntos } (null si no está en la lista). g: « Busca unos 40 g.» o '', como en la general
export function pautaDeSitio(sitio, g = '') {
  const x = POR_SITIO[sitio];
  return x ? { titulo: x.titulo, puntos: [...x.puntos(g || PALMA), CIERRE_FUERA] } : null;
}
