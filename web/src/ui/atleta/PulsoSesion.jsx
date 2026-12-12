// (Mejoras nativas, 11/12/2026) El pulso en directo en la sesión, con una banda de pecho o un pulsómetro Bluetooth (solo en
// la app de iPhone: nativa/ios/App/App/Pulso.swift). En la cabecera de la sesión: un corazón para conectarla y, conectada,
// las pulsaciones. No se guarda en ningún sitio: solo se ve mientras entrenas. La última banda se vuelve a conectar sola.
// (Belleza 41-57, 12/12/2026: solo diseño, sin textos nuevos; estilos en nativa-belleza.css, clases bnp-)
import { useEffect, useRef, useState } from 'preact/hooks';
import { vibrar } from '../hapticos.js';
import { Hoja, Icono } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { esApp, pluginNativo } from '../nativo.js';

const Corazon = ({ late }) => (
  <svg class={`pulso-corazon bnp-corazon${late ? ' late' : ''}`} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.1C.9 8.7 2.9 5 6.5 5c2 0 3.5 1.1 4.3 2.5h2.4C14 6.1 15.5 5 17.5 5c3.6 0 5.6 3.7 4.1 6.9C19.5 16.4 12 21 12 21z" />
  </svg>
);
// (45) cuando el pulso llega del Apple Watch, un reloj en lugar del corazón
const Reloj = () => (
  <svg class="bnp-reloj" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="6" y="6" width="12" height="12" rx="3.5" /><path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 9.5V12l1.6 1.2" />
  </svg>
);
// (47) la línea del pulso, como la de un monitor: se dibuja una vez al abrir la hoja
const Linea = () => (
  <svg class="bnp-linea" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden="true">
    <path class="bnp-linea-p" d="M0 24h62l8-10 7 20 9-30 9 34 7-14h40l6-6 6 6h76" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);

const TEXTO_ESTADO = { buscando: 'Buscando…', conectando: 'Conectando…', perdida: 'Se ha perdido la señal', apagado: 'El Bluetooth está apagado', 'sin-permiso': 'Sin permiso para el Bluetooth: dalo en Ajustes del iPhone' };
// (54) cada estado con su icono y su color
const ICONO_ESTADO = { buscando: 'buscar', conectando: 'enlace', perdida: 'alerta', apagado: 'alerta', 'sin-permiso': 'candado' };
const esReloj = (nombre) => /apple watch/i.test(nombre || '');
// (Belleza Excelsior 511) si el pulso sube o baja (dos pulsaciones o más), una flecha pequeña junto a la cifra; se va sola
const Tendencia = ({ t }) => (
  <svg class={t === 'sube' ? 'bex-tend bex-sube' : 'bex-tend bex-baja'} viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 2.2l4.6 7.4H1.4z" fill="currentColor" /></svg>
);
// (43) el corazón late al ritmo del pulso de verdad (de 40 a 220 ppm)
const latido = (bpm) => `${(60 / Math.min(220, Math.max(40, bpm))).toFixed(2)}s`;

export function PulsoSesion() {
  const P = esApp() ? pluginNativo('FbeApp') : null;
  const [bpm, setBpm] = useState(null);
  const [banda, setBanda] = useState(null);
  const [estado, setEstado] = useState(null);
  const [abierta, setAbierta] = useState(false);
  const [lista, setLista] = useState(null);
  // (Belleza Excelsior) lo que se siente y se oye: hasta ahora el pulso no daba ni un toque
  const [llega, setLlega] = useState(false);
  const [tend, setTend] = useState(null);
  const vivo = useRef(false), antes = useRef(null), tTend = useRef(null);
  useEffect(() => {
    if (!P?.addListener) return undefined;
    const oidos = [
      P.addListener('pulso', (d) => {
        const n = Number(d?.bpm) || null;
        // (503) la primera lectura: un toque y el tic de «hecho» (ya te mide); (509) y el botón de la cabecera llega con un salto
        if (n && !vivo.current) { vivo.current = true; vibrar('hecho'); setLlega(true); setTimeout(() => setLlega(false), 700); }
        if (n && antes.current && Math.abs(n - antes.current) >= 2) {
          setTend(n > antes.current ? 'sube' : 'baja'); antes.current = n;
          clearTimeout(tTend.current); tTend.current = setTimeout(() => setTend(null), 8000);
        } else if (n && !antes.current) antes.current = n;
        setBpm(n); setBanda(d?.nombre || null); setEstado('conectada');
      }),
      P.addListener('pulsoEstado', (d) => {
        setEstado(d?.estado || null);
        // (504) se pierde la señal: el toque de aviso con su sonido; (505) Bluetooth apagado o sin permiso: el de «no»
        if (d?.estado === 'perdida') { setBpm(null); setTend(null); antes.current = null; if (vivo.current) vibrar('aviso'); vivo.current = false; }
        else if (d?.estado === 'apagado' || d?.estado === 'sin-permiso') vibrar('no');
      }),
    ];
    Promise.resolve(P.pulsoUltima?.()).catch(() => {});
    return () => {
      clearTimeout(tTend.current);
      for (const o of oidos) Promise.resolve(o).then((h) => h?.remove?.()).catch(() => {});
      Promise.resolve(P.pulsoSoltar?.({ olvidar: false })).catch(() => {});
    };
  }, []);
  if (!P?.pulsoBuscar) return null;

  const buscar = async () => {
    // (510) al tocar «Buscar», un toque: ha empezado
    vibrar('toque');
    setLista(null); setEstado('buscando');
    const r = await Promise.resolve(P.pulsoBuscar()).catch(() => null);
    const bandas = Array.isArray(r?.bandas) ? r.bandas : [];
    setLista(bandas);
    setEstado((e) => (e === 'buscando' ? null : e));
    // (507) acaba de buscar: un toque si ha encontrado alguna; el de «no» si no hay ninguna
    vibrar(bandas.length ? 'toque' : 'no');
  };
  // (506) al elegir una banda y (508) al olvidarla, el toque de elegir
  const conectar = (id) => { vibrar('elegir'); Promise.resolve(P.pulsoConectar({ id })).catch(() => {}); setAbierta(false); };
  const olvidar = () => { vibrar('elegir'); vivo.current = false; antes.current = null; setTend(null); Promise.resolve(P.pulsoSoltar({ olvidar: true })).catch(() => {}); setBpm(null); setBanda(null); setEstado(null); setAbierta(false); };
  const ritmo = bpm ? { '--bnp-latido': latido(bpm) } : undefined;

  return (
    <>
      {/* (41) conectada, cabe en un botón redondo como los demás de la cabecera (la cifra con su corazón debajo): el nombre
          de la sesión ya no se aprieta; (44) con un aro coral */}
      {bpm
        ? <button type="button" class={`bnp-boton bnp-vivo${llega ? ' bex-llega' : ''}`} style={ritmo} onClick={() => setAbierta(true)} aria-label={`Pulso: ${bpm} pulsaciones por minuto`}>
            <span class="bnp-cifra">{bpm}</span>{esReloj(banda) ? <Reloj /> : <Corazon late />}
          </button>
        : <button type="button" class={`btn btn-icono plano bnp-boton${estado === 'perdida' ? ' bnp-perdida' : ''}`} onClick={() => { setAbierta(true); if (!lista) buscar(); }} aria-label="Pulsómetro"><Corazon /></button>}
      {abierta && (
        <Hoja titulo="Tu pulso en la sesión" alCerrar={() => setAbierta(false)} medio>
          <div class="pila-s bnp-hoja">
            <Imagen id="salud-pulso-sesion" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
            {/* (46) conectada, la cifra va en un monitor de noche con su línea; (48) la banda, en una ficha */}
            {bpm ? (
              <div class="bnp-monitor" style={ritmo}>
                <Linea />
                {/* (513) con cada latido sale una onda del corazón; (511) la flecha de si sube o baja */}
                <p class="bnp-grande"><span class="bex-cor"><Corazon late /></span><span class="num bnp-num">{bpm}</span>{tend && <Tendencia t={tend} />} <span class="peq bnp-unidad">pulsaciones por minuto{banda ? <> · <span class="bnp-banda">{esReloj(banda) ? <Reloj /> : null}{banda}</span></> : ''}</span></p>
              </div>
            ) : <p class="peq secundario">Ponte la banda de pecho (o enciende tu pulsómetro Bluetooth) y búscala. Solo se ve mientras entrenas: no se guarda.</p>}
            {estado && TEXTO_ESTADO[estado] && (
              <p class={`peq bnp-estado bnp-e-${estado}`} role="status">
                {estado === 'buscando' ? <span class="bnp-radar" aria-hidden="true" /> : <Icono n={ICONO_ESTADO[estado]} class="bnp-estado-i" />}
                <span>{TEXTO_ESTADO[estado]}</span>
              </p>
            )}
            {lista && (lista.length ? (
              <ul class="bnp-lista">
                {lista.map((b, i) => (
                  <li key={b.id} class="bnp-li" style={{ '--bnp-i': i }}>
                    {/* (50) cada banda en su tarjeta, con el corazón en un círculo coral; (51) «la de siempre», en una ficha; (52) la conectada, con su punto verde */}
                    <button type="button" class={`bnp-fila${banda && b.nombre === banda ? ' bnp-conectada' : ''}`} onClick={() => conectar(b.id)}>
                      <span class="bnp-icono"><Corazon /></span>
                      <span class="bnp-nombre">{b.nombre}</span>
                      {b.recordada && <span class="mini bnp-ficha">la de siempre</span>}
                      <Icono n="derecha" class="bnp-flecha" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p class="peq bnp-nota"><Icono n="buscar" class="bnp-nota-i" /><span>No encuentro ninguna. Comprueba que está encendida y cerca, y vuelve a buscar.</span></p>)}
            <div class="fila-envolver">
              {/* (57) mientras busca, la lupa gira */}
              <button type="button" class={`btn${estado === 'buscando' ? ' bnp-buscando' : ''}`} onClick={buscar} disabled={estado === 'buscando'}><Icono n="buscar" class="bnp-lupa" /> Buscar</button>
              {/* (56) «Olvidar esta banda», en rojo suave con su papelera */}
              {(bpm || banda) && <button type="button" class="btn-texto bnp-olvidar" onClick={olvidar}><Icono n="basura" class="bnp-olvidar-i" /> Olvidar esta banda</button>}
            </div>
          </div>
        </Hoja>
      )}
    </>
  );
}
