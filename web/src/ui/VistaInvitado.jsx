// (152, 20/12/2026) La página del invitado: quien abre el enlace de una semana (?invitado=…), sin cuenta, ve los textos del
// muro sin nombres ni fotos de nadie y cuántos sois. Solo mirar. Va aparte (la carga main.jsx antes de la app) y no usa nada
// de la sesión: pide a la base comunidad_invitado_ver con el enlace.
import { useEffect, useState } from 'preact/hooks';
import { comunidad1219 } from '../datos/api-comunidad1219.js';
import { autorInvitado, textoMiembrosInvitado, diaCorto, cuando, PEDIR_PLAZA, WEB_ATLETAS } from '../logica/comunidad-152.js';

const LOBO = './icono-192.png';

export function VistaInvitado({ api, backend, token }) {
  const [d, setD] = useState(undefined);
  useEffect(() => {
    let vivo = true;
    comunidad1219(api, backend).invitadoVer(token).then((x) => { if (vivo) setD(x ?? null); }).catch(() => { if (vivo) setD(null); });
    try { document.title = 'El equipo, por dentro · FBE'; } catch { /* sin título */ }
    return () => { vivo = false; };
  }, [token]);
  return (
    <main class="c52v" aria-busy={d === undefined ? 'true' : 'false'}>
      <header class="c52v-cab">
        <img class="c52v-lobo" src={LOBO} alt="" width="44" height="44" />
        <span class="c52v-marca">FBE Equipo</span>
      </header>
      {d === undefined && <p class="c52v-cargando secundario">Cargando…</p>}
      {d === null && (
        <section class="c52v-caja">
          <h1 class="c52v-t">Este enlace no vale</h1>
          <p class="secundario">Puede que esté mal copiado o que lo hayan quitado. Pídele otro a quien te lo mandó.</p>
        </section>
      )}
      {d?.caducada && (
        <section class="c52v-caja">
          <h1 class="c52v-t">Esta invitación ha terminado</h1>
          <p class="secundario">Duraba una semana. Si te ha gustado lo que has visto, puedes pedir plaza.</p>
          <a class="btn btn-primario c52v-cta-b" href={PEDIR_PLAZA} target="_blank" rel="noopener">Pedir plaza</a>
        </section>
      )}
      {d && !d.caducada && <Muro d={d} />}
    </main>
  );
}

function Muro({ d }) {
  const coach = d.coach || 'el coach';
  return (
    <>
      <section class="c52v-hero">
        <h1 class="c52v-t">Así es el equipo por dentro</h1>
        <p>Alguien del equipo te ha invitado a ver una semana cómo entrenamos con {coach}. {textoMiembrosInvitado(d.miembros)}.</p>
        <p class="mini c52v-nota">Solo mirar: no salen los nombres ni las fotos de nadie. Hasta el {diaCorto(d.caduca_en)}.</p>
      </section>
      {d.posts.length
        ? (
          <ol class="c52v-muro" aria-label="Lo último del muro">
            {d.posts.map((p) => (
              <li key={p.id} class={p.del_coach ? 'c52v-post c52v-coach' : 'c52v-post'}>
                <p class="mini c52v-quien"><strong>{autorInvitado(p, coach)}</strong> · {cuando(p.creado_en)}</p>
                <p class="c52v-texto">{p.texto}</p>
                {(p.foto || p.adjunto) && (
                  <p class="mini c52v-extra">
                    {p.foto && <span class="c52v-chip">📷 Con foto</span>}
                    {p.adjunto && <span class="c52v-chip">📘 {p.adjunto}</span>}
                  </p>
                )}
                <p class="mini c52v-cuentas" aria-label={`${p.reacciones} reacciones y ${p.comentarios} comentarios`}>💪 {p.reacciones} · 💬 {p.comentarios}</p>
              </li>
            ))}
          </ol>
        )
        : <p class="c52v-caja secundario">Estos días el muro está tranquilo.</p>}
      <section class="c52v-cta">
        <h2 class="c52v-cta-t">¿Te gustaría entrenar así?</h2>
        <p class="secundario">Pide plaza y {coach} te cuenta cómo trabaja.</p>
        <a class="btn btn-primario c52v-cta-b" href={PEDIR_PLAZA} target="_blank" rel="noopener">Pedir plaza</a>
      </section>
      <p class="mini terciario c52v-pie"><a href={`${WEB_ATLETAS}privacidad.html`} target="_blank" rel="noopener">Privacidad</a></p>
    </>
  );
}
