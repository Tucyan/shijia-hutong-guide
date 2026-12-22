import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <div className="preview-stage">
        <div className="phone-frame">
          <App />
        </div>
        <div className="preview-hint">
          React Native Web 实时预览（与 Android 共用 App.tsx / src/，原生能力以真机或模拟器验收为准）
        </div>
      </div>
    </React.StrictMode>,
  );
}
