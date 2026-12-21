// (21/12/2026) El banco de frases de la IA (punto 32 de «claude/propuesta-alto-nivel-fable.md»): lo que dicen de verdad los
// atletas y lo que tiene que entender la app con sus lectores propios de palabras (los que valen en cualquier móvil; el modelo
// de Apple solo está en el iPhone y no se puede probar aquí). Al tocar un lector, este banco dice si empeora.
// La primera vez (21/12/2026) las marcas acertaban 40 de 72; con las 162 de ahora, todas. Para medir de verdad un cambio,
// añade frases nuevas antes de tocar nada. Uso: node test/banco-ia.test.mjs
import { marcasDeTexto } from '../web/src/logica/ia-coach.js';
import { leerSerie } from '../web/src/logica/ia-serie.js';
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  \u2713 ${t}`); } else { fallos++; console.log(`  \u2717 ${t}`); } };
const banco = (nombre, casos, leer) => {
  const mal = casos.map(([t, e, o]) => [t, e, leer(t, o)]).filter(([, e, s]) => e !== s);
  check(!mal.length, `${nombre}: ${casos.length - mal.length} de ${casos.length}${mal.map(([t, e, s]) => `\n      «${t}» espera ${e} y sale ${s}`).join('')}`);
};

// ---------------------------------------------------------------- las marcas (dolor, sueño, viaje, horario)
const marcas = (t) => marcasDeTexto(t).map((x) => x.tipo + (x.zona ? `:${x.zona}` : '')).join('+') || '-';
const MARCAS_1 = [
['Me duele un poco la rodilla derecha al bajar','dolor:rodilla'],['tengo la espalda cargada','dolor:espalda'],['noto molestias en el hombro izquierdo cuando hago press','dolor:hombro'],
['me ha dado un pinchazo en la lumbar','dolor:lumbar'],['Ya no me duele la rodilla','-'],['sin dolor esta semana','-'],['La rodilla perfecta, cero molestias','-'],['ninguna molestia','-'],['no tengo dolor','-'],['no me ha dolido nada el hombro','-'],
['no he tenido molestias','-'],['el hombro ya va bien, sin molestias','-'],['me duele la rodilla pero el hombro ya no me duele','dolor:rodilla'],['la muñeca me molesta en el curl','dolor:muñeca'],['me molesta el codo','dolor:codo'],
['tengo agujetas en el glúteo','-'],['me resentí del isquio','dolor:isquios'],['me he hecho daño en el pie','dolor:pie'],['tengo el cuello tenso','dolor:cuello'],['se me ha cargado el gemelo','dolor:gemelo'],['me tira el isquio al estirar','dolor:isquios'],['noto el aductor tocado','dolor:aductor'],
['me crujió el hombro','dolor:hombro'],['fui al fisio por la espalda','dolor:espalda'],['me he lesionado','dolor'],['tengo tendinitis en el codo','dolor:codo'],['me duele la cabeza','dolor:cabeza'],['me duele todo el cuerpo','dolor'],
['he dormido fatal','sueno'],['estoy durmiendo mal','sueno'],['duermo 5 horas','sueno'],['no pego ojo','sueno'],['he dormido muy bien','-'],['duermo bien','-'],['no he dormido bien','sueno'],['llevo días sin dormir','sueno'],['me cuesta dormir','sueno'],['me despierto por las noches','sueno'],['el bebé no nos deja dormir','sueno'],['he descansado mal','sueno'],['he dormido poco','sueno'],['insomnio otra vez','sueno'],
['la semana que viene me voy de viaje','viaje'],['estaré fuera del 3 al 10','viaje'],['me voy de vacaciones','viaje'],['viajo el jueves por trabajo','viaje'],['tengo un congreso en Sevilla','viaje'],['estoy de puente en la playa','viaje'],['vuelvo de vacaciones','viaje'],['no me voy a ningún sitio','-'],['me salté la sesión porque estaba fuera de casa','viaje'],
['me han cambiado el turno','horario'],['esta semana tengo guardias','horario'],['trabajo de noche','horario'],['voy a turnos','horario'],['cambio de horario en el trabajo','horario'],['a partir de enero entro a las 7','horario'],['solo puedo entrenar por la tarde','horario'],['esta semana solo puedo 2 días','horario'],
['todo bien, a tope','-'],['la sentadilla subió 5 kilos','-'],['me encantó la sesión de espalda','-'],['hoy tocaba pecho y hombro','-'],['quiero trabajar más glúteo','-'],['duda: ¿el remo con la espalda recta?','-'],['me dolió fallar la última repetición','-'],['tirón de motivación','-'],['mucho dolor muscular del bueno en cuádriceps, agujetas','-'],['me sobrecargo el lumbar en el peso muerto','dolor:lumbar'],['espalda sobrecargada','dolor:espalda'],['pecho a tope hoy','-'],['cargué más peso en la espalda','-'],
];
const MARCAS_2 = [
['Buenas Pelayo, la sesión de ayer muy bien, solo que al final la rodilla me dio un poco de guerra','dolor:rodilla'],
['Hoy he notado algo raro en el hombro derecho, como un pellizco','dolor:hombro'],
['Tengo una molestia en el codo que no se me va','dolor:codo'],
['El dolor de lumbar se me ha pasado','-'],
['He ido al fisio y me ha dicho que tengo el piramidal cargado','dolor:glúteo'],
['La espalda baja la tengo fatal','dolor:espalda'],
['Me he torcido el tobillo jugando al pádel','dolor:tobillo'],
['Nada de dolores, todo perfecto','-'],
['¿Es normal que me duelan las muñecas en las flexiones?','dolor:muñeca'],
['No me duele pero lo noto cargado el isquio','dolor:isquios'],
['He tenido que parar por un tirón en el gemelo','dolor:gemelo'],
['Sin novedad, todo como siempre','-'],
['el hombro mucho mejor que la semana pasada','-'],
['He entrenado con dolor de garganta','dolor'],
['Tengo la regla y me duele la tripa','dolor'],
['con la espalda dolorida de estar sentado','dolor:espalda'],
['no me molesta nada','-'],
['Se me duerme la mano por las noches','-'],
['anoche dormí 4 horas por el niño','sueno'],
['Llevo una semana sin descansar bien','sueno'],
['He dormido genial, 8 horas','-'],
['me acuesto tardísimo y rindo menos','sueno'],
['Esta noche casi no he dormido','sueno'],
['Duermo regular últimamente','sueno'],
['no duermo mal','-'],
['Dormí 7 horas y media','-'],
['El finde me voy a Asturias','viaje'],
['Del 23 al 30 estoy en casa de mis padres sin gimnasio','viaje'],
['La semana que viene no estaré en Madrid','viaje'],
['Vuelvo de Roma el lunes','viaje'],
['Tengo que viajar por curro','viaje'],
['Me llevo las gomas al hotel','viaje'],
['no tengo vacaciones hasta agosto','-'],
['Esta semana hago noches en el hospital','horario'],
['Me han puesto de tardes en el trabajo','horario'],
['tengo guardia el sábado','horario'],
['Desde ahora puedo entrenar solo martes y jueves','horario'],
['Empiezo curro nuevo y no sé qué horario tendré','horario'],
['Cambié el orden de los ejercicios','-'],
['Hice cambio de agarre en el remo','-'],
['He subido 2 kilos en banca','-'],
['Muy contento con el hip thrust, el glúteo ardiendo','-'],
['¿Puedo cambiar la prensa por hack?','-'],
['Tocaba pierna y la he hecho entera','-'],
['La barra cargada con 100 se movió fácil','-'],
['me faltan 2 repeticiones en press','-'],
['He tirado de menos peso en la espalda','-'],
['Qué daño me han hecho las búlgaras jajaja','-'],
['Gracias por el vídeo, me quedó claro lo de la espalda','-'],
['Mañana te mando los vídeos','-'],
];
const MARCAS_3 = [
['Pelayo, el cuello me está matando desde el domingo','dolor:cuello'],['Al hacer dominadas noto un tirón en el bíceps','dolor:bíceps'],['Llevo dos días con la lumbar pillada','dolor:lumbar'],['La cadera me chasquea pero no duele','-'],['¿Qué hago si me vuelve a doler el hombro?','dolor:hombro'],
['Todo ok, ni una molestia','-'],['La rodilla ha ido fenomenal','-'],['Me hice un esguince en el tobillo hace años','dolor:tobillo'],['Me pica el codo cuando estiro','-'],['Fui al médico y tengo una rotura en el isquio','dolor:isquios'],
['los hombros me molestaron en el press militar','dolor:hombro'],['Ya estoy recuperada de la muñeca','-'],['La fascitis plantar sigue ahí','dolor:pie'],['me noto las piernas pesadas','-'],['menudo dolor de cabeza llevo','dolor:cabeza'],
['Últimamente me desvelo a las 4','sueno'],['He dormido como un tronco','-'],['no he dormido una mierda','sueno'],['con el calor no hay quien duerma','sueno'],['Durmiendo mejor desde que ceno antes','-'],['6 horas de sueño esta semana de media','-'],
['Estoy en Lisboa hasta el jueves','viaje'],['Nos vamos a la nieve','viaje'],['Tengo un vuelo mañana','viaje'],['estas navidades estaré en el pueblo','viaje'],['no viajo hasta marzo','-'],['El hotel tiene gimnasio, ¿adaptamos?','viaje'],
['me cambian los turnos cada semana','horario'],['Esta semana voy de culo, solo dos días','horario'],['Ahora trabajo por las tardes','horario'],['Me viene mejor entrenar a mediodía','-'],['salgo a las 10 de la noche del curro','horario'],
['Hoy PR en peso muerto','-'],['¿Bajo el peso o las repes?','-'],['El press inclinado se me atraganta','-'],['Me ha gustado la sesión','-'],['las zancadas me matan','-'],['¿Cuánta creatina?','-'],['Hoy no he podido ir','-'],['He comido fatal el finde','-'],
];
console.log('Las marcas de lo que escriben o dicen');
banco('primera tanda', MARCAS_1, marcas);
banco('segunda tanda', MARCAS_2, marcas);
banco('tercera tanda', MARCAS_3, marcas);

// ---------------------------------------------------------------- dictar una serie
const serie = (t, o) => { const r = leerSerie(t, o); return `${r.reps ?? '?'}x${r.kg ?? '?'}@${r.rpe ?? '?'}`; };
const SERIES = [
['ocho con cien','8x100@?'],['8 repeticiones con 100 kilos','8x100@?'],['cien kilos ocho repeticiones','8x100@?'],['100 por 8','8x100@?'],['ocho a cien','8x100@?'],['he hecho ocho con cien','8x100@?'],['8 con 100 a RPE 9','8x100@9'],
['ocho con cien esfuerzo ocho y medio','8x100@8.5'],['ocho con cien RIR 2','8x100@8'],['ocho con cien me sobraban dos','8x100@8'],['ocho con cien y me sobraba una','8x100@9'],['ocho con cien al fallo','8x100@10'],['ocho con cien no me salía otra','8x100@10'],
['me han salido ocho con cien','8x100@?'],['doce con veintidós y medio','12x22.5@?'],['doce con veintidós con cinco','12x22.5@?'],['10 con 12,5 kilos','10x12.5@?'],['quince con dieciséis','15x16@?'],['cinco con ciento cuarenta','5x140@?'],['tres con ciento ochenta y dos y medio','3x182.5@?'],
['una con doscientos','1x200@?'],['un single con doscientos','1x200@?'],['20 repeticiones sin peso','20x0@?'],['doce con el peso corporal','12x0@?'],['doce sin peso','12x0@?'],['ocho con diez kilos de lastre','8x10@?'],['ocho con mancuernas de 30','8x30@?'],['ocho con 30 por mano','8x30@?'],
['seis con noventa esfuerzo 7','6x90@7'],['RPE 8 seis con noventa','6x90@8'],['seis con noventa, RPE ocho y medio','6x90@8.5'],['he sacado seis a noventa','6x90@?'],['noventa kilos, seis reps, me quedaban tres','6x90@7'],['6 con 90 dos en recámara','6x90@8'],
['diez con sesenta y cinco coma cinco','10x65.5@?'],['diez con 60 kg','10x60@?'],['10 reps 60 kg rpe 7,5','10x60@7.5'],['hice diez y con sesenta kilos','10x60@?'],['ocho','?x?@?'],['cien kilos','?x100@?'],['ocho repeticiones','8x?@?'],
['de ocho a diez','?x?@?'],['ocho a diez repeticiones','?x?@?'],['tres series de ocho a diez repeticiones con cien','?x100@?'],
];
console.log('\nDictar una serie');
banco('series', SERIES, serie);
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
