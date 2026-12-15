import numpy as np, soundfile as sf, glob, os
from scipy import signal
SR=44100
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src')
def load(path):
    p=path if os.path.isabs(path) else os.path.join(SRC,path)
    x,sr=sf.read(p,always_2d=True); x=x.mean(1)
    if sr!=SR: x=signal.resample_poly(x,SR,sr)
    return x.astype(np.float64)
def f0(x,fmin=80,fmax=2500,start=0.005,length=0.25):
    a=int(start*SR); seg=x[a:a+int(length*SR)]
    if len(seg)<2048: seg=np.pad(seg,(0,2048-len(seg)))
    seg=seg*np.hanning(len(seg)); n=1<<(len(seg)*4-1).bit_length()
    S=np.abs(np.fft.rfft(seg,n)); fr=np.fft.rfftfreq(n,1/SR)
    m=(fr>=fmin)&(fr<=fmax)
    # harmonic product spectrum
    h=S.copy()
    for k in (2,3):
        d=np.full_like(S,1e-9); sub=S[::k]; d[:len(sub)]=sub; h=h*d
    i=np.argmax(np.where(m,h,0)); 
    # refine with parabolic
    return fr[i], S[i]/ (S.max()+1e-12)

def env(x,hop=0.004):
    h=int(hop*SR); n=len(x)//h
    return np.sqrt(np.mean(x[:n*h].reshape(n,h)**2,1)+1e-12)
def onsets(x,hop=0.004,rise=2.2,mingap=0.09):
    e=env(x,hop); out=[]; last=-1e9
    for i in range(3,len(e)):
        prev=e[max(0,i-8):i-1].max() if i>1 else 1e-9
        if e[i]>0.02*e.max() and e[i]>prev*rise and (i-last)*hop>mingap:
            out.append(i*hop); last=i
    return out
def midi(f): return 69+12*np.log2(f/440.0)
def autocorr_f0(seg,fmin=100,fmax=2000):
    seg=seg-seg.mean(); n=1<<(2*len(seg)-1).bit_length()
    S=np.fft.rfft(seg*np.hanning(len(seg)),n); ac=np.fft.irfft(np.abs(S)**2)[:len(seg)]
    ac/=ac[0]+1e-12; lo=int(SR/fmax); hi=min(int(SR/fmin),len(ac)-1)
    k=lo+np.argmax(ac[lo:hi]); return SR/k, ac[k]
def notes_from(path,tail=0.55):
    x=load(path); ons=onsets(x); res=[]
    for j,t in enumerate(ons):
        end=min(len(x)/SR, t+tail, (ons[j+1]-0.004) if j+1<len(ons) else 9)
        if end-t<0.12: continue
        a=int((t-0.003)*SR); b=int(end*SR); seg=x[max(0,a):b].copy()
        core=x[int((t+0.015)*SR):int((t+0.14)*SR)]
        if len(core)<2048: continue
        fa,ca=autocorr_f0(core,150,1800); fh,_=f0(x,150,1800,start=t+0.015,length=0.12)
        res.append(dict(src=os.path.basename(path)[:-4],t=round(t,3),dur=round(end-t,3),fa=fa,ca=ca,fh=fh,seg=seg))
    return res
