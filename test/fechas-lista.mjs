// Las fechas con trampa con que se pasan las pruebas (test/por-fechas.mjs, y cada lunes en GitHub: .github/workflows/fechas.yml)
// Fechas con trampa: cada día de la semana, el cambio de día en Madrid frente a UTC, principio, mitad y fin de mes,
// Navidad, fin de año, año nuevo y las dos semanas del cambio de hora.
// (29/12/2026) Las de cada dia de la semana salen de la semana que viene: escritas a mano se quedaban en el pasado, y la prueba
// fallaba por fechas que ya no vuelven. De las fijas, solo las que aun no han pasado.
const HOY = new Date();
const dia = (n) => { const h = (HOY.getDay() + 6) % 7, d = new Date(Date.UTC(HOY.getFullYear(), HOY.getMonth(), HOY.getDate() + 7 - h + n)); return d.toISOString().slice(0, 10); };
const FIJAS = [
  '2026-12-30T12:00', // un 30 cuyo mañana no tiene igual 6 meses antes (no hay 31 de junio)
  '2026-12-31T23:30', // fin de año (cruza al 2027)
  '2027-01-01T10:00', // año nuevo, viernes
  '2027-01-31T21:00', // último día del mes, domingo por la noche
  '2027-02-01T09:00', // día 1
  '2027-02-15T09:00', // día 15
  '2027-03-28T10:00', // domingo del cambio a horario de verano
  '2027-03-29T08:00', // lunes después del cambio
  '2027-06-15T12:00', // dentro de unos meses: las fechas fijas escritas en las pruebas ya han pasado
  '2027-10-31T10:00', // domingo del cambio a horario de invierno
  '2027-12-24T18:00', // Nochebuena
  '2027-12-31T23:30', // fin de año
  '2028-02-29T12:00', // un 29 de febrero
];
export const FECHAS = [
  `${dia(0)}T08:00`, // lunes
  `${dia(1)}T13:00`, // martes
  `${dia(2)}T19:00`, // miércoles
  `${dia(3)}T10:00`, // jueves
  `${dia(4)}T22:00`, // viernes, noche
  `${dia(5)}T10:00`, // sábado
  `${dia(6)}T21:00`, // domingo, noche
  `${dia(0)}T00:20`, // lunes de madrugada (en UTC aún es domingo)
  `${dia(6)}T23:50`, // domingo a punto de medianoche (cruza al lunes durante la pasada)
  ...FIJAS.filter((f) => new Date(`${f}:00+01:00`) > HOY),
];

export const conZona = (f) => (/[zZ]|[+-]\d\d:\d\d$/.test(f) ? f : `${f}:00${desfaseMadrid(f)}`);
function desfaseMadrid(f) {
  // La hora de Madrid es +01:00 en invierno y +02:00 en verano: se prueba con las dos y se queda la que cuadra.
  for (const z of ['+01:00', '+02:00']) {
    const d = new Date(`${f}:00${z}`);
    const h = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
    if (h === f.slice(11, 16)) return z;
  }
  return '+01:00';
}

