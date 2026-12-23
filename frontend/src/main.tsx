import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

try {
  if (localStorage.getItem('risy-theme') === 'dark') {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  } else {
    document.documentElement.style.colorScheme = 'light';
  }
} catch {
  /* private mode */
}

// Buttons carry a small light that follows the cursor (see "Buttons" in index.css).
document.addEventListener('pointermove', (event) => {
  const button = (event.target as Element | null)?.closest?.('.btn-primary, .cta-gradient, .cta-fill, [class^="bg-brand-strong"], [class*=" bg-brand-strong"]') as HTMLElement | null;
  if (!button) return;
  const box = button.getBoundingClientRect();
  button.style.setProperty('--bx', `${event.clientX - box.left}px`);
  button.style.setProperty('--by', `${event.clientY - box.top}px`);
}, { passive: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
