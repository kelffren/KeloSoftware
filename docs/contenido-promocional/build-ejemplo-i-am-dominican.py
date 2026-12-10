#!/usr/bin/env python3
"""
Ejemplo reutilizable de build KELO — formato reel 3D tipo Idiomanki.
Método completo: PLAYBOOK-FORMATO-IDIOMANKI-KELO.md (misma carpeta).

Qué hace: compone el video vertical 1080x1920/30FPS fotograma a fotograma
con PIL (logo KELO arriba siempre, subtítulos karaoke palabra por palabra
con cajita azul de selección, chips/etiquetas con pop-in, barra de progreso,
partículas, conclusión y pase de abordar) sobre los clips IA, y codifica
con ffmpeg junto a la voz KELO y la cama musical.

Assets que deben existir junto a este script (no viven en el repo):
  clips/*.mp4                 clips IA generados (uno por metáfora)
  personaje-referencia.webp   imagen de personaje de referencia
  logo-kelo.png               logo KELO Academy (cuadro blanco, K negra)
  voz-kelo-dominican-v1.mp3   voz en off (Voz 1, ver REGLAS-VOZ-KELO.md)
  bed.wav                     cama musical suave
Requiere: Python 3, Pillow, ffmpeg y fuentes Noto Sans.
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import subprocess, math, random, os, glob

BASE=os.path.dirname(os.path.abspath(__file__))  # carpeta del proyecto del video
W,H,FPS=1080,1920,30
TOTAL=52.0
NAVY=(7,17,42); TURQ=(45,212,205); ORANGE=(255,138,45); WHITE=(255,255,255)
RED=(255,82,82); BLUESEL=(37,120,255); INK=(10,18,40); GOLD=(255,196,86)
FONTS={'x':'/usr/share/fonts/truetype/noto/NotoSans-ExtraBold.ttf','b':'/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf','s':'/usr/share/fonts/truetype/noto/NotoSans-SemiBold.ttf'}
_fc={}
def F(size,w='x'):
    k=(int(size),w)
    if k not in _fc: _fc[k]=ImageFont.truetype(FONTS[w],max(8,int(size)))
    return _fc[k]

logo=Image.open(f'{BASE}/logo-kelo.png').convert('RGBA')
logo=logo.resize((470,int(470*logo.height/logo.width)))
char=Image.open(f'{BASE}/personaje-referencia.webp').convert('RGB')

PHRASES=["Si dices I am Dominican Republic,","en inglés acabas de convertirte en un país entero.","Tú no eres la isla.","Eres de la isla.","Y hay dos formas correctas de decirlo.","Primera:","usa from, que significa de, y después el país.","I'm from the Dominican Republic.","Soy de República Dominicana.","Segunda: usa tu nacionalidad, sin from.","I'm Dominican.","Soy dominicano.","Y ojo con este detalle:","en inglés, Dominican, Mexican y Spanish","siempre van con mayúscula.","Lo que nunca debes mezclar es I'm from Dominican.","Eso suena roto.","Recuerda: país con from,","nacionalidad sin from.","¿De dónde eres tú?","Dilo en los comentarios.","Guárdalo, practícalo en voz alta,","y nos vemos en la próxima lección de KELO Academy."]
# tiempos proporcionales anclados a la voz real (49.3s de habla)
_tot=sum(len(p)+4 for p in PHRASES); _t=0.0; PT=[]
for p in PHRASES:
    d=(len(p)+4)/_tot*49.3; PT.append((_t,_t+d,p)); _t+=d
KEYWORDS={'from':ORANGE,'Dominican':TURQ,'Dominican,':TURQ,'Mexican':TURQ,'Spanish':TURQ,'Republic,':ORANGE,'Republic.':ORANGE,'mayúscula.':ORANGE,'país':ORANGE,'nacionalidad':TURQ,'isla.':ORANGE,'KELO':GOLD,'Academy.':GOLD}

def ease(p): p=min(max(p,0),1); return 1-(1-p)**3
def pop(t,at,dur=0.35): return ease((t-at)/dur)

random.seed(11)
PARTS=[(random.random()*W,random.random()*H,random.uniform(2,5),random.uniform(.3,1)) for _ in range(55)]
CONF=[(random.random()*W,random.random()*H,random.choice([ORANGE,TURQ,WHITE,GOLD]),random.uniform(40,110)) for _ in range(80)]

def wrap_words(draw,words,font,maxw):
    lines=[]; cur=[]; curw=0
    for wd in words:
        ww=draw.textlength(wd,font=font); sp=draw.textlength(' ',font=font)
        if cur and curw+sp+ww>maxw: lines.append(cur); cur=[wd]; curw=ww
        else: curw=curw+(sp if cur else 0)+ww; cur.append(wd)
    if cur: lines.append(cur)
    return lines

def karaoke(img,t):
    cur=None
    for s,e,p in PT:
        if s<=t<e: cur=(s,e,p); break
    if not cur: return
    s,e,p=cur; words=p.split()
    # palabra activa proporcional por longitud
    weights=[len(w)+1 for w in words]; tw=sum(weights); acc=0; active=len(words)-1
    prog=(t-s)/max(e-s,0.01)
    for i,wg in enumerate(weights):
        if prog < (acc+wg)/tw: active=i; break
        acc+=wg
    font=F(60); d=ImageDraw.Draw(img,'RGBA')
    lines=wrap_words(d,words,font,920)
    lh=78; y0=300-(len(lines)-1)*lh//2
    # fondo suave tras subtitulos
    d.rounded_rectangle([60,y0-26,W-60,y0+len(lines)*lh+14],radius=30,fill=(4,10,28,150))
    idx=0
    for li,line in enumerate(lines):
        widths=[d.textlength(w,font=font) for w in line]; sp=d.textlength(' ',font=font)
        total=sum(widths)+sp*(len(line)-1); x=(W-total)/2; y=y0+li*lh
        for wi,w in enumerate(line):
            ww=widths[wi]
            if idx==active:
                d.rounded_rectangle([x-10,y-4,x+ww+10,y+70],radius=12,fill=BLUESEL+(235,))
                for hx,hy in [(x-10,y-4),(x+ww+10,y-4),(x-10,y+70),(x+ww+10,y+70)]:
                    d.ellipse([hx-8,hy-8,hx+8,hy+8],fill=WHITE,outline=BLUESEL,width=3)
                col=WHITE
            else:
                col=KEYWORDS.get(w,WHITE)
            # sombra
            d.text((x+3,y+3),w,font=font,fill=(0,0,0,180))
            d.text((x,y),w,font=font,fill=col)
            x+=ww+sp; idx+=1

def chip(img,text,cx,cy,scale=1.0,fg=INK,bg=WHITE,outline=None,fontsize=56,pad=38):
    if scale<=0.05: return
    d=ImageDraw.Draw(img,'RGBA'); font=F(fontsize*scale)
    tw=d.textlength(text,font=font); th=fontsize*scale
    x0,y0=cx-tw/2-pad*scale,cy-th/2-24*scale; x1,y1=cx+tw/2+pad*scale,cy+th/2+24*scale
    d.rounded_rectangle([x0+6,y0+10,x1+6,y1+10],radius=int(30*scale),fill=(0,0,0,110))
    d.rounded_rectangle([x0,y0,x1,y1],radius=int(30*scale),fill=bg+(245,) if len(bg)==3 else bg,
                        outline=(outline+(255,)) if outline else None,width=max(2,int(6*scale)) if outline else 1)
    d.text((cx,cy),text,font=font,fill=fg,anchor='mm')

def header(img,t):
    d=ImageDraw.Draw(img,'RGBA')
    for (x,y,r,sp) in PARTS:
        yy=(y-t*26*sp)%H; xx=x+math.sin(t*0.8+y)*12
        d.ellipse([xx-r,yy-r,xx+r,yy+r],fill=(255,255,255,36))
    lw,lh=logo.size; x=(W-lw)//2; y=54
    d.rounded_rectangle([x-36,y-22,x+lw+36,y+lh+22],radius=36,fill=(4,10,28,215),outline=TURQ+(160,),width=3)
    img.paste(logo,(x,y),logo)
    # progreso
    d.rounded_rectangle([90,214,W-90,226],radius=6,fill=(255,255,255,50))
    p=min(t/TOTAL,1); d.rounded_rectangle([90,214,90+max(16,(W-180)*p),226],radius=6,fill=ORANGE)

def labels(img,t):
    # gancho error
    if 1.2<=t<6.0:
        s=pop(t,1.2); chip(img,'X  I am Dominican Republic',W/2,1520,s,fg=WHITE,bg=(190,30,40),fontsize=54)
    if 8.8<=t<11.5:
        chip(img,'2 formas correctas',W/2,1520,pop(t,8.8),fg=INK,bg=TURQ,fontsize=58)
    if 12.3<=t<15.6:
        chip(img,'from = de',W/2,1520,pop(t,12.3),fg=WHITE,bg=(16,42,84),outline=ORANGE,fontsize=64)
    if 15.6<=t<20.0:
        s=pop(t,15.6); chip(img,"I'm from the",W/2,1440,s,fg=INK,bg=WHITE,outline=ORANGE,fontsize=60)
        chip(img,'Dominican Republic',W/2,1570,s,fg=WHITE,bg=(16,42,84),outline=ORANGE,fontsize=60)
    if 20.0<=t<22.8:
        chip(img,'nacionalidad · sin from',W/2,1520,pop(t,20.0),fg=INK,bg=WHITE,outline=TURQ,fontsize=56)
    if 22.8<=t<25.3:
        chip(img,"I'm Dominican",W/2,1520,pop(t,22.8),fg=INK,bg=TURQ,fontsize=66)
    if 27.0<=t<31.8:
        for i,(lab,at) in enumerate([('Dominican',27.0),('Mexican',28.0),('Spanish',29.0)]):
            if t>=at: chip(img,lab,270+i*270,1240,pop(t,at),fg=INK,bg=WHITE,outline=ORANGE if i==0 else TURQ,fontsize=44,pad=26)
        if t>=29.9: chip(img,'¡Siempre con MAYÚSCULA!',W/2,1520,pop(t,29.9),fg=WHITE,bg=(16,42,84),outline=ORANGE,fontsize=56)
    if 31.8<=t<36.5:
        s=pop(t,31.8); chip(img,"X  I'm from Dominican",W/2,1480,s,fg=WHITE,bg=(190,30,40),fontsize=60)
        d=ImageDraw.Draw(img,'RGBA')
        if s>0.6:
            d.line([(170,1545),(W-170,1415)],fill=RED+(255,),width=16)

def conclusion_frame(t):
    # personaje referencia animada (zoom lento + bob), fondo navy de la propia imagen
    lt=t-36.5; zoom=1.0+0.06*min(lt/6.8,1)
    cw,ch=int(W*zoom),int(H*zoom)
    im=char.resize((cw,ch)); x=(cw-W)//2; y=(ch-H)//2+int(math.sin(t*2)*8)
    img=im.crop((x,max(0,y),x+W,max(0,y)+H)).convert('RGBA')
    d=ImageDraw.Draw(img,'RGBA')
    for (cx,cy,col,sp) in CONF:
        yy=(cy+t*sp)%H; xx=cx+math.sin(t*1.5+cy)*20
        d.ellipse([xx-7,yy-7,xx+7,yy+7],fill=col+(190,))
    return img

def boarding_frame(t):
    img=Image.new('RGBA',(W,H),NAVY+(255,))
    d=ImageDraw.Draw(img,'RGBA')
    for (x,y,r,sp) in PARTS:
        yy=(y-t*26*sp)%H; d.ellipse([x-r,yy-r,x+r,yy+r],fill=(255,255,255,40))
    lt=t-43.3; slide=ease(lt/0.7); cy=int(1150-(1-slide)*700)
    # tarjeta
    x0,y0,x1,y1=80,cy-430,W-80,cy+430
    d.rounded_rectangle([x0+10,y0+16,x1+10,y1+16],radius=44,fill=(0,0,0,140))
    d.rounded_rectangle([x0,y0,x1,y1],radius=44,fill=(248,246,240,255))
    d.rounded_rectangle([x0,y0,x1,y0+150],radius=44,fill=(10,32,72,255))
    d.rectangle([x0,y0+100,x1,y0+150],fill=(10,32,72,255))
    d.text((W/2,y0+76),'KELO ACADEMY',font=F(58),fill=WHITE,anchor='mm')
    d.text((W/2,y0+215),'PASE DE ABORDAR',font=F(40,'b'),fill=(120,130,150),anchor='mm')
    d.text((W/2,y0+320),'DOMINICAN REPUBLIC',font=F(56),fill=INK,anchor='mm')
    # ruta punteada con avion (triangulo)
    ry=y0+430
    for i in range(14):
        xx=170+i*56; d.ellipse([xx-7,ry-7,xx+7,ry+7],fill=TURQ)
    ax=170+ (min(lt/5,1)*728)
    d.polygon([(ax,ry-26),(ax+52,ry),(ax,ry+26),(ax+14,ry)],fill=ORANGE)
    d.text((W/2,y0+540),'NEW YORK',font=F(56),fill=INK,anchor='mm')
    d.line([(x0+50,y0+640),(x1-50,y0+640)],fill=(200,205,215),width=3)
    for i in range(9):
        xx=x0+50+i*((x1-x0-100)//8); d.ellipse([xx-12,y0+640-12,xx+12,y0+640+12],fill=NAVY)
    d.text((W/2,y0+720),'PRÓXIMA LECCIÓN »',font=F(48),fill=(10,32,72),anchor='mm')
    # codigo de barras
    random.seed(5); bx=x0+120
    while bx<x1-140:
        bw=random.choice([6,10,16,24]); d.rectangle([bx,y1-105,bx+bw,y1-45],fill=INK); bx+=bw+random.choice([6,10,14])
    # sello
    st=pop(t,47.0,0.3)
    if st>0.05:
        seal=Image.new('RGBA',(560,190),(0,0,0,0)); sd=ImageDraw.Draw(seal)
        sd.rounded_rectangle([8,8,552,182],radius=26,outline=(22,163,90,255),width=10)
        sd.text((280,95),'COMPLETADA',font=F(62),fill=(22,163,90,255),anchor='mm')
        seal=seal.rotate(10,expand=True,resample=Image.BICUBIC)
        sc=1.6-0.6*st; seal=seal.resize((int(seal.width*sc),int(seal.height*sc)))
        img.alpha_composite(seal,(int(W/2-seal.width/2),int(cy+150-seal.height/2)))
    return img

CLIPS=[(0.0,11.5,sorted(glob.glob(f'{BASE}/clips/media-generation-clip1*.mp4'))[0]),
       (11.5,20.0,sorted(glob.glob(f'{BASE}/clips/media-generation-clip2*.mp4'))[0]),
       (20.0,31.8,sorted(glob.glob(f'{BASE}/clips/media-generation-clip3*.mp4'))[0]),
       (31.8,36.5,sorted(glob.glob(f'{BASE}/clips/media-generation-clip4*.mp4'))[0])]

class ClipReader:
    def __init__(self,path):
        self.p=subprocess.Popen(['ffmpeg','-v','error','-i',path,'-vf',f'scale={W}:{H},fps={FPS}','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
        self.last=None; self.n=W*H*3
    def frame(self):
        data=self.p.stdout.read(self.n)
        if len(data)<self.n:
            return self.last
        self.last=Image.frombytes('RGB',(W,H),data).convert('RGBA')
        return self.last
    def close(self):
        try: self.p.stdout.close(); self.p.terminate()
        except Exception: pass

out=f'{BASE}/kelo-i-am-dominican-formato-idiomanki-v2.mp4'
enc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
    '-i',f'{BASE}/voz-kelo-dominican-v1.mp3','-i',f'{BASE}/bed.wav',
    '-filter_complex','[1:a]adelay=150|150,volume=1.0[voz];[2:a]atrim=0:52,volume=0.22,afade=t=out:st=51.0:d=1.0[bed];[voz][bed]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5,apad=whole_dur=52[a]',
    '-map','0:v','-map','[a]','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-r',str(FPS),
    '-c:a','aac','-b:a','160k','-t',str(TOTAL),out],stdin=subprocess.PIPE)

readers={}
total_frames=int(TOTAL*FPS)
for fi in range(total_frames):
    t=fi/FPS
    if t<36.5:
        seg=[c for c in CLIPS if c[0]<=t<c[1]][0]
        if seg[2] not in readers: readers[seg[2]]=ClipReader(seg[2])
        img=readers[seg[2]].frame().copy()
        labels(img,t)
    elif t<43.3:
        img=conclusion_frame(t)
        if t>=36.5: chip(img,"I'm from the",300,760,pop(t,36.6),fg=INK,bg=WHITE,outline=ORANGE,fontsize=46,pad=26)
        if t>=36.9: chip(img,'Dominican Republic',300,880,pop(t,36.9),fg=WHITE,bg=(16,42,84),outline=ORANGE,fontsize=42,pad=24)
        if t>=38.4: chip(img,"I'm Dominican",780,820,pop(t,38.4),fg=INK,bg=TURQ,fontsize=46,pad=26)
        if 40.1<=t<43.3: chip(img,'¿De dónde eres tú?',W/2,1600,pop(t,40.1),fg=WHITE,bg=(16,42,84),outline=GOLD,fontsize=54)
    else:
        img=boarding_frame(t)
        if t>=43.3: chip(img,'Guárdalo y practícalo en voz alta',W/2,1620,pop(t,43.5),fg=INK,bg=GOLD,fontsize=46)
    header(img,t)
    karaoke(img,t)
    enc.stdin.write(img.convert('RGB').tobytes())
    if fi%300==0: print('frame',fi,round(t,1),flush=True)
enc.stdin.close(); enc.wait()
for r in readers.values(): r.close()
print('DONE',out,os.path.getsize(out))
