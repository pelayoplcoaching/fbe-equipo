// (5/12/2026, belleza 13.6, 13.15 y 13.20) Las fases del plan del año como una línea de tramos: cada uno, del ancho de lo
// que dura y del color de su tipo; el de ahora, más alto. Solo pinta (las fechas y los nombres van en la lista de debajo).
const dias = (f) => Math.max(1, Math.round((Date.parse(f.hasta) - Date.parse(f.desde)) / 864e5) + 1);

export function LineaFases({ fases = [], hoy = '' }) {
  if (!(fases.length > 1) || fases.some((f) => !f.desde || !f.hasta || Number.isNaN(Date.parse(f.desde)) || Number.isNaN(Date.parse(f.hasta)))) return null;
  return (
    <div class="fbB13-linea" aria-hidden="true">
      {fases.map((f, i) => <i key={f.id || i} data-t={f.tipo} data-a={hoy && String(f.desde) <= hoy && hoy <= String(f.hasta) ? '' : undefined} data-p={hoy && String(f.hasta) < hoy ? '' : undefined} style={{ flexGrow: dias(f) }} />)}
    </div>
  );
}
