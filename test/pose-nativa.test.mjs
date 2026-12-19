// (19/12/2026, análisis automático, punto 2) En la app de iPhone (1.0.8), los puntos del cuerpo con el modelo del propio
// iPhone (Vision, nativa/ios/App/App/Pose.swift, método poseImagen del plugin FbeApp). Aquí, con una carcasa de mentira:
//   · con poseImagen, crearDetector da el detector del iPhone (sin descargar el modelo de la web) y pasa el fotograma en JPEG;
//   · lo que devuelve el iPhone llega como los 33 puntos de siempre; sin nadie, null;
//   · en la demo, nunca el del iPhone; sin poseImagen (una app vieja), el de la web como siempre.
//   node test/pose-nativa.test.mjs
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const pedidas = [];
let respuesta = null;
const FbeApp = { async poseImagen(o) { pedidas.push(o); return respuesta; } };
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { FbeApp } };

const { crearDetector, hayPoseNativa, poseDisponible } = await import('../web/src/ui/tecnica/analisis/pose.js');
const lienzo = { toDataURL: (tipo, q) => `data:${tipo};base64,QUJD${q === 0.85 ? '' : 'X'}` };

console.log('\nLos puntos del cuerpo con el modelo del iPhone');
check(hayPoseNativa() && poseDisponible(false) && !poseDisponible(true), 'con poseImagen en la app, hay puntos del cuerpo (fuera de la demo; en la demo, solo los de prueba)');
const estados = [];
const det = await crearDetector({ complejidad: 1, alEstado: (e) => estados.push(e) });
check(det.nativo === true && estados.length === 0, 'crearDetector da el del iPhone, sin «descargando» (no hay nada que descargar)');

respuesta = { puntos: Array.from({ length: 33 }, (_, i) => [i / 100, 1 - i / 100, i % 2 ? 0.9 : 0]) };
const kp = await det.detectar(lienzo, 1.5);
check(pedidas.length === 1 && pedidas[0].base64 === 'QUJD', 'le pasa el fotograma en JPEG (calidad 0,85), sin el «data:…;base64,»');
check(Array.isArray(kp) && kp.length === 33 && kp[10].x === 0.1 && kp[10].y === 0.9 && kp[11].visibility === 0.9 && kp[10].visibility === 0, 'y recibe los 33 puntos como los de la web ({ x, y, visibility })');

respuesta = { puntos: null };
check(await det.detectar(lienzo, 2) === null, 'si el iPhone no ve a nadie, null');
respuesta = { puntos: [[0.5, 0.5, 1]] };
check(await det.detectar(lienzo, 2) === null, 'una respuesta incompleta, también null');
det.cerrar();
const antes = pedidas.length;
check(await det.detectar(lienzo, 3) === null && pedidas.length === antes, 'cerrado, no pide nada más');

globalThis.__fbePosePrueba = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
const demo = await crearDetector({ demo: true });
check(demo.prueba === true && !demo.nativo, 'en la demo, los puntos de prueba, nunca el del iPhone');
delete globalThis.__fbePosePrueba;

delete FbeApp.poseImagen;
check(!hayPoseNativa(), 'en una versión vieja de la app (sin poseImagen), no se usa');
let error = '';
try { await crearDetector({}); } catch (e) { error = e.message; }
check(/no están disponibles/.test(error), 'y sin el modelo de la web empaquetado (aquí, en las pruebas), avisa como siempre');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
