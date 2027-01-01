// «Programar según FBE»: la propuesta de la semana `destino` con las reglas, el check-in y las molestias del atleta, y qué
// cambios vienen marcados de partida. Lo usan la hoja de cada atleta (ProgramarFBE) y los borradores de todos a la vez
// (datos/borradores-semana.js), para que propongan y marquen exactamente lo mismo. Lógica pura: no lee ni escribe nada.
import { entradaDesdeBloque, pautasDeSemana, emparejar, diferencias } from './adaptador.js';
import { proponerSemana } from './proponer.js';
import { paraElMotor } from './guardadas.js';

// pico: null, lo que diga el foco de la semana de destino; true o false, probar con peaking o sin él
export function propuestaPara({ d, base, destino, ejercicios = {}, atleta = {}, guardadas = null, checkins = [], molestias = [], pesos = {}, pico = null, hoy }) {
  const suyas = paraElMotor(guardadas);
  const leida = entradaDesdeBloque({ d, base, destino, ejercicios, reglas: suyas.reglas, checkins, molestias, pesos, ...(hoy ? { hoy } : {}),
    atleta: { nivel: atleta?.nivel ?? null, perfil: suyas.perfil, volumen_objetivo: atleta?.volumen_objetivo ?? null, modalidad: atleta?.modalidad ?? null } });
  const foco = leida.contexto.focoSiguiente, conPico = pico ?? foco === 'peaking';
  const entrada = { ...leida, contexto: { ...leida.contexto, focoSiguiente: conPico ? (foco === 'descarga' ? foco : 'peaking') : foco === 'peaking' ? null : foco } };
  const dest = pautasDeSemana(d, destino);
  return { r: proponerSemana(entrada), entrada, dest, pares: emparejar(entrada.pautas, entrada.sesiones, dest.pautas, dest.sesiones) };
}

// Las filas de la propuesta con su pauta en la semana de destino y si aplicarla cambia algo
export const vistasDe = (filas, pares) => filas.map((f) => {
  const actual = pares[f.pauta_id] || null;
  return { f, actual, propuesta: f.propuesta, alternativa: null, cambia: !!actual && diferencias(actual, f.propuesta).length > 0 };
});

// ¿Viene marcado? Lo que cambia, sin candado y con confianza media o alta. (1/1/2027) Y en la segunda semana de un bloque, también
// lo que solo tiene confianza baja porque aún no hay semanas anteriores con las que comparar: si no, no vendría marcado nada
export const vieneMarcado = (v, { fijos = new Set(), semana = {} } = {}) => !!v.cambia && !(v.actual && fijos.has(v.actual.ejercicio_id))
  && (v.f.confianza !== 'baja' || (!!semana.primera && !!v.f.primeraVez));
