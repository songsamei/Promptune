import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import './index.css';
import { GoogleOAuthProvider } from '@react-oauth/google'; // 구글 로그인 기능 가져옴

createRoot(document.getElementById('root')).render(
  <GoogleOAuthProvider clientId={
    import.meta.env.VITE_GOOGLE_CLIENT_ID
  }>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </GoogleOAuthProvider>
);
