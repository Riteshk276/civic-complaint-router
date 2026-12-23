import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { createContext, useContext, useRef, useState } from 'react';
import { chooseSide, desks, isDesk } from './demo-side';
import { resetVisit } from './backend';
import { RemoteError } from './remote';
import { advanceDay, dateLabel, readDemoDay, resetDemoDay, writeDemoDay } from './demo-date';

export type Role = 'Citizen' | typeof desks[keyof typeof desks];
type Demo = { role: Role; day: string; resetVersion: number; resetDay: () => void };
const DemoContext = createContext<Demo>({ role: 'Citizen', day: '', resetVersion: 0, resetDay: () => {} });
export const useDemo = () => useContext(DemoContext);

export function Missing() {
  return <section><h1>Page not found</h1><Link to="/">Go to CitySetu</Link></section>;
}

export function Frame() {
  const path = useRouterState({ select: state => state.location.pathname });
  const shared = path.startsWith('/shared/');
  const citizen = path === '/citizen' || path.startsWith('/citizen/');
  const segment = path.split('/')[2];
  const desk = path.startsWith('/agency/') && segment && isDesk(segment) ? segment : null;
  const role = desk ? desks[desk] : 'Citizen';
  const [day, setDay] = useState(readDemoDay);
  const [resetVersion, setResetVersion] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<unknown>();
  const resetDay = () => setDay(resetDemoDay());
  const afterReset = () => {
    resetDay();
    setResetVersion(value => value + 1);
    setResetError(undefined);
    dialog.current?.close();
  };
  const dialog = useRef<HTMLDialogElement>(null);
  return <DemoContext.Provider value={{ role, day, resetVersion, resetDay }}>
    <header className="frame-header">
      <div className="frame-inner">
        <Link to="/" className="brand">CitySetu</Link>
        <div className="demo-row">
          <p className="demo-label">Demo with made-up data</p>
          {(citizen || desk) && <Link to="/" onClick={() => chooseSide(null)}>Switch side</Link>}
        </div>
        {!shared ? <details className="demo-settings">
          <summary>Demo settings</summary>
          <div className="demo-tools">
            <label>Demo date <span>{dateLabel(day)}</span><input aria-label="Demo date" type="date" min={day} value={day} onChange={event => {
              const next = advanceDay(day, event.target.value);
              writeDemoDay(next);
              setDay(next);
            }} /></label>
            <button type="button" className="quiet" onClick={() => dialog.current?.showModal()}>Reset demo</button>
          </div>
          <p className="muted small">Shared links use the real date in Delhi.</p>
        </details> : <p className="muted small">Shared links use the real date in Delhi.</p>}
      </div>
    </header>
    <main id="main"><Outlet key={resetVersion} /></main>
    {(citizen || desk) && <nav aria-label="Main menu" className="bottom-menu"><div>
      {desk ? <>
        <Link to="/agency/$desk" params={{ desk }} activeOptions={{ exact: true }}>Desk</Link>
        <Link to="/agency/$desk/closures" params={{ desk }}>Closures</Link>
      </> : <>
        <Link to="/citizen" activeOptions={{ exact: true }}>Report</Link>
        <Link to="/citizen/reports">My reports</Link>
        <Link to="/citizen/closures">Closures</Link>
      </>}
    </div></nav>}
    <dialog ref={dialog} aria-labelledby="reset-title" onCancel={event => { if (resetting) event.preventDefault(); }}>
      <h2 id="reset-title">Reset this demo?</h2>
      <p>This clears your demo reports, photos and changes, then restores the eight samples.</p>
      <RemoteError error={resetError} onFresh={afterReset} />
      <div className="actions">
        <button type="button" className="quiet" disabled={resetting} onClick={() => {
          setResetError(undefined);
          dialog.current?.close();
        }} autoFocus>Cancel</button>
        <button type="button" disabled={resetting} onClick={async () => {
          setResetting(true);
          setResetError(undefined);
          try {
            await resetVisit(Boolean(citizen || desk));
            afterReset();
          } catch (error) {
            setResetError(error);
          } finally {
            setResetting(false);
          }
        }}>{resetting ? 'Resetting…' : 'Reset demo'}</button>
      </div>
    </dialog>
  </DemoContext.Provider>;
}
