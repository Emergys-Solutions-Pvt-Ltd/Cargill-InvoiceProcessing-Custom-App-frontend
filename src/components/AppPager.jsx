import React, { useContext, useId } from 'react';
import Select from '@mui/material/Select';
import InputBase from '@mui/material/InputBase';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import { MENU_PROPS, MenuOption } from './dropdownParts';
import chevronIcon from '../assets/icons/table/pager-chevron.svg';

/*
 * Table footer of the design system: Figma "LATAM Invoice Workflow" > Footer of the Tables (nodes 10:9447 / 10:11518 / 10:10560),
 * "1 - 8 of 40 items . Rows per page [8] . Previous [1] of 5 Next". Colours are the --pager-* tokens of src/index.css.
 * Props keep the 1-based `page` of the old MUI version, so every screen that uses it changed look without code changes.
 *
 *   <AppPager page={page} limit={limit} totalItems={total} totalPages={pages} loading={loading}
 *          onPageChange={setPage} onLimitChange={(n) => { setLimit(n); setPage(1); }} sizes={[5, 10, 20]} />
 *
 * page / limit / totalItems / totalPages   server paging numbers (page starts at 1)
 * loading        disables Previous / Next while a page loads
 * onPageChange   (page) => void
 * onLimitChange  (limit) => void
 * sizes          rows-per-page choices, default [5, 10, 20] (the current `limit` is added when missing)
 * Everything else (className, id ...) goes to the root. It keeps 8px of its own space above (Figma: 8px under the table).
 * The current-page box is a display, as drawn in Figma (no "go to page" input). Hover and disabled looks are derived.
 */

const Bar = styled('div')({
  boxSizing: 'content-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 12,
  minHeight: 38,
  paddingTop: 8,
  fontFamily: 'inherit',
  fontSize: 14,
  lineHeight: '20px',
  color: 'var(--pager-text)',
});

const Summary = styled('span')({ fontWeight: 500 });

const Controls = styled('div')({ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 20 });

const Rows = styled('div')({ display: 'flex', alignItems: 'center', gap: 8 });

const RowsLabel = styled('span')({ fontWeight: 500 });

// "Rows per page" select: Figma draws a 30px white button with a 16px chevron
// `notched` is handed to every Select input by MUI but only OutlinedInput knows it: InputBase would put it on the DOM
const RowsField = styled(InputBase, { shouldForwardProp: (prop) => prop !== 'notched' })({
  boxSizing: 'border-box',
  height: 30,
  padding: '0 7px',
  border: '1px solid var(--field-border)',
  borderRadius: 4,
  backgroundColor: '#ffffff',
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 400,
  lineHeight: '20px',
  color: 'var(--pager-text)',
  cursor: 'pointer',
  '&:hover': { borderColor: 'var(--field-placeholder)' },
  '&.Mui-focused': { borderColor: 'var(--field-focus)', boxShadow: '0 0 0 1px var(--field-focus)' },
  '& .MuiInputBase-input.MuiSelect-select': {
    boxSizing: 'border-box',
    height: 'auto',
    minHeight: 0,
    padding: '0 24px 0 0',
    lineHeight: 'inherit',
  },
  '& .MuiSelect-icon': { position: 'absolute', top: '50%', right: 7, width: 16, height: 16, margin: 0, transform: 'translateY(-50%)', pointerEvents: 'none' },
  '& .MuiSelect-iconOpen': { transform: 'translateY(-50%) rotate(180deg)' },
});

const Chevron = ({ className }) => <img src={chevronIcon} alt="" aria-hidden="true" className={className} />;

const Actions = styled('div')({ display: 'flex', alignItems: 'center', gap: 12 });

const NavButton = styled(ButtonBase)({
  boxSizing: 'border-box',
  height: 36,
  padding: '0 13px',
  border: '1px solid var(--pager-border)',
  borderRadius: 8,
  backgroundColor: '#ffffff',
  boxShadow: 'var(--pager-shadow)',
  font: 'inherit',
  fontWeight: 500,
  color: 'var(--pager-text)',
  '&:hover': { backgroundColor: 'var(--table-hover-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: 2 },
  // MUI turns pointer events off on disabled buttons, which would hide the cursor; a native disabled button never fires a click
  '&.Mui-disabled': { opacity: 0.5, cursor: 'not-allowed', pointerEvents: 'auto', backgroundColor: '#ffffff' },
});

const Current = styled('div')({ display: 'flex', alignItems: 'center' });

const PageBox = styled('span')({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  height: 32,
  minWidth: 35,
  padding: '0 13px',
  border: '1px solid var(--field-focus)',
  borderRadius: 4,
  backgroundColor: '#ffffff',
  boxShadow: 'var(--pager-shadow)',
  fontWeight: 500,
  color: 'var(--field-focus)',
});

const Of = styled('span')({ paddingLeft: 12, whiteSpace: 'nowrap' });

const AppPager = ({ page, limit, totalItems, totalPages, loading, onPageChange, onLimitChange, sizes = [5, 10, 20], ...rest }) => {
  const { t } = useContext(LanguageContext);
  const labelId = useId();
  const pages = Math.max(totalPages || 1, 1);
  const start = totalItems === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, totalItems);
  const choices = sizes.includes(limit) ? sizes : [...sizes, limit].sort((a, b) => a - b);

  return (
    <Bar {...rest}>
      <Summary>{t('pagerSummary', { start, end, total: totalItems })}</Summary>
      <Controls>
        <Rows>
          <RowsLabel id={labelId}>{t('pagerRowsPerPage', 'Rows per page')}</RowsLabel>
          <Select
            input={<RowsField />}
            value={limit}
            labelId={labelId}
            IconComponent={Chevron}
            MenuProps={MENU_PROPS}
            onChange={(event) => onLimitChange?.(parseInt(event.target.value, 10))}
          >
            {choices.map((size) => <MenuOption key={size} value={size}>{size}</MenuOption>)}
          </Select>
        </Rows>
        <Actions>
          <NavButton disabled={page <= 1 || loading} onClick={() => onPageChange?.(page - 1)}>{t('previous', 'Previous')}</NavButton>
          <Current>
            <PageBox aria-current="page">{page}</PageBox>
            <Of>{t('pagerOf', { total: pages })}</Of>
          </Current>
          <NavButton disabled={page >= pages || loading} onClick={() => onPageChange?.(page + 1)}>{t('next', 'Next')}</NavButton>
        </Actions>
      </Controls>
    </Bar>
  );
};

export default AppPager;
