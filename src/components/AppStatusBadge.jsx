import React from 'react';
import { styled } from '@mui/material/styles';

/*
 * Status pill of the design system: Figma "LATAM Invoice Workflow" > Invoice Status (Pending / Processed, nodes 10:9313 / 10:9357).
 * Colours are the --badge-* tokens of src/index.css.
 *
 *   <AppStatusBadge tone="warning">{t('pending', 'Pending')}</AppStatusBadge>
 *
 * tone      warning (Figma "Pending") | info (Figma "Processed") | success | danger | neutral (default).
 *           These are the colour names the /lookups statuses already carry (`status.color`), so `tone={status.color}` works.
 *           success, danger and neutral are derived in the same style (not drawn in Figma): confirm with the designer.
 * children  the label
 * Everything else (className, id, title ...) goes to the root span. The old `.badge-*` classes stay for screens not migrated yet.
 */

const TONES = ['warning', 'info', 'success', 'danger', 'neutral'];

const Pill = styled('span', { shouldForwardProp: (prop) => prop !== 'tone' })(({ tone }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  height: 20,
  // Figma: 7.727px / 1.545px with the 0.5px border inside
  padding: '0 7.227px',
  border: `0.5px solid var(--badge-${tone}-border)`,
  borderRadius: 51,
  backgroundColor: `var(--badge-${tone}-bg)`,
  color: `var(--badge-${tone}-text)`,
  fontFamily: 'inherit',
  fontSize: 11,
  fontWeight: 500,
  lineHeight: 1.5,
  whiteSpace: 'nowrap',
}));

const AppStatusBadge = ({ tone = 'neutral', children, ...rest }) => (
  <Pill tone={TONES.includes(tone) ? tone : 'neutral'} {...rest}>{children}</Pill>
);

export default AppStatusBadge;
