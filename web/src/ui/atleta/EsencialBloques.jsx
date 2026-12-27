// (27/12/2026, las seis mejoras de FBE Esencial, 1 y 4; clave 'bloques') «Tu siguiente bloque»: al acabar sus 12 semanas, lo que
// ha conseguido, el bloque que la app le propone con su porqué y los otros tres; al elegir uno, sus rutinas. La persona decide
// siempre, y si no elige nada, sigue como está. La lógica, en logica/bloques-esencial.js; lo elegido va en el árbol (123).
// En su trozo: solo lo descarga quien lo abre. Estilos: bloques-esencial.css (blo-*).
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from '../comunes.jsx';
import { hoyISO } from '../../logica/fechas.js';
import { fechaLarga } from '../../logica/esencial-alta.js';
import { textoMaterial } from '../../logica/esencial-catalogo.js';
import { TRAMOS_EDAD, mayorDeTramo } from '../../logica/esencial-gustos.js';
import { trimestreDe } from '../../logica/esencial-cerca.js';
import { ultimasPruebas, resultadoDeFila } from '../../logica/esencial-pruebas.js';
import { BLOQUES, ORDEN_BLOQUES, CLAVE_BLOQUE, TEXTOS_BLOQUE as T, alElegir, faltaEdad, finDeBloque, noLeVale, nombreDeBloque, proponerBloque, rutinasDeBloque, sumar, lunesDe, vaBien } from '../../logica/bloques-esencial.js';
import { HojaRutinas } from './EsencialRutinas.jsx';
import { Arte, ArteMini } from './EsencialArte.jsx';
import { ARTE_BLOQUE } from '../../logica/esencial-arte.js';

const apiEsencial = () => import('../../datos/api-esencial.js');

// p: su programa; b: bloqueActual(); estado: lo guardado; cuestionario; estancados: ejercicios que llevan tres semanas sin subir;
// alGuardar(): se vuelve a leer su bloque y su plan
export default function HojaBloque({ p, b, estado = null, cuestionario = null, estancados = 0, alCerrar, alGuardar }) {
  const { api, backend, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const lunes = sumar(lunesDe(hoy), 7);
  const actual = p?.bloque?.nombre || null;
  const [c, setC] = useState(() => cuestionario || {});
  const [id, setId] = useState(null);            // el bloque que está mirando (null: la propuesta)
  const [edad, setEdad] = useState(null);
  const [si, setSi] = useState(null);            // «adelgazar»: lo que contesta (no se guarda): null | 'no' | 'si'
  const [ver, setVer] = useState(null);          // { ficha } | { confirmar }: la hoja de su rutina
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const d = useCarga(async () => {
    const m = await apiEsencial();
    const pr = await import('../../datos/api-pruebas.js');
    const [suben, tri, tca, cat, pruebas] = await Promise.all([
      m.subenUltimas(api, backend, atleta.id).catch(() => null),
      m.trimestre(api, backend, atleta.id, { desde: b?.desde || null }).catch(() => null),
      api.esencialTca ? api.esencialTca(atleta.id).catch(() => null) : null,
      api.esencialCatalogo().catch(() => []),
      pr.hay108(backend).then((hay) => (hay ? pr.pruebas(backend, atleta.id) : [])).catch(() => []),
    ]);
    return { suben, tri, tca, disponibles: cat?.length ? cat.map((x) => x.nombre) : null, pruebas };
  }, [atleta.id, b?.desde || null]);
  const g = c.gustos || {};
  const ult = ultimasPruebas(d.datos?.pruebas || []);
  const eq = ult.equilibrio?.ultima || null;
  const pruebas = { silla: ult.silla?.ultima ? resultadoDeFila(ult.silla.ultima)?.zona || null : null, equilibrio: eq ? Number(eq.valor) >= 10 : null };
  const otras = c.otras || [];
  const no = { tca: d.datos?.tca === true, embarazo: otras.includes('embarazo') };
  const bien = vaBien({ suben: d.datos?.suben?.suben || 0, total: d.datos?.suben?.total || 0, estancados });
  const tri = d.datos?.tri ? trimestreDe(d.datos.tri) : null;
  const fin = tri && b?.acaba ? finDeBloque({ id: b.id, lineas: tri.lineas, cintura: d.datos.tca === true ? null : d.datos.tri.cuerpo?.cintura || null }) : null;
  const prop = d.cargando ? null : proponerBloque({ cuestionario: c, gustos: g, anterior: b?.id || null, pruebas, no });

  const guardar = async (idBloque, rutina) => {
    const v = alElegir({ estado, actual: b, lleva: actual, id: idBloque, rutina, desde: lunes });
    const ok = v ? await import('../../datos/api-arbol.js').then((m) => m.guardarArbol(backend, atleta.id, CLAVE_BLOQUE, v)).catch(() => false) : false;
    if (!ok) { setError('No se ha podido guardar tu bloque. Prueba otra vez.'); return false; }
    aviso(`Tu bloque: ${nombreDeBloque(idBloque)}, desde el ${fechaLarga(lunes)}`);
    alGuardar?.();
    alCerrar();
    return true;
  };
  // con la rutina que ya lleva: la misma, y la primera semana del bloque, suave
  const seguirConLaSuya = () => una(async () => {
    setError(null);
    try {
      const m = await apiEsencial();
      await api.esencialElegirRutina(actual);
      await m.pedirSuave(backend, atleta.id, { hoy: lunes }).catch(() => null);
      await guardar(id, actual);
    } catch (e) { setError(e.message); }
  });
  const ponerEdad = (v) => una(async () => {
    setError(null); setEdad(v);
    const gustos = { ...g, edad: v, mayor: mayorDeTramo(v) };
    try { const fila = await api.guardarCuestionario(atleta.id, { gustos }); setC({ ...c, ...(fila || {}), gustos }); } catch (e) { setError(e.message); }
  });

  if (!id) {
    const uno = prop && BLOQUES[prop.id];
    return (
      <Hoja titulo={T.titulo} alCerrar={alCerrar}>
        <div class="pila blo-hoja" data-bloque="propuesta" aria-busy={d.cargando ? 'true' : 'false'}>
          {d.cargando && <p class="peq secundario" role="status">Mirando cómo te ha ido…</p>}
          {fin && <Arte id={fin.logrado ? 'esencial-bloque-logrado' : 'esencial-bloque-a-medias'} />}
          {fin && (
            <section class="blo-fin" data-logrado={fin.logrado ? 'si' : null} aria-label="Lo que has conseguido">
              <span class="blo-ico"><Icono n={fin.logrado ? 'trofeo' : 'progreso'} width="20" height="20" /></span>
              <span class="pila-xs"><strong>{b.id ? `12 semanas de «${nombreDeBloque(b.id)}»` : T.primeras}</strong><span class="peq">{fin.texto}</span></span>
            </section>
          )}
          {uno && (
            <section class="blo-uno" aria-labelledby="blo-uno-t">
              <span class="mini secundario">{T.propone}</span>
              <span class="blo-uno-c"><ArteMini id={ARTE_BLOQUE[prop.id]} /><strong class="blo-t" id="blo-uno-t" role="heading" aria-level="3">{uno.nombre}</strong></span>
              <p class="peq">{prop.porque}</p>
              <p class="peq secundario">{uno.que}</p>
              <button type="button" class="btn btn-primario" onClick={() => setId(prop.id)}>Ver sus rutinas</button>
            </section>
          )}
          {uno && (
            <section class="pila-s" aria-labelledby="blo-otros-t">
              <strong id="blo-otros-t">{T.otros}</strong>
              <ul class="blo-lista">
                {ORDEN_BLOQUES.filter((x) => x !== prop.id && !(x === 'adelgazar' && no.tca)).map((x) => {
                  const motivo = noLeVale(x, { cuestionario: c, gustos: g, no });
                  return (
                    <li key={x}>
                      <button type="button" class="blo-fila" disabled={!!motivo} data-id={x} onClick={() => setId(x)}>
                        <ArteMini id={ARTE_BLOQUE[x]} />
                        <span class="blo-fila-t"><strong>{BLOQUES[x].nombre}</strong><span class="peq secundario">{motivo || BLOQUES[x].que}</span></span>
                        {!motivo && <span class="blo-ico blo-gris"><Icono n="derecha" width="18" height="18" /></span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p class="mini terciario">{T.sinPrisa}</p>
            </section>
          )}
        </div>
      </Hoja>
    );
  }

  const bl = BLOQUES[id];
  const pideEdad = id === '45' && faltaEdad(g);
  const pideSalud = id === 'adelgazar' && si !== 'no';
  const motivo = noLeVale(id, { cuestionario: c, gustos: g, no });
  const rutinas = pideEdad || pideSalud || motivo ? [] : rutinasDeBloque(id, { cuestionario: c, gustos: g, disponibles: d.datos?.disponibles || null, actual, bien });
  const volver = () => { setId(null); setSi(null); setEdad(null); setError(null); };
  return (
    <Hoja titulo={bl.nombre} alCerrar={alCerrar}>
      <div class="pila blo-hoja" data-bloque={id}>
        <Arte id={ARTE_BLOQUE[id]} />
        <p>{bl.que}</p>
        <p class="peq secundario"><strong>Qué se mira: </strong>{bl.meta}</p>
        {pideEdad && (
          <fieldset class="blo-pregunta">
            <legend class="blo-leyenda">{T.edad}</legend>
            <Arte id="esencial-edad" />
            <div class="opciones" role="group" aria-label={T.edad}>
              {TRAMOS_EDAD.map(([v, t]) => <button type="button" key={v} aria-pressed={edad === v ? 'true' : 'false'} disabled={ocupado} onClick={() => ponerEdad(v)}>{t}</button>)}
            </div>
          </fieldset>
        )}
        {motivo && !pideEdad && <p class="aviso-suave" role="status">{motivo}</p>}
        {id === 'adelgazar' && !motivo && si !== 'no' && (
          <fieldset class="blo-pregunta">
            <legend class="blo-leyenda">{T.antesAdelgazar}</legend>
            <div class="opciones" role="group" aria-label={T.antesAdelgazar}>
              <button type="button" aria-pressed="false" onClick={() => setSi('no')}>No</button>
              <button type="button" aria-pressed={si === 'si' ? 'true' : 'false'} onClick={() => setSi('si')}>Sí</button>
            </div>
            {si === 'si' ? <p class="aviso-suave" role="status">{T.noAdelgazar}</p> : <p class="mini terciario">{T.noSeGuarda}</p>}
          </fieldset>
        )}
        {rutinas.length > 0 && (
          <section class="pila-s" aria-labelledby="blo-rut-t">
            <strong id="blo-rut-t">Con cuál lo haces</strong>
            <ul class="blo-lista">
              {rutinas.map(({ rutina: r, porque, nota, suya }, i) => (
                <li key={r.nombre} class="blo-rut" data-suya={suya ? 'si' : null}>
                  <strong class="blo-rut-t">{r.titulo}</strong>
                  <span class="peq secundario">{suya ? 'La que llevas ahora' : `${r.dias} días · ${textoMaterial(r)}`}</span>
                  <span class="peq">{porque.join('. ')}.</span>
                  {nota && <span class="peq secundario">{nota}</span>}
                  <span class="fila-envolver">
                    <button type="button" class={`btn btn-peq ${i === 0 ? 'btn-primario' : ''}`} disabled={ocupado} onClick={() => (suya ? seguirConLaSuya() : setVer({ confirmar: r.nombre }))}>{suya ? 'Seguir con ella' : 'Elegir esta'}</button>
                    <button type="button" class="btn btn-peq" onClick={() => setVer({ ficha: r.nombre })}>Ver sus días</button>
                  </span>
                </li>
              ))}
            </ul>
            <p class="mini terciario">Empieza el {fechaLarga(lunes)}. Hasta entonces, sigues con tu semana de ahora.</p>
          </section>
        )}
        {error && <p class="error" role="alert">{error}</p>}
        <button type="button" class="btn plano ancho" onClick={volver}><Icono n="atras" /> Volver</button>
      </div>
      {ver && <HojaRutinas p={p} cuestionario={c} estancados={estancados} porBloque abrir={ver} alCerrar={() => setVer(null)}
        alCambiar={(x) => { if (x.cuestionario) setC({ ...c, ...x.cuestionario }); if (x.rutina) guardar(id, x.rutina); }} />}
    </Hoja>
  );
}
