# Decisions — Cargill-InvoiceProcessing-Custom-App-frontend

Decisions that affect only this repo. Cross-repo decisions: `../DECISIONS.md`.
Newest on top. Never delete; mark replaced ones `Superseded by D-FE-xxx`.

## Template
```markdown
### D-FE-000 — YYYY-MM-DD — Short title
- Decided by: user | inferred from code (confirm)
- Decision:
- Why:
- Rejected alternatives:
```

---

### D-FE-031 — 2026-12-24 — SJO Invoice Details: disabled tables, extra fields kept, read-only status (Figma 418:108771)
- Decided by: user (multiple-choice questions)
- Decision: the Direct Voucher and Purchase Order tables are shown disabled with a "cannot be saved" note; fields Figma does not draw stay in an "Other details" section; status is read-only; "Responsible User" and the invoice due date show "-"; the new Audit History list applies to SJO and GP; labels follow the language switch (not Figma's mixed wording).
- Why: the API and database cannot store the table rows, and dropping fields would remove things users can do today.
- Rejected alternatives: editable unsaved rows (typed data would be lost); leaving the tables out; backend and database first; exactly the Figma fields; a status dropdown that runs workflow moves (some need a comment or assignee that Figma does not design).

### D-FE-030 — 2026-12-24 — SJO Create Invoice: PDF-only upload, A.B. Name as a searchable list (Figma 418:108337)
- Decided by: user (chose both in multiple-choice questions)
- Decision: SJO gets its own `SjoCreateInvoiceModal`. The upload box accepts PDF only and says "Supports PDF files"; the file is uploaded after the invoice is created. A.B. Name is a searchable dropdown of the SJO vendor names from `/lookups?app=sjo`.
- Why: the API stores PDF attachments only, and the frame draws A.B. Name as a dropdown.
- Rejected alternatives: keeping the Figma hint "CSV, JSON, TXT or PDF" with a PDF check; leaving the upload box out; keeping A.B. Name as free text.

### D-FE-029 — 2026-12-16 — SJO Invoice Processing moves to the new shell and list (Figma 112:40711)
- Decided by: user (chose each option in multiple-choice questions)
- Decision: `sjo` joins `NEW_DESIGN_APPS`, so SJO gets the header + tab card shell and the `AppTableToolbar` / `AppTable` / `AppPager` list. A second list, `NEW_INVOICE_SCREEN_APPS` (`usesNewInvoiceScreens`, still `GP` only), now decides the GP-specific Invoice Details page and Create Invoice / Bulk Upload modals; SJO keeps its old ones, and its details page is shown inside the old shell. After the 2026-12-18 pull (the new-design list no longer uses Views) SJO follows the same data path as GP: `GET /apps/:appId/invoices` with the Status dropdown of the Figma frame and the Report button, no Process dropdown and no Views, and its own columns built from `sjoFields` (`sjoColumns` in `InvoiceList.jsx`: Invoice ID, Reception Date, Country, BU, ERP, ID Fiscal, A.B. Number, A.B. Name, Assigned to, Flags as text, Status; only the first six headers sort, on the shown page). Dates keep MM/DD/YYYY from `dateTime.js` (the Figma sample is day/month). The Action column is a fixed right column with the trash icon shown disabled, because the API has no invoice delete (handoff H-FE-BE-nnn: `DELETE /apps/{appId}/invoices/{id}`). SJO shows 10 rows per page by default and the search box says "Search by Invoice ID", as in the frame.
- Why: the user asked for the SJO Invoice Processing screen from the Figma frame using the existing reusable components.
- Rejected alternatives: adding `sjo` to the one list (it would also have switched SJO to `GpInvoiceDetails` and the GP Create / Bulk modals, which are GP-only); keeping SJO on Views (earlier choice, dropped after the upstream change: it would have needed a second data path for the same look); Process + Status filters like GP (Figma shows Status only); a working "open" icon or hiding the Action column instead of the disabled trash.

### D-FE-028 — 2026-12-10 — Tables: first column fixed left, Action column fixed right
- Decided by: user (chose each option in multiple-choice questions)
- Decision: when a table is wider than its container only the middle columns scroll. `AppTable` always fixes the FIRST column on the left (`pin: false` on it turns that off) and fixes a column declared with `pin: 'right'` (the Action column) on the right. The older `<table>` screens inside `.table-container` get the same through CSS: first cell fixed, `.col-pin-right` on the Action th / td. Rows that span the whole table (loading, empty, expanded panel) are not fixed.
- Why: the user asked that Invoice ID and Action stay visible while scrolling sideways, on small screens too (Figma 95:24985 shows Invoice ID first and ACTION last).
- Rejected alternatives: pinning only where a screen asks (every screen would need editing); always pinning the last column too (a data column would be fixed by accident); AppTable only, leaving the older tables.

### D-FE-027 — 2026-12-10 — Shell spacing of Figma 95:24952 applied to every page
- Decided by: user (chose each option in multiple-choice questions)
- Decision: the shell follows Figma "Final SJO List View" (95:24952): content 20 px from the navbar, sidebar and right edge (was 30); tab card body padding 16 px (was 20); tab strip 48 px (was 52); `AppTable` header 34 px and rows 42 px (were 38 / 52) for every table; 12 px between toolbar and table, 6 px between table and footer; header shows only the 84 x 36 Cargill logo (the "LATAM Invoice Workflow" text and divider were removed); sidebar label "MENU" (was "MENU APPS"). Scope: shell + shared components for all pages; SJO and ROSPBU keep their old inner screens.
- Why: the designer changed the internal spacing and asked for the same structure on all screens.
- Rejected alternatives: also moving SJO to the new design now (bigger change, left for its own task); shell only without the table density; keeping the header title and the "MENU APPS" label.

### D-FE-026 — 2026-12-07 — GP Create Invoice: real /lookups lists, CUIT auto-fill, locked generated ID
- Decided by: user (chose each option in multiple-choice questions); the optional-field rules inferred from the API (confirm)
- Decision: the Figma Create Invoice (82:12936) is `CreateInvoiceModal`, used for apps in `usesNewDesign()`. Vendor Name and Country Station options come from `GET /lookups` (not the hard-coded sample lists). Choosing a vendor fills its CUIT, which stays editable. The Invoice ID is generated in the browser (`INV-<APP>-nnnn`) and shown in a locked box, as the old modal did. Vendor, CUIT and amount are required; an empty Status, station or invoice number is not sent. The old email reception time ("10:00 AM") is dropped.
- Why: the old modal sent fake sample vendors and a fixed email time; /lookups already has the real data.
- Rejected alternatives: keeping the hard-coded lists; an empty, always-typed CUIT; letting the API generate the ID (the box could only show the prefix before saving).
- Status: applied.

---

### D-FE-025 — 2026-12-07 — CCPP Add New Entry: modal only, Product / Status added, typed dropdown-look fields
- Decided by: user (chose each option in multiple-choice questions); the field mapping and date input inferred (confirm)
- Decision: the Figma Add New Entry (82:11692) is `CcppAddModal`; only the modal is built (the redesigned CCPP list behind it in 82:11491 is not). Product and Status, required by the API but not drawn, are added as the first two fields. The 18 dropdown-looking fields are typed text with the chevron. "Linked Invoice" shows the open invoice's number, read-only, and is not sent. Figma "Select Line" = `takeLine`, "Order Line" = `line`, "Quantity" = `value`. Fields the API has but Figma does not draw are not sent. Receipt Date is a native date input with the calendar icon over its picker button.
- Why: keeps the API contract and the Figma look without inventing data or option lists.
- Rejected alternatives: making the API fields optional first (modal unusable meanwhile); sending default product / status; real dropdowns with empty options; restyling the list now (no delete endpoint).
- Status: applied.

---

### D-FE-024 — 2026-12-07 — GP Invoice Details: Figma look, same editable fields, three tabs, no close X
- Decided by: user (chose each option in multiple-choice questions); the last points (empty values, dates, card height) inferred from Figma and the repo rules (confirm)
- Decision: the General Payments Invoice Details (Figma 49:11793 / 49:11795) is `GpInvoiceDetails`, chosen by `usesNewDesign()`. Editable fields stay the same as today (claim number, origin and destination city, assigned user, process, additional info); all other fields are shown with the grey read-only `AppReadOnlyField` exactly as drawn. Tabs are Details, CCPP and Audit History. The Document Preview has no close X. Fields with no API data show "-". Dates use MM/DD/YYYY. Claim Number is a numeric input and Additional Info a single line (max 1000). The card is `100vh - 184px` high so the page does not scroll at 800 px height. System-section columns (Figma 259 / 253 px) are equal.
- Why: keeps the working save / send-back behaviour while matching the new design; no API fields are invented.
- Rejected alternatives: making all fields editable (no write path in the API); dropping the Audit History tab (loses a working feature); a close X on the preview (nothing to close on a page).
- Status: applied.

---

### D-FE-023 — 2026-12-03 — GP Bulk Upload: Figma modal, rows kept, no invented values
- Decided by: user (chose each option in multiple-choice questions)
- Decision: the General Payments Bulk Upload (Figma node 49:8660) is the new `BulkUploadModal` with the `AppFileUpload` drop area. It opens empty (Upload disabled). After a file is chosen the editable rows table shows under the drop area in the same modal. The file is read as is: a missing column stays empty, an empty optional field is left out of the request, and rows without Invoice ID, Vendor Name, CUIT or Country Station are marked and block Upload. PDF files are refused with a message (they cannot be read in the browser). SJO and ROSPBU keep the old modal.
- Why: the old modal opened with two sample rows and filled gaps with random IDs, a hard-coded vendor list and a default amount, which could reach the API; the Figma frame draws an empty start.
- Rejected alternatives: a file-name-only modal without the row preview (loses editing); a two-step modal (needs a layout Figma does not draw); keeping the default values and the sample rows.
- Status: applied.

---

### D-FE-022 — 2026-12-03 — New Figma screens roll out per app: GP first, one switch
- Decided by: user (chose each option in multiple-choice questions)
- Decision: the General Payments screen (Figma node 49:11050) is built for GP only. `usesNewDesign(appId)` in `appHelper.js` is the single list of apps on the new design; `AppLayout` and `InvoiceList` branch on it, SJO and ROSPBU keep their old screens. Two generic components came out of the frame: `AppPageHeader` and `AppTabbedCard`. Dates keep the repo rule (MM/DD/YYYY via `dateTime.js`) although the Figma sample reads like DD/MM/YYYY. Columns follow Figma without its unlabeled numeric column and without a View column; Reports tab left out until it has a design; the inline success banner became `useToast()`, the Create and Bulk Upload modals are unchanged.
- Why: SJO and ROSPBU have no Figma yet; a switch keeps the rollout reversible and cheap (one id per app), and the generic pieces are reusable by the next screens.
- Rejected alternatives: new design for all three apps at once (changes SJO / ROSPBU without a design); DD/MM/YYYY app-wide or only in this list; a disabled or placeholder Reports tab; wrapping the legacy modals in AppModal without a Figma.
- Status: applied.

---

### D-FE-021 — 2026-12-02 — Responsive: wrap or ellipsis inside the component, no API or desktop change
- Decided by: inferred from the task spec (confirm)
- Decision: the generic components stay inside their container at any width. Labels of Primary / Secondary buttons, Toggle, Dropdown (top) and InputField wrap; option labels in menus get an ellipsis; DocumentPreview header and file row wrap. Tertiary / Link buttons keep one line (fixed Figma height). The inline Dropdown keeps its 129px minimum width. No new props, no breakpoints: the fixes are `flex-wrap`, `maxWidth` and `overflowWrap`, so the 1440x800 design is unchanged.
- Why: the audit found overflow only when a label or option is longer than the space; fluid rules fix it without touching the Figma layout or the public API.
- Rejected alternatives: breakpoint-specific layouts (`useMediaQuery`) per component (changes the design, more code); `minWidth: min(129px, 100%)` on the inline Dropdown (shrank the Status filter on desktop, reverted); a stacked `AppTabs` actions slot on phones (layout change, left for the user).
- Status: applied.

---

### D-FE-020 — 2026-12-03 — Generic reusable components take the `App` prefix
- Decided by: user (asked for the convention, approved the proposed list and my recommended answers to the six flagged points)
- Decision: every custom, generic, reusable UI component in `src/components/` is named `App<Name>` (file, component, extra named exports): the 17 listed in `AGENT_CHANGELOG.md` (2026-12-03).
  Not prefixed: feature, page and layout components (including the existing `AppLayout`), providers / contexts / hooks (`ToastProvider`, `useToast`, ...), helper modules (`dropdownParts.js`), feature-local helpers in `integrationUi.jsx` / `emailUI.jsx`, playground files and third-party components.
  `AppFormField` exports `AppField` / `AppReadOnly`; `AppModal` exports `AppModalHeader` / `AppModalBody` / `AppModalFooter`; `AppTable` exports `AppTableLink` / `AppTableActionButton`. No re-export shims for the old paths (all references are internal). Older changelog / decision entries keep the old names.
- Why: unique names (no clash with MUI's `Button` / `Table` / `Tabs` or with the feature-local `Toggle` / `StatusBadge` / `Field`) and an obvious line between the design system and feature code.
- Rejected alternatives: renaming the files only (the component names in React DevTools and imports would not match the files); renaming the providers / hooks (public API used by many screens); renaming `AppLayout` or leaving `FormField` out; keeping the old paths as shims.
- Status: applied. Note that "App" also means the invoice application (GP / SJO / ROSPBU: `appId`, `APPS`, `AppLayout`); the convention applies to generic UI only.

---

### D-FE-019 — 2026-12-02 — InputField: onChange(text), green focus border without a ring, password eye and multiline
- Decided by: user (chose each option in multiple-choice questions)
- Decision: new `src/components/InputField.jsx` from Figma node 49:10686 (label above, 32px box, optional icon slots and caption). `onChange` gives the text, as Dropdown and SearchInput do. Focus: green border, no ring. Extras beyond Figma: a show / hide eye for password fields (lucide Eye / EyeOff, no Figma icon exists) and `multiline` + `rows`.
- Why: one `onChange` shape across the form components; no ring because the user disliked the double-border look of the ring on the menu's search box; the eye and the textarea cover the password and notes fields of the existing forms.
- Rejected alternatives: `onChange(event)` (drop-in for existing form code); a green border plus a 1px ring (as Dropdown); no focus style; no extras; waiting for Figma eye icons.
- Status: applied without being asked, to confirm: hover, error, disabled and read-only looks, the caption style and the multiline box are derived. The user's first answer ticked "Nothing extra" together with both extras: read as "both extras" after asking again.

---

### D-FE-018 — 2026-12-02 — Dropdown search: optional `searchable` prop, built-in filter only
- Decided by: user (chose each option in multiple-choice questions)
- Decision: `Dropdown` gets a `searchable` boolean (default off, so existing dropdowns look exactly as before) that shows the Figma Search row (node 49:8239) at the top of the menu, for both single and multiple selection. The filter is built in (contains, ignoring case and accents, on `label` or `searchText`); there is no `onSearch` callback. The Figma search icon was downloaded, scanned and used unchanged.
- Why: no change for the 3-option filters and forms that do not need search; the Figma shows the box only on a long checkbox list; a built-in filter covers the lists we have, and a server-side search can be added when a screen needs it.
- Rejected alternatives: search shown by default; `searchable="auto"` (shown from 8 options); search only for `multiple`; a built-in filter plus an `onSearch` callback.
- Status: applied without being asked, to confirm: the single-select search row and the clear cross, empty line and spacing of the box are derived (Figma draws only the multiple menu with the box idle). The box has no focus border or ring (user: it looked like an extra border): it keeps the Figma look in every state.

---

### D-FE-017 — 2026-12-02 — Toggle: new component only, "No Action" = disabled look
- Decided by: user (chose each option in multiple-choice questions)
- Decision: new `src/components/Toggle.jsx` (named as in Figma) on MUI Switch from node 49:8187. Two values (`checked` true / false); Figma's third state "No Action" (pale Gray/200 track, grey text) is the `disabled` look, not a value.
  Text: `label` (any text on the right, passed translated by the page) and `onOffLabels` (OFF on the left, ON on the right, replacing `label`); no automatic "Enabled" / "Disabled" words.
  The two hand-written toggles (`sap-toggle`, `email-toggle`) are not replaced in this task.
- Why: MUI Switch gives the switch role and keyboard handling; the page knows what its on / off means, so it supplies the words; screens migrate when we reach them (as with the table and the dropdown).
- Rejected alternatives: a tri-state value (true / false / null); skipping "No Action"; built-in state words (`stateLabel`); the name `Switch`; replacing the two old toggles now.
- Status: applied without being asked, to confirm: a disabled ON toggle is drawn with a pale green track and the thumb on the right; hover and the focus ring are derived; OFF / ON stay untranslated in Spanish.

---

### D-FE-016 — 2026-12-02 — Component playground: a standalone dev page, no Storybook
- Decided by: user (chose the option in a multiple-choice question)
- Decision: `playground.html` + `src/playground/` at the repo root, opened through the normal Vite dev server; one `<Name>Section.jsx` per component group, registered in `Playground.jsx`; same providers as the app; no new dependency, no route in `App.jsx`, not part of the production build.
- Why: zero setup and upkeep per component, uses the real providers and CSS, and does not touch protected files (`package-lock.json`, `env.js`).
- Rejected alternatives: Storybook (several dev dependencies, config files, a changed lockfile and slower CI installs); a `/playground` route inside the app (needs a production guard in the protected env layer and is easy to leave exposed).
- Status: applied as chosen; sample text is not translated (developer tool).

---

### D-FE-015 — 2026-12-02 — Chip: the component only, Dropdown untouched
- Decided by: user (chose each option in multiple-choice questions)
- Decision: new `src/components/Chip.jsx` from Figma node 32:8524 (default grey chip with an optional remove cross); `Dropdown` `multiple` is not changed and keeps its comma text until the Figma of the multi-select field is available.
  The Figma cross was downloaded, scanned and used unchanged (`src/assets/icons/chip-remove.svg`).
- Why: the Figma shows only the chip, not the field around it, so wrapping, overflow and height would be invented; same approach as the table and the document preview.
- Rejected alternatives: also showing chips inside Dropdown `multiple`; a `ChipGroup` helper; lucide X instead of the Figma cross.
- Status: applied without being asked, to confirm: cross hover, focus ring and the 50 % disabled look are derived; the cross only shows when `onDelete` is given.

---

### D-FE-014 — 2026-12-01 — DocumentPreview: controlled component, nothing rewired
- Decided by: user (chose each option in multiple-choice questions)
- Decision: new `src/components/DocumentPreview.jsx` from Figma node 10:11074, controlled and without API calls; `InvoicePdfViewer` and Invoice Details are not touched until that screen is migrated.
  "3 of 9" = position of the selected file in `files` (the select opens that list); the paperclip with its number is optional (`attachmentCount` + `onAttachments`, e.g. the files inside the source email).
  Expand opens the file in a new tab by default (`onExpand` overrides it); download is a link with `download`. The 8 Figma icons were downloaded, scanned and used unchanged; the PDF picture in the frame is not shipped (the real file renders in an iframe).
- Why: same approach as the table (components first, screens when we reach them); the page owns upload, email and attachment-list behaviour.
- Rejected alternatives: also rewiring `InvoicePdfViewer` now; a static visual shell; "3 of 9" as the PDF page number (the browser viewer gives no page info); paperclip count = number of files; a built-in full-screen dialog or a callback-only expand; lucide icons instead of the Figma SVGs.
- Status: applied without being asked, to confirm: Inter instead of Roboto in the pill; a single file shows no pill / chevron / list; empty state, error line, hover / focus / disabled looks and the dark frame colour are derived.

---

### D-FE-013 — 2026-12-01 — Dropdown and Table built from Figma, on MUI, composable
- Decided by: user (chose each option in multiple-choice questions)
- Decision: `Dropdown` on MUI Select (single + multiple with checkboxes; one component with `labelPosition` top|inline for the form field and the toolbar filter);
  `Table` on MUI Table parts as composable pieces (`Table` + `TableToolbar` + `SearchInput` + `Pager` footer), not one all-in-one component;
  `Pager` rebuilt to the Figma footer with the same props (the 6 screens that use it change look at once); `StatusBadge` as a new component (old `.badge-*` stay);
  components only: no page migrated and the global `table` / `th` / `td` CSS not restyled; header alignment follows the column `align`;
  the sorted header shows a darker label and one green arrow (up = asc, down = desc); the 11 Figma icons were downloaded, scanned and used unchanged.
- Why: MUI gives the keyboard and ARIA behaviour for free and matches D-FE-012; composable parts let the CCPP table (no filters) and the invoice table (filters and two buttons) share one Table;
  rebuilding Pager in place avoids touching six large pages.
- Rejected alternatives: Dropdown with a plain menu only, or Autocomplete; a form-only look; two dropdown components; one all-in-one DataTable; Table without footer;
  a separate TableFooter that leaves Pager as it was; restyling the `.badge-*` classes; plain `<table>` with new CSS classes; restyling the global table CSS or migrating InvoiceList in the same task;
  header text left-aligned over right-aligned numbers (as drawn); a sorted state with a darker label only.
- Status: applied without being asked, to confirm: Inter instead of Roboto in the toolbar filter; row hover, focus rings, disabled / error looks, the selected menu row and the pill tones other than Pending / Processed are derived;
  Spanish "de {total}" instead of Figma's untranslated "of 5"; the page box in the footer is a display, not an input.

---

### D-FE-012 — 2026-11-30 — Tabs: a component plus the shared CSS restyled to Figma
- Decided by: user (chose each option in multiple-choice questions)
- Decision: new `src/components/Tabs.jsx` for new screens, built on MUI `Tabs` / `Tab` (first version was plain HTML; rebuilt on MUI at the user's request, CSS kept for the old bars), and the shared `.tab-bar` / `.tab-link` CSS restyled to the Figma tabs (nodes 10:9233 / 10:11903), so the
  5 existing tab bars change look at once without editing their code. The bar is the grey strip as drawn (`#F8F8F8`, rounded top corners, faint bottom line). Tabs are
  text only by default with optional icon and counter slots. Hover darkens the label to `#1F2A37`.
- Why: one look for every tab bar with no risky edits to large pages; the component gives new screens a single API for link and button tabs.
- Rejected alternatives: the component only (existing bars unchanged); migrating the 5 screens in the same step; a transparent bar without the strip; text-only
  tabs (no icons or counters); a light background tint or no hover.
- Status: applied without being asked, to confirm: focus ring green and inside the tab; disabled at 50 % opacity; the counter is a red pill (derived);
  the bar gets MUI scroll buttons when tabs do not fit (the old bars scroll without buttons); the `actions` slot is pushed to the right end;
  the strip keeps the old 1.25 rem space below it. Tab roles and arrow-key / Home / End movement come from MUI (tested).

### D-FE-011 — 2026-11-30 — Sidebar follows the Figma design, behaviour kept
- Decided by: user (chose each option in multiple-choice questions)
- Decision: the sidebar (`GlobalLayout.jsx` and its `index.css` rules) is updated to Figma node 10:6662: 250 px / 58 px collapsed, "MENU APPS" label, 40 px items with
  Figma's grey and green SVG icons (downloaded, unchanged), light-green active state, no footer. Settings keeps its submenu (restyled, chevron rotates). Hover is
  a light grey fill `#F3F4F6`. The one Figma "collapse panel" icon is mirrored when collapsed. The label text uses a new `menuApps` key. "General Payments" keeps its
  name (Figma's "General Payment" is not copied).
- Why: bring the shell in line with the design without changing how navigation works.
- Rejected alternatives: lucide icons instead of the Figma SVGs; Settings as a plain link; keeping the footer; keeping the word "Menu"; pale-green or no hover;
  the same toggle glyph unchanged when collapsed; a sidebar-only "General Payment" label or renaming it everywhere.
- Status: applied without being asked, to confirm: the submenu style (13 px items, 32 px tall, a 1 px guide line), the focus ring on the toggle (green), the chevron
  rotating when open, `title` / `aria-label` tooltips for collapsed items kept, unknown apps fall back to the SJO icon, the Spanish text "MENÚ APPS".

### D-FE-010 — 2026-11-30 — ConfirmDialog follows the Figma delete dialog, upgraded in place
- Decided by: user (chose each option in multiple-choice questions)
- Decision: `ConfirmDialog.jsx` is rewritten in place to the Figma delete dialog (nodes 10:12300 / 10:12301) on `Modal`; its props stay and callers are not
  touched. Optional `icon` (shown in a light-red circle; none if omitted) with Figma's person-minus SVG in `src/assets/icons`. Red only, no tone prop.
  Backdrop black 25 % as in Figma (the shared Modal keeps MUI's 50 %). The message uses the full content width (Figma's 261 px text box is not copied).
- Why: the app already had a confirmation dialog for 7 screens; the new look reaches all of them at once without editing each one.
- Rejected alternatives: also migrating the 7 callers with icons now; a new component beside the old one; a default trash icon for every dialog or no
  Figma asset; a green `tone` for non-destructive confirmations; keeping MUI's 50 % backdrop; limiting the message to 261 px.
- Status: applied without being asked, to confirm: no X (Figma draws none); the busy state and inline error alert are kept although Figma does not draw them;
  while busy the dialog cannot be closed (as before); message and title both use `#111928`; title weight 500 as drawn (the Modal title is 600); each dialog
  gets its own `aria-labelledby` / `aria-describedby`; `Modal` now merges `slotProps`.

### D-FE-009 — 2026-11-30 — Loader: Figma overlay plus inline, with a global useLoader()
- Decided by: user (chose each option in multiple-choice questions)
- Decision: `src/components/Loader.jsx` implements the Figma Loader (node 10:8243) with two variants: `overlay` (as drawn) and `inline` (ring and optional text).
  `LoaderProvider` / `useLoader()` are mounted once in `App.jsx`: `show(message?)` returns an id, `hide(id)` removes it, and the overlay stays up while any id
  is shown. The ring is the Figma SVG, turned with CSS (1 s, linear, the existing `.spin`). The overlay blocks mouse and touch clicks on the page behind and
  appears only after 200 ms, so quick loads never flash it.
- Why: the app has no page-level loader (only small spinners and "Loading…" rows); one provider gives every screen the same look and timing, and the delay
  and the counter avoid flashes and early hides when calls overlap.
- Rejected alternatives: the visual component alone (no shared state); wiring it into every `apiClient` call (touches the protected `network.service.js` and
  would flash for background polling); overlay only; a third `contained` variant (overlay limited to a parent); MUI `CircularProgress` (no track ring, differs
  from Figma); showing at once, or not blocking the page.
- Status: applied without being asked, to confirm: a `delay` prop (default 200) and an `open` prop; the inline variant has no delay and shows text only when
  `message` is given; no `size` prop (the SVG keeps its own 30 px); z-index 1350 (above dialogs 1300, below toasts 1400); the card grows for longer messages
  (min width 154 px, max window width minus 32); keyboard focus is not trapped; the provider shows the latest `show()` message; no `run()` helper; `role="status"`;
  the Spanish text "Cargando, por favor espere" is my translation.

### D-FE-008 — 2026-11-30 — Modal: header / body / footer from Figma, upgraded in place
- Decided by: user (chose each option in multiple-choice questions)
- Decision: `src/components/Modal.jsx` is upgraded in place and stays backward compatible; existing callers are not touched. Props shortcut
  (`title`, `subtitle`, `headerActions`, `footer`, children = body) plus exported `ModalHeader` / `ModalBody` / `ModalFooter`.
  A `density` prop covers both Figma looks: `comfortable` (default, Bulk Upload: footer padding 24, gap 12, 14 px buttons) and `compact`
  (Create Invoice: footer 24 x 16, gap 16, 12 px buttons); `radius` is its own prop (default 12, Create Invoice draws 8). The header action
  is a free slot (demo: `Button` `xs`). Backdrop: MUI default, black 50 %. Header and footer stay fixed, only the body scrolls.
  Backdrop click and Escape close by default, `closeOnBackdrop` / `closeOnEscape` turn each off. Width stays a pixel prop.
  The close icon is Figma's 2 px X from Bulk Upload.
- Why: one modal shell for every dialog with the same header, divider and footer, without breaking the 7 callers and `ConfirmDialog`.
- Rejected alternatives: migrating every caller and the 2 InvoiceList overlays in the same step; a new component next to the old one;
  compound parts only or props only; one fixed look (Bulk Upload or Create Invoice); a 28 px `Button` size for the header action;
  soft 45 % or dark blurred backdrop; the whole dialog scrolling; Escape-only or no closing by default; named width sizes;
  Create Invoice's thinner X or lucide's X.
- Status: applied without being asked, to confirm: an `open` prop (default true); Inter for the title (Create Invoice draws Roboto, which
  the app does not load); no shadow (Figma draws none); the panel border is an inward outline so the totals match Figma (640 x 459, 700 x 332);
  the body is a plain block (Figma's 20 px gap between body children is not applied, to keep existing callers' spacing); the title is an `h2`
  and `aria-labelledby` / `aria-describedby` use per-modal ids (the old fixed `modal-title` id was shared by all modals); the X shows only
  when `onClose` is given; no `busy` prop (`ConfirmDialog` keeps passing a no-op `onClose`); the legacy `modal-*` CSS is left in place.

### D-FE-007 — 2026-11-27 — Toast: Figma component plus global useToast() on MUI Snackbar
- Decided by: user (choose each option in a multiple-choice question)
- Decision: `src/components/Toast.jsx` implements the Figma Toast (node 1:1978); `ToastProvider` / `useToast()` are mounted once in `App.jsx`.
  Toasts stack top-right; Success and Info close after 4 s, Warning and Danger after 6 s; the X closes one; the timer pauses on hover and focus.
  Icons are the Figma SVGs in `src/assets/icons`. Messages wrap up to 3 lines, then an ellipsis with the full text as a hover tooltip
  (Figma shows a single line).
- Why: 8 screens each hand-write a toast with their own `setTimeout` (3 to 6 s); one provider gives them one look and one timing, and MUI
  Snackbar supplies the timer and the pause on hover.
- Rejected alternatives: the visual component alone (every screen keeps its own timer); migrating the 8 screens in the same step (larger
  change); lucide icons (not exact, or visibly different from Figma's filled circles); one line with an ellipsis exactly like Figma (hides
  long error details); Danger toasts that never auto-dismiss; bottom-center position.
- Status: applied without being asked, to confirm: no enter / exit animation; no limit on stacked toasts; `role="alert"` for warning and
  danger, `role="status"` for info and success; `toast.error()` creates type `danger`; after a hover the timer restarts at half the time
  (MUI default); Escape does not close toasts (it also closes dialogs). Existing screens are not migrated yet.

### D-FE-006 — 2026-11-27 — Generic Button follows Figma, built on MUI ButtonBase
- Decided by: user (accepted the defaults proposed by frontend-agent)
- Decision: `src/components/Button.jsx` implements the Figma Buttons (node 1:1465) on MUI `ButtonBase`, styled with `--btn-*` CSS
  variables from `index.css`. The Figma greens are scoped to Button; the app palette is not changed yet. Figma's "Cancel" / "Delete"
  are `color="neutral"` / `color="danger"`; their Hover and Disabled (not in Figma) are derived tokens. A visible focus ring is added;
  no loading or icon-only variant.
- Why: matches how Modal / Pager / ConfirmDialog are built on MUI, and gives focus handling, disabled behaviour and `component` /
  `href` for free; keeping the palette change separate avoids restyling every screen at once.
- Rejected alternatives: plain `<button>` with Tailwind (the repo's `!important` utilities make caller overrides unpredictable);
  full MUI `Button` with theme variants (MUI's own padding, icon margins and variants would all need overriding); changing the app palette first.
- Status: open: align `--primary-color` (#167A3C) with the Figma green (#00843D), and confirm the derived Cancel / Delete tokens with the designer.

### D-FE-005 — 2026-11-05 — Inbox filters live in the URL query
- Decided by: frontend-agent within the approved task (parent D-023 left the choice open: "URL query or state")
- Decision: the Inbox list keeps `status`, `mailboxId`, `search`, `page`, `limit` in the URL query (defaults omitted,
  `replace` navigation). A row passes the query string as route state; "Back to Inbox" on the detail page goes back
  to it. Any filter change other than the page resets the page to 1.
- Why: Back (link or browser), refresh and shared links all return to the same filtered list.
- Rejected alternatives: component state only (lost on Back and refresh); a context/store (none used in this repo).
- Status: obsolete since 2026-11-25 — the Inbox pages were removed from the UI (user request).

### D-FE-004 — 2026-11-04 — Email Registration list reloads after every write
- Decided by: frontend-agent within the approved task (parent D-018j allowed either option)
- Decision: after add / edit / delete the current page is reloaded from `GET /mailboxes` (server order by address, then
  folder, can move an edited row); deleting the last row on a page > 1 goes back one page. Only the Active toggle
  updates its row locally from the PUT response. A blank folder is sent as `inbox` (the contract default; PUT requires it).
- Why: keeps paging and ordering consistent with the server without client-side re-sorting.
- Rejected alternatives: patching the list locally after every write (row could sit on the wrong page).

### D-FE-003 — existing — No UI or CSS framework
- Decided by: inferred from code (confirm)
- Decision: hand-made components; plain CSS in `src/index.css` with feature prefixes.

### D-FE-002 — existing — All API calls through apiClient
- Decided by: inferred from code (confirm)
- Decision: axios `apiClient` with relative paths; errors shown via `apiError()` / `errorsFor()`.

### D-FE-001 — existing — Every string is translated
- Decided by: inferred from code (confirm)
- Decision: `t('key', 'English fallback')` with keys in both `en.json` and `es.json`.
