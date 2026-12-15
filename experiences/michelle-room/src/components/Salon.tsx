import {useEffect,useRef,useState} from 'react';
import {souvenir} from '../engine/souvenirs';
import {synthEngine as fx} from '../audio/synthEngine';
import {SOCIAL_LINKS} from '../content/manifest';
import {Vocal} from './Vocal';
import './salon.css';

const items=[
 ['Trofeo','El primer aplauso','En Barcelona, Michelle recibió el premio de simpatía en Miss Trans Star International 2019. ¿Qué vestido elegirías para volver a pisar esa pasarela?','Instagram','Vestir a Michelle'],
 ['Corona','La noche de Italia','En 2024 llegó la corona de Miss T Supranational. Prueba cómo cambia su silueta bajo los focos con otro peinado.','Instagram','Peinar a Michelle'],
 ['Cámara','Una segunda toma','De Nocturnas a Mátame, Michelle ha explorado el cine independiente en Barcelona. Ahora dirige tú la toma y juega con el ritmo.','IMDb','Jugar al ritmo'],
 ['Perú','De Lima a Barcelona','La maleta salió de Lima. Pasó por Uruguay e Italia antes de llegar a Barcelona. En la cocina espera un pequeño homenaje a su ciudad natal.','Instagram','Ir a la cocina'],
 ['Alianzas','Boda de videoclip','Escena de ficción · La cámara se acerca a dos anillos. En lugar de un «sí, quiero», suena el primer acorde. Elige la joya para el plano final.','TikTok','Elegir joyas'],
 ['Perfume','Un último toque','Escena de camerino · Primero rosa, después vainilla. Una nube de perfume se queda en el espejo cuando Michelle cruza el telón.','Instagram','Maquillar a Michelle'],
 ['Cocina','Copa limeña','Reto de postre · Recuerda el orden y monta las cuatro capas.','TikTok','Servir'],
 ['Voz','Prueba de sonido','Sigue las cinco notas antes de salir a escena. Usa auriculares para separar la guía de tu voz.','Amazon Music','Ensayar']
];
const recipe=['Crema','Mango','Fresa','Merengue'];
type Props={initial:number;close:()=>void;action:(n:number)=>void;muted:boolean};
export default function Salon({initial,close,action,muted}:Props){
 const [i,select]=useState(initial),[step,cook]=useState(0),[hint,say]=useState(''),[seen,save]=useState<number[]>(()=>{
 try{const a=JSON.parse(localStorage.getItem('mr-memories-1')||'[]');return Array.isArray(a)?a.filter(x=>Number.isInteger(x)&&x>=0&&x<8):[]}catch{return []}});
 const canvas=useRef<HTMLCanvasElement>(null),modal=useRef<HTMLDialogElement>(null);
 const [label,title,story,platform,cta]=items[i],url=SOCIAL_LINKS.find(x=>x.platform===platform)?.url;
 useEffect(()=>{const d=modal.current!;d.showModal();return ()=>d.close()},[]);
 const viewer=useRef<ReturnType<typeof souvenir>|null>(null);
 useEffect(()=>{
  try{viewer.current=souvenir(canvas.current!)}catch{say('Usa los botones para explorar los recuerdos.')}
  return ()=>{viewer.current?.dispose();viewer.current=null}
 },[]);
 useEffect(()=>viewer.current?.update(i,step),[i,step]);
 function win(){const a=Array.from(new Set([...seen,i]));save(a);try{localStorage.setItem('mr-memories-1',JSON.stringify(a))}catch{}}
 function visit(n:number){select(n);say('');if(n===5)fx.playPerfumeChiff();else if(n===2)fx.playShutter();else fx.playClick()}
 function ingredient(x:string){
  if(x!==recipe[step]){cook(0);say('Se mezclaron las capas. Empieza por la crema.');fx.playClick();return}
  cook(step+1);say(x+' · '+(step+1)+'/4');fx.guide([330,392,494,660][step]);
  if(step===3){win();say('¡Copa lista para el camerino!');fx.playSparkle()}
 }
 return <dialog className="salon" ref={modal} onCancel={close} aria-label="El camerino de Michelle">
 <header><span>MICHELLE RELAYZE · {seen.length}/8</span><button onClick={close}>Volver ×</button></header>
 <main>
 <div className="piece"><canvas ref={canvas} aria-label={label}/><em>Arrastra para girar</em></div>
 <div className="tale"><small>0{i+1} / 08 · {label}</small><h2>{title}</h2><p>{story}</p>
 {i===6?<><p>Crema → Mango → Fresa → Merengue</p>
 {step<4?['Fresa','Merengue','Crema','Mango'].map(x=><button key={x} onClick={()=>ingredient(x)}>{x}</button>):<button onClick={()=>{cook(0);say('')}}>Otra copa</button>}</>:i===7?<Vocal win={win} muted={muted}/>:<button className="primary" onClick={()=>{win();i===3?visit(6):action(i)}}>{cta} →</button>}
 <div role="status">{hint}</div><a href={url} target="_blank" rel="noopener noreferrer">Michelle en {platform} ↗</a></div>
 </main>
 <nav>{items.map(([name],j)=><button key={name} aria-pressed={i===j} onClick={()=>visit(j)}>{seen.includes(j)?'✓ ':''}{name}</button>)}</nav>
 <footer><span>{seen.length===8?'Colección completa': 'Completa actividades y guarda recuerdos'}</span><button className="primary" onClick={()=>action(8)}>Salir al escenario →</button></footer>
 </dialog>
}