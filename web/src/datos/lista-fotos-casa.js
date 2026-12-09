// (9/12/2026) Las fotos de la casa del recetario (logica/fotos-casa.js): la lista de sus archivos y a que receta va cada
// una, juntas en su propio trozo. No van en el arranque: las pide ui/fotos-casa.js la primera vez que se pinta una receta.
import LISTA from './imagenes-casa.json' with { type: 'json' };
import NOMBRES from './fotos-casa.json' with { type: 'json' };

export { LISTA, NOMBRES };
