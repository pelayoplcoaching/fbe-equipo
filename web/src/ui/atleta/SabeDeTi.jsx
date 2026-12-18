// (ajustes, 17/12/2026, punto 4) «Lo que la app sabe de ti» (FBE Esencial): lo que la app usa para elegir tu rutina y para
// preparar cada semana, con lo que cambia cada cosa y un botón a la hoja de «¿Qué necesitas?» donde se cambia (logica/
// sabe-de-ti.js). Se abre desde Perfil → «Tu plan». En su propio trozo. Estilos: seguimiento.css (clases sab-*).
import { useApp, useCarga, Hoja, Icono } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { loQueSabe } from '../../logica/sabe-de-ti.js';

export function HojaSabeDeTi({ alCerrar }) {
  const { api, atleta } = useApp();
  const c = useCarga(() => api.cuestionario(atleta.id).catch(() => null), [atleta.id]);
  const secciones = loQueSabe(c.datos || {});
  // (va a Hoy, que abre la hoja de «¿Qué necesitas?»: AVISO_ABRE)
  const ir = (clave) => { alCerrar(); try { location.hash = `#hoy/${clave}`; } catch { /* */ } };
  return (
    <Hoja titulo="Lo que la app sabe de ti" alCerrar={alCerrar}>
      <div class="pila sab-hoja">
        <Imagen id="sabe-de-ti" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
        <p class="peq secundario">Lo que la app usa para elegir tu rutina y preparar tu semana, qué cambia cada cosa y dónde se cambia.</p>
        {secciones.map((s) => (
          <section key={s.id} class="pila-s sab-sec" aria-labelledby={`sab-${s.id}-t`} data-sabe={s.id}>
            <h3 id={`sab-${s.id}-t`} class="sab-titulo">{s.titulo}</h3>
            <p class="mini terciario">{s.pie}</p>
            <ul class="panel sab-lista">
              {s.datos.map((d) => (
                <li key={d.id} class="sab-fila" data-dato={d.id}>
                  <span class="sab-cab"><strong>{d.t}</strong>{s.id === 'rutina' && <span class="sab-valor peq">{c.cargando && !c.datos ? '…' : d.v || 'Sin contestar'}</span>}</span>
                  <span class="peq secundario">{d.cambia}</span>
                  {d.ir && <button type="button" class="btn btn-peq sab-ir" onClick={() => ir(d.ir)}>{d.boton}<Icono n="derecha" /></button>}
                </li>
              ))}
            </ul>
            {s.ir && <button type="button" class="btn btn-peq sab-ir" onClick={() => ir(s.ir)}>{s.boton}<Icono n="derecha" /></button>}
          </section>
        ))}
      </div>
    </Hoja>
  );
}
