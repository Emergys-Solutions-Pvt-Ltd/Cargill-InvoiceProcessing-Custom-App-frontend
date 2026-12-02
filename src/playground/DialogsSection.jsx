import React, { useState } from 'react';
import { Download } from 'lucide-react';
import AppModal from '../components/AppModal';
import AppConfirmDialog from '../components/AppConfirmDialog';
import AppButton from '../components/AppButton';
import removeMemberIcon from '../assets/icons/confirm-remove-member.svg';
import { Demo, Row } from './playgroundUi';

const DialogsSection = () => {
  const [open, setOpen] = useState('');
  const close = () => setOpen('');

  return (
    <>
      <Demo title="Modal: comfortable (Bulk Upload look), compact 8px radius (Create Invoice look), title only">
        <Row>
          <AppButton size="xs" onClick={() => setOpen('bulk')}>Bulk Upload modal</AppButton>
          <AppButton size="xs" variant="secondary" onClick={() => setOpen('create')}>Create Invoice modal</AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" onClick={() => setOpen('plain')}>Title only</AppButton>
        </Row>
      </Demo>
      <Demo title="ConfirmDialog: with icon (confirm works after a 1 s delay), a failing confirm shows its error inside">
        <Row>
          <AppButton size="xs" color="danger" onClick={() => setOpen('remove')}>Remove member</AppButton>
          <AppButton size="xs" variant="secondary" color="danger" onClick={() => setOpen('fail')}>Delete (fails)</AppButton>
        </Row>
      </Demo>

      {open === 'bulk' && (
        <AppModal
          title="Bulk Upload"
          subtitle="Upload a spreadsheet with one invoice per row."
          width={700}
          onClose={close}
          headerActions={<AppButton variant="secondary" color="neutral" size="xs" startIcon={<Download />}>Template</AppButton>}
          footer={(
            <>
              <AppButton color="neutral" size="sm" onClick={close}>Cancel</AppButton>
              <AppButton size="sm" disabled>Upload</AppButton>
            </>
          )}
        >
          <p className="text-[14px] text-(--text-secondary)">Body content goes here. The header and the footer stay in place when the body scrolls.</p>
        </AppModal>
      )}
      {open === 'create' && (
        <AppModal
          title="Create Invoice"
          width={580}
          density="compact"
          radius={8}
          onClose={close}
          footer={(
            <>
              <AppButton color="neutral" size="xs" onClick={close}>Cancel</AppButton>
              <AppButton size="xs" onClick={close}>Create</AppButton>
            </>
          )}
        >
          <p className="text-[14px] text-(--text-secondary)">Compact footer: padding 24 x 16, gap 16, buttons size xs.</p>
        </AppModal>
      )}
      {open === 'plain' && (
        <AppModal title="Title only" width={420} onClose={close}>
          <p className="text-[14px] text-(--text-secondary)">No subtitle and no footer.</p>
        </AppModal>
      )}
      {open === 'remove' && (
        <AppConfirmDialog
          title="Remove Member"
          message="Are you sure you want to remove this member from the team?"
          confirmLabel="Remove Member"
          icon={<img src={removeMemberIcon} alt="" />}
          onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1000))}
          onClose={close}
        />
      )}
      {open === 'fail' && (
        <AppConfirmDialog
          title="Delete"
          message="This action cannot be undone."
          onConfirm={async () => { await new Promise((resolve) => setTimeout(resolve, 600)); throw new Error('The server refused the request.'); }}
          onClose={close}
        />
      )}
    </>
  );
};

export default DialogsSection;
