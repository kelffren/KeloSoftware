#!/usr/bin/env python3
# Concatena todos los efectos (leídos de los .ogg ya codificados) en un mp3 de muestra, con pausa breve entre ellos.
import sys, os, json, subprocess, numpy as np, soundfile as sf
d = sys.argv[1]; out = sys.argv[2]; gap = 0.7
man = json.load(open(os.path.join(d, 'manifest.json')))['events']
order = ['press','release','tap','select','deselect','tokenPlace','tokenRemove','clickNav','tab','modalOpen','modalClose','pop','locked','xp','check','matchOk',
         'correct_0','correct_1','correct_2','correct_3','correct_4','wrong','heartLost','noHearts','streak','star_1','star_2','star_3','gem','coin','chestShake','unlock','offer',
         'finish','levelUp','chestOpen','dailyStreak','goalReached','onboardingDone']
assert set(order) == set(man), set(order) ^ set(man)
buf = []; t = 0.0; lines = []
for n in order:
    subprocess.run(['ffmpeg','-v','error','-y','-i',os.path.join(d,n+'.ogg'),'-ar','44100','-ac','2','/tmp/_p.wav'],check=True)
    x, sr = sf.read('/tmp/_p.wav'); buf += [x, np.zeros((int(gap*sr), 2))]
    lines.append(f'{int(t//60)}:{t%60:05.2f}  {n}'); t += len(x)/sr + gap
sf.write('/tmp/_all.wav', np.concatenate(buf), 44100)
subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/_all.wav','-c:a','libmp3lame','-b:a','128k',out],check=True)
open(os.path.splitext(out)[0]+'.txt','w').write('\n'.join(lines)+'\n')
print(len(order),'sonidos', round(t,1),'s ->', out)
