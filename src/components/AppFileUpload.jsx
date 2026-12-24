import React, { useContext, useState } from 'react';
import { styled } from '@mui/material/styles';
import { Upload } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';

/*
 * File drop area of the design system: Figma "LATAM Invoice Workflow" > File Upload (node 49:8675, inside the Bulk Upload modal 49:8660).
 * A dashed box (119px tall, 4px radius) with the upload icon, "Click to upload or drag and drop" and a hint line. It picks ONE file and hands it
 * to the caller; reading or sending the file is the caller's. Colours are the --upload-* tokens of src/index.css.
 *
 *   <AppFileUpload accept=".csv,.json,.txt,.pdf" hint={t('bulkSupports', 'Supports CSV, JSON, TXT or PDF Files')}
 *                  fileName={fileName} onSelect={(file) => readFile(file)} />
 *
 * onSelect       (File) => void, for a click-and-choose and for a drop (the first file of a drop; `accept` is only checked by the browser's
 *                file dialog, so a dropped file of another type still arrives: check it in the caller)
 * accept         the native `accept` list of the file dialog
 * hint           the grey line under the prompt (Figma: "Supports CSV, JSON, TXT or PDF Files")
 * fileName       the file chosen so far; the prompt then shows its name with "click or drag to replace" (derived: Figma draws only the empty box)
 * size           'md' (default, the Bulk Upload box: 119px tall, 40px icon) | 'sm' (SJO Create Invoice, node 418:108337: 102px, 30px icon)
 * disabled       grey box, not-allowed cursor, no dialog and no drop (derived)
 * Everything else (className, aria-label, data-* ...) goes to the box. The native input inside is visually hidden but keeps the keyboard focus
 * (Enter / Space open the dialog; the box shows a green ring). Hover, focus, dragging-over and disabled looks are derived (not drawn in Figma).
 */

const Box = styled('label')({
  boxSizing: 'border-box',
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  width: '100%',
  minHeight: 119,
  padding: '12px 16px',
  border: '2px dashed var(--upload-border)',
  borderRadius: 4,
  backgroundColor: 'var(--upload-bg)',
  textAlign: 'center',
  cursor: 'pointer',
  fontFamily: 'inherit',
  transition: 'border-color 0.15s ease, background-color 0.15s ease',
  '&:hover': { borderColor: 'var(--upload-border-hover)' },
  '&:focus-within': { borderColor: 'var(--upload-active)', outline: 'none' },
  '&[data-dragging="true"]': { borderColor: 'var(--upload-active)', backgroundColor: 'var(--upload-active-bg)' },
  '&[data-disabled="true"]': { cursor: 'not-allowed', opacity: 0.6 },
  '&[data-size="sm"]': { minHeight: 102, padding: '6px 16px' },
});

// visually hidden, still focusable and reachable by screen readers
const Input = styled('input')({
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
});

// Figma: 14px Gray/700; "Click to upload" is SemiBold, the rest Regular
const Prompt = styled('span')({
  maxWidth: '100%',
  fontSize: 14,
  lineHeight: 1.5,
  color: 'var(--upload-text)',
  overflowWrap: 'anywhere',
  '& strong': { fontWeight: 600 },
});

// Figma: 12px Gray/500
const Hint = styled('span')({ fontSize: 12, lineHeight: 1.5, color: 'var(--upload-hint)' });

const AppFileUpload = ({ accept, hint, fileName, size = 'md', disabled = false, onSelect, className, ...rest }) => {
  const { t } = useContext(LanguageContext);
  const [dragging, setDragging] = useState(false);

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    // clear the input so choosing the same file again still fires a change
    event.target.value = '';
    if (file) onSelect?.(file);
  };

  const stop = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDrop = (event) => {
    stop(event);
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) onSelect?.(file);
  };

  return (
    <Box
      className={className}
      data-dragging={dragging}
      data-disabled={disabled}
      data-size={size}
      onDragOver={(event) => { stop(event); if (!disabled) setDragging(true); }}
      onDragEnter={(event) => { stop(event); if (!disabled) setDragging(true); }}
      onDragLeave={(event) => { stop(event); setDragging(false); }}
      onDrop={handleDrop}
      {...rest}
    >
      <Input type="file" accept={accept} disabled={disabled} onChange={handleChange} />
      <Upload size={size === 'sm' ? 30 : 40} strokeWidth={1.5} color="var(--upload-icon)" aria-hidden="true" />
      {fileName ? (
        <Prompt><strong>{fileName}</strong> {t('fileUploadReplace', 'click or drag to replace')}</Prompt>
      ) : (
        <Prompt><strong>{t('fileUploadClick', 'Click to upload')}</strong> {t('fileUploadOrDrag', 'or drag and drop')}</Prompt>
      )}
      {hint && <Hint>{hint}</Hint>}
    </Box>
  );
};

export default AppFileUpload;
