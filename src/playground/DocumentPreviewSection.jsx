import React, { useState } from 'react';
import AppDocumentPreview from '../components/AppDocumentPreview';
import samplePdf from './sample.pdf';
import { Demo } from './playgroundUi';

const NAMES = ['INV-0001.pdf', 'Packing list.pdf', 'CARGILL 28-07.pdf', 'Freight.pdf', 'Customs.pdf', 'Insurance.pdf', 'Quality.pdf', 'Receipt.pdf', 'Annex.pdf'];
const FILES = NAMES.map((fileName, index) => ({ id: index + 1, fileName, url: samplePdf }));

const DocumentPreviewSection = () => {
  const [selected, setSelected] = useState(3);
  const [message, setMessage] = useState('');

  return (
    <>
      <Demo title="Figma size (520 x 728): 9 files, mail, download, expand (opens a tab), paperclip with count, add, close">
        <div className="h-[728px] w-[520px]">
          <AppDocumentPreview
            className="h-full"
            files={FILES}
            selectedId={selected}
            onSelect={setSelected}
            onAddAttachment={() => setMessage('Add Attachment clicked')}
            onClose={() => setMessage('Close clicked')}
            onEmail={() => setMessage('Mail clicked')}
            attachmentCount={2}
            onAttachments={() => setMessage('Paperclip clicked')}
          />
        </div>
        <p className="mt-3 text-[13px] text-(--text-secondary)">Last action: {message || '(none)'}</p>
      </Demo>
      <Demo title="One file, uploading, email disabled, error message (no list, no pill, no chevron)">
        <div className="h-[420px] w-[520px]">
          <AppDocumentPreview
            className="h-full"
            files={[FILES[0]]}
            onAddAttachment={() => {}}
            uploading
            onEmail={() => {}}
            emailDisabled
            error="Only PDF files can be uploaded."
            onClose={() => {}}
          />
        </div>
      </Demo>
      <Demo title="No files, and custom content instead of the PDF frame">
        <div className="flex flex-wrap gap-4">
          <div className="h-[300px] w-[420px]"><AppDocumentPreview className="h-full" files={[]} onAddAttachment={() => {}} onEmail={() => {}} emailDisabled /></div>
          <div className="h-[300px] w-[420px]">
            <AppDocumentPreview className="h-full" files={FILES.slice(0, 2)} selectedId={1} onSelect={() => {}} title="Received email">
              <div className="flex flex-1 items-center justify-center bg-(--field-bg) text-[14px] text-(--text-secondary)">Custom content (children)</div>
            </AppDocumentPreview>
          </div>
        </div>
      </Demo>
    </>
  );
};

export default DocumentPreviewSection;
