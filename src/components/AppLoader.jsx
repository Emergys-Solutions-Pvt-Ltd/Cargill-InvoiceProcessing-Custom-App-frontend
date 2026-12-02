import React, { useContext, useEffect, useState } from 'react';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import ringSvg from '../assets/icons/loader-ring.svg';

/*
 * Loader of the design system: Figma "LATAM Invoice Workflow" > Loader (node 10:8243).
 * Colours are the --loader-* tokens of src/index.css; the ring is Figma's SVG (src/assets/icons/loader-ring.svg).
 * To show a page-level loader from anywhere use useLoader() (src/context/LoaderContext.js); this is the visual.
 *
 *   <AppLoader open={saving} />                                        dimmed window and a centred card, as in Figma
 *   <AppLoader variant="inline" message={t('loading', 'Loading...')} /> only the ring (and text), in place: panels, table rows
 *
 * variant  overlay (default) | inline
 * open     default true; false hides it. Mount it conditionally or toggle this.
 * delay    overlay only: ms to wait before it appears (default 200), so quick loads never flash it; 0 = at once.
 *          It disappears immediately when open becomes false.
 * message  text under the ring. Overlay default: "Loading please wait" (translated); inline: no text unless given.
 *          null hides the text (screen readers still hear the default text).
 * Everything else (className, sx, id ...) goes to the outer element.
 *
 * Overlay: covers the whole window above dialogs (z-index 1350, below toasts), stops mouse and touch clicks on the page
 * behind it and is announced politely to screen readers (role="status"). Keyboard focus is not trapped.
 * The ring keeps its own 30 px size and turns once per second (the app's .spin class).
 */

// above MUI dialogs (1300), below the toasts (1400)
const OVERLAY_Z_INDEX = 1350;

const Scrim = styled('div')({
  position: 'fixed',
  inset: 0,
  zIndex: OVERLAY_Z_INDEX,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'var(--loader-scrim)',
});

// Figma: 154 x 103 around 123 x 73.4 of content; the card grows for longer messages
const Card = styled('div')({
  boxSizing: 'border-box',
  minWidth: 154,
  maxWidth: 'calc(100% - 32px)',
  padding: '14.8px 15.5px',
  borderRadius: 8,
  backgroundColor: 'var(--loader-card-bg)',
});

const Content = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 10,
});

// 42.43px = the 30px ring's rotated bounding box in Figma (30 x sqrt 2): the ring sits centred in it
const Ring = styled('span')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 42.426,
  height: 42.426,
});

const Text = styled('p')({
  margin: 0,
  fontSize: 13,
  fontWeight: 400,
  lineHeight: 1.61,
  color: 'var(--loader-text)',
  textAlign: 'center',
  // not 'anywhere': that lets an inline Loader shrink below its text and wrap "Loading..." onto two lines
  overflowWrap: 'break-word',
});

const AppLoader = ({ variant = 'overlay', open = true, delay = 200, message, ...rest }) => {
  const { t } = useContext(LanguageContext);
  const [visible, setVisible] = useState(false);

  // the overlay waits `delay` ms before it appears; closing it hides it at once
  useEffect(() => {
    if (!open || delay <= 0) {
      setVisible(false);
      return undefined;
    }
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [open, delay]);

  const inline = variant === 'inline';
  const defaultText = t('loadingPleaseWait', 'Loading please wait');
  const text = message === undefined ? (inline ? null : defaultText) : message;

  const content = (
    <Content role="status" aria-label={text ? undefined : defaultText} {...(inline ? rest : {})}>
      <Ring>
        <img className="spin" src={ringSvg} alt="" />
      </Ring>
      {text && <Text>{text}</Text>}
    </Content>
  );

  if (inline) return open ? content : null;
  if (!open || (delay > 0 && !visible)) return null;

  return (
    <Scrim {...rest}>
      <Card>{content}</Card>
    </Scrim>
  );
};

export default AppLoader;
