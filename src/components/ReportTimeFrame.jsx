import React, { useContext } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import AppDropdown from './AppDropdown';
import AppInputField from './AppInputField';
import { TIME_RANGES, fieldLabel, rangeDates, rangeLabel, rangeOptions } from '../pages/app/reportsUi';

/**
 * "Time Frame" of a report (report builder and run page): Date Field, Range, N (for "Last N ..." ranges), From, To.
 * `ranges` = GET /reports/ranges ({ key, label, needsN, needsDates }); without it the built-in list is used.
 * Relative ranges show their dates read-only when known (the database works them out again on each run); Custom makes From / To editable.
 * Props: definition (dateField, range, rangeN, from, to), fields (the catalog), ranges, onChange(patch).
 */
const ReportTimeFrame = ({ definition, fields, ranges, dateFields: dateFieldList, onChange, className = '' }) => {
  const { t } = useContext(LanguageContext);
  const dateFields = dateFieldList?.length ? dateFieldList : fields.filter((f) => f.type === 'date' || f.type === 'datetime');
  const range = definition.range || 'all-time';
  const list = ranges?.length ? ranges : TIME_RANGES.map((key) => ({ key, label: rangeLabel(key, t), needsN: false, needsDates: key === 'custom' }));
  const current = list.find((r) => r.key === range);
  const custom = !!current?.needsDates || range === 'custom';
  const needsN = !!current?.needsN;
  const shown = custom
    ? { from: definition.from || '', to: definition.to || '' }
    : ((current?.from && { from: current.from, to: current.to }) || rangeDates(range) || { from: '', to: '' });

  return (
    <fieldset className={`m-0 grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-(--table-border) p-3 sm:grid-cols-2 ${className}`}>
      <legend className="px-1 text-[13px] font-semibold text-(--pageheader-title)">{t('reportsTimeFrame', 'Time Frame')}</legend>
      <AppDropdown
        label={t('reportsDateField', 'Date Field')}
        searchable
        options={[
          { value: '', label: t('reportsNoneOption', 'None') },
          ...dateFields.map((f) => ({ value: f.key, label: fieldLabel(f, t) })),
        ]}
        value={definition.dateField || ''}
        onChange={(value) => onChange(value
          ? { dateField: value }
          : { dateField: null, range: 'all-time', rangeN: null, from: null, to: null })}
      />
      <AppDropdown
        label={t('reportsRange', 'Range')}
        searchable
        options={rangeOptions(list.map((r) => ({ ...r, label: r.label || rangeLabel(r.key, t) })), t)}
        value={range}
        disabled={!definition.dateField}
        onChange={(value) => {
          const next = list.find((r) => r.key === value);
          if (next?.needsDates) onChange({ range: value, rangeN: null, ...(rangeDates(range) || {}) });
          else onChange({ range: value, rangeN: next?.fixedN ?? (next?.needsN ? (definition.rangeN || 7) : null), from: null, to: null });
        }}
      />
      {needsN && (
        <AppInputField
          label={t('reportsRangeN', 'Number (N)')}
          type="number"
          value={String(definition.rangeN ?? '')}
          onChange={(value) => onChange({ rangeN: value === '' ? null : Math.max(1, Math.min(1000, Number(value))) })}
          disabled={!definition.dateField}
          placeholder="7"
        />
      )}
      <AppInputField
        label={t('reportsFrom', 'From')}
        type="date"
        value={shown.from}
        onChange={(value) => onChange({ from: value || null })}
        disabled={!definition.dateField || !custom}
        placeholder=""
      />
      <AppInputField
        label={t('reportsTo', 'To')}
        type="date"
        value={shown.to}
        onChange={(value) => onChange({ to: value || null })}
        disabled={!definition.dateField || !custom}
        placeholder=""
      />
    </fieldset>
  );
};

export default ReportTimeFrame;
