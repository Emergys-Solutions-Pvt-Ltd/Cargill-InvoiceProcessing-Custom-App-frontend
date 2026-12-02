import React, { useState } from 'react';
import { Download } from 'lucide-react';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Button from '../components/Button';
import removeMemberIcon from '../assets/icons/confirm-remove-member.svg';
import { Demo, Row } from './playgroundUi';

const DialogsSection = () => {
  const [open, setOpen] = useState('');
  const close = () => setOpen('');

  return (
    <>
      <Demo title="Modal: comfortable (Bulk Upload look), compact 8px radius (Create Invoice look), title only">
        <Row>
          <Button size="xs" onClick={() => setOpen('bulk')}>Bulk Upload modal</Button>
          <Button size="xs" variant="secondary" onClick={() => setOpen('create')}>Create Invoice modal</Button>
          <Button size="xs" variant="secondary" color="neutral" onClick={() => setOpen('plain')}>Title only</Button>
        </Row>
      </Demo>
      <Demo title="ConfirmDialog: with icon (confirm works after a 1 s delay), a failing confirm shows its error inside">
        <Row>
          <Button size="xs" color="danger" onClick={() => setOpen('remove')}>Remove member</Button>
          <Button size="xs" variant="secondary" color="danger" onClick={() => setOpen('fail')}>Delete (fails)</Button>
        </Row>
      </Demo>

      {open === 'bulk' && (
        <Modal
          title="Bulk Upload"
          subtitle="Upload a spreadsheet with one invoice per row."
          width={700}
          onClose={close}
          headerActions={<Button variant="secondary" color="neutral" size="xs" startIcon={<Download />}>Template</Button>}
          footer={(
            <>
              <Button color="neutral" size="sm" onClick={close}>Cancel</Button>
              <Button size="sm" disabled>Upload</Button>
            </>
          )}
        >
          <p className="text-[14px] text-(--text-secondary)">Body content goes here. The header and the footer stay in place when the body scrolls.</p>
        </Modal>
      )}
      {open === 'create' && (
        <Modal
          title="Create Invoice"
          width={580}
          density="compact"
          radius={8}
          onClose={close}
          footer={(
            <>
              <Button color="neutral" size="xs" onClick={close}>Cancel</Button>
              <Button size="xs" onClick={close}>Create</Button>
            </>
          )}
        >
          <p className="text-[14px] text-(--text-secondary)">Compact footer: padding 24 x 16, gap 16, buttons size xs.</p>
        </Modal>
      )}
      {open === 'plain' && (
        <Modal title="Title only" width={420} onClose={close}>
          <p className="text-[14px] text-(--text-secondary)">No subtitle and no footer.</p>
        </Modal>
      )}
      {open === 'remove' && (
        <ConfirmDialog
          title="Remove Member"
          message="Are you sure you want to remove this member from the team?"
          confirmLabel="Remove Member"
          icon={<img src={removeMemberIcon} alt="" />}
          onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1000))}
          onClose={close}
        />
      )}
      {open === 'fail' && (
        <ConfirmDialog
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
