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
| **Check-in** | The door — check named guests in with one tap, count group arrivals with `+1` |
| **Send Day-Of** | Email the Day-Of schedule to yourselves |
| **Planning Schedule** | The macro plan, bucketed by date, filterable |
| **Bridal List** | Dowry / ceremony items grouped by ALL-CAPS section headers |
| **Budget** | Section cards, spend progress, inline editing |
| **Guest List** | RSVP with ✓ / ✕ quick actions, Coming / Pending / Attended filters |

**Hidden gems:**

- **🎉 Post-Wedding Mode** — bottom of the sidebar. Hides every planning tab, leaves only Gifts & Cash and Logistics. Saved per device.
- **Global search** — sidebar box, searches every tab. Results jump to the matched row, already expanded.
- **📅 Add to Calendar** — Overview button downloads an `.ics` with four events (photoshoot, TM, wedding, reception).
- **🚪 Usher mode** — a second password gives a stripped-down door interface. See §3.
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

## 🚪 Check-in (the door)

A full-screen mode for the day itself. Two kinds of guest:

**Named guests** — you know who's coming. Tap `✓ Check in`, the row turns green with a timestamp. One tap. Done.

**Group invites** — a church group, village contingent, work team. You don't know individual names, only the seat count. Each tap of `+1 Check in` decrements the remaining seats. When it hits zero, the row shows **FULL** — no more entries. Hit `−1` if you over-tap.

**The check-in tab shows:**

- Live counter at the top — **47 / 89 checked in**
- Search box to find any guest in seconds
- **Individuals** section — named guests, sorted alphabetically
- **Groups** section — one row per group with seats used / total

**What counts as "coming".** Only guests whose `Guest Response` is `Coming` or `Attended` appear on the check-in screen. Pending guests stay hidden until you mark them Coming.

---

## 🎟️ Usher mode

The ushers who work the door don't need the full app. Give them the usher password and they see a **stripped-down interface**:

| | Couple password | Usher password |
|---|---|---|
| Tabs visible | All 12 | **Check-in, Team, Day-Of Timeline, Send Day-Of** only |
| Lands on | Today / Overview | **Check-in** |
| Sidebar badge | — | 🎟️ Usher mode |
| Post-Wedding toggle | ✓ | ✗ |
| External links | ✓ | ✗ |
| Can edit Budget | ✓ | ✗ (tab hidden) |
| Can generate invitations | ✓ | ✗ |
| Can check in guests | ✓ | ✓ |

**How to use it:** the usher opens the app URL in a browser, logs in with the usher password, and lands straight on Check-in.

**Both passwords work simultaneously** — the couple's device stays in couple mode, the usher's device stays in usher mode. They share the same backend.

**Print this for the ushers:**

```

WEDDING APP — USHER ACCESS
URL:      mmedarau.github.io/wedding-site-template
Password: <the usher password>

Tap "🚪 Check-in" to start.
Tap "📋 Day-Of Timeline" for the schedule.
Tap "👥 Team" for contacts.
Tap "📧 Send Day-Of" to broadcast.

```

---

## ⏰ Triggers — what to set, and when

A "trigger" is a scheduled job that runs a script on its own. Install them once in Apps Script: **⏰ Triggers** (left sidebar) → **+ Add Trigger**.

### Set these now

| # | Function | Schedule | What it does |
|---|---|---|---|
| 1 | `sendCountdownReminders` | Time-driven → Day timer → **8am–9am** | Monthly check-in email on the 1st (or sooner if tasks are overdue) |
| 2 | `sendPaymentReminders` | Time-driven → Day timer → **any time** *(optional)* | Emails you when a budget deposit is due within 7 days |
| 3 | `extractBudgetToFlat` | Time-driven → Week timer → **Sunday 12am** | Rebuilds `budget_flat` from the Budget sheet (see 🔄 Auto-refresh) |

### Set these 2–4 weeks before the wedding

| # | Function | Schedule | What it does |
|---|---|---|---|
| 4 | `sendMorningMessage` | Time-driven → Day timer → **6am–7am** | Sends the Morning Message on the wedding day |
| 5 | `sendPrivateVows` | Time-driven → Day timer → **1pm–2pm** | Sends the Private Vows after the first ceremony |

> **⚠️ Don't install #4 and #5 yet.** Apps Script triggers expire silently. Set them 2–4 weeks before the wedding (there's a task in the Planning Schedule), and **check them again ~1 week before the day** to confirm they still exist and still have permission.

### How to add a trigger

1. Open the sheet → **Extensions → Apps Script**.
2. Click the **⏰ Triggers** icon on the left.
3. **+ Add Trigger** → choose the function name → *Time-driven* → *Day timer* → pick the hour range → **Save**.
4. Grant permissions if Google asks.

### How to check a trigger still exists

⏰ Triggers → look for the function name in the list. If it's missing, add it again. If it's there but "Last run" is stale, open it and re-save.

---

## 🔐 Secrets — where the passwords live

The couple password and the usher password are **not** stored in `code.gs`. They live in Apps Script's **Script Properties** — encrypted, isolated from the code, and not exported with the script.

**To view or change them:**

1. Open Apps Script.
2. Click **⚙️ Project Settings** (left sidebar).
3. Scroll down to **Script Properties**.
4. You'll see two keys: `API_SECRET` (couple) and `USHER_SECRET` (usher).

**To rotate a password:**

1. Change the value in Script Properties.
2. Save.
3. On every device: **Lock App** → log back in with the new password.

**If a key is missing:** both passwords are treated as empty strings, which means **anyone could log in with an empty password**. Set both keys **before** deploying.

---

## 🔄 Auto-refresh

Some things happen on their own so you don't have to remember:

| What | When | Function | What it does |
|---|---|---|---|
| **`budget_flat` rebuild** | Every **Sunday at 12am** | `extractBudgetToFlat` | Rebuilds `budget_flat` from the Budget sheet — picks up any manual row inserts/deletes you made during the week |

**Why weekly for now:** `budget_flat` is a generated mirror of the Budget sheet. The app writes to both automatically for new items added through the app, but if you **insert or delete a row** in the Budget sheet directly, the mirror falls out of sync until it refreshes. Weekly is enough during planning.

**Tighten it closer to the wedding.** About **4–6 weeks out**, change the trigger to **daily at 6am**. You'll be editing the Budget sheet more often, and a stale mirror shows wrong totals in the Overview.

### How to change the schedule

1. Apps Script → **⏰ Triggers**.
2. Find the trigger for **`extractBudgetToFlat`**.
3. Click the ✏️ edit icon → change the frequency → **Save**:
   - **Weekly, Sunday 12am** — current setting
   - **Daily, 6am** — for the final weeks before the wedding

### How to force a refresh right now

- In the sheet: **⚙️ Workbook Tools → Refresh budget_flat from Budget**.
- The app's **Refresh** button does *not* rebuild `budget_flat` — it only clears the client cache. Use the menu item when you need the mirror rebuilt immediately.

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
| `Guest List` | `Names`, `Guest Response`, `Number to expect`, `Category`, `How to invite`, `Invited to`, **`Group Name`, `Check-in Status`, `Check-ins Remaining`, `Check-in Time`** |
| `Gifts Received` | `Name of Person`, `Gift`, `Date we got gift`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link` |
| `Cash Contributions` | `Name of Person`, `Currency`, `Original Amount`, `Converted Naira`, `Amount`, `Date`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link` |
| `Rentals Tracker` | `Item`, `Quantity`, `Vendor/Person`, `Date of Expected Return`, `Time to return`, `Returned` |
| `Things to get to and from venue` | `Item`, `Status`, `Person Responsible`, `Location` |
| `Things to take back to new home` | `Item`, `Status`, `Person Responsible`, `Location` |
| `Team` | `role`, `contact`, `phone`, `events`, `qty`, `description` — **lowercase, exact** |
| Vendor sheets | a name column, `Type`, `Contact Person`, `Phone number`, `Email`, `Price`, `Stage of Communication`, `Vendor Thanked` |
| `Private_Vows` | `Sender`, `Recipient Email`, `Message`, `PDF File ID`, `Audio File ID`, `Status`, `Type` |

**Guest Response values:** `Coming`, `Pending`, `Not Coming`, `Attended`, `Did Not Attend`.

**Check-in Status values:** `Not checked in`, `Checked in`.

**Cash currencies:** `NGN` uses `Amount`. Any other currency uses `Original Amount` + `Converted Naira`.

### Guest List columns M–P (check-in)

The check-in feature uses **four new columns** in Guest List:

| Column | Header | What it holds |
|---|---|---|
| M | `Group Name` | Group label — blank for named guests |
| N | `Check-in Status` | `Not checked in` or `Checked in` |
| O | `Check-ins Remaining` | Number — for group rows only; blank for named guests |
| P | `Check-in Time` | Auto-filled timestamp when someone checks in |

**For named guests:** leave M and O blank. The app handles them automatically.

**For group invites:** add one row per group. Set `Group Name` = the group label, `Number to expect` = total seats, and `Check-ins Remaining` = the same number.

**Example group rows:**

| Names | Number to expect | Guest Response | Group Name | Check-in Status | Check-ins Remaining |
|---|---|---|---|---|---|
| St. Mary's Choir | 15 | Coming | St. Mary's Choir | Not checked in | 15 |
| Village contingent | 20 | Coming | Village contingent | Not checked in | 20 |

**After adding the columns**, run `backfillCheckinStatus()` once from Apps Script (set `Check-in Status` = `Not checked in` for existing rows), then `backfillGroupSeats()` to copy `Number to expect` into `Check-ins Remaining` for group rows.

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
| **Morning Message + Private Vows** | Triggers #4 and #5 — wedding day only (see next section) |

---

## 💌 Private Vows & Morning Messages

**⚠️ Do NOT set the triggers yet.** Apps Script triggers expire silently. Set them **2–4 weeks before the wedding**.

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
2. **Trigger 4:** `sendMorningMessage` → Time-driven → Day timer → **6am–7am**. Save.
3. **Trigger 5:** `sendPrivateVows` → Time-driven → Day timer → **1pm–2pm**. Save.

**The Morning Message subject line** is `For my husband, on our wedding morning 💛`. The Private Vows subject is `For your eyes (and ears) only 💌`.

---

## 📜 Golden Rules

1. **`budget_flat` is a mirror — refreshed automatically every Sunday at midnight.** Insert or delete a row in the Budget sheet and the mirror will catch up on the next Sunday, or you can force it now via ⚙️ Workbook Tools → *Refresh budget_flat from Budget*. Adding items through the app updates both immediately. **Closer to the wedding (4–6 weeks out)**, switch the trigger to daily — see 🔄 Auto-refresh.
2. **Column names matter.** Rename a header and the matching view breaks. After a rename, hard-refresh the browser.
3. **The Day-Of row in `_app_config` must stay tab-perfect.** Copy an existing row rather than retyping one.
4. **`quickAdd` for Guest List must be** `Names,Category,Number to expect,How to invite,Invited to,Guest Response`. Without it, app-added guests get no `Invited to` and invitations silently skip them.
5. **Bridal List uses virtual sections.** No Section column — ALL-CAPS rows in the item column are headers. New items go directly beneath the chosen header.
6. **Phantom rows.** Nothing past row 450 is read. Need a longer sheet? Raise `MAX_ROW` in Apps Script first.
7. **Rentals are a boolean behind a dropdown.** The sheet stores `Returned` as a checkbox; the app shows "Needs return / Returned".
8. **Vendors sync into Team.** Moving a vendor to a chosen stage adds them to `Team` using their `Type` as the role. **One role per vendor type** — a second photographer overwrites the first. A manually-entered Team contact will **not** be overwritten.
9. **Row safety.** If rows moved in the sheet while you were editing, the app refuses the write. Reload and try again.
10. **Triggers are delicate.** Install the wedding-day triggers 2–4 weeks before the wedding. Check them again ~1 week before the day.
11. **Check-in seats are not restored automatically.** If a group's counter hits zero and you undo, you get one seat back. But if a guest is deleted from the sheet, the group's `Check-ins Remaining` isn't adjusted — you have to edit it manually.
12. **Usher mode is client-side.** The usher password restricts *which tabs show* — it doesn't restrict what the API will accept. A technically savvy usher who knows the API URL could call it directly. Acceptable for a wedding; if you need to lock it down completely, add a `role` column to `_app_config` and check it server-side.
13. **Two devices, one sheet.** If two ushers tap `+1` on the same group at the same instant, the second tap re-reads the sheet before writing — so it won't double-decrement. But there's a sub-second race window. Fine for a wedding door.

---

## 🔧 Troubleshooting

| Symptom | Fix |
|---|---|
| "Not found" in content area | The page matches no tab in `_app_config` |
| Login loops back to password box | Wrong password, or the deployment URL changed, or the Script Properties aren't set |
| **Password isn't accepted (any password)** | Check `⚙️ Project Settings → Script Properties` — `API_SECRET` and `USHER_SECRET` must both be set |
| A list is empty but the sheet has rows | The name column doesn't match the header in `_app_config` |
| New items appear at row 450 and vanish | Same cause — the app is appending at the row limit |
| A new column doesn't show | Hard-refresh the browser |
| Vendor stage dropdown is empty | Add a validation list for `Stage of Communication` in `_app_config` |
| Toast: *"Unknown vendor sheet"* | A new vendor sheet was added without the matching config entry |
| Editing a row says save failed | Rows shifted; reload |
| Status dropdown options don't stick | The sheet's data validation doesn't include that value |
| App added a row but Budget totals didn't move | ⚙️ Workbook Tools → *Refresh budget_flat from Budget* |
| **Budget totals are wrong after editing the Budget sheet directly** | Inserting or deleting a row in the Budget sheet doesn't update `budget_flat` until the next Sunday refresh. Run ⚙️ Workbook Tools → *Refresh budget_flat from Budget* to force it now, or wait for the weekly trigger. |
| Savings bar looks frozen | ₦52k ÷ ₦30M ≈ 0.17% — it's working, just tiny. Test with a larger number. Also check `Budget_Total_Deposits` isn't larger than savings + contributions. |
| Vendor sync overwrote a Team role | One role per vendor type (Rule 8) — fix the Team row manually |
| **A scheduled email stopped arriving** | ⏰ Triggers → check the function still exists in the list. If missing, add it again. If present but "Last run" is stale, open and re-save it. |
| **Monthly check-in email shows the wrong savings total** | Check `_app_meta` has no duplicate `savings` / `contact_email` keys, and that `Converted Naira` is filled for non-NGN cash rows. |
| **Check-in tab is empty** | No guests are marked `Coming` or `Attended`. Open Guest List and set RSVP to `Coming`. |
| **Check-in tab shows guests but no `+1` button** | Those are named guests, not groups. To see group rows, set `Group Name` in Guest List (column M) and `Check-ins Remaining` (column O). |
| **Group counter is stuck at 0** | All seats are used. Tap `−1` to free one up, or edit `Check-ins Remaining` in the sheet directly. |
| **Usher sees the full app, not the restricted view** | Wrong password — ushers must log in with the usher password, not the couple one. If they're already logged in, tap **Lock App** first. |
| **Usher landed on Today instead of Check-in** | They were already logged in from a couple session. Tap **Lock App** → log in with the usher password. |
| **Couple's device is stuck in usher mode** | Tap **Lock App** → log in with the couple password. |

---

## 👩‍💻 For developers

Architecture, full API, `_app_config` schema, hard-coded strings, and design system live in **`HANDOVER.md`**.