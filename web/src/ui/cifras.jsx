// (5/12/2026, belleza por capítulos) Las cifras de una frase, en negrita. Solo pinta: el texto que se lee es el mismo.
const CIFRA = /(\d+(?:[.,]\d+)?(?: (?:a|o) \d+(?:[.,]\d+)?)?(?: ?%)?)/;
export function ConCifras({ texto }) {
  return <>{String(texto || '').split(CIFRA).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</>;
}
// «Por repeticiones: 13 % de 1 a 5 · 87 % de 6 a 15 · 0 % de más de 15.»: cada tramo, con el punto de su color en la barra
const TRAMOS = ['bajas', 'medias', 'altas'];
export function LeyendaReps({ texto }) {
  const t = String(texto || ''), i = t.indexOf(': '), partes = i > 0 ? t.slice(i + 2).split(' · ') : [];
  if (partes.length !== 3) return <>{t}</>;
  return <>{t.slice(0, i + 2)}{partes.map((x, k) => <span key={k} class="fb10-ley">{k > 0 ? ' · ' : ''}<i data-k={TRAMOS[k]} aria-hidden="true" />{x}</span>)}</>;
}
