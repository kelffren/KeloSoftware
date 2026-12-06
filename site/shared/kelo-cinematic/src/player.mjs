// Reusable cinematic player: DOM actions, canvas visual, browser audio. No provider, analytics or global loop.
import {createSceneSession,activation} from './engine.mjs';
import {neuralAnimation} from './neural-animation.mjs';
import {svgIcon} from '../../kelo-assets/src/icons.js';
import {playSound} from '../../kelo-visual/src/audio.js';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn,cls='cin-action')=>{const b=node('button',text,cls);b.type='button';b.onclick=fn;return b;};
export function mountCinema(parent,{scenes,onComplete,onExit,muted=()=>false}){
  const session=createSceneSession(scenes), root=node('section',null,'cin-player');
  let raf=0, paused=matchMedia('(prefers-reduced-motion: reduce)').matches, silent=muted(), disposed=false;
  let pending=false, completed=false;
  const play=id=>{if(!silent&&!disposed)playSound('kelo.sfx.'+id,{volume:.35});};
  const stop=()=>{disposed=true;cancelAnimationFrame(raf);};
  const leave=()=>{stop();onExit();};
  parent.append(root);
  function render(){
    cancelAnimationFrame(raf);
    const s=session.snapshot();root.replaceChildren();pending=false;
    const header=node('div',null,'cin-header');
    const muteButton=button(silent?'Activar sonido':'Silenciar',()=>{silent=!silent;muteButton.textContent=silent?'Activar sonido':'Silenciar'},'cin-small');
    const motionButton=button(paused?'Animar':'Pausar',()=>{paused=!paused;motionButton.textContent=paused?'Animar':'Pausar';cancelAnimationFrame(raf);if(!s.complete)draw(performance.now())},'cin-small');
    const exit=button('Salir / lectura',leave,'cin-small');const arrow=node('img');arrow.src=new URL('./assets/dropdown.svg',import.meta.url).href;arrow.alt='';exit.append(arrow);header.append(node('span','KELO / LAB 01'),muteButton,motionButton,exit);root.append(header);
    const progress=node('div',null,'cin-progress');progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','Escenas completadas');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(s.total));progress.setAttribute('aria-valuenow',String(s.index));
    for(let i=0;i<s.total;i++){const dot=node('i');dot.className=i<s.index?'done':i===s.index?'active':'';progress.append(dot)}root.append(progress);
    if(s.complete){
      const done=node('div',null,'cin-finish');done.append(svgIcon('trophy',{size:64}),node('h1','Misión completada'),node('p','Ya distingues IA estrecha, reglas y redes neuronales.'),button('Volver a la lección',leave));root.append(done);
      if(!completed){completed=true;play('finish');onComplete();}return;
    }
    const scene=s.scene, art=node('div',null,'cin-art');art.dataset.scene=scene.id;
    const canvas=node('canvas');canvas.width=640;canvas.height=350;canvas.setAttribute('aria-hidden','true');art.append(canvas,node('span','SISTEMA / '+String(s.index+1).padStart(2,'0'),'cin-hud'));
    root.append(art,node('p','MISIÓN '+(s.index+1)+' / '+s.total,'cin-kicker'),node('h1',scene.title),node('p',scene.caption,'cin-caption'),node('h2',scene.prompt,'cin-prompt'));
    const feedback=node('p',null,'cin-feedback');feedback.setAttribute('role','status');const controls=node('div',null,'cin-controls');root.append(controls,feedback);
    let level=25;const ctx=canvas.getContext('2d'), start=performance.now(), visualState={};
    // Bounded drawing: keep the upstream network demo local, and render other scenes with original geometric art.
    function draw(now){
      if(disposed||!root.isConnected)return;
      const t=paused?2:(now-start)/1000, W=canvas.width,H=canvas.height;
      if(ctx){
      ctx.clearRect(0,0,W,H);
      if(scene.id==='train'){ctx.save();neuralAnimation.draw(ctx,W,H,paused?6:1+t%10,visualState);ctx.restore();}
      else{
        const g=ctx.createRadialGradient(W/2,H*.48,10,W/2,H*.48,320);g.addColorStop(0,'#123857');g.addColorStop(1,'#060c1d');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
        for(let i=0;i<48;i++){const x=(i*79+t*(paused?0:8))%W,y=(i*47)%H;ctx.fillStyle=i%4?'#255679':'#73ebff';ctx.fillRect(x,y,2,2);}
        if(scene.id==='narrow'||scene.id==='rule'){
          // Original radar scene: car, road markings and obstacle. The decision is in the DOM.
          ctx.fillStyle='#111f35';ctx.fillRect(140,0,360,H);ctx.setLineDash([22,20]);ctx.strokeStyle='#4d7493';ctx.lineWidth=3;
          ctx.beginPath();ctx.moveTo(320,(t*25)%42-42);ctx.lineTo(320,H);ctx.stroke();ctx.setLineDash([]);
          ctx.fillStyle='#52d5f9';ctx.beginPath();ctx.roundRect(270,205,100,110,18);ctx.fill();ctx.fillStyle='#12364b';ctx.fillRect(282,225,76,30);
          ctx.fillStyle='#fbac72';ctx.beginPath();ctx.roundRect(290,43,60,38,8);ctx.fill();
          ctx.strokeStyle='#65e8ff';for(let i=0;i<4;i++){ctx.globalAlpha=.65-i*.12;ctx.beginPath();ctx.arc(320,210,45+i*42,Math.PI*1.2,Math.PI*1.8);ctx.stroke();}ctx.globalAlpha=1;
        }else{
        const cx=W/2,cy=H/2; ctx.strokeStyle='#38bdf8';ctx.lineWidth=2;
        for(let i=0;i<3;i++){ctx.globalAlpha=.35+i*.17;ctx.beginPath();ctx.ellipse(cx,cy,60+i*40,60+i*28,t*.11+i*.6,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
        const points=[[150,100],[150,250],[320,175],[490,100],[490,250]];
        for(const [x,y] of points){ctx.strokeStyle='#2f9ac9';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle='#66e4ff';ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();}
        const r=scene.kind==='slider'?15+activation(level)*58:35+Math.sin(t*2)*5;ctx.shadowColor='#26d3ff';ctx.shadowBlur=24;ctx.fillStyle='#79f4ff';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
        }
      }}
      if(!paused)raf=requestAnimationFrame(draw);
    }
    function act(v){if(pending)return;const result=session.act(v);if(!result.passed){feedback.textContent='Prueba otra opción. '+scene.caption;play('wrong');return;}
      pending=true;play('correct');feedback.textContent=scene.feedback;for(const b of controls.querySelectorAll('button,input'))b.disabled=true;
      const next=button(result.complete?'Ver resultado':'Siguiente escena',()=>render());const badge=node('img');badge.src=new URL('./assets/checkmark.svg',import.meta.url).href;badge.alt='';next.prepend(badge);controls.append(next);next.focus();}
    if(scene.kind==='slider'){
      const slider=node('input');slider.type='range';slider.min='0';slider.max='100';slider.value=String(level);slider.setAttribute('aria-label','Entrada de neurona');
      const output=node('output','Entrada 25 % · salida '+Math.round(activation(level)*100)+' %');slider.oninput=()=>{level=Number(slider.value);output.textContent='Entrada '+level+' % · salida '+Math.round(activation(level)*100)+' %';if(paused)draw(performance.now());};
      controls.append(slider,output,button('Comprobar señal',()=>act(level)));
    }else scene.options.forEach((o,i)=>controls.append(button(o,()=>act(i))));
    draw(performance.now());
  }
  render();return stop;
}
