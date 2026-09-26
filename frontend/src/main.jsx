import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './mobile.css';
import { applyFontFamily } from './utils/fontManager.js';
import { applyTheme } from './utils/themeManager.js';

// Apply saved or default font & theme immediately to avoid FOUT/FOIT
try {
  const savedFont = localStorage.getItem('app_font_family') || 'Lexend';
  applyFontFamily(savedFont);
} catch {
  applyFontFamily('Lexend');
}

try {
  const savedTheme = localStorage.getItem('app_theme') || 'light';
  applyTheme(savedTheme);
} catch {
  applyTheme('light');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
