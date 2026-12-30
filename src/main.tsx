import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const fontHref =
  'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap';
const fontLink = document.createElement('link');
fontLink.rel = 'stylesheet';
fontLink.href = fontHref;
document.head.appendChild(fontLink);

createRoot(document.getElementById('root')!).render(<App />);
