// (rendimiento, 18/12/2026) Volver a abrir la app el mismo día: Hoy sale entero al momento (lo que ya se vio hoy en este móvil)
// y se pone al día por detrás. Con una base que tarda 250 ms en cada consulta (como con una cobertura regular):
//   · sin lo guardado (la demo de siempre), al volver a abrir Hoy aún tiene partes sin pintar;
//   · con lo guardado, ninguna parte sin pintar nada más abrir (y mucho más que leer), y lo de la base llega igual;
//   · tras escribir algo, lo guardado se vacía: si se abre otra vez justo después, se carga como siempre.
//   Suelta:  npm run build && FBE_PARTES=<n> node test/e2e.test.mjs
export async function probarRecuerdos({ navegador, check, base = 'http://localhost:4174' }) {
  const LAT = 250;
  const abrir = async ({ guardar }) => {
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', bypassCSP: true });
    await ctx.addInitScript(([LAT, guardar]) => {
      try {
        localStorage.setItem('fbe-escena-200', '1');
        localStorage.setItem('fbe-avisos-apilados', '0');
        if (guardar) localStorage.setItem('fbe-recuerdos-demo', '1'); else localStorage.removeItem('fbe-recuerdos-demo');
      } catch { /* */ }
      // cada consulta a la base de la demo tarda LAT ms (desde que arranca la app)
      let b = null;
      window.__consultas = 0;
      Object.defineProperty(globalThis, '__fbeDemo', {
        configurable: true,
        get() { return b; },
        set(x) {
          b = x;
          for (const m of ['select', 'rpc']) {
            const o = x[m].bind(x);
            x[m] = (...a) => { window.__consultas++; return new Promise((ok, ko) => { setTimeout(() => o(...a).then(ok, ko), LAT); }); };
          }
        },
      });
    }, [LAT, guardar]);
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(String(e).slice(0, 200)));
    return { ctx, p, errores };
  };
  const cerrarAvisos = async (p) => {
    for (let i = 0; i < 6; i++) {
      const dlg = p.locator('[role=dialog]').last();
      if (!(await dlg.isVisible().catch(() => false))) break;
      const b = dlg.getByRole('button', { name: /^(Entendido|Cerrar|Ahora no|Vamos|Empezar)$/ }).first();
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}); else await p.keyboard.press('Escape');
      await p.waitForTimeout(250);
    }
  };
  // Hoy quieto: nada cargándose a la vista durante 1,5 s
  const quieto = async (p) => {
    let q = 0;
    for (let i = 0; i < 120 && q < 1500; i++) {
      await p.waitForTimeout(250);
      const n = await p.evaluate(() => document.querySelectorAll('.siluetas, .reserva-hueco[data-hueco]').length);
      q = n ? 0 : q + 250;
    }
    return q >= 1500;
  };
  // Nada más volver a abrir (en cuanto sale la barra de abajo): lo que se está cargando a la vista y cuánto se lee ya
  const alAbrir = async (p) => {
    await p.reload();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    return p.evaluate(() => ({
      cargando: document.querySelectorAll('.siluetas, .reserva-hueco[data-hueco]').length,
      enteros: document.querySelectorAll('.siluetas, .reserva-hueco[data-hueco="entero"]').length,
      texto: (document.querySelector('.contenido')?.innerText || '').length,
      tuDia: !!document.querySelector('.tu-dia'),
      consultas: window.__consultas,
      traidas: globalThis.__fbeRecuerdosTraidos ?? null,
    }));
  };

  let sin = null;
  for (const guardar of [false, true]) {
    console.log(guardar ? '  Con lo guardado en el móvil' : '  Sin lo guardado (como antes)');
    const { ctx, p, errores } = await abrir({ guardar });
    await p.goto(`${base}/?demo`);
    await p.getByRole('button', { name: /Ana López/ }).first().click();
    await p.locator('nav.tabs').waitFor({ timeout: 30000 });
    await cerrarAvisos(p);
    check(await quieto(p), `${guardar ? '(con)' : '(sin)'} Hoy se carga entero la primera vez`);
    const tuDia = await p.locator('.tu-dia').count();
    // (al irse de la app, lo pendiente se guarda ya)
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await p.waitForTimeout(600);
    const r = await alAbrir(p);
    if (!guardar) {
      sin = r;
      check(r.enteros >= 2 && r.traidas === 0, `(sin) al volver a abrir, Hoy aún tiene ${r.enteros} partes sin pintar (${r.texto} letras a la vista)`);
    } else {
      check(r.traidas > 10, `(con) al abrir se traen del móvil ${r.traidas} cosas de las que ya se vieron hoy`);
      check(r.enteros === 0 && r.cargando <= 1, `(con) al volver a abrir no queda ninguna parte sin pintar (${r.enteros}; ${r.cargando} terminando de llegar)`);
      check(!sin || r.texto > sin.texto * 1.5, `(con) y se lee mucho más nada más abrir (${r.texto} letras frente a ${sin?.texto})`);
      check(!tuDia || r.tuDia, '(con) «Tu día» ya está nada más abrir');
      check(await quieto(p), '(con) y lo de la base llega por detrás sin siluetas');
      const consultas = await p.evaluate(() => window.__consultas);
      check(consultas > r.consultas, `(con) se pone al día con la base igual (${consultas - r.consultas} consultas después de pintar)`);

      // Escribir algo (lo que avisa datos/api.js al guardar cualquier cosa) vacía lo guardado: si se vuelve a abrir justo
      // después, no sale lo de antes de escribir
      await p.evaluate(() => window.dispatchEvent(new Event('fbe-escritura')));
      await p.waitForTimeout(150);
      const r2 = await alAbrir(p);
      check(r2.traidas === 0 && r2.enteros >= 2, `(con) tras escribir, al volver a abrir justo después se carga como siempre (${r2.enteros} partes sin pintar)`);
    }
    check(errores.length === 0, `${guardar ? '(con)' : '(sin)'} sin errores${errores.length ? `: ${errores.slice(0, 2).join(' | ')}` : ''}`);
    await ctx.close();
  }
}
