import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <p className="eyebrow">Delhi · Demo in planning</p>
      <h1>Civic Complaint Router</h1>
      <p>Follow a civic problem from its first report through agency handovers to a confirmed repair.</p>
      <p>This placeholder uses fictional data. The demo is being planned.</p>
    </main>
  </StrictMode>,
);
