# La figura en 3D del mapa muscular (`web/modelos/cuerpo3d-1.bin`)

Punto 23 de «claude/propuesta-alto-nivel-fable.md» («Tu cuerpo en 3D»). Hecha el 23/12/2026.

## De dónde sale
- **BodyParts3D**, versión 3.0 (15/09/2011), de The Database Center for Life Science (DBCLS, Japón). Licencia **CC BY 4.0**
  (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html, página actualizada el 27/02/2025): se puede usar en una app de pago
  y adaptar, **citándola** así: «BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International».
  La cita va debajo de la figura (ui/Cuerpo3D.jsx) y en `licencias/bodyparts3d.txt`.
- Las piezas (una por músculo, hueso o trozo de piel, en STL) se bajaron de una copia en GitHub de esos mismos datos
  (Kevin-Mattheus-Moerman/BodyParts3D: los OBJ oficiales de `BodyParts3D_3.0_obj_95.zip` pasados a STL, sin tocar la forma), porque
  desde el entorno de trabajo no se llega a la web de DBCLS. **Antes de dar la figura por definitiva conviene rehacerla con el zip
  oficial de DBCLS** (misma versión): el resultado tiene que ser el mismo.
- **No se usa Z-Anatomy** (su versión retocada de estos datos): su licencia obliga a compartir el código de la app que la lleva o a
  pagar una licencia anual, y desde 2027 no permite uso comercial.

## Cómo se hace (todo en una carpeta de trabajo, fuera del repositorio; los STL pesan cientos de MB y no se guardan)
Hace falta Node y `npm i meshoptimizer` en esa carpeta.

1. `elegir.py`: de la lista de piezas (`stl-nombres.tsv`: id y nombre en inglés) saca `sel.tsv`: qué piezas entran y en qué grupo.
   Los trece grupos son los del mapa de la app; «n_musculo», los músculos que se ven y no cuentan series; «hueso», los huesos.
2. `reducir.mjs <carpeta de STL> sel.tsv`: cada pieza, soldada y simplificada a un tamaño medio (`piezas/<id>.bin`). Borra el STL.
3. `piel.mjs <FMA7163.stl>`: de la piel, solo la cabeza, las manos y los pies, y solo su capa de fuera (trae dos).
4. `pack.mjs 54000 cuerpo3d.bin` (usa `final.mjs`): reparte los triángulos según la superficie de cada pieza, quita lo que no se
   ve desde fuera (se pinta la figura desde 236 direcciones y se queda lo que gana algún píxel), cuantiza a 0,2 mm y lo guarda todo
   en un archivo comprimido con gzip. `pinta.mjs` da una vista previa sin navegador.

Resultado del 23/12/2026: 492 piezas y unos 12,2 millones de triángulos de partida; 49.502 triángulos y 26.252 vértices al final;
225 KB. Dieciséis grupos, en este orden (el mismo que `GRUPOS_3D` de `web/src/ui/cuerpo3d.js`): pectoral, espalda, deltoides,
cuádriceps, glúteo, isquiotibiales, bíceps, tríceps, abdominales, gemelo, antebrazo, aductores, lumbares, músculos neutros, huesos y piel.

## El formato (después de descomprimir), little-endian
- `FB3D`, u8 versión (1), u8 grupos, u16 bits; f32 mínimo x, y, z y paso (mm por unidad).
- Por grupo: u32 vértices, u32 triángulos.
- Por grupo: X, Y, Z (u16 por vértice: la diferencia con el anterior, en zigzag) y los índices (u16 por índice, igual; locales al grupo).

Ejes: z hacia arriba, el frente mira a −y, la derecha de la persona es −x. Unidades: milímetros.

## Si se cambia
Otro archivo, otro nombre (`cuerpo3d-2.bin`) y otra caché (`CACHE` en `web/src/ui/cuerpo3d.js`): el de antes se queda guardado en los
móviles que ya lo bajaron.
