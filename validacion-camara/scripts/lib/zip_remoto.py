#!/usr/bin/env python3
"""Saca unos pocos archivos de un .zip remoto sin bajarlo entero (peticiones HTTP por rangos).
   python3 -I zip_remoto.py <url> <carpeta de destino> <expresión regular de los nombres> [--listar]
Los archivos se guardan con su nombre (sin carpetas) en la carpeta de destino."""
import io, os, re, sys, time, urllib.request, zipfile

class Remoto(io.RawIOBase):
    def __init__(self, url):
        self.url, self.pos = url, 0
        r = urllib.request.urlopen(urllib.request.Request(url, method='HEAD', headers={'User-Agent': 'validacion-interna/1.0'}))
        self.tam = int(r.headers['Content-Length'])
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos
    def seek(self, o, w=0):
        self.pos = o if w == 0 else self.pos + o if w == 1 else self.tam + o
        return self.pos
    def read(self, n=-1):
        if n < 0: n = self.tam - self.pos
        if n == 0 or self.pos >= self.tam: return b''
        for intento in range(4):
            try:
                r = urllib.request.urlopen(urllib.request.Request(self.url, headers={'Range': f'bytes={self.pos}-{min(self.tam, self.pos + n) - 1}', 'User-Agent': 'validacion-interna/1.0'}))
                d = r.read(); self.pos += len(d); return d
            except OSError:
                if intento == 3: raise
                time.sleep(3 * (intento + 1))
    def readinto(self, b):
        d = self.read(len(b)); b[:len(d)] = d; return len(d)

url, destino, patron = sys.argv[1], sys.argv[2], re.compile(sys.argv[3])
z = zipfile.ZipFile(io.BufferedReader(Remoto(url), buffer_size=1 << 20))
os.makedirs(destino, exist_ok=True)
n = 0
for i in z.infolist():
    if i.is_dir() or not patron.search(i.filename): continue
    if '--listar' in sys.argv: print(i.file_size, i.filename); continue
    with open(os.path.join(destino, os.path.basename(i.filename)), 'wb') as f: f.write(z.read(i))
    n += 1
print(f'{n} archivos en {destino}')
