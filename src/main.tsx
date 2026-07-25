import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import Lenis from 'lenis';
import './index.css';
import App from './App.tsx';

// Site-wide smooth scrolling
const lenis = new Lenis({ autoRaf: true });
void lenis;

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
