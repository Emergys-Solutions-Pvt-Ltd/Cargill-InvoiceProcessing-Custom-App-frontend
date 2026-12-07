import React, { useId } from 'react';
import { styled } from '@mui/material/styles';
import { Calendar } from 'lucide-react';
import chevronIcon from '../assets/icons/table/dropdown-chevron.svg';

/*
 * Read-only value of the design system: the grey form box of the Invoice Details screen, Figma "LATAM Invoice Workflow" > Invoice
 * Details (node 49:11795) > Input Field. It is the display twin of AppInputField / AppDropdown (same label, 32px box, tokens
 * --field-*), for values that cannot be edited but keep the look of the control they stand for.
 *
 *   <AppReadOnlyField label={t('invoiceId', 'Invoice Id')} value={invoice.id} />
 *   <AppReadOnlyField label={t('stage', 'Stage')} value={invoice.stage?.name} icon="chevron" />
 *   <AppReadOnlyField label={t('invoiceDate', 'Invoice Date')} value={formatDate(invoice.invoiceDate, null)} icon="calendar" />
 *
 * label      text above the box
 * value      the text; empty (null / undefined / "") shows `emptyText`. A long value is cut with an ellipsis (its full text is the tooltip)
 * icon       'chevron' | 'calendar': the 12px end icon of Figma. Decoration only: the box is not clickable (default cursor) and never focused
 * emptyText  default "-" (Figma draws a plain hyphen for empty values)
 * width      CSS width of the whole component (fills its container by default)
 * Everything else (className, id, data-* ...) goes to the root.
 */

const Root = styled('div', { shouldForwardProp: (prop) => prop !== 'fieldWidth' })(({ fieldWidth }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  boxSizing: 'border-box',
  width: fieldWidth || '100%',
  minWidth: 0,
  fontFamily: 'inherit',
}));

// same label as AppInputField: 12px Medium, Gray/700
const Label = styled('span')({
  fontSize: 12,
  fontWeight: 500,
  lineHeight: 'normal',
  overflowWrap: 'anywhere',
  color: 'var(--field-label)',
});

const Box = styled('div')({
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  width: '100%',
  height: 32,
  // the 1px border sits inside the Figma frame: 10px drawn = 9px + border
  padding: '0 9px',
  border: '1px solid var(--field-border)',
  borderRadius: 6,
  backgroundColor: 'var(--field-bg)',
  fontSize: 12,
  fontWeight: 500,
  lineHeight: '18px',
  color: 'var(--field-text)',
  cursor: 'default',
});

const Text = styled('span')({ flex: '1 1 0', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });

const Chevron = styled('img')({ display: 'block', flexShrink: 0, width: 12, height: 12 });

const CalendarIcon = styled(Calendar)({ display: 'block', flexShrink: 0, color: 'var(--field-caption)' });

const AppReadOnlyField = ({ label, value, icon, emptyText = '-', width, ...rest }) => {
  const labelId = useId();
  const text = value === null || value === undefined || value === '' ? emptyText : String(value);

  return (
    <Root fieldWidth={width} {...rest}>
      {label && <Label id={labelId}>{label}</Label>}
      <Box role="textbox" aria-readonly="true" aria-labelledby={label ? labelId : undefined}>
        <Text title={text}>{text}</Text>
        {icon === 'chevron' && <Chevron src={chevronIcon} alt="" aria-hidden="true" />}
        {icon === 'calendar' && <CalendarIcon size={12} aria-hidden="true" />}
      </Box>
    </Root>
  );
};

export default AppReadOnlyField;
