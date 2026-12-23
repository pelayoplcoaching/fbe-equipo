// (22/12/2026) Belleza 982-984, «la tanda de ordenar», bloque 6: comprobar (doc del proyecto «claude/propuesta-belleza-ordenar.md»).
// Aquí, el vigilante de las pistas (984): una pista de la primera vez por pantalla, como mucho. El otro vigilante (que lo
// tuyo empiece arriba) mide en el navegador: e2e-vista-3 (Semana, Fuerza, Cuerpo y el check-in), e2e-recetario-equipo
// (la primera receta) y e2e-progreso-204 (la cifra y la gráfica de Fuerza).
import { readFileSync, readdirSync, statSync } from 'node:fs';
const raiz = new URL('../web/src/ui/', import.meta.url);
const leer = (f) => readFileSync(new URL(f, raiz), 'utf8');
let ok = 0, mal = 0;
const check = (c, t) => { if (c) { ok++; console.log('  \u2713', t); } else { mal++; console.log('  \u2717', t); } };
const archivos = (dir = '') => readdirSync(new URL(dir || '.', raiz)).flatMap((n) => (statSync(new URL(`${dir}${n}`, raiz)).isDirectory() ? archivos(`${dir}${n}/`) : /\.jsx$/.test(n) ? [`${dir}${n}`] : []));

console.log('Una pista por pantalla, como mucho (984)');
{
  // Cada pantalla, con las pistas (las de caja, <Pista>) que pinta. Quien lleve dos tiene que decir por qué no coinciden
  const porArchivo = new Map();
  for (const f of archivos()) { const ids = [...leer(f).matchAll(/<Pista id="([^"]+)"/g)].map((m) => m[1]); if (ids.length && f !== 'comunes.jsx') porArchivo.set(f, ids); }
  const DOS = {
    // o entrenas (y llevas pestañas) o solo llevas la nutrición: una de las dos
    'atleta/Progreso.jsx': /\{entrena \? <Pista id="progreso"[^\n]*\n\s*: <Pista id="progreso-nutricion"/,
    // la de deslizar espera a que la de la sesión ya no salga (se mira al abrir la sesión)
    'atleta/Sesion.jsx': /let pistaDeslizar = true;[\s\S]*useState\(\(\) => \{ pistaDeslizar = \(esPorSuCuenta\(atleta\) && !propio\) \|\| leerPreferencia\('fbe-pista-sesion', false\) === true; \}\);[\s\S]*tactil\(\) && pistaDeslizar && <Pista id="deslizar-serie"/,
  };
  const conDos = [...porArchivo].filter(([, ids]) => ids.length > 1).map(([f]) => f);
  check(conDos.every((f) => DOS[f]?.test(leer(f))) && conDos.length === Object.keys(DOS).length,
    `(984) solo dos pantallas llevan dos pistas en su código, y nunca a la vez (${conDos.join(', ')}): quien añada otra, que pase por aquí`);
  const todas = [...porArchivo.values()].flat().sort();
  check(todas.join() === 'checkin,deslizar-serie,menu-semana,progreso,progreso-nutricion,semana,sesion,tu-dia', `(984) las pistas de la primera vez siguen siendo ocho, una por pantalla (${todas.join(', ')})`);
  check(/guardarPreferencia\('fbe-pista-deslizar-serie', true\);/.test(leer('atleta/FilaSerie.jsx')), '(984) quien ya desliza una serie no ve la pista de deslizar, haya salido o no');
  // Las de gesto son otra cosa (una línea pequeña junto a lo que se maneja con un gesto). Eran dos; desde el 23/12/2026, tres:
  // la de la figura en 3D («Gira la figura con el dedo.», aprobada por Pelayo), que solo sale a quien ha elegido «3D»
  const gesto = archivos().flatMap((f) => [...leer(f).matchAll(/<PistaGesto id="([^"]+)"/g)].map((m) => m[1])).sort();
  check(gesto.join() === 'asomar,cuerpo3d,grafica', `(984) y las de gesto, tres (${gesto.join(', ')}): una línea pequeña junto a lo que se maneja, no una caja`);
  check(/en3d\s*\?\s*<Cuerpo3D/.test(leer('atleta/Progreso.jsx')) && /leerPreferencia\('fbe-mapa-3d', false\) === true/.test(leer('atleta/Progreso.jsx')), '(984) la de la figura en 3D no coincide con la de Progreso el primer día: de serie sale el mapa plano');
}

console.log('\nRepaso de las etiquetas (973)');
{
  const css = readFileSync(new URL('../web/src/imagenes.css', import.meta.url), 'utf8');
  check(/\.foco-cab-k \{ font-size: var\(--letra-13\); opacity: \.75; font-weight: 700; \}/.test(css) && !/\.foco-cab-k \{[^}]*uppercase/.test(css), '(973, repaso) «Foco de la semana», en Semana, como se escribe (se había quedado en mayúsculas)');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
process.exit(mal ? 1 : 0);
