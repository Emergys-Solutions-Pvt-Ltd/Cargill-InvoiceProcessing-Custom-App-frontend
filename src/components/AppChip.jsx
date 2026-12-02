import React, { useContext } from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import removeIcon from '../assets/icons/chip-remove.svg';

/*
 * Chip of the design system: Figma "LATAM Invoice Workflow" > Chip (node 32:8524), the pill that shows one chosen value in a multi-select input.
 * Colours are the --chip-* tokens of src/index.css; the cross is the Figma SVG src/assets/icons/chip-remove.svg.
 *
 *   <AppChip onDelete={() => removeCountry('Paraguay')}>Paraguay</AppChip>
 *   <AppChip>Read only</AppChip>
 *
 * children   the label (a string is best: it also names the remove button for screen readers)
 * onDelete   shows the remove cross (Figma) and is called when it is clicked; without it the chip has no cross
 * disabled   greys the chip and its cross
 * Everything else (className, id, sx ...) goes to the chip. Several chips in a row: a flex container with a 4px gap.
 * Hover, focus ring and disabled looks are derived (Figma draws only the default chip).
 * Not wired into Dropdown `multiple` yet: that waits for the Figma of the multi-select field.
 */

// Figma: 21px high (a 17px line + 2px above and below), 10px at the sides, 6px radius; the cross is 12px, 4px from the label
const Root = styled('span', { shouldForwardProp: (prop) => prop !== 'disabled' })(({ disabled }) => ({
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
  maxWidth: '100%',
  padding: '2px 10px',
  borderRadius: 6,
  backgroundColor: 'var(--chip-bg)',
  color: 'var(--chip-text)',
  fontFamily: 'inherit',
  fontSize: 11,
  fontWeight: 500,
  lineHeight: '17px',
  whiteSpace: 'nowrap',
  ...(disabled && { opacity: 0.5 }),
}));

const Label = styled('span')({ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' });

// 12px cross in a 16px hit area; the negative margins keep the cross where Figma draws it
const RemoveButton = styled(ButtonBase)({
  flexShrink: 0,
  width: 16,
  height: 16,
  margin: '0 -2px',
  borderRadius: 4,
  '&:hover': { backgroundColor: 'var(--chip-remove-hover)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: 0 },
  // MUI turns pointer events off on disabled buttons, which would hide the cursor; a native disabled button never fires a click
  '&.Mui-disabled': { cursor: 'not-allowed', pointerEvents: 'auto', backgroundColor: 'transparent' },
  '& img': { display: 'block', width: 12, height: 12 },
});

const AppChip = ({ children, onDelete, disabled = false, ...rest }) => {
  const { t } = useContext(LanguageContext);
  const label = typeof children === 'string' ? children : '';

  return (
    <Root disabled={disabled} {...rest}>
      <Label>{children}</Label>
      {onDelete && (
        <RemoveButton
          aria-label={t('chipRemove', { label }).trim()}
          disabled={disabled}
          onClick={onDelete}
        >
          <img src={removeIcon} alt="" />
        </RemoveButton>
      )}
    </Root>
  );
};

export default AppChip;
