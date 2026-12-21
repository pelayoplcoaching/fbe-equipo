// (1.0.10+, pegatinas del chat, 154) Las seis pegatinas clásicas de FBE, en SVG: las usan la Comunidad (sus comentarios) y
// el chat (como «c-pr», «c-vamos»…, logica/pegatinas.js). Antes vivían en ui/CelebracionEquipo.jsx.
// Las pegatinas de FBE, dibujadas aquí (SVG en línea, originales): un disco o una forma con su texto. Los colores son de papel
// (iguales en claro y oscuro) y el texto, blanco sobre color o tinta oscura sobre amarillo
// (tam: el tamaño de la letra; ancho: lo que ocupa como mucho, para que no se salga de su forma)
export const DIBUJOS = {
  pr: { nombre: 'PR', fondo: '#EBC166', tinta: '#181626', forma: 'estrella', linea: 'PR', tam: 26, sub: 'récord', tamSub: 11 },
  a_tope: { nombre: 'A tope', fondo: '#E6424C', tinta: '#FFFFFF', forma: 'rayo', linea: 'A TOPE', tam: 17, ancho: 72 },
  semana_completa: { nombre: 'Semana completa', fondo: '#48C77C', tinta: '#00302E', forma: 'semana', linea: 'SEMANA', tam: 16, ancho: 70, sub: 'completa', tamSub: 12 },
  constancia: { nombre: 'Constancia', fondo: '#593EDE', tinta: '#FFFFFF', forma: 'llama', linea: 'CONSTANCIA', tam: 13, ancho: 76 },
  vamos: { nombre: 'Vamos', fondo: '#3A83ED', tinta: '#FFFFFF', forma: 'explosion', linea: '¡VAMOS!', tam: 14, ancho: 54 },
  dia_pierna: { nombre: 'Día de pierna', fondo: '#181626', tinta: '#FFFFFF', forma: 'barra', linea: 'DÍA DE', tam: 15, ancho: 62, sub: 'PIERNA', tamSub: 15, anchoSub: 62 },
};
const LETRA_PEGATINA = "'Archivo Variable', Archivo, system-ui, sans-serif";
function FormaPegatina({ forma, d }) {
  if (forma === 'estrella') {
    const pts = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 36 : 46, a = (Math.PI * 2 * i) / 16 - Math.PI / 2; return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`; }).join(' ');
    return <polygon points={pts} fill={d.fondo} stroke="#fff" stroke-width="4" stroke-linejoin="round" />;
  }
  if (forma === 'explosion') {
    const pts = Array.from({ length: 22 }, (_, i) => { const r = i % 2 ? 34 : 47, a = (Math.PI * 2 * i) / 22; return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`; }).join(' ');
    return <polygon points={pts} fill={d.fondo} stroke="#fff" stroke-width="4" stroke-linejoin="round" />;
  }
  return <rect x="5" y="17" width="90" height="66" rx="20" fill={d.fondo} stroke="#fff" stroke-width="4" />;
}
function AdornoPegatina({ forma, d }) {
  const c = d.tinta;
  if (forma === 'rayo') return <path d="M54 22 L38 50 H50 L44 72 L64 42 H52 Z" fill="#EBC166" opacity=".95" transform="translate(28 -6) scale(.55)" />;
  if (forma === 'llama') return <path d="M50 20 C58 32 66 38 62 52 C60 60 54 64 50 64 C44 64 38 58 38 50 C38 42 46 38 46 30 C48 34 50 36 52 38 C54 32 52 26 50 20 Z" fill="#FC8642" transform="translate(30 -4) scale(.6)" />;
  if (forma === 'semana') return <g>{Array.from({ length: 7 }, (_, i) => <circle key={i} cx={23 + i * 9} cy="27" r="3.2" fill={c} opacity=".85" />)}</g>;
  if (forma === 'barra') return <g fill="#EBC166"><rect x="22" y="25" width="56" height="3" rx="1.5" /><rect x="26" y="19" width="6" height="15" rx="2" /><rect x="68" y="19" width="6" height="15" rx="2" /></g>;
  return null;
}
export function Pegatina({ k, clase = '' }) {
  const d = DIBUJOS[k];
  const texto = DIBUJOS[k]?.nombre;
  if (!d) return null;
  return (
    <svg class={`pegatina ${clase}`} viewBox="0 0 100 100" role="img" aria-label={`Pegatina: ${texto}`}>
      <FormaPegatina forma={d.forma} d={d} />
      <AdornoPegatina forma={d.forma} d={d} />
      <text x="50" y={d.sub ? 56 : 60} text-anchor="middle" font-family={LETRA_PEGATINA} font-weight="900" font-size={d.tam} fill={d.tinta} aria-hidden="true"
        {...(d.ancho ? { textLength: d.ancho, lengthAdjust: 'spacingAndGlyphs' } : {})}>{d.linea}</text>{d.sub && ' '}
      {d.sub && <text x="50" y="72" text-anchor="middle" font-family={LETRA_PEGATINA} font-weight="800" font-size={d.tamSub} fill={d.tinta} aria-hidden="true"
        {...(d.anchoSub ? { textLength: d.anchoSub, lengthAdjust: 'spacingAndGlyphs' } : {})}>{d.sub}</text>}
    </svg>
  );
}
