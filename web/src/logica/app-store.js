// (10/12/2026) FBE Equipo en el App Store: el aviso que invita a pasar a la app de iPhone a quien usa la app web en un
// iPhone o iPad. Preparado y APAGADO: mientras APP_STORE sea null no sale nada. Se enciende poniendo aquí el enlace cuando
// Apple apruebe la app y Pelayo la publique (en el App Store del iPhone: «FBE Equipo» → Compartir → Copiar enlace; o
// https://apps.apple.com/es/app/id seguido del «ID de Apple» de App Store Connect → Información de la app).
// Solo para los atletas de la asesoría: FBE Esencial se sigue usando en la web (la app de iPhone se lo dice; App.jsx,
// soloEnLaWeb). Lógica pura, probada en test/nativo.test.mjs.
// (16/12/2026) Encendido: la app está en el App Store de España desde que Apple aprobó el comerciante de la UE (Pelayo, 14:04);
// el número es el «ID de Apple» de la app, el mismo del enlace de su evento en App Store Connect
export const APP_STORE = 'https://apps.apple.com/es/app/id6845258120';

const ENLACE_VALIDO = /^https:\/\/apps\.apple\.com\/[a-z0-9/._-]*id\d{6,}(\?[a-z0-9=&_-]*)?$/i;
export const enlaceValido = (e) => typeof e === 'string' && ENLACE_VALIDO.test(e);

// El enlace que vale ahora. Solo en un navegador automático (las pruebas) se puede poner otro con «fbe-probar-appstore»,
// para ver el aviso sin encenderlo para nadie.
export function enlaceAppStore() {
  if (enlaceValido(APP_STORE)) return APP_STORE;
  try {
    if (typeof navigator !== 'undefined' && navigator.webdriver) {
      const e = localStorage.getItem('fbe-probar-appstore');
      if (enlaceValido(e)) return e;
    }
  } catch { /* sin almacenamiento */ }
  return null;
}

// ¿Se le ofrece? Con el enlace, en un iPhone o iPad, fuera de la app de iPhone, a un atleta de la asesoría y no al coach
// mirando su propia ficha
export function ofrecerAppStore({ enlace, ios, enLaApp, atleta, propio = false }) {
  return enlaceValido(enlace) && !!ios && !enLaApp && !propio && !!atleta?.id && atleta.modalidad !== 'por_su_cuenta';
}

// Los textos (sin precios ni nada que suene a compra: la app es gratis y la asesoría se contrata fuera)
export const AVISO_APP_STORE = {
  titulo: 'FBE Equipo ya está en el App Store',
  texto: 'La app de iPhone: entras con tu correo y contraseña de siempre y tienes todo lo tuyo. Los avisos llegan mejor y se conecta con Salud sin atajos.',
  boton: 'Descargarla',
};
// El de «Primeros pasos» (va al abrir, por eso aparte y corto)
export const PASO_APP_STORE = { texto: 'Descárgala del App Store', boton: 'Descargarla' };
