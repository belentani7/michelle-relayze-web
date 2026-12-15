import {useEffect,useRef,useState} from 'react';
import {synthEngine} from '../audio/synthEngine';

export function pitch(a:Float32Array,rate:number){
 let energy=0;
 for(const x of a)energy+=x*x;
 if(energy/a.length<.00008)return 0;
 let prev=0,best=0,lag=0;
 for(let d=Math.floor(rate/850);d<Math.min(a.length/2,rate/78);d++){
  let v=0,total=0;
  for(let i=0;i<a.length/2;i+=2){v+=a[i]*a[i+d];total+=a[i]**2+a[i+d]**2}
  const score=2*v/(total||1);
  if(prev>.88&&score<prev)return rate/(d-1);
  if(score>best){best=score;lag=d}
  prev=score
 }
 return best>.78?rate/lag:0
}

export function Vocal({win,muted}:{win:()=>void;muted:boolean}){
 const [status,set]=useState(''),[active,run]=useState(false),[step,next]=useState(0);
 const stop=useRef(()=>{}),generation=useRef(0);
 const notes=[261.63,329.63,392,329.63,261.63];
 useEffect(()=>()=>{generation.current++;stop.current()},[]);
 async function begin(){
  const id=++generation.current;run(true);next(0);set('Esperando permiso…');
  let stream:MediaStream|undefined,timer=0;
  const ctx=new AudioContext();
  stop.current=()=>{clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());if(ctx.state!=="closed")void ctx.close()};
  try{
   await ctx.resume();if(id!==generation.current)return;
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(id!==generation.current){stream.getTracks().forEach(t=>t.stop());return}
   const node=ctx.createAnalyser();node.fftSize=2048;ctx.createMediaStreamSource(stream).connect(node);
   const data=new Float32Array(2048);let pos=0,hold=0;
   timer=window.setInterval(()=>{
    node.getFloatTimeDomainData(data);
    const f=pitch(data,ctx.sampleRate);
    const delta=12*Math.log2(f/notes[pos]),diff=delta-12*Math.round(delta/12);
    hold=f&&Math.abs(diff)<.55?hold+1:0;
    set(!f?'Sostén una vocal':Math.round(f)+' Hz · '+(hold?'¡Ahí! '+hold+'/4':diff<0?'Sube un poco':'Baja un poco'));
    if(hold>=4){hold=0;next(++pos);if(pos===notes.length){stop.current();run(false);set('¡Frase completa!');win();synthEngine.playSparkle()}}
   },90)
  }catch{if(id===generation.current){stop.current();run(false);set('Micrófono no disponible. Puedes practicar con la guía.')}} 
 }
 return <div><p>Do · Mi · Sol · Mi · Do — canta en cualquier octava. El micrófono se analiza aquí, sin guardar ni enviar audio.</p>
 <strong>{['Do','Mi','Sol','Mi','Do','✓'][step]} · {status}</strong>
 <div><button disabled={muted} onClick={()=>synthEngine.guide(notes[step]||notes[0])}>{muted?'Sonido desactivado':'Oír nota'}</button>
 <button onClick={()=>{if(active){generation.current++;stop.current();run(false);set('Ensayo detenido')}else void begin()}}>{active?'Detener micrófono':'Cantar con micrófono'}</button></div></div>
}