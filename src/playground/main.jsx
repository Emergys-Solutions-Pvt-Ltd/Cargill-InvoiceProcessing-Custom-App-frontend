import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '../index.css';
import StyleProvider from '../theme/StyleProvider.jsx';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider } from '../context/LanguageContext';
import ToastProvider from '../context/ToastProvider';
import LoaderProvider from '../context/LoaderProvider';
import Playground from './Playground.jsx';

/*
 * Entry of the component playground (open /playground.html with `npm run dev`). Developer tool: it is not part of the
 * production build (Vite builds index.html only), makes no API calls and needs no login. The providers are the ones of App.jsx
 * (theme, language, toasts, loader) plus a MemoryRouter so link tabs work without touching the address bar.
 */
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StyleProvider>
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <LoaderProvider>
              <MemoryRouter initialEntries={['/app/GP/invoices']}>
                <Playground />
              </MemoryRouter>
            </LoaderProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </StyleProvider>
  </StrictMode>,
);
