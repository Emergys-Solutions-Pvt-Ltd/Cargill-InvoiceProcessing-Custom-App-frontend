import React, { useContext } from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import paperclipIcon from '../assets/icons/upload/file-paperclip.svg';
import deleteIcon from '../assets/icons/upload/file-delete.svg';

/*
 * One chosen file as a row: Figma "LATAM Invoice Workflow" > Upload List Item (node 442:134780, under the File Upload box of Create
 * Invoice). A 40px white box (1px Gray/300 border, 4px radius): paperclip, file name, red trash button. The twin of AppFileUpload:
 * the upload box picks the file, this row shows it and takes it back.
 *
 *   {file && <AppFileItem fileName={file.name} onRemove={() => setFile(null)} />}
 *
 * fileName   the name; a long one is cut with an ellipsis (its full text is the tooltip)
 * onRemove   click on the trash button; without it there is no button (derived)
 * disabled   the button is dimmed with a not-allowed cursor (derived)
 * Everything else (className, data-* ...) goes to the row.
 */

const Row = styled('div')({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  width: '100%',
  minWidth: 0,
  minHeight: 40,
  // the 1px border sits inside the Figma frame: 12px drawn = 11px + border
  padding: '8px 11px',
  border: '1px solid var(--field-border)',
  borderRadius: 4,
  backgroundColor: '#ffffff',
});

const Icon = styled('img')({ display: 'block', flexShrink: 0, width: 22, height: 22 });

const Name = styled('span')({
  flex: '1 1 0',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: 14,
  lineHeight: '22px',
  color: 'var(--field-text)',
});

// 20px icon in a 28px hit area; the negative margin keeps the icon where Figma draws it
const Remove = styled(ButtonBase)({
  flexShrink: 0,
  width: 28,
  height: 28,
  margin: -4,
  borderRadius: 4,
  '&:hover': { backgroundColor: 'var(--menu-hover-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: 0 },
  // MUI turns pointer events off on disabled buttons, which would hide the cursor; a native disabled button never fires a click
  '&.Mui-disabled': { cursor: 'not-allowed', pointerEvents: 'auto', backgroundColor: 'transparent', opacity: 0.5 },
  '& img': { display: 'block', width: 20, height: 20 },
});

const AppFileItem = ({ fileName, onRemove, disabled = false, ...rest }) => {
  const { t } = useContext(LanguageContext);

  return (
    <Row {...rest}>
      <Icon src={paperclipIcon} alt="" aria-hidden="true" />
      <Name title={fileName}>{fileName}</Name>
      {onRemove && (
        <Remove aria-label={`${t('removeFile', 'Remove file')}: ${fileName}`} disabled={disabled} onClick={onRemove}>
          <img src={deleteIcon} alt="" />
        </Remove>
      )}
    </Row>
  );
};

export default AppFileItem;
