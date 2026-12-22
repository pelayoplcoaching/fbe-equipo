# Que piezas de BodyParts3D entran en la figura y en que grupo. Lee stl-nombres.tsv (id <tab> nombre en ingles, de FMA.csv y
# parts_list_e.txt) y escribe sel.tsv (id <tab> grupo <tab> nombre) y rutas.txt (los STL que hay que tener).
# Los trece grupos son los del mapa muscular de la app (logica/calculos.js, GRUPOS). «n_musculo»: musculos que se ven y no cuentan
# series. «hueso»: los huesos (la mayoria queda tapada y se quita despues).
import re
filas = [l.rstrip('\n').split('\t') for l in open('stl-nombres.tsv')]
G = [('deltoides', r'deltoid'), ('pectoral', r'pectoralis major'), ('biceps', r'biceps brachii|brachialis$|coracobrachialis'), ('triceps', r'triceps brachii|anconeus'),
     ('antebrazo', r'brachioradialis|carpi|digitorum superficialis|digitorum profundus|pollicis longus|^(right|left) extensor digitorum$|extensor digiti minimi|extensor indicis|pronator|supinator|extensor pollicis'),
     ('cuadriceps', r'rectus femoris|vastus'), ('aductores', r'adductor (longus|brevis|magnus|minimus)|gracilis|pectineus'),
     ('abdominales', r'rectus abdominis|external oblique'), ('gluteo', r'gluteus (maximus|medius)'),
     ('isquiotibiales', r'semitendinosus|semimembranosus|biceps femoris'), ('gemelo', r'gastrocnemius|soleus'),
     ('espalda', r'latissimus|trapezius|rhomboid|teres|infraspinatus|supraspinatus'), ('lumbares', r'iliocostalis lumborum|longissimus thoracis|multifidus|quadratus lumborum'),
     ('n_musculo', r'sartorius|tensor fasciae|tibialis anterior|fibularis|extensor digitorum longus|extensor hallucis longus|serratus anterior|sternocleidomastoid|levator scapulae|splenius|semispinalis capitis|masseter|temporalis|platysma|orbicularis|frontalis|zygomaticus|buccinator|digastric|mylohyoid|scalen|extensor digitorum brevis|abductor|flexor digitorum brevis|interosse|lumbrical|opponens|nasalis|mentalis|depressor|levator labii|risorius|occipitalis|auricular|procerus|corrugator')]
NO = r'gyrus|lobule|disk|ligament|cartilage|artery|vein|nerve|joint|capsule|membrane|tendon|retinaculum|periost|marrow|pulp|layer|region|zone|sinus|canal|foramen|cavity|sulcus|nucleus|cortex|lobe'
H = r'skull|cranium|frontal bone|parietal bone|occipital bone|temporal bone|sphenoid|ethmoid|maxilla|mandible|zygomatic bone|nasal bone|lacrimal|vomer|palatine|vertebra|atlas|axis|sacrum|coccyx|rib\b|sternum|manubrium|xiphoid|clavicle|scapula$|humerus|radius|ulna$|scaphoid|lunate|triquetr|pisiform|trapezium|trapezoid|capitate|hamate|metacarpal|phalanx|hip bone|femur|patella|tibia$|fibula$|talus|calcaneus|navicular|cuboid|cuneiform|metatarsal|tooth|incisor|canine|molar'
sel = {}
for i, n in filas:
    if re.search(NO, n, flags=re.I):
        continue
    for g, k in G:
        if re.search(k, n, flags=re.I):
            if g == 'biceps' and 'femoris' in n.lower():
                continue
            sel[i] = (g, n)
            break
for i, n in filas:
    if i in sel or re.search(NO + '|muscle|subscapularis', n, flags=re.I):
        continue
    if re.search(H, n, flags=re.I):
        sel[i] = ('hueso', n)
open('sel.tsv', 'w').write('\n'.join(f'{i}\t{g}\t{n}' for i, (g, n) in sorted(sel.items())))
open('rutas.txt', 'w').write('\n'.join(f'{i}.stl' for i in sorted(sel)) + '\n')
print(len(sel), 'piezas')
