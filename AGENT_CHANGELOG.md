# Agent changelog — Cargill-InvoiceProcessing-Custom-App-frontend

What each agent changed in this repo, and why. Newest entry on top. Never delete or rewrite old entries.
Written for a future developer who has no context.

## Entry format
```markdown
## YYYY-MM-DD — <short title> (Feature: <feature-name>)
**Agent:** frontend-agent · **Status:** Done | Partial | Blocked · **Handoffs:** H-xx-yy-nnn

### What changed
- `path/to/file` — what changed

### Why
<the reason / the request it answers>

### Cross-repo impact
- <repo>: <what they must know or do> (handoff ID)

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- None
```

---

## 2026-12-24 — SJO Invoice Details and Audit History from Figma (Feature: sjo-invoice-details)
**Agent:** frontend-agent · **Status:** Done, two tables disabled (build passes, lint 0 errors / 36 warnings = baseline; checked in the browser with a temporary mocked API, harness deleted: 1440 x 800, English and Spanish, field permissions, save / assignee / 409 / send-back, record-type table switch, audit search and paging, playground; not checked against the real API)

### What changed
- `src/pages/app/SjoInvoiceDetails.jsx` — new SJO details page (frames 418:108771, 437:131052): form card + Document Preview, the record type's table under them, Reset / Send to Previous Team / Save bar.
- `src/pages/app/sjoInvoiceFields.js` — `SJO_FIGMA_SECTIONS`: the four Figma sections, then "Other details" with every catalog field Figma does not draw.
- `src/components/AppEditableTable.jsx` — new generic rows table (tick, add, delete, complete), with a playground section.
- `src/components/InvoiceAuditTab.jsx` — apps on the new design (GP, sjo) get the Figma list: search, Refresh, AppTable, AppPager (client-side). ROSPBU keeps the old table.
- `src/utils/appHelper.js`, `src/components/AppLayout.jsx`, `src/pages/app/InvoiceDetails.jsx` — SJO details is now a full page of its own.
- `src/locales/en.json` / `es.json` — new labels; "CUIT AB Number / Name" now read "A.B. Number / Name".

### Why
The user asked to replicate the SJO invoice view screen from Figma (choices: D-FE-031).

### Cross-repo impact
- backend / database: no storage or endpoint for Direct Voucher coding rows (GL account, cost center, profit center, amount, description, work order) or PO numbers, so both tables are disabled. Also missing for SJO: an invoice due date and a "Responsible User" value (shown as "-"). No handoff raised yet.

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Connect the two tables and "Coding Complete" / "PO Complete" once the API can store the rows.
- Record type, Sub-process and Document type: Sub-process and Document type are text inputs (Figma draws dropdowns; there is no list of choices). The table is chosen by the record type's name ("Direct Voucher", "PO").
- The preview's close X of the frame is not drawn (as on the GP page); the status is read-only.
- The SJO branches of the legacy page in `InvoiceDetails.jsx` are no longer reached (cleanup candidate).

## 2026-12-24 — SJO Create Invoice modal from Figma (Feature: sjo-create-invoice)
**Agent:** frontend-agent · **Status:** Done (build passes, lint 0 errors / 36 warnings = baseline; checked in the browser with a temporary mocked API, harness deleted: layout at 1440 x 800 and 375 px, Spanish, the four save paths, PDF type / size checks, GP Create and Bulk Upload box unchanged; not checked against the real API)

### What changed
- `src/components/SjoCreateInvoiceModal.jsx` (new, Figma 418:108337) — Invoice ID (locked), Assign To, the three priority flags, Country* / BU* / ERP* / ID Fiscal*, A.B. Number, A.B. Name (searchable list of SJO vendor names), PDF attachment. Saves with up to three calls: create, `PUT .../assignees/ASSIGNED_USER`, `POST .../attachments`
- `src/components/AppCheckboxCard.jsx` (new) + playground section; `--checkcard-*` tokens in `src/index.css`; checked look from Figma 418:108727 (light green card, green border and label)
- `src/components/AppFileUpload.jsx` — new `size="sm"` (102px box, 30px icon); the default is unchanged
- `src/components/AppFileItem.jsx` (new, Figma 442:134780) + playground section and `src/assets/icons/upload/` — the chosen file as a row with a remove button, used by the SJO modal under the upload box
- `src/pages/app/InvoiceList.jsx` — SJO opens the new modal; the SJO branch of the old create form is removed
- `src/locales/en.json`, `src/locales/es.json` — `createInvoiceModal.*` keys

### Why
User request: implement the SJO Create Invoice modal with the reusable components (decision D-FE-030).

### Cross-repo impact
- backend: no change. Create takes neither an assignee nor a file, and attachments are PDF only (Figma also lists CSV / JSON / TXT)

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- If assigning or uploading fails the invoice still exists; a warning toast says which part is missing
- The old create form in `InvoiceList.jsx` is no longer opened by any app, and `SjoFieldInputs` / `SjoFlagInputs` / `missingSjoFields` in `SjoInvoiceFields.jsx` are no longer imported: both can be deleted in a cleanup
- SJO Bulk Upload and Invoice Details are still the old screens

---

## 2026-12-23 — Field error reasons translated EN/ES, CCPP inline errors, per-app lookups (Feature: latam-final)
**Agent:** frontend-agent · **Status:** Done (build passes, lint 0 errors / 36 warnings = baseline; F2 checked live on a local API with the `latam` schema (called latam_final while it was tested; renamed before this commit): GP details, CCPP edit/add and ROSPBU reasons in EN and ES; PF re-ran build + lint before commit; not checked: read_only / required as a non-admin user in the browser)
**Handoffs:** H-OR-FE-006..010, H-PO-ALL-020

### What changed
- `src/utils/apiErrors.js` (new) — `fieldErrorsOf(err, t)` turns the API's `fieldErrorCodes` ({code, params}) into translated text, falling back to the English reason; `saveErrorMessage` builds the save toast.
- `src/components/CcppTab.jsx`, `CcppAddModal.jsx` — inline per-field errors (aria-invalid) on CCPP edit / add.
- `src/pages/app/GpInvoiceDetails.jsx`, `InvoiceDetails.jsx`, `RospbuInvoiceCreate.jsx`, `src/components/CreateInvoiceModal.jsx`, `BulkUploadModal.jsx`, `src/pages/app/InvoiceList.jsx` — use the helper; lookups are requested per app (`?app`).
- `src/index.css` — invalid-field style. `src/locales/en.json`, `es.json` — `fieldErrorsToast` and 31 `fieldError.*` keys.

### Why
Field reasons came back in English only; users asked for them in the app language (decision in O2 chat, 2026-12-22).

### Cross-repo impact
- backend / database: new codes added there need a `fieldError.<code>` key in both locale files (H-BE-FE-009, FIELD-ERROR-CODES.md).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- CCPP Add modal still requires Product / Status; old SJO create uses a fake vendor list.

---

## 2026-12-21 — SJO Invoice Processing list on the new design (Feature: sjo-new-design)
**Agent:** frontend-agent · **Status:** Done (build passes, lint 0 errors / same warnings; checked in the browser with a temporary mocked API at 1440 x 800, harness deleted: SJO shell, toolbar, columns, Status filter, pager, fixed first / Action columns at every scroll offset, SJO details page in the old shell, SJO Create / Bulk Upload still the old modals, GP unchanged; not checked against the real API or on a phone)

### What changed
- `src/utils/appHelper.js` — `NEW_DESIGN_APPS` is now `['GP', 'sjo']` (shell + list); new `NEW_INVOICE_SCREEN_APPS` / `usesNewInvoiceScreens()` (`['GP']`) for the GP-specific Invoice Details page and Create / Bulk Upload modals
- `src/components/AppLayout.jsx` — the bare-outlet details route only for `usesNewInvoiceScreens` apps; SJO details render in the old shell
- `src/pages/app/InvoiceDetails.jsx` — `GpInvoiceDetails` chosen by `usesNewInvoiceScreens`
- `src/pages/app/InvoiceList.jsx` — SJO uses the new-design list of GET /apps/:appId/invoices like GP (Status dropdown, no Process dropdown, no Views) with its own columns from `sjoFields` (`sjoColumns`: Invoice ID, Reception Date, Country, BU, ERP, ID Fiscal, A.B. Number, A.B. Name, Assigned to, Flags, Status) and a fixed Action column (disabled trash icon); `newForms` flag picks the new or old Create / Bulk Upload modals; "Search by Invoice ID" placeholder and 10 rows per page for SJO; `sortValue` reads dotted keys
- `src/locales/en.json`, `src/locales/es.json` — `invoiceDeleteUnavailable`, `searchByInvoiceId`, `assignedTo`

### Why
User request: build the SJO Invoice Processing screen from Figma 112:40711 with the reusable components (decision D-FE-029). After the 2026-12-18 pull the new-design list no longer uses Views, so SJO follows the same data path (decision made while resolving the merge).

### Cross-repo impact
- backend: no endpoint deletes an invoice, so the Figma trash icon is disabled (H-FE-BE-nnn: `DELETE /apps/{appId}/invoices/{id}`, not raised yet)

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- SJO Invoice Details, Create Invoice and Bulk Upload still use the old screens until their Figma frames arrive
- Sorting on the SJO list is on the shown page only (like GP); only the first six headers sort, as in the Figma frame
- SJO has no saved Views in the new list (the old view code still serves ROSPBU)

---

## 2026-12-18 — Invoice detail pages: process picker limited to the app's processes (Feature: process-filter)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** H-PO-PF-016, H-PB-PF-013

### What changed
- `src/pages/app/GpInvoiceDetails.jsx` (Process) and `src/pages/app/InvoiceDetails.jsx` (SJO / ROSPBU Record type) — the picker options now come from `GET /apps/{appId}/processes/options` (was `/master-data/processes/options`, all 13 processes). The invoice's current process is still added when it is not in the list (`buildOptions` / `processOptions`), so an older invoice with an unlinked process shows and saves unchanged. Labels, field access and the save payload are unchanged.

### Why
- The detail pickers offered processes that do not belong to the app. GP now offers its 6, SJO and ROSPBU their 3 (PO, Direct Voucher, Financial Order).

### Cross-repo impact
- backend: uses the route from commit 7a5f867 (H-PB-PF-013).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Checked in the browser (read-only, no save on the hosted DB): GP 6, SJO 3, ROSPBU 3; SJO / ROSPBU invoices with an unlinked process still list it. The SJO / ROSPBU list screens are unchanged (no Process dropdown).

---

## 2026-12-18 — GP list: Process dropdown shows only the app's linked processes (Feature: process-filter)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** H-PO-PF-015, H-PB-PF-013

### What changed
- `src/pages/app/InvoiceList.jsx` — the Process dropdown options now come from `GET /apps/{appId}/processes/options` (was `/master-data/processes/options`, which listed every process); the effect depends on `appId`. The 501 `processFilter` fallback is unchanged.

### Why
- The master-data list offered processes not linked to the app (7 of 13 gave 0 GP rows). The new route returns only the active linked ones (GP: 6).

### Cross-repo impact
- backend: needs the route from commit 7a5f867 (H-PB-PF-013).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Checked in the browser: GP lists its 6 linked processes, JDE Process 53 -> 26. SJO / ROSPBU lists still have no Process dropdown.

---

## 2026-12-18 — Comments point to the new DB file paths (Feature: db-path-comments)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** H-PO-PF-014, H-PD-ALL-001

### What changed
- `src/pages/app/rospbuInvoiceFields.js`, `src/pages/app/sjoInvoiceFields.js` — header comment: catalog SQL is now `postgres/seed/field_access_visibility_{rospbu,sjo}.sql` (was `postgres/common/workflow/reference/...`). Comments only, no behaviour change.

### Why
- The DB repo was restructured (`shared/project-details/latam-v3/DB-PATH-MAP.csv`).

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- None

---

## 2026-12-16 — Reports: invoices only, Report Type choice removed (Feature: reports)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** none

### What changed
- `src/pages/app/ReportBuilder.jsx`: Create Report has no Report Type dropdown and ignores `?type=`; a new report is always `invoices` (`NEW_REPORT_KIND`).
- `src/pages/app/reportsUi.js`: `kindsFor`, `REPORT_KINDS`, `reportKindHint` removed; `NEW_REPORT_KIND` added. `reportKindLabel` stays for reports saved earlier with another type.
- `ReportBuilder.jsx`, `ReportDetails.jsx`, `Reports.jsx`: the "Report Type" line / list label show only for such older reports (Invoice History, PO Lines, PO Imputation); they still open, run and save.
- `src/App.jsx` route comment; `src/locales/en.json`, `es.json`: the four `reportsKind*Hint` keys removed.
- Build OK; lint at the 36-warning baseline; checked in the browser against a local mock API.

### Why
User request: "Remove option of Report Type. There will be only reporting on invoices".

### Cross-repo impact
- None. The backend still accepts the other report types (`reportType` on POST /reports); nothing in the UI sends them for new reports.

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Restricting the API / database to invoices only, or removing the other report types' fields and functions, would be a separate change.

---

## 2026-12-16 — Reports: folders removed from the UI (Feature: reports)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** none

### What changed
- `src/pages/app/Reports.jsx`: Folder column, Folder filter and the `/reports/folders` call removed.
- `src/components/ReportPropertiesModal.jsx`: Folder choice removed (prop `folders` gone); `ReportBuilder.jsx` / `ReportDetails.jsx` no longer load folders or send `folderId`. A saved report keeps the folder it already has (PUT without `folderId` = unchanged).
- `src/locales/en.json`, `es.json`: `reportsFolder`, `reportsNoFolder` removed.
- Build OK; lint at the 36-warning baseline; checked in the browser against a local mock API.

### Why
User request: "remove folder from reports".

### Cross-repo impact
- None. The backend folder API and database tables stay: folder shares still decide who sees some reports, and the SJO / ROSPBU Report button (`ReportEntryModal`) still lists the reports of the app's folder.

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Folders can no longer be picked or seen in the UI; removing them from the API / database would be a separate change.

---

## 2026-12-16 — GP Invoices: Process / Status / search filters instead of views (Feature: gp-list-filters)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** none

### What changed
- `src/pages/app/InvoiceList.jsx` (GP / new design only): View dropdown, New / Edit / Delete view and the view run removed; the page calls `GET /apps/:appId/invoices` with `search`, `status`, `processId`, `page`, `limit` (250 ms debounce). Filters: Process (`/master-data/processes/options`, "All Processes"), Status (`useStatuses`, "All Statuses"), search box. Fixed columns: Invoice ID, Reception Date, Vendor Name, CUIT, Process, Amount, Assigned User, Status; header sort orders the shown page. On `501 processFilter` the Process dropdown hides and the list reloads without it. SJO / ROSPBU keep the View filter.
- `src/locales/en.json`, `es.json`: `processLabel`, `allProcesses`.
- Build OK; lint at the 36-warning baseline; checked in the browser against a local mock API (filters alone and combined, 501 fallback, SJO views unchanged).

### Why
User request: "remove views from GP list. Add filters - Process dropdown, Status dropdown and search box on GP List."

### Cross-repo impact
- backend `processId` query parameter (same date entry).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Not checked against the real API; the Process dropdown is hidden after the first use until latam_v3 gets p_process_id (H-DB-V3-001).

---

## 2026-12-10 — Fixed first and Action columns when tables scroll sideways (Feature: table-sticky-columns)
**Agent:** frontend-agent · **Status:** Done (build passes, lint 0 errors / same 36 warnings; measured in the browser on the playground at 1000 px and 375 px wide: first and last cells keep their position at every scroll offset, headers line up, no page scroll; the older-table CSS was checked on an injected test table because the real screens need a login)

### What changed
- `src/components/AppTable.jsx` — new column prop `pin`; the first column is sticky on the left, `pin: 'right'` makes a column sticky on the right; fixed cells are opaque white with `data-pin`, the header above the body; table uses separate borders (collapsed borders do not travel with sticky cells); soft edge shadows appear only while content is hidden behind a fixed column (`data-scroll-start` / `data-scroll-end` are set on the frame from a scroll listener and a ResizeObserver, no re-render and no inline CSS)
- `src/index.css` — same behaviour for the older tables inside `.table-container`: first cell fixed, `.col-pin-right` for the Action cell, 1px divider instead of a shadow, hover and selected-row backgrounds kept opaque, new `.row-selected`; cells with `colspan` are not fixed
- `src/components/BulkUploadModal.jsx` — the remove column is `pin: 'right'`
- `src/pages/app/InvoiceList.jsx`, `src/pages/settings/Users.jsx`, `src/pages/settings/Configuration.jsx`, `src/pages/settings/email/EmailRegistrationTab.jsx` — Action th / td get `col-pin-right`
- `src/pages/app/TeamAssignment.jsx` — selected row uses `.row-selected` (the translucent Tailwind tint would show scrolling cells through the fixed one)
- `src/playground/TableSection.jsx` — invoice list demo has the Figma ACTION column fixed on the right; CCPP demo actions fixed

### Why
User request (Figma 95:24985 and a written spec): Invoice ID always visible on the left, Action always visible on the right, only the middle columns scroll, also on iPhone-size screens.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Group rows of AppTable (`groupHeader`) and the state rows span the whole table and scroll with it.
- Older tables show a constant divider on the fixed edges (no scroll-aware shadow) until they move to AppTable.
- Not checked on a real iPhone; sticky cells need iOS Safari 13 or newer.

---

## 2026-12-10 — Global shell spacing from Figma "Final SJO List View": header, sidebar label, content, tabs, tables (Feature: shell-spacing)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same warnings as before the change, build passes; measured in the browser on a temporary page with a mocked API: GP list, GP Invoice Details, SJO list (old screen), Settings > Users; the temporary page was deleted)

### What changed
- `src/index.css` — `.main-content` padding 30 -> 20 (20 px from navbar, sidebar and right edge; 8 px at the bottom); `.app-copyright` 24 -> 8 px above (Figma 7.5); header: 16 px side padding, 1 px `--sidebar-border` line, logo only (84 x 36, the "LATAM Invoice Workflow" text and divider are gone), language button 34 px (Gray/300 border, 4 px radius, 12 px Medium), avatar 32 px / 13 px Bold, name 14 px / role 11 px on 14 / 12 px lines, 24 px between the button and the profile, 10 px inside it; `.page-title` / `.page-subtitle` now 20 / 13 px on normal lines with 8 px between (48 px, like `AppPageHeader`); legacy `.tab-bar` 52 -> 48 px (`.tab-link` 47 px, same label position)
- `src/components/GlobalLayout.jsx` — header without the app title and divider; globe icon 16, chevron 18; menu label default "MENU"
- `src/components/AppTabs.jsx` — strip 52 -> 48 px, tabs centred so the 3 px selected line covers the strip's bottom line (Figma 95:24960)
- `src/components/AppTabbedCard.jsx` — body padding 20 -> 16 px
- `src/components/AppTable.jsx` — header row 38 -> 34 px, body rows 52 -> 42 px
- `src/components/AppPager.jsx` — 6 px (was 8) between the table and the footer; footer stays 38 px
- `src/pages/app/InvoiceList.jsx` — toolbar to table gap 16 -> 12 px (`mb-3`); `AppTableToolbar.jsx` comment
- `src/components/AppLayout.jsx` — the old (SJO / ROSPBU) card `p-5` -> `p-4`
- `src/pages/app/GpInvoiceDetails.jsx` — card height `100vh-184px` -> `100vh-158px` (10 px less top padding, 16 px less above the copyright line) so the card still ends at the copyright line
- `src/locales/en.json`, `es.json` — `menuApps`: "MENU" / "MENÚ" (was "MENU APPS" / "MENÚ APPS")
- `CLAUDE.md` — layout / shell notes; `DECISIONS.md` — D-FE-027

### Why
The user shared Figma node 95:24952 (SJO list, 1440 x 800) and asked to copy its spacing for header, sidebar and content on all pages.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- The SJO and ROSPBU screens themselves are still the old ones (the user chose shell + shared components only). Figma frame 95:24952 already draws the SJO list in the new design (Status filter, Bulk Upload, Create Invoice, columns Invoice ID ... Action): moving SJO to `usesNewDesign()` is a later task.
- The profile still shows "Admin" / "User"; Figma's sample text says "Super User".
- Legacy tables (`table` / `th` / `td` rules) keep their old row heights; only `AppTable` changed to 34 / 42 px.

---

## 2026-12-10 — Invoice list "View" filter + saved language (Feature: invoice-views)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** None

### What changed
- `src/pages/app/InvoiceList.jsx` — the Status filter is replaced by a View filter (both the GP and the older SJO / ROSPBU list): views dropdown, New View (starts from the shown view), Edit / Delete for the creator's own views. The list now comes from `POST /apps/:appId/invoice-views/run`; columns follow the view (invoice id link, status pill, other values by type); search and header sort run on the server. The chosen view is saved in the user's preferences and reopened next time.
- `src/components/InvoiceViewModal.jsx` — new: name, Show all / mine, Public toggle, column checkboxes (fields of `/reports/fields?type=invoices`, Invoice ID fixed), filters, sort.
- `src/components/ReportFilterRow.jsx` — the filter row moved out of `ReportBuilder.jsx` to be shared.
- `src/services/preferences.js` + `src/components/PreferencesSync.jsx` (mounted in `App.jsx` inside AuthProvider) — loads the user's saved language at sign-in and saves every language change (`/auth/me/preferences`). AuthContext was not changed.
- `src/locales/en.json`, `es.json` — 25 `invoiceView*` keys.

### Why
User request: "On Invoice List page, 1. instead of Status filter, add View filter where user can create own view based on own preferences. 2. View contains columns selection and filter conditions 3. User table should have column default_view storing last selected view, along with preferred_language storing language selected for localization". The user chose one preferences JSON column in the users table (instead of two columns), private or public views, and all three apps.

### Cross-repo impact
- backend / database: needs the invoice-views and preferences API and DB objects deployed; until then the invoice list cannot load.

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Checked in the browser against a local mock API only (views, run, sort, search, save, delete, language sync, both list layouts). Not checked against the real backend.

## 2026-12-08 — New Report opens the report builder directly (Feature: reports)
**Agent:** frontend-agent · **Status:** Done (build; lint 36 = baseline; checked in the browser against the mocked API) · **Handoffs:** none

### What changed
- `src/pages/app/Reports.jsx` — "New Report" goes straight to `/app/:appId/reports/new` (no type dialog).
- `src/pages/app/ReportBuilder.jsx` — a new report shows a Report Type dropdown (Invoices default / Invoice History, with its hint); changing it reloads the fields and starts the columns, filters and options again from that type's defaults. A saved report shows its type as text (the type of a saved report cannot change). `?type=` still preselects the type.
- `src/components/ReportTypeModal.jsx` — deleted; `reportsChooseType` removed from both locale files; `CLAUDE.md` component list updated.

### Why
User request: remove the New Report type dialog and open the create page directly.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- None

---

## 2026-12-08 — Column chips removed from the report builder's Preview (Feature: reports)
**Agent:** frontend-agent · **Status:** Done (build; lint 36 = baseline; checked in the browser against the mocked API) · **Handoffs:** none

### What changed
- `src/pages/app/ReportBuilder.jsx` — the strip of selected-column chips above the preview table (drag / arrows to reorder, x to remove) is gone; columns are chosen only with the Fields panel checkboxes, a new one goes last. The whole Preview box is now the drop target for a dragged field. Unused `moveColumn`, `DRAG_COLUMN` and icons removed.
- `src/locales/en.json`, `es.json` — unused keys removed: `reportsDropHere`, `reportsMoveLeft`, `reportsMoveRight`, `reportsRemoveColumn`, `reportsColumns`.

### Why
User request: "remove selected columns shown above result table on create/edit report page".

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Columns can no longer be reordered in the builder: they show in the order they were ticked (untick and tick again to move one to the end).

---

## 2026-12-08 — Checkboxes for columns in the report builder's Fields panel (Feature: reports)
**Agent:** frontend-agent · **Status:** Done (build; lint 36 = baseline; checked in the browser against the mocked API) · **Handoffs:** none

### What changed
- `src/pages/app/ReportBuilder.jsx` — each field of the Fields panel is a checkbox row: ticked = shown as a column (stays in step with the column chips), untick removes the column; drag to the preview still adds at a position.
- `src/locales/en.json`, `es.json` — hint texts say "tick"; new `reportsRemoveColumnHint`; unused `reportsFieldUsed` removed.

### Why
User request: "Add Check box for column selection on left field selection area".

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- None

---

## 2026-12-08 — Report builder, report types, column chooser and field filters (Feature: reports)
**Agent:** frontend-agent · **Status:** Done (build; lint 36 warnings = baseline; checked in the browser against a mocked API: type chooser, builder fields / filters / time frame / grouping / preview, Save, Run Report, details columns chooser, filter Clear, Hide Details summary, Save, Export, Delete, Spanish) · **Handoffs:** none (backend + DB in the same change)

### What changed
- `src/components/ReportTypeModal.jsx` (new) — New Report first asks the report type: Invoices (one row per invoice) or Invoice History (one row per field change).
- `src/pages/app/ReportBuilder.jsx` (new; routes `reports/new?type=` and `reports/:reportId/edit`) — Salesforce-style builder: Fields panel (Quick Find, type filter, History / Invoice / <app> groups; click or drag adds a column), Filters (field / operator / value, commas = any of), Show, Time Frame, Preview (column chips: drag, move, remove; Summarize by; Sort by / Order; Remove All Columns; first 10 rows from `POST /reports/preview`), Save / Save As / Close / Report Properties / Run Report.
- `src/components/ReportPropertiesModal.jsx`, `src/components/ReportTimeFrame.jsx` (new) — name / description / visibility; Date Field / Range / From / To.
- `src/pages/app/ReportDetails.jsx` (rewritten) — Report Options (Summarize by, Show, "Columns shown (n)" multi-select, Time Frame), Run Report, Hide / Show Details, Customize, Save (owner), Save As, Delete (owner), Printable View, Export Details (CSV), Subscribe; Filtered By with per-filter Clear; grouped, sortable results with Grand Totals and pager.
- `src/components/AppTable.jsx` — `groupHeader(row, index)` prop (group rows); demo in `playground/TableSection.jsx`.
- `src/pages/app/reportsUi.js` — report kinds, field groups / types, operators, time ranges, default definitions, cell formatting.
- `src/pages/app/Reports.jsx`, `src/App.jsx` — New Report goes through the type chooser to the builder; list shows the report type.
- `src/components/ReportCreateModal.jsx` — deleted (replaced by the builder).
- `src/locales/en.json`, `es.json` — 131 `reports*` keys and the `reportField.*` labels of the shared catalog fields.

### Why
User request (with two Salesforce screenshots): Create / Edit Report pages like the Salesforce report builder, create a report from a type, choose the columns shown on the report details page, and filter on any field.

### Cross-repo impact
- backend / database: uses the new `/reports/fields`, `/reports/preview`, `PUT|DELETE /reports/:id`, `/reports/:id/run`, `/reports/:id/export` (same change).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- App-specific fields show their catalog label (no translation key); the database objects must be redeployed to Supabase before this works against the real API.

---

## 2026-12-08 — Reports list, filters, New Report and Report Details (Feature: reports)
**Agent:** frontend-agent · **Status:** Done (build + lint; GP and SJO checked in the browser against a mocked API: list, search, Ownership / Type filters, sort, details, Subscribe, Subscribed filter, New Report incl. the duplicate-name error) · **Handoffs:** none (backend + DB in the same change)

### What changed
- `src/pages/app/Reports.jsx` — replaces the placeholder: AppTableToolbar (search; Ownership All / My Reports / Public; Type All / Recently Viewed /
  Recently Created / Subscribed; "New Report"), AppTable with Name (link + description), Ownership badge, Created By, Created On; AppPager.
  `GET /apps/{appId}/reports?search=&ownership=&type=&page=&limit=`; debounced 250 ms; client-side sort on the page.
- `src/pages/app/ReportDetails.jsx` (new) — `/app/:appId/reports/:reportId`: Back to Reports, name + ownership badge + description,
  Subscribe / Unsubscribe (`PUT .../subscription`), read-only Invoice status / Created By / Created On / Visibility, and Results = the app's
  invoices of the report's status (`GET /apps/{appId}/invoices?status=`), paged. Opening it records the view ("Recently Viewed").
- `src/pages/app/reportsUi.js` (new) — `ownershipLabel` / `ownershipTone` shared by both pages.
- `src/components/ReportCreateModal.jsx` (new) — AppModal: Name (required), Description, Invoice status, Public toggle; `POST /apps/{appId}/reports`.
- `src/App.jsx` — route `reports/:reportId`. `src/locales/en.json`, `es.json` — 44 `reports*` keys; `reportsEmptyTitle` / `reportsEmptyText` removed.

### Why
User request: list of reports with columns Name, Ownership, Created By, Created On, search + Ownership / Type filters, name opens a details page.
New Report and Subscribe exist so "My Reports", "Recently Created" and "Subscribed" have something to show.

### Cross-repo impact
- backend: `/apps/{appId}/reports` endpoints (module `common/reports`). database: `app.reports`, `report_views`, `report_subscriptions` + `usp_report_*` — must be deployed before the tab works against a real API.

### Still to do / known issues
- A report is only a saved invoice-status filter; richer report definitions are not designed yet.

---

## 2026-12-07 — Reports tab in every application (Feature: reports)
**Agent:** frontend-agent · **Status:** Done (build + lint; GP (new design) and SJO (old shell) checked as admin and as a GP-only user with a mocked API) · **Handoffs:** none

- `src/components/AppLayout.jsx` — "Reports" tab after Invoices / Team Assignment in both shells (AppTabbedCard for `usesNewDesign()` apps,
  `.tab-bar` for the others); shown to every user with access to the app (Team Assignment stays admin-only).
- `src/pages/app/Reports.jsx` (new) — `/app/:appId/reports`: placeholder empty state ("Reports are coming soon"); no API calls,
  no backend endpoint yet. `src/App.jsx` — the `reports` route inside every APPS route.
- `src/locales/en.json`, `es.json` — `reportsMenu`, `reportsEmptyTitle`, `reportsEmptyText`.

### Open
Which reports the tab shows (and their API) is not defined yet; replace the placeholder when it is.

---

## 2026-12-07 — Copyright footer with Privacy Policy link on every page (Feature: layout)
**Agent:** frontend-agent · **Status:** Done (build + lint; checked GP / SJO / ROSPBU lists, Invoice Details, Users and Login with a mocked API) · **Handoffs:** none

- `src/components/CopyrightFooter.jsx` (new) — "© {year} Cargill, Incorporated. All Rights Reserved. | Privacy Policy";
  the link opens https://www.cargill.com/page/employment-information-notice in a new tab (`rel="noopener noreferrer"`).
- `GlobalLayout.jsx` uses it in place of the plain `.app-copyright` line (so every signed-in page has it); `Login.jsx` uses it
  with its own layout classes (replaces the footer added earlier today and its `loginFooterCopyright` key; the shared `copyright` key is used).
- `src/index.css` — `.app-copyright` is now a centred flex row; new `.app-copyright-divider` (hidden under 640 px) and `.app-copyright-link`.

---

## 2026-12-07 — Login page footer with Privacy Policy link (Feature: login)
**Agent:** frontend-agent · **Status:** Done (build + lint; checked at 1600 px and 375 px with a mocked API) · **Handoffs:** none

- `src/pages/Login.jsx` — footer at the bottom of the sign-in panel: "© {year} Cargill, Incorporated. All Rights Reserved." (current year),
  a divider (hidden on phones) and "Privacy Policy" linking to https://www.cargill.com/page/employment-information-notice
  (new tab, `rel="noopener noreferrer"`). The sign-in block stays vertically centred above it.
- `src/locales/en.json`, `es.json` — `loginFooterCopyright`, `privacyPolicy`.

---

## 2026-12-07 — General Payments "Create Invoice" modal from Figma: CreateInvoiceModal (Feature: gp-create-invoice)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; checked in the browser on a temporary page with a mocked API: modal 640x459 with body 316 and rows at 24 / 95 / 166 / 237 as in Figma, Cancel / Create at the Figma x positions, Create disabled until vendor, CUIT and amount are set, vendor choice fills the CUIT, the POST body holds only the filled fields, a failing POST shows an error toast and keeps the modal open, a successful one closes it, reloads the list and shows the success toast, ES texts; the real API was not called) · **Handoffs:** none

### What changed
- `src/components/CreateInvoiceModal.jsx` (new, feature) — Figma Create Invoice (82:12936) on `AppModal` (640 px, compact footer, 8 px radius): locked Invoice ID (generated `INV-<APP>-nnnn`, with the chevron), Vendor Name and Country Station dropdowns filled from `GET /lookups`, CUIT, 1a / 2a Invoice, Amount, Status, Cancel (neutral) and Create. It posts `POST /apps/{appId}/invoices` itself and calls `onCreated(id)`.
- `src/pages/app/InvoiceList.jsx` — for apps in `usesNewDesign()` (GP) Create Invoice opens `CreateInvoiceModal`; the old hand-rolled modal stays for SJO / ROSPBU (`!modern`).
- `src/locales/en.json`, `es.json` — `createInvoiceModal.create`, `createInvoiceModal.lookupsFailed`.
- `CLAUDE.md` — layout list and reuse-first paragraph; `DECISIONS.md` — D-FE-026.

### Why
The user asked for the next Figma screen (Create Invoice, node 82:12936).

### Cross-repo impact
- None (same POST /apps/{appId}/invoices and GET /lookups).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Required by the API and enforced by Create: vendor, CUIT and amount. An empty Status is not sent (the API uses Pending); empty optional fields are not sent. CUIT format is checked by the API only (its error shows in the toast).
- The reception date is today (`todayLocal()`); the old modal's fixed "10:00 AM" email reception time is no longer sent (not in Figma).
- The Invoice ID is random (4 digits) as before, so a duplicate is possible: the API answers 409 and a new modal gives a new ID.
- Only vendors that already exist in `/lookups` can be chosen; the API can still create a vendor by CUIT, but the modal has no way to type a new vendor name (as in Figma).
- Vendor and Country Station dropdowns are not searchable (not in Figma); a long vendor list may want `searchable`.
- The old hard-coded VENDORS_LIST / STATIONS_LIST in `InvoiceList.jsx` are still used by the old modal and the old bulk modal.

---

## 2026-12-07 — CCPP "Add New Entry" modal from Figma: CcppAddModal (Feature: gp-ccpp-add-entry)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; checked in the browser on a temporary page with a mocked API: modal 640x576, body 433, scroller and 5 px scrollbar where Figma puts them, fields 288x32, footer buttons 72 / 56 x 34 at the Figma x positions, Add disabled until Product and Status are filled, POST body holds only the filled fields, a failing POST keeps the modal open with an error toast, a successful one closes it and adds the row, ES texts, 420 px width without overflow; the real API was not called) · **Handoffs:** none

### What changed
- `src/components/CcppAddModal.jsx` (new, feature) — Figma Add New Entry (82:11491 / 82:11692): `AppModal` (640 px, compact footer, 8 px radius) with 8 sections / 51 fields in 2 columns, `AppInputField` boxes, the read-only "Linked Invoice" (`AppReadOnlyField`), a calendar date field, Cancel (neutral) and Add buttons. `onSubmit(body)` gets only the filled fields.
- `src/components/CcppTab.jsx` — the old 55-field add modal is gone; Add New Entry opens `CcppAddModal`; the POST result is shown with `useToast()` (success closes the modal, failure keeps it open); new prop `invoiceNumber`. The list and the row-expand edit panel are unchanged.
- `src/pages/app/GpInvoiceDetails.jsx` — passes `invoiceNumber` to `CcppTab`.
- `src/index.css` — `.ccpp-date-field` (native date picker button laid invisibly over the Figma 12 px calendar icon).
- `src/locales/en.json`, `es.json` — `ccppAdd.*` (toast texts, 8 section titles, 51 field labels).
- `CLAUDE.md` — reuse-first paragraph; `DECISIONS.md` — D-FE-025.

### Why
The user asked for the CCPP > Add New Entry action from Figma.

### Cross-repo impact
- None (same POST `/apps/{appId}/invoices/{invoiceId}/ccpp`). Backend note: the list frame in Figma (82:11491) also draws a Delete icon, search and pager for the CCPP list; there is no delete endpoint (not built, scope was the modal only).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Product and Status are not in Figma but the API requires them: added as the first two fields (marked *).
- 18 fields drawn as dropdowns (CUIT, Prov, PRACLO, PRAPTD, PRUORG, PRDGL, Zona Fiscal, Tax Area, Withholding Tax Code / Concept, IIBB Origin / Destination, GCIA, VAT, SUSS, Municipality, 3rd Jurisdiction) are typed text with the chevron: the API has no option lists.
- Inferred mapping Figma -> API: Select Line = `takeLine`, Order Line = `line`, Quantity = `value`, Owner = `ownerLegacyId`, User = `userLegacyId`, Prov = `province`, Business Partner = `bp`, AB Code = `ab`, Auxiliary Code = `aux`, Cotejo = `matching`. Please confirm Select Line / Order Line / Quantity.
- Not in Figma, so not sent: legalDocIssuer, km, tons, unitRate, kmFc, tonsFc, originDestinationDrei (still editable in the row-expand panel).
- Receipt Date uses the browser's date picker (shows its own mm/dd/yyyy mask, sends YYYY-MM-DD); Figma's "Select" placeholder cannot be shown. "Muncipality" in Figma is written "Municipality".
- The CCPP list restyle (search, new table, Edit / Delete icons, pager) is not done.

---

## 2026-12-07 — General Payments Invoice Details from Figma: GpInvoiceDetails + AppReadOnlyField (Feature: gp-invoice-details)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; checked in the browser on a temporary page with a mocked API: back link, tab card 1130 wide, fields 32 px, footer buttons, scrolling form card, edit -> Save PUT + toast, Send to Previous Team dialog, CCPP and Audit tabs, email preview modal, ES texts, 900 px width without overflow; the real API was not called) · **Handoffs:** none

### What changed
- `src/components/AppReadOnlyField.jsx` (new, generic) — the grey display box of the Figma Invoice Details form: `label`, `value`, `icon` chevron|calendar, `emptyText` (default "-"), `width`; ellipsis plus tooltip for long values; tokens `--field-*`.
- `src/pages/app/GpInvoiceDetails.jsx` (new, feature) — the GP Invoice Details screen (Figma 49:11793 / 49:11795): Back to Invoice link, `AppTabbedCard` with Details / CCPP / Audit History, 11 form sections in a scrolling card, footer bar (Reset, Send to Previous Team, Save) and `AppDocumentPreview` on the right. Editable: claim number, origin and destination city, assigned user, process, additional info (same fields and calls as the old screen); everything else is read-only. One column under 1100 px.
- `src/pages/app/gpInvoiceFields.js` (new) — the 11 sections / 108 fields and where each value comes from (`invoice`, `invoice.sfFields`).
- `src/pages/app/InvoiceDetails.jsx` — the old component is now `LegacyInvoiceDetails`; the default export picks `GpInvoiceDetails` for apps in `usesNewDesign()`.
- `src/components/AppLayout.jsx` — for new-design apps the invoice detail route renders a bare `<Outlet>` (no page header / card, the details page has its own).
- `src/components/AppTabbedCard.jsx` — new `bodyClassName` prop (body padding / flex control).
- `src/index.css` — token `--scrollbar-thumb` and the `.gp-form-scroll` rules (5 px scrollbar).
- `src/locales/en.json`, `es.json` — `gpDetails.*` (UI texts, 11 section titles, 108 field labels).
- `src/playground/ReadOnlyFieldSection.jsx` + `Playground.jsx` — playground section for AppReadOnlyField. `CLAUDE.md` — layout list and reuse-first paragraph; `DECISIONS.md` — D-FE-024.

### Why
The user asked for the next Figma screen (Invoice Details of General Payments) with every detail matched.

### Cross-repo impact
- None (no new endpoints; same GET invoice, PUT details, POST send-to-previous-team and attachments calls as before).

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- 8 fields have no API data and show "-": AB Number (plain), Concatenate CUIT + Invoice Number, Expense Type (deprecated), Description (deprecated), Area (deprecated), Schedule Time, Email Notification Count, File Pending Email Notification.
- Dates show MM/DD/YYYY (repo rule), not the DD/MM/YYYY drawn in Figma. The calendar icon is lucide `Calendar` (no SVG downloaded).
- The details card height is `100vh - 184px` (min 560) so the page does not scroll at 1440x800; Figma's frame is 634 px tall.
- SJO and ROSPBU keep the old Invoice Details screen.

---

## 2026-12-03 — General Payments Bulk Upload from Figma: AppFileUpload + BulkUploadModal (Feature: gp-bulk-upload)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; checked in the browser on a temporary page with a mocked API: modal 700x332 as in Figma, CSV with a quoted comma, JSON and PDF drops, required-field marks, Upload blocked / enabled, a failing and a successful POST with the exact body, toast and list reload, 390px width without overflow; the real API was not called) · **Handoffs:** none

### What changed
- `src/components/AppFileUpload.jsx` (new, generic) — Figma File Upload (node 49:8675): dashed drop area, click to choose or drag a file, `accept` / `hint` / `fileName` / `disabled` / `onSelect(file)`; hidden native input keeps keyboard focus; tokens `--upload-*` in `index.css`.
- `src/components/BulkUploadModal.jsx` (new, feature) — Figma Modal (node 49:8660) on `AppModal`: Template button (downloads the sample CSV), the drop area, editable rows table (`AppTable` + `AppInputField` + `AppDropdown` for the status), Add Row / remove, Cancel / Upload. Upload posts `{ invoices }` to `/apps/{appId}/invoices/bulk` with a 120 s timeout, then `onUploaded(count)`; API errors show in the modal.
- `src/utils/bulkInvoices.js` (new) — reads CSV / TXT (comma, semicolon or tab, quoted cells) and JSON into rows, the template CSV, required-field check, request body (empty optional fields left out).
- `src/pages/app/InvoiceList.jsx` — the GP (new design) Bulk Upload button opens `BulkUploadModal`; success closes it, reloads the list and shows the toast. The old modal and its handlers stay for SJO and ROSPBU.
- `src/locales/en.json`, `es.json` — `bulkUploadHint`, `bulkTemplate`, `bulkSupports`, `bulkPdfUnsupported`, `bulkNoRows`, `bulkUploadFailed`, `upload`, `fileUploadClick`, `fileUploadOrDrag`, `fileUploadReplace`.
- `src/playground/FileUploadSection.jsx` + `Playground.jsx` — playground section for AppFileUpload. `CLAUDE.md` — layout list and reuse-first paragraph; `DECISIONS.md` — D-FE-023.

### Why
The user pointed to the Bulk Upload modal frame and asked to link it to the Bulk Upload action in General Payments. Choices (multiple choice, all recommended): keep the editable row preview under the drop area, invent no values for missing columns, open empty.

### Cross-repo impact
- Backend: the GP request now omits empty optional fields and no longer sends a made-up `emailReceptionDate`, `status` or `amount` when the file has none; if `/apps/{appId}/invoices/bulk` needs any of them, say so (no handoff raised).

### Still to do / known issues
- PDF is listed as supported in the Figma text but cannot be read in the browser: a dropped PDF shows a message. A server-side PDF import would need a backend endpoint (not invented).
- The row preview, its Alert and the empty / selected-file looks are derived (Figma draws only the empty modal); the upload icon is lucide `Upload` and its colour (`#9ca3af`) is read off the frame image.
- Rows are matched to the template columns by position (header detected by the words invoice / vendor), not by header name.
- Not opened against a real backend.

---

## 2026-12-03 — Sidebar submenu follows the Figma frame (Feature: app-shell)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; measured in the browser on a temporary page at 1440x800 with Settings open: rows 33px tall at x=28, 192px wide, 41px apart, first row 48px under the item, tree line at x=18; EN and ES labels fit on one line) · **Handoffs:** none

### What changed
- `src/index.css` — `.nav-submenu` / `.nav-subitem` redrawn after Figma node 70:8378 (the submenu was "derived" before): rows 33px (6px padding), 14px Regular, 8px gap, 192px wide, 28px from the item's left edge; a 1px vertical tree line (`.nav-submenu::before`) and a 13x15px rounded elbow into each row (`.nav-subitem::before`); the current page has no fill, only green SemiBold text (was a green fill, 13px Medium, 32px rows, 2px gap). New token `--sidebar-tree-line`.

### Why
The user pointed to the sidebar frame with the sub navigation open and asked to update the layout.

### Cross-repo impact
- None.

### Still to do / known issues
- The line colour (`#d0d5dd`) is read off the frame image: the generated code gives the stroke only as an SVG file, which was not downloaded.
- Rows no longer clip long labels (the elbow is drawn outside the row box), so a very long translation would wrap instead of showing an ellipsis.
- Not changed, differs from the frame text: "User" (app: "Users") and "MENU" (app: "MENU APPS"); the Settings item is filled only while a Settings page is open (Figma draws it filled with the submenu open on that page); hover fill is not drawn in Figma.

---

## 2026-12-03 — Copyright line at the end of every signed-in page (Feature: app-shell)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; checked in the browser on a temporary page at 1440x800: text width 286px as in Figma, 12px Inter Medium, Gray/600, centred in the content area; on a short page it sits 8px above the window edge, on a long page it follows the content) · **Handoffs:** none

### What changed
- `src/components/GlobalLayout.jsx` — the `<Outlet />` is wrapped in `.main-page` and followed by `<footer className="app-copyright">` with `t('copyright', { year })`; the year is `new Date().getFullYear()`.
- `src/index.css` — `.main-content` is a flex column (page grows, footer after it) with bottom padding 8px (was 2rem; the footer now gives the space); `.main-page`, `.app-copyright`, token `--copyright-text` (#4b5563).
- `src/locales/en.json`, `es.json` — `copyright` with a `{year}` placeholder ("Todos los derechos reservados." in ES).

### Why
Figma node 49:11294 (the text was missing from the app). The user chose: after the scrolling content (not fixed), all signed-in pages, current year automatically.

### Cross-repo impact
- None.

### Still to do / known issues
- Figma centres the text on the whole 1440px screen; here it is centred in the content area (845px at 1440), 125px to the right of the Figma position. Not on the login page (not asked).

---

## 2026-12-03 — App shell aligned with the Figma frame: 58px header, 30px content padding (Feature: gp-invoice-list)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; measured in the browser at 1440x800 on a temporary page: header 58px, content at x=280 / y=88, 1130px wide, 30px right margin, no page overflow) · **Handoffs:** none

### What changed
- `src/index.css` — `--header-height` 56px -> 58px (Figma "Navbar White", node 49:11049); `.main-content` padding `1.5rem 1.75rem 2rem` -> `30px 30px 2rem` (frame 49:11050 sits 30px from the navbar, sidebar and right edge).

### Why
The user asked to align the shell with the Figma frame (answer to the question left open by the General Payments entry below, which noted the 2px / 8px difference).

### Cross-repo impact
- None.

### Still to do / known issues
- The shell is shared, so every page (SJO, ROSPBU, Settings) moves by 6px down/right and the header is 2px taller; only the GP screens were checked against Figma. Look at the other pages once.
- The sidebar still does not collapse on phones (see the entry below).

---

## 2026-12-03 — General Payments invoices screen from Figma (Feature: gp-invoice-list)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; checked in the browser on a temporary page with a mock session and a mocked API at 1440x800 against the Figma frame, then 1920x1080, 1366x768, 1024x768, 768x1024 and 390x844 for overflow) · **Handoffs:** none

### What changed
- `src/components/AppPageHeader.jsx` (new) — page title (20px SemiBold) + subtitle (13px) with an optional actions slot; tokens `--pageheader-title` / `--pageheader-subtitle` in `index.css`.
- `src/components/AppTabbedCard.jsx` (new) — the 12px card from the frame: the grey `AppTabs` strip on top, a white 20px-padded body below; token `--card-border`.
- `src/components/AppLayout.jsx` — for apps in `usesNewDesign()` the shell is `AppPageHeader` + `AppTabbedCard` (tabs Invoices and, for admins, Team Assignment, as link tabs) around the `<Outlet>`; other apps keep the old shell.
- `src/pages/app/InvoiceList.jsx` — for those apps the list is `AppTableToolbar` (`AppSearchInput`, inline Status `AppDropdown`, secondary `AppButton` Bulk Upload, primary Create Invoice) + `AppTable` + `AppPager`. Columns: Invoice ID (SemiBold link that opens the invoice), Reception Date, Email Reception Date, 1a / 2a Invoice, Country Station, Vendor Name, CUIT, Status (`AppStatusBadge`, tone = the status colour of /lookups); no View column (as in Figma); sorting stays client-side on the current page. Load errors now show in the table (new `loadInvoicesFailed` key). The inline green success banner became `useToast().success()` for every app. The old toolbar / table / pager JSX stays for SJO and ROSPBU. Create and Bulk Upload modals are untouched.
- `src/utils/appHelper.js` — `usesNewDesign(appId)` (list `NEW_DESIGN_APPS`, now `GP`).
- `src/locales/en.json`, `es.json` — `loadInvoicesFailed`; EN `appSubtitle` now has Figma's comma ("Search, review, and assign ...", shown on all three apps).
- `src/playground/PageSection.jsx` + `Playground.jsx` — playground section for the two new components. `CLAUDE.md` — layout list, reuse-first paragraph, `usesNewDesign`.

### Why
User request: build the whole General Payments screen from Figma node 49:11050, reusing the existing components and suggesting new reusable ones. Choices made with the user: GP only, repo date format kept, Figma columns without the unknown numeric column, no Reports tab, two generic components, banner to toast with the modals untouched.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Dates stay MM/DD/YYYY (repo rule) although the Figma sample reads like DD/MM/YYYY; the email date has no semicolon (`formatDateTime`).
- The Figma frame sits 30px from the navbar and sidebar and the navbar is 58px; the app shell uses 24px / 28px padding and a 56px header (sidebar / header work, not this frame): the content is 2px left and 8px higher than the design.
- Figma's sixth column ("2A Invoice" twice, values 2 to 5) has no known API field and was left out; Figma's header typos (Country STation, VenDOR, last column "CUIT") were not copied.
- Team Assignment and Invoice Details (still old screens) now sit inside the white tab card with 20px padding for GP; they were not opened with a real backend.
- The shell's 250px sidebar does not collapse on phones, so the GP content gets very narrow at 390px (no page overflow); the shell is outside this task.
- Reports tab, modals and SJO / ROSPBU screens wait for their Figma frames.

---

## 2026-12-03 — Logout moved into a profile menu (Feature: top-header)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, build passes; menu opened, closed with Escape and Logout clicked in the browser on a temporary page with a mock session, no console errors) · **Handoffs:** none

### What changed
- `src/components/GlobalLayout.jsx` — the separate Logout icon button is gone; the profile (avatar, name, role) at the top right is now a button with a chevron that opens a MUI `Menu` with one row, Logout. The menu reuses `MENU_PROPS` / `MenuOption` of `dropdownParts.js` (same 8px radius, shadow, 36px rows as `AppDropdown`), anchored under the profile and aligned to its right edge, min width 160px. Escape, a click outside and the arrow keys come from MUI; focus returns to the profile on close. Logout closes the menu, signs out and goes to `/login` as before. The menu sets `disableScrollLock`: MUI otherwise puts `overflow: hidden` on `<body>` while a menu is open, which made the page's vertical scrollbar disappear (the document is the scroller here); the profile sits in the sticky header, so the open menu stays attached while the page scrolls. `AppDropdown` / `AppPager` menus still lock scroll (their anchors move with the page).
- `src/index.css` — `.user-chip-btn` (button reset, hover / open tint, focus ring) and `.user-chip-chevron` (turns 180 degrees while open).
- `src/locales/en.json`, `es.json` — new key `profileMenu` (aria-label of the profile button); `logout` already existed.

### Why
User request: logout inside a dropdown opened by clicking the profile, with the same dropdown look as the design-system component.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- The real app was not opened (it needs a backend); the check used the real `GlobalLayout` with a mock `AuthContext` and a memory router, then the temporary page was deleted.
- The menu has one item. Other items (profile, language) can be added as more `MenuOption` rows.

---

## 2026-12-02 — Responsive audit of the generic components (Feature: ui-responsive)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, production build passes; measured in the browser at 360x800, 390x844, 768x1024, 1024x768, 1280x720, 1366x768, 1440x800 and 1920x1080; no console errors from the final code) · **Handoffs:** none

### What changed
- `src/components/AppButton.jsx` — Primary and Secondary: a label longer than the container wraps (`whiteSpace: normal`, `maxWidth: 100%`, centred) instead of pushing the button out. Tertiary and Link keep one line and their fixed height.
- `src/components/AppToggle.jsx` — the label wraps (`overflowWrap: anywhere`, `maxWidth: 100%`) instead of `nowrap`.
- `src/components/AppDropdown.jsx` — root `maxWidth: 100%`; a "top" label wraps, an inline label stays on one line; the field's `minWidth` is 0 for "top"; option labels are cut with an ellipsis and carry a `title`, so a long option no longer overflows the menu on a phone.
- `src/components/AppInputField.jsx` — a label longer than the field wraps instead of widening the column.
- `src/components/AppDocumentPreview.jsx` — the header and the file row wrap (`flexWrap`, `flex: 1 1 150px` / `1 1 200px`) at narrow widths.
- Already responsive and left alone: `AppModal`, `AppConfirmDialog`, `AppToast`, `AppLoader`, `AppTable` (scrolls inside itself), `AppPager`, `AppTableToolbar`, `AppTabs` (scrollable), `AppSearchInput`, `AppChip`, `AppStatusBadge`, `AppFormField`.
- No props, tokens, markup or business logic changed; no dependency added; no MUI / Tailwind upgrade. Only MUI `styled` rules changed (no Tailwind in these components).

### Why
User request: audit and improve the responsiveness of every generic reusable component, keeping the 1440x800 Figma design intact.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- `AppTabs` with an `actions` slot at about 360px: the tab row scrolls and the action sits beside it (nothing clipped, but cramped). Not changed: it would alter the layout, to be decided.
- Touch targets: Tertiary / Link buttons (19px high) and the small icon controls are below 44px, as drawn in Figma. Not changed (desktop design).
- Measured on a temporary test page (deleted); the old screens (InvoiceList, InvoiceDetails ...) need a backend and were not opened.
- 1440x800 desktop layout compared with the pre-change baseline: unchanged (0.1px sub-pixel in one file-name span).

---

## 2026-12-03 — App prefix for the generic reusable components (Feature: ui-naming)
**Agent:** frontend-agent · **Status:** Done (lint 0 errors / same 35 warnings, production build and a temporary playground build pass, every playground section exercised in the browser) · **Handoffs:** none

### What changed
- 17 files renamed with `git mv` (history kept), folders unchanged, extensions unchanged:
  `Button` → `AppButton`, `Tabs` → `AppTabs`, `Dropdown` → `AppDropdown`, `InputField` → `AppInputField`, `SearchInput` → `AppSearchInput`, `Chip` → `AppChip`, `Toggle` → `AppToggle`, `Table` → `AppTable`, `TableToolbar` → `AppTableToolbar`, `StatusBadge` → `AppStatusBadge`, `Pager` → `AppPager`, `Toast` → `AppToast`, `Loader` → `AppLoader`, `Modal` → `AppModal`, `ConfirmDialog` → `AppConfirmDialog`, `DocumentPreview` → `AppDocumentPreview`, `FormField` → `AppFormField` (all `.jsx` in `src/components/`).
- The component identifiers and extra named exports got the prefix too: `AppModalHeader` / `AppModalBody` / `AppModalFooter`, `AppTableLink` / `AppTableActionButton`, `AppField` / `AppReadOnly`.
- 50 import statements and 439 identifier references updated in 40 files (components, `ToastProvider`, `LoaderProvider`, 9 pages, the playground), done with an AST-based codemod so strings, CSS classes and MUI imports (`@mui/material/Table`, `Tabs`, `Button`, ...) were not touched. Comments that name a renamed file or show a `<Component>` example follow the new names (`index.css`, component headers, `dropdownParts.js`).
- `CLAUDE.md` (Layout, Conventions, Reuse first) uses the new names and states the naming rule; the playground section titles show the new names.
- No behaviour, props, styling or business logic changed.

### Why
User request: one unique, consistent naming convention (`App` prefix) for the custom generic reusable components; it also removes the clash with the feature-local `Toggle`, `StatusBadge` and `Field` of `integrationUi.jsx` / `emailUI.jsx` and with MUI's own `Button`, `Table`, `Tabs`.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None. Older entries of this file and of `DECISIONS.md` keep the old names on purpose (history is not rewritten): use the mapping above.

### Still to do / known issues
- Not renamed (by design): feature / page / layout components (`AppLayout`, `GlobalLayout`, `AuthRoute`, `CcppTab`, `InvoiceAuditTab`, `InvoicePdfViewer`, `SjoInvoiceFields`, `SourceEmailPreview`), providers / contexts / hooks (`ToastProvider`, `LoaderProvider`, `useToast`, `useLoader`, ...), the helper module `dropdownParts.js` (`MENU_PROPS`, `MenuOption`), the feature-local helpers in `integrationUi.jsx` / `emailUI.jsx`, the playground's own files and all third-party components.
- Validation gaps: the old screens (`InvoiceDetails`, `Users`, ...) need a backend to open, so they are covered by the build and lint (imports and JSX identifiers resolve) and not by a browser run. The only lint warnings are the 35 that were there before.
- New generic components must start with `App` (rule in `CLAUDE.md`).

---

## 2026-12-02 — InputField component (Feature: ui-input-field)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma node 49:10686 and the behaviour tested in the playground in the browser) · **Handoffs:** none

### What changed
- `src/components/InputField.jsx` (new, on MUI InputBase) — the Figma Input Field: 12px Medium label (Gray/700) above a 32px box (#FAFAFA fill, 1px Gray/300, 6px radius), placeholder "Enter" in Gray/400, optional 16px start icon, end slot and Caption (helper text) 6px under the box. Measured 288 x 55 like Figma (label 15px, 8px gap, box at y 23).
  `onChange(text)` (like Dropdown and SearchInput), `type`, `error`, `disabled`, `readOnly`, `required`, `inputProps`, `width`; the label is linked to the input (a click on it focuses the box).
  Extras chosen by the user (not in Figma): a show / hide eye for `type="password"` (lucide Eye / EyeOff, `aria-pressed`, Hide / Show password in both languages) and `multiline` + `rows` (a textarea).
- `src/playground/InputsSection.jsx`, `Playground.jsx` — InputField examples (idle, value, start icon + helper, error, unit, password eye, disabled, read-only, no label, narrow, multiline).
- `src/locales/en.json`, `es.json` — `inputPlaceholder` ("Enter" / "Ingrese"), `showPassword`, `hidePassword`. No new tokens or assets (the hidden icon slots of Figma are filled by the page).
- `CLAUDE.md`, `DECISIONS.md` (D-FE-019).

### Why
User request: develop the Input Field component from the Figma file.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Old screens still use native `<input className="input-field">` / `<textarea>` and `FormField`'s `Field`; they move to `InputField` when we go through them.
- Derived (confirm with the designer): hover (border Gray/400), focus (green border, no ring: the user asked for no ring), the error, disabled and read-only looks, the caption style, the end slot spacing, the password eye, the multiline box (5px padding, 18px lines).
- `required` is the native attribute only: no asterisk is drawn (Figma draws none).
- The Dropdown "top" field repeats the same box styles; they were not merged into a shared file (a later clean-up).

---

## 2026-12-02 — Dropdown: optional Search box in the menu (Feature: ui-dropdown-search)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma node 49:8239 and the behaviour tested in the playground in the browser) · **Handoffs:** none

### What changed
- `src/components/Dropdown.jsx` — new `searchable` prop (default `false`: nothing changes without it) and `searchPlaceholder`. The menu gets the Figma Search row (36px row, 29px box, grey fill, search icon, "Search" placeholder) as its first row. Typing filters the options (contains, ignoring case and accents) by `label` or an option's `searchText`; chosen options stay chosen while hidden; the text clears after the menu has closed; ArrowDown goes from the box to the list; Enter picks the first match (closes in single mode, toggles in multiple mode); Escape closes; a clear (x) shows while there is text; "No records found" shows when nothing matches. Works for single and multiple. The box stays at the top while a long list scrolls; it sits outside the `listbox`, so screen readers still hear a plain list of options.
  Built through MUI Menu's `slots.list` (a `SearchableList` wrapper around `MenuList`); hidden options stay in the list, disabled, so MUI keeps the chosen value and its keyboard movement skips them.
- `src/components/dropdownParts.js` — `MenuOption` takes `filteredOut` (hides a row).
- `src/assets/icons/table/dropdown-search.svg` (new) — the Figma search icon, downloaded and scanned clean; it differs from `table-search.svg` (stroke 1.3 and #9CA3AF against 1.5 and #6B7280), so both stay. The clear cross is the existing `table-search-clear.svg`.
- `src/index.css` — `--menu-search-bg` token (Gray/50); `src/playground/InputsSection.jsx` — searchable examples (single, multiple with accents, a 40-item list). No new locale keys (`search`, `clearSearch`, `noRecords` already exist in both languages).
- `CLAUDE.md`, `DECISIONS.md` (D-FE-018).

### Why
User request: add a search box to the dropdown component, configurable (show or hide), from the Figma node.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Figma draws the Search row only in the checkbox menu; single mode with search is derived (confirm with the designer), as are the clear cross, the "No records found" line and the 4px / 3.5px spacing around the row.
- The box shows exactly the Figma look (1px Gray/300 border, Gray/50 fill) in every state: it has no focus border or ring, because it takes focus as soon as the menu opens and the ring looked like a second border. The text cursor marks the focus.
- The filter is client-side only (no `onSearch` callback): a page that loads options from the server needs a follow-up.
- A `label` that is not a string needs a `searchText`, otherwise it cannot be matched.

---

## 2026-12-02 — Toasts slide down from the top centre, 2.5 s (Feature: ui-toast)
**Agent:** frontend-agent · **Status:** Done (build + lint; timing, position, stacking, X, hover pause checked in the playground in the browser) · **Handoffs:** none

### What changed
- `src/context/ToastProvider.jsx` — toasts are centred horizontally at the top of the window (were top-right), slide down from the top edge (0.3 s), stay fully visible for 2.5 s for every type (were Success / Info 4 s, Warning / Danger 6 s) and slide back up (0.3 s); the X closes with the same slide-out. Several toasts stack downwards in the centre. MUI Snackbar's timer is 2.8 s because it starts while the toast slides in. Hover or keyboard focus still pauses the timer (it restarts for half the time when it ends). With "reduce motion" set in the system there is no slide.
  A closed toast now stays in the list until its slide-out ends, so `toast.dismiss(id)` also slides out.
- `src/playground/FeedbackSection.jsx` — caption updated; the "danger" button called a method that does not exist (`toast.danger`, the API is `toast.error`): fixed.

### Why
User request: the toast should slide down from the top for 2.5 s and be centred horizontally.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- 2.5 s is short for long error messages (chosen: all four types). Hover or focus pauses the timer, and the X closes earlier.
- Toast width is still 400 px (max the window minus 48 px).

---

## 2026-12-02 — Not-allowed cursor on every disabled control (Feature: ui-disabled-cursor)
**Agent:** frontend-agent · **Status:** Done (build + lint; every control checked in the playground in the browser) · **Handoffs:** none

### What changed
- Same treatment as `Button` (see the entry below) for the other disabled-capable controls: `Pager` Previous / Next, `DocumentPreview` action buttons and its file selector, `Chip` remove cross, `Table` helpers (`TableLink`, `TableActionButton`; they get a 50 % faded disabled look, derived), `Tabs` (disabled tab; a disabled link tab neither navigates nor reports a change), `Dropdown` and `SearchInput` fields (the text area now shows the cursor too).
  Disabled MUI-ButtonBase controls keep pointer events on so the cursor shows; native disabled buttons never fire clicks; link-like ones are stopped with `preventDefault`. `Toggle` already did this.
- `src/playground/TabsSection.jsx`, `TableSection.jsx` — disabled link tab, disabled `TableLink` / anchor / `TableActionButton` examples.
- `CLAUDE.md` (Conventions) — the rule for new disabled controls.

### Why
User request: add the cursor action for disabled controls everywhere, as for the Toggle and the Button.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Disabled controls now receive hover: a `title` tooltip on them shows, and their look does not change on hover (checked for buttons, chip cross, tabs, table helpers, pager).
- Old screens' native buttons / `.btn` classes and legacy controls are untouched (they use the browser's own disabled cursor or their own CSS).

---

## 2026-12-02 — Button: not-allowed cursor when disabled (Feature: ui-button)
**Agent:** frontend-agent · **Status:** Done (build + lint; checked in the playground in the browser) · **Handoffs:** none

### What changed
- `src/components/Button.jsx` — a disabled Button shows `cursor: not-allowed` (like the disabled Toggle). MUI switches pointer events off on disabled buttons, which hides any cursor, so they stay on (`pointer-events: auto`) and clicks are blocked in `Button`: native disabled buttons never fire them, and a disabled link (`component="a"` / `Link`, `href`) is stopped with `preventDefault`, so it does not navigate. A disabled link no longer underlines on hover.
- `src/playground/ButtonsSection.jsx` — a disabled anchor example.

### Why
User request: show the cursor action on a disabled Button, as on the Toggle.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Disabled buttons now receive hover, so a `title` tooltip on a disabled Button shows (a small side effect); their look does not change on hover (checked for primary and link).
- Other ButtonBase-based controls still use the default disabled cursor: Pager Previous / Next, DocumentPreview action buttons, the Chip remove cross, Table / Pager helpers. Not changed (only Button was asked).

---

## 2026-12-02 — Toggle component (Feature: ui-toggle)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma node 49:8187 and the behaviour tested in the playground in the browser) · **Handoffs:** none

### What changed
- `src/components/Toggle.jsx` (new, on MUI Switch) — the Figma toggle: 36.667 x 20 track, 16.667 thumb, ON green / OFF grey, text right (`label`) or OFF / ON around it (`onOffLabels`), `disabled` = the pale "No Action" look. Real `role="switch"`; click on the switch or its text and Space toggle it.
- `src/playground/ToggleSection.jsx` (new) + a line in `Playground.jsx` — interactive examples and the Figma grid.
- `src/index.css` — `--toggle-*` tokens; `src/locales/en.json`, `es.json` — `toggleOff`, `toggleOn`.
- `CLAUDE.md`, `DECISIONS.md` (D-FE-017). No icons or other assets (the toggle is plain shapes).

### Why
User request: implement the Toggle / Switch component from the Figma file.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- The two hand-written toggles (`.sap-toggle` in `integrationUi.jsx`, `.email-toggle` in `emailUI.jsx`) are untouched: they move to `Toggle` when we go through those screens.
- Figma draws "No Action" as a pale variant; here it is the disabled look (`disabled`), as chosen. A disabled toggle that is ON is not drawn in Figma: derived (pale green track, thumb on the right).
- Derived (confirm with the designer): hover (none), the keyboard focus ring (green outline), the cursor. The right text in Figma changes with the state ("Enabled" / "Disabled" / "No Action"): here the page passes the `label` it wants.
- "OFF" / "ON" are the same words in English and Spanish (new keys `toggleOff` / `toggleOn`); change the Spanish values if a translation is wanted.
- With `onOffLabels` the visible words alone do not say what the switch controls: pass an `aria-label`.

---

## 2026-12-02 — Component playground (Feature: ui-playground)
**Agent:** frontend-agent · **Status:** Done (build + lint; every section opened and exercised in the browser) · **Handoffs:** none

### What changed
- `playground.html` + `src/playground/` (new) — one page that shows every design-system component with its variants and states: Button, Tabs, Dropdown, SearchInput, Chip, Table, TableToolbar, StatusBadge, Pager, DocumentPreview (with a sample PDF), Toast, Loader, Modal, ConfirmDialog.
  `main.jsx` mounts the same providers as `App.jsx` (theme, language, toasts, loader) plus a `MemoryRouter`; a header switch changes EN / ES; a side menu jumps between sections.
- `CLAUDE.md` (Layout) — how to open it and the rule that each new component gets a section.

### Why
User question: how can I check the components developed so far, like a playground? Chosen: a standalone dev page (no Storybook).

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- Run `npm run dev` and open `http://localhost:<port>/playground.html` (the port Vite prints, usually 5173). No new dependency; no backend needed (the dev server's `/api` proxy is simply unused).

### Still to do / known issues
- Not in the production build (checked: the `dist` folder holds `index.html` and `assets` only, no playground text). It is copied into the Docker build stage with the rest of the repo but never reaches the final nginx image.
- The sample text of the playground is English and not translated (developer tool); the components' own texts follow the EN / ES switch.
- Dropdown `multiple` still shows comma text (chips are not wired in yet).

---

## 2026-12-02 — Chip component (Feature: ui-chip)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma node 32:8524 and the behaviour tested in the browser with a temporary page, since removed) · **Handoffs:** none

### What changed
- `src/components/Chip.jsx` (new) — the Figma chip: 21px grey pill, label and a 12px remove cross; `onDelete` shows the cross (a button named "Remove <label>" / "Quitar <label>"), `disabled`, long labels end with an ellipsis.
- `src/assets/icons/chip-remove.svg` (new) — the Figma cross, downloaded and scanned (no scripts, animation or links). It differs from `table-search-clear.svg` only in its stroke colour (#374151 vs #6B7280), so both files stay.
- `src/index.css` — `--chip-*` tokens; `src/locales/en.json`, `es.json` — `chipRemove`.
- `CLAUDE.md`, `DECISIONS.md` (D-FE-015).

### Why
User request: implement the chip used to show multiple selection in a multi-select input.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- `Dropdown` `multiple` still shows the chosen labels as comma text: wiring chips into the field (wrapping, overflow, field height, removing from the field) waits for the Figma of the multi-select field.
- Figma draws only the default chip. Derived (confirm with the designer): the cross hover, the keyboard focus ring and the disabled look (50 % opacity); the chip has no other colours or sizes.

---

## 2026-12-01 — DocumentPreview component (Feature: ui-document-preview)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma node 10:11074 and the behaviour tested in the browser with a temporary page and a sample PDF, since removed) · **Handoffs:** none

### What changed
- `src/components/DocumentPreview.jsx` (new) — the Figma panel: title, Add Attachment (shared `Button`, tertiary xs), close, file selector (MUI Select with the "n of N" pill and the file list), mail / download / expand / paperclip-with-count buttons, and the PDF in the browser's viewer (iframe, `#toolbar=1&navpanes=1&view=FitH` as before).
  Controlled, no API calls. Download is a link with `download`; expand opens the file in a new tab unless `onExpand` is given; `children` replace the PDF frame (e.g. an email preview).
- `src/assets/icons/document/` (new) — 8 Figma SVGs, downloaded and scanned (no scripts, animation or links) before use. The big PDF picture in the Figma frame is a mock-up of the browser viewer and is not shipped.
- `src/index.css` — `--docpreview-*` tokens; `src/locales/en.json`, `es.json` — `documentPreview`, `addAttachment`, `downloadFile`, `documentFileOf`, `attachmentsTitle`.
- `CLAUDE.md`, `DECISIONS.md` (D-FE-014).

### Why
User request: implement the Document Preview component from the Figma file.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Nothing uses `DocumentPreview` yet: `InvoicePdfViewer` (Invoice Details) and its `.pdf-panel*` CSS stay until that screen is migrated (upload, source-email and attachment-list wiring belong to that task).
- Not drawn in Figma, so derived (confirm with the designer): hover and focus looks, disabled buttons, the single-file selector (no list, no pill, no chevron), the no-files state, the error line, the dark frame colour behind the PDF while it loads.
- The 10px "3 of 9" text is Roboto in Figma; Inter is used. Figma's 3/9 and 2 are placeholder numbers.
- The Figma frame is 516px tall inside a 728px panel; the viewer fills whatever height the parent gives (516px minimum basis).

---

## 2026-12-01 — Dropdown, SearchInput, Table, TableToolbar, StatusBadge and the Figma Pager (Feature: ui-table)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma nodes 10:9731 / 10:10061 / 10:10049 / 10:9238 / 10:10119 / 10:11369 / 10:10366 and the behaviour tested in the browser with a temporary page, since removed) · **Handoffs:** none

### What changed
- `src/components/Dropdown.jsx` (new, on MUI Select) — form field (label above, 32 px) and toolbar filter (`labelPosition="inline"`, 34 px), single or `multiple` (checkbox rows), `startIcon`, `helperText`, `error`, `disabled`.
- `src/components/dropdownParts.js` (new) — menu panel and option row shared by Dropdown and Pager (a `.js` file so the component files only export components).
- `src/components/SearchInput.jsx` (new, on MUI InputBase) — 342 px search with the Figma icon, clear button, Escape clears.
- `src/components/Table.jsx` (new, on MUI Table parts) — `Table`, `TableLink`, `TableActionButton`: columns config, sortable headers (controlled), loading / error / empty states, `footer` slot, sideways scroll.
- `src/components/TableToolbar.jsx` (new) — search left; filters and actions right.
- `src/components/StatusBadge.jsx` (new) — Pending (yellow) / Processed (blue) from Figma, plus derived success / danger / neutral.
- `src/components/Pager.jsx` — rebuilt to the Figma footer ("1 - 8 of 40 items", Rows per page, Previous [1] of 5 Next) on MUI Select / ButtonBase; same props as before, so Users, Configuration, Team Assignment, Email Registration and the two Integration Dashboard tables change look without code changes.
- `src/index.css` — `--field-*`, `--menu-*`, `--table-*`, `--pager-*`, `--badge-*` tokens (derived ones marked).
- `src/assets/icons/table/` (new) — 11 Figma SVGs (search, clear, sort, edit, delete, upload, plus, pager / dropdown chevrons, check mark), scanned before use (only an internal `#id` reference in the check mark).
- `src/locales/en.json`, `es.json` — `pagerSummary`, `pagerRowsPerPage`, `pagerOf`, `searchPlaceholder`, `clearSearch` (Spanish "Mostrando 1 a 8 de 40 registros" / "Filas por página:" as in the Spanish Figma frame).
- `CLAUDE.md`, `DECISIONS.md` (D-FE-013).

### Why
User request: implement the Table component (search, bulk upload, create invoice, status filter) and the Dropdown it needs from the Figma file.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- No page uses the new components yet except `Pager` (rebuilt in place). InvoiceList, Users, Configuration ... still use the global `table` CSS, native selects and `.badge-*`; migrating them is a separate task.
- Not drawn in Figma, so derived (confirm with the designer): row hover, focus rings, disabled / error looks, selected menu row, sorted-column arrow, success / danger / neutral pills, menu 4 px offset and 280 px max height.
- Figma's column widths do not always fit their header text (the Spanish headers and "ORDER TOTAL AMOUNT" overflow their cells, the CCPP columns add up to 1,102 px in a 1,089 px frame): `width` is a minimum, so those columns grow a few pixels and the table scrolls sideways.
- The Figma toolbar filter text is Roboto 14 (everything else is Inter): Inter is used. The 16 px chevron inside that filter is an empty layer; the visible chevron is the 18 px one.
- Figma's two sort icons differ by 0.0001 px: one file is used. The last row has no bottom line (the frame's border closes the table).
- Checked in the browser at 1x only; the first Figma frame has a 1,455 px table in a 1,090 px frame, so a classic scrollbar adds about 17 px of height to the frame.

---

## 2026-11-30 — Tabs component and Figma tab look (Feature: ui-tabs)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma and the behaviour tested in the browser with a temporary page, since removed) · **Handoffs:** none

### What changed
- `src/components/Tabs.jsx` (new) — `Tabs`: `items` (`id`, `label`, `to`, `replace`, `icon`, `badge`, `disabled`), `value` + `onChange` (button tabs) or router links
  (active by route, or by `value`), an `actions` slot at the right end. Built on MUI `Tabs` / `Tab` (`variant="scrollable"`, `scrollButtons="auto"`): `tab` roles with
  `aria-selected`, arrow-key / Home / End movement, scroll buttons when the tabs do not fit. Styled with `styled()` and the `--tabs-*` tokens (MUI 9: the tab row is `.MuiTabs-list`).
- `src/index.css` — `.tab-bar` / `.tab-link` restyled to Figma (nodes 10:9233 / 10:11903): grey `#F8F8F8` strip, 52 px, rounded top corners 12 px, 14 px labels,
  selected = 600 green with a 3 px green line, hover darker, focus ring, disabled; new `.tab-badge`; `--tabs-*` tokens. The 5 older tab bars
  (AppLayout, InvoiceDetails, Configuration, EmailConfigurationForm, IntegrationDetail) follow the new look without code changes (same tokens, not the same code).
- `CLAUDE.md`, `DECISIONS.md` (D-FE-012).

### Why
User request: implement the Tab component from the Figma file (the tab bar of the "Audit History - List" page and the single Team Assignment tab).

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Nothing uses `Tabs` yet; the 5 older bars still use the classes directly. Migrating them is a separate task.
- Configuration's own utility classes (`border-b-2`, `bg-transparent`, ...) override the new look: its selected line stays 2 px instead of 3 px. Removing those classes from
  `Configuration.jsx` fixes it (not done: callers were left untouched by choice).
- On today's screens the grey strip sits above the page content, not inside a card as drawn in Figma: it shows as a separate grey header above the content card.
- Not in Figma, derived: hover `#1F2A37`, focus ring, disabled (50 %), the red counter, icon gap. No arrow-key movement between tabs (Tab reaches each one).
- The search, filter, table and pagination in the same Figma frame belong to other components and were not touched.
- Checked at a 1.25 device pixel ratio only (the 1 px bar line is drawn as 0.8 px there).

---

## 2026-11-30 — Sidebar updated to the Figma design (Feature: ui-sidebar)
**Agent:** frontend-agent · **Status:** Done (build + lint; all 5 Figma variants compared with the real sidebar and the behaviour tested in the browser with a temporary harness, since removed) · **Handoffs:** none

### What changed
- `src/components/GlobalLayout.jsx` — sidebar markup: "MENU APPS" label with the Figma toggle icon, items with Figma's grey / green (active) SVG icons
  (General Payments: credit-card, SJO: file-text, ROSPBU: file-check, Settings: settings), Settings chevron that rotates when the submenu is open, submenu bullets
  and the bottom footer ("UAM (Full Admin)" / app codes) removed. Header, routes and behaviour (collapse saved in the browser, Settings opens the submenu) unchanged.
- `src/index.css` — the sidebar and collapse blocks rewritten: 250 px (58 px collapsed), items 40 px tall with 10 px gaps, radius 4, 14 px labels, active = light-green
  fill + 600 green label, hover light grey, submenu restyled; `--sidebar-*` tokens added.
- `src/assets/icons/sidebar/` (new) — the 11 Figma SVGs, unchanged. `src/locales/en.json`, `es.json` — `menuApps`.
- `CLAUDE.md`, `DECISIONS.md` (D-FE-011).

### Why
User request: check the sidebar against the Figma design (node `10:6662`, 5 variants) and update whatever differs.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- Hover, the open Settings submenu and keyboard focus are not drawn in Figma: hover `#F3F4F6`, the submenu style and the focus ring are derived.
- Figma says "General Payment"; the app keeps "General Payments" (user's choice, key `GPFull`). The Spanish "MENÚ APPS" is my translation: please confirm it.
- A new app or settings item needs a grey and a green SVG in `src/assets/icons/sidebar/`; unknown apps fall back to the SJO icon.
- Not verified under the production CSP (the dev server sends none): the icons are `data:` URIs or, for the two Settings SVGs (over 4 KB), files under `/assets/` (same origin).
  The SVGs carry an inline `style="display: block"` as exported. Checked at a 1.25 device pixel ratio only. Used a stand-in login for the harness, not a real session.
- Old CSS that is gone: `.sidebar-footer`, `.nav-subitem-bullet`, `.sidebar-section-label .count`.

---

## 2026-11-30 — ConfirmDialog rebuilt from the Figma delete dialog (Feature: ui-confirm-dialog)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma at every nested level and the behaviour tested in the browser with a temporary gallery, since removed) · **Handoffs:** none

### What changed
- `src/components/ConfirmDialog.jsx` — rewritten in place on `Modal` parts mode: 343 px, radius 8, no header or X, optional `icon` in an 82 px light-red circle,
  centred title (18 px / 500) and message (14 px), `Button` `secondary` neutral `xs` + `danger` `xs` centred, backdrop black 25 %. Props `title`, `message`,
  `confirmLabel`, `onConfirm`, `onClose` unchanged; new `icon`. Busy state (buttons disabled, label "Working...", no closing) and the inline error alert kept.
- `src/components/Modal.jsx` — `slotProps` are now merged (a caller can restyle the backdrop; the panel keeps its own styling). Nothing else changed.
- `src/assets/icons/confirm-remove-member.svg` (new) — Figma's person-minus glyph, unchanged; not used by any caller yet.
- `src/index.css` — `--confirm-*` tokens. `CLAUDE.md`, `DECISIONS.md` (D-FE-010).

### Why
User request: implement the Figma delete dialog (nodes `10:12300` / `10:12301`); it is the design of what `ConfirmDialog` does for 7 screens.

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- The 7 callers (remove members, delete user / item / mailbox / integration / extraction profile, send invoice back) are untouched, so they get the new
  centred look now but **no icon** (none is passed) and always a red button, including "send back". Passing icons, for example the remove-member glyph in
  `TeamAssignment.jsx`, is a separate task. The dialog has no X any more (Escape and a backdrop click still close it).
- The message colour changed from grey to the Figma dark `#111928`. Line breaks differ from Figma's for the example text: Figma's message box is 261 px wide,
  this one uses the full 295 px (your choice).
- Not verified under the production CSP (the dev server sends none): the icon is a `data:` URI; the SVG carries an inline `style="display: block"` as exported.
- Checked at a 1.25 device pixel ratio only (Cancel reads 33.6 px tall because Chrome draws its 1 px border as 0.8 px there).

---

## 2026-11-30 — Loader component and global useLoader() (Feature: ui-loader)
**Agent:** frontend-agent · **Status:** Done (build + lint; compared with Figma and the behaviour tested in the browser with a temporary gallery, since removed) · **Handoffs:** none

### What changed
- `src/components/Loader.jsx` (new) — `Loader`: `variant` `overlay` (default: window dimmed 25 %, white 154 x 103 card with the ring and "Loading please wait") or
  `inline` (ring plus optional text, no card); `open`, `delay` (ms before the overlay appears, default 200), `message`. The overlay blocks mouse and touch
  clicks on the page behind and is announced with `role="status"`.
- `src/context/LoaderContext.js` (new) — `LoaderContext` and `useLoader()`; `src/context/LoaderProvider.jsx` (new) — `show(message?)` returns an id, `hide(id)`
  removes it; the overlay stays while any shown id is not hidden (overlapping calls), the message is the latest `show()`'s.
- `src/assets/icons/loader-ring.svg` (new) — the Figma ring, unchanged, turned with the existing `.spin` class (1 s, linear).
- `src/index.css` — `--loader-*` tokens. `src/locales/en.json`, `es.json` — `loadingPleaseWait`.
- `src/App.jsx` — `<LoaderProvider>` inside `ToastProvider`, around `AuthProvider`; the block inside is indented two more spaces (use `git diff -w`).
- `CLAUDE.md`, `DECISIONS.md` (D-FE-009).

### Why
User request: implement the Loader component from the Figma file (node `10:8243`).

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- No screen uses `useLoader()` yet. The `CircularProgress` in `AuthRoute`, the `Loader2` spinners inside buttons and the "Loading…" text rows are not migrated.
  Nothing is wired into `apiClient` (it would also flash for the 4 s dashboard polling and the session keep-alive).
- Keyboard focus is not trapped: with the overlay up, Tab can still reach controls behind it (mouse and touch are blocked).
- The Spanish text "Cargando, por favor espere" is my translation: please confirm it.
- Not verified under the production CSP (the dev server sends none). The ring is a `data:` URI, which `img-src` allows; the SVG carries an inline
  `style="display: block"` as exported, kept unchanged. Not tested with a screen reader.
- Checked at a 1.25 device pixel ratio only. The ring box (42.43 px) is the rotated bounding box Figma uses; the SVG keeps its own 30 px, so there is no `size` prop.
- Bundle +2.8 kB (0.9 kB gzip): the provider is mounted app-wide.

---

## 2026-11-30 — Modal rebuilt from Figma: header, body, footer (Feature: ui-modal)
**Agent:** frontend-agent · **Status:** Done (build + lint; both Figma modals compared in the browser and the behaviour tested with a temporary gallery, since removed) · **Handoffs:** none

### What changed
- `src/components/Modal.jsx` — upgraded in place; `title`, `onClose`, `width`, `children` work as before. New: `subtitle`, `headerActions`,
  `footer`, `open`, `density` (`comfortable` | `compact`), `radius`, `closeOnBackdrop`, `closeOnEscape`; exported parts `ModalHeader`,
  `ModalBody`, `ModalFooter` for hand-composed layouts. Header and footer stay fixed and only the body scrolls. `onClose` now gets
  `(event, reason)` with reason `closeButton`, `backdropClick` or `escapeKeyDown`.
- `src/assets/icons/modal-close.svg` (new) — Figma's close X (the Bulk Upload version), unchanged.
- `src/index.css` — `--modal-*` Figma tokens.
- `CLAUDE.md`, `DECISIONS.md` (D-FE-008).

### Why
User request: reusable, flexible Modal with the header, body and footer of two Figma modals (Create Invoice `1:4249`, Bulk Upload `1:2422`).

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- The 7 existing `<Modal>` callers and `ConfirmDialog` get the new look at once: header with title and divider, 24 px body padding, radius 12,
  no shadow, title is an `h2` at 18 px / 600 (was `h3` 1 rem). They keep their own `modal-actions` button row inside the body; moving it to
  `footer` is a separate task. The 2 hand-rolled overlays in `InvoiceList.jsx` (the Figma Create Invoice and Bulk Upload modals) are not migrated.
- Dead CSS now: `.modal-panel`, `.modal-header`, `.modal-header h3`, `.modal-close` (only the old Modal used them) and `.modal-overlay`. Left in place.
- Footer buttons: Create Invoice draws them with 16 px side padding, `Button` size `xs` has 12 px (about 8 px narrower each, 63.8 / 62.2 px
  against 72 / 71 px). Bulk Upload header action: Figma draws a 28 px button, the demo used `Button` `xs` (34 px), a free slot.
- Figma inconsistencies resolved by choice or by an applied default, see D-FE-008: title font, close glyph, disabled primary button
  (#78C596 in one design, 30 % opacity in the other; `Button`'s disabled look is used).
- Checked at a 1.25 device pixel ratio only (heights read 0.4 px under Figma because Chrome draws the two 1 px dividers as 0.8 px).
  Not checked: a second modal opened over another, screens under about 500 px wide.

---

## 2026-11-27 — Toast component and global useToast() (Feature: ui-toast)
**Agent:** frontend-agent · **Status:** Done (build + lint; the 4 Figma types compared in the browser and the behaviour tested with a temporary gallery, since removed) · **Handoffs:** none

### What changed
- `src/components/Toast.jsx` (new) — `Toast`: `type` `info | warning | danger | success`, optional close button (`onClose`, `closeIcon`),
  messages wrap up to 3 lines then end with an ellipsis (full text as tooltip on hover), `role` alert (warning / danger) or status (info / success).
- `src/context/ToastContext.js` (new) — `ToastContext` and `useToast()`; `src/context/ToastProvider.jsx` (new) — provider on MUI `Snackbar`:
  top-right stack, Success / Info close after 4 s, Warning / Danger after 6 s, X closes, timer pauses while hovered or focused.
- `src/assets/icons/toast-{info,warning,danger,success,close}.svg` (new) — the Figma icons, unchanged.
- `src/index.css` — `--toast-*` Figma colour tokens.
- `src/App.jsx` — `<ToastProvider>` between `LanguageProvider` and `AuthProvider`; the block inside is indented two more spaces (use `git diff -w`).
- `CLAUDE.md`, `DECISIONS.md` (D-FE-007).

### Why
User request: build generic reusable components from the Figma file, Toast second (Toast component node 1:1978).

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- No screen uses `useToast()` yet. 8 files still hand-roll their own toast or notice with a `setTimeout`: `InvoiceList`, `InvoiceDetails`,
  `TeamAssignment`, `CcppTab`, `Users`, `Configuration`, `EmailRegistrationTab`, `IntegrationDetail`. Migrating them is a separate task.
- Bundle +12.7 kB (4.3 kB gzip): the provider is mounted app-wide.
- Not verified under the production CSP (the dev server sends none). The icons are bundled as `data:` URIs, which `img-src` allows; check once on a DEV deployment.
  The Figma SVGs carry an inline `style="display: block"` as exported, kept unchanged.
- A toast does not survive a full page reload (for example the 401 redirect, which uses `window.location`).
- Figma's Theme property only has Light: no `theme` prop (the app is light-only).
- Checked at a 1.25 device pixel ratio only (heights read 44.6 px against Figma's 45 because Chrome draws the 1 px border as 0.8 px there).
- Details applied without a question are listed in D-FE-007.

---

## 2026-11-27 — Generic Button component from Figma (Feature: ui-button)
**Agent:** frontend-agent · **Status:** Done (build + lint; all 46 Figma variants compared in the browser with a temporary gallery, since removed) · **Handoffs:** none

### What changed
- `src/components/Button.jsx` (new) — `Button`: variant `primary | secondary | tertiary | link`, color `default | neutral | danger`
  (Figma's "Cancel" / "Delete"), size `xs | sm | md | lg`, `startIcon` / `endIcon`, MUI `ButtonBase` underneath (focus, disabled,
  `component` / `href`), `type="button"` by default, visible keyboard focus ring.
- `src/index.css` — `--btn-*` Figma colour tokens (before the legacy `.btn` rules); the derived ones are marked.
- `CLAUDE.md` — Button added to the shared widgets and to "Reuse first".
- `DECISIONS.md` — D-FE-006.

### Why
User request: build generic reusable components from the Figma file, Button first (Buttons node 1:1465).

### Cross-repo impact
- None

### New env vars / dependencies / commands for the user
- None

### Still to do / known issues
- No screen uses `Button` yet. Migrating the `.btn` classes (about 90 uses) and the MUI `<Button>` in `Login.jsx` / `ConfirmDialog.jsx` is a
  separate task; the legacy `.btn*` CSS stays until then. `btn-send-back` (blue) and the icon-only buttons have no Figma equivalent.
- Cancel / Delete Hover and Disabled are not in Figma: derived tokens (Gray/600, Red/800, 50% mix with white; light fills Gray/100, Red/100). Confirm with the designer.
- Figma's greens (#00843D, hover #006B32) differ from `--primary-color` (#167A3C); Button uses its own tokens, the app palette is unchanged.
- Rendered widths are about 1 px below the Figma frames (Figma's text frames are wider than the rendered Inter label); heights, padding, gap,
  icon sizes and colours match. Checked at a 1.25 device pixel ratio only (Chrome draws the 1 px Secondary border as 0.8 px there).
- Tertiary and Text Link are 19 px tall as drawn in Figma, below the 24 px WCAG 2.2 target size.

---

## 2026-11-25 — Inbox tab and pages removed from every application (Feature: email-inbox)
**Agent:** frontend-agent · **Status:** Done (build + lint) · **Handoffs:** none

### What changed
- `src/components/AppLayout.jsx` — the "Inbox" tab is gone; the app tab bar is Invoices (+ Team Assignment for admins).
- Deleted `src/pages/app/Inbox.jsx`, `InboxEmailDetail.jsx`, `inboxUi.jsx` and `src/services/mailboxEmails.service.js`
  (nothing else used them); `src/App.jsx` no longer has the `inbox` / `inbox/:emailId` routes (those URLs now fall through
  to the app's catch-all like any unknown path).
- `src/index.css` — the `inbox-*` block removed. `src/locales/en.json`, `es.json` — the 50 `inbox*` keys removed.
- `DECISIONS.md` D-FE-005 marked obsolete.

### Why
User request: remove the Inbox tab from the invoice list page, and its pages too.

### Not changed
- Backend `/apps/{appId}/mailbox-emails` and `/apps/{appId}/mailboxes` endpoints stay (no UI uses them now).
- Mailbox registration in Settings > Email Configuration is unchanged (it still uses the `inbox` folder default).
- `nginx.conf` (protected) still mentions InboxEmailDetail in a comment only; no behaviour depends on it.

---

## 2026-11-24 — Date/time localization: user time zone, MM/DD/YYYY (Feature: localization)
**Agent:** frontend-agent · **Status:** Done (build + lint; formatter checked in UTC+05:30; Details / Audit History checked in the browser with a mocked API) · **Handoffs:** none

- `src/utils/dateTime.js` (new) — `formatDate` (MM/DD/YYYY; date-only values never shifted), `formatDateTime`
  (MM/DD/YYYY hh:mm AM in the browser's time zone), `toUtcIso` (local entry -> UTC for the API), `todayLocal`, `userTimeZone`.
- Used by: Invoices grid (reception date, email reception date), Invoice Details (email reception, invoice / reception dates,
  ROSPBU dates, Salesforce dates), Audit History, Inbox, source email preview, Email Configuration and Integrations pages
  (`emailUI.formatDateTime` / `integrationUi.formatDateTime` delegate to it).
- Create Invoice / Bulk Upload: "today" is the user's local date (was the UTC date); the email reception date/time typed by the
  user is sent as UTC (`toUtcIso`).

### Known limits
- Native `<input type="date">` pickers (ROSPBU create, integration filters) display in the browser's locale format; the value is
  still YYYY-MM-DD. Currency formatting was left unchanged (user decision).

---

## 2026-11-24 — Invoice Details "Audit History" tab (Feature: invoice-audit-history)
**Agent:** frontend-agent · **Status:** Done (build + lint; checked in the browser with a mocked API) · **Handoffs:** none

- `src/components/InvoiceAuditTab.jsx` (new) — table: date & time (user's locale), action badge, user ("System" for sync /
  mailbox changes), changed fields as "Field: old -> new" (known fields translated, others humanized; true/false as Yes/No).
  Loads `GET /apps/:appId/invoices/:invoiceId/audit-history` each time the tab opens; Refresh button.
- `src/pages/app/InvoiceDetails.jsx` — third tab "Audit History" next to Details / CCPP (every app).
- Locales: `auditHistory`, `audit*` keys, `yes`, `no`.

---

## 2026-11-24 — Collapsible side menu (Feature: menu-collapse)
**Agent:** frontend-agent · **Status:** Done (build + lint; checked in the browser under the strict CSP, no API) · **Handoffs:** none

- `src/components/GlobalLayout.jsx` — collapse / expand button (PanelLeftClose / PanelLeftOpen) in the top-right corner of the menu;
  collapsed = 64 px, icons only with tooltips; clicking the Settings icon expands the menu and opens the section. The choice is
  kept in localStorage (`sidebarCollapsed`).
- `src/index.css` — `.sidebar-toggle`, `.sidebar.collapsed` rules, width transition (off with prefers-reduced-motion).
- Locales: `collapseMenu`, `expandMenu`.

---

## 2026-11-23 — Environment layer (_DEV / _STG / production variables) + .vela per-branch pipeline (Feature: env-layer)
**Agent:** frontend-agent · **Status:** Done (build + lint; DEV/STG/PROD bundles checked; Docker images not built - no Docker here) · **Handoffs:** none

- `src/config/env.js` (new) — the only reader of `import.meta.env`. `VITE_APP_ENV` DEV/STG/PROD selects `VITE_<NAME>_DEV`,
  `VITE_<NAME>_STG` or `VITE_<NAME>`; no fallback between environments. Exposes `config.apiBaseUrl` and `config.msal`.
- `msal.service.js` reads `config.msal`; `network.service.js` uses `config.apiBaseUrl` (`/api` or `VITE_API_BASE_URL*` + `/api`).
- `Dockerfile` / `.DEV` / `.STG` — set `VITE_APP_ENV` (PROD / DEV / STG); runtime stage writes the API origin and a custom MSAL
  authority origin into the nginx CSP (`__CSP_EXTRA_ORIGINS__` in connect-src / frame-src; https host only).
  `.DEV` / `.STG` back to the numeric `USER 101:101` (`USER nginx` breaks Kubernetes runAsNonRoot).
- `.vela` — header documents the mapping; production secrets: duplicate `VITE_MSAL_CLIENT_ID` removed, missing
  `VITE_MSAL_AUTHORITY` added (the prod step referenced it); branches `stage`+`staging`, `main`+`production`.
- `.env.example`, `CLAUDE.md` updated.

- Follow-up: the selector is `ENVIRONMENT` (DEV / STAGE / PROD) in `.env` and in each Dockerfile (replaces `VITE_APP_ENV`);
  `vite.config.js` exposes it with `envPrefix` and stops the build on an unknown value. `.env.example` lists the three variable sets.

### Still to do / known issues
- A cross-origin API (`VITE_API_BASE_URL*` set) needs the backend `CORS_ORIGINS` to list the frontend origin.
- `.captain*.yml` still send their own CSP with `'unsafe-inline'`; if the ingress adds it next to nginx's, browsers enforce both
  (nginx's strict one still applies) but scanners will report the `unsafe-inline` header.

---

## 2026-11-23 — Login page redesign: split brand panel + SSO-first (Feature: login-redesign)
**Agent:** frontend-agent · **Status:** Done (build + lint; checked in the browser under the strict CSP, with and without MSAL settings) · **Handoffs:** none

- `src/pages/Login.jsx` — left green "Enterprise Service Portal" panel (hidden below `md`), right panel: Cargill logo, title
  "LATAM Invoice Workflow", SSO hint text and a full-width "Login" button (Microsoft Entra ID). Password form shown below only when
  the API reports password login enabled; demo accounts collapsed behind "Use a demo account".
- `src/index.css` — `.login-hero` (gradient + hexagon pattern as a `data:` SVG; no inline CSS).
- Locales: `appName`, `login`, `loginHeroTitleLine1/2`, `loginHeroSubtitle`, `loginSsoHint`, `showDemoAccounts`, `hideDemoAccounts`.
- To match the mock-up exactly (SSO button only) run the API with `AUTH_PASSWORD_LOGIN_ENABLED=false`.

---

## 2026-11-23 — MUI + Tailwind CSS, no inline CSS, strict nonce-based CSP (Feature: ui-mui-tailwind)
**Agent:** frontend-agent · **Status:** Done (build + lint; pages checked in the browser under the strict CSP with no API) · **Handoffs:** none

### What changed
- Dependencies: `@mui/material` 9, `@emotion/react`, `@emotion/styled`, `@emotion/cache`, `tailwindcss` 4 + `@tailwindcss/vite`,
  `@fontsource/inter` (Inter self-hosted; the Google Fonts `@import` is gone - no third-party requests).
- `src/theme/muiTheme.js`, `src/theme/StyleProvider.jsx` (new) — MUI theme with the Cargill palette; Emotion cache stamped with the
  CSP nonce from `<meta name="csp-nonce">` (`index.html`). `main.jsx` wraps the app; `vite.config.js` adds the Tailwind plugin.
- `src/index.css` — Tailwind theme + utilities (no preflight, `important` so classes keep the precedence inline styles had).
- `Modal` (MUI Dialog: focus trap, Escape, backdrop), `ConfirmDialog` (MUI Buttons + Alert), `Pager` (MUI TablePagination),
  `AuthRoute` (MUI spinner), `Login` (MUI Paper / TextField / Button / Alert / Divider) rebuilt on MUI.
- All 225 `style={...}` props in 22 files replaced with Tailwind classes - `grep "style=" src` finds none.
- `nginx.conf` — strict CSP on index.html: `default-src 'self'; script-src 'self'; style-src 'self' 'nonce-$request_id'`, images /
  fonts self + data/blob, `connect-src`/`frame-src` add login.microsoftonline.com (MSAL), `object-src 'none'`; nonce written into
  index.html with `sub_filter`. Assets get `default-src 'none'`.
- Locales: `orSignInManually`.

### Why
Request: use MUI and Tailwind CSS; avoid inline CSS that VAPT reports (and allow a CSP without 'unsafe-inline').

### Still to do / known issues
- Page layouts still use the `index.css` classes (tables, tabs, forms); moving those screens to MUI components is a separate step.
- `InvoiceList.jsx` has its own pager markup (not the shared `Pager`).
- Not checked against a running API or in the nginx container (Docker unavailable); run `nginx -t` and look for CSP errors in the
  browser console after the next build. A custom `VITE_MSAL_AUTHORITY` host must be added to `connect-src` / `frame-src`.
- The login page still pre-fills the demo admin credentials (VAPT will flag them); hide with `AUTH_PASSWORD_LOGIN_ENABLED=false`.

---

## 2026-11-23 — Fix CrashLoopBackOff on Kubernetes (dev): /api proxy removed, image has no backend dependency (Feature: container-security)
**Agent:** frontend-agent · **Status:** Done in source; not built (no container engine running) · **Handoffs:** none

### What changed
- `nginx.conf` — `proxy_pass http://backend:4000` removed (it made nginx exit at start-up where no "backend" host exists:
  Kubernetes dev, "Back-off restarting failed container lataminvoiceworkflow", rolled back). nginx serves the React build
  only; `/api/` answers 404 here and must be routed to the API in front of the container (ingress).
- `docker-compose.yml` — `backend:host-gateway` removed; frontend-only compose has no API (use the full stack or `npm run dev`).
- `../docker-compose.yml` (workspace root, not in git) — new `proxy` service (web image + inline nginx config) routes
  `/api/` -> api and the rest -> web on port 8080, like the ingress; the `backend` network alias is gone.
- `Dockerfile` (+ `.DEV` / `.STG`) — nginx user created with fixed uid/gid 101 (as in nginx-unprivileged) and `USER 101:101`,
  so Kubernetes `runAsNonRoot` / `runAsUser: 101` accept the image.

### Why
Captain dev deployment failed after the "Docker Issues" commits (pod restart back-off, rollback).

### Still to do / known issues
- Confirm with the pod log (`kubectl logs <pod> --previous`) after redeploying.

---

## 2026-11-23 — Sign in with Microsoft (Entra ID), 30-minute inactivity logout, server-side logout (Feature: sso-entra-id)
**Agent:** frontend-agent · **Status:** Done (build + lint; idle logout checked in the browser; Microsoft sign-in not tried against a real tenant) · **Handoffs:** none

### What changed
- `src/services/msal.service.js` (new) — `@azure/msal-browser` (redirect flow, PKCE, sessionStorage cache) from `VITE_MSAL_*`;
  completes the redirect at app start; `clearMicrosoftSession` removes Microsoft tokens from the browser.
- `src/services/auth.service.js` — `loginWithMicrosoft` (POST `/auth/sso`), `logout` now revokes the session on the API
  (`POST /auth/logout`) and clears the app token, user, activity stamp and MSAL cache; activity / idle helpers.
- `src/context/AuthContext.jsx` — finishes the Microsoft redirect; inactivity timer (mouse/keyboard/scroll/touch, shared by
  all tabs through localStorage) signs out after `sessionIdleTimeoutMinutes` (API, default 30); keep-alive `/auth/me` every
  5 min while active; sign-out in one tab signs out the others.
- `src/pages/Login.jsx` — "Sign in with Microsoft" button (shown when MSAL is configured and the API has SSO on);
  password form / demo accounts hidden when the API disables password login; idle / expired notices;
  the old "Login with Active Directory" checkbox removed.
- `src/services/network.service.js` — `skipAuthRedirect` request option (sign-in / sign-out handle their own 401; a wrong
  password no longer reloads the page); 401 stores an "expired" notice.
- `src/locales/en.json`, `es.json` — 5 keys. `.env.example` (new), `Dockerfile` (+ `.DEV` / `.STG`) comments,
  `.dockerignore` (`Dockerfile*`), `docker-compose.yml` build args `VITE_MSAL_*`.

### Why
Request: Login with SSO (Azure Entra ID), 30-minute inactivity logout, token invalid after logout.

### Cross-repo impact
- backend: needs `/auth/options`, `/auth/sso`, `/auth/logout` (same feature).

### New env vars / dependencies / commands for the user
- Build-time: `VITE_MSAL_CLIENT_ID`, `VITE_MSAL_TENANT_ID`, `VITE_MSAL_AUTHORITY`, `VITE_MSAL_REDIRECT_URI`,
  `VITE_MSAL_POST_LOGOUT_REDIRECT_URI`, `VITE_MSAL_API_SCOPE` (already Docker build args). Dependency `@azure/msal-browser` 5.
- The code now reads `import.meta.env` (msal.service.js only).

### Still to do / known issues
- Sign-out clears the Microsoft tokens in this browser but does not end the Microsoft session itself (no redirect to
  Microsoft): the next "Sign in with Microsoft" may be one click.

---

## 2026-11-23 — Frontend image: critical CVEs fixed (Feature: container-security)
**Agent:** frontend-agent · **Status:** Done in source; image not rebuilt / rescanned yet (Docker unavailable) · **Handoffs:** none

### What changed
- `Dockerfile`, `Dockerfile.DEV`, `Dockerfile.STG` — runtime stage now `alpine:3.24` (pinned digest) + Alpine's `nginx` package
  instead of `nginxinc/nginx-unprivileged:stable-alpine` (nginx 1.30.6; no 1.30.7 image published). The build requires
  nginx >= 1.30.7-r0, zlib >= 1.4-r0, brotli-libs >= 1.2.1-r0 (if present) and fails if curl / libcurl are installed.
  Non-root (user `nginx`), port 8080, health check via busybox wget on `/healthz`. Build stage unchanged.
- `nginx.conf` (new, single file at the repo root, copied to /etc/nginx/nginx.conf; the Dockerfiles already expected it):
  `/api/` proxy to `http://backend:4000`, `server_tokens off`, 20 MB bodies, gzip, `/healthz`, `absolute_redirect off`,
  `no-cache` index.html / immutable `/assets/`, security headers (nosniff, X-Frame-Options SAMEORIGIN, CSP frame-ancestors /
  base-uri / form-action 'self', Referrer-Policy, Permissions-Policy, COOP) on the static locations only (the API uses helmet),
  temp files and pid in /tmp, logs to stdout / stderr.
- `nginx/` folder removed (`default.conf.template` with `API_UPSTREAM` substitution); `API_UPSTREAM` no longer exists.
- `docker-compose.yml` — port 8080, `backend` mapped to the Docker host (`extra_hosts: backend:host-gateway`).

### Why
Image scan: CRITICAL CVE-2026-113425/-121810/-123007/-123633/-123634 (nginx 1.30.6), CVE-2026-4738 (zlib),
CVE-2026-111497 (brotli-libs, CISA KEV), CVE-2026-86411/-86413/-86414/-87861/-87866/-92388/-94265 (curl, libcurl).

### Cross-repo impact
- Workspace `../docker-compose.yml`: web port mapping changed to `8080:8080`.

---

## 2026-11-05 — Inbox tab, list and email detail in each application (Feature: email-inbox)
**Agent:** frontend-agent · **Status:** Done (UI built against the D-023 contract; not yet tested against the API) · **Handoffs:** none

### What changed
- `src/services/mailboxEmails.service.js` (new): `listMailboxEmails`, `getMailboxEmail`, `setMailboxEmailStatus`,
  `listAppMailboxes` through `apiClient` (`/apps/{appId}/mailbox-emails…`, `/apps/{appId}/mailboxes`), plus the
  `MAILBOX_EMAIL_STATUSES` codes. Empty filters are not sent.
- `src/pages/app/inboxUi.jsx` (new): `InboxStatusBadge` (New = `badge-info`, Ignored = `badge-neutral`,
  Failed = `badge-danger` with `statusNote` tooltip, Processed = `badge-success`), `InboxStatusOptions`,
  `InboxDateTime`, constants `INBOX_ALL` / `INBOX_DEFAULT_STATUS`. Components and primitive constants only, so no new
  `only-export-components` warnings.
- `src/pages/app/Inbox.jsx` (new): list with search (250 ms delay like InvoiceList), status filter (New default,
  Ignored, Failed, Processed, All), mailbox filter ("address (module name)", "All mailboxes" default), Refresh,
  shared `Pager` (10/20/50). Columns Received, From, Subject, Mailbox (+ module), PDFs (paperclip + count, 0 muted),
  Status. Whole row clickable (and Enter on a focused row). Loading row, empty message per filter, error box with
  "Try again". Filters live in the URL query (`?status=&mailboxId=&search=&page=&limit=`, defaults omitted);
  any filter change resets the page to 1 (D-FE-005).
- `src/pages/app/InboxEmailDetail.jsx` (new): full page using `.details-split`. Left: subject, status, From / To / Cc /
  Received / Mailbox (module), status note, "Linked to invoice" line, plain-text body (`pre-wrap`). Right: `pdf-panel`
  with one tab per attachment, iframe of the signed `url`, open-in-new-tab link, "No PDF attachments" when empty.
  Actions: Ignore (New / Failed) opens a dialog with an optional note (max 1000, counter, `fieldErrors.note`) →
  PATCH `Ignored`; Move back to New (Ignored) → PATCH `New`; no action when Processed or `invoiceId` is set. The page is
  updated from the PATCH response (`data`) and shows a success notice; 400/404/409 messages are shown as returned by the
  API. "Back to Inbox" returns to the list with its previous query string.
- `src/App.jsx`: `inbox` → `<Inbox />` and `inbox/:emailId` → `<InboxEmailDetail />` inside every APPS route.
- `src/components/AppLayout.jsx`: "Inbox" tab (lucide `Mail`) between Invoices and Team, for every user with app access.
- `src/index.css`: new `inbox-*` block at the end (toolbar, table cells, detail bar, email panel, PDF tabs, Ignore dialog);
  colours only through CSS variables. Reuses `table-container`, `badge-*`, `tab-link`, `details-split`, `pdf-panel*`,
  `form-error`, `form-success`, `btn*`.
- `src/locales/en.json`, `es.json`: 50 new `inbox*` keys (listed in the task report). Reused existing keys: `refresh`,
  `noSubject`, `openPdf`, `cancel`, `working`.
- `DECISIONS.md`: D-FE-005 (Inbox filters in the URL query).

### Why
Parent `DECISIONS.md` D-020 (Inbox inside each application), D-021 (view + Ignore / undo), D-023 (contract and UI),
built in parallel with BE and DB per D-022.

### Cross-repo impact
- Backend: needs the four D-023 routes (`GET/PATCH /apps/:appId/mailbox-emails…`, `GET /apps/:appId/mailboxes`) and the
  signed `/api/files/mailbox-attachments/{id}` link; field names used exactly as in D-023.
- Database: needs the `usp_mailbox_email_*`, `usp_mailbox_attachment_*`, `usp_mailbox_list_for_application` functions
  deployed on Supabase (run by the user).

### New env vars / dependencies / commands for the user
- None. Checks: `npm run build` passes; `npm run lint` 0 errors / 32 warnings (unchanged baseline).

### Still to do / known issues
- Not tested against the API or in a browser (no dev server per the user's instructions); compare with `openapi.ts`
  once backend-agent has added the routes.
- `size` of an attachment is shown as-is when it is text, or formatted when it is a number of bytes (contract doesn't say).
- The app currently ships only a light theme (`ThemeContext` forces `light`); the new CSS uses variables only.

---

## 2026-11-05 — Email Registration: add/edit form shown as its own panel (Feature: email-configuration)
**Agent:** main session (user asked directly, "please do needful") · **Status:** Done · **Handoffs:** none

### What changed
- `src/pages/settings/email/EmailRegistrationTab.jsx`: the add/edit `<section>` gets the classes `email-form-panel` and
  `is-editing` (in edit mode). Its heading now has an icon (Plus / Pencil), and a one-line hint sits under the heading.
- `src/index.css`: new `.email-section.email-form-panel` rules (border, green left bar, light tint built from
  `--primary-rgb` so dark mode works, padding, top margin; a stronger tint in `.is-editing`), placed after `.email-section h3`.
- `src/locales/en.json`, `es.json`: `emailAddMailboxHint`, `emailEditMailboxHint`.

### Why
While testing the tab against Supabase on 2026-11-05, the user found that the "Add mailbox" form looked like part
of the "Registered mailboxes" table. Edit mode now also stands out.

### Cross-repo impact
- None (styling and text only).

### New env vars / dependencies / commands for the user
- None. Checks: `npm run build` passes; `npm run lint` shows 0 errors and 32 warnings (unchanged baseline).

### Still to do / known issues
- Not checked in dark mode or at phone width; check it visually.

---

## 2026-11-04 — Email Registration tab wired to /mailboxes and /app-modules (Feature: email-configuration)
**Agent:** frontend-agent · **Status:** Done · **Handoffs:** H-FE-BE-001 (Done), H-DB-USR-001, H-DB-USR-002

### What changed
- `src/pages/settings/email/EmailRegistrationTab.jsx` — rewritten from local-state mock to the real API:
  - List: `GET /mailboxes?page=&limit=` with the shared `Pager` (default 10 rows, same as `Users.jsx`), loading row,
    empty note (`emailNoMailboxes`), load error box and a Refresh button (reloads the list and the module dropdown).
  - New "Last polled" column: `formatDateTime(lastPolledAt)`, "Not polled yet" when null, red Error badge with
    `lastError` as tooltip (D-018i).
  - Status column is now a per-row Active `Toggle`: `PUT /mailboxes/{id}` with the full row and `isActive` flipped
    (full replace, D-018c); only that row's toggle is disabled while saving.
  - One add/edit form: Pencil loads the row into the form (`POST /mailboxes` vs `PUT /mailboxes/{id}`); in edit mode
    the hint "Changing the address or folder restarts reading from the start." is shown (D-017, D-018i).
    Field errors from `details.fieldErrors` (`address` | `folder` | `moduleSlug`) under each field; other errors
    (409 duplicate, 404) at form level via `apiError()`. The local duplicate check was removed; the required-field
    check stays. A blank folder is sent as `inbox`.
  - Target application dropdown loads `GET /app-modules` (D-014, D-015), labels "name (slug)"; when editing, the row's
    current slug stays selectable via `moduleName` even if it is no longer in the list (D-016). No more `APPS` import here.
  - Delete through `ConfirmDialog`; the API's 409 ("has received emails … Set it to Inactive instead.", D-013) is shown
    in the dialog. After any add / edit / delete the current page is reloaded; deleting the last row on a page > 1 goes back one page.
- `src/pages/settings/email/emailUI.jsx` — `emptyMailbox()` uses `address` / `folder: 'inbox'` (D-012). Other helpers untouched.
- `src/locales/en.json`, `es.json` — 13 new keys: `emailEditMailbox`, `emailDeleteMailbox`, `emailConfirmDeleteMailbox`,
  `emailMailboxCreated`, `emailMailboxUpdated`, `emailMailboxDeleted`, `emailLastPolled`, `emailNotPolledYet`,
  `emailPollError`, `emailFolderChangeHint`, `emailLoadMailboxesFailed`, `emailLoadModulesFailed`, `emailSaveMailboxFailed`.
  `{address}` is filled with `.replace('{address}', …)` like `Users.jsx`. No keys deleted (`emailMailboxDuplicate` is now unused).
- `src/index.css` — `.email-form-actions`, `.email-row-actions`, `.email-poll-status`.
- `CLAUDE.md` — "Known issues" updated: Registration tab now wired, Connection tab still UI-only (D-011); removed the wrong upload-route claim (H-FE-BE-002 Rejected, D-018k).

### Why
H-FE-BE-001: the tab was UI-only (TODOs, data lost on reload). The backend contract is in backend
`src/core/docs/openapi.ts` (tags Mailboxes, Apps). Decisions: parent `DECISIONS.md` D-011 to D-018.

### Cross-repo impact
- database: the routes return 500 until the user deploys the DB functions (H-DB-USR-002, with H-DB-USR-001).
- backend: none; uses the contract as published. No mismatch found.

### New env vars / dependencies / commands for the user
- None. Checks: `npm run build` OK; `npm run lint` 0 errors, 32 warnings (unchanged baseline).

### Still to do / known issues
- Connection tab (`EmailConnectionTab.jsx`) still unwired — Graph credential storage is parked (D-011).
- D-018l items for a later task: unused helpers in `emailUI.jsx`, "Source Email Details" labels in `InvoiceDetails.jsx`,
  null guards in `SourceEmailPreview.jsx`.
- Not tested against a running backend (no dev server per rules).
- The list has no search box (the API supports `search`); can be added if wanted.

## 2026-11-04 — Baseline: state before agents (Feature: baseline)
**Agent:** setup (from repo analysis) · **Status:** Done · **Handoffs:** H-FE-BE-001, H-FE-BE-002

### What exists (8 commits on main)
- Base app (Oct 23): login, invoice list/detail, users, master-data configuration, team assignment
- Invoice source email preview (Oct 24); SAP integration settings and sync dashboard (Oct 24)
- OnBase (Nov 2): `settings/sap/` generalised to `settings/integrations/` with `providerType`
- GP CCPP tab on Invoice Detail (Nov 2); SJO fields and app-specific schema (Nov 3)
- Email Configuration settings page — Connection and Registration tabs, UI only (Nov 4)

### Why
Recorded as the starting point so later entries have context. Reasons per commit: needs confirmation from the user.

### Cross-repo impact
- backend: all calls go to `/api/...` via `apiClient`.

### Still to do / known issues
- Email Configuration not wired: TODOs in `EmailConnectionTab.jsx:19`, `EmailRegistrationTab.jsx:10/28/34` (H-FE-BE-001).
- `InvoicePdfViewer.jsx` calls an upload route the backend doesn't have (H-FE-BE-002).
- GP Salesforce fields read-only. README is Vite boilerplate. No tests.
- One local stash `email-config-before-pull` (pre-pull backup; the user may drop it).
