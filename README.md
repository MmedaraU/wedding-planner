# 💍 The Google Sheets Wedding Planner

A private, mobile-first wedding planner that turns your own Google Sheet into an app.
No subscription, no third-party database, no vendor holding your guest list.

**Three moving parts, nothing else:**

```
Phone / laptop
   │
   ├── GitHub Pages .......... index.html + app.js + styles.css + config.js   (static, no build step)
   │
   ├── Apps Script Web App ... @OnlyCurrentDoc.txt                            (all reads/writes/email)
   │
   └── Google Sheet .......... _app_config, _app_meta, and your data tabs     (the database)
```

The frontend is a single-page app with hash routing (`#/Overview`). It talks to exactly
one URL and never sees your spreadsheet structure beyond what `_app_config` declares.

---

## 📱 At a glance

| Route | View | What it's for |
|---|---|---|
| `_today` | Today | Overdue tasks, due this week, guests still pending, deposits due in 14 days |
| `_overview` | Overview | Countdown, progress bars, finances with an NGN ⇄ USD toggle, key dates, editable details |
| `_team` | Team | Everyone working on the wedding, with 📞 / 💬 buttons and food quantities |
| `_vendors` | Vendors | Every supplier from the vendor source sheets, with inline stage editing |
| `_gifts` | Gifts & Cash | Gifts + cash contributions merged, thank-you tracking, per-currency totals |
| `_logistics` | Logistics | Venue run + new home + rentals merged, with inline status dropdowns |
| `Planning Schedule` | Timeline | The macro plan, bucketed by date, filterable |
| `Bridal List` | Budget | Dowry / ceremony items grouped by ALL-CAPS section headers |
| `budget_flat` | Budget | Section cards, spend progress, inline editing |
| `Guest List` | Guests | RSVP with ✓ / ✕ quick actions, Coming / Pending / Attended filters |
| `_search` | Search | Not in the sidebar — appears when you type in the global search box |

**Things people forget it can do:**

* **Post-Wedding Mode** — a 🎉 button pinned to the bottom of the sidebar. Flips the app to
  only *Gifts & Cash* and *Logistics* (the two things you still use after the day), and hides
  every planning tab. Persisted in `localStorage` as `postWedding`. Tap again to go back.
* **Global search** — sidebar box, searches every `type: data` sheet in parallel. Results are
  clickable and jump to the sheet **with the matched row already expanded** (`state.pendingExpand`).
* **Add to Calendar** — Overview has a 📅 button that hits `?ics=true` and downloads an `.ics`.
* **Email the Day-Of schedule to yourselves** — button on the Day-Of view (`broadcastDayOf`).
* **Lock App** — wipes the saved password from `localStorage` and reloads to the login screen.

---

## 🚀 1. Setup

### Step 1 — The Google Sheet

Copy the template. These tabs must exist:

**Control tabs**

* `_app_config` — one row per tab the app knows about (what to show, how to render it, which
  columns are which). See §5.
* `_app_meta` — key/value settings, plus the group name that decides which Overview accordion
  a value appears in. See §5.
* `_app_config` must also contain a **Named Range** called `Budget_Total_Deposits`.

**Data tabs** (column names matter — see §5 for the required ones)

`Planning Schedule`, `Day-Of Timeline`, `Bridal List`, `budget_flat`, `Guest List`,
`Gifts Received`, `Cash Contributions`, `Rentals Tracker`,
`Things to get to and from venue`, `Things to take back to new home`, `Team`,
the vendor source sheets, and `Private_Vows`.

> `budget_flat` is a generated mirror of the Budget sheet. Don't type into it — rebuild it from
> ⚙️ Workbook Tools ➡️ **Refresh budget_flat from Budget**.

### Step 2 — Apps Script (the backend)

1. Open the sheet → **Extensions → Apps Script**.
2. Paste `@OnlyCurrentDoc.txt`.
3. Set `const API_SECRET` to a long random string. **This is the only thing protecting your data.**
4. Set `MAX_ROW` (default 450) — the backend will not read or write past this row.
5. **Permissions (required):** ⚙️ Project Settings → check *"Show `appsscript.json` manifest file
   in editor"* → open `appsscript.json` → replace with:

```json
{
  "timeZone": "Africa/Lagos",
  "dependencies": {},
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "oauthScopes": [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/presentations",
    "https://www.googleapis.com/auth/gmail.compose",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/script.send_mail",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/script.scriptapp"
  ],
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  }
}
```

6. Save → run `setupExistingData` (grant permissions) → run `installTriggers`.
7. **Deploy → New deployment → Web app.** Execute as *Me*, access *Anyone*. Copy the URL — that's
   your `apiUrl`.
8. Add the daily trigger: ⏰ Triggers → `sendCountdownReminders` → Time-driven → Day timer → 8–9am.

### Step 3 — GitHub Pages (the frontend)

1. Fork this repo.
2. Edit `config.js`:

```js
window.WEDDING_CONFIG = {
  apiUrl: 'https://script.google.com/macros/s/XXXX/exec',
  secret: ''            // optional — the login screen overrides this
};
```

3. Settings → Pages → deploy from `main`.
4. Open the Pages URL. The login screen asks for `API_SECRET`; it's stored in
   `localStorage.wedding_secret` so you only type it once per device.

---

## 📁 2. Files in this repo

| File | What it is |
|---|---|
| `index.html` | Shell only: login overlay, sidebar, global search, status line, Refresh / Lock buttons, toast. **Bump `app.js?v=` here after editing `app.js` or `styles.css`.** |
| `config.js` | `window.WEDDING_CONFIG` — API URL + optional default secret. |
| `app.js` | Everything else: state, API client, field-role detection, routing, all views. |
| `styles.css` | The whole design system (§10). |
| `@OnlyCurrentDoc.txt` | The Apps Script backend (API, menu, automations). |
| `README.md` | This file. |
| `HANDOVER.md` | Deeper architectural notes for whoever inherits this. |

---

## 🧭 3. Using the app

**Sidebar.** Routes come from two places: the hard-coded `VIRTUAL_NAV` array in `app.js`
(Today, Overview, Team, Vendors, Gifts & Cash, Logistics) and every `_app_config` row with
`visible: TRUE`. Rows with `type: link` render as ↗ external links. Entries are sorted by
`order` / `sortOrder`.

**Six sheets are permanently hidden from the sidebar** because they're surfaced through a
merged view: `Gifts Received`, `Cash Contributions`, `Things to get to and from venue`,
`Things to take back to new home`, `Rentals Tracker`, plus `SolarCalc`. They stay
`visible: TRUE` in `_app_config` (see Rule 8).

**Editing.**

* **Tick a box** → writes immediately, no save button (optimistic, reverts on failure).
* **Tap ⋯ (or the row text)** → inline editor with Save / Cancel / Delete. Only changed fields
  are sent, and dates are compared as `YYYY-MM-DD` so a date picker round-trip doesn't count as a change.
* **Quick-add strip** → the `+ Add` button opens a strip containing only the columns listed in
  `quickAdd` for that sheet.
* **Overview stat cards** → click *Total Saved* or *Target Goal* to edit inline (saves to `_app_meta`).
* **Overview details** → click any value in an accordion to edit; dates get a date picker.
* **Logistics / Vendors** → change status or pipeline stage straight from the row's dropdown;
  no editor needed.

**Caching.** Rows are cached for **5 minutes**; `Guest List` only **60 seconds** (it changes
from outside the app). Any write clears that sheet's cache; Team writes and `_app_meta` writes
also clear the Overview cache. The **Refresh** button clears all cached rows but **not** the
schema — see Rule 7.

**Mobile.** ≤900px the sidebar becomes a drawer (☰, backdrop, auto-closes on navigation).
On desktop it collapses instead, and the collapsed state is remembered in
`localStorage.sidebarCollapsed`. Printing hides the sidebar, toolbar, chips and search.

---

## 🗃️ 4. The API (what the frontend expects)

One URL, one secret, no OAuth.

### GET

| Query | Returns |
|---|---|
| `?secret=…&schema=true` | `{ schema: [ {…}, … ] }` or `{ error: "unauthorized" }` |
| `?secret=…&overview=true` | `{ meta, metaGrouped, stats, team }` |
| `?secret=…&sheet=Planning%20Schedule` | `{ rows: [ { Column: value, …, _row: 42 } ] }` |
| `?secret=…&ics=true` | `text/calendar` attachment |

`_row` is the physical sheet row number. Every row the app renders carries it, and every
write sends it back so the backend can refuse to write if the row has shifted.

### POST

```
Content-Type: text/plain;charset=utf-8     ← deliberately text/plain (no CORS preflight)
Body: { secret, sheet, action, data, id, row }
```

| `action` | Used by | Notes |
|---|---|---|
| `create` | every `+ Add` | `data` = new row; backend inserts checkboxes and syncs Budget → `budget_flat` |
| `update` | tick box, inline editor, status dropdowns | `id` + `row` are sent for verification |
| `delete` | inline editor | `id` + `row` |
| `createTeam` / `updateTeam` / `deleteTeam` | Team editor | always sheet `Team`, `row` based |
| `broadcastDayOf` | Day-Of → 📧 Email Schedule | no data |
| `update` on `_app_meta` | Overview editors | `id` = the meta **key**, `data` = `{ value }` |

Responses are `{ ok: true }` or `{ error: "…" }`. The only error string the frontend
special-cases is `unauthorized` (login screen).

### What `overview=true` must return

```
meta          { wedding_date, couple_names, hashtag, wedding_venue_name,
                reception_venue_name, tm_date, friends_night_date,
                savings, savings_goal, usd_savings, usd_savings_goal, contact_email, … }

metaGrouped   { "Dates": [{key,label,value}], "Couple": […], "Venue": […], … }

stats         { guests_total, guests_coming, planning_total, planning_done,
                bridal_total, bridal_done, budget_budgeted, budget_actual,
                total_saved, savings_goal, savings_months_left,
                usd_savings, usd_savings_goal, usd_remaining,
                budget_available }

team          [ { role, contact, phone, events, qty, description, _row } ]
```

Overview hides the `Dates` / `Couple` / `Team` / `Budget` groups from the details grid
(Dates is rendered separately as "Key Dates"; Couple feeds the hero) and hides the keys
`contact_email`, `savings`, `cash_at_hand`, `usd_savings`, `usd_savings_goal`.

---

## ⚙️ 5. The data model

### `_app_config` — the schema

The app reads these **field names** from each row. **Never retype a row — copy an existing
one and edit the cells**, because the column positions matter and `apiCreate` depends on them.

| Field | Meaning |
|---|---|
| `sheet` | The tab name (also the route, e.g. `#/Guest%20List`) |
| `label` | Sidebar + page title |
| `type` | `data` (readable rows) or `link` (just an external URL) |
| `view` | `renderTimeline`, `renderBudget`, `renderGuests`, `renderDayOfSchedule` — anything else falls back to the generic quick list |
| `visible` | `TRUE` shows it in the sidebar (merged sheets stay `TRUE` — see Rule 8) |
| `sortOrder` | Sidebar position |
| `columns` | Optional CSV of headers; if blank the app infers them from the first row |
| `idColumn` | 1-based index of the ID column; if it's blank/`TRUE`/`FALSE` the app falls back to `_row` |
| `checkField` | The tick-box column (Done / Returned / Said Thank You / Packed …) |
| `nameField` | The main text column. **Must match the real header exactly** (Rule 9) |
| `statusField` | Optional status/pipeline column |
| `dateField` | Optional date column, used for overdue logic and bucketing |
| `quickAdd` | CSV of columns shown in the `+ Add` strip |
| `validations` | Optional map of `Column → [allowed values]`, used to build dropdowns |
| `vendorKind` | Marks this sheet as a vendor pipeline; the label becomes a filter chip |
| `url` | For `type: link` rows |

If `checkField` / `nameField` / `statusField` / `dateField` are blank, `detectFieldRoles()`
guesses them from the header names (`returned|packed|done|thanked|…`, `name|item|task|vendor|…`,
`status|stage|…`, `date|due|when|deadline|time`). Guessing is for convenience; explicit is safer.

**All fields are optional except the app is happiest when you fill in `checkField`,
`nameField` and `quickAdd` by hand.**

**The Day-Of Timeline row is the fragile one** — it must line up exactly like this (note the
blank cells; they are not optional):

```
Day-Of Timeline | Day-Of Schedule | 1 | 2 | 1 | TRUE | 11 | (blank) | data | (blank) | Done | Activity | (blank) | Time | Activity,Time | (blank) | renderDayOfSchedule | FALSE
```

### `_app_meta` — settings

| Key | Used for |
|---|---|
| `wedding_date` | Countdown, `.ics`, Day-Of event labels, Private Vows |
| `couple_names` | Overview hero |
| `hashtag` | Overview hero |
| `wedding_venue_name`, `reception_venue_name` | Overview hero |
| `tm_date`, `friends_night_date` | Day-Of date headings ("Traditional Marriage", "Friends Night") |
| `savings` | Naira "Total Saved" base |
| `savings_goal` | Naira goal (defaults to ₦30,000,000 if missing) |
| `usd_savings`, `usd_savings_goal` | USD tab (goal defaults to $12,500) |
| `contact_email` | Where `broadcastDayOf` / reminders email you. Hidden from the UI |

Every other key/value pair shows up in the Overview accordion named by its **group** column.
Group names are free-form except `Dates`, `Couple`, `Team`, `Budget`, which get special treatment.

### Required columns per sheet

| Sheet | Columns the code actually references |
|---|---|
| `Planning Schedule` | a task/name column, a due-date column, `Person Responsible`, `Done`, optional phase/section |
| `Day-Of Timeline` | `Activity`, `Time`, `Done`, optional `Location` |
| `Bridal List` | one name column; **ALL-CAPS rows are section headers**, not items |
| `budget_flat` | `section`, `item`, `budgeted`, `actual`, `deposit`, `date_last_deposit`, `date_next_deposit` |
| `Guest List` | `Names`, `Guest Response`, `Number to expect`, `Category`, `How to invite`, `Invited to` |
| `Gifts Received` | `Name of Person`, `Gift`, `Date we got gift`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link` |
| `Cash Contributions` | `Name of Person`, `Currency`, `Original Amount`, `Converted Naira`, `Amount`, `Date`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link` |
| `Rentals Tracker` | `Item`, `Quantity`, `Vendor/Person`, `Date of Expected Return`, `Time to return`, `Returned` (boolean) |
| `Things to get to and from venue` | `Item`, `Status`, `Person Responsible`, `Location` |
| `Things to take back to new home` | `Item`, `Status`, `Person Responsible`, `Location` |
| `Team` | `role`, `contact`, `phone`, `events`, `qty`, `description` — **lowercase, exact** |
| Vendor sources | a name column (`Wedding Vendor/Company` *or* `Name/Company` *or* `Vendor` *or* `Vendor/Company`), `Type` (*or* `Food items`), `Contact Person`, `Phone number`, `Email`, `Address`, `City/State`, `Price`, `Notes`, `Stage of Communication`, `Vendor Thanked` |
| `Private_Vows` | `Sender`, `Email`, `Message`, `PDF ID`, `Audio ID`, `Status` |

**Guest Response allowed values:** `Coming`, `Pending`, `Not Coming`, `Attended`, `Did Not Attend`.
A category of exactly `RSVP (auto-added)` triggers the amber "awaiting review" banner.

**Cash currencies:** `NGN` uses `Amount`. Any other currency uses `Original Amount` plus
`Converted Naira` (blank `Converted Naira` shows a "Pending Exchange" pill). Totals are
rendered per currency with ₦ / $ / £ / € symbols; `money()` itself only ever formats Naira.

---

## 🧩 6. Strings that are hard-coded in `app.js`

Knowing these saves an hour of head-scratching. Renaming any of them in the sheet breaks that view:

| Hard-coded | Lives in | Rename → you must edit |
|---|---|---|
| `Planning Schedule`, `Guest List`, `budget_flat` | `renderToday()` | those three sheet names |
| `Gifts Received`, `Cash Contributions`, `Name of Person`, `Said Thank You`, `Currency`, `Original Amount`, `Converted Naira`, `Amount`, `Gift`, `Date we got gift` | `renderGiftsCash()` | the merged Gifts & Cash view |
| `Rentals Tracker`, `Things to get to and from venue`, `Things to take back to new home`, `Item`, `Status`, `Returned`, `Person Responsible`, `Location`, `Date of Expected Return`, `Time to return` | `renderLogistics()` | the merged Logistics view **and** its status vocabularies |
| Status options (`Not started`, `Packed for venue`, `Taken to venue`, `Packed for home`, `Returned home`, `Packed`, `At new home`) | `renderLogistics()` | the dropdowns (mirror them in the sheet's data validation) |
| `Stage of Communication`, `Stage`, `Phone number`, `Phone numbers`, `Wedding Vendor/Company`, `Name/Company`, `Vendor`, `Vendor/Company`, `Type`, `Food items` | `normalizeVendor()` | the vendor views |
| `columnMap` (the four vendor sheet names → their name/type/phone/stage columns) | `showVendorAdd()` | **adding a 5th vendor sheet** — without an entry you get the toast *"Unknown vendor sheet"* |
| Vendor stage fallback list | `renderVendorRow()` | used when `validations` has no options |
| `chosenStages` list | `renderVendors()` | what the **Chosen** filter counts as chosen |
| `Guest Response`, `Names`, `Category`, `Number to expect` | `renderGuests()`, `renderToday()` | the guest views |
| `Team` + `role`, `contact`, `phone`, `events`, `qty`, `description` | `openTeamEditor()` | the Team editor |
| `Done`, `Activity`, `Time`, `Day-Of Timeline` | `renderDayOfSchedule()` | the day-of view |
| `budgeted`, `actual`, `deposit`, `section`, `item` | `renderBudget()` | the budget view |
| `HIDDEN_SHEETS` array | `renderNav()` | sheets hidden from the sidebar |
| `VIRTUAL_NAV` + `SUBTITLES` | top of `app.js` | adding a new *custom* view (needs code, not just config) |

Adding a normal sheet view is config-only. Adding a **custom** view (like Team or Logistics)
means: a `renderX()` function, an entry in the `renderView()` dispatcher, an entry in
`VIRTUAL_NAV`, and a one-line `SUBTITLES` entry.

---

## 📜 7. The "Golden Rules"

The app is forgiving, but these will bite you:

1. **Never insert rows above Row 1.** Headers stay on their row; new data goes below them.
2. **`budget_flat` is a mirror.** Insert or delete a whole row in the Budget sheet and you must
   run ⚙️ Workbook Tools ➡️ **Refresh budget_flat from Budget**. Adding items through the app
   does this for you.
3. **Available Cash** = Savings + Cash Contributions − Total Deposits. Deposits come from the
   Named Range `Budget_Total_Deposits`. (The Budget tab's "Available" card reads
   `stats.budget_available`, with the old `Budget!B19` figure as a fallback hint.)
4. **Adding a vendor category** = new sheet + `_app_config` row + a `vendorKind` label in
   **Column P** + a new entry in `showVendorAdd()`'s `columnMap` (§6).
5. **The Day-Of row must be tab-perfect.** See the template in §5. One shifted cell and the
   view stops rendering.
6. **`quickAdd` for Guest List must be**
   `Names,Category,Number to expect,How to invite,Invited to,Guest Response`
   (Column O). Without it, app-added guests get no `Invited to` and the invitation generator
   silently skips them.
7. **Refresh does not reload the schema.** The sidebar **Refresh** only drops cached rows.
   Change a column name, add a column, or edit `vendorKind` and you must hard-refresh the
   browser (⌘⇧R / Ctrl+Shift+R) — and bump `app.js?v=` in `index.html` when you ship `app.js`.
8. **`visible: TRUE` but hidden in the sidebar.** The merged-tab sources are `TRUE` in
   `_app_config` on purpose: the backend only sends headers for visible sheets. They're hidden
   from navigation by the `HIDDEN_SHEETS` array in `renderNav()`.
9. **`nameField` must be spelled exactly like the header.** It's how the backend finds the
   true last row. A typo makes new items append at `MAX_ROW` (450) and vanish from the view.
10. **Bridal List uses virtual sections.** No Section column — ALL-CAPS rows in the item column
    are headers. The backend inserts new items directly beneath the chosen header.
11. **Phantom rows.** Pre-filled checkboxes make Google Sheets think empty rows are data. The
    backend ignores rows whose `nameField` is blank, and nothing past `MAX_ROW` (450) is read
    at all. Need a longer sheet? Raise `MAX_ROW` first.
12. **Rentals are a boolean behind a dropdown.** The sheet stores `Returned` as a checkbox; the
    app shows "Needs return / Returned" and translates back to a boolean on save.
13. **Vendors sync into Team.** Moving a vendor to a chosen stage adds them to `Team` using
    their `Type` as the role; cutting them removes them. The exact trigger list lives in
    `syncVendorToTeam()`. **One role per vendor type** — picking a second photographer
    overwrites the first.
14. **Row safety.** Every write sends both the ID and `_row`; if rows moved in the meantime the
    backend refuses rather than writing into the wrong row. Reload and try again.
15. **The login box only rejects on `unauthorized`.** Any other error string is treated as a
    successful unlock, so a broken deployment can look like a logged-in-but-empty app.

---

## 💌 8. Automations

**Invitations.** Google Slides templates with `<<Name>>` on the slide canvas →
⚙️ Workbook Tools → *Generate ALL Guest Invitations*. Skips physical cards, anyone already
marked `Generated`, and anyone whose `Invited to` is blank (the safety net that stops
`RSVP (auto-added)` rows from getting a PDF before you review them). Delete the word
`Generated` to force a re-run.

**Thank yous.** Needs `Phone`, `Email`, `Thank You Method`, `WA Link` on the gift/cash sheets.
*Email* creates a Gmail draft, *WhatsApp* writes a `wa.me` link into the sheet, *In Person* is
skipped. Rows are marked so re-runs don't duplicate.

**Vendor thank yous.** *Send Post-Wedding Vendor Thank Yous* in the menu; it uses the
`Vendor Thanked` column to keep track.

**Day-Of broadcast.** The 📧 button on the Day-Of view calls `broadcastDayOf` and emails the
schedule to `contact_email`.

**Daily countdown.** `sendCountdownReminders` runs on the installed trigger and emails on the
1st of each month (or when a task is overdue): total saved vs `savings_goal`, remaining ÷ months
left = monthly target, plus upcoming and overdue Planning Schedule tasks.

**Calendar.** `?secret=…&ics=true` builds the `.ics` from `_app_meta` + the Day-Of schedule.

**Payment reminders.** `sendPaymentReminders()` exists for deposit chasing — call it from the
menu, or add its own daily trigger if you want it on a schedule.

---

## 🎨 9. Design system

A dark royal-blue→purple gradient, a warm gold accent, and Fraunces/Inter.

```css
--bg:            #f5f5fa    /* page */
--surface:       #ffffff
--surface-alt:   #fafaff
--text:          #14182c
--muted:         #6b6b85

--grad-from:     #1e2a6a    /* royal blue */
--grad-via:      #3a2a78
--grad-to:       #5b2c8c    /* purple */
--gradient:      linear-gradient(135deg, var(--grad-from), var(--grad-via), var(--grad-to))
--gradient-soft: linear-gradient(135deg, #eef0fb, #f3eefb)

--accent:        #c9973f    /* warm gold */
--accent-soft:   #fbf4e3
--accent-ring:   rgba(201, 151, 63, 0.28)

--success:       #3d8a5e    --danger: #c04848    --warning: #a15c00
```

* **Display font:** Fraunces — h1/h2/h3, `.hero-couple`, `.hero-days`, `.stat-value`,
  `.brand`, `.nextup-name`, `.contact-name`, `.section-name`, accordion headers.
* **Body font:** Inter.
* **Gradient surfaces:** sidebar, `.btn-primary`, `.hero`, `.progress-fill`, active chips and
  RSVP chips, a guest row's tick box, the `.section-card` top band, `.toast`.
* **Gold focus rings** on every input, via `--accent-ring`.
* **Component vocabulary:** `.ql-list` / `.ql-row` / `.ql-row-main` (the workhorse list),
  `.ql-editor` (inline editor), `.ql-quick-add` (add strip), `.chips` / `.chip` (filters),
  `.stats` / `.stat` (with `.editable-stat` for the click-to-edit cards), `.section-cards`,
  `.vendor-actions` (always visible, never hover-gated), `.logistics-status-select`
  (pill-shaped native select), `.meta-accordion` (Overview `<details>`), `.tl-date` (calendar
  badge), `.guest-btn` (✓ / ✕), `.view-subtitle` (the one-liner under each title).
* **Breakpoints:** 900px = sidebar becomes a drawer / grids go single-column; 720px = list
  rows, editors and chips reflow; print styles strip chrome and shadows.
* **Page subtitles** come from the `SUBTITLES` map, keyed by route or sheet name.

---

## 💌 10. Private Vows (wedding day)

**⚠️ Do not set the trigger yet.** Apps Script triggers expire, silently lose permissions, and
break while nobody's looking. The code is installed; the trigger should be added **2–4 weeks
before** the wedding. A reminder task exists in the Planning Schedule.

**How it works.** `sendPrivateVows()` checks `_app_meta.wedding_date`; if today matches and the
time is past the configured hour (noon by default), it emails each row of `Private_Vows` —
optionally with a **PDF and/or an audio file** attached. It refuses to run if the date changes.

**Setup (already done).**

1. `Private_Vows` sheet: `Sender`, `Email`, `Message`, `PDF ID`, `Audio ID`, `Status`.
2. Upload the file(s) to Drive, share *Anyone with the link*, paste the IDs into the sheet.
3. `sendPrivateVows()` lives in `@OnlyCurrentDoc.txt`.

**Test it today.** Set `TEST_MODE = true` in `sendPrivateVows` → Run → check the inbox and the
attachments → delete the word `Sent` from `Status` → set `TEST_MODE = false`.

**Turn it on.** ⏰ Triggers → **+ Add Trigger** → `sendPrivateVows` → Time-driven → Day timer →
1–2pm (or whenever the first ceremony wraps) → Save.

---

## 🔧 11. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| "Not found" in the content area | The hash route matches no `_app_config` row and no `VIRTUAL_NAV` entry |
| Login loops back to the password box | Wrong `API_SECRET`, or the deployment isn't *Anyone* / was re-deployed under a new URL |
| A list is empty but the sheet has rows | `nameField` doesn't match the header (Rule 9) |
| New items appear at row 450 and vanish | Same as above — the backend is appending at `MAX_ROW` |
| A new column doesn't show in the editor | Schema is cached in memory — hard-refresh the browser (Rule 7) |
| Vendor stage dropdown is empty | No `validations` for `Stage of Communication`; the fallback list in `renderVendorRow()` takes over |
| Toast: *"Unknown vendor sheet"* | New vendor sheet missing from `showVendorAdd()`'s `columnMap` |
| Editing a row says save failed | Rows shifted; reload so `_row` matches again |
| Status dropdown options don't stick | The sheet's data validation doesn't include that value |
| App added a row but Budget totals didn't move | Open ⚙️ Workbook Tools → *Refresh budget_flat from Budget* |

---

Built for one wedding, kept generic enough to reuse. If you change something structural,
update §6 — it's the map to everything the pretty config can't express.
