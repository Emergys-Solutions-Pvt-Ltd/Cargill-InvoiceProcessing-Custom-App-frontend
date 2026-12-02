import React, { useContext, useId, useState } from 'react';
import Alert from '@mui/material/Alert';
import { styled } from '@mui/material/styles';
import AppButton from './AppButton';
import AppModal, { AppModalBody } from './AppModal';
import { LanguageContext } from '../context/LanguageContext';

/*
 * Confirmation dialog: Figma "LATAM Invoice Workflow" > Delete dialog (nodes 10:12300 / 10:12301), on top of Modal.
 * Colours are the --confirm-* tokens of src/index.css. `onConfirm` may be async; an error it throws (axios error or Error)
 * is shown inside the dialog instead of closing it, and while it runs the dialog cannot be closed.
 *
 *   <AppConfirmDialog title={t('removeMember', 'Remove Member')} message={t('confirmRemoveMembers', '...')}
 *     confirmLabel={t('removeMember')} icon={<img src={removeMemberIcon} alt="" />} onConfirm={remove} onClose={close} />
 *
 * title, message  centred text
 * confirmLabel    text of the red button (default "Delete")
 * icon            optional element shown in a light-red circle above the title (none if omitted). Figma's remove-member glyph is
 *                 src/assets/icons/confirm-remove-member.svg (36 px, import it as an <img>); lucide icons are sized to 36 px.
 * Red only (no other tone), 343 px wide, backdrop black 25 %.
 */

const IconCircle = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 82,
  height: 82,
  borderRadius: 41,
  backgroundColor: 'var(--confirm-icon-bg)',
  // lucide icons (svg) are sized here; the Figma SVG keeps its own 36 px
  '& > svg': { width: 36, height: 36 },
});

const Title = styled('h2')({
  margin: 0,
  fontSize: 18,
  fontWeight: 500,
  lineHeight: 1.5,
  color: 'var(--confirm-text)',
  textAlign: 'center',
  overflowWrap: 'break-word',
});

const Message = styled('p')({
  margin: 0,
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 1.5,
  color: 'var(--confirm-text)',
  textAlign: 'center',
  overflowWrap: 'break-word',
});

const BACKDROP_PROPS = { backdrop: { sx: { backgroundColor: 'var(--confirm-scrim)' } } };
const noop = () => {};

const AppConfirmDialog = ({ title, message, confirmLabel, icon, onConfirm, onClose }) => {
  const { t } = useContext(LanguageContext);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId();
  const messageId = useId();

  const handleConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      width={343}
      radius={8}
      onClose={busy ? noop : onClose}
      slotProps={BACKDROP_PROPS}
      aria-labelledby={titleId}
      aria-describedby={messageId}
    >
      <AppModalBody className="flex flex-col items-center gap-7">
        {icon && <IconCircle>{icon}</IconCircle>}
        <div className="flex w-full flex-col items-center gap-2">
          <Title id={titleId}>{title}</Title>
          <Message id={messageId}>{message}</Message>
        </div>
        {error && (
          <Alert severity="error" className="w-full">
            {error}
          </Alert>
        )}
        <div className="flex items-center justify-center gap-4">
          <AppButton variant="secondary" color="neutral" size="xs" onClick={onClose} disabled={busy}>
            {t('cancel', 'Cancel')}
          </AppButton>
          <AppButton color="danger" size="xs" onClick={handleConfirm} disabled={busy}>
            {busy ? t('working', 'Working...') : confirmLabel || t('delete', 'Delete')}
          </AppButton>
        </div>
      </AppModalBody>
    </AppModal>
  );
};

export default AppConfirmDialog;
