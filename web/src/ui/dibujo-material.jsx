// (alta, 24) El material del cuestionario, con un dibujo para quien no sabe los nombres. Lo usan el cuestionario y la llegada a
// FBE Esencial (16/12/2026): por eso va suelto, sin cargar el uno con el otro.
const DIBUJO_MATERIAL = {
  barra: 'M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8',
  rack: 'M5 3v18M19 3v18M5 9h14M5 15h14M3 21h4M17 21h4',
  banco: 'M3 11h18M6 11v7M18 11v7M8 8h8',
  mancuernas: 'M6 8v8M18 8v8M3.5 10v4M20.5 10v4M6 12h12',
  kettlebells: 'M9 8.5a3 3 0 0 1 6 0M7.5 9h9M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z',
  poleas: 'M5 3h14M12 3v3M12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 10v8M9 18h6',
  maquinas: 'M5 21V4h4v17M9 8h7l3 4M9 15h8M3 21h18',
  gomas: 'M7 6c-3 3-3 9 0 12M17 6c3 3 3 9 0 12M7 6c3-2 7-2 10 0M7 18c3 2 7 2 10 0',
  dominadas: 'M3 4h18M7 4v4M17 4v4M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 12v5M9 21l3-4 3 4',
  cardio: 'M6 17.5a3 3 0 1 0 0 .01M18 17.5a3 3 0 1 0 0 .01M6 17.5 9.5 11h5l3.5 6.5M9.5 11l-1-3H6.5M14.5 11l1.5-3h2',
};
export const DibujoMaterial = ({ v }) => (DIBUJO_MATERIAL[v]
  ? <svg class="alta-mat" viewBox="0 0 24 24" aria-hidden="true"><path d={DIBUJO_MATERIAL[v]} /></svg> : null);
