import React, { useContext } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import { Section } from './playgroundUi';
import ButtonsSection from './ButtonsSection';
import TabsSection from './TabsSection';
import PageSection from './PageSection';
import InputsSection from './InputsSection';
import ReadOnlyFieldSection from './ReadOnlyFieldSection';
import ToggleSection from './ToggleSection';
import TableSection from './TableSection';
import FileUploadSection from './FileUploadSection';
import DocumentPreviewSection from './DocumentPreviewSection';
import FeedbackSection from './FeedbackSection';
import DialogsSection from './DialogsSection';
import CheckboxSection from './CheckboxSection';
import FileItemSection from './FileItemSection';
import EditableTableSection from './EditableTableSection';

/*
 * Component playground: every design-system component of src/components with its variants and states, on one page.
 * Run `npm run dev` and open http://localhost:<port>/playground.html (developer tool, not in the production build, no API calls).
 *
 * To add a component: make a `<Name>Section.jsx` next to this file (use <Demo title="..."> blocks from playgroundUi.jsx),
 * and add one line to SECTIONS below. Every new component from Figma gets a section here.
 * The EN / ES switch in the header changes the language of the components' own texts (placeholders, Pager, aria labels ...).
 */

const SECTIONS = [
  { id: 'buttons', title: 'AppButton', note: 'Primary / Secondary x colour x size, tertiary and text link, icons, disabled.', Content: ButtonsSection },
  { id: 'tabs', title: 'AppTabs', note: 'Button tabs, link tabs and the scrolling bar.', Content: TabsSection },
  { id: 'page', title: 'AppPageHeader, AppTabbedCard', note: 'The page shell of the new screens: title and subtitle, then the rounded card with the tab strip and the page content.', Content: PageSection },
  { id: 'inputs', title: 'AppInputField, AppDropdown, AppSearchInput, AppChip', note: 'Text fields (password eye, multiline), form dropdowns and the toolbar filter (single, multiple, with search), the search box, chips.', Content: InputsSection },
  { id: 'read-only-field', title: 'AppReadOnlyField', note: 'The grey display box of the Invoice Details form: plain, with the chevron or calendar of the control it stands for, empty and long values.', Content: ReadOnlyFieldSection },
  { id: 'toggle', title: 'AppToggle', note: 'ON / OFF switch with text on the right or OFF / ON around it, and the disabled (No Action) look.', Content: ToggleSection },
  { id: 'checkbox', title: 'AppCheckboxCard', note: 'The bordered checkbox of the Invoice Priority Flags: unchecked, checked, disabled.', Content: CheckboxSection },
  { id: 'table', title: 'AppTable, AppTableToolbar, AppStatusBadge, AppPager', note: 'The list screens: toolbar, sortable table, pills, footer, and the loading / error / empty states.', Content: TableSection },
  { id: 'file-upload', title: 'AppFileUpload', note: 'The dashed drop area of the Bulk Upload modal: click to choose or drag a file onto it.', Content: FileUploadSection },
  { id: 'file-item', title: 'AppFileItem', note: 'The chosen file under the upload box: paperclip, name and the remove button.', Content: FileItemSection },
  { id: 'editable-table', title: 'AppEditableTable', note: 'Rows the user types in (Direct Voucher, Purchase Order): add, tick and delete, or all disabled.', Content: EditableTableSection },
  { id: 'document-preview', title: 'AppDocumentPreview', note: 'The PDF panel with the file list and its actions (a sample PDF is used).', Content: DocumentPreviewSection },
  { id: 'feedback', title: 'AppToast, AppLoader', note: 'Messages and loading indicators, including the global useToast() / useLoader().', Content: FeedbackSection },
  { id: 'dialogs', title: 'AppModal, AppConfirmDialog', note: 'Dialogs with header, body and footer, and the delete confirmation.', Content: DialogsSection },
];

const Playground = () => {
  const { language, toggleLanguage } = useContext(LanguageContext);

  return (
    <div className="min-h-screen bg-(--bg-color) text-(--text-primary)">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-(--border-color) bg-white px-6 py-3">
        <div>
          <h1 className="text-[16px] font-semibold">Component playground</h1>
          <p className="text-[12px] text-(--text-secondary)">Developer tool: not part of the production build.</p>
        </div>
        <button
          type="button"
          className="rounded-[4px] border border-(--border-strong) bg-white px-3 py-1.5 text-[13px] font-medium"
          onClick={toggleLanguage}
        >
          Language: {language.toUpperCase()} (switch)
        </button>
      </header>
      <div className="mx-auto flex max-w-[1400px] gap-8 px-6">
        <nav aria-label="Components" className="sticky top-[73px] hidden h-fit w-[200px] shrink-0 py-6 md:block">
          <ul className="flex flex-col gap-1 text-[13px]">
            {SECTIONS.map(({ id, title }) => (
              <li key={id}><a href={`#${id}`} className="block rounded-[4px] px-2 py-1.5 hover:bg-white">{title}</a></li>
            ))}
          </ul>
        </nav>
        <main className="min-w-0 flex-1 pb-16">
          {SECTIONS.map(({ id, title, note, Content }) => (
            <Section key={id} id={id} title={title} note={note}><Content /></Section>
          ))}
        </main>
      </div>
    </div>
  );
};

export default Playground;
