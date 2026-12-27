import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { createContext, useContext, useRef, useState } from 'react';
import { chooseSide, desks, isDesk } from './demo-side';
import { resetVisit } from './backend';
import { RemoteError } from './remote';
import logo from './assets/citysetu.jpg';
import { readDemoDay, resetDemoDay } from './demo-date';

type Demo = { day: string; resetVersion: number; resetDay: () => void };
const DemoContext = createContext<Demo>({ day: '', resetVersion: 0, resetDay: () => {} });
export const useDemo = () => useContext(DemoContext);

export function Missing() {
  return <section className="card stack page-state">
    <h1>Page not found</h1><p>Go back to the demo to choose a side.</p>
    <div className="actions"><Link className="button" to="/">Go to CitySetu</Link></div>
  </section>;
}

export function Frame() {
  const path = useRouterState({ select: state => state.location.pathname });
  const citizen = path === '/citizen' || path.startsWith('/citizen/');
  const segment = path.split('/')[2];
  const desk = path.startsWith('/agency/') && segment && isDesk(segment) ? segment : null;
  const [day, setDay] = useState(readDemoDay);
  const [resetVersion, setResetVersion] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<unknown>();
  const resetDay = () => setDay(resetDemoDay());
  const afterReset = () => {
    sessionStorage.removeItem('citysetu-report-draft');
    resetDay();
    setResetVersion(value => value + 1);
    setResetError(undefined);
    dialog.current?.close();
  };
  const dialog = useRef<HTMLDialogElement>(null);
  return <DemoContext.Provider value={{ day, resetVersion, resetDay }}>
    <a href="#main" className="skip-link">Skip to content</a>
    <header className="frame-header">
      <div className="frame-inner">
        <Link to="/" className="brand"><img src={logo} width="1280" height="426" alt="CitySetu" /></Link>
        <div className="demo-row">
          <p className="demo-label">Demo with made-up data</p>
          {(citizen || desk) && <Link to="/" onClick={() => chooseSide(null)}>Switch side</Link>}
        </div>

      </div>
    </header>
    <div className={citizen || desk ? 'workspace with-menu' : 'workspace'}>
      {(citizen || desk) && <nav aria-label="Main menu" className="main-menu">
        <p className="menu-role">{desk ? desks[desk] + ' desk' : 'Citizen'}</p>
        <div>
          {desk ? <Link to="/agency/$desk" params={{ desk }}>My desk</Link> : <>
            <Link to="/citizen" activeOptions={{ exact: true }}>Report</Link>
            <Link to="/citizen/reports">My reports</Link>
          </>}
        </div>
      </nav>}
      <main id="main" tabIndex={-1}>
        <Outlet key={resetVersion} />
        {(path === '/' || path === '/citizen/reports' || (desk && path === '/agency/' + desk)) &&
          <footer className="demo-footer">
            <button type="button" className="reset-demo-link" onClick={() => dialog.current?.showModal()}>Reset demo</button>
          </footer>}
      </main>
    </div>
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
