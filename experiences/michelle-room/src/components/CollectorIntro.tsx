import { ArrowUpRight, Crown, KeyRound } from 'lucide-react';

interface CollectorIntroProps {
  onStart: () => void;
  onDirectMiau: () => void;
}

export function CollectorIntro({ onStart, onDirectMiau }: CollectorIntroProps) {
  return (
    <section className="queen-intro fixed inset-0 z-30" aria-labelledby="room-title">
      <div className="collection-signature"><Crown size={22} strokeWidth={1.4} aria-hidden />
        <span>Queenhouse</span><span className="edition">Colección 2026</span>
      </div>
      <div className="collection-copy">
        <h1 id="room-title" className="font-display">Michelle’s <em>Room</em></h1>
        <p className="collection-subtitle font-editorial">Get Ready for the Crown</p>
        <p className="collection-summary">
          Entra en el camerino de Michelle Relayze. Elige su look, descubre su música y prepárala para la pasarela. Experiencia artística de ficción con audio sintetizado.
        </p>
        <div className="collection-actions">
          <button type="button" data-start="true" onClick={onStart}>
            <KeyRound size={18} aria-hidden /> Abrir la vitrina
          </button>
          <button type="button" onClick={onDirectMiau}>
            Miau Events <ArrowUpRight size={17} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
