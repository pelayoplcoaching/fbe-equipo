// (21/12/2026, punto 2 de «claude/propuesta-alto-nivel-fable.md») Buscar por lo que quieres decir, no por la palabra exacta: «me molesta el
// hombro al empujar», «algo rápido con pollo», «no pego ojo». Cuando el buscador de siempre no encuentra casi nada, aquí se
// mira el texto entero del manual, las guías, las fichas y los protocolos, con familias de palabras que quieren decir lo mismo,
// y se ordena por lo que más tiene que ver. Las recetas, con el lector de «¿Qué ceno?». Sin modelo: vale en cualquier móvil.
// En el iPhone con Apple Intelligence, el modelo puede ordenar las primeras (solo elige números).
import { llano, corto } from './ia-texto.js';
import { leerDeseo, aplicarDeseo } from './que-ceno.js';

// Cada familia, palabras (o principios de palabra, con *) que valen unas por otras
const FAMILIAS = [
  'dol* duele* molest* pinch* lesion* contractur* sobrecarg* pellizc*',
  'dorm* duerm* sueno insomnio desvel* acost* despert* madrug* cama siesta ojo',
  'cansad* cansanci* fatig* agotad* reventad* recuper* descarga deload agujetas bajo ritmo',
  'descans* pausa* paro cronometro reposo temporizador',
  'empuj* press pecho pectoral* fondos flexion*',
  'tir* remo* dominada* jalon* dorsal* espalda',
  'pierna* sentadilla* cuadriceps zancada* prensa rodilla*',
  'gluteo* cadera hip culo', 'femoral* isquio* bisagra rumano',
  'hombro* deltoide* militar', 'biceps curl* brazo*', 'triceps brazo* extension*', 'abdom* core abdominal* plancha tripa barriga',
  'calent* aproximacion movilidad', 'estir* flexibilidad movilidad',
  'adelgaz* grasa deficit defin* perder kilos', 'engord* volumen superavit masa ganar', 'musculo hipertrofia crecer',
  'comer comida* dieta nutricion aliment* menu', 'proteina* batido* whey', 'creatina suplement* vitamina* omega*', 'cafe* cafeina te energetica*',
  'agua hidrat* beber bebo sed', 'alcohol cerveza vino copas', 'azucar dulce* chocolate capricho*', 'verdura* fruta* fibra ensalada',
  'viaj* hotel vacaciones fuera avion vuelo* volar jet lag', 'paron parad* vuelta volver retom* dejado meses',
  'fallo rpe rir esfuerzo recamara reserva apret* intens*', 'fuerza fuerte pesad*', 'tecnica postura forma corregir correccion',
  'video* grab* camara filmar', 'foto* imagen progreso', 'sustitu* alternativa ocupad* cogid* libre usando reemplaz* maquina* banco material', 'mov* muev* pasar traslad* reorganiz* lunes martes miercoles jueves viernes sabado domingo semana',
  'aviso* notific* recordatorio* alarma avis*', 'pag* suscripcion factura cobro* tarjeta precio', 'internet cobertura conexion wifi offline datos',
  'cardio correr carrera bici andar pasear caminar pasos andando', 'estres ansiedad nervios* agobi* relaj* calma meditar respir*',
  'motivacion ganas pereza animo desmotiv* constan* habito*', 'regla menstrua* ciclo periodo', 'dias rutina organiz* repart* planific*', 'record* marca marcas mejor* maximo', 'audio* voz nota notas', 'privacidad privad* datos confidencial* borrar quien', 'enferm* gripe fiebre resfri* catarro malo mala parad* paron volver vuelta saltad* perdid* falta*', 'contrasena clave cuenta entrar acceso sesion', 'pesas mancuerna* barra fuerza', 'quemar* protector crema sol',
  'subir subo progres* estancad* avanz* mejorar', 'mensaje* escrib* hablar contact* coach entrenador', 'peso bascula pesarme pesar', 'medida* cintura contorno',
  'instal* pantalla inicio icono', 'oscuro noche tema claro letra color*', 'frio ducha hielo', 'sol luz moreno', 'movil pantalla* telefono', 'concentr* foco estudiar trabajar',
].map((l) => l.split(' '));
const VACIAS = new Set(('a al algo alguna alguno algun ante antes asi aun aunque bien buena bueno cada como con contra cual cuales cuando cuanta cuantas cuanto cuantos de del desde donde dos el ella ellos en entre era es esa ese eso esta este esto estoy etc fue ha hace hacer hago han has hasta hay he hoy la las le les lo los mas me mi mis mucha mucho muchos muy nada ni no nos o os otra para pero poco por porque pues que quiero puedo se ser si sin sobre solo son soy su sus tan te tengo tiene todo todos tu tus un una unas uno unos va vez vida voy y ya yo despues siempre ayuda app manera forma cosa cosas gusta dia dejar recibir poner pongo quitar dar doy mandar mando enviar envio usar uso saber se entrenar entreno entrenamiento ejercicio ejercicios serie series minutos bien fatal ultimamente tiempo alguien persona necesito debo deberia sentir siento manana hacen').split(' '));
VACIAS.delete('forma');
const raiz = (w) => { const s = w.length > 4 ? w.replace(/s$/, '') : w; return s.length > 6 ? s.slice(0, 6) : s; };
const casa = (w, p) => (p.endsWith('*') ? w.startsWith(p.slice(0, -1)) : w === p || (p.length > 4 && w.length > 4 && raiz(w) === raiz(p)));
const palabrasDe = (t) => llano(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !VACIAS.has(w));

// Lo que se busca: [{ w, familias: [índices] }], sin repetir
export function leerIntencion(q) {
  const vistas = new Set(), out = [];
  for (const w of palabrasDe(q)) { if (vistas.has(raiz(w))) continue; vistas.add(raiz(w)); out.push({ w, familias: FAMILIAS.map((f, i) => (f.some((p) => casa(w, p)) ? i : -1)).filter((i) => i >= 0) }); }
  return out;
}

// El índice de unos documentos [{ …, titulo, texto }]: sus palabras y a qué familias tocan (se hace una vez)
export function indexar(docs = []) {
  const lista = docs.map((d) => {
    const t = new Set(palabrasDe(d.titulo)), x = new Set(palabrasDe(`${d.titulo} ${d.texto || ''}`));
    // (cuántas palabras distintas de cada familia: un texto que habla de dormir lleva varias)
    const fam = (s) => { const r = new Map(); FAMILIAS.forEach((f, i) => { let n = 0; for (const w of s) if (f.some((p) => casa(w, p))) n++; if (n) r.set(i, n); }); return r; };
    return { d, t: new Set([...t].map(raiz)), x: new Set([...x].map(raiz)), ft: fam(t), fx: fam(x) };
  });
  // lo que sale en muchos dice menos
  const cuantos = new Map(), cuantasF = FAMILIAS.map((_, i) => lista.filter((l) => l.fx.has(i)).length);
  for (const l of lista) for (const w of l.x) cuantos.set(w, (cuantos.get(w) || 0) + 1);
  return { lista, n: lista.length, cuantos, cuantasF };
}

const MINIMO = 1.5;
// Los que más tienen que ver: [{ d, p }], de más a menos. Hace falta que toquen al menos la mitad de lo que se busca
export function parecidos(indice, q, tope = 5) {
  const qs = leerIntencion(q);
  if (!qs.length || !indice?.n) return [];
  const raro = (k) => Math.log(1 + indice.n / (1 + k));
  const out = [];
  for (const l of indice.lista) {
    let p = 0, tocan = 0, todo = 0;
    for (const { w, familias } of qs) {
      const r = raiz(w), directo = l.x.has(r), fam = familias.filter((f) => l.fx.has(f));
      // (una palabra que no sale en ningún sitio ni es de ninguna familia pesa poco: «duermo fatal, tío»)
      const peso = familias.length || indice.cuantos.has(r) ? 1 : 0.35;
      todo += peso;
      if (!directo && !fam.length) continue;
      tocan += peso * (directo ? 1 : 0.85);
      const pd = directo ? raro(indice.cuantos.get(r) || 0) * (l.t.has(r) ? 2.4 : 1) : 0;
      const pf = fam.length ? Math.max(...fam.map((f) => raro(indice.cuantasF[f]) * (l.ft.has(f) ? 1.4 : 0.45) * (1 + 0.22 * Math.min(4, l.fx.get(f) - 1)))) : 0;
      p += Math.max(pd, pf);
    }
    if (!todo || tocan / todo < 0.36) continue;
    out.push({ d: l.d, p: p * (tocan / todo) });
  }
  out.sort((a, b) => b.p - a.p);
  // (un solo roce con una palabra corriente no es una respuesta)
  if (!out.length || out[0].p < MINIMO) return [];
  // uno por sitio (varios párrafos de la misma guía cuentan una vez) y nada muy por debajo del primero
  const vistos = new Set();
  return out.filter((x) => { const k = x.d.unico || x.d.id; if (vistos.has(k)) return false; vistos.add(k); return x.p >= out[0].p * 0.36; }).slice(0, tope);
}

// Los documentos de la app, con lo que ya usa el buscador para abrirlos ({ tipo, id, titulo, detalle, icono, dato })
export function documentos({ manual = [], parrafos = [], protocolos = [] } = {}) {
  return [
    ...manual.map((f) => ({ tipo: 'manual', id: f.id, unico: `m:${f.id}`, titulo: f.titulo, texto: `${f.detalle || ''} ${f.mas || ''}`, detalle: `Manual \u00b7 ${f.detalle || ''}`.replace(/ \u00b7 $/, ''), icono: 'documento' })),
    ...parrafos.map((p, i) => (p.tipo === 'ficha'
      ? { tipo: 'parrafo', id: `f${i}`, unico: `f:${p.ficha.id}`, titulo: p.ficha.nombre, texto: `${p.apartado || ''} ${p.texto}`, detalle: corto(p.texto.replace(/\*\*/g, '').replace(/\n/g, ' '), 90), icono: 'biblioteca', dato: p }
      : { tipo: 'parrafo', id: `g${i}`, unico: `g:${p.guia.clave}:${p.seccion}`, titulo: `${p.guia.titulo}${p.apartado ? `: ${p.apartado}` : ''}`, texto: p.texto, detalle: corto(p.texto.replace(/\*\*/g, '').replace(/\n/g, ' '), 90), icono: 'biblioteca', dato: p })),
    ...protocolos.map((x) => ({ tipo: 'protocolo', id: x.id, unico: `p:${x.id}`, titulo: x.titulo, texto: `${x.corto || ''} ${x.frase || ''} ${(x.pasos || []).join(' ')}`, detalle: `Protocolo \u00b7 ${x.corto || ''}`, icono: 'reloj' })),
  ];
}

// Las recetas que encajan con lo que pide («algo rápido con pollo»): solo si suena a comida y lo cumplen todo
const DE_COMIDA = /\b(cen(a|ar|o)|com(er|o|ida)|desayun\w*|merienda|merendar|receta\w*|plato|cocinar|hambre|tupper|taper|rapid[ao]s?|vegan[ao]s?|vegetarian[ao]s?|con|sin)\b/;
export function recetasDe(q, recetas = [], tope = 3) {
  const t = llano(q);
  if (!recetas.length || !DE_COMIDA.test(t)) return [];
  const d = leerDeseo(q);
  const xs = aplicarDeseo(recetas, d);
  // (si hay algo que no entiende, no es una receta lo que busca)
  if ((d.raras || []).length || !(d.con.length || d.rapida || d.variosDias || d.dietas.length) || xs.length === recetas.length) return [];
  return xs.slice(0, tope);
}
