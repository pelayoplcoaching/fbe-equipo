// (15/12/2026) Solo lectura: cómo están en App Store Connect las suscripciones de FBE Esencial (estado, precios,
// disponibilidad, textos y captura de revisión). Para saber por qué el iPhone no las encuentra. No cambia nada.
//   ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH; BUNDLE_ID (por defecto, el de la app)
import { createSign, createPrivateKey } from 'node:crypto';
import { readFileSync } from 'node:fs';

const E = process.env;
const pide = (n) => { if (!E[n]) { console.error(`Falta ${n}`); process.exit(2); } return E[n]; };
const b64u = (x) => Buffer.from(x).toString('base64url');
function token() {
  const ahora = Math.floor(Date.now() / 1000);
  const cab = b64u(JSON.stringify({ alg: 'ES256', kid: pide('ASC_KEY_ID'), typ: 'JWT' }));
  const cuerpo = b64u(JSON.stringify({ iss: pide('ASC_ISSUER_ID'), iat: ahora, exp: ahora + 600, aud: 'appstoreconnect-v1' }));
  const f = createSign('SHA256'); f.update(`${cab}.${cuerpo}`);
  return `${cab}.${cuerpo}.${b64u(f.sign({ key: createPrivateKey(readFileSync(pide('ASC_KEY_PATH'))), dsaEncoding: 'ieee-p1363' }))}`;
}
async function get(ruta) {
  const r = await fetch(`https://api.appstoreconnect.apple.com${ruta}`, { headers: { Authorization: `Bearer ${token()}` } });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* */ }
  if (!r.ok) return { error: `${r.status} ${(j?.errors || []).map((e) => `${e.code}: ${e.detail || e.title}`).join(' | ') || t.slice(0, 200)}` };
  return j;
}
const bundle = E.BUNDLE_ID || 'com.fuerzabasadaenevidencia.equipo';
const app = (await get(`/v1/apps?filter[bundleId]=${bundle}&fields[apps]=name,bundleId`)).data?.[0];
if (!app) { console.log('No encuentro la app'); process.exit(1); }
console.log(`App: ${app.attributes.name} (${app.id})`);
const grupos = await get(`/v1/apps/${app.id}/subscriptionGroups?limit=20`);
if (grupos.error) { console.log('Grupos:', grupos.error); process.exit(1); }
for (const g of grupos.data || []) {
  console.log(`\nGrupo «${g.attributes.referenceName}» (${g.id})`);
  const gl = await get(`/v1/subscriptionGroups/${g.id}/subscriptionGroupLocalizations`);
  console.log('  textos del grupo:', gl.error || (gl.data || []).map((l) => `${l.attributes.locale}: «${l.attributes.name}» [${l.attributes.state}]`).join(', ') || 'NINGUNO');
  const subs = await get(`/v1/subscriptionGroups/${g.id}/subscriptions?limit=20`);
  for (const s of subs.data || []) {
    const a = s.attributes;
    console.log(`\n  · ${a.productId} — «${a.name}» — estado: ${a.state} — periodo: ${a.subscriptionPeriod} — nivel: ${a.groupLevel}`);
    const loc = await get(`/v1/subscriptions/${s.id}/subscriptionLocalizations`);
    console.log('    textos:', loc.error || (loc.data || []).map((l) => `${l.attributes.locale}: «${l.attributes.name}» [${l.attributes.state}]`).join(', ') || 'NINGUNO');
    const pr = await get(`/v1/subscriptions/${s.id}/prices?limit=200&include=territory,subscriptionPricePoint&fields[subscriptionPricePoints]=customerPrice`);
    if (pr.error) console.log('    precios:', pr.error);
    else {
      const pp = new Map((pr.included || []).filter((x) => x.type === 'subscriptionPricePoints').map((x) => [x.id, x.attributes?.customerPrice]));
      const esp = (pr.data || []).find((p) => p.relationships?.territory?.data?.id === 'ESP');
      console.log(`    precios: ${(pr.data || []).length} territorios${esp ? `; España: ${pp.get(esp.relationships?.subscriptionPricePoint?.data?.id) ?? '?'}` : '; SIN precio en España'}`);
    }
    const disp = await get(`/v1/subscriptions/${s.id}/subscriptionAvailability?include=availableTerritories&limit[availableTerritories]=200`);
    if (disp.error) console.log('    disponibilidad:', disp.error);
    else { const t = disp.data?.relationships?.availableTerritories?.data || []; console.log(`    disponibilidad: ${t.length} países${t.some((x) => x.id === 'ESP') ? ' (con España)' : ' (SIN España)'}; nuevos países: ${disp.data?.attributes?.availableInNewTerritories}`); }
    const cap = await get(`/v1/subscriptions/${s.id}/appStoreReviewScreenshot`);
    console.log('    captura de revisión:', cap.error ? cap.error : cap.data ? `sí (${cap.data.attributes?.assetDeliveryState?.state || '?'})` : 'NO');
    console.log('    nota de revisión:', a.reviewNote ? 'sí' : 'NO');
  }
}
