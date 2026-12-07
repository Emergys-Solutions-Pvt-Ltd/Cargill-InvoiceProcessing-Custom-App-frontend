import React, { useContext } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import AppDropdown from './AppDropdown';
import AppInputField from './AppInputField';
import { TIME_RANGES, fieldLabel, rangeDates, rangeLabel } from '../pages/app/reportsUi';

/**
 * "Time Frame" of a report (report builder and details page): Date Field, Range, From, To.
 * Relative ranges show their dates read-only (the database works them out again on each run); Custom makes From / To editable.
 * Props: definition (dateField, range, from, to), fields (the catalog), onChange(patch).
 */
const ReportTimeFrame = ({ definition, fields, onChange, className = '' }) => {
  const { t } = useContext(LanguageContext);
  const dateFields = fields.filter((f) => f.type === 'date' || f.type === 'datetime');
  const range = definition.range || 'all-time';
  const custom = range === 'custom';
  const shown = custom ? { from: definition.from || '', to: definition.to || '' } : (rangeDates(range) || { from: '', to: '' });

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
          : { dateField: null, range: 'all-time', from: null, to: null, ...(definition.sortBy === definition.dateField ? { sortBy: null } : {}) })}
      />
      <AppDropdown
        label={t('reportsRange', 'Range')}
        options={TIME_RANGES.map((r) => ({ value: r, label: rangeLabel(r, t) }))}
        value={range}
        disabled={!definition.dateField}
        onChange={(value) => onChange(value === 'custom'
          ? { range: value, ...(rangeDates(range) || {}) }
          : { range: value, from: null, to: null })}
      />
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
