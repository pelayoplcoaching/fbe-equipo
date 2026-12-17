// (18/12/2026) Lo que Hoy carga para sus tarjetas de suplementos y de objetivos, y el Plan para el calendario, aparte de
// sus pantallas: las tarjetas y las hojas van en sus trozos y no se cargan al abrir la app, pero los datos se piden igual
// desde el principio. Suplementos.jsx, ObjetivosTuyos.jsx y Conexiones.jsx los reexportan.
import { useApp, useCarga } from '../comunes.jsx';

export function useSuplementos() {
  const { api, atleta, propio } = useApp();
  return useCarga(() => (propio ? Promise.resolve(null) : api.suplementos().catch(() => null)), [atleta.id, propio], { recuerdo: `suplementos:${atleta.id}` });
}

export function useObjetivosPropuestos() {
  const { api, atleta, propio } = useApp();
  return useCarga(() => (propio ? Promise.resolve(null) : api.objetivosPropuestos().catch(() => null)), [atleta.id, propio], { recuerdo: `objetivos-propuestos:${atleta.id}` });
}

// (api.integraciones: undefined sin la 051)
export function useIntegraciones(deps = []) {
  const { api, atleta, propio } = useApp();
  return useCarga(() => (!atleta?.id ? Promise.resolve({ sin: true }) : api.integraciones().then((i) => (i === undefined || i === null ? { sin: true } : i)).catch(() => ({ sin: true }))), [atleta?.id, ...deps]);
}
