// (Mejoras nativas, 11/12/2026) El pulso en directo en la sesión, con una banda de pecho o un pulsómetro Bluetooth (solo en
// la app de iPhone: nativa/ios/App/App/Pulso.swift). En la cabecera de la sesión: un corazón para conectarla y, conectada,
// las pulsaciones. No se guarda en ningún sitio: solo se ve mientras entrenas. La última banda se vuelve a conectar sola.
import { useEffect, useState } from 'preact/hooks';
import { Hoja, Icono } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { esApp, pluginNativo } from '../nativo.js';

const Corazon = ({ late }) => (
  <svg class={`pulso-corazon${late ? ' late' : ''}`} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.1C.9 8.7 2.9 5 6.5 5c2 0 3.5 1.1 4.3 2.5h2.4C14 6.1 15.5 5 17.5 5c3.6 0 5.6 3.7 4.1 6.9C19.5 16.4 12 21 12 21z" />
  </svg>
);

const TEXTO_ESTADO = { buscando: 'Buscando…', conectando: 'Conectando…', perdida: 'Se ha perdido la señal', apagado: 'El Bluetooth está apagado', 'sin-permiso': 'Sin permiso para el Bluetooth: dalo en Ajustes del iPhone' };

export function PulsoSesion() {
  const P = esApp() ? pluginNativo('FbeApp') : null;
  const [bpm, setBpm] = useState(null);
  const [banda, setBanda] = useState(null);
  const [estado, setEstado] = useState(null);
  const [abierta, setAbierta] = useState(false);
  const [lista, setLista] = useState(null);
  useEffect(() => {
    if (!P?.addListener) return undefined;
    const oidos = [
      P.addListener('pulso', (d) => { setBpm(Number(d?.bpm) || null); setBanda(d?.nombre || null); setEstado('conectada'); }),
      P.addListener('pulsoEstado', (d) => { setEstado(d?.estado || null); if (d?.estado === 'perdida') setBpm(null); }),
    ];
    Promise.resolve(P.pulsoUltima?.()).catch(() => {});
    return () => {
      for (const o of oidos) Promise.resolve(o).then((h) => h?.remove?.()).catch(() => {});
      Promise.resolve(P.pulsoSoltar?.({ olvidar: false })).catch(() => {});
    };
  }, []);
  if (!P?.pulsoBuscar) return null;

  const buscar = async () => {
    setLista(null); setEstado('buscando');
    const r = await Promise.resolve(P.pulsoBuscar()).catch(() => null);
    setLista(Array.isArray(r?.bandas) ? r.bandas : []);
    setEstado((e) => (e === 'buscando' ? null : e));
  };
  const conectar = (id) => { Promise.resolve(P.pulsoConectar({ id })).catch(() => {}); setAbierta(false); };
  const olvidar = () => { Promise.resolve(P.pulsoSoltar({ olvidar: true })).catch(() => {}); setBpm(null); setBanda(null); setEstado(null); setAbierta(false); };

  return (
    <>
      {bpm
        ? <button type="button" class="pulso-vivo" onClick={() => setAbierta(true)} aria-label={`Pulso: ${bpm} pulsaciones por minuto`}><Corazon late /><span class="num">{bpm}</span></button>
        : <button type="button" class="btn btn-icono plano" onClick={() => { setAbierta(true); if (!lista) buscar(); }} aria-label="Pulsómetro"><Corazon /></button>}
      {abierta && (
        <Hoja titulo="Tu pulso en la sesión" alCerrar={() => setAbierta(false)} medio>
          <div class="pila-s">
            <Imagen id="salud-pulso-sesion" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
            {bpm ? <p class="pulso-grande"><Corazon late /><span class="num">{bpm}</span> <span class="peq secundario">pulsaciones por minuto{banda ? ` · ${banda}` : ''}</span></p>
              : <p class="peq secundario">Ponte la banda de pecho (o enciende tu pulsómetro Bluetooth) y búscala. Solo se ve mientras entrenas: no se guarda.</p>}
            {estado && TEXTO_ESTADO[estado] && <p class="peq secundario" role="status">{TEXTO_ESTADO[estado]}</p>}
            {lista && (lista.length ? (
              <ul class="lista">
                {lista.map((b) => <li key={b.id}><button type="button" class="btn plano pulso-banda" onClick={() => conectar(b.id)}><Corazon /> <span>{b.nombre}</span>{b.recordada && <span class="mini terciario"> · la de siempre</span>}</button></li>)}
              </ul>
            ) : <p class="peq secundario">No encuentro ninguna. Comprueba que está encendida y cerca, y vuelve a buscar.</p>)}
            <div class="fila-envolver">
              <button type="button" class="btn" onClick={buscar} disabled={estado === 'buscando'}><Icono n="buscar" /> Buscar</button>
              {(bpm || banda) && <button type="button" class="btn-texto" onClick={olvidar}>Olvidar esta banda</button>}
            </div>
          </div>
        </Hoja>
      )}
    </>
  );
}
