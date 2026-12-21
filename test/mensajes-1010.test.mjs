// La 1.0.10 (mensajes con la app oficial, lo que quedó tras la 1.0.9; decisiones de Pelayo del 21/12/2026 en el doc del
// proyecto «claude/tanda-1-0-10-estado.md»). Uso: node test/mensajes-1010.test.mjs
import { readFileSync } from 'node:fs';
import { nuevoPendiente, conPendientes } from '../web/src/logica/chat.js';
import { crearSalida } from '../web/src/datos/salida.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const chat = leer('web/src/ui/Chat.jsx');
const api = leer('web/src/datos/api.js');
const hoja = leer('web/src/ui/NotificacionesHoja.jsx');
const permisos = leer('nativa/ios/App/App/App.entitlements');
const apns = leer('supabase/functions/enviar-notificaciones/apns.js');
const m153 = leer('supabase/migraciones/153_mensajes_desde_aviso.sql');

console.log('F9, el mensaje importante (solo el coach)');
const p1 = nuevoPendiente({ perfil: 'c', atletaId: 'a', autor: 'coach', texto: 'Mañana no entrenes, que tienes fiebre', importante: true });
const p2 = nuevoPendiente({ perfil: 'a', atletaId: 'a', autor: 'atleta', texto: 'Hola', importante: true });
check(p1.importante === true && !('importante' in p2), 'en la bandeja de salida: solo el del coach se queda como importante');
const v = conPendientes([], [p1], { perfil: 'c', atletaId: 'a' });
check(v.length === 1 && v[0].importante === true && v[0].pendiente, 'mientras sale (⏱), la burbuja ya lleva su marca');
{
  const enviados = [];
  const almacen = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, x) { this.d[k] = x; }, removeItem(k) { delete this.d[k]; } };
  const s = crearSalida({ uid: () => 'c', enviarMensaje: async (atleta, x) => { enviados.push(x); return { id: 'm1' }; } }, { almacen, clave: 'prueba' });
  s.encolar({ atletaId: 'a', autor: 'coach', texto: 'Urgente', importante: true });
  s.encolar({ atletaId: 'a', autor: 'coach', texto: 'Normal' });
  await new Promise((r) => setTimeout(r, 30));
  check(enviados.length === 2 && enviados[0].importante === true && enviados[1].importante === false, 'la bandeja lo manda a la base con «importante» (y el siguiente, ya no)');
}
check(/if \(importante && autor === 'coach'\) fila\.importante = true;/.test(api), 'api.comentar: «importante» solo si escribe el coach (la base lo impone también)');
check(/if \(fila\.importante && \/importante\/\.test/.test(api), 'sin la 153 en la base, sale como un mensaje normal (no se pierde)');
check(/importante: delChat && importante/.test(api) && /importante: i === 0 && yo === 'coach' && importante/.test(chat), 'con fotos, vídeos o un PDF, lo lleva el primero (el del pie)');
check(/setImportante\(true\)/.test(chat) && /<strong>Mensaje importante<\/strong>/.test(chat) && /yo === 'coach' && !editando && <li>/.test(chat), 'el coach lo elige en «Adjuntar» → «Mensaje importante»');
check(/class="chat-importante-compositor"/.test(chat) && /aria-label="Que no sea importante"/.test(chat), 'una ficha encima de la caja lo recuerda, con la cruz para quitarlo');
check(/setImportante\(false\);/.test(chat.slice(chat.indexOf('const limpiarCompositor'), chat.indexOf('const limpiarCompositor') + 400)), 'tras enviar (o vaciar la caja), lo siguiente ya no es importante');
check(/c\.importante && !eliminado && <span class="burbuja-importante">/.test(chat), 'en el chat, los dos ven «Importante» en esa burbuja');
check(/const conImportante = !coach && esApp\(\) && !esAppAndroid\(\);/.test(hoja) && /<AvisosMensajes coach=\{coach \|\| suyo\} \/>/.test(hoja), 'al atleta (en la app de iPhone; no a FBE Esencial), en Avisos → Mensajes: qué es y cómo quitarlo');
check(/usernotifications\.time-sensitive<\/key>\s*<true\/>/.test(permisos), 'la app lleva el permiso «Time Sensitive Notifications» (activado por Pelayo el 21/12/2026)');
check(/if \(n\.urgente\) aps\['interruption-level'\] = 'time-sensitive';/.test(apns) && /update public\.notificaciones n set urgente = true/.test(m153), 'el servidor ya lo manda urgente (153 y apns.js)');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
