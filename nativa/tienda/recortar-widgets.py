# (19/12/2026, tienda 1.0.7) Recorta de las hojas de capturas del simulador (rama capturas-widgets) las tarjetas que usa
# pantallas-bloqueo-widgets.mjs. uso: python3 recortar-widgets.py <carpeta de la hoja, p. ej. app-ios-rpe-bloqueado> <salida>
# Cada tarjeta se busca dentro de su zona aproximada (en píxeles de la hoja) y se recorta hasta donde deja de haber fondo.
import sys
import numpy as np
from PIL import Image

hojas, salida = sys.argv[1], sys.argv[2]
ZONAS = [  # (hoja, zona x0, y0, x1, y1, tarjeta)
    ('6-sesion.png', 2330, 135, 3110, 530, 'w-rpe.png'),          # sesión en vivo con RPE (pautado 8)
    ('5-menu-foto.png', 34, 137, 723, 463, 'w-menu-med.png'),     # Menú de hoy mediano, por comer, con la foto
    ('5-menu-foto.png', 34, 515, 361, 838, 'w-menu-peq.png'),     # Menú de hoy pequeño
    ('1-hoy.png', 30, 135, 370, 470, 'w-hoy-peq.png'),            # Hoy pequeño
    ('1-hoy.png', 30, 512, 725, 850, 'w-hoy-med.png'),            # Hoy mediano
]
for hoja, x0, y0, x1, y1, nombre in ZONAS:
    im = Image.open(f'{hojas}/{hoja}').convert('RGBA')
    a = np.array(im).astype(int)
    fondo = a[5, 5, :3]
    d = np.abs(a[y0:y1, x0:x1, :3] - fondo).sum(axis=2) > 18
    ys, xs = np.where(d.any(axis=1))[0], np.where(d.any(axis=0))[0]
    caja = (x0 + xs[0], y0 + ys[0], x0 + xs[-1] + 1, y0 + ys[-1] + 1)
    im.crop(caja).save(f'{salida}/{nombre}')
    print(nombre, caja)
