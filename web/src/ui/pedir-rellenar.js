// (9/12/2026, nutricion, tanda 4) «Proponme la semana», desde Hoy: se apunta la peticion y Comidas, al abrirse, abre
// «Rellenar la semana». En su propio archivo para que Hoy no traiga al arranque todo lo de Comidas.
const PIDE_RELLENAR = 'fbe-abrir-rellenar';
export const pedirRellenar = () => { try { sessionStorage.setItem(PIDE_RELLENAR, '1'); } catch { /* sin almacenamiento */ } };
// (se consume al leerla: la hoja se abre una vez)
export const hayPeticionDeRellenar = () => { try { if (!sessionStorage.getItem(PIDE_RELLENAR)) return false; sessionStorage.removeItem(PIDE_RELLENAR); return true; } catch { return false; } };
// (sin consumirla: para que Comidas se ponga en «Tu semana», que es donde se abre)
export const pendienteDeRellenar = () => { try { return !!sessionStorage.getItem(PIDE_RELLENAR); } catch { return false; } };
