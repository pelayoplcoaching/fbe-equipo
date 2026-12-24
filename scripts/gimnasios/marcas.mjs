// Las cadenas: [clave, nombre, patrón en el nombre (sin tildes, minúsculas), patrón en la web]. «propia: true» si su propia web da la
// lista entera de clubes: lo que otra fuente diga de esa cadena y no esté en su lista ha cerrado o ha cambiado de nombre, y no sale.
import { norm } from './geo.mjs';
export const MARCAS = [
  ['basicfit', 'Basic-Fit', /\bbasic ?fit\b/, /basic-?fit\.com|bfclick\.com/, true],
  ['vivagym', 'VivaGym', /\bviva ?gym\b/, /vivagym\./, true],
  ['fitnesspark', 'Fitness Park', /\bfitness ?park\b/, /fitnesspark\.es/, true],
  ['synergym', 'Synergym', /\bsynergym\b/, /synergym\.es/],
  ['altafit', 'Altafit', /\balta ?fit\b/, /altafit/, true],
  ['forus', 'Forus', /\bforus\b/, /forus\.es/, true],
  ['anytime', 'Anytime Fitness', /\banytime fitness\b/, /anytimefitness/, true],
  ['dir', 'DiR', /^b?dir\b|\bclubs dir\b/, /(^|\.)dir\.cat/, true],
  ['dreamfit', 'Dreamfit', /\bdream ?fit\b/, /dreamfit\.es/, true],
  ['supera24', 'Supera 24', /\bsupera ?24/, /supera24/],
  ['supera', 'Supera', /\bsupera\b/, /centrosupera\.com/, true],
  ['beone', 'BeOne', /\bbe ?one\b/, /beone\.es/, true],
  ['areafit', 'Areafit', /\barea ?fit\b/, /areafit\.es/, 'parte'],
  ['planetfitness', 'Planet Fitness', /\bplanet fitness\b/, /planetfitness\.es/, true],
  ['metropolitan', 'Metropolitan', /\b(club )?metropolitan\b/, /clubmetropolitan/, true],
  ['gofit', 'GO fit', /\bgo ?fit\b/, /go-?fit\.es/, true],
  ['o2', 'O2 Centro Wellness', /\bo2 (centro )?wellness\b|\bo2cw\b/, /o2cw\.es|o2centrowellness/, true],
  ['brooklyn', 'Brooklyn Fitboxing', /\bbrooklyn fitbox/, /brooklynfitboxing/], ['sano', 'Sano Center', /^sano\b/, /sanocenter/], ['curves', 'Curves', /^curves\b/, /curves\./],
  ['theboxer', 'The Boxer Club', /\bthe boxer\b/, /theboxerclub/], ['holiday', 'Holiday Gym', /\bholiday gym\b/, /holidaygym/], ['sparta', 'Sparta Sport Center', /\bsparta sport\b/, /spartasportcenter/],
  ['bodyfactory', 'Body Factory', /\bbody ?factory\b/, /bodyfactory\.es/], ['enjoy', 'Enjoy!', /^enjoy\b/, /enjoy\.es/], ['xfitness', 'XFitness', /\bx ?fitness\b/, /xfitness\.es/], ['fitup', 'FitUp', /^fit ?up\b/, /fitup/],
  ['wezone', 'Wezone', /\bwezone\b/, /wezone/], ['holmes', 'Holmes Place', /\bholmes place\b/, /holmesplace/], ['smartfit', 'Smart Fit', /\bsmart ?fit\b/, /smartfit/], ['ironbodyfit', 'Iron Bodyfit', /\biron ?body ?fit\b/, /ironbodyfit/],
  ['f45', 'F45 Training', /\bf45\b/, /f45training/], ['orangetheory', 'Orangetheory Fitness', /\borange ?theory\b/, /orangetheory/], ['orangebleue', "L'Orange Bleue", /\bl ?orange bleue\b/, /lorangebleue/], ['snap', 'Snap Fitness', /\bsnap fitness\b/, /snapfitness/],
  ['fitactive', 'FitActive', /\bfit ?active\b/, /fitactive/], ['lowfit', 'Lowfit', /\blow ?fit\b/, /lowfit\.com/], ['infinit', 'Infinit Fitness', /\binfinit\b/, /infinitfitness/], ['virgin', 'Virgin Active', /\bvirgin active\b/, /virginactive/], ['davidlloyd', 'David Lloyd', /\bdavid lloyd\b/, /davidlloyd/],
  ['duin', 'Duin', /^duin\b/, /duinclub/], ['fitplace', 'Fitplace', /^fit ?place\b/, /(^|\.)fitplace\.fit/, true], ['trib3', 'TRIB3', /\btrib3\b/, /trib3/], ['paidesport', 'Paidesport', /\bpaidesport\b/, /paidesport/], ['eurofitness', 'Eurofitness', /\beurofitness\b/, /eurofitness\.com/],
  ['formasport', 'Forma Sport', /\bforma ?sport\b/, /forma-?sport\.com/], ['mcfit', 'McFit', /\bmc ?fit\b/, /mcfit\.com/], ['snapless', '', /^$/, /^$/],
].filter(([k]) => k !== 'snapless').map(([k, nombre, re, web, propia]) => ({ k, nombre, re, web, propia: !!propia, entera: propia === true }));
// Compradas: donde estaba esa marca hay ahora otra (McFit la compró Basic-Fit en 2024; VivaGym, Altafit en 2024, Forma Sport en 2025 y Sparta
// en 2026). La ficha vieja que caiga junto a un club de la nueva es ese club; las de McFit y Altafit que no caigan junto a ninguno, cerradas
export const AHORA = { mcfit: 'basicfit', altafit: 'vivagym', sparta: 'vivagym', smartfit: 'vivagym', formasport: 'vivagym' };
export const PORCLAVE = Object.fromEntries(MARCAS.map((m) => [m.k, m]));
const host = (u) => { try { return new URL(/^https?:/.test(u) ? u : `https://${u}`).host.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
export const hostDe = host;
export function marcaDe(nombre, web, brand) {
  const n = norm(nombre), h = host(web || ''), b = norm(brand);
  return (MARCAS.find((m) => m.re.test(n)) || (h && MARCAS.find((m) => m.web.test(h))) || (b && MARCAS.find((m) => m.re.test(b))))?.k || null;
}
