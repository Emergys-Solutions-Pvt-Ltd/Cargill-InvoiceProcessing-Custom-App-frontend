import React, { Fragment, useContext, useEffect, useRef } from 'react';
import MuiTable from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ButtonBase from '@mui/material/ButtonBase';
import { styled } from '@mui/material/styles';
import { LanguageContext } from '../context/LanguageContext';
import AppLoader from './AppLoader';
import sortIcon from '../assets/icons/table/table-sort.svg';
import editIcon from '../assets/icons/table/table-edit.svg';
import deleteIcon from '../assets/icons/table/table-delete.svg';

/*
 * Data table of the design system, on MUI Table parts: Figma "LATAM Invoice Workflow" > Tables (nodes 10:10119, 10:11369, 10:9238, 10:10366).
 * Colours are the --table-* tokens of src/index.css; the sort and action icons are the Figma SVGs in src/assets/icons/table.
 * The global `table` / `th` / `td` rules of index.css are overridden here, so old tables are not affected.
 *
 *   <AppTable
 *     columns={[
 *       { key: 'id', label: t('invoiceId', 'Invoice ID'), sortKey: 'id', width: 119,
 *         render: (row) => <AppTableLink strong onClick={() => open(row)}>{row.id}</AppTableLink> },
 *       { key: 'amount', label: t('amount', 'Amount'), align: 'right', width: 184 },
 *       { key: 'status', label: t('status', 'Status'), render: (row) => <AppStatusBadge tone={row.tone}>{row.statusLabel}</AppStatusBadge> },
 *       { key: 'actions', label: t('actions', 'Actions'), align: 'center', width: 135,
 *         render: (row) => <div className="flex justify-center gap-3"><AppTableActionButton icon="edit" label={t('edit', 'Edit')} onClick={...} /></div> },
 *     ]}
 *     rows={invoices} rowKey="id"
 *     sortKey={sortKey} sortDirection={sortDirection} onSort={handleSort}
 *     loading={loading} error={errorText}
 *     footer={<AppPager page={page} limit={limit} totalItems={total} totalPages={pages} onPageChange={setPage} onLimitChange={setLimit} />} />
 *
 * columns       [{ key, label, render?, sortKey?, align?, width?, pin? }]
 *                 key      field of the row (dotted paths such as 'sjoFields.idFiscal' work); also the React key
 *                 render   (row, rowIndex) => node, instead of the plain value. Empty values show "-".
 *                 sortKey  makes the header a button that calls onSort(sortKey); the Figma up/down icon follows the label
 *                 align    left (default) | right | center, for the header and the cells
 *                 pin      'right' = fixed on the right (last column); false on the first column = not fixed on the left
 *                 width    minimum column width in px (Figma column widths); when the columns need more than the container the table scrolls sideways
 * rows          the rows of the current page
 * rowKey        field name or (row) => key, default 'id'
 * sortKey / sortDirection ('asc' | 'desc') / onSort(sortKey)
 *               controlled sorting: the table only draws it (sorting itself, on the page or on the server, is the caller's).
 *               The sorted header turns dark with one green arrow and gets aria-sort (derived: Figma draws no sorted state).
 * loading       replaces the rows with the inline loader; error: message text replaces them in red (role="alert"); emptyMessage: text when there are no rows
 * footer        element under the table, usually <AppPager />
 * groupHeader   optional (row, rowIndex) => node | null: a full-width group row drawn before that row when it returns something
 *               (e.g. the first row of each status when the rows are ordered by status: "Pending (5)"). Derived: Figma draws no group rows.
 * Everything else (className, aria-label ...) goes to the outer block.
 * Sideways scrolling: when the columns are wider than the container only the middle columns scroll. The FIRST column stays fixed on the left
 *               (pin: false on it turns that off) and a column with `pin: 'right'` (the Action column, always the last one) stays fixed on the right.
 *               Fixed cells keep their own white background, line up with the header, and show a soft edge shadow only while content is hidden behind them.
 * Row hover is derived (not drawn in Figma). The last row has no bottom line: the frame's own border closes the table.
 */

const Block = styled('div')({ display: 'flex', flexDirection: 'column', width: '100%' });

// white frame with the 0.5px grey border and 8px radius; MUI's TableContainer scrolls sideways when the columns are wider
const EDGE_SHADOW = 'rgba(16, 24, 40, 0.18)';
const Frame = styled(TableContainer)({
  border: '0.5px solid var(--table-border)',
  borderRadius: 8,
  backgroundColor: '#ffffff',
  // fixed columns (data-pin on the cells): sticky inside this scroll box, opaque so the scrolling cells slide behind them; the header sits above the body cells
  '& [data-pin]': { position: 'sticky', zIndex: 1, backgroundColor: '#ffffff' },
  '& th[data-pin]': { zIndex: 2 },
  '& [data-pin="left"]': { left: 0 },
  '& [data-pin="right"]': { right: 0 },
  // edge shadow only while there is content hidden behind the fixed column (data-scroll-start / data-scroll-end are set by AppTable on scroll)
  '&[data-scroll-start="true"] [data-pin="left"]': { boxShadow: `6px 0 6px -6px ${EDGE_SHADOW}` },
  '&[data-scroll-end="true"] [data-pin="right"]': { boxShadow: `-6px 0 6px -6px ${EDGE_SHADOW}` },
});

// separate borders (not collapsed): in a collapsed table the cell lines of sticky cells do not travel with them
const Grid = styled(MuiTable)({ width: '100%', fontSize: 14, borderCollapse: 'separate', borderSpacing: 0 });

const HeadCell = styled(TableCell)({
  boxSizing: 'border-box',
  height: 34,
  padding: '0 16px',
  backgroundColor: '#ffffff',
  borderBottom: '0.5px solid var(--table-border)',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 600,
  lineHeight: 1.5,
  letterSpacing: 0,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  color: 'var(--table-head-text)',
  '&[aria-sort="ascending"], &[aria-sort="descending"]': { color: 'var(--table-sort-active)' },
});

// the header label and the 12px up/down icon, 4px apart; a real button so the keyboard can sort
const SortButton = styled(ButtonBase)({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  font: 'inherit',
  letterSpacing: 'inherit',
  textTransform: 'inherit',
  color: 'inherit',
  '&:hover': { color: 'var(--table-sort-active)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: 2, borderRadius: 2 },
});

const SortImage = styled('img')({ display: 'block', flexShrink: 0, width: 12, height: 12 });

const BodyCell = styled(TableCell)({
  boxSizing: 'border-box',
  height: 42,
  maxWidth: 'none',
  padding: '0 16px',
  overflow: 'visible',
  borderBottom: '0.5px solid var(--table-border)',
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 1.5,
  whiteSpace: 'nowrap',
  color: 'var(--table-text)',
});

const BodyRow = styled(TableRow)({
  '&:hover > td': { backgroundColor: 'var(--table-hover-bg)' },
});

const StateCell = styled(TableCell)({
  padding: 40,
  borderBottom: 'none',
  textAlign: 'center',
  fontFamily: 'inherit',
  fontSize: 14,
  lineHeight: 1.5,
  color: 'var(--field-caption)',
  whiteSpace: 'normal',
});

const ErrorText = styled('span')({ color: 'var(--field-error)' });

// group row (groupHeader): full width, light grey, SemiBold
const GroupCell = styled(TableCell)({
  boxSizing: 'border-box',
  height: 40,
  padding: '0 16px',
  borderBottom: '0.5px solid var(--table-border)',
  backgroundColor: 'var(--table-hover-bg)',
  fontFamily: 'inherit',
  fontSize: 13,
  fontWeight: 600,
  lineHeight: 1.5,
  color: 'var(--table-head-text)',
});

// first-column link: Blue/link, Medium (strong = SemiBold, as the invoice id in the Audit History list)
const LinkBase = styled(ButtonBase, { shouldForwardProp: (prop) => prop !== 'strong' })(({ strong }) => ({
  font: 'inherit',
  fontSize: 14,
  fontWeight: strong ? 600 : 500,
  lineHeight: 'normal',
  whiteSpace: 'nowrap',
  color: 'var(--table-link)',
  '&:hover': { textDecoration: 'underline' },
  '&.Mui-focusVisible': { outline: '2px solid var(--table-link)', outlineOffset: 2, borderRadius: 2 },
  // disabled: half faded, "not allowed" cursor (MUI turns pointer events off on disabled buttons, which would hide it; clicks are blocked below)
  '&.Mui-disabled': { opacity: 0.5, cursor: 'not-allowed', pointerEvents: 'auto', textDecoration: 'none' },
}));

/** Link in a cell: a button by default, or `component={Link} to=...` for a router link. `strong` = SemiBold. A disabled one ignores clicks. */
export const AppTableLink = ({ onClick, ...props }) => (
  <LinkBase
    {...props}
    onClick={(event) => {
      if (props.disabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
    }}
  />
);

// 18px Figma icon in a 26px hit area; the negative margin keeps the icon where Figma draws it
const ActionBase = styled(ButtonBase)({
  flexShrink: 0,
  width: 26,
  height: 26,
  margin: -4,
  borderRadius: 4,
  '&:hover': { backgroundColor: 'var(--menu-hover-bg)' },
  '&.Mui-focusVisible': { outline: '2px solid var(--field-focus)', outlineOffset: -1 },
  // disabled: half faded, "not allowed" cursor (MUI turns pointer events off on disabled buttons, which would hide it; a native disabled button never fires a click)
  '&.Mui-disabled': { opacity: 0.5, cursor: 'not-allowed', pointerEvents: 'auto', backgroundColor: 'transparent' },
  '& img': { display: 'block', width: 18, height: 18 },
});

const ACTION_ICONS = { edit: editIcon, delete: deleteIcon };

/** Icon button for the Actions column: icon "edit" | "delete"; `label` is required (screen readers and the tooltip). */
export const AppTableActionButton = ({ icon, label, ...rest }) => (
  <ActionBase aria-label={label} title={label} {...rest}>
    <img src={ACTION_ICONS[icon]} alt="" />
  </ActionBase>
);

// one arrow, same 12px box and 2px round stroke as the Figma up/down icon (derived: Figma draws no sorted state)
const SortArrow = ({ direction }) => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="shrink-0 text-(--table-sort-arrow)">
    <path
      d={direction === 'desc' ? 'M3.5 4.5L6 7L8.5 4.5' : 'M3.5 7.5L6 5L8.5 7.5'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const pathValue = (row, path) => String(path).split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), row);

const isEmpty = (value) => value === undefined || value === null || value === '';

const AppTable = ({
  columns,
  rows = [],
  rowKey = 'id',
  sortKey,
  sortDirection = 'asc',
  onSort,
  loading = false,
  error,
  emptyMessage,
  footer,
  groupHeader,
  ...rest
}) => {
  const { t } = useContext(LanguageContext);
  const keyOf = (row, index) => (typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] ?? index));
  const alignOf = (column) => column.align || 'left';
  const widthOf = (column) => (column.width ? { minWidth: column.width } : undefined);
  // fixed columns: the first one on the left (unless pin === false), a column with pin 'right' on the right
  const pinOf = (column, index) => (column.pin === 'right' ? 'right' : index === 0 && column.pin !== false ? 'left' : undefined);

  // data-scroll-start / data-scroll-end on the frame tell the CSS where content is hidden (set on the element: no re-render while scrolling)
  const frameRef = useRef(null);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const update = () => {
      frame.dataset.scrollStart = String(frame.scrollLeft > 0);
      frame.dataset.scrollEnd = String(Math.ceil(frame.scrollLeft + frame.clientWidth) < frame.scrollWidth);
    };
    update();
    frame.addEventListener('scroll', update, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(frame);
    if (frame.firstElementChild) observer?.observe(frame.firstElementChild);
    return () => {
      frame.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, []);

  const renderBody = () => {
    if (loading) {
      return <TableRow><StateCell colSpan={columns.length}><AppLoader variant="inline" message={t('loading', 'Loading...')} /></StateCell></TableRow>;
    }
    if (error) {
      return <TableRow><StateCell colSpan={columns.length}><ErrorText role="alert">{error}</ErrorText></StateCell></TableRow>;
    }
    if (rows.length === 0) {
      return <TableRow><StateCell colSpan={columns.length}>{emptyMessage ?? t('noRecords', 'No records found')}</StateCell></TableRow>;
    }
    return rows.map((row, rowIndex) => {
      const group = groupHeader?.(row, rowIndex);
      const body = (
        <BodyRow key={keyOf(row, rowIndex)}>
          {columns.map((column, columnIndex) => {
            const content = column.render ? column.render(row, rowIndex) : pathValue(row, column.key);
            return (
              <BodyCell key={column.key} align={alignOf(column)} sx={widthOf(column)} data-pin={pinOf(column, columnIndex)}>
                {isEmpty(content) ? '-' : content}
              </BodyCell>
            );
          })}
        </BodyRow>
      );
      if (group == null || group === false) return body;
      return (
        <Fragment key={keyOf(row, rowIndex)}>
          <TableRow><GroupCell colSpan={columns.length}>{group}</GroupCell></TableRow>
          {body}
        </Fragment>
      );
    });
  };

  return (
    <Block {...rest}>
      <Frame ref={frameRef}>
        <Grid aria-busy={loading || undefined}>
          <TableHead>
            <TableRow>
              {columns.map((column, columnIndex) => {
                const sorted = column.sortKey && column.sortKey === sortKey;
                const ariaSort = sorted ? (sortDirection === 'desc' ? 'descending' : 'ascending') : undefined;
                return (
                  <HeadCell key={column.key} align={alignOf(column)} sx={widthOf(column)} aria-sort={ariaSort} data-pin={pinOf(column, columnIndex)}>
                    {column.sortKey ? (
                      <SortButton onClick={() => onSort?.(column.sortKey)}>
                        {column.label}
                        {sorted ? <SortArrow direction={sortDirection} /> : <SortImage src={sortIcon} alt="" />}
                      </SortButton>
                    ) : column.label}
                  </HeadCell>
                );
              })}
            </TableRow>
          </TableHead>
          <TableBody>{renderBody()}</TableBody>
        </Grid>
      </Frame>
      {footer}
    </Block>
  );
};

export default AppTable;
