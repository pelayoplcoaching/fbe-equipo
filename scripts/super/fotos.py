# Recorta las fotos de Open Food Facts (CC BY-SA 3.0) a cuadrados de 168 px para «El súper»: web/super/<código>.webp.
# Las recoge GitHub (rama gimnasios, scripts/gimnasios/recoger-fotos-super.py) y las deja en la rama gimnasios-datos, en super/.
#   git archive origin/gimnasios-datos super | tar -x -C <carpeta>; python3 -I scripts/super/fotos.py <carpeta>/super/ web/super
# Los recortes (R) van por orden de la lista y están mirados uno a uno: si cambia elegidos.txt, hay que volver a mirarlos.
import json,os,sys
from PIL import Image,ImageOps,ImageFilter,ImageChops,ImageCms
D=sys.argv[1]; SAL=sys.argv[2]; os.makedirs(SAL,exist_ok=True)
s=json.load(open('web/src/datos/super.json')); xs=[r for k in s['supers'] for r in k['xs']]
OSCURA={4}   # (se aclara, para que se lea)
# recorte (izquierda, arriba, derecha, abajo) en fracciones, para dejar solo el producto
R={4:(0,.17,1,.74),1:(.1,0,.85,.75),2:(0,.03,1,.98),5:(.22,.12,.88,.92),9:(0,.2,1,.86),10:(0,.12,1,.85),13:(.05,.02,1,.95),14:(0,.24,1,.68),17:(0,.12,1,.72),18:(0,.3,1,.85),
 28:(0,.0,.55,1),32:(0,.24,1,.68),33:(.1,0,.85,.85),35:(.05,.05,1,.85),39:(0,.05,1,.97),42:(0,.05,1,.88),46:(0,.15,1,.95),47:(0,.1,1,.9),48:(.25,.15,.8,.97),50:(.05,.1,1,.95),59:(0,.22,1,.8),
 54:(.05,.1,.98,.98),57:(.02,0,1,1),64:(.05,.25,1,.75),65:(0,.05,1,.95),71:(0,.2,1,.62),84:(0,.1,1,.95),95:(.1,.25,.85,.78),105:(0,.2,1,.92),107:(0,.15,1,.95),113:(.05,.2,.92,.95),
 117:(0,.12,1,.78),119:None,120:(0,.27,1,.95),122:(0,.12,1,.78),123:(0,.12,1,.85),124:(0,.02,1,1),131:(0,0,1,1),132:(0,.05,1,.97),138:(0,.2,1,.95),140:(0,.2,.92,.85),45:(0,.02,1,.98)}
sin=[]
for i,r in enumerate(xs,1):
    c=str(r[8]); p=D+'fotos/'+c+'.jpg'
    if not os.path.exists(p): sin.append(c); continue
    im=Image.open(p); icc=im.info.get('icc_profile'); im=ImageOps.exif_transpose(im)
    if icc:
        import io
        try: im=ImageCms.profileToProfile(im.convert('RGB'),ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'))
        except Exception as e: print(c,e)
    im=im.convert('RGB'); W,H=im.size
    if i in OSCURA: im=ImageOps.autocontrast(im,cutoff=2).point(lambda v:int(255*(v/255)**.6))
    if R.get(i): a,b,d,e=R[i]; im=im.crop((int(a*W),int(b*H),int(d*W),int(e*H)))
    else:   # el blanco que sobra alrededor
        dif=ImageChops.difference(im,Image.new('RGB',im.size,(255,255,255))).convert('L').point(lambda v:255 if v>18 else 0).filter(ImageFilter.MedianFilter(5)); bb=dif.getbbox()
        esq=[im.getpixel(q) for q in ((2,2),(im.width-3,2),(2,im.height-3),(im.width-3,im.height-3))]
        if bb and sum(min(q)>235 for q in esq)>=3: im=im.crop(bb); blanco=True
        else: blanco=False
        if blanco:
            l=int(max(im.size)*1.1); f=Image.new('RGB',(l,l),(255,255,255)); f.paste(im,((l-im.width)//2,(l-im.height)//2)); im=f
    w,h=im.size; q=w/h
    if .62<=q<=1.6 or i in R: im=ImageOps.fit(im,(168,168),Image.LANCZOS,centering=(.5,.45))
    else:   # muy alta o muy ancha: entera, sobre ella misma desenfocada
        f=ImageOps.fit(im,(168,168),Image.LANCZOS).filter(ImageFilter.GaussianBlur(14)); m=ImageOps.contain(im,(168,168),Image.LANCZOS); f.paste(m,((168-m.width)//2,(168-m.height)//2)); im=f
    im.save(f'{SAL}/{c}.webp',quality=78,method=6)
print(len(xs),'filas; sin foto:',sin)
