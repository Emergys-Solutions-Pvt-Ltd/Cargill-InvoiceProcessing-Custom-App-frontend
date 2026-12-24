import React, { useContext, useId, useState } from 'react';
import MuiTable from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { styled } from '@mui/material/styles';
import { Plus, Trash2 } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';
import AppButton from './AppButton';
import AppInputField from './AppInputField';
import checkIcon from '../assets/icons/table/dropdown-check.svg';

/*
 * A table of rows the user types in: Figma "LATAM Invoice Workflow" > SJO components "Direct Voucher" and "Doc Type".
 * Title on the left; Delete / Add / Complete on the right; a tick box per row (and one for all) chooses what Delete removes.
 *
 *   <AppEditableTable
 *     title={t('directVoucher', 'Direct Voucher Manual Input')}
 *     columns={[{ key: 'glAccount', label: 'GL Account', width: 115 }, { key: 'amount', label: 'Amount', width: 180 }]}
 *     rows={rows} onChange={setRows}
 *     addLabel="Add Row" deleteLabel="Delete Row" completeLabel="Coding Complete" onComplete={markComplete} />
 *
 * columns       [{ key, label, width? }]   width = minimum column width in px; the table scrolls sideways when they do not fit
 * rows          [{ id, [key]: string }]    controlled; `id` must be unique
 * onChange      (rows) => void             after typing, adding or deleting
 * onComplete    () => void                 without it the Complete button is disabled
 * disabled      every control is disabled (the Figma pale boxes), e.g. while the rows cannot be saved
 * notice        a line under the title, e.g. why the table is disabled
 * Delete is disabled until at least one row is ticked. Everything else (className ...) goes to the root.
 */

const Root = styled('section')({ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', minWidth: 0 });

const Header = styled('div')({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 });

const Title = styled('h2')({ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 'normal', color: 'var(--pageheader-title)' });

const Notice = styled('p')({ margin: '4px 0 0', fontSize: 12, lineHeight: 1.5, color: 'var(--field-caption)' });

const Actions = styled('div')({ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginLeft: 'auto' });

const Frame = styled(TableContainer)({ border: '0.5px solid var(--table-border)', borderRadius: 8, backgroundColor: '#ffffff' });

const Grid = styled(MuiTable)({ width: '100%', borderCollapse: 'separate', borderSpacing: 0 });

const HeadCell = styled(TableCell)({
  boxSizing: 'border-box',
  height: 34,
  padding: '0 8px',
  borderBottom: '0.5px solid var(--table-border)',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 600,
  lineHeight: 1.5,
  letterSpacing: 0,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  color: 'var(--table-head-text)',
});

const BodyCell = styled(TableCell)({
  boxSizing: 'border-box',
  height: 42,
  padding: '0 8px',
  borderBottom: '0.5px solid var(--table-border)',
  fontFamily: 'inherit',
  fontSize: 12,
  lineHeight: 1.5,
  color: 'var(--table-text)',
  'tr:last-of-type > &': { borderBottom: 'none' },
});

// the tick box column: just wide enough for the 14px box and its 16px side padding
const CHECK_CELL = { width: 46, minWidth: 46, paddingLeft: '16px', paddingRight: '16px' };

const CheckBox = styled('input')({
  appearance: 'none',
  display: 'block',
  boxSizing: 'border-box',
  width: 14,
  height: 14,
  margin: 0,
  backgroundColor: 'var(--checkbox-bg)',
  border: '0.375px solid var(--checkbox-border)',
  borderRadius: 1.5,
  cursor: 'pointer',
  '&:checked': { border: 0, background: `url("${checkIcon}") center / 14px 14px no-repeat` },
  '&:focus-visible': { outline: '2px solid var(--field-focus)', outlineOffset: 1 },
  '&:disabled': { cursor: 'not-allowed', opacity: 0.6 },
});

const AppEditableTable = ({
  title,
  columns,
  rows = [],
  onChange,
  addLabel,
  deleteLabel,
  completeLabel,
  onComplete,
  disabled = false,
  notice,
  ...rest
}) => {
  const { t } = useContext(LanguageContext);
  const titleId = useId();
  const [ticked, setTicked] = useState(() => new Set());

  // rows removed by the caller drop out of the selection here
  const selected = rows.filter((row) => ticked.has(row.id));
  const all = rows.length > 0 && selected.length === rows.length;

  const toggle = (id, checked) => setTicked((current) => {
    const next = new Set(current);
    if (checked) next.add(id);
    else next.delete(id);
    return next;
  });
  const toggleAll = (checked) => setTicked(new Set(checked ? rows.map((row) => row.id) : []));

  const setCell = (id, key, value) => onChange?.(rows.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
  const addRow = () => onChange?.([...rows, { id: `row-${Date.now()}-${rows.length}` }]);
  const deleteRows = () => {
    onChange?.(rows.filter((row) => !ticked.has(row.id)));
    setTicked(new Set());
  };

  return (
    <Root aria-labelledby={titleId} {...rest}>
      <Header>
        <div>
          <Title id={titleId}>{title}</Title>
          {notice && <Notice>{notice}</Notice>}
        </div>
        <Actions>
          <AppButton variant="tertiary" color="neutral" size="xs" startIcon={<Trash2 />} onClick={deleteRows} disabled={disabled || selected.length === 0}>
            {deleteLabel ?? t('deleteRow', 'Delete Row')}
          </AppButton>
          <AppButton variant="secondary" size="xs" startIcon={<Plus />} onClick={addRow} disabled={disabled}>
            {addLabel ?? t('addRow', 'Add Row')}
          </AppButton>
          {completeLabel && (
            <AppButton size="xs" onClick={onComplete} disabled={disabled || !onComplete}>{completeLabel}</AppButton>
          )}
        </Actions>
      </Header>

      <Frame>
        <Grid aria-labelledby={titleId}>
          <TableHead>
            <TableRow>
              <HeadCell sx={CHECK_CELL}>
                <CheckBox type="checkbox" aria-label={t('selectAllRows', 'Select all rows')} checked={all} disabled={disabled || rows.length === 0} onChange={(event) => toggleAll(event.target.checked)} />
              </HeadCell>
              {columns.map((column) => <HeadCell key={column.key} sx={{ minWidth: column.width }}>{column.label}</HeadCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><BodyCell colSpan={columns.length + 1} align="center">{t('noRecords', 'No records found')}</BodyCell></TableRow>
            )}
            {rows.map((row, index) => (
              <TableRow key={row.id}>
                <BodyCell sx={CHECK_CELL}>
                  <CheckBox type="checkbox" aria-label={`${t('selectRow', 'Select row')} ${index + 1}`} checked={ticked.has(row.id)} disabled={disabled} onChange={(event) => toggle(row.id, event.target.checked)} />
                </BodyCell>
                {columns.map((column) => (
                  <BodyCell key={column.key} sx={{ minWidth: column.width }}>
                    <AppInputField aria-label={`${column.label} ${index + 1}`} value={row[column.key] ?? ''} onChange={(value) => setCell(row.id, column.key, value)} disabled={disabled} />
                  </BodyCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Grid>
      </Frame>
    </Root>
  );
};

export default AppEditableTable;
