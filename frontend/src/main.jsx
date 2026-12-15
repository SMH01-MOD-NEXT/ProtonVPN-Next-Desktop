import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/600.css'
import '@fontsource/roboto/700.css'
import './theme/typography.css'
import './theme/liquidGlass.css'
import App from './App.jsx'
import { API_TOKEN } from './utils/Api';
import * as Sentry from "@sentry/electron/renderer";

Sentry.init({
  dsn: "https://0646aa17da012266be0906b7de849477@o4511097624199168.ingest.de.sentry.io/4511723927044176",
  // Same release name as the main process (electron/main.js).
  release: `pvpn-next-desktop@${__APP_VERSION__}`,
  beforeSend(event) {
    // Scrub PII from renderer events (fetch headers, console logs)
    if (event.request && event.request.headers) {
      const headers = event.request.headers;
      if (headers['Authorization']) headers['Authorization'] = '[REDACTED]';
      if (headers['x-pm-uid']) headers['x-pm-uid'] = '[REDACTED]';
    }
    return event;
  }
});

// Expose triggerCaptcha globally for DevTools
window.triggerCaptcha = () => {
  fetch('http://127.0.0.1:34115/api/trigger-captcha', { method: 'POST', headers: { 'Authorization': 'Bearer ' + API_TOKEN } })
    .then(res => res.json())
    .then(data => console.log('Captcha triggered:', data))
    .catch(err => console.error('Failed to trigger captcha:', err));
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
