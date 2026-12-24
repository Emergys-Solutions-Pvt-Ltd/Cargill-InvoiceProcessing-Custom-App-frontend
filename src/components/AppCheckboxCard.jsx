import React from 'react';
import { styled } from '@mui/material/styles';
import checkIcon from '../assets/icons/table/dropdown-check.svg';

/*
 * Checkbox in a bordered card: Figma "LATAM Invoice Workflow" > Create Invoice (node 418:108337; checked look: node 418:108727), "Invoice Priority Flags".
 * A 40px box (4px radius) holding a 14px check box and its 14px label; the whole card is the click target.
 *
 *   <AppCheckboxCard label={t('urgentInvoice', 'Urgent Invoice')} checked={urgent} onChange={setUrgent} />
 *
 * checked        boolean (controlled)
 * onChange       (checked) => void
 * disabled       grey card, not-allowed cursor (derived)
 * Everything else (className, data-* ...) goes to the card. The native checkbox is visually hidden but keeps the keyboard focus
 * (Space toggles it; the card shows a green ring). Checked (Figma): light green card, green border, green Medium label and the check mark
 * of the multi-select dropdown (the same drawing in Figma). Hover, focus and disabled looks are derived.
 */

const Card = styled('label')({
  boxSizing: 'border-box',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  minWidth: 0,
  minHeight: 40,
  padding: '8px 11px',
  border: '1px solid var(--checkcard-border)',
  borderRadius: 4,
  backgroundColor: 'var(--checkcard-bg)',
  color: 'var(--checkcard-text)',
  fontSize: 14,
  lineHeight: 1.25,
  cursor: 'pointer',
  '&:hover': { borderColor: 'var(--field-border)' },
  // after :hover, so a checked card keeps its green border while hovered
  '&[data-checked="true"]': {
    borderColor: 'var(--checkcard-checked-border)',
    backgroundColor: 'var(--checkcard-checked-bg)',
    color: 'var(--checkcard-checked-text)',
    fontWeight: 500,
  },
  '&:has(input:focus-visible)': { outline: '2px solid var(--field-focus)', outlineOffset: 0 },
  '&[data-disabled="true"]': { cursor: 'not-allowed', backgroundColor: 'var(--field-disabled-bg)', borderColor: 'var(--checkcard-border)' },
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

const Empty = styled('span')({
  flexShrink: 0,
  boxSizing: 'border-box',
  width: 14,
  height: 14,
  backgroundColor: 'var(--checkbox-bg)',
  border: '0.375px solid var(--checkbox-border)',
  borderRadius: 1.5,
});

const Checked = styled('img')({ display: 'block', flexShrink: 0, width: 14, height: 14 });

const Text = styled('span')({ minWidth: 0, overflowWrap: 'anywhere' });

const AppCheckboxCard = ({ label, checked = false, onChange, disabled = false, ...rest }) => (
  <Card data-checked={checked} data-disabled={disabled} {...rest}>
    <Input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange?.(event.target.checked)} />
    {checked ? <Checked src={checkIcon} alt="" /> : <Empty aria-hidden="true" />}
    <Text>{label}</Text>
  </Card>
);

export default AppCheckboxCard;
