import React from 'react';
import { styled } from '@mui/material/styles';

/*
 * Bar above a table: Figma "LATAM Invoice Workflow" > Audit History - List (node 10:9239) and the CCPP list (10:11370).
 * Search on the left; filters and action buttons on the right, 16px apart. Layout only: the parts are their own components.
 *
 *   <AppTableToolbar
 *     search={<AppSearchInput value={query} onChange={setQuery} />}
 *     filters={<AppDropdown labelPosition="inline" label={t('status', 'Status')} options={statusOptions} value={status} onChange={setStatus} />}
 *     actions={(
 *       <>
 *         <AppButton variant="secondary" size="xs" startIcon={<img src={uploadIcon} alt="" />}>{t('bulkUpload', 'Bulk Upload')}</AppButton>
 *         <AppButton size="xs" startIcon={<img src={plusIcon} alt="" />}>{t('createInvoice', 'Create Invoice')}</AppButton>
 *       </>
 *     )} />
 *
 * search    the search box (SearchInput)
 * filters   one or more filter Dropdowns (labelPosition="inline")
 * actions   the Buttons (size "xs" is the Figma 34px toolbar button; the upload / plus icons are in src/assets/icons/table)
 * Any of the three can be left out. The bar wraps on narrow screens. It adds no outer margin: space it from the table with
 * a utility class (Figma: 16px on the Audit History page, 24px on the CCPP list), e.g. className="mb-4".
 * Everything else (className, id ...) goes to the root.
 */

const Bar = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 16,
  width: '100%',
});

const Group = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  flexWrap: 'wrap',
  gap: 16,
  marginLeft: 'auto',
});

const AppTableToolbar = ({ search, filters, actions, ...rest }) => (
  <Bar {...rest}>
    {search}
    {(filters || actions) && <Group>{filters}{actions}</Group>}
  </Bar>
);

export default AppTableToolbar;
