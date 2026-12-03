import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import App from './App.tsx';
import { UnderConstruction } from './features/construction/UnderConstruction';
import { BETA_BASE } from './data/routes';
import './index.css';

// Web je v rekonstrukci: celý rozpracovaný web běží pod /beta, všude jinde je stránka "Na stránce se pracuje".
// Až bude hotovo: vyrenderovat zase jen <BrowserRouter><App /></BrowserRouter> a BETA_BASE nastavit na ''.
const path = window.location.pathname.toLowerCase();
const isBeta = path === BETA_BASE || path.startsWith(`${BETA_BASE}/`);

if (isBeta) {
  // rozpracovaná verze nepatří do vyhledávačů
  document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow');
} else if (path !== '/') {
  // neznámá adresa (např. stará /weby) -> hlavní stránka
  window.history.replaceState(null, '', '/');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isBeta ? (
      <BrowserRouter basename={BETA_BASE}>
        <App />
      </BrowserRouter>
    ) : (
      <UnderConstruction />
    )}
    <Analytics />
    <SpeedInsights />
  </StrictMode>,
);
