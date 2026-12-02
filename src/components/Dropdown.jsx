import React, { useContext, useId } from 'react';
import Select from '@mui/material/Select';
import InputBase from '@mui/material/InputBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import { MENU_PROPS, MenuOption } from './dropdownParts';
import chevronIcon from '../assets/icons/table/dropdown-chevron.svg';
import inlineChevronIcon from '../assets/icons/table/dropdown-chevron-inline.svg';
import checkIcon from '../assets/icons/table/dropdown-check.svg';

/*
 * Dropdown of the design system, on MUI Select: Figma "LATAM Invoice Workflow" > Input Field (node 10:9731), the toolbar
 * filter (10:9247) and the Dropdown Menu (10:10061 plain, 10:10049 with checkboxes).
 * Colours are the --field-* / --menu-* tokens of src/index.css; the chevrons and the check mark are the Figma SVGs in src/assets/icons/table.
 * MUI gives the listbox roles, arrow-key / Home / End / type-ahead movement and Escape.
 *
 *   <Dropdown label={t('vendorName', 'Vendor Name')} options={vendors} value={vendor} onChange={setVendor} />
 *   <Dropdown labelPosition="inline" label={t('status', 'Status')} options={statusOptions} value={status} onChange={setStatus} />
 *   <Dropdown multiple label={t('country', 'Country')} options={countries} value={picked} onChange={setPicked} />
 *
 * options        [{ value, label, disabled? }]
 * value          the chosen option value; an array when `multiple`
 * onChange       (value) => void; an array when `multiple`
 * multiple       rows show a checkbox (Figma "Country" menu) and the menu stays open; the field lists the chosen labels
 * label          text of the field. labelPosition "top" (default, the form field: 32px, grey fill) or "inline" (the toolbar
 *                filter: label beside a 34px white field, as Status in the invoice list)
 * placeholder    shown while nothing is chosen (default "Select")
 * startIcon      an element before the value (the 16px icon slot of the Figma field)
 * helperText     caption under a "top" field; `error` turns the border and the caption red (derived: not drawn in Figma)
 * width          CSS width of the whole component ("top" fills its container by default, "inline" fits its content, at least 129px)
 * Everything else (className, id, data-* ...) goes to the root; `aria-label` names the field when it has no `label`.
 * Hover, focus ring, disabled, error and the selected row tint are derived (not drawn in Figma).
 */

// Figma sizes. The 1px border sits inside the Figma frame, so the side padding is one pixel less than drawn.
const LOOKS = {
  top: { height: 32, padX: 10, radius: 6, bg: 'var(--field-bg)', fontSize: 12, fontWeight: 500, lineHeight: '18px', chevron: 12, chevronGap: 10 },
  inline: { height: 34, padX: 12, radius: 4, bg: '#ffffff', fontSize: 14, fontWeight: 400, lineHeight: '17.5px', chevron: 18, chevronGap: 8 },
};

// `notched` is handed to every Select input by MUI but only OutlinedInput knows it: InputBase would put it on the DOM
const STYLE_PROPS = new Set(['look', 'notched', 'ownerState', 'theme', 'sx', 'as']);
const keepProp = (prop) => !STYLE_PROPS.has(prop);

const Root = styled('div', { shouldForwardProp: (prop) => prop !== 'look' && prop !== 'fieldWidth' })(({ look, fieldWidth }) => ({
  display: look === 'inline' ? 'inline-flex' : 'flex',
  flexDirection: look === 'inline' ? 'row' : 'column',
  alignItems: look === 'inline' ? 'center' : 'stretch',
  gap: 8,
  boxSizing: 'border-box',
  width: fieldWidth || (look === 'inline' ? undefined : '100%'),
  fontFamily: 'inherit',
}));

// Figma: the label above a form field has line-height "normal" (15px); the one beside the toolbar filter is 1.5 (18px)
const Label = styled('span', { shouldForwardProp: keepProp })(({ look }) => ({
  fontSize: 12,
  fontWeight: 500,
  lineHeight: look === 'inline' ? 1.5 : 'normal',
  whiteSpace: 'nowrap',
  color: look === 'inline' ? 'var(--field-label-inline)' : 'var(--field-label)',
}));

const Field = styled(InputBase, { shouldForwardProp: keepProp })(({ look }) => {
  const s = LOOKS[look];
  return {
    boxSizing: 'border-box',
    height: s.height,
    width: look === 'inline' ? undefined : '100%',
    minWidth: look === 'inline' ? 129 : 0,
    padding: `0 ${s.padX - 1}px`,
    border: '1px solid var(--field-border)',
    borderRadius: s.radius,
    backgroundColor: s.bg,
    fontFamily: 'inherit',
    fontSize: s.fontSize,
    fontWeight: s.fontWeight,
    lineHeight: s.lineHeight,
    color: 'var(--field-text)',
    cursor: 'pointer',
    '&:hover': { borderColor: 'var(--field-placeholder)' },
    '&.Mui-focused': { borderColor: 'var(--field-focus)', boxShadow: '0 0 0 1px var(--field-focus)' },
    '&.Mui-error': { borderColor: 'var(--field-error)' },
    '&.Mui-error.Mui-focused': { boxShadow: '0 0 0 1px var(--field-error)' },
    '&.Mui-disabled': { backgroundColor: 'var(--field-disabled-bg)', cursor: 'not-allowed', color: 'var(--field-placeholder)' },
    '& .MuiInputBase-input.Mui-disabled': { cursor: 'not-allowed', WebkitTextFillColor: 'var(--field-placeholder)' },
    // MUI keeps the text in a div with its own padding for the arrow: the arrow is placed by us, so only room for it is kept
    '& .MuiInputBase-input.MuiSelect-select': {
      boxSizing: 'border-box',
      height: 'auto',
      minHeight: 0,
      padding: `0 ${s.chevron + s.chevronGap}px 0 0`,
      lineHeight: 'inherit',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
    },
    '& .MuiSelect-icon': {
      position: 'absolute',
      top: '50%',
      right: s.padX - 1,
      width: s.chevron,
      height: s.chevron,
      margin: 0,
      transform: 'translateY(-50%)',
      pointerEvents: 'none',
    },
    '& .MuiSelect-iconOpen': { transform: 'translateY(-50%) rotate(180deg)' },
  };
});

const StartIcon = styled('span')({ display: 'inline-flex', flexShrink: 0, marginRight: 10, color: 'var(--field-caption)' });

const Placeholder = styled('span')({ color: 'var(--field-placeholder)' });

const Caption = styled('span', { shouldForwardProp: (prop) => prop !== 'invalid' })(({ invalid }) => ({
  marginTop: -4,
  fontSize: 12,
  lineHeight: 1.5,
  color: invalid ? 'var(--field-error)' : 'var(--field-caption)',
}));

const Box14 = styled('span')({
  display: 'inline-block',
  flexShrink: 0,
  boxSizing: 'border-box',
  width: 14,
  height: 14,
  backgroundColor: 'var(--checkbox-bg)',
  border: '0.375px solid var(--checkbox-border)',
  borderRadius: 1.5,
});

const Checked14 = styled('img')({ display: 'block', flexShrink: 0, width: 14, height: 14 });

// MUI hands these the class names it needs (position, turning when open)
const TopChevron = ({ className }) => <img src={chevronIcon} alt="" aria-hidden="true" className={className} />;
const InlineChevron = ({ className }) => <img src={inlineChevronIcon} alt="" aria-hidden="true" className={className} />;

const Dropdown = ({
  label,
  labelPosition = 'top',
  options = [],
  value,
  onChange,
  multiple = false,
  placeholder,
  startIcon,
  helperText,
  error = false,
  disabled = false,
  width,
  id,
  className,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const { t } = useContext(LanguageContext);
  const autoId = useId();
  const fieldId = id || `dropdown-${autoId}`;
  const labelId = `${fieldId}-label`;
  const captionId = `${fieldId}-caption`;
  const look = labelPosition === 'inline' ? 'inline' : 'top';
  const current = multiple ? (Array.isArray(value) ? value : []) : (value ?? '');
  const emptyText = placeholder ?? t('select', 'Select');

  const labelOf = (item) => options.find((option) => option.value === item)?.label ?? String(item);
  const renderValue = (selected) => {
    // chosen labels in the order of the list, not of the clicks
    if (multiple) {
      return selected.length === 0
        ? <Placeholder>{emptyText}</Placeholder>
        : options.filter((option) => selected.includes(option.value)).map((option) => option.label).join(', ');
    }
    return options.some((option) => option.value === selected) || selected !== ''
      ? labelOf(selected)
      : <Placeholder>{emptyText}</Placeholder>;
  };

  return (
    <Root className={className} look={look} fieldWidth={width} {...rest}>
      {label && <Label id={labelId} look={look}>{label}</Label>}
      <Select
        id={fieldId}
        labelId={label ? labelId : undefined}
        input={<Field look={look} startAdornment={startIcon ? <StartIcon>{startIcon}</StartIcon> : undefined} />}
        value={current}
        multiple={multiple}
        displayEmpty
        disabled={disabled}
        error={error}
        renderValue={renderValue}
        IconComponent={look === 'inline' ? InlineChevron : TopChevron}
        MenuProps={MENU_PROPS}
        SelectDisplayProps={{
          'aria-label': label ? undefined : ariaLabel,
          'aria-describedby': helperText ? captionId : undefined,
        }}
        onChange={(event) => onChange?.(event.target.value)}
      >
        {options.map((option) => {
          const checked = multiple && current.includes(option.value);
          return (
            <MenuOption key={option.value} value={option.value} disabled={option.disabled} checkable={multiple}>
              {multiple && (checked ? <Checked14 src={checkIcon} alt="" /> : <Box14 />)}
              {option.label}
            </MenuOption>
          );
        })}
      </Select>
      {helperText && look === 'top' && <Caption id={captionId} invalid={error}>{helperText}</Caption>}
    </Root>
  );
};

export default Dropdown;
