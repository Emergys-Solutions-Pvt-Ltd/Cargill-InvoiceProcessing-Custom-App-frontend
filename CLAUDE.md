# Frontend repo rules (React 19 · Vite · JavaScript)

Also follow the workspace rules in `../CLAUDE.md` if it is present (it is not in the current checkout, where `../` holds only the three sibling repos; this file is then the source of truth). Owner agent: frontend-agent (`FE`).

## What this repo is
React 19 SPA, JavaScript/JSX (no TypeScript), ES modules, Vite 8, react-router-dom 7, axios, lucide-react icons.
Production build served by non-root nginx on port 8080 (Docker, Alpine), configured by the single root `nginx.conf`;
No backend dependency: `/api` is routed to the API in front of the container (Kubernetes ingress; the `proxy` service in `../docker-compose.yml` locally, when that workspace file exists).
Three apps share the UI: GP, sjo, rospbu (`src/utils/appHelper.js` → `APPS`).

## Layout
- `src/App.jsx` — all routes (`<Routes>`); `src/index.css` — the one global stylesheet
- `src/components/` — generic reusable widgets, all with the `App` prefix (AppButton, AppTabs, AppDropdown, AppSearchInput, AppTable, AppTableToolbar, AppStatusBadge, AppChip, AppToggle, AppInputField, AppDocumentPreview, AppToast, AppLoader, AppModal, AppConfirmDialog, AppPager, AppFormField, AppPageHeader, AppTabbedCard, AppFileUpload, AppReadOnlyField, AppCheckboxCard, AppFileItem, AppEditableTable), plus feature / layout components without it (AppLayout, GlobalLayout, AuthRoute, CcppTab, SjoInvoiceFields, BulkUploadModal, CreateInvoiceModal, CcppAddModal, InvoicePdfViewer, InvoiceAuditTab, SourceEmailPreview, CopyrightFooter, ReportPropertiesModal, ReportTimeFrame, ReportFilterRow, InvoiceViewModal, PreferencesSync …) and the helper module `dropdownParts.js`
- `src/context/` — `AuthContext`, `LanguageContext`, `ThemeContext`, `ToastContext.js` (+ `ToastProvider.jsx`, mounted in `App.jsx`), `LoaderContext.js` (+ `LoaderProvider.jsx`, mounted in `App.jsx`)
- `src/locales/` — `en.json`, `es.json`
- `src/services/` — `network.service.js` (axios `apiClient`), `auth.service.js`, storage, `statuses.js` (/lookups cache)
- `src/utils/` — `appHelper.js` (`APPS`, `getAppName`), `dateTime.js`
- `src/config/env.js` — environment layer; `src/theme/` — MUI theme + Emotion/CSP-nonce provider
- `src/pages/app/` — invoice work per app (InvoiceList, InvoiceDetails, GpInvoiceDetails + gpInvoiceFields.js, RospbuInvoiceCreate, TeamAssignment, Reports + ReportBuilder + ReportDetails + reportsUi.js)
- `src/pages/settings/` — admin (Users, Configuration, `integrations/`, `email/`)
- `playground.html` + `src/playground/` — dev-only component playground: `npm run dev`, open `/playground.html` (no login, no API calls, not in the production build: Vite builds `index.html` only).
  Every new design-system component gets a `<Name>Section.jsx` there (`<Demo>` blocks from `playgroundUi.jsx`) and one line in the `SECTIONS` list of `Playground.jsx`; the EN / ES switch in its header changes the components' own texts.

## Conventions
- Components/pages: PascalCase `.jsx`, `const X = () => { … }; export default X;`
- **Generic reusable components** (design-system widgets in `src/components/`, no feature or business logic) are named with the `App` prefix: the file, the component and its extra named exports
  (`AppButton.jsx` → `AppButton`; `AppModal.jsx` also exports `AppModalHeader` / `AppModalBody` / `AppModalFooter`). A new generic component starts with `App` and gets a section in the playground.
  Feature, page, layout and provider files do not take the prefix (`CcppTab`, `InvoicePdfViewer`, `GlobalLayout`, `ToastProvider`, hooks like `useToast`); `AppLayout` is a feature layout that already had the prefix. Third-party components (MUI, lucide) keep their own names.
- Services: `<name>.service.js`. Feature helpers: `<feature>Ui.jsx` (use this casing for new files; `emailUI.jsx` is an old exception).
- camelCase functions/state (`handleSubmit`, `loadStatuses`); UPPER_SNAKE constants (`TABS`, `APPS`).
- State: React Context + local `useState`. No Redux/Zustand. No form library — controlled inputs + manual checks.
- Styling: MUI v9 components (theme `src/theme/muiTheme.js`, provider `src/theme/StyleProvider.jsx`) + Tailwind CSS v4 utilities
  (`src/index.css` top: no preflight, utilities are `!important`) + the existing classes in `src/index.css` (`glass`, `btn btn-primary`,
  `badge-*`, feature prefixes `sap-*`, `email-*`). Palette = CSS variables in `index.css`; in Tailwind use `text-(--text-secondary)`.
- **No inline CSS (VAPT / strict CSP):** never `style={...}`. Use Tailwind classes, MUI `sx`, or a class in `index.css`.
  Dynamic values: conditional full class names (Tailwind only sees literal class names), native attributes, or MUI `sx`.
  The production CSP allows `<style>` only with the nonce nginx injects (`nginx.conf`); MUI/Emotion gets it from `<meta name="csp-nonce">`.
- **Dates / times:** the API sends timestamps in UTC (ISO 8601) and date-only values as YYYY-MM-DD. Show them only through
  `src/utils/dateTime.js` (`formatDate` -> MM/DD/YYYY, `formatDateTime` -> MM/DD/YYYY hh:mm AM in the user's time zone);
  send user-entered times with `toUtcIso`, and use `todayLocal()` (never `new Date().toISOString()` for a date).
- **Disabled controls** show `cursor: not-allowed`. MUI turns pointer events off on disabled buttons, which hides any cursor, so a disabled MUI-ButtonBase control sets
  `pointerEvents: 'auto'` with the cursor, and a disabled link-like control (`component="a"` / router `Link`) also blocks the click with `preventDefault` (see `AppButton`, `AppTableLink`, `AppTabs`).
- New page: file under the right `pages/` area → route in `App.jsx` → menu entry in `GlobalLayout.jsx`.
- **Wide tables:** only the middle columns scroll sideways. `AppTable` fixes the first column on the left and a column with `pin: 'right'` (the Action column, last) on the right; older `<table>`s inside `.table-container` get the first column fixed from CSS and need `col-pin-right` on the Action th / td. Do not break it with a translucent cell background or `overflow: hidden` parents.
- **Sidebar** (Figma node 10:6662): lives in `GlobalLayout.jsx` + the `.sidebar` / `.nav-*` rules of `index.css` (tokens `--sidebar-*`); 250 px, 58 px collapsed. Each item
  has a grey and a green (active) SVG in `src/assets/icons/sidebar/`; a new app or page item needs both icons.
- **Shell spacing** (Figma 95:24952, 1440 x 800): header 58 px with the logo only (84 x 36), ES button and profile on the right (16 px side padding); `.main-content` padding 20 (8 at the bottom), so the page starts at x 270 / y 78; page header 48 px (20 / 13 px, 8 px apart), 20 px gap, then the tab card (48 px strip, 16 px body padding); toolbar 34 px, 12 px, table (header 34 px, rows 42 px), 6 px, footer 38 px; copyright line 8 px under the content. Change these values in `index.css` and the `App*` components, not per page.

## Auth and authorization
Role string `Admin`|`User` (case-insensitive) + `assignedApps` (ids `GP`, `sjo`, `rospbu`). Admin passes every app check.
Gates: `AuthRoute` (`requireAdmin`, `requireApp`) and menu visibility in `GlobalLayout`. UI-only: the API enforces.
Token in localStorage (`token`, `user`); idle timeout from the API (default 30 min), shared across tabs via `lastActivityAt`.

## Routing and state
App routes are generated from `APPS` with literal paths, so `useParams().appId` is undefined: use `useOutletContext()`.
Filters and paging are local state; sorting is client-side on the current page only, except the invoice list: its View filter (`/invoice-views/run`) searches, sorts and pages on the server. The user's language and last view per app are saved through `services/preferences.js` (`/auth/me/preferences`; `PreferencesSync` in App.jsx). Pattern: debounced `useEffect` + `reloadKey`.

## Reuse first
`AppButton` (Figma buttons: variant primary|secondary|tertiary|link, color default|neutral|danger, size xs|sm|md|lg; tokens `--btn-*` in `index.css`),
`AppModal` (Figma modal: props `title` / `subtitle` / `headerActions` / `footer`, children = body; or compose `AppModalHeader` / `AppModalBody` / `AppModalFooter`;
`width` px, `density` comfortable|compact, `radius`, `closeOnBackdrop`, `closeOnEscape`; tokens `--modal-*`), `AppConfirmDialog` (Figma delete dialog: `title` / `message` / `confirmLabel`, optional `icon` in the red circle, red confirm button; tokens `--confirm-*`), `AppPager`, `AppField`/`AppReadOnly` (AppFormField), `formatDate*` (dateTime.js), `useStatuses`, `useSjoOptions`.
New buttons use `AppButton`; the `.btn*` classes and MUI `<Button>` in older screens are legacy until migrated.
New tab bars use `AppTabs` (built on MUI `Tabs`/`Tab`; `items` with `label` / `to` / `icon` / `badge`, `value` + `onChange`, `actions` slot; tokens `--tabs-*`; MUI 9 names the tab row `.MuiTabs-list`);
the 5 older bars written directly with the `.tab-bar` / `.tab-link` classes share the same look through the tokens (not the same code) and stay until migrated.
New text inputs use `AppInputField` (Figma Input Field, on MUI InputBase; `label`, `value` + `onChange(text)`, `type`, `placeholder` (default "Enter"), `startIcon` / `endAdornment`, `helperText`, `error`, `disabled` / `readOnly`, `multiline` + `rows`, a show / hide eye for `type="password"`, `inputProps`; same tokens as AppDropdown, `--field-*`);
the native `<input className="input-field">` / `<textarea>` in older screens are legacy until migrated (`AppFormField`'s `AppField` is the label + control wrapper they use).
New dropdowns use `AppDropdown` (on MUI Select; `options` `{ value, label }`, `value` + `onChange(value)`, `multiple` = checkbox rows, `labelPosition` top|inline, `startIcon`, `helperText`, `error`, `searchable` = a Search box in the menu (built-in filter on `label` / `searchText`, off by default); tokens `--field-*` / `--menu-*`);
new search boxes use `AppSearchInput` (`value` + `onChange(text)`; debounce in the page); the native `<select className="input-field">` and `.input-field` search boxes in older screens are legacy until migrated.
New data tables use `AppTable` (MUI Table parts; `columns` `{ key, label, render, sortKey, align, width }`, `rows`, controlled `sortKey` / `sortDirection` / `onSort`, `loading` / `error` / `emptyMessage`, `footer={<AppPager />}`, `groupHeader(row, index)` = a full-width group row before a row (report grouping);
helpers `AppTableLink`, `AppTableActionButton`; tokens `--table-*`) with `AppTableToolbar` (`search` / `filters` / `actions` slots) above and `AppStatusBadge` (`tone` warning|info|success|danger|neutral = `status.color`) for status pills.
The global `table` / `th` / `td` rules and the `.badge-*` classes of `index.css` stay for the older tables until migrated. `AppPager` is the Figma footer now (tokens `--pager-*`; MUI TablePagination is gone).
Menu panel and option row shared by AppDropdown and AppPager live in `dropdownParts.js` (a `.js` file so the component files export only components).
Values chosen in a multi-select input are shown with `AppChip` (Figma chip; `children` label, `onDelete` shows the remove cross, `disabled`; tokens `--chip-*`; rows of chips use a 4px gap).
`AppDropdown` `multiple` still shows comma text until the Figma of the multi-select field arrives.
New on / off switches use `AppToggle` (Figma Toggle, on MUI Switch, role="switch"; `checked` + `onChange(checked)`, `label` text on the right, `onOffLabels` for OFF / ON around it, `disabled` = the pale "No Action" look; tokens `--toggle-*`);
the `.sap-toggle` / `.email-toggle` hand-written toggles (`ToggleSwitch` in `integrationUi.jsx` and `emailUI.jsx`) are legacy until migrated.
New document / PDF panels use `AppDocumentPreview` (Figma "Document Preview"; controlled, no API calls: `files` `{ id, fileName, url }`, `selectedId` + `onSelect`, `onAddAttachment`, `onClose`, `onEmail` + `emailDisabled`, `attachmentCount` + `onAttachments`, `onExpand`, `error`, `children` instead of the PDF frame; tokens `--docpreview-*`);
Invoice Details still uses the older `InvoicePdfViewer` and `.pdf-panel*` classes until it is migrated.
New page shells use `AppPageHeader` (Figma General Payments, node 49:11050: `title`, `subtitle`, optional `actions`; 20px / 13px, tokens `--pageheader-*`; no outer margin, space it with `gap-5` on the parent) and `AppTabbedCard` (the 12px card with the grey `AppTabs` strip and a white body with 16px padding: `items` / `value` / `onChange` / `actions` as AppTabs, `children` = the page; token `--card-border`).
Which apps already use the new Figma screens is decided by two lists in `src/utils/appHelper.js`: `usesNewDesign(appId)` (`NEW_DESIGN_APPS`, now `GP` and `sjo`) = the shell and the invoice list: `AppLayout` (AppPageHeader + AppTabbedCard) and `InvoiceList` (AppTableToolbar + AppTable + AppPager) branch on it; `usesNewInvoiceScreens(appId)` (`NEW_INVOICE_SCREEN_APPS`, now `GP`) = the GP Invoice Details page and the Create Invoice / Bulk Upload modals. ROSPBU keeps the old screens until its Figma frames arrive: add the id to the list to move an app over. SJO (Figma 112:40711) has the new list with a fixed Action column (trash icon disabled: the API has no invoice delete), its own details page `SjoInvoiceDetails` and Create Invoice `SjoCreateInvoiceModal`; only its Bulk Upload is still the old modal. `usesNewDetailsPage(appId)` (GP, sjo) gives the details route a full page without the app header.
New checkboxes drawn as a bordered card use `AppCheckboxCard` (`label`, `checked` + `onChange(checked)`, `disabled`; tokens `--checkcard-*`).
The SJO Create Invoice is `SjoCreateInvoiceModal` (Figma 418:108337: `appId`, `onClose`, `onCreated(id)`; create, then assign and PDF upload as separate calls, their failures shown as warning toasts).
The SJO Invoice Details is `SjoInvoiceDetails` (Figma 418:108771): sections in `SJO_FIGMA_SECTIONS` of `sjoInvoiceFields.js` (four drawn ones + "Other details"); field rules as before (not listed = hidden). The Direct Voucher / Purchase Order tables are disabled until the API can store rows (D-FE-031).
Rows the user types in use `AppEditableTable` (`title`, `columns`, `rows` + `onChange`, `addLabel` / `deleteLabel` / `completeLabel`, `onComplete`, `disabled`, `notice`).
`InvoiceAuditTab` draws the Figma list (search, Refresh, AppTable, AppPager) for `usesNewDesign()` apps; ROSPBU keeps the old table.
A chosen file shown as a row with a remove button uses `AppFileItem` (`fileName`, `onRemove`, `disabled`).
New file pickers use `AppFileUpload` (Figma File Upload, node 49:8675: the dashed drop area; `accept`, `hint`, `fileName`, `size` md|sm, `disabled`, `onSelect(file)`; it only picks the file, reading and sending are the caller's; tokens `--upload-*`).
The GP Bulk Upload is `BulkUploadModal` (Figma Modal, node 49:8660: `appId`, `onClose`, `onUploaded(count)`; it reads CSV / TXT / JSON with `utils/bulkInvoices.js`, shows editable rows, posts `{ invoices }` to `/apps/{appId}/invoices/bulk`); `InvoiceList` opens it for apps in `usesNewInvoiceScreens()`, SJO / ROSPBU keep the old bulk modal.
New read-only form values use `AppReadOnlyField` (Figma display box of Invoice Details; `label`, `value`, `icon` chevron|calendar, `emptyText` default "-", `width`; tokens `--field-*`).
The GP Invoice Details is `GpInvoiceDetails` (Figma 49:11793 / 49:11795; `InvoiceDetails` picks it for `usesNewInvoiceScreens()` apps, SJO has its own page, ROSPBU keeps `LegacyInvoiceDetails`): its 11 sections / 108 fields are listed in `gpInvoiceFields.js`, only claim number, cities, assigned user, process and additional info are editable; `AppLayout` renders the bare outlet for `/app/:appId/invoices/:id` on those apps; `AppTabbedCard` takes `bodyClassName`.
The CCPP tab's Add New Entry is `CcppAddModal` (Figma 82:11692: `invoiceNumber`, `saving`, `onClose`, `onSubmit(body)`; 8 sections / 51 fields listed in the file, body = filled fields only, Product and Status required); `CcppTab` shows its result with `useToast()`. The row-expand edit panel and the list in `CcppTab` are still the older screens.
The GP Create Invoice is `CreateInvoiceModal` (Figma 82:12936: `appId`, `onClose`, `onCreated(id)`; vendors and stations from `/lookups`, posts `/apps/{appId}/invoices` itself, errors as toasts); `InvoiceList` opens it for apps in `usesNewInvoiceScreens()`, SJO uses `SjoCreateInvoiceModal`, ROSPBU its own `/invoices/new` page.
New success / error messages use `useToast()` (`toast.success|info|warning|error(message)`; they slide down at the top centre and stay 2.5 s; visual `AppToast`, tokens `--toast-*`);
the hand-written `setTimeout` toasts and notices in older screens are legacy until migrated.
Page-level loading uses `useLoader()` (`const id = loader.show(message?)`, then `loader.hide(id)` in a `finally`; the dimmed overlay shows only after 200 ms and blocks clicks;
visual `AppLoader`, `variant="inline"` for in-place spinners; tokens `--loader-*`). Small spinners inside buttons (`Loader2` + `.spin`) and "Loading…" text rows in older screens stay until migrated.
New modals use `AppModal` and put their buttons in its `footer` prop (older callers keep their own `modal-actions` row inside the body;
InvoiceList's hand-rolled overlays are legacy). Lists use `AppPager`.

## i18n (every visible string)
`t('key', 'English fallback')` and add the key to BOTH `src/locales/en.json` and `src/locales/es.json`.

## API calls
- Only through `apiClient` (`src/services/network.service.js`): base URL from `src/config/env.js` (`/api`, or `VITE_API_BASE_URL[_DEV|_STG]` + `/api`), 5 s timeout (no shared override: pass `{ timeout: 120_000 }` per call for slow ones, see `IntegrationDetail.jsx`),
  Bearer token from localStorage, 401 → logout to `/login`.
- Paths WITHOUT `/api` (e.g. `apiClient.get('/apps/' + appId + '/invoices')`). No hard-coded hosts.
- Environment variables: only `src/config/env.js` reads `import.meta.env` (build time). `ENVIRONMENT` (`.env`; set by each Dockerfile)
  picks the names: DEV -> `VITE_<NAME>_DEV` (Dockerfile.DEV), STAGE -> `VITE_<NAME>_STG` (Dockerfile.STG), PROD/empty -> `VITE_<NAME>`
  (Dockerfile); `vite.config.js` exposes it (`envPrefix`) and fails the build on any other value. Use `config.*` / `envVar('NAME')`; new variables need the three secrets in `.vela` + ARGs in all three Dockerfiles.
- Auth: password (`/auth/login`) or Microsoft Entra ID (MSAL -> `/auth/sso`); sign-out revokes the API session (`/auth/logout`);
  `AuthContext` signs out after `sessionIdleTimeoutMinutes` (default 30) without user activity.
- The contract is the backend's `src/core/docs/openapi.ts`. Use field names exactly (camelCase). Never invent endpoints → handoff `H-FE-BE-nnn`.
- Responses: writes `{ message, data }` (use `response.data.data`); paged `{ data, totalItems, totalPages, page, limit }`.
- Errors: `{ message, details: { fieldErrors } }` → show with `apiError()` / `errorsFor()`. These are exported by both `pages/settings/integrations/integrationUi.jsx` and
  `pages/settings/email/emailUI.jsx` (duplicates; import one, do not add a third); `pages/app` uses local `apiErrorText` helpers.
- Every API call has loading, empty and error states.

## Protected (propose explicitly before editing)
`src/services/network.service.js`, `src/services/msal.service.js`, `src/context/AuthContext.jsx`, `src/components/AuthRoute.jsx`,
`nginx.conf`, `Dockerfile` (+ `.DEV` / `.STG`), `docker-compose.yml`, `package-lock.json`, `.vela`, `.captain*.yml`, `src/config/env.js`, `src/theme/StyleProvider.jsx`, `index.html` (nonce meta).
Secret inputs use `type="password"`; never log or show secrets/tokens.

## Do not run without approval
`npm run dev` / `preview` against a real backend; `docker compose up` against a real backend;
any UI action against a live backend (Sync, Delete integration, bulk upload, Users delete).

## Checks before "done"
`npm run build` and `npm run lint` (oxlint). No tests exist, so the build is the safety net.
Lint baseline (re-measured 2026-11-27; was 32 on 2026-11-04): 0 errors, 35 `only-export-components` warnings — don't add new ones.
CI (`.vela.yml`) runs only `npm install` and `npm run build`: run lint locally.

## Gotchas
- `apiClient` default timeout is 5 s; bulk or slow calls need an override.
- Attachment URLs are relative, HMAC-signed, valid 15 min (from the API).
- Route ids are case-sensitive (`GP`, `sjo`, `rospbu`); invoices carry `applicationCode` `GP`/`SJO`.

## Change log and decisions
Record changes in `AGENT_CHANGELOG.md` and decisions in `DECISIONS.md` (newest first, never rewrite).

## Known issues (don't "fix" without a task)
Email Configuration: the Email Registration tab is wired to `/mailboxes` and `/app-modules` (H-FE-BE-001; needs the DB functions deployed, H-DB-USR-001/002). The Connection tab (`EmailConnectionTab.jsx`) is still UI-only: Graph credential storage is parked (D-011).
GP Salesforce fields read-only (no write path).
README is Vite boilerplate. Large files: `InvoiceList.jsx` (~1,170 lines), `index.css` (~2,140 lines).
`CcppTab` / `SjoInvoiceFields` are app-specific but live in shared `components/`.
