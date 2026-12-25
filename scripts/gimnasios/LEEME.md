# El directorio de gimnasios

Cómo se hace la lista de `web/gimnasios/` (24/12/2026). No hay datos de atletas en nada de esto.

1. **Recoger** (en GitHub, `.github/workflows/gimnasios.yml`): se escribe en `pasos.txt` qué recoger y se sube a la rama `gimnasios`.
   Lo recogido queda en la rama `gimnasios-datos`. Pasos: `abiertos` (OpenStreetMap y All the Places), `overture` (Overture Maps),
   `cadenas` (la web de cada cadena; con `cadenas-solo.txt`, solo algunas) y `webs` (la de cada gimnasio suelto). Se respeta el
   robots.txt, se va despacio y no se salta ningún bloqueo: Synergym no deja leer su web y de ella solo hay la lista de clubes.
2. **Unir** (aquí): `GEO=<es-atlas/es> node scripts/gimnasios/unir.mjs <gimnasios-datos> web/gimnasios`. Con `--webs` escribe solo la
   lista de webs por leer. Al rehacerla, `ANTES=<el buscar-….json de antes>` conserva las claves: el gimnasio que eligió cada atleta
   sigue siendo el mismo. Borra la versión anterior y pone la fecha en `web/src/datos/gimnasios-version.json`.
3. **Mapa**: `GEO=… node scripts/gimnasios/mapa.mjs` (solo si cambian los trazos).
4. **Parques y pistas** (25/12/2026): paso `parques` en la rama `gimnasios` (OpenStreetMap; si contesta «429», esperar un rato y repetir: lo
   que falla deja lo de antes) y aquí `GEO=… node scripts/gimnasios/parques.mjs <gimnasios-datos/parques> <aaaammdd>`; la fecha va en `fuera`,
   en `web/src/datos/gimnasios-version.json`, y se borra el `fuera-….json` anterior. Solo dice «Barras» donde el mapa lo dice; «Vuelta de
   unos 400 m», por lo que mide la pista de punta a punta.

El paso `super` recoge los productos de los supermercados (Open Food Facts): lo usa `scripts/super/elegir.py`.

Quién manda: la web de la cadena, luego lo copiado a mano (`a-mano.json`), All the Places, OpenStreetMap y Overture. Las marcas, las que
han comprado a otras y cuáles dan su lista entera, en `marcas.mjs`; lo que cada cadena dice tener en todos sus clubes, con su página, en
`material-cadenas.json`. Un nombre que no dice si es un gimnasio solo entra si su web lo aclara.
Los clubes que la cadena anuncia y aún no han abierto no entran («En proyecto», «venta de preapertura»: `SIN_ABRIR` en `unir.mjs`), ni sus
páginas de zona. Al rehacer la lista, comparar el total de cada cadena con lo que ella dice tener: el 24/12/2026 Fitness Park salía con 177 y
tenía 120. Un punto o una calle que se repiten en dos páginas de la cadena no valen para ninguna (GO fit los trae cambiados).
No se copian reseñas ni notas de Google (sus condiciones no lo permiten) ni de otros directorios: la ficha enlaza a Google Maps.
`es-atlas` (MIT) se baja con `npm pack es-atlas`.
