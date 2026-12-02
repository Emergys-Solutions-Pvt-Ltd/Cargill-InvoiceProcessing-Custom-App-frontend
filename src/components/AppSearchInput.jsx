import React, { useContext } from 'react';
import InputBase from '@mui/material/InputBase';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import searchIcon from '../assets/icons/table/table-search.svg';
import clearIcon from '../assets/icons/table/table-search-clear.svg';

/*
 * Search box of the design system: Figma "LATAM Invoice Workflow" > Input with the search icon (node 10:9241, clear icon 10:9245).
 * Colours are the --field-* tokens of src/index.css; the icons are the Figma SVGs in src/assets/icons/table. Built on MUI InputBase.
 *
 *   <AppSearchInput value={query} onChange={(text) => { setQuery(text); setPage(1); }} placeholder={t('searchInvoicesPlaceholder')} />
 *
 * value        the text (controlled)
 * onChange     (text) => void
 * placeholder  default "Search..."
 * onClear      called by the clear button and Escape; default onChange('')
 * width        CSS width, default 342px (Figma); it never grows past its container
 * Everything else (className, id, name, disabled, autoFocus ...) goes to the field; `aria-label` defaults to "Search".
 * The clear button (Figma draws it hidden) shows while there is text. Typing is not debounced here: debounce in the page.
 */

const Field = styled(InputBase)({
  boxSizing: 'border-box',
  width: 342,
  maxWidth: '100%',
  height: 34,
  // the 1px border sits inside the Figma frame: 16px of padding drawn = 15px + border
  padding: '0 15px',
  gap: 10,
  border: '1px solid var(--field-border)',
  borderRadius: 4,
  backgroundColor: '#ffffff',
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 1.5,
  color: 'var(--field-text)',
  '&:hover': { borderColor: 'var(--field-placeholder)' },
  '&.Mui-focused': { borderColor: 'var(--field-focus)', boxShadow: '0 0 0 1px var(--field-focus)' },
  '&.Mui-disabled': { backgroundColor: 'var(--field-disabled-bg)', cursor: 'not-allowed' },
  '& input.Mui-disabled': { cursor: 'not-allowed' },
  '& input': {
    height: 'auto',
    padding: 0,
    '&::placeholder': { color: 'var(--field-placeholder)', opacity: 1 },
  },
  // the browser draws its own clear cross in search fields: ours replaces it
  '& input::-webkit-search-cancel-button, & input::-webkit-search-decoration': { WebkitAppearance: 'none', display: 'none' },
});

const Icon = styled('img')({ display: 'block', flexShrink: 0, width: 16, height: 16 });

// 12px cross in a 20px hit area; the negative margin keeps the cross where Figma draws it
const ClearButton = styled(ButtonBase)({
  flexShrink: 0,
  width: 20,
  height: 20,
  margin: -4,
  borderRadius: 4,
  '&:hover': { backgroundColor: 'var(--field-disabled-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: -1 },
  '& img': { display: 'block', width: 12, height: 12 },
});

const AppSearchInput = ({ value = '', onChange, onClear, placeholder, width, inputProps, onKeyDown, 'aria-label': ariaLabel, ...rest }) => {
  const { t } = useContext(LanguageContext);

  const clear = () => (onClear ? onClear() : onChange?.(''));

  return (
    <Field
      {...rest}
      value={value}
      onChange={(event) => onChange?.(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && value) clear();
        onKeyDown?.(event);
      }}
      placeholder={placeholder ?? t('searchPlaceholder', 'Search...')}
      sx={width ? { width } : undefined}
      inputProps={{ type: 'search', 'aria-label': ariaLabel ?? t('search', 'Search'), ...inputProps }}
      startAdornment={<Icon src={searchIcon} alt="" />}
      endAdornment={value ? (
        <ClearButton aria-label={t('clearSearch', 'Clear search')} onClick={clear}>
          <img src={clearIcon} alt="" />
        </ClearButton>
      ) : undefined}
    />
  );
};

export default AppSearchInput;
