// (IA del iPhone, 13/12/2026) «Foto del plato»: el modelo del propio iPhone (iOS 27) mira la foto y dice qué alimentos ve y
// unos gramos a ojo. Luego va igual que «Con tus palabras»: cada uno se busca entre los alimentos básicos (las calorías y los
// macros salen de ahí, nunca del modelo) y el atleta lo revisa antes de sumarlo.

export const INSTRUCCIONES_FOTO = [
  'Eres un ayudante que apunta comidas en una app.',
  'Mira la foto de un plato y di qué alimentos se ven.',
  'Contesta solo con una línea por alimento, con este formato exacto: nombre | gramos.',
  'El nombre, corto, en español y en singular (por ejemplo «pechuga de pollo», «arroz blanco cocido», «brócoli»).',
  'Los gramos, un número entero: lo que calculas a ojo que hay en el plato.',
  'No pongas alimentos que no se vean. Si no ves comida, contesta: nada.',
].join('\n');
export const PREGUNTA_FOTO = '¿Qué alimentos hay en este plato y cuántos gramos aproximados de cada uno?';

// «pechuga de pollo | 150» → [{ nombre, gramos }] (como Comida.swift con «Con tus palabras»; lo que no tenga esa forma, fuera)
export function leerLineasComida(t) {
  const out = [];
  for (const linea of String(t || '').split(/\n+/)) {
    const partes = linea.split('|');
    if (partes.length < 2) continue;
    const nombre = partes[0].replace(/^[\s\-\u2022*\u00b7\u00ab\u00bb"]+|[\s\-\u2022*\u00b7\u00ab\u00bb"]+$/g, '').trim();
    const g = Number((partes[1].match(/\d+/) || [])[0]);
    if (!nombre || !Number.isFinite(g) || g <= 0 || g > 3000) continue;
    out.push({ nombre: nombre.slice(0, 60), gramos: g });
    if (out.length >= 12) break;
  }
  return out;
}

// La foto, más pequeña (como mucho 1024 px de lado, en JPEG), en base64 sin la cabecera: lo que mira el modelo
export async function fotoParaModelo(archivo, { lado = 1024, calidad = 0.82 } = {}) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    const k = Math.min(1, lado / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    const w = Math.max(1, Math.round((img.naturalWidth || img.width) * k)), h = Math.max(1, Math.round((img.naturalHeight || img.height) * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', calidad).replace(/^data:[^,]*,/, '');
  } finally { URL.revokeObjectURL(url); }
}
