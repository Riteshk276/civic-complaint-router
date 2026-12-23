import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { chooseSide, desks, type Side } from '../demo-side';

export const Route = createFileRoute('/')({ component: Entry });

function Entry() {
  const [pickDesk, setPickDesk] = useState(false);
  const navigate = useNavigate();
  function select(side: Side) {
    setPickDesk(false);
    chooseSide(side);
    if (side === 'citizen') void navigate({ to: '/citizen' });
    else void navigate({ to: '/agency/$desk', params: { desk: side } });
  }
  return <section className="stack">
    <div><h1>{pickDesk ? 'Choose an agency desk' : 'Choose a side'}</h1>
      <p>This is a demo with made-up data. There is no real login.</p></div>
    <div className="stack">
      {pickDesk ? <>
        {Object.entries(desks).map(([desk, label]) =>
          <button key={desk} type="button" onClick={() => select(desk as keyof typeof desks)}>{label}</button>)}
        <button type="button" className="quiet" onClick={() => setPickDesk(false)}>Back</button>
      </> : <>
        <button type="button" onClick={() => select('citizen')}>Citizen</button>
        <button type="button" onClick={() => setPickDesk(true)}>Agency</button>
      </>}
    </div>
  </section>;
}
