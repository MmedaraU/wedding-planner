# 💍 The Google Sheets Wedding Planner

A private, mobile-first wedding planner that turns your own Google Sheet into an app.
No subscription, no third-party database, no vendor holding your guest list.

**How it fits together — three moving parts:**

```

Phone / laptop
│
├── GitHub Pages .......... the app you open in a browser
├── Apps Script ........... reads + writes your sheet, sends emails
└── Google Sheet .......... your data (the database)

```

The app is a single page. It talks to exactly one URL and never sees more of your
spreadsheet than it needs to.

---

## 📱 At a glance

| Tab | What it's for |
|---|---|
| **Today** | Overdue tasks, due this week, guests still pending, deposits due in 14 days |
| **Overview** | Countdown, progress bars, finances with a NGN ⇄ USD toggle, key dates, editable details |
| **Team** | Everyone working on the wedding, with 📞 / 💬 buttons and food quantities |
| **Vendors** | Every supplier from the vendor sheets, with inline stage editing |
| **Gifts & Cash** | Gifts + cash contributions merged, thank-you tracking, per-currency totals |
| **Logistics** | Venue run + new home + rentals merged, with inline status dropdowns |
| **Send Day-Of** | Compose + broadcast the Day-Of schedule to `contact_email` |
| **Planning Schedule** | The macro plan, bucketed by date, filterable |
| **Bridal List** | Dowry / ceremony items grouped by ALL-CAPS section headers |
| **Budget** | Section cards, spend progress, inline editing |
| **Guest List** | RSVP with ✓ / ✕ quick actions, Coming / Pending / Attended filters |
| **Search** | Not in the sidebar — appears when you type in the global search box |

**Things people forget it can do:**

* **Post-Wedding Mode** — a 🎉 button pinned to the bottom of the sidebar. Flips the app to
  only *Gifts & Cash* and *Logistics* (the two things you still use after the day) and hides
  every planning tab. Persisted per device. Tap again to go back.
* **Global search** — sidebar box, searches every tab in parallel. Results jump straight to the
  matched row, already expanded.
* **Add to Calendar** — Overview has a 📅 button that downloads an `.ics` file.
* **Email the Day-Of schedule to yourselves** — the 📧 button on the Day-Of view, or the
  **Send Day-Of** tab.
* **Morning Message + Private Vows** — two scheduled emails on the wedding day. See §5.
* **Lock App** — wipes the saved password from this device and returns to the login screen.

---

## 🚀 1. Getting started

Setting up is a **one-time job for whoever builds this**. If that's you, follow the two
halves below. If someone set the app up for you, skip to §2.

### 1a. The Google Sheet

Copy the template. These tabs must exist:

**Control tabs**

* `_app_config` — one row per tab the app knows about.
* `_app_meta` — key/value settings, plus the group name that decides which Overview
  accordion a value appears in.
* `_app_config` must also contain a **Named Range** called `Budget_Total_Deposits`. The
  Overview "Available Cash" card reads through this range; without it the figure is wrong.

**Data tabs**

`Planning Schedule`, `Day-Of Timeline`, `Bridal List`, `budget_flat`, `Guest List`,
`Gifts Received`, `Cash Contributions`, `Rentals Tracker`,
`Things to get to and from venue`, `Things to take back to new home`, `Team`,
the vendor source sheets, and `Private_Vows` (see §5).

> `budget_flat` is a generated mirror of the Budget sheet. Don't type into it — rebuild it from
> ⚙️ Workbook Tools ➡️ **Refresh budget_flat from Budget**.

### 1b. Apps Script (the backend)

1. Open the sheet → **Extensions → Apps Script**.
2. Paste `@OnlyCurrentDoc.txt`.
3. Set `const API_SECRET` to a long random string. **This is the only thing protecting your data.**
4. Set `MAX_ROW` (default 450) — the backend will not read or write past this row.
5. Save → run `setupExistingData` (grant permissions) → run `installTriggers`.
   The manifest (`appsscript.json`) already lists the right scopes — no editing needed.
6. **Deploy → New deployment → Web app.** Execute as *Me*, access *Anyone*. Copy the URL —
   that's your `apiUrl`. Re-deploying *creates a new URL*; update `config.js` if that happens.
7. Add the daily trigger: ⏰ Triggers → `sendCountdownReminders` → Time-driven → Day timer → 8–9am.
   **Do not set the Private Vows / Morning Message triggers yet** — see §5.

### 1c. GitHub Pages (the frontend)

1. Fork this repo.
2. Edit `config.js` and paste your `apiUrl`.
3. Settings → Pages → deploy from `main`.
4. Open the Pages URL. The login screen asks for `API_SECRET`; it's stored on the device so
   you only type it once per phone or laptop.

### Files in this repo

| File | What it is |
|---|---|
| `index.html` | The app shell (login, sidebar, search, status line, buttons). |
| `config.js` | Your API URL + an optional default secret. |
| `app.js` | All the views and the API client. |
| `styles.css` | The look and feel. |
| `@OnlyCurrentDoc.txt` | The Apps Script backend. |
| `README.md` | This file. |
| `HANDOVER.md` | Architecture notes for whoever inherits this. |

> Editing `app.js` or `styles.css` is a developer job. See `HANDOVER.md`.

---

## 🧭 2. Using the app

**Sidebar.** The tabs you see on the left come from two places: a fixed set
(Today, Overview, Team, Vendors, Gifts & Cash, Logistics, Send Day-Of) and every tab marked
`visible: TRUE` in `_app_config`. Some tabs (Gifts Received, Cash Contributions, the two
"Things to…" lists, Rentals) don't appear in the sidebar because they're folded into the
merged **Gifts & Cash** and **Logistics** views.

**Editing.**

* **Tick a box** → saves immediately, no save button (reverts on failure).
* **Tap ⋯ (or the row text)** → inline editor with Save / Cancel / Delete. Only changed fields
  are sent, and dates are compared as `YYYY-MM-DD` so a date picker round-trip doesn't count
  as a change.
* **`+ Add`** → opens a strip containing only the columns listed in `quickAdd` for that tab.
* **Overview stat cards** → click *Total Saved* or *Target Goal* to edit inline.
* **Overview details** → click any value in an accordion to edit; dates get a date picker.
* **Logistics / Vendors** → change status or pipeline stage straight from the row's dropdown.

**Refreshing.** Data refreshes every **5 minutes**; **Guest List** every **60 seconds**
(it changes from outside the app). Tap **Refresh** to force it now. After renaming a column
in the sheet, **hard-refresh the browser** (⌘⇧R / Ctrl+Shift+R) so the app re-reads the layout.

**On your phone.** The sidebar becomes a drawer (☰). Printing hides the sidebar, toolbar,
chips and search.

---

## ⚙️ 3. Your settings

These live in the `_app_meta` sheet. You can edit them by hand, or click the values on the
Overview page to edit them in-app.

| Key | Used for |
|---|---|
| `wedding_date` | Countdown, calendar file, Day-Of event labels, Private Vows / Morning Message date gate |
| `couple_names` | Overview hero |
| `hashtag` | Overview hero |
| `wedding_venue_name`, `reception_venue_name` | Overview hero |
| `tm_date`, `friends_night_date` | Day-Of date headings ("Traditional Marriage", "Friends Night") |
| `savings` | Naira "Total Saved" base |
| `savings_goal` | Naira goal (defaults to ₦30,000,000 if missing) |
| `usd_savings`, `usd_savings_goal` | USD tab (goal defaults to $12,500) |
| `contact_email` | Where the app emails you the schedule and reminders |

Every other key/value pair shows up in the Overview accordion named by its **group** column.
Group names are free-form except `Dates`, `Couple`, `Team`, `Budget`, which get special treatment.

### Columns each sheet needs to have

If a column is renamed in the sheet, the matching view will break. **Keep these names as-is.**

| Sheet | Columns the app actually uses |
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
| `Private_Vows` | `Sender`, `Recipient Email`, `Message`, `PDF File ID`, `Audio File ID`, `Status`, `Type` — see §5 |

**Guest Response allowed values:** `Coming`, `Pending`, `Not Coming`, `Attended`, `Did Not Attend`.
A category of exactly `RSVP (auto-added)` triggers the amber "awaiting review" banner.

**Cash currencies:** `NGN` uses `Amount`. Any other currency uses `Original Amount` plus
`Converted Naira` (blank `Converted Naira` shows a "Pending Exchange" pill). Totals are
rendered per currency with ₦ / $ / £ / € symbols.

---

## 💌 4. What the app emails you

**Guest invitations.** Google Slides templates with `<<Name>>` on the slide canvas →
⚙️ Workbook Tools → *Generate ALL Guest Invitations*. Skips physical cards, anyone already
marked `Generated`, and anyone whose `Invited to` is blank (so auto-added guests don't get a
PDF before you review them). Delete the word `Generated` to re-run.

**Thank-yous.** Uses `Phone`, `Email`, `Thank You Method`, `WA Link` on the gift/cash sheets.
*Email* creates a Gmail draft, *WhatsApp* writes a `wa.me` link into the sheet, *In Person* is
skipped. Rows are marked so re-runs don't duplicate.

**Vendor thank-yous.** *Send Post-Wedding Vendor Thank Yous* in the menu; it uses the
`Vendor Thanked` column to keep track.

**Day-Of broadcast.** The 📧 button on the Day-Of view (or the **Send Day-Of** tab) emails the
schedule to `contact_email`.

**Daily countdown.** Runs on a daily trigger and emails on the 1st of each month (or when a
task is overdue): total saved vs goal, remaining ÷ months left = monthly target, plus upcoming
and overdue Planning Schedule tasks.

**Calendar.** The 📅 button on Overview downloads an `.ics` built from `_app_meta` + the
Day-Of schedule.

**Payment reminders.** A deposit-chasing email you can trigger from the menu, or put on its
own daily schedule.

**Wedding-day emails.** A Morning Message (6–7am) and Private Vows (1–2pm) — see §5.

---

## 💌 5. Private Vows & Morning Messages

**⚠️ IMPORTANT: Do not set the triggers for this yet.**
Google Apps Script triggers can expire, lose permissions, or break over time. Set the triggers
**2 to 4 weeks before the wedding date** (a task is in the Planning Schedule).

### How it works

You can send two separate emails on the wedding day:

1. **The Morning Message:** Sent between 5:00 AM and 8:00 AM to wake the partner up.
2. **The Private Vows:** Sent after 12:00 PM (after the first ceremony).

Both scripts read from the `Private_Vows` Google Sheet. They check the `wedding_date` in
`_app_meta` and will not run if the date changes. They support attaching both a PDF and an
audio file.

### Setup

1. Create a `Private_Vows` sheet with columns: `Sender`, `Recipient Email`, `Message`,
   `PDF File ID`, `Audio File ID`, `Status`, `Type`.
2. Fill in the rows. Use `Morning` in the `Type` column for the early message, and `Afternoon`
   for the vows.
3. Upload your PDFs/audios to Google Drive, set them to *"Anyone with link,"* and paste the
   IDs into the sheet.
4. The `sendPrivateVows()` and `sendMorningMessage()` functions are already in
   `@OnlyCurrentDoc.txt`.

### How to test (run manually today)

1. In the script, find `const TEST_MODE = false;` and change it to `true`.
2. Run the function manually in Apps Script.
3. Check the inbox to make sure the design looks good and the attachments work.
4. Go to the sheet and **delete the word "Sent"** from the `Status` column.
5. Change `TEST_MODE` back to `false`.

### How to turn it on (do this 1 month before the wedding)

1. Open Apps Script.
2. Click the **⏰ Triggers** icon on the left.
3. **Trigger 1:** Click **+ Add Trigger** → choose `sendMorningMessage` → Time-driven →
   Day timer → 6am to 7am. Save.
4. **Trigger 2:** Click **+ Add Trigger** → choose `sendPrivateVows` → Time-driven →
   Day timer → 1pm to 2pm. Save.

---

## 📜 6. The Golden Rules

1. **`budget_flat` is a mirror.** Insert or delete a whole row in the Budget sheet and you must
   run ⚙️ Workbook Tools ➡️ **Refresh budget_flat from Budget**. Adding items through the app
   does this for you.
2. **The Day-Of row must be tab-perfect.** One shifted cell in `_app_config` and the view stops
   rendering. Copy an existing row rather than retyping one.
3. **`quickAdd` for Guest List must be**
   `Names,Category,Number to expect,How to invite,Invited to,Guest Response`.
   Without it, app-added guests get no `Invited to` and the invitation generator silently
   skips them.
4. **Column names matter.** Rename a header in the sheet and the matching view breaks. After a
   rename, hard-refresh the browser.
5. **Bridal List uses virtual sections.** No Section column — ALL-CAPS rows in the item column
   are headers. New items go directly beneath the chosen header.
6. **Phantom rows.** Pre-filled checkboxes make Google Sheets think empty rows are data. The
   app ignores rows whose name column is blank, and nothing past row 450 is read at all.
   Need a longer sheet? Raise `MAX_ROW` first.
7. **Rentals are a boolean behind a dropdown.** The sheet stores `Returned` as a checkbox; the
   app shows "Needs return / Returned" and translates back to a boolean on save.
8. **Vendors sync into Team.** Moving a vendor to a chosen stage adds them to `Team` using
   their `Type` as the role; cutting them removes them. **One role per vendor type** — picking
   a second photographer overwrites the first.
9. **Row safety.** If rows moved in the sheet while you were editing, the app refuses the write
   rather than saving to the wrong row. Reload and try again.
10. **Private Vows / Morning Message triggers are delicate.** Don't install them until 2–4 weeks
    before the wedding (§5). They silently expire, so check them again ~1 week before the day.

---

## 🔧 7. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| "Not found" in the content area | The page you clicked matches no tab in `_app_config` |
| Login loops back to the password box | Wrong `API_SECRET`, or the deployment isn't *Anyone* / was re-deployed under a new URL |
| A list is empty but the sheet has rows | The name column doesn't match the header in `_app_config` |
| New items appear at row 450 and vanish | Same cause — the app is appending at the row limit |
| A new column doesn't show in the editor | Hard-refresh the browser so the app re-reads the layout |
| Vendor stage dropdown is empty | Add a validation list for `Stage of Communication` in `_app_config`, or the fallback list takes over |
| Toast: *"Unknown vendor sheet"* | A new vendor sheet was added without the matching config entry |
| Editing a row says save failed | Rows shifted; reload so the app sees them where they are |
| Status dropdown options don't stick | The sheet's data validation doesn't include that value |
| App added a row but Budget totals didn't move | ⚙️ Workbook Tools → *Refresh budget_flat from Budget* |
| Vendor sync overwrote an existing Team role | One role per vendor type (Rule 8) — fix the Team row manually |

---

## 👩‍💻 8. For developers

Architecture, the full API, the `_app_config` schema, hard-coded strings, and the design
system live in **`HANDOVER.md`**.

If you change something structural in `app.js`, update §6 — it's the map to everything the
pretty config can't express.