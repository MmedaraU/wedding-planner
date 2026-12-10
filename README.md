# 💍 The Google Sheets Wedding Planner

A private wedding planner that turns your Google Sheet into an app. No subscription, no third‑party database — your data stays in your own sheet.

---

## 📱 What each tab does

| Tab | What it's for |
|---|---|
| **Today** | Overdue tasks, due this week, guests still pending, deposits due in 14 days |
| **Overview** | Countdown, progress bars, finances (NGN ⇄ USD), key dates, editable details |
| **Team** | Everyone working on the wedding, with 📞 / 💬 buttons and food quantities |
| **Vendors** | Every supplier, with inline stage editing |
| **Gifts & Cash** | Gifts + cash contributions merged, thank-you tracking, per-currency totals |
| **Logistics** | Venue run + new home + rentals merged, with inline status dropdowns |
| **Send Day-Of** | Email the Day-Of schedule to yourselves |
| **Planning Schedule** | The macro plan, bucketed by date, filterable |
| **Bridal List** | Dowry / ceremony items grouped by ALL-CAPS section headers |
| **Budget** | Section cards, spend progress, inline editing |
| **Guest List** | RSVP with ✓ / ✕ quick actions, Coming / Pending / Attended filters |

**Hidden gems:**

- **🎉 Post-Wedding Mode** — bottom of the sidebar. Hides every planning tab, leaves only Gifts & Cash and Logistics. Saved per device.
- **Global search** — sidebar box, searches every tab. Results jump to the matched row, already expanded.
- **📅 Add to Calendar** — Overview button downloads an `.ics` (photoshoot, TM, wedding, reception).
- **Lock App** — wipes the saved password from the device and returns to the login screen.

---

## 🧭 Using the app

**Sidebar.** Some tabs (Gifts Received, Cash Contributions, the two "Things to…" lists, Rentals) don't appear on their own — they're folded into **Gifts & Cash** and **Logistics**.

**Editing.**

- **Tick a box** → saves immediately.
- **Tap ⋯ (or the row text)** → inline editor with Save / Cancel / Delete. Only changed fields are sent.
- **`+ Add`** → opens a quick-add strip with just the columns you need.
- **Overview stat cards** → click *Total Saved* or *Target Goal* to edit inline.
- **Logistics / Vendors** → change status straight from the row's dropdown.

**Refreshing.** Data refreshes every 5 minutes; **Guest List** every 60 seconds. Tap **Refresh** to force it now. After renaming a column in the sheet, **hard-refresh the browser** (⌘⇧R / Ctrl+Shift+R).

**On your phone.** Sidebar becomes a drawer (☰). Printing hides the sidebar, toolbar, chips and search.

---

## ⏰ Triggers — what to set, and when

A "trigger" is a scheduled job that runs a script on its own. You install them once in Apps Script: **⏰ Triggers** (left sidebar) → **+ Add Trigger**.

### Set these now

| # | Function | Schedule | What it does |
|---|---|---|---|
| 1 | `sendCountdownReminders` | Time-driven → Day timer → **8am–9am** | Monthly check-in email on the 1st (or sooner if tasks are overdue) |
| 2 | `sendPaymentReminders` | Time-driven → Day timer → **any time** *(optional)* | Emails you when a budget deposit is due within 7 days |

### Set these 2–4 weeks before the wedding

| # | Function | Schedule | What it does |
|---|---|---|---|
| 3 | `sendMorningMessage` | Time-driven → Day timer → **6am–7am** | Sends the Morning Message on the wedding day |
| 4 | `sendPrivateVows` | Time-driven → Day timer → **1pm–2pm** | Sends the Private Vows after the first ceremony |

> **⚠️ Don't install #3 and #4 yet.** Apps Script triggers expire silently. Set them 2–4 weeks before the wedding (there's a task in the Planning Schedule), and **check them again ~1 week before the day** to confirm they still exist and still have permission.

### How to add a trigger

1. Open the sheet → **Extensions → Apps Script**.
2. Click the **⏰ Triggers** icon on the left.
3. **+ Add Trigger** → choose the function name → *Time-driven* → *Day timer* → pick the hour range → **Save**.
4. Grant permissions if Google asks.

### How to check a trigger still exists

⏰ Triggers → look for the function name in the list. If it's missing, add it again. If it's there but "Last run" is stale, open it and re-save.

---

## ⚙️ Your settings (`_app_meta`)

Edit by hand, or click values on the Overview page to edit in‑app.

| Key | What it controls |
|---|---|
| `wedding_date` | Countdown, calendar file, Day-Of labels, Private Vows date gate |
| `couple_names` | Overview hero |
| `hashtag` | Overview hero |
| `wedding_venue_name`, `reception_venue_name`, `tm_venue_name`, `photoshoot_venue` | Overview hero + `.ics` locations |
| `tm_date`, `reception_date`, `pre_wedding_shoot_1_date` | `.ics` event dates |
| `friends_night_date` | Day-Of date headings |
| `savings` | Naira "Total Saved" base |
| `savings_goal` | Naira goal (defaults to ₦30,000,000) |
| `usd_savings`, `usd_savings_goal` | USD tab (goal defaults to $12,500) |
| `contact_email` | Where the app emails you the schedule and reminders |

Every other key/value pair shows up in the Overview accordion named by its **group** column.

### Columns each sheet needs

**Keep these header names as-is** — renaming one breaks the matching view.

| Sheet | Columns the app uses |
|---|---|
| `Planning Schedule` | a task column, a due-date column, `Person Responsible`, `Done` |
| `Day-Of Timeline` | `Done`, `Activity`, `Time`, optional `Location` |
| `Bridal List` | one name column; **ALL-CAPS rows are section headers** |
| `budget_flat` | `section`, `item`, `budgeted`, `actual`, `deposit`, `date_last_deposit`, `date_next_deposit` |
| `Guest List` | `Names`, `Guest Response`, `Number to expect`, `Category`, `How to invite`, `Invited to` |
| `Gifts Received` | `Name of Person`, `Gift`, `Date we got gift`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link` |
| `Cash Contributions` | `Name of Person`, `Currency`, `Original Amount`, `Converted Naira`, `Amount`, `Date`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link` |
| `Rentals Tracker` | `Item`, `Quantity`, `Vendor/Person`, `Date of Expected Return`, `Time to return`, `Returned` |
| `Things to get to and from venue` | `Item`, `Status`, `Person Responsible`, `Location` |
| `Things to take back to new home` | `Item`, `Status`, `Person Responsible`, `Location` |
| `Team` | `role`, `contact`, `phone`, `events`, `qty`, `description` — **lowercase, exact** |
| Vendor sheets | a name column, `Type`, `Contact Person`, `Phone number`, `Email`, `Price`, `Stage of Communication`, `Vendor Thanked` |
| `Private_Vows` | `Sender`, `Recipient Email`, `Message`, `PDF File ID`, `Audio File ID`, `Status`, `Type` |

**Guest Response values:** `Coming`, `Pending`, `Not Coming`, `Attended`, `Did Not Attend`.

**Cash currencies:** `NGN` uses `Amount`. Any other currency uses `Original Amount` + `Converted Naira`.

---

## 💌 What the app emails you

| Email | Triggered by |
|---|---|
| **Monthly check-in** | Trigger #1 — 1st of each month (or sooner if tasks overdue): savings vs goal, monthly target, top overdue + due-soon tasks |
| **Deposit reminders** | Trigger #2 (optional) — deposits due in 7 days |
| **Day-Of broadcast** | When you tap 📧 on Day-Of / Send Day-Of tab |
| **Guest invitations** | Menu → *Generate ALL Guest Invitations* (creates PDFs, you send them) |
| **Gift/cash thank-yous** | Menu → *Generate Thank Yous* (creates Gmail drafts + WhatsApp links) |
| **Vendor thank-yous** | Menu → *Send Post-Wedding Vendor Thank Yous* (sends directly) |
| **Morning Message + Private Vows** | Triggers #3 and #4 — wedding day only (see next section) |

---

## 💌 Private Vows & Morning Messages

**⚠️ Do NOT set the triggers yet.** Apps Script triggers expire silently. Set them **2–4 weeks before the wedding** (there's a task in the Planning Schedule).

### How it works

Two emails on the wedding day:

1. **Morning Message** — 5:00–8:00 AM, to wake your partner up.
2. **Private Vows** — after 12:00 PM, after the first ceremony.

Both read from the `Private_Vows` sheet, check `wedding_date` in `_app_meta`, and support attaching a PDF and an audio file.

### Setup

1. `Private_Vows` sheet columns: `Sender`, `Recipient Email`, `Message`, `PDF File ID`, `Audio File ID`, `Status`, `Type`.
2. Fill in rows. Use `Morning` in `Type` for the early message, `Afternoon` for the vows.
3. Upload PDFs/audio to Drive, set to *"Anyone with link,"* paste the IDs into the sheet.

### Test it today

1. In Apps Script, set `const TEST_MODE = true;` in `sendPrivateVows` and `sendMorningMessage`.
2. Run each function manually.
3. Check your inbox + attachments.
4. Delete the word `Sent` from the `Status` column.
5. Set `TEST_MODE` back to `false`.

### Turn it on (1 month before the wedding)

1. Apps Script → **⏰ Triggers** icon.
2. **Trigger 3:** `sendMorningMessage` → Time-driven → Day timer → **6am–7am**. Save.
3. **Trigger 4:** `sendPrivateVows` → Time-driven → Day timer → **1pm–2pm**. Save.

---

## 📜 Golden Rules

1. **`budget_flat` is a mirror.** Insert or delete a row in the Budget sheet → run ⚙️ Workbook Tools → *Refresh budget_flat from Budget*. Adding items through the app does this for you.
2. **Column names matter.** Rename a header and the matching view breaks. After a rename, hard-refresh the browser.
3. **The Day-Of row in `_app_config` must stay tab-perfect.** Copy an existing row rather than retyping one.
4. **`quickAdd` for Guest List must be** `Names,Category,Number to expect,How to invite,Invited to,Guest Response`. Without it, app-added guests get no `Invited to` and invitations silently skip them.
5. **Bridal List uses virtual sections.** No Section column — ALL-CAPS rows in the item column are headers. New items go directly beneath the chosen header.
6. **Phantom rows.** Nothing past row 450 is read. Need a longer sheet? Raise `MAX_ROW` in Apps Script first.
7. **Rentals are a boolean behind a dropdown.** The sheet stores `Returned` as a checkbox; the app shows "Needs return / Returned".
8. **Vendors sync into Team.** Moving a vendor to a chosen stage adds them to `Team` using their `Type` as the role. **One role per vendor type** — a second photographer overwrites the first.
9. **Row safety.** If rows moved in the sheet while you were editing, the app refuses the write. Reload and try again.
10. **Triggers are delicate.** Install the wedding-day triggers 2–4 weeks before the wedding (⏰ Triggers). Check them again ~1 week before the day.

---

## 🔧 Troubleshooting

| Symptom | Fix |
|---|---|
| "Not found" in content area | The page matches no tab in `_app_config` |
| Login loops back to password box | Wrong `API_SECRET`, or the deployment URL changed |
| A list is empty but the sheet has rows | The name column doesn't match the header in `_app_config` |
| New items appear at row 450 and vanish | Same cause — the app is appending at the row limit |
| A new column doesn't show | Hard-refresh the browser |
| Vendor stage dropdown is empty | Add a validation list for `Stage of Communication` in `_app_config` |
| Toast: *"Unknown vendor sheet"* | A new vendor sheet was added without the matching config entry |
| Editing a row says save failed | Rows shifted; reload |
| Status dropdown options don't stick | The sheet's data validation doesn't include that value |
| App added a row but Budget totals didn't move | ⚙️ Workbook Tools → *Refresh budget_flat from Budget* |
| Savings bar looks frozen | ₦52k ÷ ₦30M ≈ 0.17% — it's working, just tiny. Test with a larger number. Also check `Budget_Total_Deposits` isn't larger than savings + contributions. |
| Vendor sync overwrote a Team role | One role per vendor type (Rule 8) — fix the Team row manually |
| **A scheduled email stopped arriving** | ⏰ Triggers → check the function still exists in the list. If missing, add it again. If present but "Last run" is stale, open and re-save it. |
| **Monthly check-in email shows the wrong savings total** | Check `_app_meta` has no duplicate `savings` / `contact_email` keys, and that `Converted Naira` is filled for non-NGN cash rows. |

---

## 👩‍💻 For developers

Architecture, full API, `_app_config` schema, hard-coded strings, and design system live in **`HANDOVER.md`**.