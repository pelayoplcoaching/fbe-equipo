// (1.0.4, 15/12/2026) Tu música en la sesión, con Apple Music: el puente nativo (Musica.swift, MusicKit) y lo que ve el
// atleta (ui/atleta/AppleMusica.jsx, en su trozo, desde la hoja «Tu música»).
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('\nEl puente nativo');
{
  const m = leer('nativa/ios/App/App/Musica.swift');
  const p = leer('nativa/ios/App/App/FbeAppPlugin.swift');
  const metodos = ['musicaEstado', 'musicaPermiso', 'musicaListas', 'musicaPoner', 'musicaMando'];
  check(metodos.every((x) => p.includes(`CAPPluginMethod(name: "${x}"`) && m.includes(`@objc func ${x}(`)), 'los cinco métodos, registrados en FbeApp y escritos en Musica.swift');
  check(/import MusicKit/.test(m) && /MusicAuthorization\.request\(\)/.test(m) && /MusicLibraryRequest<Playlist>/.test(m), 'pide permiso y lee las listas de su biblioteca');
  check(/SystemMusicPlayer\.shared/.test(m) && /MusicPlayer\.Queue\(for: \[lista\]/.test(m) && !/ApplicationMusicPlayer/.test(m),
    'suena con la app Música (sigue al bloquear o al salir de la app), no dentro de FBE');
  check((m.match(/Task \{ @MainActor in/g) || []).length >= 3, 'el reproductor se toca siempre desde el hilo principal');
  check((m.match(/#available\(iOS 16\.0, \*\)/g) || []).length >= 5, 'en iOS 15 contesta «version» y la web no enseña nada');
  const x = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(/Musica\.swift in Sources/.test(x), 'Musica.swift va en el objetivo de la app');
  const plist = leer('nativa/ios/App/App/Info.plist');
  check(/<key>NSAppleMusicUsageDescription<\/key>\s*<string>Para poner tus listas de Apple Music durante la sesión\.<\/string>/.test(plist), 'el texto del permiso de Apple Music');
}

console.log('\nLo que ve el atleta');
{
  const a = leer('web/src/ui/atleta/AppleMusica.jsx');
  const u = leer('web/src/ui/atleta/Musica.jsx');
  check(/perezoso\(\(\) => import\('\.\/AppleMusica\.jsx'\), 'AppleMusica'/.test(u) && /perezoso\(\(\) => import\('\.\/AppleMusica\.jsx'\), 'MandoAppleMusica'/.test(u) && !/from '\.\/AppleMusica\.jsx'/.test(u),
    'va en su trozo: no pesa al abrir la app');
  check(/const conApple = !!pluginNativo\('FbeApp'\)\?\.musicaEstado/.test(u) && /if \(!lista\.length && !conApple\) return null/.test(u),
    '«Tu música» sale también sin listas de Spotify si el iPhone trae Apple Music');
  check(/estado\.permiso === 'version'\) return null/.test(a), 'en un iPhone sin iOS 16 no sale nada');
  check(/Conectar Apple Music/.test(a) && /Ajustes del iPhone → FBE Equipo → Contenido multimedia y Apple Music/.test(a), 'conectar, y qué hacer si no dio permiso');
  check(/'fbe-apple-musica'/.test(a) && /Que empiece al empezar la sesión/.test(a), 'la lista elegida y «Que empiece al empezar la sesión» se recuerdan en el móvil');
  check(/'fbe-apple-musica-sesion'/.test(a) && /puesta !== String\(sesionId\)/.test(a) && /!e\.sonando/.test(a),
    'se pone sola una vez por sesión, y no si ya está sonando algo');
  check(/aria-label=\{sonando \? 'Pausar la música' : 'Seguir con la música'\}/.test(a) && /aria-label="Siguiente canción"/.test(a), 'los mandos se leen bien con VoiceOver');
  check(/siguiente: '/.test(leer('web/src/ui/comunes.jsx')), 'el icono «siguiente»');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
