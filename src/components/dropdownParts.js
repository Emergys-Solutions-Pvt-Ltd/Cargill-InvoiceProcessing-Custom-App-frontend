import MenuItem from '@mui/material/MenuItem';
import { styled } from '@mui/material/styles';

/*
 * Menu panel and option row shared by AppDropdown.jsx and AppPager.jsx (rows per page): Figma "Dropdown Menu" (nodes 10:10061 / 10:10049).
 * Colours are the --menu-* tokens of src/index.css. Kept in a .js file so the components files only export components.
 */

// white panel, 8px radius and the Figma shadow; 4px of air above and below the rows; 4px below the field (derived: not drawn)
export const MENU_PROPS = {
  anchorOrigin: { vertical: 'bottom', horizontal: 'left' },
  transformOrigin: { vertical: 'top', horizontal: 'left' },
  slotProps: {
    paper: {
      sx: {
        marginTop: '4px',
        borderRadius: '8px',
        boxShadow: 'var(--menu-shadow)',
        backgroundColor: 'var(--menu-bg)',
        backgroundImage: 'none',
        maxHeight: 280,
      },
    },
    list: { sx: { padding: '4px 0' } },
  },
};

// 36px row, 16px sides, 14px label. `checkable` rows (multi-select) show their state with the box, so they get no selected tint.
// (fixed `height`: MUI's own `min-height: auto` from the sm breakpoint would beat a min-height here)
// `filteredOut` (hidden by the menu's search) is kept in the list, disabled, so MUI's keyboard movement skips it and a selected option stays selected
export const MenuOption = styled(MenuItem, { shouldForwardProp: (prop) => prop !== 'checkable' && prop !== 'filteredOut' })(({ checkable, filteredOut }) => ({
  boxSizing: 'border-box',
  height: 36,
  minHeight: 36,
  ...(filteredOut && { display: 'none' }),
  padding: '0 16px',
  gap: 6,
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 1.5,
  color: 'var(--menu-text)',
  whiteSpace: 'nowrap',
  '&:hover, &.Mui-focusVisible': { backgroundColor: 'var(--menu-hover-bg)' },
  '&.Mui-selected': checkable
    ? { backgroundColor: 'transparent' }
    : { backgroundColor: 'var(--menu-selected-bg)', color: 'var(--menu-selected-text)' },
  '&.Mui-selected:hover, &.Mui-selected.Mui-focusVisible': checkable
    ? { backgroundColor: 'var(--menu-hover-bg)' }
    : { backgroundColor: 'var(--menu-selected-bg)' },
  '&.Mui-disabled': { opacity: 0.5 },
}));
