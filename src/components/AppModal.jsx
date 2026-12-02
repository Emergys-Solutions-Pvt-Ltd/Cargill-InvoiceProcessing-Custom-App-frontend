import React, { createContext, useContext, useId, useMemo } from 'react';
import Dialog from '@mui/material/Dialog';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import closeSvg from '../assets/icons/modal-close.svg';

/*
 * Modal of the design system: Figma "LATAM Invoice Workflow" > Modal (nodes 1:4249 Create Invoice, 1:2422 Bulk Upload).
 * An MUI Dialog (focus trap, Escape, backdrop, aria wiring) with three zones: header, body, footer.
 * Colours are the --modal-* tokens of src/index.css.
 *
 * Simple use: give any of title / subtitle / headerActions / footer; children are the body.
 *
 *   <AppModal title={t('bulkUpload', 'Bulk Upload')} subtitle={t('bulkHint', '...')} width={700} onClose={close}
 *     headerActions={<AppButton variant="secondary" color="neutral" size="xs" startIcon={<Download />}>Template</AppButton>}
 *     footer={<>
 *       <AppButton color="neutral" size="sm" onClick={close}>{t('cancel', 'Cancel')}</AppButton>
 *       <AppButton size="sm" disabled={!ready} onClick={upload}>{t('upload', 'Upload')}</AppButton>
 *     </>}>
 *     ...body...
 *   </AppModal>
 *
 * Custom layout: give none of those four props and compose the parts by hand (children are then rendered as they are):
 *
 *   <AppModal width={640} onClose={close}>
 *     <AppModalHeader title="..." />
 *     <AppModalBody>...</AppModalBody>
 *     <AppModalFooter>...</AppModalFooter>
 *   </AppModal>
 *
 * open                 default true (callers can keep mounting it conditionally)
 * onClose              (event, reason) with reason 'closeButton' | 'backdropClick' | 'escapeKeyDown'
 * width                px, default 480; the modal shrinks on small screens
 * density              'comfortable' (default, the Bulk Upload look: footer padding 24, gap 12) | 'compact' (the Create Invoice
 *                      look: footer padding 24 x 16, gap 16). Size the footer Buttons to match: 'sm' (14 px) / 'xs' (12 px).
 * radius               corner radius in px, default 12 (Bulk Upload; Create Invoice draws 8)
 * closeOnBackdrop / closeOnEscape   both default true; false turns that way of closing off (the X and your buttons still work)
 * Everything else (id, className, keepMounted, transitionDuration, aria-labelledby ...) goes to the MUI Dialog. slotProps are merged:
 * e.g. slotProps={{ backdrop: { sx: {...} } }} restyles the backdrop; the panel's own styling (width, radius, border) always stays.
 *
 * Tall content: header and footer stay in place and only the body scrolls.
 * The body is a plain padded block (Figma's 20 px gap between several body children is not applied, so existing
 * callers' content keeps its spacing); add your own spacing between blocks.
 * AppModalHeader also takes title / subtitle / actions / closeIcon (false hides the X); AppModalFooter and AppModalBody take children.
 */

const ModalContext = createContext({ titleId: undefined, subtitleId: undefined, onClose: undefined, density: 'comfortable' });

// style-only props must not reach the DOM element
const STYLE_PROPS = new Set(['hasSubtitle', 'density', 'ownerState', 'theme', 'sx', 'as']);
const keepProp = (prop) => !STYLE_PROPS.has(prop);

// Figma: 24px around a title; the header with a subtitle is drawn 78px tall (16.5px above and below its 45px of text)
const HeaderRoot = styled('div', { shouldForwardProp: keepProp })(({ hasSubtitle }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 20,
  flexShrink: 0,
  padding: hasSubtitle ? '16.5px 24px' : 24,
  borderBottom: '1px solid var(--modal-border)',
}));

const HeaderMain = styled('div')({
  display: 'flex',
  flex: '1 1 0',
  minWidth: 0,
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 20,
});

const HeaderText = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
});

const Title = styled('h2')({
  margin: 0,
  fontSize: 18,
  fontWeight: 600,
  lineHeight: 1.5,
  color: 'var(--modal-title)',
  overflowWrap: 'anywhere',
});

const Subtitle = styled('p')({
  margin: 0,
  fontSize: 12,
  fontWeight: 400,
  lineHeight: '16px',
  color: 'var(--modal-subtitle)',
});

const HeaderActions = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexShrink: 0,
});

// 20px icon in a 28px hit area; the negative margin keeps the icon where Figma draws it
const CloseButton = styled(ButtonBase)({
  flexShrink: 0,
  width: 28,
  height: 28,
  margin: -4,
  borderRadius: 4,
  '&.Mui-focusVisible': { outline: '2px solid var(--modal-title)' },
  '& img': { display: 'block', width: 20, height: 20 },
});

const BodyRoot = styled('div')({
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  padding: 24,
});

const FooterRoot = styled('div', { shouldForwardProp: keepProp })(({ density }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  flexShrink: 0,
  gap: density === 'compact' ? 16 : 12,
  padding: density === 'compact' ? '16px 24px' : 24,
  borderTop: '1px solid var(--modal-border)',
}));

export const AppModalHeader = ({ title, subtitle, actions, closeIcon = true, ...rest }) => {
  const { t } = useContext(LanguageContext);
  const { titleId, subtitleId, onClose } = useContext(ModalContext);

  return (
    <HeaderRoot hasSubtitle={!!subtitle} {...rest}>
      <HeaderMain>
        <HeaderText>
          <Title id={titleId}>{title}</Title>
          {subtitle && <Subtitle id={subtitleId}>{subtitle}</Subtitle>}
        </HeaderText>
        {actions && <HeaderActions>{actions}</HeaderActions>}
      </HeaderMain>
      {closeIcon && onClose && (
        <CloseButton aria-label={t('close', 'Close')} onClick={(event) => onClose(event, 'closeButton')}>
          <img src={closeSvg} alt="" />
        </CloseButton>
      )}
    </HeaderRoot>
  );
};

export const AppModalBody = ({ children, ...rest }) => <BodyRoot {...rest}>{children}</BodyRoot>;

export const AppModalFooter = ({ children, ...rest }) => {
  const { density } = useContext(ModalContext);
  return <FooterRoot density={density} {...rest}>{children}</FooterRoot>;
};

const paperSx = (width, radius) => ({
  width: '100%',
  maxWidth: width,
  m: 2,
  maxHeight: 'calc(100% - 32px)',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  // strings: a number in sx would be multiplied by the MUI theme's shape.borderRadius
  borderRadius: `${radius}px`,
  // Figma draws the 1px border inside the frame (459px tall, border included); an inward outline takes no layout space
  outline: '1px solid var(--modal-border)',
  outlineOffset: -1,
  backgroundColor: 'var(--modal-bg)',
  backgroundImage: 'none',
  boxShadow: 'none',
});

const AppModal = ({
  open = true,
  onClose,
  title,
  subtitle,
  headerActions,
  footer,
  width = 480,
  density = 'comfortable',
  radius = 12,
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
  slotProps,
  ...rest
}) => {
  const titleId = useId();
  const subtitleId = useId();
  const simple = [title, subtitle, headerActions, footer].some((part) => part !== undefined);

  const context = useMemo(() => ({ titleId, subtitleId, onClose, density }), [titleId, subtitleId, onClose, density]);

  const handleClose = (event, reason) => {
    if (reason === 'backdropClick' && !closeOnBackdrop) return;
    if (reason === 'escapeKeyDown' && !closeOnEscape) return;
    onClose?.(event, reason);
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth={false}
      scroll="paper"
      aria-labelledby={titleId}
      aria-describedby={simple && subtitle ? subtitleId : undefined}
      slotProps={{ ...slotProps, paper: { ...slotProps?.paper, sx: paperSx(width, radius) } }}
      {...rest}
    >
      <ModalContext.Provider value={context}>
        {simple ? (
          <>
            <AppModalHeader title={title} subtitle={subtitle} actions={headerActions} />
            <AppModalBody>{children}</AppModalBody>
            {footer && <AppModalFooter>{footer}</AppModalFooter>}
          </>
        ) : (
          children
        )}
      </ModalContext.Provider>
    </Dialog>
  );
};

export default AppModal;
