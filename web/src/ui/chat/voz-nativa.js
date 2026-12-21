// (iPhone 1.0.10, F24, en pruebas) Las notas de voz con la grabadora del iPhone (FbeApp.notaEmpezar…): siguen grabando con el
// móvil bloqueado o en otra app. Solo si se enciende en Ajustes («Seguir grabando con el móvil bloqueado», apagado de serie) y
// con la 1.0.10 o posterior. Se presenta como una grabadora de la web (MediaRecorder: state, pause, resume, stop,
// ondataavailable, onstop, onerror) para que NotaVoz.jsx siga igual; al parar, el iPhone da el archivo (.m4a) y aquí se lee.
import { esApp, esAppAndroid, pluginNativo } from '../nativo.js';
import { leerAjustes } from '../ajustes.js';

const F = () => (esApp() && !esAppAndroid() ? pluginNativo('FbeApp') : null);
export const puedeVozNativa = () => typeof F()?.notaEmpezar === 'function';
export const usarVozNativa = () => puedeVozNativa() && leerAjustes().vozFondo === true;

// → { rec, stream } (como MediaRecorder y su stream) o { motivo: 'pedido' | 'denegado' | 'fallo', permitido }
export async function empezarNativa({ max = 0 } = {}) {
  const P = F();
  if (!P) return { motivo: 'fallo' };
  const r = await Promise.resolve(P.notaEmpezar({ max })).catch(() => null);
  if (!r?.ok) return { motivo: r?.motivo || 'fallo', permitido: !!r?.permitido };
  let oyente = null, sondeo = null;
  const soltar = () => { clearInterval(sondeo); try { oyente?.remove?.(); } catch { /* */ } };
  const rec = {
    nativa: true,
    state: 'recording',
    mimeType: 'audio/mp4',
    nivel: 0,
    ondataavailable: null, onstop: null, onerror: null,
    start() {},
    requestData() {},
    pause() { if (this.state !== 'recording') return; this.state = 'paused'; Promise.resolve(P.notaPausar()).catch(() => {}); },
    resume() { if (this.state !== 'paused') return; this.state = 'recording'; Promise.resolve(P.notaSeguir()).catch(() => {}); },
    stop() {
      if (this.state === 'inactive') return;
      this.state = 'inactive';
      soltar();
      Promise.resolve(P.notaParar()).then(async (x) => {
        const u = x?.ruta ? globalThis.Capacitor?.convertFileSrc?.(x.ruta) : null;
        const b = u ? await (await fetch(u)).blob() : null;
        if (b?.size) this.ondataavailable?.({ data: new Blob([b], { type: 'audio/mp4' }) });
      }).catch(() => {}).finally(() => this.onstop?.());
    },
    // (al cancelar, no se lee nada: el iPhone borra el archivo)
    cancelar() {
      if (this.state === 'inactive') return;
      this.state = 'inactive';
      soltar();
      Promise.resolve(P.notaCancelar()).catch(() => {});
    },
  };
  sondeo = setInterval(() => { if (rec.state === 'recording') Promise.resolve(P.notaNivel()).then((x) => { rec.nivel = Number(x?.n) || 0; }).catch(() => {}); }, 100);
  Promise.resolve(P.addListener?.('notaCortada', () => { if (rec.state !== 'inactive') rec.onerror?.(); })).then((h) => { oyente = h; }).catch(() => {});
  return { rec, stream: { getTracks: () => [] } };
}
