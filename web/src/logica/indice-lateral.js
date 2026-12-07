// (tacto 242, v0.273) El índice lateral de las listas largas: una tira en el borde derecho con un trozo por capítulo;
// arrastrar el pulgar por ella salta de uno a otro. Aquí, las cuentas (probadas en test/tacto.test.mjs).

// Sale si hay al menos tres capítulos y la lista pasa de dos pantallas
export const conIndice = (n, altoLista, altoPantalla) => n >= 3 && altoPantalla > 0 && altoLista > altoPantalla * 2.2;

// El capítulo bajo el dedo: y (desde el borde de arriba de la tira), su alto y cuántos hay
export function indiceEn(y, alto, n) {
  if (!(n > 0) || !(alto > 0)) return 0;
  return Math.max(0, Math.min(n - 1, Math.floor((y / alto) * n)));
}

// Lo que se lee en la tira: las tres primeras letras («Desayunos» → «Des», «noviembre de 2026» → «Nov»)
export const cortoDe = (texto) => { const t = String(texto || '').trim().slice(0, 3); return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase(); };

// (7/12/2026, belleza) Los de toda la tira, sin repetir: si dos capítulos empiezan igual («Entrenar con cabeza» y
// «Entrenamiento», los dos «Ent»), el que tiene más palabras se lee por la última («Cab»), si así ya no se repite
export function cortosDe(textos = []) {
  const base = textos.map(cortoDe);
  const veces = (x) => base.filter((y) => y === x).length;
  return textos.map((t, i) => {
    if (veces(base[i]) < 2) return base[i];
    const palabras = String(t || '').trim().split(/\s+/).filter((w) => w.length > 2);
    const otro = palabras.length > 1 ? cortoDe(palabras[palabras.length - 1]) : base[i];
    return base.includes(otro) ? base[i] : otro;
  });
}
