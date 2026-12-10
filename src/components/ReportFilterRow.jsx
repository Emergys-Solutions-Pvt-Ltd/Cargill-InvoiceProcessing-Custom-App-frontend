import React from 'react';
import AppDropdown from './AppDropdown';
import AppInputField from './AppInputField';
import { AppTableActionButton } from './AppTable';
import { fieldLabel, fieldTypeGroup, operatorLabel, operatorNeedsValue, operatorsFor } from '../pages/app/reportsUi';

/**
 * One filter condition: Field / Operator / Value and a remove button. Used by the report builder and the invoice list View editor.
 * filter { field, operator, value }; fields [{ key, label, type }]; fieldsByKey { key: field }; onChange(partial); onRemove(); t.
 * A boolean field offers Yes / No; is-empty / is-not-empty take no value.
 */
const ReportFilterRow = ({ filter, fields, fieldsByKey, onChange, onRemove, t }) => {
  const field = fieldsByKey[filter.field];
  const type = field?.type || 'text';
  const operators = operatorsFor(type);
  const placeholder = {
    date: 'YYYY-MM-DD', number: '0',
  }[fieldTypeGroup(type)] || t('reportsValueHint', 'Value (commas separate several)');

  return (
    <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto]">
      <AppDropdown
        label={t('reportsField', 'Field')}
        searchable
        options={fields.map((f) => ({ value: f.key, label: fieldLabel(f, t) }))}
        value={filter.field}
        onChange={(key) => {
          const nextType = fieldsByKey[key]?.type || 'text';
          onChange({ field: key, operator: operatorsFor(nextType).includes(filter.operator) ? filter.operator : 'equals', value: '' });
        }}
      />
      <AppDropdown
        label={t('reportsOperator', 'Operator')}
        options={operators.map((op) => ({ value: op, label: operatorLabel(op, t) }))}
        value={filter.operator}
        onChange={(operator) => onChange({ operator })}
      />
      {fieldTypeGroup(type) === 'boolean' && operatorNeedsValue(filter.operator) ? (
        <AppDropdown
          label={t('reportsValue', 'Value')}
          options={[{ value: 'true', label: t('yes', 'Yes') }, { value: 'false', label: t('no', 'No') }]}
          value={filter.value}
          onChange={(value) => onChange({ value })}
        />
      ) : (
        <AppInputField
          label={t('reportsValue', 'Value')}
          value={operatorNeedsValue(filter.operator) ? filter.value : ''}
          onChange={(value) => onChange({ value })}
          placeholder={placeholder}
          disabled={!operatorNeedsValue(filter.operator)}
          inputProps={{ maxLength: 2000 }}
        />
      )}
      <div className="flex h-8 items-center px-1">
        <AppTableActionButton icon="delete" label={t('reportsRemoveFilter', 'Remove filter')} onClick={onRemove} />
      </div>
    </div>
  );
};

export default ReportFilterRow;
