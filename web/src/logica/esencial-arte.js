// FBE Esencial (v0.244): qué ilustración va en cada sitio propio de quien va por su cuenta. Lógica pura y pequeña.
// Las ilustraciones las genera Pelayo (prompts en el doc del proyecto «claude/esencial-imagenes-prompts-2.md», bloques
// E1 a E6; el cuestionario ya tenía la suya en cada paso); su lista de archivos es datos/imagenes-esencial.json, que va con el trozo de FBE Esencial (no con el arranque).
// Cada hueco se llena solo cuando su imagen está en la lista; mientras falte, se queda lo de antes (el icono o el dibujo).

// E1 · La tarjeta grande de Hoy antes de empezar: una por estado (logica/esencial-alta.js: estadoEsencial)
export const ARTE_HERO = {
  cuestionario: 'esencial-cuestionario', salud: 'esencial-salud', rutina: 'esencial-rutina', visto_bueno: 'esencial-visto-bueno',
  revision: 'esencial-revision', preparando: 'esencial-preparando', espera: 'esencial-espera',
};
// E3 · La lección de cada semana (las ocho primeras)
// (28/12/2026) casa: las cuatro primeras, en su versión para quien entrena en casa (logica/esencial-casa.js)
export const arteLeccion = (semana, casa = false) => (Number.isInteger(semana) && semana >= 1 && semana <= 8 ? `esencial-${casa && semana <= 4 ? 'casa-' : ''}leccion-${semana}` : null);
// E4 · El cierre de la semana (logica/esencial-cierre.js: estadoCierre)
export const ARTE_CIERRE = { pregunta: 'esencial-domingo', pasada: 'esencial-semana-lista', lista: 'esencial-semana-lista', pausa: 'esencial-pausa', repite: 'esencial-repite' };
// «Semana N hecha»: la primera, cada cuatro y cada doce
export const arteSemanaHecha = (n) => (n === 1 ? 'esencial-semana-1-hecha' : n >= 4 && n % 12 === 0 ? 'esencial-doce-semanas' : n >= 4 && n % 4 === 0 ? 'esencial-cuatro-semanas' : null);

// (v0.253) F1 · Tu plan de comida: cada paso del cuestionario de nutrición (sus claves, las de nutricion-cuestionario.js:
// pasosNutricion); la tarjeta de Hoy es 'esencial-nutri-preparar' y, cuando la app no calcula el plan, 'esencial-nutri-excluido'
// (prompts en «claude/esencial-imagenes-prompts-3.md»)
export const ARTE_NUTRI = {
  tu: 'esencial-nutri-tu', salud: 'esencial-nutri-salud', scoff: 'esencial-nutri-scoff', medidas: 'esencial-nutri-medidas', dia: 'esencial-nutri-dia',
  objetivo: 'esencial-nutri-objetivo', comer: 'esencial-nutri-comer', plan: 'esencial-nutri-plan',
};
// (v0.253) La revisión de cada 4 semanas, por lo que salió (las de F6, que llegan con la N4; «profesional», la de «excluido»)
export const ARTE_REVISION = {
  bien: 'esencial-nutri-va-bien', recomposicion: 'esencial-nutri-va-bien', baja: 'esencial-nutri-ajuste', sube: 'esencial-nutri-ajuste',
  simplificar: 'esencial-nutri-simplificar', profesional: 'esencial-nutri-excluido', suelo: 'esencial-nutri-revision', datos: 'esencial-nutri-revision',
};

// (v0.253) F2 · La comida, acompañada: las hojas de comida de «¿Qué necesitas?» (sus claves, las de NECESITAS_COMIDA de
// esencial-comida.js); tu comida en la revisión de la semana es 'esencial-comida-semana' y la comida de viaje en Hoy,
// 'esencial-comida-viaje'
export const ARTE_COMIDA = {
  proteina: 'esencial-comida-proteina', fuera: 'esencial-comida-fuera', hambre: 'esencial-comida-hambre', pasado: 'esencial-comida-pasado',
  celebracion: 'esencial-comida-celebracion', pesarme: 'esencial-comida-pesarme',
};

// Todas (para comprobar que lo que se usa existe y que la lista de archivos no trae nada de más)
// (9/12/2026) Una por grupo de alimentos (los de logica/tus-alimentos.js), junto al titulo de cada grupo
export const ARTE_GRUPOS_ALIMENTOS = ['carne', 'pescado', 'huevos-lacteos', 'legumbres', 'cereales', 'verduras', 'frutas', 'grasas'].map((g) => `esencial-grupo-${g}`);
// (27/12/2026) cada bloque de 12 semanas, por su clave (logica/bloques-esencial.js), y cada postura del equilibrio (logica/mayores-esencial.js)
export const ARTE_BLOQUE = { musculo: 'esencial-bloque-musculo', fuerza: 'esencial-bloque-fuerza', 45: 'esencial-bloque-45', adelgazar: 'esencial-bloque-adelgazar' };
export const ARTE_POSTURA = { juntos: 'esencial-equilibrio-juntos', semi: 'esencial-equilibrio-semi', tandem: 'esencial-equilibrio-tandem', una: 'esencial-equilibrio-una' };
export const ARTE = [
  ...Object.values(ARTE_HERO), 'esencial-hoy-empiezas',
  'esencial-bienvenida-plan', 'esencial-bienvenida-lunes', 'esencial-bienvenida-serie', 'esencial-bienvenida-avisos',
  // (la llegada a FBE Esencial, 16/12/2026) «Ya eres de FBE Esencial», la primera pantalla de la bienvenida tras comprar con Apple
  'esencial-llegada-ya-eres',
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => arteLeccion(n)),
  // (28/12/2026) las de quien entrena en casa: las cuatro lecciones, «Tu primer día», «Ensaya una serie» y su primera sesión
  ...[1, 2, 3, 4].map((n) => arteLeccion(n, true)), 'esencial-casa-primer-dia', 'esencial-casa-ensayo', 'esencial-casa-primera-sesion',
  'esencial-domingo', 'esencial-semana-lista', 'esencial-pausa', 'esencial-repite', 'esencial-sesion-perdida', 'esencial-otro-dia',
  'esencial-semana-1-hecha', 'esencial-marcas', 'esencial-cuatro-semanas', 'esencial-doce-semanas', 'esencial-estancado', 'esencial-descarga',
  'esencial-primera-sesion', 'esencial-que-peso', 'esencial-te-sobran', 'esencial-ajustar-maquina', 'esencial-fin-primera',
  'esencial-preguntas', 'esencial-molestia', 'esencial-checkin-enviado', 'esencial-equipo',
  'esencial-nutri-preparar', ...Object.values(ARTE_NUTRI), 'esencial-nutri-excluido',
  // (9/12/2026, nutricion, tanda 4) «Tus alimentos» (la franja y una por grupo, en miniatura) y la propuesta de menu
  'esencial-nutri-alimentos', ...ARTE_GRUPOS_ALIMENTOS, 'esencial-nutri-menu', 'esencial-nutri-pausa',
  'esencial-nutri-va-bien', 'esencial-nutri-ajuste', 'esencial-nutri-simplificar', 'esencial-nutri-revision',
  'esencial-comida-semana', ...Object.values(ARTE_COMIDA), 'esencial-comida-viaje',
  // (v0.253) F3 · «¿Qué necesitas?», Respuestas y las hojas que abren (las de «Me duele algo», «He faltado» y «Cambiar de
  // rutina» son las que ya había)
  'esencial-necesitas', 'esencial-respuestas', 'esencial-poco-tiempo', 'esencial-plan-explicado', 'esencial-suscripcion', 'esencial-viaje',
  'esencial-enfermo', 'esencial-otro-sitio', 'esencial-cambiar-ejercicio', 'esencial-objetivo', 'esencial-marcas-ahora', 'esencial-suave',
  // (v0.253) F4 · Antes de tu lunes: una arriba de cada hoja de lo que puede ir haciendo mientras espera (la de «Qué pedirle a
  // tu médico» es la del visto bueno)
  'esencial-avisos-prueba', 'esencial-prepara-gimnasio', 'esencial-porque', 'esencial-partida', 'esencial-ensayo', 'esencial-primer-dia', 'esencial-kilos-partida',
  // F5 · Tu revisión de la semana, lo que la app ha hecho por ti y tu trimestre
  'esencial-revision-semana', 'esencial-app-hizo', 'esencial-trimestre',
  // (v0.254) F7 · las agujetas del día siguiente y la vuelta tras unos días sin entrenar (EsencialCerca.jsx)
  'esencial-agujetas', 'esencial-vuelta',
  // (v0.254) G · «Más herramientas» y «Mi medicación y el ejercicio» (EsencialHerramientas.jsx; sin imagen todavía)
  'esencial-herramientas', 'esencial-medicacion',
  // (v0.255) G1 · «Tus pruebas»: la hoja y su tarjeta, cada prueba, el resultado y el informe para tu médico (EsencialPruebas.jsx;
  // sin imagen todavía)
  'esencial-pruebas', 'esencial-prueba-silla', 'esencial-prueba-equilibrio', 'esencial-prueba-prension', 'esencial-prueba-cintura', 'esencial-prueba-sppb',
  'esencial-prueba-tandem', 'esencial-prueba-marcha', 'esencial-pruebas-resultado', 'esencial-pruebas-mejora', 'esencial-pruebas-otra-vez',
  'esencial-pruebas-consulta', 'esencial-informe-medico',
  // (v0.256) G4 · El dolor, con su semáforo: «Me duele algo» (dónde), tus molestias de semana en semana y las señales para
  // parar y consultar (EsencialDolor.jsx)
  'esencial-dolor-zona', 'esencial-dolor-semana', 'esencial-consulta-ya',
  // (v0.257) G4 · y el motor de molestias en la sesión y en Hoy (EsencialDolorSesion.jsx): los tres momentos (antes de la
  // sesión), la escala (al terminar) y el semáforo (la mañana siguiente y el seguimiento)
  'esencial-dolor-momentos', 'esencial-dolor-escala', 'esencial-semaforo-dolor',
  // (v0.257) G3 · «Tu medicación y el ejercicio», según cómo va: sin escribirla (Pauta Activa), su lista por confirmar y ya
  // guardada (EsencialHerramientas.jsx)
  'esencial-med-pauta-activa', 'esencial-med-lista', 'esencial-med-revisa',
  // (3/12/2026, capítulo de selección) un ejercicio atascado: cambiar ese, no la rutina (su revisión de la semana)
  'esencial-cambiar-uno',
  // (3/12/2026, capítulo de esfuerzo) la serie de referencia: la tarjeta en su ejercicio y el resultado (SerieReferencia.jsx)
  'esencial-serie-referencia', 'esencial-referencia-resultado',
  // (4/12/2026, capítulo de carga y repeticiones) el primer día con un ejercicio (EsencialSesion.jsx), el peso nuevo que no sale
  // (su «¿Por qué?», EsencialAyuda.jsx) y «más ligero y con más repeticiones» con una molestia (EsencialDolorSesion.jsx)
  'esencial-primer-dia-peso', 'esencial-peso-anterior', 'esencial-mas-ligero',
  // (4/12/2026, capítulo de descansos) «Quiero sesiones más cortas» (al ofrecerla y ya puesta, EsencialCortas.jsx) y la sesión
  // corta en superserie («¿Cuánto tiempo tienes hoy?», SesionTuya.jsx)
  'esencial-sesiones-cortas', 'esencial-espera-reloj', 'esencial-superserie',
  // (4/12/2026, capítulo de técnicas avanzadas) la técnica en la última serie, segundo peldaño del árbol (EsencialAyuda.jsx)
  'esencial-tecnica-ultima',
  // (4/12/2026, capítulo de periodización) la descarga ofrecida (en Hoy) y la temporada con menos tiempo (EsencialPeriodo.jsx)
  'esencial-descarga-ofrecida', 'esencial-temporada-corta',
  // (4/12/2026, capítulo de nutrición, cardio y suplementos) los días de más, bajo «Nutrición de hoy» (EsencialDiasMas.jsx)
  'esencial-dias-de-mas',
  // (18/12/2026) las de la 1.0.5 que faltaban y la del pago en pausa: «Tu primer mes» y «Tu año» (antes de pagar, en
  // EsencialCerca.jsx), «Tu grupo» (miniatura) y la tarjeta de pago en pausa (Esencial.jsx)
  'esencial-primer-mes', 'esencial-anio', 'esencial-grupo-salida', 'esencial-pago-pausa',
  // (27/12/2026) «Tu tensión y tus analíticas» (ui/TensionAnaliticas.jsx, en las dos apps) y «Traer mis pesos de otra app»
  // (EsencialTraerPesos.jsx)
  'esencial-tension-analiticas', 'esencial-tension-entreno', 'esencial-tension-toma', 'esencial-analitica', 'esencial-quien-lo-ve',
  'esencial-traer-pesos', 'esencial-traer-pesos-lista', 'esencial-traer-pesos-nada', 'esencial-una-o-dos',
  // (27/12/2026) los bloques de 12 semanas (EsencialBloques.jsx y EsencialPeriodo.jsx), la edad, la potencia y el equilibrio desde los
  // 60 (EsencialMayores.jsx) y el plan para dos y el regalo (EsencialDos.jsx)
  ...Object.values(ARTE_BLOQUE), 'esencial-bloque-siguiente', 'esencial-bloque-logrado', 'esencial-bloque-a-medias', 'esencial-edad',
  'esencial-potencia', ...Object.values(ARTE_POSTURA), 'esencial-equilibrio-sube',
  'esencial-dos', 'esencial-dos-invitar', 'esencial-dos-esperando', 'esencial-dos-dentro', 'esencial-regalo', 'esencial-regalo-acaba', 'esencial-codigo',
];
