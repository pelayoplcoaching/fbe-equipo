// (466) El código de la invitación se pone solo en su forma (mayúsculas y guiones: FBE-XXXXX-XXXXX) al escribirlo o al
// pegarlo. Solo cuando se escribe al final y empieza por FBE: si se corrige por el medio, o no empieza así, se deja como
// está (el servidor lo acepta con o sin guiones).
export function formaDelCodigo(v, alFinal = true) {
  const mayus = String(v || '').toUpperCase();
  const s = mayus.replace(/[^A-Z0-9]/g, '');
  if (!alFinal || s.length > 13 || s.slice(0, 3) !== 'FBE') return mayus;
  // (el guion que se acaba de escribir al final de un grupo se queda: si no, parecería que la tecla no hace nada)
  const guion = /[-\s]$/.test(mayus) && (s.length === 3 || s.length === 8) ? '-' : '';
  return [s.slice(0, 3), s.slice(3, 8), s.slice(8, 13)].filter(Boolean).join('-') + guion;
}
