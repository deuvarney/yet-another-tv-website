import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// import App from './App.tsx'
import App from './uiComponents/AppContainer';
import {store} from './store/configureStore';
import {Provider} from 'react-redux';
import { initI18n } from './i18n';

// createRoot(document.getElementById('root')!).render(
//   <StrictMode>
//     <App />
//   </StrictMode>,
// )


// The language (and its messages, for anything but English) is ready before the first paint, so the page never flashes in English first
initI18n().then(() => {
    const root = createRoot(document.getElementById('root')!);
    root.render(
      <StrictMode>
        <Provider store={store}>
            <App />
        </Provider>
      </StrictMode>
    );
});
