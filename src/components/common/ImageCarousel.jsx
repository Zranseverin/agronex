import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

const controlClass = 'flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

export default function ImageCarousel({ images, children, background = false }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!playing || hovered || focused || images.length < 2) return;
    const timer = window.setInterval(() => setActive(index => (index + 1) % images.length), 4500);
    return () => window.clearInterval(timer);
  }, [playing, hovered, focused, images.length]);

  function goTo(index) {
    setActive((index + images.length) % images.length);
    setPlaying(false);
  }

  return (
    <section aria-label="Cultures de café et de cacao" aria-roledescription="carrousel" className={`relative overflow-hidden ${background ? 'min-h-svh w-full' : 'min-h-80 flex-1 rounded-xl md:min-h-96'}`} onMouseEnter={() => { if (!background) setHovered(true); }} onMouseLeave={() => setHovered(false)} onFocusCapture={() => { if (!background) setFocused(true); }} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className="absolute inset-0 flex transition-transform duration-700 ease-in-out motion-reduce:transition-none" style={{ transform: `translateX(-${active * 100}%)` }}>
        {images.map((image, index) => (
          <div key={image.src} aria-hidden={index !== active} aria-roledescription="diapositive" aria-label={`${index + 1} sur ${images.length}`} className="h-full w-full shrink-0">
            <img src={image.src} alt={background ? '' : image.alt} decoding="async" fetchPriority={index === 0 ? 'high' : 'low'} className={`h-full w-full object-cover ${background ? 'scale-105 blur-[3px]' : ''}`} />
          </div>
        ))}
      </div>
      {background && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/35" />}
      {children}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-t from-black/60 to-transparent px-3 pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <button type="button" className={controlClass} onClick={() => goTo(active - 1)} aria-label="Image précédente"><ChevronLeft aria-hidden="true" size={20} /></button>
        <div className="flex items-center">
          {images.map((image, index) => <button key={image.src} type="button" onClick={() => goTo(index)} aria-label={`Afficher l’image ${index + 1}`} aria-current={active === index ? 'true' : undefined} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"><span className={`h-2 rounded-full ${active === index ? 'w-5 bg-white' : 'w-2 bg-white/60'}`} /></button>)}
        </div>
        <div className="flex gap-2">
          <button type="button" className={controlClass} onClick={() => setPlaying(value => !value)} aria-label={playing ? 'Mettre le défilement en pause' : 'Démarrer le défilement'}>{playing ? <Pause aria-hidden="true" size={18} /> : <Play aria-hidden="true" size={18} />}</button>
          <button type="button" className={controlClass} onClick={() => goTo(active + 1)} aria-label="Image suivante"><ChevronRight aria-hidden="true" size={20} /></button>
        </div>
      </div>
    </section>
  );
}

