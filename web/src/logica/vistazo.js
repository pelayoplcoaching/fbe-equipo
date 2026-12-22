// (orden 978, 22/12/2026) «Tu semana de un vistazo», en el check-in: cada frase de lineasSemanaCheckin (logica/cierre.js)
// partida en su cifra, su unidad y lo demás, para escribirla como una cifra grande con su pie. La frase entera sigue
// siendo la que oye el lector de pantalla. Si una frase no encaja (o cambia su redacción), sale tal cual, como frase.
// Va aparte de cierre.js para que viaje con el check-in y no pese al abrir la app. (En las expresiones regulares, las
// letras con tilde van escapadas: el empaquetado no las escapa y la app de iPhone las quiere en ASCII.)
const FORMAS = [
  [/^(\d+) de (\d+) (sesiones hechas)$/, (m) => ({ v: m[1], u: `de ${m[2]}`, pie: m[3] })],
  [/^(\d+) (sesi\u00f3n hecha|sesiones hechas)$/, (m) => ({ v: m[1], u: '', pie: m[2] })],
  [/^Esfuerzo medio (\S+)$/, (m) => ({ v: m[1], u: '', pie: 'esfuerzo medio' })],
  [/^(\S+) toneladas (en \S+ series)$/, (m) => ({ v: m[1], u: 't', pie: m[2] })],
  [/^\u00daltimo peso: (\S+) kg \((.+)\)$/, (m) => ({ v: m[1], u: 'kg', pie: `último peso, ${m[2]}` })],
];

// «2 de 3 sesiones hechas» → { v: '2', u: 'de 3', pie: 'sesiones hechas' }; lo que no encaja, null
export function cifraVistazo(frase) {
  for (const [re, hacer] of FORMAS) { const m = re.exec(String(frase || '')); if (m) return hacer(m); }
  return null;
}
