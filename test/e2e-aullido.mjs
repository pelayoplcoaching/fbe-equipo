// (v0.305) El aullido del lobo en la portada, de punta a punta (demo de FBE Equipo, móvil de 390 px):
//   · pedido por la prueba («fbe-probar-aullido») y con la portada entera: las capas de la portada pasan a la cabeza que
//     sube (#fbe-aullido, fotograma a fotograma), salen los ojos de oro y las ondas, vuelven al lobo de siempre y solo
//     entonces se va la portada; #fbe-lobo no cambia nunca (de él leen el lobo la bienvenida, el carné…);
//   · sin pedirlo (un navegador de pruebas nunca aúlla solo) o con la portada corta, nada cambia;
//   · un toque lo corta: el lobo de siempre vuelve en el acto y la portada se va.
//   Suelta:  npm run build && FBE_PARTES=<n> node test/e2e.test.mjs
export async function probarAullido({ navegador, check, base = 'http://localhost:4174' }) {
  const abrir = async ({ aullido = null, corta = false } = {}) => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    await ctx.addInitScript(([a, c]) => {
      try {
        localStorage.setItem('fbe-probar-portada', JSON.stringify({ corta: c, cielo: 'noche', luna: 0.7, estacion: '', fugaz: false }));
        if (a) localStorage.setItem('fbe-probar-aullido', JSON.stringify(a)); else localStorage.removeItem('fbe-probar-aullido');
      } catch { /* sin almacenamiento */ }
      // Lo que pasa en la portada: cada fotograma nuevo, a qué apuntan sus capas, si el lobo de siempre cambia y cuándo se va
      const reg = { fotos: 0, ultima: '', apuntaron: 0, volvio: 0, tFoto: 0, loboCambia: false, ondas: 0, oro: false, fuera: 0 };
      window.__aullido = reg;
      const mirar = () => {
        const lobo = document.getElementById('fbe-lobo'), portada = document.getElementById('portada');
        if (!lobo || !portada) return false;
        const d0 = lobo.getAttribute('d');
        new MutationObserver(() => { if (lobo.getAttribute('d') !== d0) reg.loboCambia = true; }).observe(lobo, { attributes: true });
        new MutationObserver(() => {
          const cabeza = document.getElementById('fbe-aullido');
          const d = (cabeza && cabeza.getAttribute('d')) || '';
          if (d && d !== reg.ultima) { reg.fotos++; reg.ultima = d; reg.tFoto = performance.now(); }
          const n = portada.querySelectorAll('use[href="#fbe-aullido"]').length;
          reg.apuntaron = Math.max(reg.apuntaron, n);
          if (reg.apuntaron && !n && !reg.volvio) reg.volvio = performance.now();
          if (document.getElementById('fbe-aullido-oro')) reg.oro = true;
          reg.ondas = Math.max(reg.ondas, document.querySelectorAll('#portada svg path[stroke="#ECEAFF"]').length);
        }).observe(portada, { attributes: true, attributeFilter: ['d', 'href'], subtree: true, childList: true });
        new MutationObserver(() => { if (!reg.fuera && !document.getElementById('portada')) reg.fuera = performance.now(); }).observe(document.documentElement, { childList: true, subtree: true });
        return true;
      };
      const intento = () => { if (!mirar()) setTimeout(intento, 5); };
      intento();
    }, [aullido, corta]);
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
    await p.goto(`${base}/?demo`, { waitUntil: 'commit' });
    return { ctx, p, errores };
  };
  const hasta = async (p, fn, ms = 12000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(50); } return false; };
  const leer = (p) => p.evaluate(() => window.__aullido);

  console.log('  Aúlla la primera vez del día');
  {
    const { ctx, p, errores } = await abrir({ aullido: {} });
    const salio = await hasta(p, () => !!window.__aullido?.fuera);
    const r = await leer(p);
    check(salio && r.fotos >= 15 && r.apuntaron >= 5, `las capas de la portada (${r.apuntaron}) pasan a la cabeza que sube, fotograma a fotograma (${r.fotos} dibujos)`);
    check(r.volvio > 0 && !r.loboCambia, 'y vuelven al lobo de siempre, que no ha cambiado ni un momento');
    check(r.oro && r.ondas === 3, `con los ojos de oro y las tres ondas (${r.ondas})`);
    check(r.volvio && r.fuera > r.volvio, `la portada se va cuando el lobo ya es el emblema (${Math.round(r.fuera - r.volvio)} ms después)`);
    const limpio = await p.evaluate(() => !document.getElementById('fbe-aullido') && !document.getElementById('fbe-aullido-oro') && !document.querySelector('svg path[stroke="#ECEAFF"]'));
    check(limpio, 'y no deja nada suyo en la página');
    check(errores.length === 0, `sin errores ${JSON.stringify(errores)}`);
    await ctx.close();
  }

  console.log('  Sin pedirlo, o con la portada corta, no aúlla');
  for (const [que, op] of [['sin pedirlo', { aullido: null }], ['con la portada corta', { aullido: {}, corta: true }]]) {
    const { ctx, p, errores } = await abrir(op);
    const salio = await hasta(p, () => !!window.__aullido?.fuera);
    const r = await leer(p);
    check(salio && r.fotos === 0 && !r.apuntaron && !r.oro && !r.loboCambia, `${que}: nada cambia y la portada se va como siempre`);
    check(errores.length === 0, `${que}: sin errores ${JSON.stringify(errores)}`);
    await ctx.close();
  }

  console.log('  Un toque lo corta');
  {
    const { ctx, p, errores } = await abrir({ aullido: {} });
    const empezo = await hasta(p, () => (window.__aullido?.fotos || 0) > 0);
    await p.touchscreen.tap(195, 300);
    await p.waitForTimeout(60);
    const tras = await p.evaluate(() => ({ apunta: !!document.querySelector('#portada use[href="#fbe-aullido"]'), oro: !!document.getElementById('fbe-aullido-oro'), cambia: window.__aullido.loboCambia }));
    check(empezo && !tras.apunta && !tras.oro && !tras.cambia, 'al tocar, vuelve el lobo de siempre en el acto (y sin los ojos de oro)');
    const salio = await hasta(p, () => !!window.__aullido?.fuera, 8000);
    check(salio, 'y la portada se va');
    check(errores.length === 0, `sin errores ${JSON.stringify(errores)}`);
    await ctx.close();
  }
}
