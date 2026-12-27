// (27/12/2026, migración 158) El plan para dos y el regalo de FBE Esencial, contra la base. Sin la 158 (o sin sesión), nada: la app
// sigue como estaba. Lo carga quien lo usa (ui/atleta/EsencialDos.jsx).
const falta158 = (e) => /esencial_dos|esencial_158|mi_regalo|esencial_usar_codigo|PGRST202|42883/.test(`${e?.message || ''} ${e?.code || ''}`);
const mirado = new WeakMap();   // base → Map(quién → { t, p })
const VALE_MS = 60000;
const quien = (b) => { try { return b.auth?.sesion?.()?.user?.id || ''; } catch { return ''; } };

// → { dos, regalo } (cada uno, null si no tiene) | null sin la 158
export function dosYRegalo(b) {
  const k = quien(b), m = mirado.get(b) || new Map();
  mirado.set(b, m);
  const ya = m.get(k);
  if (ya && Date.now() - ya.t < VALE_MS) return ya.p;
  const p = Promise.all([b.rpc('esencial_dos', {}), b.rpc('mi_regalo', {})]).then(([dos, regalo]) => ({ dos: dos || null, regalo: regalo || null }))
    .catch((e) => { m.delete(k); if (falta158(e)) return null; throw e; });
  m.set(k, { t: Date.now(), p });
  return p;
}
const olvidar = (b) => mirado.delete(b);
export const invitarSegunda = async (b, nombre) => { const r = await b.rpc('esencial_dos_invitar', { p_nombre: nombre }); olvidar(b); return r; };
export const separarse = async (b) => { const r = await b.rpc('esencial_dos_separar', {}); olvidar(b); return r === true; };
// ¿Vale ese código? (sin usarlo) Si no se puede saber, no
export const valeCodigo = (b, codigo) => b.rpc('esencial_usar_codigo', { p_codigo: codigo, p_mirar: true }).then((r) => r?.ok === true).catch(() => false);
export const usarCodigo = async (b, codigo) => { const r = await b.rpc('esencial_usar_codigo', { p_codigo: codigo }); olvidar(b); return r; };
