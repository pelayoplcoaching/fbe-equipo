// (27/12/2026) FBE Esencial, los bloques de 12 semanas, en el navegador y con la demo («?previa=1», aunque está encendido desde el 27/12/2026):
//   · Rosa (62 años, su última semana): lo conseguido, el bloque que se le propone, los otros, y elegir uno con otra rutina;
//   · seguir con la suya: la semana que viene, suave; «adelgazar», con su pregunta; y sin «previa», encendido para todos.
//   Dentro de e2e.test.mjs:  const { probarBloquesEsencial } = await import('./e2e-bloques-esencial.mjs'); await probarBloquesEsencial({ navegador, check });
import { mkdirSync } from 'node:fs';

export async function probarBloquesEsencial({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  const abrir = async (ruta, ancho = 390, esquema = 'light') => {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true, serviceWorkers: 'block', colorScheme: esquema });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(`${base}/${ruta}`);
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await p.locator('.bienvenida').getByRole('button', { name: /Saltar/ }).click({ timeout: 5000 }).catch(() => {});
    await p.waitForTimeout(600);
    for (let i = 0; i < 4 && (await p.locator('[aria-modal="true"]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(350); }
    return { ctx, p };
  };
  const aSemana = async (p) => { await p.locator('nav.tabs').getByRole('button', { name: /Semana/ }).click(); await p.locator('.rut-tuya').first().waitFor({ timeout: 20000 }); };
  const foto = async (p, n) => { if (!capturas) return; mkdirSync(capturas, { recursive: true }); await p.waitForTimeout(500); await p.screenshot({ path: `${capturas}/${n}.png` }); };
  const desborda = (p) => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const hoja = (p, id) => p.locator(`[data-bloque="${id}"]`);

  // encendido para todos (Pelayo, 27/12/2026): sin «previa» también sale
  {
    const { ctx, p } = await abrir('?demo=esencial&como=rosa');
    await aSemana(p);
    check((await p.locator('[data-mi-bloque="acaba"]').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false)) && (await p.locator('.rut-tuya').first().textContent()).includes('Tu rutina'), 'encendido para todos: en «Tu rutina», su bloque, que acaba');
    await ctx.close();
  }
  // elegir otro bloque con otra rutina
  {
    const { ctx, p } = await abrir('?demo=esencial&previa=1&como=rosa', 360);
    check((await p.locator('.rut-tuya [data-mi-bloque="acaba"]').count()) === 1, 'en Hoy, desde la última semana, su siguiente bloque');
    await p.getByRole('button', { name: 'Ahora no' }).first().click();
    await p.waitForTimeout(300);
    check(!(await p.getByRole('button', { name: 'Ver mi siguiente bloque' }).count()), 'con «Ahora no», en Hoy no insiste');
    await aSemana(p);
    const mio = p.locator('.rut-tuya [data-mi-bloque="acaba"]');
    await mio.waitFor({ timeout: 15000 });
    check(/semana 12 de 12/.test(await mio.textContent()), 'en «Tu rutina», la semana 12 de 12');
    await mio.scrollIntoViewIfNeeded(); await foto(p, 'bloque-1');
    await mio.getByRole('button', { name: 'Ver mi siguiente bloque' }).click();
    const h = hoja(p, 'propuesta');
    await h.locator('.blo-uno').waitFor({ timeout: 20000 });
    const t = await h.textContent();
    check(/Más kilos en \d+ de \d+ ejercicios/.test(t) && /cm menos de cintura/.test(t), 'lo que ha conseguido, con sus kilos y su cintura');
    check(/Te propongo\s*Fuerza 45\+/.test(t) && /la silla y el equilibrio son lo que más margen/.test(t), 'le propone «Fuerza 45+», por sus pruebas');
    check((await h.locator('.blo-fila').count()) === 3 && (await h.locator('.blo-fila[data-id="fuerza"]').isDisabled()), 'los otros tres, y el que no le vale, con su motivo');
    check(!(await desborda(p)), 'no se sale de la pantalla');
    await foto(p, 'bloque-2');
    await h.getByRole('button', { name: 'Ver sus rutinas' }).click();
    const h45 = hoja(p, '45');
    await h45.locator('.blo-rut').first().waitFor();
    check((await h45.locator('.blo-rut').count()) >= 2 && (await h45.locator('.blo-rut[data-suya]').count()) === 1, 'sus rutinas: como sube en casi todo, la suya la primera');
    await foto(p, 'bloque-3');
    await h45.locator('.blo-rut:not([data-suya])').first().getByRole('button', { name: 'Elegir esta' }).click();
    await p.locator('.rut-confirmar').waitFor({ timeout: 15000 });
    const teclas = p.locator('.rut-confirmar .rut-tecla');
    if (await teclas.count()) { for (const k of [0, 2, 4]) { const b = teclas.nth(k); if ((await b.getAttribute('aria-pressed')) !== 'true' && !(await b.isDisabled())) await b.click(); } }
    await foto(p, 'bloque-4');
    await p.locator('.rut-confirmar').getByRole('button', { name: 'Cambiar a esta rutina' }).click();
    const el = p.locator('.rut-tuya [data-mi-bloque="elegido"]');
    await el.waitFor({ timeout: 15000 });
    // (las hojas se cierran con su movimiento: se espera a que acabe; si queda alguna, se dice cuál)
    const queda = await p.waitForFunction(() => !document.querySelector('[aria-modal="true"]'), null, { timeout: 6000 }).then(() => '').catch(() => p.locator('[aria-modal="true"]').first().innerText().catch(() => '?'));
    // (el bloque y la rutina se dicen juntos en cuanto se relee su plan; un momento antes, en la línea del bloque)
    await p.waitForTimeout(800);
    const dice = await p.locator('.rut-tuya').first().innerText();
    check(/Desde el lunes[\s\S]*Fuerza 45\+/.test(dice) && !queda, `elegido: desde el lunes, y las hojas se cierran${queda ? ` (queda: ${queda.slice(0, 80)})` : ` (${dice.replace(/\s+/g, ' ').slice(0, 160)})`}`);
    await foto(p, 'bloque-5');
    await ctx.close();
  }
  // seguir con la suya, «adelgazar» y su pregunta, y en oscuro
  {
    const { ctx, p } = await abrir('?demo=esencial&previa=1&como=rosa', 390, 'dark');
    await aSemana(p);
    await p.locator('.rut-tuya').getByRole('button', { name: 'Ver mi siguiente bloque' }).click();
    const h = hoja(p, 'propuesta');
    await h.locator('.blo-fila[data-id="adelgazar"]').click({ timeout: 20000 });
    const ha = hoja(p, 'adelgazar');
    check(/embarazada/.test(await ha.textContent()) && !(await ha.locator('.blo-rut').count()), '«adelgazar»: antes, la pregunta');
    await ha.getByRole('button', { name: 'Sí', exact: true }).click();
    check(/no es para ahora/.test(await ha.textContent()) && !(await ha.locator('.blo-rut').count()), 'si dice que sí, no se le ofrece');
    await ha.getByRole('button', { name: 'No', exact: true }).click();
    await ha.locator('.blo-rut').first().waitFor();
    check(/Mantenerlos ya cuenta como conseguido/.test(await ha.textContent()), 'y qué cuenta como conseguido');
    await foto(p, 'bloque-6');
    await ha.locator('.blo-rut[data-suya]').getByRole('button', { name: 'Seguir con ella' }).click();
    const el = p.locator('.rut-tuya [data-mi-bloque="elegido"]');
    await el.waitFor({ timeout: 15000 });
    check(/Adelgazar sin perder músculo/.test(await el.textContent()), 'sigue con su rutina en el bloque nuevo');
    const suave = await p.waitForFunction(() => (JSON.parse(localStorage.getItem('fbe-demo-esencial-v2') || '{}').esencial_notas || []).some((n) => n.tipo === 'suave'), null, { timeout: 8000 }).then(() => true).catch(() => false);
    check(suave, 'y la semana que viene queda pedida como suave');
    await ctx.close();
  }
  check(errores.length === 0, `sin errores de la página${errores.length ? `: ${errores.join(' | ')}` : ''}`);
}
