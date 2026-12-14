import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { LanguageContext } from '../context/LanguageContext';
import { useStatuses } from '../services/statuses';
import AppTable, { AppTableLink } from './AppTable';
import AppStatusBadge from './AppStatusBadge';
import { fieldLabel, formatCell, summaryText } from '../pages/app/reportsUi';

/**
 * Result of a report run (POST /reports/preview and /reports/{id}/run -> ReportRun), shared by the builder preview and the run page.
 * - detail rows (result.data) in columns; "invoice_code" opens the invoice; "status" is a badge
 * - groupings (up to 2 levels): a header row before the first row of each group, nested by `groupHeaders[].path`, with the record count
 *   and (subtotals on) the column summaries
 * - Show Details off: only the group header rows (one row per group, summaries in the column cells)
 * - Grand total row (grandTotal on): after the last detail row of the LAST page
 * Props: result, appId, page, onSort / sortKey / sortDirection (omit onSort = not sortable), loading, error, emptyMessage, footer.
 */

const sameValue = (a, b) => (a ?? null) === (b ?? null);

const ReportResultTable = ({
  result, appId, page = 1, sortKey, sortDirection, onSort, loading, error, emptyMessage, footer,
}) => {
  const { t } = useContext(LanguageContext);
  const statuses = useStatuses();

  const columnsMeta = result?.columns || [];
  const groupings = result?.groupings || [];
  const headers = result?.groupHeaders || [];
  const options = result?.options || {};
  const showDetails = options.showDetails !== false;
  const subtotals = options.subtotals !== false;
  const showGrand = options.grandTotal !== false && !!result?.grandTotal;
  const typeOf = Object.fromEntries(columnsMeta.map((c) => [c.key, c.type]));
  const lastPage = !result || page >= (result.totalPages || 1);

  const groupValue = (level, value) => {
    const g = groupings[level - 1];
    if (value === null || value === undefined || value === '') return t('reportsEmptyValue', '(empty)');
    return g && !g.granularity ? formatCell(value, g.type, t) || String(value) : String(value);
  };

  const findHeader = (level, row) => headers.find((h) => h.level === level
    && sameValue(h.path[0], row.__g1) && (level === 1 || sameValue(h.path[1], row.__g2)));

  const headerLine = (header, level, row) => {
    const g = groupings[level - 1];
    const count = header ? header.count : undefined;
    const sums = subtotals && header?.summary
      ? Object.entries(header.summary).map(([key, values]) => `${fieldLabel({ key, label: key }, t)}: ${summaryText(values, typeOf[key], t)}`).join('  |  ')
      : '';
    return (
      <div key={level} className={level === 2 ? 'pl-5 font-medium' : ''}>
        {fieldLabel(g || { key: '', label: '' }, t)}: {groupValue(level, level === 1 ? row.__g1 : row.__g2)}
        {count !== undefined ? ` (${count})` : ''}
        {sums && <span className="ml-3 font-normal text-(--text-secondary)">{sums}</span>}
      </div>
    );
  };

  const groupHeader = groupings.length && showDetails ? (row, index, all = result.data) => {
    const prev = index > 0 ? all[index - 1] : null;
    const newG1 = !prev || !sameValue(prev.__g1, row.__g1);
    const newG2 = groupings.length > 1 && (newG1 || !sameValue(prev.__g2, row.__g2));
    if (!newG1 && !newG2) return null;
    return (
      <>
        {newG1 && headerLine(findHeader(1, row), 1, row)}
        {newG2 && headerLine(findHeader(2, row), 2, row)}
      </>
    );
  } : undefined;

  const totalLabel = t('reportsGrandTotalCount', 'Grand total ({count})').replace('{count}', String(result?.grandTotal?.count ?? result?.totalItems ?? 0));
  const cellOf = (c, index, row) => {
    if (row.__total || row.__header) {
      const header = row.__header;
      if (index === 0) {
        if (row.__total) return <strong>{totalLabel}</strong>;
        const g = groupings[header.level - 1];
        const value = header.path[header.level - 1];
        return (
          <span className={header.level === 2 ? 'pl-5' : 'font-semibold'}>
            {fieldLabel(g || { key: '', label: '' }, t)}: {groupValue(header.level, value)} ({header.count})
          </span>
        );
      }
      const values = (row.__total ? result.grandTotal.summary : header.summary)?.[c.key];
      return values ? summaryText(values, c.type, t) : '';
    }
    const text = formatCell(row[c.key], c.type, t);
    if (c.key === 'invoice_code' && text && appId) {
      return <AppTableLink strong component={Link} to={`/app/${appId}/invoices/${encodeURIComponent(text)}`}>{text}</AppTableLink>;
    }
    if (c.key === 'status' && text) {
      const status = statuses.find((s) => s.code === row[c.key]);
      return <AppStatusBadge tone={status?.color || 'neutral'}>{t(`status${row[c.key]}`, status?.name || text)}</AppStatusBadge>;
    }
    return text;
  };

  const columns = columnsMeta.map((c, index) => ({
    key: c.key,
    label: fieldLabel(c, t),
    sortKey: onSort && showDetails ? c.key : undefined,
    render: (row) => cellOf(c, index, row),
  }));

  let rows = [];
  if (result) {
    if (showDetails) {
      rows = [...result.data];
      if (showGrand && lastPage && result.data.length > 0) rows.push({ __total: true });
    } else {
      rows = headers.map((h) => ({ __header: h }));
      if (showGrand && headers.length > 0) rows.push({ __total: true });
    }
  }

  rows = rows.map((row, i) => ({ ...row, __k: i }));

  return (
    <AppTable
      columns={columns.length ? columns : [{ key: 'none', label: '' }]}
      rows={rows}
      rowKey={(row) => row.__k}
      sortKey={sortKey || undefined}
      sortDirection={sortDirection}
      onSort={onSort}
      loading={loading}
      error={error || undefined}
      emptyMessage={emptyMessage}
      groupHeader={groupHeader ? (row, index) => (row.__total ? null : groupHeader(row, index, rows)) : undefined}
      footer={footer}
    />
  );
};

export default ReportResultTable;
