import { useEffect, useRef, useState } from 'react';
import { createHero } from '../hero/globe';
import './scrollHero.css';

// Scroll-driven intro: title, logo, a rotating world, then Pakistan (Karachi, Lahore, Balochistan).
// `children` (the role based buttons) appear on the last frame.
export default function ScrollHero({ children }) {
  const root = useRef(null);
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    let inst;
    let dead = false;
    fetch('/data/world.json')
      .then((r) => r.json())
      .then((data) => {
        if (!dead && root.current) inst = createHero(root.current, data, { reduced });
      })
      .catch(() => {});
    return () => {
      dead = true;
      if (inst) inst.destroy();
    };
  }, [reduced]);

  function skip(e) {
    e.preventDefault();
    document.getElementById('expos')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  return (
    <section className={'sh' + (reduced ? ' sh-static' : '')} ref={root} aria-label="EventSphere introduction">
      <div className="sh-stage" data-stage>
        <canvas aria-hidden="true" />
        <div className="sh-shade" aria-hidden="true" />

        <div className="sh-layer sh-center" data-range="0,0.17">
          <h1 className="sh-title">EventSphere</h1>
          <p className="sh-tag">Creating Memorable Experiences</p>
          <span className="sh-hint">Scroll to begin</span>
        </div>

        <div className="sh-layer sh-center" data-range="0.14,0.3">
          <img className="sh-logo" src="/logo-mark.png" alt="EventSphere logo" />
          <p className="sh-wordmark">Event<b>Sphere</b></p>
        </div>

        <div className="sh-layer sh-cap" data-range="0.32,0.5">
          <span className="sh-kicker">Worldwide</span>
          <p className="sh-big">Expos around the world</p>
          <p className="sh-sub">Organizers, exhibitors and visitors meeting in one place.</p>
        </div>

        <div className="sh-layer sh-cap" data-range="0.54,0.67">
          <span className="sh-kicker">Next stop</span>
          <p className="sh-big">Pakistan</p>
        </div>

        <div className="sh-layer sh-cap" data-range="0.69,0.79">
          <span className="sh-kicker">Sindh</span>
          <p className="sh-big">Karachi</p>
        </div>

        <div className="sh-layer sh-cap" data-range="0.79,0.89">
          <span className="sh-kicker">Punjab</span>
          <p className="sh-big">Lahore</p>
        </div>

        <div className="sh-layer sh-cap sh-final" data-range="0.9,1.1">
          <span className="sh-kicker">Balochistan</span>
          <p className="sh-big">The expo, run beautifully.</p>
          <p className="sh-sub">Reserve a booth, shape the schedule and meet the right people.</p>
          <div className="sh-cta">{children}</div>
        </div>

        <a className="sh-skip" href="#expos" onClick={skip}>Skip intro</a>
        <div className="sh-progress" aria-hidden="true"><span data-bar /></div>
      </div>
    </section>
  );
}
