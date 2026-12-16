// (IA del iPhone, tercera tanda, 14/12/2026) «¿Qué ceno?» pedido desde fuera del recetario (la tarjeta de comida de Hoy,
// Siri): se apunta para esta pestaña y se va a donde vive el recetario del equipo (en Comidas, vista «Recetario», para quien
// lleva la nutrición; si no, en Recetas). El recetario lo abre al pintarse, o al momento si ya estaba abierto.
// (La vista de Comidas se guarda como lo hace usePreferencia, en JSON: importar preferencias.js aquí lo sacaría del arranque.)
const CLAVE = 'fbe-abrir-que-ceno';
export const EVENTO_QUE_CENO = 'fbe-que-ceno';

export function pedirQueCeno({ enComidas = false } = {}) {
  try { sessionStorage.setItem(CLAVE, String(Date.now())); } catch { /* sin sitio: se abre el recetario y ya */ }
  if (enComidas) { try { localStorage.setItem('fbe-comidas-vista', '"equipo"'); } catch { /* */ } }
  const destino = enComidas ? '#comidas' : '#recetas';
  if (location.hash !== destino) location.hash = destino;
  try { window.dispatchEvent(new Event(EVENTO_QUE_CENO)); } catch { /* */ }
}

// ¿Lo había pedido hace un momento? (y se olvida, para que no vuelva a salir más tarde)
export function tomarQueCeno() {
  try {
    const t = Number(sessionStorage.getItem(CLAVE)) || 0;
    const si = t > 0 && Date.now() - t < 20000;
    sessionStorage.removeItem(CLAVE);
    return si;
  } catch { return false; }
}
