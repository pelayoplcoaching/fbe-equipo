// (9/12/2026) «Agua repartida en el día» (protocolo 21; aprobado por Pelayo el 9/12): el contador de vasos de 250 ml, en su ficha
// y en la tarjeta de Hoy. La meta, orientativa: 6-8 vasos o, si tu coach te puso el hábito «Agua», la suya (y entonces cada vaso
// suma 250 ml a tu hábito, sin apuntarlo dos veces). Sin hábito, los vasos del día se quedan en este móvil. Al llegar a la
// meta, ofrece marcar el protocolo hecho hoy. Aparte y pequeño: la tarjeta de Hoy no arrastra lo demás de Alimentación.
import { useState, useEffect } from 'preact/hooks';
import { useApp, useCarga, useApuntar, Icono } from './comunes.jsx';
import { leerPreferencia, guardarPreferencia } from './preferencias.js';
import { vibrar } from './hapticos.js';
import { fechaMadrid } from '../logica/fechas.js';
import { leerHabitoAgua } from '../datos/api-agua.js';
import { metaAgua, vasosDe, conVaso, textoVasos, aguaCumplida, CLAVE_VASOS, vasosGuardados, MAX_VASOS } from '../logica/agua.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
// «0,75 l», «2 l», «750 ml»
const cantidad = (v, h) => { const x = Number(v) || 0; return String(h?.unidad || '').trim().toLowerCase() === 'ml' ? `${Math.round(x)} ml` : `${String(Math.round(x * 100) / 100).replace('.', ',')} l`; };

// Los vasos de hoy: { n, meta, mas, menos, habito }
export function useAgua(activo = true) {
  const { backend, atleta, api } = useApp();
  const apuntar = useApuntar();
  const hoy = fechaMadrid();
  const id = atleta?.id || null;
  const clave = `${CLAVE_VASOS}:${id || 'yo'}`;
  const hab = useCarga(() => (activo && id ? leerHabitoAgua(backend, id, hoy) : Promise.resolve({ habito: null })), [activo, id, hoy], { recuerdo: activo && id ? `agua:${id}:${hoy}` : null });
  const [local, setLocal] = useState(() => vasosGuardados(leerPreferencia(clave, null), hoy));
  // lo apuntado en el hábito desde sus anillos de Hoy
  useEffect(() => { const al = (e) => { if (e.detail !== 'agua') hab.recargar(true); }; window.addEventListener('fbe-habito', al); return () => window.removeEventListener('fbe-habito', al); }, [hab.recargar]);
  const h = hab.datos?.habito || null;
  const meta = metaAgua(h);
  const n = h ? vasosDe(h.hoy, h) : local;
  // Con hábito, se apunta en él (al momento; sin conexión, a la cola) y se avisa a sus anillos de Hoy
  const ponerHabito = (valor) => hab.alMomento((d) => ({ ...d, habito: { ...d.habito, hoy: valor } }),
    () => apuntar(id, 'habito', { habito_id: h.id, fecha: hoy, valor }, () => api.apuntarHabito(h.id, hoy, valor)))
    .then((r) => { try { window.dispatchEvent(new CustomEvent('fbe-habito', { detail: 'agua' })); } catch { /* */ } return r; });
  const ponerLocal = (x) => { const v = Math.max(0, Math.min(MAX_VASOS, x)); setLocal(v); guardarPreferencia(clave, { fecha: hoy, n: v }); return Promise.resolve(); };
  const mas = () => (n >= MAX_VASOS ? Promise.resolve() : h ? ponerHabito(conVaso(h.hoy, h, 1)) : ponerLocal(n + 1));
  const menos = () => (n <= 0 ? Promise.resolve() : h ? ponerHabito(conVaso(h.hoy, h, -1)) : ponerLocal(n - 1));
  return { n, meta, mas, menos, habito: h, listo: hab.datos != null };
}

// Los vasos, dibujados: tantos como la meta (hasta 12), los bebidos llenos
function Vasos({ n, meta }) {
  const total = Math.min(12, Math.max(meta.max, n));
  return (
    <span class="prot-agua-vasos" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => <i key={i} data-lleno={i < n ? '' : undefined} data-meta={i === meta.min - 1 ? '' : undefined} />)}
      {n > total && <b class="mini num">{`+${n - total}`}</b>}
    </span>
  );
}

// En la ficha: los vasos, «+1 vaso» y «quitar uno», de dónde sale la meta y, al llegar, «Marcar hecho hoy»
// puedeMarcar: si lo tiene activado y aún no lo ha marcado hoy; alMarcar(): lo marca
export function ContadorAgua({ puedeMarcar = false, alMarcar = null }) {
  const { aviso } = useApp();
  const a = useAgua(true);
  const [ocupado, setOcupado] = useState(false);
  const hacer = (fn, mas) => {
    setOcupado(true);
    const llega = mas && !aguaCumplida(a.n, a.meta) && aguaCumplida(a.n + 1, a.meta);
    vibrar(llega ? 'anillo' : 'elegir', { sonido: false });
    return fn().catch((e) => aviso(e.message, 'error')).finally(() => setOcupado(false));
  };
  const cumplida = aguaCumplida(a.n, a.meta);
  return (
    <section class="panel panel-pad pila-s prot-agua" aria-label="Tus vasos de hoy" data-cumplida={cumplida ? '' : undefined}>
      <div class="prot-agua-cab">
        <span class="prot-agua-ico" aria-hidden="true"><Icono n="agua" style={ico(18)} /></span>
        <strong>Tus vasos de hoy</strong>
        <span class="prot-agua-n num" aria-live="polite">{textoVasos(a.n, a.meta)}</span>
      </div>
      <Vasos n={a.n} meta={a.meta} />
      <div class="prot-agua-botones">
        <button type="button" class="btn btn-primario prot-agua-mas" disabled={ocupado || a.n >= MAX_VASOS} onClick={() => hacer(a.mas, true)}><Icono n="mas" style={ico(16)} /> 1 vaso</button>
        <button type="button" class="btn plano prot-agua-menos" disabled={ocupado || a.n <= 0} onClick={() => hacer(a.menos, false)} aria-label="Quitar un vaso"><Icono n="menos" style={ico(16)} /></button>
      </div>
      <p class="mini terciario">{a.habito
        ? `Un vaso son 250 ml y cada uno suma a tu hábito «${a.habito.nombre}»: hoy llevas ${cantidad(a.habito.hoy, a.habito)} de ${cantidad(a.habito.objetivo, a.habito)}.`
        : 'Un vaso son 250 ml: 6-8 vasos son los 1,5-2 litros de bebida para empezar; más con calor o si te mueves mucho. Se cuentan en este móvil y empiezan de cero cada día.'}</p>
      {cumplida && puedeMarcar && alMarcar && (
        <div class="prot-agua-meta" role="status">
          <Icono n="hecho" style={ico(16, 'ok')} /><span class="peq">Ya llevas tu meta de hoy.</span>
          <button type="button" class="btn btn-peq btn-primario" onClick={alMarcar}>Marcar hecho hoy</button>
        </div>
      )}
    </section>
  );
}

// En la tarjeta de Hoy: una fila con los vasos y «+1 vaso». alMeta(): al llegar a la meta (si no lo ha marcado), lo ofrece
export function AguaHoy({ hecho = false, alMeta = null }) {
  const { aviso } = useApp();
  const a = useAgua(true);
  const [ocupado, setOcupado] = useState(false);
  const hacer = (fn, mas) => {
    setOcupado(true);
    const llega = mas && !aguaCumplida(a.n, a.meta) && aguaCumplida(a.n + 1, a.meta);
    vibrar(llega ? 'anillo' : 'elegir', { sonido: false });
    return fn().then(() => { if (llega && !hecho) alMeta?.(); }).catch((e) => aviso(e.message, 'error')).finally(() => setOcupado(false));
  };
  return (
    <div class="prot-agua-hoy" data-cumplida={aguaCumplida(a.n, a.meta) ? '' : undefined}>
      <span class="prot-agua-ico" aria-hidden="true"><Icono n="agua" style={ico(14)} /></span>
      <span class="peq prot-agua-hoy-t"><span class="sr">Agua: </span><span class="num">{textoVasos(a.n, a.meta)}</span></span>
      <button type="button" class="btn btn-peq plano prot-agua-menos" disabled={ocupado || a.n <= 0} onClick={() => hacer(a.menos, false)} aria-label="Quitar un vaso"><Icono n="menos" style={ico(14)} /></button>
      <button type="button" class="btn btn-peq prot-agua-mas" disabled={ocupado || a.n >= MAX_VASOS} onClick={() => hacer(a.mas, true)}><Icono n="mas" style={ico(14)} /> 1 vaso</button>
    </div>
  );
}
