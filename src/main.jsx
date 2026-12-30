import './common/utils/buttonLoading.js';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeProvider.jsx';
import { AuthProvider } from './modules/auth/AuthContext.jsx';
import { AdminAuthProvider } from './modules/auth/AdminAuthContext.jsx';
import { Toaster } from './common/components/Toaster.jsx';
import './index.css';
import './responsive.css';
import './premium-ui.css';

import { captureResetToken } from './modules/auth/useResetToken.js';
import { purgeLocalData } from './modules/auth/session.js';
import { loadBootstrap } from './common/api/client.js';

captureResetToken();
purgeLocalData();
loadBootstrap();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AdminAuthProvider>
            <App />
            <Toaster />
          </AdminAuthProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
import './common/components/page-hero.css';
import './unified-website.css';
import './unified-training.css';
import './unified-admin.css';
import './loading-ui.css';
