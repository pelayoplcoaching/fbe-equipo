// (27/12/2026, migración 158) El plan para dos y el regalo de FBE Esencial en la demo: lo mismo que hacen las funciones de la base,
// con las tablas en memoria. d: { tabla, insertar, borrar, persistirYa, yo (id de su ficha), uid, uuid, hoy, sumar, lunesDe }
const pila = (n) => String(n || '').trim().split(' ')[0];
const canon = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const mal = (m, code = '22023') => Object.assign(new Error(m), { code });
export const RPC_DOS = ['esencial_dos', 'esencial_dos_invitar', 'esencial_dos_separar', 'esencial_usar_codigo', 'mi_regalo', 'esencial_158'];
export function masMeses(iso, n) {
  const [a, m, d] = iso.split('-').map(Number), fin = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 + n, Math.min(d, fin))).toISOString().slice(0, 10);
}
export function rpcDos(nombre, args, d) {
  if (nombre === 'esencial_158') return true;
  const { tabla, insertar, borrar, persistirYa, yo, uid, uuid, hoy, sumar, lunesDe } = d;
  const ficha = (id) => tabla('atletas').find((a) => a.id === id) || null;
  const ahora = () => new Date().toISOString();
  const subs = tabla('stripe_suscripciones'), regalos = tabla('regalos'), invs = tabla('invitaciones');
  const lunes = sumar(lunesDe(hoy), 7);
  const pagado = (id) => subs.some((s) => (s.atleta_id === id || (s.plan === 'dos' && s.segunda_id === id)) && ['activa', 'impago'].includes(s.estado))
    || regalos.some((r) => r.atleta_id === id && r.canjeado_en && !r.acabado_en && !r.devuelto_en && r.hasta > hoy);
  const mia = yo ? ficha(yo) : null;
  if (nombre === 'mi_regalo') {
    if (!mia) return null;
    const r = regalos.filter((x) => x.atleta_id === yo && x.canjeado_en && !x.devuelto_en).sort((a, b) => String(b.canjeado_en).localeCompare(String(a.canjeado_en)))[0];
    if (!r) return null;
    if (r.hasta <= hoy && !r.acabado_en) { r.acabado_en = ahora(); if (!pagado(yo)) mia.estado = 'baja'; persistirYa(); }
    return { meses: r.meses, inicio: r.inicio, hasta: r.hasta, de: pila(r.comprador_nombre) || null, acabado: !!r.acabado_en };
  }
  if (nombre === 'esencial_dos') {
    if (!mia) return null;
    const s = subs.find((x) => x.plan === 'dos' && (x.atleta_id === yo || x.segunda_id === yo) && ['activa', 'impago'].includes(x.estado));
    if (!s) return null;
    const una = ficha(s.atleta_id), otra = ficha(s.segunda_id);
    if (una?.perfil_id && otra?.perfil_id && !s.racha_en) {
      s.racha_en = ahora();
      const r = { id: uuid(), codigo: uuid().replace(/[^a-z2-9]/g, '').slice(0, 6).toUpperCase(), creada_por: una.id, creada_en: ahora() };
      tabla('rachas').push(r);
      for (const a of [una, otra]) tabla('rachas_miembros').push({ racha_id: r.id, atleta_id: a.id, unido_en: r.creada_en, silencio: false });
      persistirYa();
    }
    if (s.segunda_id === yo) return { soy: 'segunda', otra: pila(una?.nombre), estado: 'dentro' };
    if (!otra) return { soy: 'titular', estado: 'sin' };
    if (otra.perfil_id) return { soy: 'titular', otra: pila(otra.nombre), estado: 'dentro' };
    const cad = invs.filter((i) => i.atleta_id === otra.id && !i.usada_en).map((i) => i.caduca_en).sort().pop() || '';
    return { soy: 'titular', otra: otra.nombre, estado: cad > ahora() ? 'invitada' : 'caducada', caduca: cad.slice(0, 10) };
  }
  if (!mia) throw mal('Solo atletas', '42501');
  if (nombre === 'esencial_dos_invitar') {
    const n = String(args?.p_nombre || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!n) throw mal('Escribe su nombre');
    const s = subs.find((x) => x.plan === 'dos' && x.atleta_id === yo && x.estado === 'activa');
    if (!s) throw mal('Tu plan no es para dos', '42501');
    let otra = ficha(s.segunda_id);
    if (otra?.perfil_id) throw mal('La segunda persona ya está dentro');
    const inicio = [mia.esencial_inicio || lunes, lunes].sort().pop();
    if (otra) { otra.nombre = n; otra.esencial_inicio = inicio; } else {
      otra = insertar('atletas', { nombre: n, email: null, estado: 'invitado', nivel: 'novato', nutricion: !!mia.nutricion, objetivo: mia.objetivo, modalidad: 'por_su_cuenta', esencial_inicio: inicio, esencial_stripe: true, perfil_id: null });
      s.segunda_id = otra.id; s.racha_en = null;
    }
    const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = [...crypto.getRandomValues(new Uint8Array(10))].map((x) => L[x % 32]).join('');
    for (const i of invs) if (i.atleta_id === otra.id && !i.usada_en) i.caduca_en = ahora();
    const caduca = [sumar(hoy, 14), sumar(inicio, 7)].sort().pop(), codigo = `FBE-${c.slice(0, 5)}-${c.slice(5)}`;
    insertar('invitaciones', { atleta_id: otra.id, codigo, caduca_en: `${caduca}T21:59:59.000Z` });
    persistirYa();
    return { codigo, caduca, nombre: n, inicio };
  }
  if (nombre === 'esencial_dos_separar') {
    const s = subs.find((x) => x.plan === 'dos' && x.segunda_id && (x.atleta_id === yo || x.segunda_id === yo));
    if (!s) return false;
    const otra = ficha(s.segunda_id);
    s.segunda_id = null; s.racha_en = null;
    if (otra && !otra.perfil_id) borrar('atletas', otra.id); else if (otra && !pagado(otra.id)) otra.estado = 'baja';
    persistirYa();
    return true;
  }
  // esencial_usar_codigo
  if (mia.modalidad !== 'por_su_cuenta') return { ok: false, error: 'seguimiento' };
  const inv = invs.find((i) => canon(i.codigo) === canon(args?.p_codigo) && !i.usada_en && i.caduca_en > ahora());
  const vacia = inv && ficha(inv.atleta_id);
  if (!vacia || vacia.perfil_id || vacia.modalidad !== 'por_su_cuenta') return { ok: false, error: 'codigo' };
  const s = subs.find((x) => x.plan === 'dos' && x.segunda_id === vacia.id && x.estado === 'activa');
  const r = regalos.find((x) => x.atleta_id === vacia.id && !x.canjeado_en && !x.devuelto_en);
  if (s && s.atleta_id === yo) return { ok: false, error: 'propio' };
  if (!s && !r) return { ok: false, error: 'codigo' };
  if (args?.p_mirar) return { ok: true, que: s ? 'dos' : 'regalo' };
  const otra = subs.some((x) => x.atleta_id === yo && ['activa', 'impago'].includes(x.estado) && !x.baja_al_final)
    || tabla('apple_suscripciones').some((x) => x.usuario_id === uid && ['activa', 'en_gracia'].includes(x.estado) && x.renueva);
  if (['baja', 'pausado'].includes(mia.estado)) mia.estado = 'activo';
  if (s) { s.segunda_id = yo; s.racha_en = null; mia.esencial_stripe = true; } else {
    r.atleta_id = yo; r.canjeado_en = ahora(); r.inicio = lunes; r.hasta = masMeses(lunes, r.meses);
  }
  borrar('atletas', vacia.id);
  persistirYa();
  return s ? { ok: true, que: 'dos', otra } : { ok: true, que: 'regalo', otra, hasta: r.hasta };
}
