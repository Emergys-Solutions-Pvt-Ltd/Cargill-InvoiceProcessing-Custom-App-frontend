import React, { useContext, useId, useState } from 'react';
import Select from '@mui/material/Select';
import MenuList from '@mui/material/MenuList';
import InputBase from '@mui/material/InputBase';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import { MENU_PROPS, MenuOption } from './dropdownParts';
import chevronIcon from '../assets/icons/table/dropdown-chevron.svg';
import inlineChevronIcon from '../assets/icons/table/dropdown-chevron-inline.svg';
import checkIcon from '../assets/icons/table/dropdown-check.svg';
import searchIcon from '../assets/icons/table/dropdown-search.svg';
import clearIcon from '../assets/icons/table/table-search-clear.svg';

/*
 * Dropdown of the design system, on MUI Select: Figma "LATAM Invoice Workflow" > Input Field (node 10:9731), the toolbar
 * filter (10:9247) and the Dropdown Menu (10:10061 plain, 10:10049 with checkboxes).
 * Colours are the --field-* / --menu-* tokens of src/index.css; the chevrons and the check mark are the Figma SVGs in src/assets/icons/table.
 * MUI gives the listbox roles, arrow-key / Home / End / type-ahead movement and Escape.
 *
 *   <AppDropdown label={t('vendorName', 'Vendor Name')} options={vendors} value={vendor} onChange={setVendor} />
 *   <AppDropdown labelPosition="inline" label={t('status', 'Status')} options={statusOptions} value={status} onChange={setStatus} />
 *   <AppDropdown multiple label={t('country', 'Country')} options={countries} value={picked} onChange={setPicked} />
 *
 * options        [{ value, label, disabled?, searchText? }]
 * value          the chosen option value; an array when `multiple`
 * onChange       (value) => void; an array when `multiple`
 * multiple       rows show a checkbox (Figma "Country" menu) and the menu stays open; the field lists the chosen labels
 * searchable     shows a Search box as the first row of the menu (Figma node 49:8239; default false, so nothing changes without it).
 *                Typing filters the options (contains, ignoring case and accents) by `label`, or by `searchText` when the label is not a plain
 *                string; chosen options stay chosen while hidden. The text clears when the menu closes, ArrowDown moves from the box to the
 *                list, Enter picks the first match, a clear (x) button shows while there is text, and "No records found" shows when nothing matches.
 *                Works for single and multiple; the box stays at the top while the list scrolls (single mode is derived: Figma draws it for multiple).
 * searchPlaceholder  text of the Search box (default "Search")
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
  // the toolbar filter fits its content but never grows past its container: a long chosen label is cut with an ellipsis
  maxWidth: '100%',
  fontFamily: 'inherit',
}));

// Figma: the label above a form field has line-height "normal" (15px); the one beside the toolbar filter is 1.5 (18px).
// The label above wraps when it is longer than the field; the one beside the filter stays on one line.
const Label = styled('span', { shouldForwardProp: keepProp })(({ look }) => ({
  fontSize: 12,
  fontWeight: 500,
  lineHeight: look === 'inline' ? 1.5 : 'normal',
  ...(look === 'inline' ? { whiteSpace: 'nowrap', flexShrink: 0 } : { overflowWrap: 'anywhere' }),
  color: look === 'inline' ? 'var(--field-label-inline)' : 'var(--field-label)',
}));

const Field = styled(InputBase, { shouldForwardProp: keepProp })(({ look }) => {
  const s = LOOKS[look];
  return {
    boxSizing: 'border-box',
    height: s.height,
    width: look === 'inline' ? undefined : '100%',
    // Figma: the toolbar filter is at least 129px wide; above that it shrinks with its container (the root caps it at 100%)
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

// an option longer than the menu is cut with an ellipsis (its full text is the tooltip) instead of being clipped by the panel
const OptionLabel = styled('span')({ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' });

// MUI hands these the class names it needs (position, turning when open)
const TopChevron = ({ className }) => <img src={chevronIcon} alt="" aria-hidden="true" className={className} />;
const InlineChevron = ({ className }) => <img src={inlineChevronIcon} alt="" aria-hidden="true" className={className} />;

// Search row of the menu. Figma: a 36px row (16px at the sides) holding a 29px box with 8px inside, grey fill, 4px radius;
// 4px of the menu's own padding sit above it. It stays at the top while a long list scrolls.
const SearchRow = styled('div')({
  position: 'sticky',
  top: 0,
  zIndex: 1,
  padding: '7.5px 16px 3.5px',
  backgroundColor: 'var(--menu-bg)',
});

const SearchField = styled(InputBase)({
  boxSizing: 'border-box',
  width: '100%',
  height: 29,
  // the 1px border sits inside the Figma frame: 8px drawn = 7px + border
  padding: '0 7px',
  gap: 8,
  border: '1px solid var(--field-border)',
  borderRadius: 4,
  backgroundColor: 'var(--menu-search-bg)',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 400,
  lineHeight: 1.5,
  color: 'var(--field-text)',
  // Figma draws one plain box (1px Gray/300 border). The box takes the keyboard focus the moment the menu opens, so it shows no
  // focus border or ring (the text cursor marks it); a ring here would look like a second border around it.
  '& input': { height: 'auto', padding: 0, '&::placeholder': { color: 'var(--field-caption)', opacity: 1 } },
  // the browser draws its own clear cross in search fields: ours replaces it
  '& input::-webkit-search-cancel-button, & input::-webkit-search-decoration': { WebkitAppearance: 'none', display: 'none' },
});

const SearchImage = styled('img')({ display: 'block', flexShrink: 0, width: 16, height: 16 });

// 12px cross in a 16px hit area (as in SearchInput)
const SearchClear = styled(ButtonBase)({
  flexShrink: 0,
  width: 16,
  height: 16,
  margin: '0 -2px',
  borderRadius: 4,
  '&:hover': { backgroundColor: 'var(--menu-hover-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: 0 },
  '& img': { display: 'block', width: 12, height: 12 },
});

const NoMatches = styled('div')({ padding: '8px 16px 12px', fontSize: 14, lineHeight: 1.5, color: 'var(--field-caption)' });

const normalize = (text) => String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const firstOption = (from) => from.closest('[data-dropdown-search]')?.querySelector('[role="option"]:not([aria-disabled="true"])');

// The menu's list when `searchable`: MUI's MenuList with the Search row above it (outside the listbox, so screen readers
// still hear a plain list of options). It receives the search state through `slotProps.list` of the Menu.
const SearchableList = ({ searchValue, onSearchChange, searchPlaceholder, clearLabel, emptyText, noMatches, children, ref, ...listProps }) => (
  <div data-dropdown-search="">
    <SearchRow>
      <SearchField
        autoFocus
        value={searchValue}
        placeholder={searchPlaceholder}
        onChange={(event) => onSearchChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            firstOption(event.currentTarget)?.focus();
          } else if (event.key === 'Enter') {
            event.preventDefault();
            firstOption(event.currentTarget)?.click();
          }
        }}
        inputProps={{ type: 'search', 'aria-label': searchPlaceholder }}
        startAdornment={<SearchImage src={searchIcon} alt="" />}
        endAdornment={searchValue ? (
          <SearchClear aria-label={clearLabel} onClick={() => onSearchChange('')}>
            <img src={clearIcon} alt="" />
          </SearchClear>
        ) : undefined}
      />
    </SearchRow>
    {/* focus starts in the Search box, not on an option */}
    <MenuList ref={ref} {...listProps} autoFocus={false} autoFocusItem={false}>{children}</MenuList>
    {noMatches && <NoMatches role="status">{emptyText}</NoMatches>}
  </div>
);

const AppDropdown = ({
  label,
  labelPosition = 'top',
  options = [],
  value,
  onChange,
  multiple = false,
  searchable = false,
  searchPlaceholder,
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

  // search: the options are all kept (hidden ones are disabled), so MUI keeps knowing the chosen value
  const [query, setQuery] = useState('');
  const needle = searchable ? normalize(query.trim()) : '';
  const isMatch = (option) => needle === '' || normalize(option.searchText ?? option.label).includes(needle);
  const noMatches = needle !== '' && !options.some(isMatch);
  const placeholderText = searchPlaceholder ?? t('search', 'Search');
  const menuProps = searchable
    ? {
      ...MENU_PROPS,
      slots: { list: SearchableList },
      slotProps: {
        ...MENU_PROPS.slotProps,
        // the 4px above the options is the Search row's; the list keeps 4px at the bottom
        list: {
          sx: { padding: '0 0 4px' },
          searchValue: query,
          onSearchChange: setQuery,
          searchPlaceholder: placeholderText,
          clearLabel: t('clearSearch', 'Clear search'),
          emptyText: t('noRecords', 'No records found'),
          noMatches,
        },
        // clear the text once the menu has faded out, not while it closes
        transition: { onExited: () => setQuery('') },
      },
    }
    : MENU_PROPS;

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
        MenuProps={menuProps}
        SelectDisplayProps={{
          'aria-label': label ? undefined : ariaLabel,
          'aria-describedby': helperText ? captionId : undefined,
        }}
        onChange={(event) => onChange?.(event.target.value)}
      >
        {options.map((option) => {
          const checked = multiple && current.includes(option.value);
          const filteredOut = !isMatch(option);
          return (
            <MenuOption key={option.value} value={option.value} disabled={option.disabled || filteredOut} filteredOut={filteredOut} checkable={multiple}>
              {multiple && (checked ? <Checked14 src={checkIcon} alt="" /> : <Box14 />)}
              <OptionLabel title={typeof option.label === 'string' ? option.label : undefined}>{option.label}</OptionLabel>
            </MenuOption>
          );
        })}
      </Select>
      {helperText && look === 'top' && <Caption id={captionId} invalid={error}>{helperText}</Caption>}
    </Root>
  );
};

export default AppDropdown;
