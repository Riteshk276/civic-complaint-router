import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { createContext, useContext, useRef, useState } from 'react';
import { resetVisit } from './backend';
import { RemoteError } from './remote';
import { advanceDay, dateLabel, readDemoDay, resetDemoDay, writeDemoDay } from './demo-date';

const roles = ['Citizen', 'MCD', 'DJB', 'PWD', 'Inspector', 'Public'] as const;
export type Role = typeof roles[number];
type Demo = { role: Role; day: string; resetVersion: number; resetDay: () => void };
const DemoContext = createContext<Demo>({ role: 'Citizen', day: '', resetVersion: 0, resetDay: () => {} });
export const useDemo = () => useContext(DemoContext);

export function Missing() {
  return <section><h1>Page not found</h1><Link to="/">Go to Report</Link></section>;
}

export function Frame() {
  const shared = useRouterState({ select: state => state.location.pathname.startsWith('/shared/') });
  const [role, setRole] = useState<Role>('Citizen');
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
        <Link to="/" className="brand">Civic Complaint Router</Link>
        <div className="demo-row">
          <p className="demo-label">Demo with made-up data</p>
          {!shared && <label className="role-picker">View as<select value={role} onChange={event => setRole(event.target.value as Role)}>
            {roles.map(value => <option key={value}>{value}</option>)}
          </select></label>}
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
    {!shared && <nav aria-label="Main menu" className="bottom-menu"><div>
      <Link to="/" activeOptions={{ exact: true }}>Report</Link>
      <Link to="/projects">Projects</Link>
      <Link to="/agency">Agency desk</Link>
      <Link to="/closures">Closures</Link>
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
            await resetVisit();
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
