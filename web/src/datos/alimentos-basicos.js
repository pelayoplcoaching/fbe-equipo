// GENERADO por scripts/alimentos-basicos.py: no se edita a mano (se cambia scripts/alimentos-basicos.tsv y se vuelve a generar).
// Los alimentos basicos, sin envase, del buscador de «Apuntar la nutricion»: sus valores por 100 g y el peso de sus
// raciones son los de la tabla de la USDA (FoodData Central, SR Legacy, abril de 2018; de dominio publico), menos los
// pocos que la USDA no tiene, que son de la tabla francesa (Anses. 2025. Ciqual French food composition table;
// licencia abierta, CC BY 4.0) y llevan «ciqual» al final de su fila, y dos quesos de la espanola (AESAN/BEDCA Base de
// Datos Espanola de Composicion de Alimentos), que llevan «bedca». El nombre en espanol y que alimento se elige es lo
// unico nuestro. Cada fila:
//   [id en su tabla, grupo, nombre, kcal, proteina, hidratos, grasa, fibra (g por 100 g), gramos de la racion, racion, otras formas de buscarlo(, tabla)]
export const FUENTE_BASICOS = { nombre: 'USDA FoodData Central', detalle: 'SR Legacy, abril de 2018', url: 'https://fdc.nal.usda.gov/' };
export const FUENTES_BASICOS = { usda: FUENTE_BASICOS, ciqual: { nombre: 'Ciqual (Anses)', detalle: 'tabla de 2025', url: 'https://ciqual.anses.fr/', cita: 'Anses. 2025. Ciqual French food composition table', licencia: 'CC BY 4.0', doi: 'https://doi.org/10.5281/zenodo.17550133' }, bedca: { nombre: 'BEDCA (AESAN)', detalle: 'Base de Datos Española de Composición de Alimentos', url: 'https://www.bedca.net/', cita: 'AESAN/BEDCA Base de Datos Española de Composición de Alimentos v1.0 (2010)' } };
export const GRUPOS_BASICOS = [["cereales", "Cereales, pan y patata"], ["legumbres", "Legumbres"], ["carnes", "Carnes"], ["pescados", "Pescados y marisco"], ["huevos", "Huevos"], ["lacteos", "Lácteos"], ["frutas", "Frutas"], ["verduras", "Verduras"], ["grasas", "Aceite, frutos secos y semillas"], ["otros", "Otros"]];
export const ALIMENTOS_BASICOS = [
  [168878, "cereales", "Arroz blanco cocido", 130, 2.7, 28.2, 0.3, 0.4, 158, "1 taza", ["arroz hervido"]], // Rice, white, long-grain, regular, enriched, cooked
  [168877, "cereales", "Arroz blanco en crudo", 365, 7.1, 80.0, 0.7, 1.3, null, null, ["arroz seco"]], // Rice, white, long-grain, regular, raw, enriched
  [169704, "cereales", "Arroz integral cocido", 123, 2.7, 25.6, 1.0, 1.6, 202, "1 taza", []], // Rice, brown, long-grain, cooked (Includes foods for USDA's Food Distribution Program)
  [169703, "cereales", "Arroz integral en crudo", 367, 7.5, 76.2, 3.2, 3.6, null, null, []], // Rice, brown, long-grain, raw (Includes foods for USDA's Food Distribution Program)
  [169737, "cereales", "Pasta cocida", 158, 5.8, 30.9, 0.9, 1.8, 124, "1 taza de espaguetis", ["espaguetis", "macarrones", "fideos"]], // Pasta, cooked, enriched, without added salt
  [169736, "cereales", "Pasta en crudo", 371, 13.0, 74.7, 1.5, 3.2, null, null, ["espaguetis", "macarrones", "pasta seca"]], // Pasta, dry, enriched
  [172675, "cereales", "Pan blanco (barra)", 272, 10.8, 51.9, 2.4, 2.2, null, null, ["baguette", "pan de barra"]], // Bread, french or vienna (includes sourdough)
  [174924, "cereales", "Pan de molde blanco", 266, 8.9, 49.4, 3.3, 2.7, 29, "1 rebanada", ["pan de sándwich", "sandwich"]], // Bread, white, commercially prepared (includes soft bread crumbs)
  [172688, "cereales", "Pan de molde integral", 252, 12.4, 42.7, 3.5, 6.0, 32, "1 rebanada", ["pan integral"]], // Bread, whole-wheat, commercially prepared
  [168013, "cereales", "Pan multicereales", 265, 13.4, 43.3, 4.2, 7.4, 26, "1 rebanada", ["pan de cereales", "pan de semillas"]], // Bread, multi-grain (includes whole-grain)
  [172684, "cereales", "Pan de centeno", 259, 8.5, 48.3, 3.3, 5.8, 25, "1 rebanada fina", []], // Bread, rye
  [173904, "cereales", "Copos de avena", 379, 13.2, 67.7, 6.5, 10.1, 81, "1 taza", ["avena"]], // Cereals, oats, regular and quick, not fortified, dry
  [170440, "cereales", "Patata cocida", 86, 1.7, 20.0, 0.1, 1.8, 167, "1 mediana", ["papa", "patata hervida"]], // Potatoes, boiled, cooked without skin, flesh, without salt
  [170033, "cereales", "Patata asada", 93, 2.0, 21.6, 0.1, 1.5, 156, "1 patata", ["papa asada"]], // Potatoes, baked, flesh, without salt
  [170026, "cereales", "Patata en crudo", 77, 2.1, 17.5, 0.1, 2.1, 213, "1 mediana", ["papa"]], // Potatoes, flesh and skin, raw
  [168483, "cereales", "Boniato asado", 90, 2.0, 20.7, 0.2, 3.3, 114, "1 mediano", ["batata", "camote"]], // Sweet potato, cooked, baked in skin, flesh, without salt
  [168484, "cereales", "Boniato cocido", 76, 1.4, 17.7, 0.1, 2.5, 151, "1 mediano", ["batata", "camote"]], // Sweet potato, cooked, boiled, without skin
  [168917, "cereales", "Quinoa cocida", 120, 4.4, 21.3, 1.9, 2.8, 185, "1 taza", ["quinua"]], // Quinoa, cooked
  [168874, "cereales", "Quinoa en crudo", 368, 14.1, 64.2, 6.1, 7.0, null, null, ["quinua"]], // Quinoa, uncooked
  [169700, "cereales", "Cuscús cocido", 112, 3.8, 23.2, 0.2, 1.4, 157, "1 taza", ["cous cous"]], // Couscous, cooked
  [167535, "cereales", "Tortilla de trigo", 297, 8.0, 49.3, 7.6, 2.4, 49, "1 tortilla", ["wrap", "fajita"]], // Tortillas, ready-to-bake or -fry, flour, shelf stable
  [169214, "cereales", "Maíz dulce en lata, escurrido", 67, 2.3, 14.3, 1.2, 2.0, null, null, ["maiz"]], // Corn, sweet, yellow, canned, whole kernel, drained solids
  [168894, "cereales", "Harina de trigo", 364, 10.3, 76.3, 1.0, 2.7, null, null, []], // Wheat flour, white, all-purpose, enriched, bleached
  [172421, "legumbres", "Lentejas cocidas", 116, 9.0, 20.1, 0.4, 7.9, 198, "1 taza", []], // Lentils, mature seeds, cooked, boiled, without salt
  [173757, "legumbres", "Garbanzos cocidos", 164, 8.9, 27.4, 2.6, 7.6, 164, "1 taza", []], // Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt
  [173800, "legumbres", "Garbanzos de bote, escurridos", 139, 7.1, 22.5, 2.8, 6.4, null, null, ["garbanzos en conserva"]], // Chickpeas (garbanzo beans, bengal gram), mature seeds, canned, drained solids
  [175203, "legumbres", "Alubias blancas cocidas", 139, 9.7, 25.1, 0.4, 6.3, 179, "1 taza", ["judías blancas", "habichuelas", "fabes"]], // Beans, white, mature seeds, cooked, boiled, without salt
  [175194, "legumbres", "Alubias rojas cocidas", 127, 8.7, 22.8, 0.5, 7.4, 177, "1 taza", ["judías rojas", "frijoles"]], // Beans, kidney, red, mature seeds, cooked, boiled, without salt
  [173735, "legumbres", "Alubias negras cocidas", 132, 8.9, 23.7, 0.5, 8.7, 172, "1 taza", ["judías negras", "frijoles negros"]], // Beans, black, mature seeds, cooked, boiled, without salt
  [170017, "legumbres", "Guisantes cocidos", 78, 5.2, 14.3, 0.3, 4.5, 80, "media taza", ["chícharos"]], // Peas, green, frozen, cooked, boiled, drained, without salt
  [168411, "legumbres", "Edamame", 121, 11.9, 8.9, 5.2, 5.2, 155, "1 taza", ["soja verde"]], // Edamame, frozen, prepared
  [172475, "legumbres", "Tofu firme", 144, 17.3, 2.8, 8.7, 2.3, null, null, []], // Tofu, raw, firm, prepared with calcium sulfate
  [174289, "legumbres", "Hummus", 237, 7.8, 15.0, 17.8, 5.5, 15, "1 cucharada", []], // Hummus, commercial
  [171077, "carnes", "Pechuga de pollo en crudo", 120, 22.5, 0.0, 2.6, 0.0, null, null, ["pollo"]], // Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw
  [171534, "carnes", "Pechuga de pollo a la plancha", 151, 30.5, 0.0, 3.2, 0.0, null, null, ["pollo"]], // Chicken, broiler or fryers, breast, skinless, boneless, meat only, cooked, grilled
  [173627, "carnes", "Muslo de pollo en crudo, sin piel", 121, 19.7, 0.0, 4.1, 0.0, 149, "1 muslo", ["contramuslo", "pollo"]], // Chicken, broilers or fryers, dark meat, thigh, meat only, raw
  [172388, "carnes", "Muslo de pollo asado, sin piel", 179, 24.8, 0.0, 8.2, 0.0, 116, "1 muslo", ["contramuslo", "pollo"]], // Chicken, broilers or fryers, thigh, meat only, cooked, roasted
  [171098, "carnes", "Pechuga de pavo en crudo", 114, 23.7, 0.1, 1.5, 0.0, null, null, ["pavo"]], // Turkey, whole, breast, meat only, raw
  [171496, "carnes", "Pechuga de pavo asada", 147, 30.1, 0.0, 2.1, 0.0, null, null, ["pavo"]], // Turkey, whole, breast, meat only, cooked, roasted
  [172850, "carnes", "Carne picada de pavo en crudo", 150, 18.7, 0.0, 8.3, 0.0, null, null, ["pavo picado"]], // Turkey, ground, 93% lean, 7% fat, raw
  [174030, "carnes", "Carne picada de ternera (10 % de grasa) en crudo", 176, 20.0, 0.0, 10.0, 0.0, null, null, ["ternera picada", "hamburguesa"]], // Beef, ground, 90% lean meat / 10% fat, raw
  [171793, "carnes", "Carne picada de ternera (10 % de grasa) a la plancha", 204, 25.2, 0.0, 10.7, 0.0, null, null, ["hamburguesa"]], // Beef, ground, 90% lean meat / 10% fat, patty, cooked, pan-broiled
  [172173, "carnes", "Filete de ternera magro en crudo", 134, 21.4, 0.0, 5.4, 0.0, null, null, ["ternera", "vacuno"]], // Beef, loin, top sirloin cap steak, boneless, separable lean only, trimmed to 1/8" fat, all grades, raw
  [168634, "carnes", "Filete de ternera magro a la plancha", 183, 30.6, 0.0, 5.8, 0.0, null, null, ["ternera", "vacuno"]], // Beef, top sirloin, steak, separable lean only, trimmed to 0" fat, all grades, cooked, broiled
  [168249, "carnes", "Solomillo de cerdo en crudo", 109, 21.0, 0.0, 2.2, 0.0, null, null, ["cerdo"]], // Pork, fresh, loin, tenderloin, separable lean only, raw
  [168250, "carnes", "Solomillo de cerdo asado", 143, 26.2, 0.0, 3.5, 0.0, null, null, ["cerdo"]], // Pork, fresh, loin, tenderloin, separable lean only, cooked, roasted
  [168251, "carnes", "Lomo de cerdo en crudo", 127, 22.4, 0.0, 3.4, 0.0, null, null, ["cerdo", "cinta de lomo"]], // Pork, fresh, loin, top loin (chops), boneless, separable lean only, raw
  [174313, "carnes", "Pierna de cordero magra en crudo", 128, 20.6, 0.0, 4.5, 0.0, null, null, ["cordero"]], // Lamb, leg, whole (shank and sirloin), separable lean only, trimmed to 1/4" fat, choice, raw
  [173864, "carnes", "Jamón cocido", 164, 16.6, 3.6, 8.8, 1.3, 28, "1 loncha", ["jamón york", "jamón de york"]], // Ham, sliced, regular (approximately 11% fat)
  [28845, "carnes", "Jamón serrano", 235, 30.4, 0.8, 12.3, 0.0, null, null, ["jamón curado"], "ciqual"], // Dry-cured ham, Serrano
  [172941, "carnes", "Fiambre de pechuga de pavo", 106, 14.8, 2.2, 3.8, 0.0, 16, "1 loncha", ["pavo en lonchas"]], // Turkey breast, sliced, prepackaged
  [168322, "carnes", "Beicon a la plancha", 468, 33.9, 1.7, 35.1, 0.0, 11.5, "1 loncha", ["bacon", "panceta"]], // Pork, cured, bacon, pre-sliced, cooked, pan-fried
  [175167, "pescados", "Salmón en crudo", 208, 20.4, 0.0, 13.4, 0.0, null, null, []], // Fish, salmon, Atlantic, farmed, raw
  [175168, "pescados", "Salmón cocinado", 206, 22.1, 0.0, 12.4, 0.0, null, null, ["salmón a la plancha", "salmón al horno"]], // Fish, salmon, Atlantic, farmed, cooked, dry heat
  [173709, "pescados", "Atún al natural (lata, escurrido)", 86, 19.4, 0.0, 1.0, 0.0, null, null, ["atún en conserva"]], // Fish, tuna, light, canned in water, drained solids (Includes foods for USDA's Food Distribution Program)
  [173708, "pescados", "Atún en aceite (lata, escurrido)", 198, 29.1, 0.0, 8.2, 0.0, null, null, ["atún en conserva"]], // Fish, tuna, light, canned in oil, drained solids
  [175159, "pescados", "Atún fresco en crudo", 109, 24.4, 0.0, 0.5, 0.0, null, null, []], // Fish, tuna, fresh, yellowfin, raw
  [171955, "pescados", "Bacalao fresco en crudo", 82, 17.8, 0.0, 0.7, 0.0, null, null, []], // Fish, cod, Atlantic, raw
  [171956, "pescados", "Bacalao fresco cocinado", 105, 22.8, 0.0, 0.9, 0.0, null, null, []], // Fish, cod, Atlantic, cooked, dry heat
  [26044, "pescados", "Merluza en crudo", 83, 17.6, 0.0, 1.4, 0.0, null, null, ["pescadilla"], "ciqual"], // European hake, raw
  [175142, "pescados", "Lubina en crudo", 97, 18.4, 0.0, 2.0, 0.0, null, null, []], // Fish, sea bass, mixed species, raw
  [173717, "pescados", "Trucha en crudo", 141, 19.9, 0.0, 6.2, 0.0, null, null, []], // Fish, trout, rainbow, farmed, raw
  [175119, "pescados", "Caballa en crudo", 205, 18.6, 0.0, 13.9, 0.0, null, null, ["verdel"]], // Fish, mackerel, Atlantic, raw
  [175139, "pescados", "Sardinas en aceite (lata, escurridas)", 208, 24.6, 0.0, 11.4, 0.0, 92, "1 lata", ["sardinillas"]], // Fish, sardine, Atlantic, canned in oil, drained solids with bone
  [171971, "pescados", "Gambas cocidas", 119, 22.8, 1.5, 1.7, 0.0, null, null, ["langostinos"]], // Crustaceans, shrimp, mixed species, cooked, moist heat (may contain additives to retain moisture)
  [174249, "pescados", "Pulpo cocido", 164, 29.8, 4.4, 2.1, 0.0, null, null, []], // Mollusks, octopus, common, cooked, moist heat
  [174223, "pescados", "Calamar en crudo", 92, 15.6, 3.1, 1.4, 0.0, null, null, ["sepia", "chipirón"]], // Mollusks, squid, mixed species, raw
  [174217, "pescados", "Mejillones cocidos", 172, 23.8, 7.4, 4.5, 0.0, null, null, []], // Mollusks, mussel, blue, cooked, moist heat
  [171287, "huevos", "Huevo entero", 143, 12.6, 0.7, 9.5, 0.0, 50, "1 huevo", ["huevos"]], // Egg, whole, raw, fresh
  [173424, "huevos", "Huevo cocido", 155, 12.6, 1.1, 10.6, 0.0, 50, "1 huevo", ["huevo duro"]], // Egg, whole, cooked, hard-boiled
  [172183, "huevos", "Clara de huevo", 52, 10.9, 0.7, 0.2, 0.0, 33, "1 clara", ["claras"]], // Egg, white, raw, fresh
  [172184, "huevos", "Yema de huevo", 322, 15.9, 3.6, 26.5, 0.0, 17, "1 yema", []], // Egg, yolk, raw, fresh
  [171265, "lacteos", "Leche entera", 61, 3.2, 4.8, 3.3, 0.0, 244, "1 taza", []], // Milk, whole, 3.25% milkfat, with added vitamin D
  [171267, "lacteos", "Leche semidesnatada", 50, 3.3, 4.8, 2.0, 0.0, 244, "1 taza", []], // Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D
  [171269, "lacteos", "Leche desnatada", 34, 3.4, 5.0, 0.1, 0.0, 245, "1 taza", []], // Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)
  [171284, "lacteos", "Yogur natural entero", 61, 3.5, 4.7, 3.3, 0.0, null, null, []], // Yogurt, plain, whole milk
  [170886, "lacteos", "Yogur natural semidesnatado", 63, 5.3, 7.0, 1.6, 0.0, null, null, []], // Yogurt, plain, low fat
  [171304, "lacteos", "Yogur griego entero", 97, 9.0, 4.0, 5.0, 0.0, null, null, []], // Yogurt, Greek, plain, whole milk
  [170894, "lacteos", "Yogur griego desnatado", 59, 10.2, 3.6, 0.4, 0.0, null, null, ["yogur griego 0"]], // Yogurt, Greek, plain, nonfat (Includes foods for USDA's Food Distribution Program)
  [172182, "lacteos", "Queso cottage (2 % de grasa)", 81, 10.4, 4.8, 2.3, 0.0, null, null, ["requesón granulado"]], // Cheese, cottage, lowfat, 2% milkfat
  [19644, "lacteos", "Queso fresco batido desnatado (0 %)", 48, 7.2, 4.2, 0.0, 0.0, null, null, ["queso batido", "quark"], "ciqual"], // Quark, plain, 0% fat
  [2507, "lacteos", "Queso fresco de Burgos", 198, 12.4, 2.5, 15.4, 0.0, null, null, ["queso de burgos"], "bedca"], // Queso fresco de burgos
  [171248, "lacteos", "Ricotta semidesnatada", 138, 11.4, 5.1, 7.9, 0.0, null, null, ["requesón"]], // Cheese, ricotta, part skim milk
  [170845, "lacteos", "Mozzarella", 299, 22.2, 2.4, 22.1, 0.0, null, null, []], // Cheese, mozzarella, whole milk
  [173435, "lacteos", "Queso de cabra tierno", 264, 18.5, 0.0, 21.1, 0.0, null, null, ["rulo de cabra"]], // Cheese, goat, soft type
  [2508, "lacteos", "Queso manchego", 389, 28.8, 0.5, 30.4, 0.0, null, null, ["queso de oveja curado"], "bedca"], // Queso manchego
  [170848, "lacteos", "Queso parmesano", 392, 35.8, 3.2, 25.0, 0.0, null, null, []], // Cheese, parmesan, hard
  [171251, "lacteos", "Queso emmental", 393, 27.0, 1.4, 31.0, 0.0, null, null, ["queso suizo"]], // Cheese, swiss
  [170899, "lacteos", "Queso cheddar", 410, 24.2, 2.1, 33.8, 0.0, 28, "1 loncha", []], // Cheese, cheddar, sharp, sliced
  [173410, "lacteos", "Mantequilla", 717, 0.9, 0.1, 81.1, 0.0, 14.2, "1 cucharada", []], // Butter, salted
  [172446, "lacteos", "Bebida de soja", 54, 3.3, 6.3, 1.8, 0.6, 243, "1 taza", ["leche de soja"]], // Soymilk, original and vanilla, unfortified
  [173944, "frutas", "Plátano", 89, 1.1, 22.8, 0.3, 2.6, 118, "1 mediano", ["banana"]], // Bananas, raw
  [171688, "frutas", "Manzana", 52, 0.3, 13.8, 0.2, 2.4, 182, "1 mediana", []], // Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)
  [169097, "frutas", "Naranja", 47, 0.9, 11.8, 0.1, 2.4, 131, "1 naranja", []], // Oranges, raw, all commercial varieties
  [169098, "frutas", "Zumo de naranja natural", 45, 0.7, 10.4, 0.2, 0.2, 86, "el de 1 naranja", ["jugo de naranja"]], // Orange juice, raw (Includes foods for USDA's Food Distribution Program)
  [169105, "frutas", "Mandarina", 53, 0.8, 13.3, 0.3, 1.8, 88, "1 mediana", ["clementina"]], // Tangerines, (mandarin oranges), raw
  [167762, "frutas", "Fresas", 32, 0.7, 7.7, 0.3, 2.0, 12, "1 mediana", ["fresones"]], // Strawberries, raw
  [171711, "frutas", "Arándanos", 57, 0.7, 14.5, 0.3, 2.4, 148, "1 taza", []], // Blueberries, raw
  [174683, "frutas", "Uvas", 69, 0.7, 18.1, 0.2, 0.9, 49, "10 uvas", []], // Grapes, red or green (European type, such as Thompson seedless), raw
  [169118, "frutas", "Pera", 57, 0.4, 15.2, 0.1, 3.1, 178, "1 mediana", []], // Pears, raw
  [169928, "frutas", "Melocotón", 39, 0.9, 9.5, 0.3, 1.5, 150, "1 mediano", ["durazno"]], // Peaches, yellow, raw
  [168153, "frutas", "Kiwi", 61, 1.1, 14.7, 0.5, 3.0, 69, "1 kiwi", []], // Kiwifruit, green, raw
  [169124, "frutas", "Piña", 50, 0.5, 13.1, 0.1, 1.4, 84, "1 rodaja", ["ananá"]], // Pineapple, raw, all varieties
  [167765, "frutas", "Sandía", 30, 0.6, 7.6, 0.2, 0.4, 152, "1 taza en dados", []], // Watermelon, raw
  [169092, "frutas", "Melón cantalupo", 34, 0.8, 8.2, 0.2, 0.9, null, null, ["melón"]], // Melons, cantaloupe, raw
  [169910, "frutas", "Mango", 60, 0.8, 15.0, 0.4, 1.6, 336, "1 mango (sin piel ni hueso)", []], // Mangos, raw
  [171705, "frutas", "Aguacate", 160, 2.0, 8.5, 14.7, 6.7, 201, "1 aguacate (sin piel ni hueso)", ["palta"]], // Avocados, raw, all commercial varieties
  [168191, "frutas", "Dátiles", 277, 1.8, 75.0, 0.2, 6.7, 24, "1 dátil", []], // Dates, medjool
  [168165, "frutas", "Pasas", 299, 3.3, 79.3, 0.3, 4.5, null, null, ["uvas pasas"]], // Raisins, dark, seedless (Includes foods for USDA's Food Distribution Program)
  [170457, "verduras", "Tomate", 18, 0.9, 3.9, 0.2, 1.2, 123, "1 mediano", ["jitomate"]], // Tomatoes, red, ripe, raw, year round average
  [169247, "verduras", "Lechuga romana", 17, 1.2, 3.3, 0.3, 2.1, 47, "1 taza", []], // Lettuce, cos or romaine, raw
  [169248, "verduras", "Lechuga iceberg", 14, 0.9, 3.0, 0.1, 1.2, 57, "1 taza", []], // Lettuce, iceberg (includes crisphead types), raw
  [168462, "verduras", "Espinacas", 23, 2.9, 3.6, 0.4, 2.2, 30, "1 taza", []], // Spinach, raw
  [170379, "verduras", "Brócoli en crudo", 34, 2.8, 6.6, 0.4, 2.6, null, null, ["brécol"]], // Broccoli, raw
  [169967, "verduras", "Brócoli cocido", 35, 2.4, 7.2, 0.4, 3.3, null, null, ["brécol"]], // Broccoli, cooked, boiled, drained, without salt
  [170393, "verduras", "Zanahoria", 41, 0.9, 9.6, 0.2, 2.8, 61, "1 mediana", []], // Carrots, raw
  [170108, "verduras", "Pimiento rojo", 26, 1.0, 6.0, 0.3, 2.1, 119, "1 mediano", ["morrón"]], // Peppers, sweet, red, raw
  [170000, "verduras", "Cebolla", 40, 1.1, 9.3, 0.1, 1.7, 110, "1 mediana", []], // Onions, raw
  [169291, "verduras", "Calabacín", 17, 1.2, 3.1, 0.3, 1.0, 196, "1 mediano", ["zucchini"]], // Squash, summer, zucchini, includes skin, raw
  [169228, "verduras", "Berenjena", 25, 1.0, 5.9, 0.2, 3.0, null, null, []], // Eggplant, raw
  [169251, "verduras", "Champiñones", 22, 3.1, 3.3, 0.3, 1.0, 18, "1 mediano", ["setas"]], // Mushrooms, white, raw
  [168409, "verduras", "Pepino", 15, 0.7, 3.6, 0.1, 0.5, 301, "1 pepino", []], // Cucumber, with peel, raw
  [169141, "verduras", "Judías verdes cocidas", 35, 1.9, 7.9, 0.3, 3.2, 125, "1 taza", ["ejotes", "vainas"]], // Beans, snap, green, cooked, boiled, drained, without salt
  [169986, "verduras", "Coliflor", 25, 1.9, 5.0, 0.3, 2.0, null, null, []], // Cauliflower, raw
  [168389, "verduras", "Espárragos verdes", 20, 2.2, 3.9, 0.1, 2.1, null, null, []], // Asparagus, raw
  [168448, "verduras", "Calabaza", 26, 1.0, 6.5, 0.1, 0.5, null, null, []], // Pumpkin, raw
  [171413, "grasas", "Aceite de oliva", 884, 0.0, 0.0, 100.0, 0.0, 13.5, "1 cucharada", []], // Oil, olive, salad or cooking
  [170567, "grasas", "Almendras", 579, 21.2, 21.6, 49.9, 12.5, 28.35, "23 almendras", []], // Nuts, almonds
  [170187, "grasas", "Nueces", 654, 15.2, 13.7, 65.2, 6.7, 28.35, "14 mitades", []], // Nuts, walnuts, english
  [173806, "grasas", "Cacahuetes tostados", 587, 24.4, 21.3, 49.7, 8.4, null, null, ["maní", "cacahuates"]], // Peanuts, all types, dry-roasted, without salt
  [172470, "grasas", "Crema de cacahuete", 598, 22.2, 22.3, 51.4, 5.0, 32, "2 cucharadas", ["mantequilla de cacahuete"]], // Peanut butter, smooth style, without salt
  [168588, "grasas", "Crema de almendras", 614, 21.0, 18.8, 55.5, 10.3, 16, "1 cucharada", ["mantequilla de almendras"]], // Nuts, almond butter, plain, without salt added
  [170162, "grasas", "Anacardos", 553, 18.2, 30.2, 43.8, 3.3, null, null, []], // Nuts, cashew nuts, raw
  [170184, "grasas", "Pistachos", 560, 20.2, 27.2, 45.3, 10.6, 28.35, "49 pistachos", []], // Nuts, pistachio nuts, raw
  [170581, "grasas", "Avellanas", 628, 15.0, 16.7, 60.8, 9.7, 14, "10 avellanas", []], // Nuts, hazelnuts or filberts
  [170554, "grasas", "Semillas de chía", 486, 16.5, 42.1, 30.7, 34.4, null, null, []], // Seeds, chia seeds, dried
  [169414, "grasas", "Semillas de lino", 534, 18.3, 28.9, 42.2, 27.3, 7, "1 cucharada (molidas)", ["linaza"]], // Seeds, flaxseed
  [170562, "grasas", "Pipas de girasol peladas", 584, 20.8, 20.0, 51.5, 8.6, null, null, ["semillas de girasol"]], // Seeds, sunflower seed kernels, dried
  [169094, "grasas", "Aceitunas negras", 116, 0.8, 6.0, 10.9, 1.6, 4.4, "1 grande", ["olivas"]], // Olives, ripe, canned (small-extra large)
  [170273, "otros", "Chocolate negro (70-85 % de cacao)", 598, 7.8, 45.9, 42.6, 10.9, null, null, []], // Chocolate, dark, 70-85% cacao solids
  [169593, "otros", "Cacao puro en polvo", 228, 19.6, 57.9, 13.7, 37.0, 5.4, "1 cucharada", []], // Cocoa, dry powder, unsweetened
  [169640, "otros", "Miel", 304, 0.3, 82.4, 0.0, 0.2, 21, "1 cucharada", []], // Honey
  [169655, "otros", "Azúcar", 387, 0.0, 100.0, 0.0, 0.0, null, null, []], // Sugars, granulated
  [169641, "otros", "Mermelada", 278, 0.4, 68.9, 0.1, 1.1, 20, "1 cucharada", []], // Jams and preserves
  [168746, "otros", "Cerveza", 43, 0.5, 3.6, 0.0, 0.0, null, null, []], // Alcoholic beverage, beer, regular, all
  [173190, "otros", "Vino tinto", 85, 0.1, 2.6, 0.0, 0.0, 147, "1 copa", []], // Alcoholic beverage, wine, table, red
];
