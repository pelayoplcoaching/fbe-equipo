// (114, segunda tanda: 20) Compartir una receta del recetario del equipo en el muro, con unas palabras si quieres: sale con su
// nombre, sus macros por ración y su foto. Solo a quien está dentro de la comunidad, y con la 114 en la base. Va con el recetario
// (lo que lo publica, datos/api-comunidad114.js, se pide al compartir).
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from './comunes.jsx';
import { MAX_POST } from '../logica/comunidad.js';

export function BotonCompartirReceta({ receta }) {
  const { api } = useApp();
  const puede = useCarga(async () => {
    if ((await api.comunidad114().catch(() => false)) !== true) return false;
    const m = await api.miembroComunidad().catch(() => null);
    return !!m && !m.salido_en && !m.bloqueado;
  }, []);
  const [hoja, setHoja] = useState(false);
  if (!puede.datos) return null;
  return (
    <>
      <button type="button" class="btn al-equipo-receta" onClick={() => setHoja(true)}><Icono n="equipo" /> Compartir en el equipo</button>
      {hoja && <HojaCompartirReceta receta={receta} alCerrar={() => setHoja(false)} />}
    </>
  );
}

function HojaCompartirReceta({ receta, alCerrar }) {
  const { api, backend, aviso } = useApp();
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const compartir = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        const { comunidad114 } = await import('../datos/api-comunidad114.js');
        await comunidad114(api, backend).compartirReceta(receta.id, texto);
        aviso('Receta compartida en el muro del equipo');
        alCerrar();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo="Compartir en el equipo" alCerrar={alCerrar}>
      <form class="pila" onSubmit={compartir}>
        <p class="secundario peq">«{receta.nombre}» sale en el muro con sus macros por ración y su foto.</p>
        <div class="campo"><label for="cr-texto">Unas palabras (si quieres)</label>
          <textarea id="cr-texto" class="area" rows={3} maxLength={MAX_POST} value={texto} placeholder="La hago los domingos para toda la semana" onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        <button class="btn btn-primario" disabled={ocupado}><Icono n="enviar" /> Compartir</button>
      </form>
    </Hoja>
  );
}
