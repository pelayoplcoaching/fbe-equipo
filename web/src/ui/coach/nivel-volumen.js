// (3/12/2026, capítulo de volumen) El nivel de un atleta para sus rangos de series por músculo, en las pantallas del
// coach: en FBE Equipo, el que le ha puesto su coach; en FBE Esencial, lo que dijo en su cuestionario (se pide aparte).
import { useApp, useCarga } from '../comunes.jsx';
import { nivelVolumen } from '../../logica/volumen.js';
import { esPorSuCuenta } from '../../logica/esencial.js';

export function useNivelVolumen(atleta) {
  const { api } = useApp();
  const suya = esPorSuCuenta(atleta);
  const c = useCarga(() => (suya && atleta?.id ? api.cuestionario(atleta.id).catch(() => null) : Promise.resolve(null)), [atleta?.id || null, suya]);
  return nivelVolumen({ nivel: atleta?.nivel ?? null, experiencia: c.datos?.experiencia ?? null, porSuCuenta: suya });
}
