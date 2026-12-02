import React, { useCallback, useMemo, useRef, useState } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Slide from '@mui/material/Slide';
import AppToast from '../components/AppToast';
import { ToastContext } from './ToastContext';

/*
 * Global toasts: mounted once in App.jsx (inside LanguageProvider), used through useToast().
 * Top centre of the window, stacked downwards in the order they were shown. Each toast slides down from the top edge (0.3 s),
 * stays fully visible for 2.5 s (every type), then slides back up (0.3 s); the X closes it earlier, the same way.
 * MUI Snackbar runs the timer: it pauses while the toast is hovered or has keyboard focus, and restarts (for half the time)
 * when that ends. With "reduce motion" set in the system, toasts appear and disappear without sliding.
 */
const SLIDE_MS = 300;
const VISIBLE_MS = 2500;
// the Snackbar timer starts when the toast opens, i.e. while it is still sliding in
const AUTO_HIDE_MS = VISIBLE_MS + SLIDE_MS;

// outside clicks must not close a toast
const CLICK_AWAY = { mouseEvent: false, touchEvent: false };

// each Snackbar is position: fixed by default: make it a normal block so toasts stack inside the region below
const SNACKBAR_SX = { position: 'static' };

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  // closing only flips `open`: the toast leaves the list when its slide-out has finished (remove)
  const dismiss = useCallback((id) => {
    setToasts((list) => list.map((item) => (item.id === id ? { ...item, open: false } : item)));
  }, []);

  const remove = useCallback((id) => {
    setToasts((list) => list.filter((item) => item.id !== id));
  }, []);

  const api = useMemo(() => {
    const show = (type) => (message) => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, type, message, open: true, slide: !prefersReducedMotion() }]);
      return id;
    };
    return { success: show('success'), info: show('info'), warning: show('warning'), error: show('danger'), dismiss };
  }, [dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed top-6 left-1/2 z-1400 flex -translate-x-1/2 flex-col items-center gap-3">
        {toasts.map(({ id, type, message, open, slide }) => (
          <Snackbar
            key={id}
            open={open}
            autoHideDuration={AUTO_HIDE_MS}
            // only the timer closes it from here: Escape (also used by dialogs) and outside clicks are ignored
            onClose={(_event, reason) => {
              if (reason === 'timeout') dismiss(id);
            }}
            slots={{ transition: Slide }}
            transitionDuration={slide ? SLIDE_MS : 0}
            slotProps={{
              clickAwayListener: CLICK_AWAY,
              // "down" = it comes in from the top edge moving down and leaves the same way back up
              transition: { direction: 'down', onExited: () => remove(id) },
            }}
            sx={SNACKBAR_SX}
          >
            <AppToast type={type} onClose={() => dismiss(id)}>{message}</AppToast>
          </Snackbar>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export default ToastProvider;
