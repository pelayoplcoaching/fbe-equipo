// «Borrar mi cuenta» (migración 112; decisión de Pelayo del 29/11/2026: le llega la solicitud y la cierra él en unos días).
// El atleta la pide (o la anula mientras esté pendiente); el coach ve las pendientes en su Cuenta y, al cerrarla, la app
// borra la ficha con sus archivos (api.borrarAtleta) y la base borra la cuenta de acceso. Lo usan atleta/BorrarCuenta.jsx y
// coach/Cuenta.jsx (lo piden aparte: no va en el arranque). Sin la 112, la app dice a qué correo escribir.
export const falta112 = (e) => {
  const m = `${e?.message || ''} ${e?.details || ''} ${e?.hint || ''} ${e?.code || ''}`;
  return /solicitar_borrado_cuenta|anular_borrado_cuenta|mi_solicitud_borrado|solicitudes_borrado_pendientes|cerrar_solicitud_borrado/.test(m)
    && /schema cache|does not exist|no existe|PGRST202|42883|function|funci\u00f3n/i.test(m);
};

// La mía: { id, creada_en } si hay una pendiente, null si no, o 'sin112' si la base aún no tiene la 112
export async function miSolicitud(b) {
  try { return (await b.rpc('mi_solicitud_borrado', {})) || null; } catch (e) { if (falta112(e)) return 'sin112'; throw e; }
}
// Pedirla (con el motivo, si quiere darlo): devuelve su id
export async function solicitar(b, motivo = '') {
  return b.rpc('solicitar_borrado_cuenta', { p_motivo: String(motivo || '').trim().slice(0, 500) || null });
}
export async function anular(b) {
  return (await b.rpc('anular_borrado_cuenta', {})) === true;
}
// (coach) las pendientes: [{ id, nombre, atleta_id, motivo, creada_en }]; sin la 112, []
export async function pendientes(b) {
  try { return (await b.rpc('solicitudes_borrado_pendientes', {})) || []; } catch (e) { if (falta112(e)) return []; throw e; }
}
// (coach, 134) antes de cerrarla: retirar el permiso de Apple de esa cuenta, si entró con Apple (si no se puede, se sigue)
export const retirarApple = (b, id) => Promise.resolve(b.funcion?.('apple-compras', { revocar: id })).catch(() => null);
// (coach) cerrarla: 'ok', 'sin_cuenta_acceso' (hay que borrar la cuenta en Supabase → Authentication → Users) o 'no'
export async function cerrar(b, id) {
  return b.rpc('cerrar_solicitud_borrado', { p_id: id });
}
