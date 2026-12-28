// (28/12/2026) «Tu reloj Garmin», en el navegador y con la demo («&garmin»): sin eso no sale. Ana (con coach) y Tomás (FBE Esencial) lo
// conectan de mentira, ven lo que tienen, lo mandan otra vez y lo desconectan. Y la página de vuelta (garmin.html), en sus casos.
//   Dentro de e2e.test.mjs:  const { probarGarmin } = await import('./e2e-garmin.mjs'); await probarGarmin({ navegador, check });
import { mkdirSync } from 'node:fs';
import { entrarPerfil, axeEn } from './e2e-perfil4-t1.mjs';

export async function probarGarmin({ navegador, check, base = 'http://localhost:4174', capturas = null }) {
  const errores = [];
  const contexto = (mas = {}) => navegador.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-ES', hasTouch: true, isMobile: true, timezoneId: 'Europe/Madrid', bypassCSP: true, reducedMotion: 'reduce', ...mas });
  const foto = async (p, n) => { if (!capturas) return; mkdirSync(capturas, { recursive: true }); await p.waitForTimeout(400); await p.screenshot({ path: `${capturas}/${n}.png` }); };
  const cabe = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const aConexiones = async (p) => {
    await p.locator('.indice-perfil').getByRole('button', { name: 'Ajustes' }).click();
    await p.locator('#grupo-conexiones').waitFor({ timeout: 10000 });
    await p.waitForTimeout(900);
  };
  for (const [quien, nombre, mas] of [['con coach', 'Ana López', {}], ['de noche y en 320', 'Ana López', { colorScheme: 'dark', viewport: { width: 320, height: 640 } }]]) {
    const ctx = await contexto(mas);
    try {
      const p = await entrarPerfil(ctx, nombre, base, errores, '&garmin');
      await aConexiones(p);
      const fila = p.getByRole('button', { name: /Tu reloj Garmin/ });
      check(await fila.count() === 1 && /Tus carreras y tu fuerza, en el reloj/.test(await fila.textContent()), `${quien}: en Conexiones, «Tu reloj Garmin»`);
      await fila.scrollIntoViewIfNeeded(); await foto(p, `garmin-${mas.colorScheme || 'light'}-1`);
      await fila.click();
      const hoja = p.getByRole('dialog', { name: 'Tu reloj Garmin' });
      await hoja.getByRole('button', { name: 'Conectar con Garmin' }).waitFor({ timeout: 10000 });
      check(await hoja.locator('.conexion-paso').count() === 3 && /No leemos tus actividades/.test(await hoja.textContent()), 'tres pasos, y qué se manda y qué no');
      await axeEn(p, '[role=dialog]', errores, 'Garmin, sin conectar'); await foto(p, `garmin-${mas.colorScheme || 'light'}-2`);
      await hoja.getByRole('button', { name: 'Conectar con Garmin' }).click();
      await hoja.getByRole('button', { name: 'Mandar ahora' }).waitFor({ timeout: 10000 });
      check(/5 sesiones en tu calendario de Garmin Connect/.test(await hoja.textContent()) && /1 sesión sin día/.test(await hoja.textContent()), 'conectado: las que están en su calendario y la que no tiene día');
      await axeEn(p, '[role=dialog]', errores, 'Garmin, conectado'); await foto(p, `garmin-${mas.colorScheme || 'light'}-3`);
      check(await cabe(p), 'nada se sale de la pantalla');
      await hoja.getByRole('button', { name: 'Mandar ahora' }).click();
      check(await p.getByText('Al día: sincroniza el reloj').first().waitFor({ timeout: 6000 }).then(() => true).catch(() => false), '«Mandar ahora» dice qué hacer después');
      await hoja.getByRole('button', { name: 'Desconectar', exact: true }).click();
      check(/Tus actividades no se tocan/.test(await hoja.textContent()), 'antes de desconectar, dice qué pasa'); await foto(p, `garmin-${mas.colorScheme || 'light'}-4`);
      await hoja.locator('.nota').getByRole('button', { name: 'Desconectar', exact: true }).click();
      await hoja.getByRole('button', { name: 'Conectar con Garmin' }).waitFor({ timeout: 10000 });
      check(true, 'desconectado');
    } finally { await ctx.close(); }
  }
  {
    const ctx = await contexto();
    const p = await entrarPerfil(ctx, 'Ana López', base, errores);
    await aConexiones(p);
    check(await p.getByRole('button', { name: /Tu reloj Garmin/ }).count() === 0, 'sin abrirlo, no sale');
    for (const [h, t] of [['si', 'Garmin conectado'], ['permiso', 'Falta un permiso'], ['no', 'No se ha conectado'], ['tarde', 'Ha pasado demasiado tiempo'], ['otra', 'Esa cuenta ya está en uso'], ['fallo', 'Garmin no contesta'], ['', 'Tu reloj Garmin']]) {
      const q = await ctx.newPage(); q.on('pageerror', (e) => errores.push(e.message));
      await q.goto(`${base}/garmin.html${h ? `#${h}` : ''}`);
      const v = await q.locator('h1:visible').allTextContents();
      check(v.length === 1 && v[0] === t && await cabe(q), `al volver de Garmin (${h || 'sin nada'}): «${t}»`);
      if (h === 'si') { await axeEn(q, 'body', errores, 'la vuelta'); await foto(q, 'garmin-vuelta'); }
      await q.close();
    }
    await ctx.close();
  }
  {
    // El coach, en su Cuenta: a quién le sale
    const ctx = await contexto();
    const p = await ctx.newPage(); p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(`${base}/?demo&garmin`);
    await p.locator('button.persona', { hasText: /Coach|Pelayo/ }).first().click();
    await p.locator('nav.tabs').waitFor();
    const { irASeccion } = await import('./secciones.mjs');
    await irASeccion(p, 'Cuenta');
    const caja = p.locator('.garmin-cuenta');
    await caja.waitFor({ timeout: 15000 });
    check(/Ahora no le sale a nadie/.test(await caja.textContent()), 'su coach: de primeras, a nadie');
    await caja.getByLabel('Probarlo con').selectOption({ label: 'Ana López' });
    await caja.getByRole('button', { name: 'Añadir', exact: true }).click();
    await caja.getByText(/Ahora solo le sale a Ana López/).waitFor({ timeout: 6000 });
    await caja.scrollIntoViewIfNeeded(); await axeEn(p, '.garmin-cuenta', errores, 'Garmin, en la Cuenta'); await foto(p, 'garmin-coach');
    await caja.getByRole('button', { name: 'Que les salga a todos' }).click();
    check(await caja.getByText(/Les sale a todos/).waitFor({ timeout: 6000 }).then(() => true).catch(() => false), 'a un atleta para probarlo, y luego a todos');
    await ctx.close();
  }
  check(!errores.length, errores.length ? `sin errores: ${errores.join(' || ')}` : 'sin errores y accesible');
}
