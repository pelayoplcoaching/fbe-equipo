# El directorio de máquinas

Encargo de Pelayo (24/12/2026): marca por marca, las máquinas de las diez que más se ven en los gimnasios de España, con los ejercicios de su biblioteca que se hacen en cada una.

**Qué marcas.** Las que más nombran los gimnasios españoles en sus webs (recogido al hacer el directorio de gimnasios): Technogym, Life Fitness, Hammer Strength, Matrix, Precor, Bodytone, Panatta, Nautilus y gym80, y BH Fitness por ser la española con más catálogo publicado.

**Qué se guarda.** Datos: el nombre, la serie, el código, cómo se carga y la dirección de su página. Ni fotos ni textos de las marcas: son suyos. Solo máquinas: ni bancos, ni racks, ni peso libre, ni cardio.

## Cómo se hace
1. `recoger-explorar.mjs` y `recoger-fichas.mjs` leen los mapas de sitio y el nombre de cada ficha, respetando su `robots.txt`. Se lanzan en GitHub Actions (`.github/workflows/maquinas.yml`): `pasos.txt` dice cuáles (vacío, ninguno), y el resultado va a la rama `maquinas-datos`.
2. `a-mano.txt`: Technogym y Panatta, que no dejan leer su web a un programa (no se les da la vuelta), y Precor y BH, que solo dan una lista por serie. Nombres y códigos de los catálogos publicados.
3. `node scripts/maquinas/unir.mjs <copia de maquinas-datos> <AAAAMMDD>` lo junta todo en `web/maquinas/lista-<versión>.json` y escribe `web/src/datos/maquinas-version.json`. `FUERA=1` enseña lo que se queda fuera; `VER=1`, cada una con su tipo.
4. `tipos.mjs` decide de qué tipo es cada una por su nombre. Las dobles son de dos tipos. Un «Leg Curl» a secas se resuelve con los demás de su serie; si no se puede, la app dice que la marca no lo aclara.

Los tipos, y qué ejercicios se hacen en cada uno, están en `web/src/logica/maquinas.js`. Los ejercicios se reconocen por su ilustración (`imagenEjercicio`), que no cambia aunque Pelayo les cambie el nombre.

## Dibujos
Cada tipo enseña la ilustración de su primer ejercicio o, si no la hay o se vería otra máquina, la suya: `maq-<tipo>.png`, que genera Pelayo con los prompts del proyecto («claude/maquinas-imagenes-prompts.md»). `python3 scripts/maquinas/dibujos.py <carpeta>` las pasa a WebP y las apunta en `web/src/datos/imagenes-maquinas.json`.

## Fotos
`python3 scripts/maquinas/fotos.py "<de quién son>" <clave>=<archivo> …` las deja en `web/maquinas/fotos/<clave de la máquina>.webp`, la pequeña de la lista en `mini/` y, en `creditos.json`, de quién es cada una. Después, `unir.mjs`; si la lista ya está publicada, con otra versión, para que los móviles la vuelvan a bajar. Solo las que mande Pelayo (suyas, de sus atletas o de la marca). `unir.mjs` para si una foto no es de ninguna máquina o no dice de quién es.

## Lo que pesa sin discos
`en-vacio.txt`: los kilos de la palanca, el carro o la barra guiada, solo de las marcas que lo publican y tal como lo escriben (en total o por brazo). `unir.mjs` los pone en la lista y para si una clave no existe. No se calculan ni se toman de otra web.

## Añadir una marca
Su entrada en `explorar.json`, leerla en `recoger-fichas.mjs` (o ponerla en `a-mano.txt`), y en `MARCAS` y su bloque de `unir.mjs`. Cambiar la versión de la lista y pasar `test/maquinas.test.mjs`.
