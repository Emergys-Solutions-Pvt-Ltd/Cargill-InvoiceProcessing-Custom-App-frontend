import React, { useContext, useId } from 'react';
import Select from '@mui/material/Select';
import InputBase from '@mui/material/InputBase';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import AppButton from './AppButton';
import { MENU_PROPS, MenuOption } from './dropdownParts';
import uploadIcon from '../assets/icons/document/document-upload.svg';
import closeIcon from '../assets/icons/document/document-close.svg';
import fileIcon from '../assets/icons/document/document-file.svg';
import chevronIcon from '../assets/icons/document/document-chevron.svg';
import mailIcon from '../assets/icons/document/document-mail.svg';
import downloadIcon from '../assets/icons/document/document-download.svg';
import expandIcon from '../assets/icons/document/document-expand.svg';
import paperclipIcon from '../assets/icons/document/document-paperclip.svg';

/*
 * Document preview panel of the design system: Figma "LATAM Invoice Workflow" > Document Preview (node 10:11074).
 * Colours are the --docpreview-* / --field-* tokens of src/index.css; the icons are the Figma SVGs in src/assets/icons/document.
 * Built on MUI Select (file list), ButtonBase and the shared Button; the file itself is shown in the browser's PDF viewer (an iframe).
 * Controlled and free of API calls: the page uploads, loads and opens the email (Invoice Details keeps using InvoicePdfViewer until it is migrated).
 *
 *   <AppDocumentPreview
 *     files={invoice.attachments} selectedId={selectedId} onSelect={setSelectedId}
 *     onAddAttachment={() => fileInput.current?.click()} uploading={uploading}
 *     onEmail={() => setEmailOpen(true)} emailDisabled={!invoice.sourceEmail}
 *     attachmentCount={emailFiles.length} onAttachments={showEmailFiles}
 *     onClose={() => setPreviewOpen(false)} error={uploadError} />
 *
 * files            [{ id, fileName, url }]  (same shape as invoice.attachments; url = the signed same-origin file URL)
 * selectedId       id of the file shown; the first file when missing or unknown
 * onSelect         (id) => void; the selector opens a list when there is more than one file (one file: no list, no "n of N" pill)
 * onAddAttachment  shows the "Add Attachment" button; uploading disables it
 * onClose          shows the close X
 * onEmail          shows the mail button; emailDisabled greys it (an invoice that did not arrive by email)
 * onExpand         (file) => void for the expand button; default opens the file in a new tab (noopener)
 * attachmentCount  shows the paperclip button with this number (e.g. the files that came inside the source email); onAttachments (the click) is required to enable it
 * error            message under the toolbar (role="alert")
 * title            default "Document Preview" (shown in capitals, as Figma)
 * emptyMessage     text when there are no files
 * children         shown in the place of the PDF frame (for example an email preview)
 * Download is a link to the file with the `download` attribute. Everything else (className, id ...) goes to the panel.
 * Hover, focus rings, disabled looks, the single-file selector and the empty state are derived (not drawn in Figma).
 * The 10px pill text is Roboto in Figma (the rest is Inter): Inter is used.
 */

const FRAME_PARAMS = '#toolbar=1&navpanes=1&view=FitH';

const Panel = styled('section')({
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  minHeight: 0,
  // the 1px border sits inside the Figma frame: 16px of padding drawn = 15px + border
  padding: 15,
  border: '1px solid var(--docpreview-border)',
  borderRadius: 12,
  backgroundColor: '#ffffff',
  fontFamily: 'inherit',
  overflow: 'hidden',
});

// on a narrow panel the actions drop under the title instead of squeezing it
const Header = styled('div')({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 24px' });

const Title = styled('span')({
  flex: '1 1 150px',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: 14,
  fontWeight: 600,
  lineHeight: 1.5,
  textTransform: 'uppercase',
  color: 'var(--docpreview-title)',
});

const HeaderActions = styled('div')({ display: 'flex', alignItems: 'center', gap: 24 });

// 16px cross in a 24px hit area; the negative margin keeps the cross where Figma draws it
const CloseButton = styled(ButtonBase)({
  flexShrink: 0,
  width: 24,
  height: 24,
  margin: -4,
  borderRadius: 4,
  '&:hover': { backgroundColor: 'var(--menu-hover-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: -1 },
  '& img': { display: 'block', width: 16, height: 16 },
});

const Controls = styled('div')({ display: 'flex', flexDirection: 'column', gap: 8 });

// the action buttons wrap under the file selector when it would get narrower than 200px (Figma 488px panel: selector 280px, one row)
const Row = styled('div')({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, width: '100%' });

// the file selector: grey fill, 8px radius, 34px; the chevron is MUI's select icon, placed by us
const FileField = styled(InputBase, { shouldForwardProp: (prop) => prop !== 'notched' })({
  flex: '1 1 200px',
  minWidth: 0,
  boxSizing: 'border-box',
  height: 34,
  padding: '0 11px',
  border: '1px solid var(--field-border)',
  borderRadius: 8,
  backgroundColor: 'var(--docpreview-select-bg)',
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 1.25,
  color: 'var(--field-text)',
  cursor: 'pointer',
  '&:hover': { borderColor: 'var(--field-placeholder)' },
  '&.Mui-focused': { borderColor: 'var(--field-focus)', boxShadow: '0 0 0 1px var(--field-focus)' },
  '&.Mui-disabled': { cursor: 'not-allowed', color: 'var(--field-placeholder)' },
  '& .MuiInputBase-input.Mui-disabled': { cursor: 'not-allowed', WebkitTextFillColor: 'var(--field-placeholder)' },
  '& .MuiInputBase-input.MuiSelect-select': {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    boxSizing: 'border-box',
    height: 'auto',
    minHeight: 0,
    padding: 0,
    lineHeight: 'inherit',
    overflow: 'hidden',
  },
  '& .MuiSelect-icon': { position: 'absolute', top: '50%', right: 11, width: 18, height: 18, margin: 0, transform: 'translateY(-50%)', pointerEvents: 'none' },
  '& .MuiSelect-iconOpen': { transform: 'translateY(-50%) rotate(180deg)' },
});

const FileImage = styled('img')({ display: 'block', flexShrink: 0, width: 18, height: 18 });

const FileName = styled('span')({ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });

// "3 of 9": 47px wide for one digit each; 22px of margin keeps it clear of the 18px chevron + the 4px gap
const Pill = styled('span')({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  boxSizing: 'border-box',
  height: 17,
  marginRight: 22,
  padding: '2px 10px 2px 11px',
  borderRadius: 16,
  backgroundColor: 'var(--docpreview-pill-bg)',
  color: 'var(--docpreview-pill-text)',
  fontSize: 10,
  lineHeight: 1.25,
  whiteSpace: 'nowrap',
});

const NoChevron = () => null;
const Chevron = ({ className }) => <img src={chevronIcon} alt="" aria-hidden="true" className={className} />;

// square 34px icon button (40px wide: 11px + 16px icon + 11px + borders); the paperclip one also holds its number
const ActionButton = styled(ButtonBase)({
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  flexShrink: 0,
  height: 34,
  minWidth: 40,
  padding: '0 11px',
  border: '1px solid var(--field-border)',
  borderRadius: 4,
  backgroundColor: '#ffffff',
  color: 'var(--docpreview-count)',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 500,
  lineHeight: 1.5,
  '&:hover': { backgroundColor: 'var(--table-hover-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: 2 },
  // MUI turns pointer events off on disabled buttons, which would hide the cursor; native disabled buttons never fire a click
  '&.Mui-disabled': { opacity: 0.5, cursor: 'not-allowed', pointerEvents: 'auto', backgroundColor: '#ffffff' },
  '& img': { display: 'block', width: 16, height: 16 },
});

const ErrorText = styled('span')({ fontSize: 12, lineHeight: 1.5, color: 'var(--field-error)' });

// the Figma frame is 516px tall; it grows to fill a taller panel and never shrinks the iframe to nothing
const Viewer = styled('div')({ display: 'flex', flex: '1 1 516px', minHeight: 0, flexDirection: 'column' });

const PdfFrame = styled('iframe')({ flex: 1, width: '100%', minHeight: 0, border: 0, backgroundColor: 'var(--docpreview-frame-bg)' });

const Empty = styled('div')({
  display: 'flex',
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  textAlign: 'center',
  fontSize: 14,
  color: 'var(--field-caption)',
  backgroundColor: 'var(--field-bg)',
});

const AppDocumentPreview = ({
  files = [],
  selectedId,
  onSelect,
  onAddAttachment,
  uploading = false,
  onClose,
  onEmail,
  emailDisabled = false,
  onExpand,
  attachmentCount,
  onAttachments,
  error,
  title,
  emptyMessage,
  children,
  ...rest
}) => {
  const { t } = useContext(LanguageContext);
  const titleId = useId();
  const index = Math.max(files.findIndex((file) => file.id === selectedId), 0);
  const current = files[index];
  const several = files.length > 1;

  const expand = () => (onExpand ? onExpand(current) : window.open(current.url, '_blank', 'noopener'));

  return (
    <Panel role="region" aria-labelledby={titleId} {...rest}>
      <Header>
        <Title id={titleId}>{title ?? t('documentPreview', 'Document Preview')}</Title>
        <HeaderActions>
          {onAddAttachment && (
            <AppButton variant="tertiary" startIcon={<img src={uploadIcon} alt="" />} onClick={onAddAttachment} disabled={uploading}>
              {t('addAttachment', 'Add Attachment')}
            </AppButton>
          )}
          {onClose && (
            <CloseButton aria-label={t('close', 'Close')} onClick={onClose}>
              <img src={closeIcon} alt="" />
            </CloseButton>
          )}
        </HeaderActions>
      </Header>

      <Controls>
        <Row>
          <Select
            input={<FileField endAdornment={several ? <Pill>{t('documentFileOf', { current: index + 1, total: files.length })}</Pill> : undefined} />}
            value={current ? current.id : ''}
            displayEmpty
            disabled={!current}
            readOnly={!several}
            IconComponent={several ? Chevron : NoChevron}
            MenuProps={MENU_PROPS}
            SelectDisplayProps={{ 'aria-label': t('fileName', 'File Name') }}
            renderValue={() => (current ? (
              <>
                <FileImage src={fileIcon} alt="" />
                <FileName>{current.fileName}</FileName>
              </>
            ) : '–')}
            onChange={(event) => onSelect?.(event.target.value)}
          >
            {files.map((file) => <MenuOption key={file.id} value={file.id}>{file.fileName}</MenuOption>)}
          </Select>

          {onEmail && (
            <ActionButton
              aria-label={emailDisabled ? t('noSourceEmail', 'This invoice was not received by email') : t('viewSourceEmail', 'View the email this invoice was received through')}
              title={emailDisabled ? t('noSourceEmail', 'This invoice was not received by email') : t('viewSourceEmail', 'View the email this invoice was received through')}
              disabled={emailDisabled}
              onClick={onEmail}
            >
              <img src={mailIcon} alt="" />
            </ActionButton>
          )}
          {current ? (
            <ActionButton component="a" href={current.url} download={current.fileName} rel="noopener" aria-label={t('downloadFile', 'Download')} title={t('downloadFile', 'Download')}>
              <img src={downloadIcon} alt="" />
            </ActionButton>
          ) : (
            <ActionButton disabled aria-label={t('downloadFile', 'Download')}>
              <img src={downloadIcon} alt="" />
            </ActionButton>
          )}
          <ActionButton disabled={!current} aria-label={t('openPdf', 'Open PDF in a new tab')} title={t('openPdf', 'Open PDF in a new tab')} onClick={expand}>
            <img src={expandIcon} alt="" />
          </ActionButton>
          {attachmentCount != null && (
            <ActionButton disabled={!onAttachments} aria-label={t('attachmentsTitle', 'Attachments')} title={t('attachmentsTitle', 'Attachments')} onClick={onAttachments}>
              <img src={paperclipIcon} alt="" />
              {attachmentCount}
            </ActionButton>
          )}
        </Row>
        {error && <ErrorText role="alert">{error}</ErrorText>}
      </Controls>

      <Viewer>
        {children ?? (current ? (
          <PdfFrame key={current.id} src={`${current.url}${FRAME_PARAMS}`} title={current.fileName} />
        ) : (
          <Empty>{emptyMessage ?? t('noPdf', 'No PDF attached to this invoice.')}</Empty>
        ))}
      </Viewer>
    </Panel>
  );
};

export default AppDocumentPreview;
