import React, { useContext, useState } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import AppModal from './AppModal';
import AppButton from './AppButton';
import AppInputField from './AppInputField';
import AppToggle from './AppToggle';
import AppDropdown from './AppDropdown';

/**
 * Report name, description and visibility. One modal for three moments of the report builder / details page:
 *   mode "properties"  Report Properties: changes the values in the page (saved with Save)
 *   mode "save"        first Save of a new report
 *   mode "save-as"     Save As: a copy under a new name
 * Props: mode, initial { name, description, isPublic, folderId }, folders (optional: the report folders the user can open -> a Folder choice), onClose, onSubmit(values) (may be async; an error it throws, e.g. the
 * API's "A report named ... already exists", is shown in the modal instead of closing it).
 */
const ReportPropertiesModal = ({ mode = 'properties', initial, folders, onClose, onSubmit }) => {
  const { t } = useContext(LanguageContext);
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [isPublic, setIsPublic] = useState(!!initial?.isPublic);
  const [folderId, setFolderId] = useState(initial?.folderId || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const titles = {
    properties: t('reportsProperties', 'Report Properties'),
    save: t('reportsSaveReport', 'Save Report'),
    'save-as': t('reportsSaveAs', 'Save As'),
  };
  const actions = {
    properties: t('reportsApply', 'Apply'),
    save: t('save', 'Save'),
    'save-as': t('save', 'Save'),
  };

  const submit = async () => {
    if (!name.trim()) {
      setError(t('reportsNameRequired', 'Enter a report name.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSubmit({ name: name.trim(), description: description.trim(), isPublic, ...(folders ? { folderId: folderId || null } : {}) });
    } catch (err) {
      setError(err.response?.data?.message || err.message || t('reportsSaveFailed', 'Failed to save the report.'));
      setBusy(false);
    }
  };

  return (
    <AppModal
      title={titles[mode]}
      subtitle={mode === 'save-as' ? t('reportsSaveAsHint', 'Saves a copy of this report, with its current options, under a new name.') : undefined}
      width={520}
      onClose={busy ? undefined : onClose}
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      footer={(
        <>
          <AppButton color="neutral" size="sm" onClick={onClose} disabled={busy}>{t('cancel', 'Cancel')}</AppButton>
          <AppButton size="sm" onClick={submit} disabled={busy}>{actions[mode]}</AppButton>
        </>
      )}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <AppInputField
          label={`${t('reportsName', 'Name')} *`}
          value={name}
          onChange={setName}
          placeholder={t('reportsNamePlaceholder', 'e.g. Pending invoices')}
          inputProps={{ maxLength: 200 }}
          autoFocus
        />
        <AppInputField
          label={t('reportsDescription', 'Description')}
          value={description}
          onChange={setDescription}
          placeholder={t('reportsDescriptionPlaceholder', 'What is this report for? (optional)')}
          multiline
          rows={3}
          inputProps={{ maxLength: 1000 }}
        />
        {folders && folders.length > 0 && (
          <AppDropdown
            label={t('reportsFolder', 'Folder')}
            options={[{ value: '', label: t('reportsNoFolder', 'No folder') }, ...folders.filter((f) => f.access === 'edit' || f.id === folderId).map((f) => ({ value: f.id, label: f.name }))]}
            value={folderId}
            onChange={setFolderId}
          />
        )}
        <AppToggle
          checked={isPublic}
          onChange={setIsPublic}
          label={isPublic
            ? t('reportsPublicOn', 'Public: every user of this application can see it')
            : t('reportsPublicOff', 'Private: only you can see it')}
        />
        {error && <div className="form-error" role="alert">{error}</div>}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </AppModal>
  );
};

export default ReportPropertiesModal;
