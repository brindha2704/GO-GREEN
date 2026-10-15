import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Bootstrap CSS & JS Bundle (Enables dropdowns, modals, and tooltips)
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// Bootstrap Icons
import 'bootstrap-icons/font/bootstrap-icons.css';

// Global Styles & App
import './index.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
