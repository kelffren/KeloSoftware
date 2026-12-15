import sys, os, subprocess, numpy as np, soundfile as sf
sys.path.insert(0,'.')
from lib import SR, f0, midi
from PIL import Image
d=sys.argv[1] if len(sys.argv)>1 else '/tmp/sfxtest'
def dec(p):
    subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-ar','44100','-ac','1','/tmp/_c.wav'],check=True); return sf.read('/tmp/_c.wav')[0]
NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
def nm(m): m=round(m); return NN[m%12]+str(m//12-1)
for i in range(5):
    x=dec(f'{d}/correct_{i}.ogg'); out=[]
    for t in (0.0,0.062,0.124):
        fr,_=f0(x,200,3500,start=t+0.01,length=0.05); out.append(nm(midi(fr)))
    print('correct',i,out, 'peak',round(float(np.abs(x).max()),2))
for n in ('star_1','star_2','star_3','xp','gem'):
    x=dec(f'{d}/{n}.ogg'); fr,_=f0(x,200,3500,start=0.01,length=0.1); print(n,nm(midi(fr)))
# espectrograma
def spec(n,w=900,h=260):
    x=dec(f'{d}/{n}.ogg'); N=1024;H=256
    fr=np.array([np.abs(np.fft.rfft(x[i:i+N]*np.hanning(N))) for i in range(0,max(1,len(x)-N),H)]).T
    fr=20*np.log10(fr+1e-6); fr=np.clip((fr+90)/60,0,1)[:300][::-1]
    im=Image.fromarray((fr*255).astype(np.uint8)).resize((w,h)); return im
ims=[spec(n) for n in ('correct_4','finish','chestOpen','wrong')]
W=Image.new('L',(900,260*4)); [W.paste(im,(0,260*i)) for i,im in enumerate(ims)]; W.save('/tmp/spec.png')
