import React, { useContext, useId, useState } from 'react';
import InputBase from '@mui/material/InputBase';
import ButtonBase from '@mui/material/ButtonBase';
import { Eye, EyeOff } from 'lucide-react';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';

/*
 * Text input of the design system, on MUI InputBase: Figma "LATAM Invoice Workflow" > Input Field (node 49:10686), the text twin of the
 * "top" field of Dropdown (same label, box and tokens). Colours are the --field-* tokens of src/index.css.
 *
 *   <AppInputField label={t('cuit', 'CUIT')} value={cuit} onChange={setCuit} placeholder="30-50001234-9" />
 *   <AppInputField label={t('email', 'Email')} type="email" startIcon={<Mail size={16} />} helperText={hint} error={!!emailError} />
 *   <AppInputField label={t('password', 'Password')} type="password" value={pwd} onChange={setPwd} />
 *   <AppInputField label={t('notes', 'Notes')} multiline rows={4} value={notes} onChange={setNotes} />
 *
 * label          text above the box (linked to it, so a click on it focuses the box)
 * value          the text (controlled; "" when missing)
 * onChange       (text) => void, like Dropdown and SearchInput (not the event)
 * placeholder    default "Enter" (Figma); pass "" for none
 * type           text (default) | email | number | tel | password ... A password field gets a show / hide eye button (derived: not in Figma;
 *                lucide Eye / EyeOff).
 * multiline      a textarea of `rows` lines (default 3) instead of one line (derived: Figma draws one line)
 * startIcon      an element before the text (the 16px icon slot of the Figma field)
 * endAdornment   an element after the text (e.g. a unit; the Figma end slot is a 12px icon)
 * helperText     caption under the box (Figma "Caption"); `error` turns the border and the caption red
 * disabled / readOnly / required   native behaviour. Disabled: grey fill, not-allowed cursor. Read-only: the same grey fill, normal text,
 *                no hover or focus look. `required` is the native attribute only: no asterisk is drawn (add one to the label if wanted).
 * width          CSS width of the whole component (fills its container by default; Figma: 288px)
 * inputProps     extra attributes for the native input (maxLength, min, max, step, inputMode, autoComplete, pattern ...)
 * onBlur / onFocus / onKeyDown / autoFocus / name / id   go to the input; `aria-label` names the box when it has no `label`.
 * Everything else (className, data-* ...) goes to the root.
 * Hover (border Gray/400), focus (green border, no ring) and the error / disabled / read-only looks are derived (Figma draws only the idle field).
 */

const Root = styled('div', { shouldForwardProp: (prop) => prop !== 'fieldWidth' })(({ fieldWidth }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  boxSizing: 'border-box',
  width: fieldWidth || '100%',
  fontFamily: 'inherit',
}));

// Figma: 12px Medium, Gray/700, line-height "normal" (15px)
const Label = styled('label')({
  fontSize: 12,
  fontWeight: 500,
  lineHeight: 'normal',
  // a label longer than the field wraps instead of widening the column
  overflowWrap: 'anywhere',
  color: 'var(--field-label)',
});

const Field = styled(InputBase)(({ multiline, readOnly }) => ({
  boxSizing: 'border-box',
  width: '100%',
  minHeight: 32,
  height: multiline ? 'auto' : 32,
  // the 1px border sits inside the Figma frame: 10px drawn = 9px + border
  padding: multiline ? '5px 9px' : '0 9px',
  gap: 10,
  alignItems: multiline ? 'flex-start' : 'center',
  border: '1px solid var(--field-border)',
  borderRadius: 6,
  backgroundColor: readOnly ? 'var(--field-disabled-bg)' : 'var(--field-bg)',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 500,
  lineHeight: '18px',
  color: 'var(--field-text)',
  ...(readOnly && { cursor: 'default' }),
  '&:hover': { borderColor: 'var(--field-placeholder)' },
  '&.Mui-focused': { borderColor: 'var(--field-focus)' },
  '&.Mui-error': { borderColor: 'var(--field-error)' },
  '&.Mui-disabled': { backgroundColor: 'var(--field-disabled-bg)', borderColor: 'var(--field-border)', cursor: 'not-allowed', color: 'var(--field-placeholder)' },
  ...(readOnly && { '&:hover, &.Mui-focused': { borderColor: 'var(--field-border)' } }),
  '& .MuiInputBase-input': {
    height: 'auto',
    padding: 0,
    '&::placeholder': { color: 'var(--field-placeholder)', opacity: 1 },
    '&.Mui-disabled': { cursor: 'not-allowed', WebkitTextFillColor: 'var(--field-placeholder)' },
  },
  // password fields: the browser's own reveal button would sit next to ours
  '& input::-ms-reveal, & input::-ms-clear': { display: 'none' },
}));

const StartIcon = styled('span')({ display: 'inline-flex', flexShrink: 0, color: 'var(--field-caption)' });

const EndSlot = styled('span')({ display: 'inline-flex', flexShrink: 0, alignItems: 'center', gap: 6, color: 'var(--field-caption)' });

// 16px icon in a 20px hit area; the negative margin keeps the icon where the end slot puts it
const EyeButton = styled(ButtonBase)({
  flexShrink: 0,
  width: 20,
  height: 20,
  margin: -2,
  borderRadius: 4,
  color: 'var(--field-caption)',
  '&:hover': { backgroundColor: 'var(--menu-hover-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: 0 },
  // MUI turns pointer events off on disabled buttons, which would hide the cursor; a native disabled button never fires a click
  '&.Mui-disabled': { cursor: 'not-allowed', pointerEvents: 'auto', backgroundColor: 'transparent' },
});

const Caption = styled('span', { shouldForwardProp: (prop) => prop !== 'invalid' })(({ invalid }) => ({
  // Figma puts the caption 6px under the box: the 8px gap of the column minus 2
  marginTop: -2,
  fontSize: 12,
  lineHeight: 1.5,
  color: invalid ? 'var(--field-error)' : 'var(--field-caption)',
}));

const AppInputField = ({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  multiline = false,
  rows = 3,
  startIcon,
  endAdornment,
  helperText,
  error = false,
  disabled = false,
  readOnly = false,
  required = false,
  width,
  id,
  name,
  inputProps,
  onBlur,
  onFocus,
  onKeyDown,
  autoFocus,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const { t } = useContext(LanguageContext);
  const autoId = useId();
  const fieldId = id || `input-${autoId}`;
  const captionId = `${fieldId}-caption`;
  const [shown, setShown] = useState(false);
  const isPassword = type === 'password' && !multiline;

  const eye = isPassword && (
    <EyeButton
      aria-label={shown ? t('hidePassword', 'Hide password') : t('showPassword', 'Show password')}
      aria-pressed={shown}
      disabled={disabled}
      onClick={() => setShown((current) => !current)}
    >
      {shown ? <EyeOff size={16} /> : <Eye size={16} />}
    </EyeButton>
  );

  return (
    <Root fieldWidth={width} {...rest}>
      {label && <Label htmlFor={fieldId}>{label}</Label>}
      <Field
        id={fieldId}
        name={name}
        value={value ?? ''}
        onChange={(event) => onChange?.(event.target.value)}
        onBlur={onBlur}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
        placeholder={placeholder ?? t('inputPlaceholder', 'Enter')}
        type={multiline ? undefined : (isPassword && shown ? 'text' : type)}
        multiline={multiline}
        rows={multiline ? rows : undefined}
        error={error}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        startAdornment={startIcon ? <StartIcon>{startIcon}</StartIcon> : undefined}
        endAdornment={endAdornment || eye ? <EndSlot>{endAdornment}{eye}</EndSlot> : undefined}
        inputProps={{
          'aria-label': label ? undefined : ariaLabel,
          'aria-describedby': helperText ? captionId : undefined,
          'aria-invalid': error || undefined,
          ...inputProps,
        }}
      />
      {helperText && <Caption id={captionId} invalid={error}>{helperText}</Caption>}
    </Root>
  );
};

export default AppInputField;
