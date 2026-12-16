// (10/12/2026) El certificado y el perfil de distribucion de una compilacion para TestFlight, pedidos a App Store Connect con
// la clave de API (.github/workflows/ios-testflight.yml). Por que no la firma automatica de Xcode: con un nombre de equipo
// con tilde («Cidón»), lo que Xcode vuelve a firmar al exportar no cumple su propio requisito de firma y Apple lo rechaza al
// subir («Invalid Signature. Code failed to satisfy specified code requirement(s)»; es un fallo conocido de Apple). Firmando
// la compilacion directamente con un certificado de distribucion propio, ese paso no existe.
//
//   node nativa/firma/asc.mjs preparar
//     ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH (el .p8), BUNDLE_ID, CSR_PATH (la peticion de certificado, PEM),
//     CERT_PATH (donde dejar el certificado, DER), NOMBRE_PERFIL, SALIDA (un .json con lo creado)
//     EXTENSIONES (opcional, 11/12/2026): identificadores de las extensiones, separados por comas (la de widgets,
//     com.fuerzabasadaenevidencia.equipo.widgets). Si no estan en la cuenta se dan de alta; cada una lleva su perfil.
//     CAPACIDADES (opcional, 11/12/2026): capacidades de la app que hay que activar si no lo estan (ASSOCIATED_DOMAINS;
//     APPLE_ID_AUTH desde el 16/12/2026, con su ajuste de app principal).
//     (12/12/2026) Una extension puede llevar las suyas tras dos puntos, separadas por «|»: la app del Apple Watch,
//     «com.fuerzabasadaenevidencia.equipo.watchkitapp:HEALTHKIT» (el pulso en el entreno).
//
// Antes de crear nada quita lo que dejaron las compilaciones anteriores: los perfiles «FBE Equipo CI …» y los certificados
// de distribucion mas viejos (Apple deja tener tres; se conserva el mas reciente, que firmo la ultima subida). En esta cuenta
// los unicos certificados de distribucion son los que crea este guion. No escribe ninguna clave en la salida.
import { createSign, createPrivateKey } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const E = process.env;
const pide = (n) => { if (!E[n]) { console.error(`Falta ${n}`); process.exit(2); } return E[n]; };
const b64u = (x) => Buffer.from(x).toString('base64url');

function token() {
  const ahora = Math.floor(Date.now() / 1000);
  const cab = b64u(JSON.stringify({ alg: 'ES256', kid: pide('ASC_KEY_ID'), typ: 'JWT' }));
  const cuerpo = b64u(JSON.stringify({ iss: pide('ASC_ISSUER_ID'), iat: ahora, exp: ahora + 600, aud: 'appstoreconnect-v1' }));
  const f = createSign('SHA256');
  f.update(`${cab}.${cuerpo}`);
  const firma = f.sign({ key: createPrivateKey(readFileSync(pide('ASC_KEY_PATH'))), dsaEncoding: 'ieee-p1363' });
  return `${cab}.${cuerpo}.${b64u(firma)}`;
}

async function api(metodo, ruta, cuerpo = null) {
  const r = await fetch(`https://api.appstoreconnect.apple.com/v1${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token()}`, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (r.status === 204) return null;
  const texto = await r.text();
  let json = null;
  try { json = JSON.parse(texto); } catch { /* no es JSON */ }
  if (!r.ok) {
    const errores = (json?.errors || []).map((e) => `${e.status} ${e.code}: ${e.detail || e.title}`).join(' | ') || texto.slice(0, 300);
    throw new Error(`${metodo} ${ruta.split('?')[0]} -> ${r.status}. ${errores}`);
  }
  return json;
}

async function preparar() {
  const nombrePerfil = pide('NOMBRE_PERFIL'), bundle = pide('BUNDLE_ID');
  // 1. lo que dejaron las compilaciones anteriores
  const perfiles = (await api('GET', '/profiles?limit=200&fields[profiles]=name,profileType')).data || [];
  for (const p of perfiles.filter((x) => String(x.attributes?.name || '').startsWith('FBE Equipo CI'))) {
    await api('DELETE', `/profiles/${p.id}`).then(() => console.log(`perfil anterior quitado: ${p.attributes.name}`)).catch((e) => console.log(`(no se pudo quitar un perfil anterior: ${e.message})`));
  }
  const certs = ((await api('GET', '/certificates?limit=200&filter[certificateType]=DISTRIBUTION&fields[certificates]=certificateType,expirationDate,serialNumber')).data || [])
    .sort((a, b) => String(a.attributes?.expirationDate).localeCompare(String(b.attributes?.expirationDate)));
  console.log(`certificados de distribucion que ya habia: ${certs.length}`);
  while (certs.length >= 2) {
    const viejo = certs.shift();
    await api('DELETE', `/certificates/${viejo.id}`).then(() => console.log('certificado anterior anulado (el mas viejo)')).catch((e) => console.log(`(no se pudo anular un certificado anterior: ${e.message})`));
  }
  // 2. el certificado de esta compilacion
  const cert = (await api('POST', '/certificates', { data: { type: 'certificates', attributes: { certificateType: 'DISTRIBUTION', csrContent: readFileSync(pide('CSR_PATH'), 'utf8') } } })).data;
  writeFileSync(pide('CERT_PATH'), Buffer.from(cert.attributes.certificateContent, 'base64'));
  console.log(`certificado de distribucion creado (caduca el ${String(cert.attributes.expirationDate).slice(0, 10)})`);
  // 3. el perfil del App Store de la app y, si las hay, de cada extension, con ese certificado
  const creados = {};
  const perfilDe = async (id, nombre, alta = false, capacidades = null) => {
    const ids = (await api('GET', `/bundleIds?limit=200&filter[identifier]=${encodeURIComponent(id)}&fields[bundleIds]=identifier,platform`)).data || [];
    let b = ids.find((x) => x.attributes?.identifier === id);
    if (!b && alta) {
      b = (await api('POST', '/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: id, name: `FBE Equipo ${id.split('.').pop()}`, platform: 'IOS' } } })).data;
      console.log(`identificador dado de alta: ${id}`);
    }
    if (!b) throw new Error(`El identificador ${id} no esta en la cuenta (Certificates, Identifiers & Profiles -> Identifiers).`);
    // (11/12/2026) Las capacidades que necesita (CAPACIDADES, solo para la app): si no estan activadas en el identificador,
    // se activan antes de pedir el perfil (si no, el perfil no las lleva y la firma falla)
    if (id === bundle || capacidades) {
      const quiere = (capacidades || String(E.CAPACIDADES || '').split(',')).map((x) => x.trim()).filter(Boolean);
      if (quiere.length) {
        const tiene = new Set(((await api('GET', `/bundleIds/${b.id}/bundleIdCapabilities`)).data || []).map((c) => c.attributes?.capabilityType));
        for (const c of quiere.filter((x) => !tiene.has(x))) {
          // (16/12/2026) «Sign in with Apple» pide decir si la app es la principal de su grupo (lo es)
          const ajustes = c === 'APPLE_ID_AUTH' ? { settings: [{ key: 'APPLE_ID_AUTH_APP_CONSENT', options: [{ key: 'PRIMARY_APP_CONSENT' }] }] } : {};
          await api('POST', '/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: c, ...ajustes }, relationships: { bundleId: { data: { type: 'bundleIds', id: b.id } } } } });
          console.log(`capacidad activada: ${c}`);
        }
      }
    }
    const perfil = (await api('POST', '/profiles', { data: { type: 'profiles', attributes: { name: nombre, profileType: 'IOS_APP_STORE' },
      relationships: { bundleId: { data: { type: 'bundleIds', id: b.id } }, certificates: { data: [{ type: 'certificates', id: cert.id }] } } } })).data;
    const contenido = Buffer.from(perfil.attributes.profileContent, 'base64');
    for (const carpeta of [join(homedir(), 'Library/MobileDevice/Provisioning Profiles'), join(homedir(), 'Library/Developer/Xcode/UserData/Provisioning Profiles')]) {
      mkdirSync(carpeta, { recursive: true });
      writeFileSync(join(carpeta, `${perfil.attributes.uuid}.mobileprovision`), contenido);
    }
    console.log(`perfil del App Store creado: ${perfil.attributes.name}`);
    creados[id] = perfil.attributes.name;
    return perfil;
  };
  const perfil = await perfilDe(bundle, nombrePerfil);
  for (const ext of String(E.EXTENSIONES || '').split(',').map((x) => x.trim()).filter(Boolean)) {
    const [id, caps] = ext.split(':');
    // (14/12/2026) el nombre, con lo que va detrás del de la app («watchkitapp widgets»): con solo la última parte, las
    // complicaciones del reloj se llamaban como los widgets del iPhone y Apple no deja dos perfiles con el mismo nombre
    const resto = id.startsWith(`${bundle}.`) ? id.slice(bundle.length + 1).replace(/\./g, ' ') : id.split('.').pop();
    await perfilDe(id, `${nombrePerfil} ${resto}`, true, caps ? caps.split('|') : null);
  }
  writeFileSync(pide('SALIDA'), JSON.stringify({ certId: cert.id, profileId: perfil.id, profileName: perfil.attributes.name, profileUuid: perfil.attributes.uuid, perfiles: creados }));
}

const orden = process.argv[2];
if (orden !== 'preparar') { console.error('Uso: node nativa/firma/asc.mjs preparar'); process.exit(2); }
preparar().catch((e) => { console.error(`::error::${e.message}`); process.exit(1); });
