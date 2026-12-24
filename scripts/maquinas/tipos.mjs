// De qué tipo es una máquina, por su nombre en inglés (o en español, Bodytone). Las dobles son de dos tipos.
// Los tipos y lo que se hace en cada uno, en web/src/logica/maquinas.js.
import { normal } from '../../web/src/logica/busqueda.js';
const SOLO = [
  // Las que se llaman como otra, y las que su nombre no aclara
  ['otra', /multi leg machine|sliding hip ext|multi extension machine|total legs|arm crunch|pull lift/], ['inversa', /^(butterfly reverse|reverse fly rear)/], ['pendulo', /pendulum/], ['gemelo_prensa', /calf hack|horizontal calf|rotary calf|calf (press|extension)$|leg press \/ calf/], ['gemelo_sentado', /seated calf|tilt seat calf/], ['burro', /donkey/], ['tibial', /tibia/],
  ['ghd', /glute[ /-]*ham|\bghd\b|nordic|inverse leg curl/], ['reverse_hyper', /reverse (hyper|back)|sliding hip extension/], ['belt', /belt squat/], ['hack', /\bhack\b/], ['zancada', /lunge/],
  ['prensa_vertical', /vertical leg press/], ['prensa', /leg press|linear leg|^super squat press$/],   // (la «Super Squat Press» de Hammer se hace con la espalda en el respaldo y los pies en dos plataformas)
  ['vsquat', /v-?squat|(super|power|perfect|leverage|multi-|pro) ?squats?\b|squat (machine|press|and calf|\/|high)|^squats?$/],
  ['legext', /leg extension/], ['curl_sentado', /seated leg curl/], ['curl_tumbado', /(prone|lying) leg curl/], ['curl_pie', /(standing|kneeling) leg curl/], ['curl_pierna', /leg curl/],
  ['multihip', /multi ?-?hip|total hip|rotary hip|multi-joint/], ['hipthrust', /hip thrust|glute (bridge|drive|builder|trainer)|booty (booster|area)|bootymizer/],
  ['abductora_pie', /standing (hip )?ab(d|)uct|standing hip adb|standing abd|3d abd|abduction 3d|seated \/ standing hip abd/], ['patada', /glut|rear kick|kneeling glutes/],
  ['asistidas', /assist|chin.*dip|dip chin|chin dip|kneeling.*chin/],
  ['pullover', /pull ?over/], ['encogimientos', /shrug/], ['pesomuerto', /dead ?lift|squat \/ high pull/],
  ['smith', /smith|multi ?power|max rack|multi ?press station/], ['multipress', /multi-? ?press|multipurpose|multi-position press|total press|chest ?(\/|and|&|-)? ?shoulder|shoulder ?(\/|and|&)? ?chest/],
  ['viking', /viking/], ['jammer', /jammer|combo twist|combo (incline|decline)|ground base twist|^twist (left|right)|push & pull/], ['cuello', /neck/],
  ['inversa', /rear del|reverse fl|butterfly reverse|back deltoid|bent over lateral|deltoid posterior|peck back/], ['laterales', /lateral (raise|delt)|shoulder lateral|delts? (machine|raise)|total delts|deltoid (raise|fly)|multi flight/],
  ['press_hombro', /shoulder press|deltoid press|vertical multi press/],
  ['remo_t', /t-? ?bar|dorsy/], ['remo_alto', /high row/], ['remo_polea', /pulley row|long pulley|cable row|^rowing station|^pulley$/], ['remo', /\brow(ing|er)?\b|upper back|remo/],
  ['jalon', /pull ?-?down|\blats?\b|vertical traction|back pull/],
  ['press_inclinado', /(super )?inclined? ((converging )?(chest|bench) ?press|press|bench press)|incline press|inclined press/], ['press_declinado', /declined? ((chest|bench) ?press|press)|decline$/],
  ['contractora', /pec(k|toral)?\b|\bfly\b|butterfly|flight|crossover machine|chest crossover|inner chest|pec-?deck/],
  ['press_pecho', /chest( press|$| convergent)|bench press|press banca|isolated chest/],
  ['biceps', /bicep|arm curl|curl(ing|er)? machine|preacher|total arms|curl biceps|^curling/], ['fondos', /\bdips?\b/], ['triceps', /tricep|arm extension|french press/], ['antebrazo', /grip|forearm/],
  ['torso', /torso|twist|torsion|rotary machine|oblique/], ['lumbar', /back extension|lower back|low back/], ['crunch', /abdom|crunch|ab swing|^abd?s?$/],
  ['abductora', /abduc|\bouter\b/], ['aductora', /adduc|\binner\b/],
  ['gemelo_pie', /standing calf/], ['gemelo', /calf|calves/],
  ['poleas', /cable|pulley|crossover|cross over|functional trainer|freedom trainer|jungle|\bstations?\b|stack|multi gym|ergolina|tower|duplex|synrgy|column|polea|cruce/],
];
// Dobles: la misma máquina hace las dos cosas
const DOBLE = [
  [/leg extension.*curl|leg curl.*extension|extension \/ curl/, (n) => ['legext', /prone|lying/.test(n) ? 'curl_tumbado' : /seated/.test(n) ? 'curl_sentado' : 'curl_pierna']],
  [/(abduc|outer|inner).*(\/|and|-| ).*(adduc|outer|inner)|(adduc).*(abduc)/, () => ['abductora', 'aductora']],
  [/bicep.*tricep|tricep.*bicep|bicpes/, () => ['biceps', 'triceps']], [/total arms/, () => ['biceps', 'triceps']],
  [/(abd|abdominal|\bab\b).*(back|lumbar)/, () => ['crunch', 'lumbar']],
  [/chest and tricep|chest & tricep/, () => ['press_pecho', 'triceps']], [/chest\/back/, () => ['press_pecho', 'remo']], [/chest press \/ row/, () => ['press_pecho', 'remo']],
  [/(pull ?-?down|lat (pull|machine)).*\brow\b/, () => ['jalon', 'remo_polea']], [/shoulder and lat/, () => ['press_hombro', 'jalon']], [/pulldown row/, () => ['jalon', 'remo_polea']],
  [/pec.*(rear|reverse)|(rear|reverse).*\bpec|butterfly and butterfly/, () => ['contractora', 'inversa']], [/peck back/, () => ['contractora', 'inversa']],
  [/seated leg press ?\/? ?hack/, () => ['prensa_sentado', 'hack']], [/leg press ?\/? ?hack/, () => ['prensa', 'hack']], [/leg press.*calf/, () => ['prensa_sentado', 'gemelo_prensa']], [/squat.*calf/, () => ['vsquat', 'gemelo_pie']], [/viking press and calf/, () => ['viking', 'gemelo_pie']], [/standing calf \/ squat/, () => ['gemelo_pie', 'vsquat']],
  // («Lever Row»: apoyo de pecho y una sola barra con los discos en la punta; vale para el remo con apoyo y para el remo en T)
  [/lever row/, () => ['remo', 'remo_t']],
  [/multi flight/, () => ['laterales', 'contractora']], [/squat ?\/? ?lunge/, () => ['vsquat', 'zancada']], [/belt squat \/ step/, () => ['belt']], [/deadlift shrug/, () => ['pesomuerto', 'encogimientos']],
  [/chest ?(\/|and|&) ?shoulder|shoulder ?(\/|and|&)? ?chest/, () => ['multipress']], [/rear delt row/, () => ['remo', 'inversa']], [/functional trainer with smith/, () => ['smith', 'poleas']],
];
// Lo que no es una máquina: bancos, racks, agarres, accesorios
const NO = /\bolympic bar\b|\bol ?50\b|(crossfit|lat|triceps) bar\b|straight triceps press|rueda abd|blast-r|plio|booty area|reformer|twister bag|grip disc|squat (sponge|rack)|jammer arms|booster rack|multi-?power station|multi rack|v-station|leg raise|45[ -]back|adjustable back ext|adjustable bench|raise ?\/ ?dip|\bbench\b(?! press)|crossrig|functional performance hub|ironqube|mobility qube|cablebar|strap|rope|bar platform|barbell (rotation|holder|biceps)|for cable|pull-up|storage|anchor|landmine|one leg stand|sissy|rig mr|power rack|half rack|sling|abdominal flexor|roman chair|dip station|^vertical( barbell.*)?$|chinning bar|wallball|suspension/;
// carga: placas, discos, cable, motor o null (no lo dice)
export function tiposDe(nombre, { serie = '', carga = null } = {}) {
  const n = normal(nombre).replace(/leg curling/g, 'leg curl').replace(/\bcurling\b/g, 'curling').replace(/®|™/g, '');
  for (const [re, f] of DOBLE) if (re.test(n)) return f(n);
  if (NO.test(n) || (/handle/.test(n) && !/row|deadlift/.test(n))) return [];
  if (serie === 'Cable Art') return ['poleas'];
  const t = SOLO.find(([, re]) => re.test(n))?.[0];
  if (!t) return [];
  // La prensa de discos, inclinada o lineal, no es la de sentarse con placas
  if (t === 'prensa' && !/45|angled|linear|pivot/.test(n) && (/horizontal|seated|lying|\barc\b/.test(n) || carga === 'placas' || carga === 'motor')) return ['prensa_sentado'];
  return [t];
}
