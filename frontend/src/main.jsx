import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { WebSocketProvider } from './context/WebSocketContext.jsx';
import { SnackbarProvider } from './context/SnackbarContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
        <SnackbarProvider>
            <WebSocketProvider>
                <App />
            </WebSocketProvider>
        </SnackbarProvider>
    </AuthProvider>
  </StrictMode>,
);
