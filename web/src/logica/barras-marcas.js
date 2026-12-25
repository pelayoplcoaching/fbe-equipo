// (25/12/2026) Lo que pesa cada barra según quien la hace o la vende, con su página (vistas el 25/12/2026). Aparte de logica/barras.js, que va
// con la sesión: esto solo se abre al pie de la calculadora (ui/TodasLasBarras.jsx).
// [clave, nombre, de, a, qué es, ejemplos: [marca y modelo, kilos, página]]
export const BARRAS = [
  ['olimpica', 'Olímpica', 20, 20, 'La de casi todos los racks: 2,20 m de largo.', [['Federación Internacional de Halterofilia, la de hombres', 20, 'https://iwf.sport/weightlifting_/equipment/']]],
  ['corta', 'Olímpica de 15 kg', 15, 15, 'Algo más corta (2,01 m) y más fina de agarre.', [['Federación Internacional de Halterofilia, la de mujeres', 15, 'https://iwf.sport/weightlifting_/equipment/']]],
  ['tecnica', 'De técnica', 7.5, 10, 'De aluminio, para aprender: no se carga mucho.', [['Eleiko', 10, 'https://eleiko.com/en/stories/weightlifting-bar-guide'], ['Behumax', 7.5, 'https://www.decathlon.es/es/p/mp/barra-tecnica-cross-training-7-5-kg-behumax/2acb11a3-0e82-491d-b1ea-0130a8a0adfc/c249']]],
  ['z', 'Barra Z', 9.5, 12, 'La curvada, para bíceps y tríceps.', [['Eleiko', 12, 'https://eleiko.com/en-pl/equipment/bars/specialty/3061174-eleiko-curl-bar-50-mm-12-kg'], ['Gymstick', 10, 'https://www.tradeinn.com/traininn/es/gymstick-barra-z-olimpica-10kg/137686170/p'], ['Xtrexo', 9.5, 'https://www.decathlon.es/es/p/mp/grifo-batiente-xtrexo-tx-cbb120/0fb82b95-d534-47cc-898e-c4e6c29fc905/c2']]],
  ['hex', 'Hexagonal', 22, 27.2, 'Te metes dentro. Es de las que más cambian de una marca a otra.', [['Throwdown', 22, 'https://shop.corehandf.com/cdn/shop/files/Free_Weights_Throwdown_Product_Sheet_ES_de749f96-8636-4f10-aadd-5cd1d5d7cd3d.pdf'], ['Eleiko Öppen', 25, 'https://eleiko.com/en-nl/equipment/bars/specialty/3085748-03-eleiko-oppen-bar-black'], ['Rogue TB-2', 27.2, 'https://www.roguefitness.com/gb/rogue-tb-2-trap-bar-eu']]],
  ['safety', 'Safety bar', 20, 31.8, 'La de sentadilla con almohadilla y asas delante.', [['Maniak V2', 20, 'https://maniakfitness.com/en-eu/safety-squat-bar-v2-p279'], ['Titanium Strength', 24, 'https://www.decathlon.es/es/p/mp/barra-de-sentadillas-ssb-titanium/43b2ee92-628a-4beb-b507-475d2b0fc84e/c1'], ['Rogue SB-1', 31.8, 'https://www.roguefitness.com/gb/sb-1-rogue-safety-squat-bar']]],
].map(([clave, nombre, de, a, que, ejemplos]) => ({ clave, nombre, de, a, que, ejemplos: ejemplos.map(([marca, kg, url]) => ({ marca, kg, url })) }));
export const rango = (b) => (b.a > b.de ? `de ${coma(b.de)} a ${coma(b.a)} kg` : `${coma(b.de)} kg`);
const coma = (x) => String(x).replace('.', ',');
