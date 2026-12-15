import { Mic2, ArrowUpRight } from 'lucide-react';
import { SOCIAL_LINKS } from '../content/manifest';

export function ArtistLinks(){
  return <nav aria-label="Música y redes de Michelle" className="flex flex-wrap gap-x-4 text-xs font-semibold text-[#ffe3cb]">
    {['Amazon Music','Instagram','TikTok'].map(platform=>{
      const link=SOCIAL_LINKS.find(item=>item.platform===platform);
      return link && <a key={platform} href={link.url} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-1 min-h-11 hover:underline underline-offset-4">{platform}<ArrowUpRight size={13} aria-hidden /></a>
    })}
  </nav>
}

type Actions={onSalon:()=>void;onStart:()=>void;onDirectMiau:()=>void;onStudio:()=>void};
export function CollectorIntro({onSalon,onStart,onDirectMiau,onStudio}:Actions){
  return <section aria-label="Michelle Relayze" className="session">
    <article>
      <header>
        <img src="./michelle-session.jpg" alt="" />
        <div><small>CANTANTE · BARCELONA</small>
        <h1>Michelle<br/><i>Relayze</i></h1></div>
      </header>
      <p>Antes de salir a escena</p>
      <div className="text-sm leading-relaxed text-[#ffedf5]">Ensaya el ritmo de <i>La Gata Coqueta</i> o <i>I’m the Queen</i> en el estudio y elige tu look para el show.</div>
      <div className="flex gap-2 mt-4">
        <button data-start="true" onClick={onStudio}><Mic2 size={17}/> Ir al estudio</button>
        <button onClick={onSalon}>Camerino 3D</button>
      </div>
      <div className="flex flex-wrap items-center justify-between mt-2"><button className="text-xs underline" onClick={onStart}>Explorar la casa</button><ArtistLinks/><button onClick={onDirectMiau} className="text-xs underline">Miau Events</button></div>
    </article>
  </section>
}