import { formatDate, formatDateTime } from '../../utils/dateTime';

/*
 * Shared helpers of the Reports pages (list, details, builder). A report = a type (invoices | invoice-history) and a definition
 * (backend openapi.ts ReportDefinition): columns, filters, show, time frame (dateField + range / from / to), groupBy, sortBy / sortDir.
 * Field keys and English labels come from GET /apps/{appId}/reports/fields; shared ones are translated with `reportField.<key>`.
 */

/** "Public" for others' reports, "My Report (Public | Private)" for the user's own. */
export const ownershipLabel = (report, t) => {
  if (!report.isOwner) return t('reportsOwnershipPublic', 'Public');
  return report.isPublic ? t('reportsOwnershipMinePublic', 'My Report (Public)') : t('reportsOwnershipMinePrivate', 'My Report (Private)');
};

/** Badge tone: the user's own reports in blue, public reports of others in green. */
export const ownershipTone = (report) => (report.isOwner ? 'info' : 'success');

export const REPORT_KINDS = ['invoices', 'invoice-history', 'gp-po-lines', 'gp-po-imputation'];

/** Kinds offered in the builder: the PO kinds exist for GP only. */
export const kindsFor = (appId) => (String(appId).toUpperCase() === 'GP' ? REPORT_KINDS : REPORT_KINDS.slice(0, 2));

export const reportKindLabel = (kind, t) => ({
  'invoice-history': t('reportsKindHistory', 'Invoice History'),
  'gp-po-lines': t('reportsKindPoLines', 'PO Lines with Linked Invoice'),
  'gp-po-imputation': t('reportsKindPoImputation', 'PO Imputation with Linked Invoice'),
}[kind] || t('reportsKindInvoices', 'Invoices'));

export const reportKindHint = (kind, t) => ({
  'invoice-history': t('reportsKindHistoryHint', 'One row per field change of an invoice: who changed what, when, old and new value.'),
  'gp-po-lines': t('reportsKindPoLinesHint', 'One row per purchase order line, with the fields of its linked invoice.'),
  'gp-po-imputation': t('reportsKindPoImputationHint', 'One row per purchase order imputation, with the fields of its linked invoice.'),
}[kind] || t('reportsKindInvoicesHint', 'One row per invoice, with any of its fields.'));

/** Label of a field (catalog entry or { key, label }): shared fields are translated, the app's own columns keep the catalog text. */
export const fieldLabel = (field, t) => (field ? t(`reportField.${field.key}`, field.label) : '');

export const FIELD_GROUPS = ['history', 'po', 'imputation', 'invoice', 'app'];

export const fieldGroupLabel = (group, t, appName) => {
  if (group === 'history') return t('reportsGroupHistory', 'History Data');
  if (group === 'po') return t('reportsGroupPo', 'Purchase Order Data');
  if (group === 'imputation') return t('reportsGroupImputation', 'PO Imputation Data');
  if (group === 'invoice') return t('reportsGroupInvoice', 'Invoice: Info');
  return t('reportsGroupApp', '{app} fields').replace('{app}', appName || t('reportsGroupAppDefault', 'Application'));
};

export const FIELD_TYPES = ['text', 'number', 'date', 'boolean'];

/** Type filter of the Fields panel: dates and timestamps are one group. */
export const fieldTypeGroup = (type) => (type === 'datetime' ? 'date' : type);

export const fieldTypeLabel = (type, t) => ({
  text: t('reportsTypeText', 'Text'),
  number: t('reportsTypeNumber', 'Number'),
  date: t('reportsTypeDate', 'Date'),
  boolean: t('reportsTypeBoolean', 'Yes / No'),
}[fieldTypeGroup(type)] || type);

const OPERATORS_BY_TYPE = {
  text: ['equals', 'not-equals', 'contains', 'not-contains', 'starts-with', 'is-empty', 'is-not-empty'],
  number: ['equals', 'not-equals', 'less-than', 'greater-than', 'less-or-equal', 'greater-or-equal', 'is-empty', 'is-not-empty'],
  date: ['equals', 'not-equals', 'less-than', 'greater-than', 'less-or-equal', 'greater-or-equal', 'is-empty', 'is-not-empty'],
  boolean: ['equals', 'not-equals', 'is-empty', 'is-not-empty'],
};

/** Operators the database accepts for a field type (app.ufn_report_condition). */
export const operatorsFor = (type) => OPERATORS_BY_TYPE[fieldTypeGroup(type)] || OPERATORS_BY_TYPE.text;

export const operatorNeedsValue = (operator) => operator !== 'is-empty' && operator !== 'is-not-empty';

export const operatorLabel = (operator, t) => ({
  equals: t('reportsOpEquals', 'equals'),
  'not-equals': t('reportsOpNotEquals', 'not equal to'),
  contains: t('reportsOpContains', 'contains'),
  'not-contains': t('reportsOpNotContains', 'does not contain'),
  'starts-with': t('reportsOpStartsWith', 'starts with'),
  'less-than': t('reportsOpLessThan', 'less than'),
  'greater-than': t('reportsOpGreaterThan', 'greater than'),
  'less-or-equal': t('reportsOpLessOrEqual', 'less or equal'),
  'greater-or-equal': t('reportsOpGreaterOrEqual', 'greater or equal'),
  'is-empty': t('reportsOpIsEmpty', 'is empty'),
  'is-not-empty': t('reportsOpIsNotEmpty', 'is not empty'),
}[operator] || operator);

export const TIME_RANGES = [
  'all-time', 'custom', 'today', 'yesterday', 'this-week', 'last-week', 'this-month', 'last-month', 'this-quarter', 'last-quarter',
  'this-year', 'last-year', 'last-7-days', 'last-30-days', 'last-60-days', 'last-90-days', 'last-120-days',
];

export const rangeLabel = (range, t) => ({
  'all-time': t('reportsRangeAllTime', 'All Time'),
  custom: t('reportsRangeCustom', 'Custom'),
  today: t('reportsRangeToday', 'Today'),
  yesterday: t('reportsRangeYesterday', 'Yesterday'),
  'this-week': t('reportsRangeThisWeek', 'This Week'),
  'last-week': t('reportsRangeLastWeek', 'Last Week'),
  'this-month': t('reportsRangeThisMonth', 'This Month'),
  'last-month': t('reportsRangeLastMonth', 'Last Month'),
  'this-quarter': t('reportsRangeThisQuarter', 'This Quarter'),
  'last-quarter': t('reportsRangeLastQuarter', 'Last Quarter'),
  'this-year': t('reportsRangeThisYear', 'This Year'),
  'last-year': t('reportsRangeLastYear', 'Last Year'),
  'last-7-days': t('reportsRangeLast7', 'Last 7 Days'),
  'last-30-days': t('reportsRangeLast30', 'Last 30 Days'),
  'last-60-days': t('reportsRangeLast60', 'Last 60 Days'),
  'last-90-days': t('reportsRangeLast90', 'Last 90 Days'),
  'last-120-days': t('reportsRangeLast120', 'Last 120 Days'),
}[range] || range);

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utcDay = (y, m, d) => new Date(Date.UTC(y, m, d));

/**
 * From / To (YYYY-MM-DD) of a relative range, for display only: the database resolves the range on each run with its
 * own date (UTC), the same rules as here. Weeks start on Monday. null for all-time / custom.
 */
export const rangeDates = (range, now = new Date()) => {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const d = now.getUTCDate();
  const today = utcDay(y, m, d);
  const days = (n) => utcDay(y, m, d - n);
  const weekStart = utcDay(y, m, d - ((today.getUTCDay() + 6) % 7));
  const q = Math.floor(m / 3) * 3;
  const span = (from, to) => ({ from: ymd(from), to: ymd(to) });
  switch (range) {
    case 'today': return span(today, today);
    case 'yesterday': return span(days(1), days(1));
    case 'this-week': return span(weekStart, new Date(weekStart.getTime() + 6 * 86400000));
    case 'last-week': return span(new Date(weekStart.getTime() - 7 * 86400000), new Date(weekStart.getTime() - 86400000));
    case 'this-month': return span(utcDay(y, m, 1), utcDay(y, m + 1, 0));
    case 'last-month': return span(utcDay(y, m - 1, 1), utcDay(y, m, 0));
    case 'this-quarter': return span(utcDay(y, q, 1), utcDay(y, q + 3, 0));
    case 'last-quarter': return span(utcDay(y, q - 3, 1), utcDay(y, q, 0));
    case 'this-year': return span(utcDay(y, 0, 1), utcDay(y, 11, 31));
    case 'last-year': return span(utcDay(y - 1, 0, 1), utcDay(y - 1, 11, 31));
    case 'last-7-days': return span(days(6), today);
    case 'last-30-days': return span(days(29), today);
    case 'last-60-days': return span(days(59), today);
    case 'last-90-days': return span(days(89), today);
    case 'last-120-days': return span(days(119), today);
    default: return null;
  }
};

/** Starting definition (v2) of a new report: a few useful columns, newest first. */
export const newDefinition = (kind) => {
  const base = {
    version: 2, format: 'tabular', filters: [], filterLogic: '', show: 'all', groupings: [], summaries: {},
    showDetails: true, subtotals: true, grandTotal: true, rangeN: null, from: null, to: null, sortBy: null, sortDir: 'asc',
  };
  if (kind === 'invoice-history') {
    return { ...base, columns: ['invoice_code', 'edit_date', 'edited_by', 'field_event', 'old_value', 'new_value'], dateField: 'edit_date', range: 'last-30-days', sortBy: 'edit_date', sortDir: 'desc' };
  }
  if (kind === 'gp-po-lines' || kind === 'gp-po-imputation') {
    return { ...base, columns: ['invoice_code', 'po_number'], dateField: 'created_at', range: 'all-time' };
  }
  return { ...base, columns: ['invoice_code', 'reception_date', 'vendor_name', 'amount', 'status'], dateField: 'reception_date', range: 'all-time' };
};

/** A saved definition with every key present (older v1 definitions: groupBy becomes one grouping, filter values become text). */
export const fullDefinition = (definition, kind) => {
  const stored = definition || {};
  const full = { ...newDefinition(kind), columns: [], dateField: null, range: 'all-time', ...stored };
  if (!Array.isArray(full.groupings)) full.groupings = [];
  if (full.groupings.length === 0 && stored.groupBy) full.groupings = [{ field: stored.groupBy, sort: 'asc' }];
  delete full.groupBy;
  full.filters = (full.filters || []).map((f, i) => ({ unlocked: true, ...f, id: f.id || `f${i + 1}` }));
  full.summaries = full.summaries || {};
  full.filterLogic = full.filterLogic || '';
  if (!full.sortDir) full.sortDir = 'asc';
  return full;
};

/** A definition as the API accepts it: no null / empty optional keys, v2 only, summaries of shown columns, filters with the API's keys. */
export const wireDefinition = (definition) => {
  const d = { ...definition, version: 2 };
  delete d.groupBy;
  Object.keys(d).forEach((key) => { if (d[key] === null || d[key] === undefined) delete d[key]; });
  if (!String(d.filterLogic || '').trim()) delete d.filterLogic;
  d.summaries = Object.fromEntries(Object.entries(d.summaries || {}).filter(([k]) => (d.columns || []).includes(k)));
  d.filters = (d.filters || []).map(({ id, field, operator, value, unlocked }) => ({ id, field, operator, value, unlocked }));
  return d;
};

export const SUMMARY_FUNCS = ['sum', 'avg', 'min', 'max', 'count'];
export const GRANULARITIES = ['day', 'week', 'month', 'quarter', 'year'];

export const summaryLabel = (fn, t) => ({
  sum: t('reportsSumSum', 'Sum'),
  avg: t('reportsSumAvg', 'Average'),
  min: t('reportsSumMin', 'Min'),
  max: t('reportsSumMax', 'Max'),
  count: t('reportsSumCount', 'Record count'),
}[fn] || fn);

export const granularityLabel = (g, t) => ({
  day: t('reportsGranDay', 'Day'),
  week: t('reportsGranWeek', 'Week'),
  month: t('reportsGranMonth', 'Month'),
  'calendar-month': t('reportsGranCalMonth', 'Calendar Month'),
  quarter: t('reportsGranQuarter', 'Quarter'),
  'calendar-quarter': t('reportsGranCalQuarter', 'Calendar Quarter'),
  year: t('reportsGranYear', 'Year'),
  'fiscal-quarter': t('reportsGranFiscalQuarter', 'Fiscal Quarter'),
  'fiscal-year': t('reportsGranFiscalYear', 'Fiscal Year'),
  'day-of-week': t('reportsGranDayOfWeek', 'Day of Week'),
  'day-of-month': t('reportsGranDayOfMonth', 'Day of Month'),
}[g] || g);

/** Range group heading (the API's `group`): translated when known. */
export const rangeGroupLabel = (group, t) => ({
  Custom: t('reportsRangeGroupCustom', 'Custom'),
  Day: t('reportsRangeGroupDay', 'Day'),
  Week: t('reportsRangeGroupWeek', 'Week'),
  Month: t('reportsRangeGroupMonth', 'Month'),
  Quarter: t('reportsRangeGroupQuarter', 'Quarter'),
  Year: t('reportsRangeGroupYear', 'Year'),
  'Fiscal Quarter': t('reportsRangeGroupFiscalQuarter', 'Fiscal Quarter'),
  'Fiscal Year': t('reportsRangeGroupFiscalYear', 'Fiscal Year'),
  Days: t('reportsRangeGroupDays', 'Days'),
  'Last / Next N': t('reportsRangeGroupLastNext', 'Last / Next N'),
  'N Ago': t('reportsRangeGroupNAgo', 'N Ago'),
}[group] || group);

/** Range drop-down options in their groups: a disabled heading row before each group. */
export const rangeOptions = (ranges, t) => {
  const out = [];
  let last = null;
  ranges.forEach((r) => {
    if (r.group && r.group !== last) {
      out.push({ value: `__group:${r.group}`, label: `— ${rangeGroupLabel(r.group, t)} —`, disabled: true });
      last = r.group;
    }
    out.push({ value: r.key, label: r.label, searchText: `${r.label} ${r.group || ''}` });
  });
  return out;
};

/** Summary functions a column type may have: numbers all, dates min / max, everything count. */
export const summaryFuncsFor = (type) => {
  const group = fieldTypeGroup(type);
  if (group === 'number') return SUMMARY_FUNCS;
  if (group === 'date') return ['min', 'max', 'count'];
  return ['count'];
};

/** Text of a column's summary values: "Sum 58,000 · Avg 14,500". */
export const summaryText = (values, type, t) => {
  if (!values) return '';
  return SUMMARY_FUNCS.filter((fn) => values[fn] !== undefined && values[fn] !== null)
    .map((fn) => `${summaryLabel(fn, t)} ${fn === 'count' ? values[fn] : formatCell(values[fn], fn === 'avg' ? 'number' : type, t)}`)
    .join(' · ');
};

/** Show options: invoices assigned to the user, or (history) changes the user made. */
export const showLabel = (show, kind, t) => {
  if (show === 'mine') return kind === 'invoice-history' ? t('reportsShowMyChanges', 'My changes') : t('reportsShowMine', 'My assigned invoices');
  return kind === 'invoice-history' ? t('reportsShowAllChanges', 'All changes') : t('reportsShowAll', 'All invoices');
};

/** A result value as text for its column type. */
export const formatCell = (value, type, t) => {
  if (value === null || value === undefined || value === '') return '';
  if (type === 'date') return formatDate(value, '');
  if (type === 'datetime') return formatDateTime(value, '');
  if (type === 'boolean') return value ? t('yes', 'Yes') : t('no', 'No');
  if (type === 'number') return typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(value);
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

/** "Status equals Pending, Approved" for the Filtered By box. */
export const filterText = (filter, fieldsByKey, t) => {
  const field = fieldsByKey[filter.field] || { key: filter.field, label: filter.field };
  const shown = Array.isArray(filter.value) ? filter.value.join(', ') : filter.value;
  const value = operatorNeedsValue(filter.operator) ? ` "${shown}"` : '';
  return `${fieldLabel(field, t)} ${operatorLabel(filter.operator, t)}${value}`;
};

/** Error text of an API call (the API message when there is one). */
export const apiErrorText = (err, fallback) => err?.response?.data?.message || fallback;
