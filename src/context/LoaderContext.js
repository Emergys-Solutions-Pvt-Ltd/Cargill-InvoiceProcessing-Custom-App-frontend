import { createContext, useContext } from 'react';

/*
 * Page-level loader for the whole app. <LoaderProvider> (LoaderProvider.jsx, mounted once in App.jsx) fills it.
 *
 *   const loader = useLoader();
 *   const id = loader.show();                       // or loader.show(t('saving', 'Saving...')) for another message
 *   try { await apiClient.post(...); } finally { loader.hide(id); }
 *
 * show() returns an id; the loader stays up while any shown id has not been hidden, so overlapping calls keep it visible
 * until all of them finish. hide(id) twice, or with an unknown id, does nothing. If the work takes less than the Loader's
 * delay (200 ms) the card never appears. The object is stable between renders, so it is safe in effect dependencies.
 * Kept in a .js file apart from the provider so neither file mixes components with non-components (lint).
 */
export const LoaderContext = createContext(null);

export const useLoader = () => {
  const api = useContext(LoaderContext);
  if (!api) throw new Error('useLoader must be used inside <LoaderProvider>');
  return api;
};
