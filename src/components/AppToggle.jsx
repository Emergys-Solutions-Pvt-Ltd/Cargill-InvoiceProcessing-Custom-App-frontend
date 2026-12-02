import React, { useContext } from 'react';
import MuiSwitch from '@mui/material/Switch';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';

/*
 * Toggle of the design system, on MUI Switch: Figma "LATAM Invoice Workflow" > Toggle (node 49:8187).
 * Colours are the --toggle-* tokens of src/index.css. It is a real switch for assistive technology (role="switch", Space toggles it,
 * a click on the text toggles it too).
 *
 *   <AppToggle checked={active} onChange={setActive} label={t('active', 'Active')} />
 *   <AppToggle checked={on} onChange={setOn} onOffLabels aria-label={t('notifications', 'Notifications')} />
 *
 * checked      true = ON (green track, thumb on the right), false = OFF (grey track, thumb on the left)
 * onChange     (checked) => void
 * disabled     the pale Figma "No Action" look (Gray/200 track, grey text) and no interaction. A disabled toggle that is ON keeps
 *              its thumb on the right on a pale green track (derived: Figma draws no such variant).
 * label        text to the right of the switch (Figma "Text Right"; the page passes the words, e.g. "Enabled"), translated by the caller
 * onOffLabels  shows OFF on the left and ON on the right (Figma "Text Left" variants); replaces `label`. Give an `aria-label`
 *              then, since the visible words alone ("OFF ON") do not say what the switch controls.
 * id, name and aria-label go to the input; everything else (className, data-* ...) goes to the outer label.
 * Sizes are Figma's: 36.667 x 20 track, 16.667 thumb, 14px Medium text, 6px gaps. Hover and the keyboard focus ring are derived.
 */

const Root = styled('label', { shouldForwardProp: (prop) => prop !== 'disabled' })(({ disabled }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 500,
  lineHeight: 1.25,
  // a long label wraps beside the switch instead of overflowing a narrow container (a short one stays on one line)
  maxWidth: '100%',
  overflowWrap: 'anywhere',
  userSelect: 'none',
  color: disabled ? 'var(--toggle-text-disabled)' : 'var(--toggle-text)',
  cursor: disabled ? 'not-allowed' : 'pointer',
}));

const Control = styled(MuiSwitch)({
  flexShrink: 0,
  width: 36.667,
  height: 20,
  padding: 0,
  overflow: 'visible',
  '& .MuiSwitch-switchBase': {
    top: 0,
    left: 0,
    // Figma: 2.5px from the sides, 1.667px above and below the 16.667px thumb
    padding: '1.667px 2.5px',
    '&:hover': { backgroundColor: 'transparent' },
    // 36.667 - 2.5 - 16.667 - 2.5 = 15px of travel
    '&.Mui-checked': { transform: 'translateX(15px)' },
    '&.Mui-checked + .MuiSwitch-track': { backgroundColor: 'var(--toggle-on)', opacity: 1 },
    '&.Mui-disabled + .MuiSwitch-track': { backgroundColor: 'var(--toggle-none)', opacity: 1 },
    '&.Mui-checked.Mui-disabled + .MuiSwitch-track': { backgroundColor: 'var(--toggle-on-disabled)', opacity: 1 },
    '&.Mui-focusVisible + .MuiSwitch-track': { outline: '2px solid var(--toggle-on)', outlineOffset: 2 },
  },
  '& .MuiSwitch-thumb': {
    width: 16.667,
    height: 16.667,
    boxSizing: 'border-box',
    backgroundColor: '#ffffff',
    boxShadow: 'none',
  },
  '& .MuiSwitch-switchBase.Mui-disabled .MuiSwitch-thumb': { backgroundColor: '#ffffff' },
  '& .MuiSwitch-track': { borderRadius: 33.333, backgroundColor: 'var(--toggle-off)', opacity: 1 },
});

const AppToggle = ({ checked = false, onChange, disabled = false, label, onOffLabels = false, id, name, 'aria-label': ariaLabel, ...rest }) => {
  const { t } = useContext(LanguageContext);

  return (
    <Root disabled={disabled} {...rest}>
      {onOffLabels && <span>{t('toggleOff', 'OFF')}</span>}
      <Control
        checked={checked}
        disabled={disabled}
        disableRipple
        id={id}
        name={name}
        onChange={(event) => onChange?.(event.target.checked)}
        slotProps={{ input: { 'aria-label': ariaLabel } }}
      />
      {onOffLabels ? <span>{t('toggleOn', 'ON')}</span> : label != null && <span>{label}</span>}
    </Root>
  );
};

export default AppToggle;
