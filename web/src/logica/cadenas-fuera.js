// (24/12/2026, encargo de Pelayo: «vete rellenando 7 y 8») Comer fuera, por cadenas: qué pedir en las que publican su tabla nutricional
// de España. Cada cifra sale de la tabla de la propia cadena, sin redondear nada que ella no redondee; al lado, de cuándo es y dónde se
// mira. Ninguna de otra web ni de otro país. Las que solo publican alérgenos (o no dejan leer su tabla) no están.
// Van delante los que más proteína llevan para lo que suman. Sin plan que cuente kcal, o con antecedente de TCA, salen sin cifras.
// Sin logotipos: solo el nombre. Va con la hoja de comer fuera (ui/ComerFuera.jsx), en su propio trozo.
//   plato: [nombre, kcal, proteína, grasa, hidratos, { sinCarne }]
// Para ponerlas al día: abrir «url», cambiar las cifras y «visto». test/cadenas-fuera.test.mjs comprueba que las kcal cuadran.
const v = { sinCarne: true };
export const CADENAS = [
  { id: 'mcdonalds', nombre: "McDonald's", visto: '24/12/2026', tabla: 'La web de cada producto', url: 'https://mcdonalds.es/productos/sandwiches-principales', por: 'por unidad',
    platos: [
      ['9 McNuggets', 397, 25, 19, 30], ['Cuarto de Libra', 547, 33, 29, 38], ['Doble Cheeseburger', 457, 27, 24, 31], ['Ensalada César', 375, 22, 23, 18], ['Hamburguesa', 258, 13, 9.4, 29],
    ],
    acompanar: [['Ensalada de la huerta', 18, 0.8, 0.3, 2.2], ['Patatas fritas pequeñas', 231, 2.8, 11, 29]],
    consejo: 'Patatas, salsa y helado: elige uno, no los tres.' },
  // (la tabla la mandó Pelayo en PDF: su web no la deja leer a un programa. Trae alguna errata, como la proteína de la Bacon Cheeseburger: esas no están)
  { id: 'burgerking', nombre: 'Burger King', visto: '3/12/2026', tabla: 'Sus valores nutricionales', url: 'https://www.burgerking.es/es/nutricionales', por: 'por ración',
    platos: [
      ['6 alitas de pollo', 476, 49.5, 30, 2.9], ['Ensalada con queso de cabra', 334, 24.3, 24.5, 4.9], ['Doble Cheeseburger', 387, 23.2, 21.3, 24.8], ['9 King Nuggets', 407, 22.7, 21.1, 29.2], ['Whopper', 643, 30.4, 36, 48.9], ['Whopper Vegetal', 578, 26.4, 27.8, 50.7, v],
    ],
    acompanar: [['5 aros de cebolla', 142, 2.3, 6.8, 18], ['Patatas fritas pequeñas', 219, 3, 8.8, 30.7]],
    consejo: 'De beber, agua o un refresco sin azúcar.' },
  { id: 'kfc', nombre: 'KFC', visto: '3/11/2026', tabla: 'Su tabla nutricional', url: 'https://static.kfc.es/pdf/contenido-nutricional.pdf', por: 'por ración',
    platos: [
      ['5 tiras de pechuga Receta Original', 418, 50, 18.8, 16], ['3 tiras de pechuga Receta Original', 250.8, 30, 11.28, 9.6], ['2 piezas de pollo Receta Original', 467.54, 38.8, 27.16, 17.46],
      ['Burger La Clásica', 474.53, 29.58, 17.91, 47.19], ['Ensalada Original', 530.33, 30.68, 22.66, 47.65],
    ],
    acompanar: [['Ensalada pequeña', 25.15, 1.2, 0.49, 3.32], ['Mazorca', 83.82, 3, 1.26, 17.06], ['Tarrina de arroz', 127, 2.7, 0.3, 28.2], ['Patatas fritas pequeñas', 201.48, 3.13, 8.19, 27.51]],
    consejo: 'Las tiras Receta Original llevan más proteína que las crujientes.' },
  { id: 'subway', nombre: 'Subway', visto: 'septiembre de 2025', tabla: 'Su tabla nutricional', url: 'https://subwayspain.com/images/pdfs/nutricional/MED_Spain_Nutritional_Information_C4_2025_FINAL.pdf', por: 'bocadillos de 15 cm, con verduras y salsa',
    platos: [
      ['Ensalada César', 195, 31, 6, 3], ['Pechuga de pollo', 280, 22, 3, 41], ['Pollo teriyaki', 299, 22, 4, 44], ['Pavo', 274, 20, 3, 40], ['BBQ Rotisserie-Style Chicken', 495, 33, 20, 46], ['Filete vegano', 369, 21, 10, 48, v],
    ],
    acompanar: [],
    consejo: 'El bocadillo de 30 cm es el doble de todo.' },
  { id: 'fiveguys', nombre: 'Five Guys', visto: '28/9/2026', tabla: 'Su guía nutricional', url: 'https://www.fiveguys.es/wp-content/uploads/sites/35/2026/09/FGES_ES_allergen-ingredients_print-SP_A4_20260928.pdf', por: 'por unidad',
    platos: [
      ['Hamburguesa', 666, 42, 39, 35], ['Hamburguesa pequeña con beicon y queso', 566, 32, 32, 36], ['Hamburguesa pequeña con queso', 506, 27, 27, 39], ['Hamburguesa pequeña', 457, 24, 24, 35], ['Sándwich vegetal con queso', 428, 14, 14, 57, v],
    ],
    acompanar: [['Champiñones a la plancha', 12, 1, 0, 2], ['Patatas mini', 350, 5, 21, 37]],
    consejo: 'Las patatas, las mini o a compartir: sus raciones son grandes.' },
  { id: 'telepizza', nombre: 'Telepizza', visto: 'octubre de 2026', tabla: 'Su tabla nutricional', url: 'https://statices.telepizza.com/static/on/demandware.static/-/Sites-TelepizzaES-Library/default/dw7d5c134a/documents/nutricion.pdf', por: 'por cada 100 g', cien: true,
    platos: [
      ['Alitas de pollo barbacoa', 172, 18.4, 10.9, 0], ['Tiras crujientes de pollo', 215, 16.5, 10.2, 14.3], ['Pizza 4 quesos', 224, 12, 7.9, 25.5, v], ['Pizza hawaiana', 197, 8, 7, 24.8], ['Pizza barbacoa', 213, 8.4, 7.9, 25.3], ['Pizza de la huerta', 165, 6.3, 5.2, 22.2],
    ],
    acompanar: [],
    consejo: 'La pizza ya es el hidrato: compártela y añade pollo para la proteína.' },
];
export const cadenaPorId = (id) => CADENAS.find((c) => c.id === id) || null;

const llano = (t) => String(t || '').normalize('NFD').replace(/[^\p{L}\p{N}\s]/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
// La cadena que dice lo escrito al apuntarla («McDonald's», «kfc con los niños»): la cadena, o null
export function cadenaDeTexto(texto) {
  const t = llano(texto); if (!t) return null;
  return CADENAS.find((c) => { const n = llano(c.nombre); return t === n || t.startsWith(`${n} `); }) || null;
}
const entero = (x) => Math.round(x);
// Lo que se enseña de una cadena. cifras: si cuenta kcal (y sin antecedente de TCA); g: la proteína que busca en esta comida
// → { titulo, por, platos: [{ nombre, proteina, kcal, llega, sinCarne }], acompanar, llega, consejo, fuente, url }
export function pautaDeCadena(c, { cifras = false, g = null } = {}) {
  // Cuáles llegan a la proteína que busca (con un 10 % de margen: «unos 30 g»); donde la tabla es por 100 g no se puede saber
  const cuenta = cifras && !!g && !c.cien, llegan = (p) => cuenta && p >= g * 0.9;
  const fila = ([nombre, kcal, p, , , x]) => ({ nombre, sinCarne: !!x?.sinCarne, ...(cifras ? { proteina: entero(p), kcal: entero(kcal), llega: llegan(p) } : {}) });
  const n = c.platos.filter((x) => llegan(x[2])).length;
  const llega = !cuenta ? '' : `Buscas unos ${g} g de proteína en esta comida: ${n === c.platos.length ? 'llegas con cualquiera' : n ? (n === 1 ? 'llegas con el marcado' : 'llegas con los marcados') : 'ningún plato llega solo. Lo que falte, en la siguiente'}.`;
  return { titulo: `En ${c.nombre}, sin salirte del plan`, por: cifras ? c.por : '', platos: c.platos.map(fila), acompanar: c.acompanar.map(fila), llega, consejo: c.consejo,
    fuente: `${cifras ? 'Cifras' : 'Elegidos con las cifras'} de ${c.nombre} España (${c.visto}). Pueden cambiar.`, tabla: c.tabla, url: c.url };
}
