import React, { useCallback, useMemo, useRef, useState } from 'react';
import AppLoader from '../components/AppLoader';
import { LoaderContext } from './LoaderContext';

/*
 * Global page-level loader: mounted once in App.jsx (inside LanguageProvider), used through useLoader().
 * Renders the overlay Loader while at least one show() has not been hidden; the message is the latest show()'s (or the default).
 */
const LoaderProvider = ({ children }) => {
  const [requests, setRequests] = useState([]);
  const nextId = useRef(1);

  const hide = useCallback((id) => {
    setRequests((list) => list.filter((item) => item.id !== id));
  }, []);

  const api = useMemo(() => ({
    show: (message) => {
      const id = nextId.current++;
      setRequests((list) => [...list, { id, message }]);
      return id;
    },
    hide,
  }), [hide]);

  const latest = requests[requests.length - 1];

  return (
    <LoaderContext.Provider value={api}>
      {children}
      <AppLoader open={requests.length > 0} message={latest?.message} />
    </LoaderContext.Provider>
  );
};

export default LoaderProvider;
