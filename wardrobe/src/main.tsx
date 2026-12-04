import { createRoot } from 'react-dom/client';
import './ui/tokens.css';
import './ui/styles.css';
import { App } from './ui/App';
import { bootstrap } from './store';

void bootstrap();
createRoot(document.getElementById('root')!).render(<App />);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
