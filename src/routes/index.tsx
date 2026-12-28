import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { chooseSide, desks, type Side } from '../demo-side';

export const Route = createFileRoute('/')({ component: Entry });

function Entry() {
  const [pickDesk, setPickDesk] = useState(false);
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const changed = useRef(false);
  useEffect(() => {
    if (changed.current) heading.current?.focus();
  }, [pickDesk]);
  function showDesks(show: boolean) {
    changed.current = true;
    setPickDesk(show);
  }
  function select(side: Side) {
    setPickDesk(false);
    chooseSide(side);
    if (side === 'citizen') void navigate({ to: '/citizen' });
    else void navigate({ to: '/agency/$desk', params: { desk: side } });
  }
  return <section className="stack entry-page">
    <header className="entry-intro">
      <h1 ref={heading} tabIndex={-1}>{pickDesk ? 'Choose an agency desk' : 'Choose a side'}</h1>
      <p>{pickDesk ? 'Follow a street repair from the first report to the final check.' : 'Describe a street problem in Delhi and CitySetu works out whether MCD, DJB or PWD should handle it. Follow the repair until you confirm it is fixed.'}</p>
      <p className="small muted">This is a demo with made-up data. There is no real login. It is not a government service.</p>
    </header>
    {pickDesk ? <>
      <div className="entry-options">{Object.entries(desks).map(([desk, label]) =>
        <button key={desk} type="button" className="quiet" onClick={() => select(desk as keyof typeof desks)}>{label}</button>)}
      </div>
      <div className="actions"><button type="button" className="quiet" onClick={() => showDesks(false)}>Back</button></div>
    </> : <div className="entry-options">
      <div className="card stack">
        <h2>Report a problem</h2>
        <p>Describe what happened and see who’s working on it.</p>
        <button type="button" onClick={() => select('citizen')}>Citizen</button>
      </div>
      <div className="card stack">
        <h2>Work on a repair</h2>
        <p>Open a desk to see jobs, record proof or check a repair.</p>
        <button type="button" className="quiet" onClick={() => showDesks(true)}>Agency</button>
      </div>
    </div>}
  </section>;
}
