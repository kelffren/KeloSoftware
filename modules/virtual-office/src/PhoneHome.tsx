import { useEffect,useState,type ReactNode } from 'react';
import { MessageCircle, Calendar, Pencil, Users, Video, Wifi, BatteryFull, Signal, ChevronLeft, Globe, RadioTower, Sparkles } from 'lucide-react';
import './phone-home.css';

/** La oficina publicada y Academy son carpetas hermanas. Compartimos el PNG
 * del sitio tanto en la cuadrícula como en el dock, sin duplicarlo en Vite.
 * El botón aporta el nombre y el marco determina el tamaño del retrato. */
function AcademyIcon() {
  const src = new URL('../academy/icons/avatar-192.png', window.location.href).href;
  return <img alt="" src={src} style={{ width: '100%', height: '100%', borderRadius: 'inherit' }} />;
}

export function PhoneHome({app,onHome,onChat,onCalendar,onBoard,onInvite,onBrowser,onRadio,onMeeting,onAI,onAcademy,unread,online,children}:{app:string;onHome:()=>void;onChat:()=>void;onCalendar:()=>void;onBoard:()=>void;onInvite:()=>void;onBrowser?:()=>void;onRadio?:()=>void;onMeeting?:()=>void;onAI?:()=>void;onAcademy?:()=>void;unread:number;online:boolean;children:ReactNode}){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(timer);},[]);
 const apps=[...(onAcademy?[{name:'Academia',Icon:AcademyIcon,color:'green',action:onAcademy}]:[]),...(onAI?[{name:'KELO AI',Icon:Sparkles,color:'purple',action:onAI}]:[]),{name:'Mensajes',Icon:MessageCircle,color:'green',action:onChat,badge:unread},{name:'Agenda',Icon:Calendar,color:'white',action:onCalendar},{name:'Pizarra',Icon:Pencil,color:'orange',action:onBoard},{name:'Equipo',Icon:Users,color:'blue',action:onInvite},...(onBrowser?[{name:'Navegador',Icon:Globe,color:'blue',action:onBrowser}]:[]),...(onRadio?[{name:'Radio',Icon:RadioTower,color:'orange',action:onRadio}]:[]),...(onMeeting?[{name:'Reunión',Icon:Video,color:'purple',action:onMeeting}]:[])];
 return <div className="kp-device"><div className="kp-screen"><div className="kp-status"><b>{now.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</b><span className="kp-island"/><span><Signal size={12}/><Wifi size={13} style={{opacity:online?1:.35}}/><BatteryFull size={18}/></span></div>
 {app==='home'?<><div className="kp-welcome"><span>KELO BUSINESS OS</span><h2>Tu oficina.</h2><p>{now.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'})}</p></div><div className="kp-apps">{apps.map(a=><button type="button" key={a.name} onClick={a.action}><span className={'kp-icon '+a.color}><a.Icon size={27} strokeWidth={1.8}/>{'badge' in a&&!!a.badge&&<i>{Math.min(a.badge,99)}</i>}</span><span>{a.name}</span></button>)}</div><div className="kp-dock">{apps.slice(0,4).map(a=><button type="button" key={a.name} aria-label={a.name} onClick={a.action}><span className={'kp-icon '+a.color}><a.Icon size={25}/></span></button>)}</div></>:<><div className="kp-appbar"><button type="button" onClick={onHome}><ChevronLeft size={18}/> Inicio</button><b>{app==='chat'?'Mensajes':'Agenda'}</b></div><div className="kp-content">{children}</div></>}
 <button type="button" className="kp-home" aria-label="Volver al inicio" onClick={onHome}><span/></button></div></div>;
}
