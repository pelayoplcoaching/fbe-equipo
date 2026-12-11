// (11/12/2026) Firma a mano cada objetivo del proyecto de Xcode con su perfil del App Store (el de la app y el de la
// extension de widgets), en lugar de la firma automatica de Xcode (por que, en asc.mjs). Busca en project.pbxproj cada
// configuracion con CODE_SIGN_STYLE = Automatic y PRODUCT_BUNDLE_IDENTIFIER, y le pone CODE_SIGN_STYLE = Manual, la
// identidad de distribucion, el equipo y PROVISIONING_PROFILE_SPECIFIER con el perfil de ese identificador.
// Los paquetes de Swift no llevan perfil y no se tocan.
//   node nativa/firma/firmar-proyecto.mjs <project.pbxproj> <firma.json de asc.mjs> <APPLE_TEAM_ID>
import { readFileSync, writeFileSync } from 'node:fs';

export function firmarProyecto(texto, perfiles, equipo) {
  let tocados = 0;
  const faltan = new Set();
  const salida = texto.replace(/\t\t[0-9A-F]{24} \/\* \w+ \*\/ = \{\n\t\t\tisa = XCBuildConfiguration;[\s\S]*?\n\t\t\};/g, (bloque) => {
    const id = (/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/.exec(bloque) || [])[1]?.trim();
    if (!id || !bloque.includes('CODE_SIGN_STYLE = Automatic;')) return bloque;
    const perfil = perfiles[id];
    if (!perfil) { faltan.add(id); return bloque; }
    tocados++;
    return bloque.replace('CODE_SIGN_STYLE = Automatic;', `CODE_SIGN_STYLE = Manual; CODE_SIGN_IDENTITY = "Apple Distribution"; "CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "Apple Distribution"; DEVELOPMENT_TEAM = ${equipo}; PROVISIONING_PROFILE_SPECIFIER = "${perfil}";`);
  });
  return { texto: salida, tocados, faltan: [...faltan] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [ruta, firma, equipo] = process.argv.slice(2);
  if (!ruta || !firma || !equipo) { console.error('Uso: node nativa/firma/firmar-proyecto.mjs <project.pbxproj> <firma.json> <APPLE_TEAM_ID>'); process.exit(2); }
  const f = JSON.parse(readFileSync(firma, 'utf8'));
  const perfiles = f.perfiles || {};
  const r = firmarProyecto(readFileSync(ruta, 'utf8'), perfiles, equipo);
  if (r.faltan.length) { console.error(`::error::Sin perfil para: ${r.faltan.join(', ')}`); process.exit(1); }
  writeFileSync(ruta, r.texto);
  console.log(`configuraciones firmadas a mano: ${r.tocados} (${Object.keys(perfiles).join(', ')})`);
}
