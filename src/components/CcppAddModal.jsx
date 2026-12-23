import React, { useContext, useState } from 'react';
import { Calendar } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';
import AppModal, { AppModalHeader, AppModalBody, AppModalFooter } from './AppModal';
import AppButton from './AppButton';
import AppInputField from './AppInputField';
import AppReadOnlyField from './AppReadOnlyField';
import chevronIcon from '../assets/icons/table/dropdown-chevron.svg';

/*
 * "Add New Entry" modal of the CCPP tab: Figma "LATAM Invoice Workflow" > Add New Entry (nodes 82:11491 screen, 82:11692 modal).
 * 640px modal (compact footer, 8px radius), a 385px scrolling area with 8 sections and 2 columns of fields.
 *
 *   <CcppAddModal invoiceNumber="INV-2026-00419" saving={saving} onClose={close} onSubmit={(body) => post(body)} />
 *
 * onSubmit(body)   body is the CcppInput of the API (only the fields that were filled; empty ones are left out). The caller closes the
 *                  modal on success and keeps it open on failure, so nothing typed is lost.
 * errors           400 fieldErrors by field id ({ name: 'Too long (max 80 characters)' }): the reason is drawn under the field, red.
 * onClearError(id)  called when a field with an error is edited, so the caller can drop that error.
 * invoiceNumber    the invoice the row is added to, shown in the read-only "Linked Invoice" box (it is not sent: the URL carries it).
 *
 * Derived (not in Figma): Product and Status are drawn nowhere but the API requires them, so they are the first two fields (marked *)
 * and Add stays disabled until both are filled. The dropdown-looking fields (chevron) are typed text, because the API has no option
 * lists for them. Figma's "Select Line" is the API `takeLine` and "Order Line" is `line`; "Quantity" is `value` (decision D-FE-025).
 * The API fields km, tons, unitRate, kmFc, tonsFc, legalDocIssuer and originDestinationDrei have no place in Figma and are not sent.
 */

// kind: text (default) | number | date | chevron (typed text with the chevron of a dropdown) | invoice (read-only Linked Invoice)
// max: the API's maximum length; placeholder 'select' draws "Select" instead of "Enter" (as Figma does)
const SECTIONS = [
  {
    id: 'identification',
    fields: [
      { id: 'product', required: true, max: 100 },
      { id: 'status', required: true, max: 50 },
      { id: 'name', max: 100 },
      { id: 'uniqueCcpp', max: 255 },
      { id: 'ownerLegacyId', max: 1000 },
      { id: 'userLegacyId', max: 50 },
    ],
  },
  {
    id: 'order',
    fields: [
      { id: 'takeLine', max: 100 },
      { id: 'receiptNumber', max: 20 },
      { id: 'receiptType', max: 20 },
      { id: 'orderType', max: 20 },
      { id: 'orderNumber', max: 20 },
      { id: 'line', kind: 'number' },
      { id: 'receiptDate', kind: 'date' },
      { id: 'receiptDetail', max: 255 },
      { id: 'linkedInvoice', kind: 'invoice', full: true },
    ],
  },
  {
    id: 'business',
    fields: [
      { id: 'cia', max: 20 },
      { id: 'cuit', kind: 'chevron', max: 20 },
      { id: 'ab', max: 20 },
      { id: 'province', kind: 'chevron', max: 255 },
      { id: 'bp', max: 50 },
      { id: 'cc', max: 50 },
      { id: 'account', max: 20 },
      { id: 'aux', max: 20 },
    ],
  },
  {
    id: 'status',
    fields: [
      { id: 'status1', max: 50 },
      { id: 'status2', max: 50 },
      { id: 'matching', max: 20, full: true },
    ],
  },
  {
    id: 'legacy',
    fields: [
      { id: 'praclo', kind: 'chevron', max: 20, placeholder: 'select' },
      { id: 'praptd', kind: 'chevron', max: 20, placeholder: 'select' },
      { id: 'pruorg', kind: 'chevron', max: 20, placeholder: 'select' },
      { id: 'prdgl', kind: 'chevron', max: 50, placeholder: 'select' },
    ],
  },
  {
    id: 'quantities',
    fields: [
      { id: 'value', kind: 'number' },
      { id: 'closedQuantity', kind: 'number' },
      { id: 'pendingQuantity', kind: 'number' },
      { id: 'totalQuantity', kind: 'number' },
      { id: 'lineAmount', kind: 'number' },
      { id: 'pendingAmount', kind: 'number' },
      { id: 'orderTotalAmount', kind: 'number' },
      { id: 'closedAmount', max: 20 },
      { id: 'matchedAmount', max: 20 },
      { id: 'currency', max: 10 },
    ],
  },
  {
    id: 'tax',
    fields: [
      { id: 'fiscalZone', kind: 'chevron', max: 100, placeholder: 'select' },
      { id: 'taxArea', kind: 'chevron', max: 255, placeholder: 'select' },
      { id: 'withholdingCode', kind: 'chevron', max: 255, placeholder: 'select' },
      { id: 'withholdingConcept', kind: 'chevron', max: 255, placeholder: 'select' },
      { id: 'iibbOrigin', kind: 'chevron', max: 100, placeholder: 'select' },
      { id: 'iibbDestination', kind: 'chevron', max: 100, placeholder: 'select' },
      { id: 'gcia', kind: 'chevron', max: 100, placeholder: 'select' },
      { id: 'vat', kind: 'chevron', max: 100, placeholder: 'select' },
      { id: 'suss', kind: 'chevron', max: 100, placeholder: 'select' },
      { id: 'municipality', kind: 'chevron', max: 100, placeholder: 'select' },
      { id: 'thirdJurisdiction', kind: 'chevron', max: 255, placeholder: 'select', full: true },
    ],
  },
  {
    id: 'notes',
    fields: [
      { id: 'lineDescription', max: 10000 },
      { id: 'observation', max: 10000 },
    ],
  },
];

const FIELDS = SECTIONS.flatMap((section) => section.fields).filter((field) => field.kind !== 'invoice');

const emptyForm = () => Object.fromEntries(FIELDS.map((field) => [field.id, '']));

// the request body: only filled fields (the API turns a missing optional field into null)
const toBody = (form) => {
  const body = {};
  FIELDS.forEach(({ id }) => {
    const value = String(form[id] ?? '').trim();
    if (value !== '') body[id] = value;
  });
  return body;
};

const ChevronMark = () => <img src={chevronIcon} alt="" aria-hidden="true" width={12} height={12} />;
const CalendarMark = () => <Calendar size={12} aria-hidden="true" />;

const CcppAddModal = ({ invoiceNumber, saving = false, errors = {}, onClearError, onClose, onSubmit }) => {
  const { t } = useContext(LanguageContext);
  const [form, setForm] = useState(emptyForm);

  const setValue = (id, value) => {
    setForm((current) => ({ ...current, [id]: value }));
    if (errors[id]) onClearError?.(id);
  };
  const ready = form.product.trim() !== '' && form.status.trim() !== '';

  const renderField = (field) => {
    const label = t(`ccppAdd.fields.${field.id}`, field.id) + (field.required ? ' *' : '');
    const cell = field.full ? 'col-span-2 max-[480px]:col-span-1' : '';

    if (field.kind === 'invoice') {
      return (
        <div key={field.id} className={cell}>
          <AppReadOnlyField label={label} value={invoiceNumber} icon="chevron" />
        </div>
      );
    }

    const common = {
      label,
      value: form[field.id],
      onChange: (text) => setValue(field.id, text),
      placeholder: field.placeholder === 'select' ? t('select', 'Select') : undefined,
      disabled: saving,
      error: !!errors[field.id],
      helperText: errors[field.id] || undefined,
    };

    if (field.kind === 'number') {
      return <div key={field.id} className={cell}><AppInputField {...common} type="number" inputProps={{ step: '0.01' }} /></div>;
    }
    if (field.kind === 'date') {
      return (
        <div key={field.id} className={cell}>
          <AppInputField {...common} type="date" className="ccpp-date-field" endAdornment={<CalendarMark />} />
        </div>
      );
    }
    return (
      <div key={field.id} className={cell}>
        <AppInputField
          {...common}
          inputProps={{ maxLength: field.max }}
          endAdornment={field.kind === 'chevron' ? <ChevronMark /> : undefined}
        />
      </div>
    );
  };

  return (
    <AppModal width={640} density="compact" radius={8} onClose={saving ? undefined : onClose}>
      <AppModalHeader title={t('gpDetails.addCcppEntry', 'Add New Entry')} />
      <AppModalBody className="h-[433px]">
        <div className="gp-form-scroll flex h-full -mr-[19px] flex-col gap-4 overflow-y-auto pr-[14px]">
          {SECTIONS.map((section, index) => (
            <React.Fragment key={section.id}>
              {index > 0 && <div className="h-px shrink-0 bg-(--modal-border)" />}
              <section className="flex flex-col gap-4">
                <h3 className="m-0 text-[16px] font-semibold leading-[normal] text-(--modal-title)">
                  {t(`ccppAdd.sections.${section.id}`, section.id)}
                </h3>
                <div className="grid grid-cols-2 gap-4 max-[480px]:grid-cols-1">
                  {section.fields.map(renderField)}
                </div>
              </section>
            </React.Fragment>
          ))}
        </div>
      </AppModalBody>
      <AppModalFooter>
        {/* Figma draws these two xs buttons with 16px side padding (72 and 56px wide), the xs default is 12px */}
        <AppButton color="neutral" size="xs" className="px-4" disabled={saving} onClick={onClose}>{t('cancel', 'Cancel')}</AppButton>
        <AppButton size="xs" className="px-4" disabled={!ready || saving} onClick={() => onSubmit(toBody(form))}>
          {saving ? t('saving', 'Saving...') : t('add', 'Add')}
        </AppButton>
      </AppModalFooter>
    </AppModal>
  );
};

export default CcppAddModal;
