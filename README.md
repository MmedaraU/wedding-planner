# 💍 The Google Sheets Wedding Planner

A private wedding planner that turns your Google Sheet into an app. No subscription, no third‑party database — your data stays in your own sheet.

---

## 📱 What each tab does

| Tab                   | What it's for                                                                         |
| --------------------- | ------------------------------------------------------------------------------------- |
| **Today**             | Overdue tasks, due this week, guests still pending, deposits due in 14 days           |
| **Overview**          | Countdown, progress bars, finances (NGN ⇄ USD), key dates, editable details           |
| **Team**              | Everyone working on the wedding, with 📞 / 💬 buttons and food quantities               |
| **Vendors**           | Every supplier, with inline stage editing                                             |
| **Gifts & Cash**      | Gifts + cash contributions merged, thank-you tracking, per-currency totals            |
| **Logistics**         | Venue run + new home + rentals merged, with inline status dropdowns                   |
| **Check-in**          | The door — check named guests in with one tap, count group arrivals with `+ Check in` |
| **Send Day-Of**       | Email the Day-Of schedule to yourselves                                               |
| **Planning Schedule** | The macro plan, bucketed by date, filterable                                          |
| **Bridal List**       | Dowry / ceremony items grouped by ALL-CAPS section headers                            |
| **Budget**            | Section cards, spend progress, inline editing                                         |
| **New Home**          | Budget-style checklist for the house — phases, prices, checkboxes                     |
| **Guest List**        | RSVP with ✓ / ✕ quick actions, Coming / Pending / Attended filters                    |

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

**Named guests** — you know who's coming. Tap `✓ Check in`, the row turns green with a timestamp. One tap. Done. Tap `↺` to undo if you mis-tap.

**Group invites** — a church group, village contingent, work team. You don't know individual names, only the seat count. Tap `+ Check in`, tell the app how many arrived, and the remaining seats decrement. When it hits zero, the row shows **FULL** — no more entries. Tap `−1` to undo one.

**The check-in tab shows:**

- Live counter at the top — **47 / 89 checked in**
- Search box — matches **name OR Check-in Code** (e.g. `A7K3` or `A7K3-M9X2`)
- **Individuals** section — named guests, sorted alphabetically, with code chip and timestamp
- **Groups** section — one row per group with seats used / total
- **+ Walk-in** button — add a guest who wasn't on the list, and check them in on the spot
- **↻ Refresh** — force a re-read (Guest List is cached for 60s)

**What counts as "coming".** Only guests whose `Guest Response` is `Coming` or `Attended` appear on the check-in screen. Pending guests stay hidden until you mark them Coming.

### Check-in Codes

Every guest (individual or group) gets a unique **Check-in Code** in format `XXXX-XXXX` — 8 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no `0/O/1/I/L`).

Examples: `A7K3-M9X2`, `GRP2-X9HA`, `VCT7-K3BM`

- **Auto-generated** when you add a guest via the app
- **Backfilled** for existing guests via **⚙️ Workbook Tools → Backfill Check-in Codes**
- **Printable** — show it in the invite (see "Sending codes" below)
- **Searchable** — type it in the Check-in search box, or scan the QR (if you embed it)

**For groups:** one code per group row. Give it to the group leader.

### Race safety

Two ushers tapping at the same moment won't lose a check-in. The backend uses `LockService` around `Check-ins Remaining` writes and applies **deltas** (not absolute values) — so Device A's `-1` and Device B's `-1` both apply.

If the lock is busy, the app shows `Check-in busy, try again` — retry the tap.

### Offline queue

If the Wi-Fi drops mid-check-in:

1. The tap is **queued** in `localStorage`
2. A yellow banner shows: `⏳ 1 check-in pending — will sync when online`
3. When Wi-Fi returns, the queue **flushes automatically** (on load, on `window.online`, every 10s)
4. You see `Offline check-ins synced ✓`

The queue survives a page reload.

### Audit log

Every check-in (individual or group) and every undo is logged to a **`Check-in Log`** sheet — created automatically on first use. Columns:

| Timestamp        | Action         | Guest / Group    | Delta | Usher  |
| ---------------- | -------------- | ---------------- | ----- | ------ |
| 2028-12-16 14:32 | check-in       | Adaeze Okeke     | -1    | Door 1 |
| 2028-12-16 14:33 | group check-in | St. Mary's Choir | -3    | Door 1 |
| 2028-12-16 14:35 | undo           | Adaeze Okeke     | -1    | Door 1 |

The usher's station name is prompted **once per device** on first check-in (e.g. "Door 1", "Usher A") and saved in `localStorage.usher_id`.

### Walk-ins

Tap **+ Walk-in** to add a guest who wasn't on the list:

- **Name** (required)
- **Group** (optional — leave blank for individual)
- **Number** (default 1; for groups)

The guest is created with `Category = Walk-in`, `Guest Response = Coming`, `Check-in Status = Checked in`, and a new `Check-in Code` — then appears in the check-in list immediately.

### Reset for dry runs

**⚙️ Workbook Tools → Reset ALL check-ins (dry run)** — confirms, then:

- Sets every guest to `Not checked in`
- Clears `Check-in Time` and `Checked In By`
- Restores all group seats to `Number to expect`

The `Check-in Log` is **not** cleared. Use this after a full dry-run test.

---

## 🎟️ Usher mode

The ushers who work the door don't need the full app. Give them the usher password and they see a **stripped-down interface**:

|                          | Couple password  | Usher password                                        |
| ------------------------ | ---------------- | ----------------------------------------------------- |
| Tabs visible             | All 12           | **Check-in, Team, Day-Of Timeline, Send Day-Of** only |
| Lands on                 | Today / Overview | **Check-in**                                          |
| Sidebar badge            | —                | 🎟️ Usher mode                                          |
| Post-Wedding toggle      | ✓                | ✗                                                     |
| External links           | ✓                | ✗                                                     |
| Can edit Budget          | ✓                | ✗ (tab hidden)                                        |
| Can generate invitations | ✓                | ✗                                                     |
| Can check in guests      | ✓                | ✓                                                     |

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

## 💌 Sending Check-in Codes & QR to guests

**The app does not send invitations or codes.** The app *generates* the code (and QR, if you use it). **You** deliver it — via WhatsApp, email, or print.

### Option A — Embed in the invitation PDF

Modify `generateInvites()` in `code.gs` to insert the code + QR into the PDF:

1. **In your Google Slides template**, add two placeholders:
   - A text box containing literally `{{CODE}}` — will be replaced with the code
   - A text box containing literally `{{QR}}` — this is the position/size holder for the QR image
2. **In `generateInvites()`**, after `presentation.replaceAllText('<<Name>>', guestName)`:

```javascript
const checkinCode = String(row[CHECKIN_CODE_COL_INDEX] || '').trim();
if (checkinCode) {
  presentation.replaceAllText('{{CODE}}', checkinCode);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(checkinCode)}`;
  const qrBlob = UrlFetchApp.fetch(qrUrl).getBlob().setName('qr.png');
  presentation.getSlides().forEach(slide => {
    slide.getShapes().forEach(shape => {
      if (shape.getText && shape.getText().asString().trim() === '{{QR}}') {
        slide.insertImage(qrBlob, shape.getLeft(), shape.getTop(), shape.getWidth(), shape.getHeight());
        shape.remove();
      }
    });
  });
}
```

**Result:** each invite PDF now has the guest's code and a QR at the bottom. When they open it, they see *"Your check-in code: A7K3-M9X2"*.

### Option B — Send the code in the WhatsApp / email message

**For individuals:**

```
Hi [Name]! 💛

You're invited to our wedding!

📅 [Date]
📍 [Venue]

Your check-in code: *A7K3-M9X2*

Show this at the door (or the QR in your invite).

See you there!
— Mmedara & Ikedinachi
```

**For groups** (one message to the leader):

```
Hi [Leader's name]! 💛

*St. Mary's Choir* is invited to our wedding!

📅 [Date]
📍 [Venue]

Your group check-in code: *GRP2-X9HA*

Please share this with the group. On the day, you can all
check in together — just show this code and tell the usher
how many arrived.

See you there!
— Mmedara & Ikedinachi
```

### Option C — Print a check-in card

For guests who prefer physical cards:

```
┌───────────────────────────┐
│                           │
│   [QR CODE]               │
│                           │
│   Your check-in code:     │
│   A7K3-M9X2               │
│                           │
│   Show at the door        │
│                           │
│   Adaeze Okeke            │
└───────────────────────────┘
```

Print, cut, insert in the envelope. The guest shows the card at the door.

---

## ⏰ Triggers — what to set, and when

A "trigger" is a scheduled job that runs a script on its own. Install them once in Apps Script: **⏰ Triggers** (left sidebar) → **+ Add Trigger**.

### Set these now

| #   | Function                 | Schedule                                                | What it does                                                       |
| --- | ------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | `sendCountdownReminders` | Time-driven → Day timer → **8am–9am**                   | Monthly check-in email on the 1st (or sooner if tasks are overdue) |
| 2   | `sendPaymentReminders`   | Time-driven → Day timer → **any time** *(optional)*     | Emails you when a budget deposit is due within 7 days              |
| 3   | `extractBudgetToFlat`    | Time-driven → Week timer → **Sunday 12am**              | Rebuilds `budget_flat` from the Budget sheet                       |
| 4   | `extractNewHomeToFlat`   | Time-driven → Week timer → **Sunday 12am** *(optional)* | Rebuilds `new_home_flat` from the New Home sheet                   |

### Set these 2–4 weeks before the wedding

| #   | Function             | Schedule                              | What it does                                    |
| --- | -------------------- | ------------------------------------- | ----------------------------------------------- |
| 5   | `sendMorningMessage` | Time-driven → Day timer → **6am–7am** | Sends the Morning Message on the wedding day    |
| 6   | `sendPrivateVows`    | Time-driven → Day timer → **1pm–2pm** | Sends the Private Vows after the first ceremony |

> **⚠️ Don't install #5 and #6 yet.** Apps Script triggers expire silently. Set them 2–4 weeks before the wedding (there's a task in the Planning Schedule), and **check them again ~1 week before the day** to confirm they still exist and still have permission.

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

| What                        | When                                  | Function               | What it does                                     |
| --------------------------- | ------------------------------------- | ---------------------- | ------------------------------------------------ |
| **`budget_flat` rebuild**   | Every **Sunday at 12am**              | `extractBudgetToFlat`  | Rebuilds `budget_flat` from the Budget sheet     |
| **`new_home_flat` rebuild** | Every **Sunday at 12am** *(optional)* | `extractNewHomeToFlat` | Rebuilds `new_home_flat` from the New Home sheet |

**Why weekly for now:** `budget_flat` and `new_home_flat` are generated mirrors of their source sheets. The app writes to both automatically for new items added through the app, but if you **insert or delete a row** in the source sheet directly, the mirror falls out of sync until it refreshes. Weekly is enough during planning.

**Tighten it closer to the wedding.** About **4–6 weeks out**, change the trigger to **daily at 6am**. You'll be editing the source sheets more often, and a stale mirror shows wrong totals.

### How to change the schedule

1. Apps Script → **⏰ Triggers**.
2. Find the trigger for **`extractBudgetToFlat`** or **`extractNewHomeToFlat`**.
3. Click the ✏️ edit icon → change the frequency → **Save**:
   - **Weekly, Sunday 12am** — current setting
   - **Daily, 6am** — for the final weeks before the wedding

### How to force a refresh right now

- In the sheet: **⚙️ Workbook Tools → Refresh budget_flat from Budget** or **Refresh new_home_flat from New Home**.

---

## ⚙️ Your settings (`_app_meta`)

Edit by hand, or click values on the Overview page to edit in‑app.

| Key                                                                               | What it controls                                                |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `wedding_date`                                                                    | Countdown, calendar file, Day-Of labels, Private Vows date gate |
| `couple_names`                                                                    | Overview hero                                                   |
| `hashtag`                                                                         | Overview hero                                                   |
| `wedding_venue_name`, `reception_venue_name`, `tm_venue_name`, `photoshoot_venue` | Overview hero + `.ics` locations                                |
| `tm_date`, `reception_date`, `pre_wedding_shoot_1_date`                           | `.ics` event dates                                              |
| `friends_night_date`                                                              | Day-Of date headings                                            |
| `savings`                                                                         | Naira "Total Saved" base                                        |
| `savings_goal`                                                                    | Naira goal (defaults to ₦30,000,000)                            |
| `usd_savings`, `usd_savings_goal`                                                 | USD tab (goal defaults to $12,500)                              |
| `contact_email`                                                                   | Where the app emails you the schedule and reminders             |

Every other key/value pair shows up in the Overview accordion named by its **group** column.

### Columns each sheet needs

**Keep these header names as-is** — renaming one breaks the matching view.

| Sheet                             | Columns the app uses                                                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Planning Schedule`               | a task column, a due-date column, `Person Responsible`, `Done`                                                                                                                                          |
| `Day-Of Timeline`                 | `Done`, `Activity`, `Time`, optional `Location`                                                                                                                                                         |
| `Bridal List`                     | one name column; **ALL-CAPS rows are section headers**                                                                                                                                                  |
| `budget_flat`                     | `section`, `item`, `budgeted`, `actual`, `deposit`, `date_last_deposit`, `date_next_deposit`                                                                                                            |
| `new_home_flat`                   | `id`, `section`, `item`, `priority`, `budgeted`, `actual`, `deposit`, `done`, `notes`, `source_row`                                                                                                     |
| `Guest List`                      | `Names`, `Guest Response`, `Number to expect`, `Category`, `How to invite`, `Invited to`, **`Group Name`, `Check-in Status`, `Check-ins Remaining`, `Check-in Time`, `Checked In By`, `Check-in Code`** |
| `Gifts Received`                  | `Name of Person`, `Gift`, `Date we got gift`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link`                                                                                         |
| `Cash Contributions`              | `Name of Person`, `Currency`, `Original Amount`, `Converted Naira`, `Amount`, `Date`, `Said Thank You`, `Thank You Method`, `Phone`, `Email`, `WA Link`                                                 |
| `Rentals Tracker`                 | `Item`, `Quantity`, `Vendor/Person`, `Date of Expected Return`, `Time to return`, `Returned`                                                                                                            |
| `Things to get to and from venue` | `Item`, `Status`, `Person Responsible`, `Location`                                                                                                                                                      |
| `Things to take back to new home` | `Item`, `Status`, `Person Responsible`, `Location`                                                                                                                                                      |
| `Team`                            | `role`, `contact`, `phone`, `events`, `qty`, `description` — **lowercase, exact**                                                                                                                       |
| Vendor sheets                     | a name column, `Type`, `Contact Person`, `Phone number`, `Email`, `Price`, `Stage of Communication`, `Vendor Thanked`                                                                                   |
| `Private_Vows`                    | `Sender`, `Recipient Email`, `Message`, `PDF File ID`, `Audio File ID`, `Status`, `Type`                                                                                                                |
| `Check-in Log`                    | `Timestamp`, `Action`, `Guest / Group`, `Delta`, `Usher` — auto-created on first check-in                                                                                                               |

**Guest Response values:** `Coming`, `Pending`, `Not Coming`, `Attended`, `Did Not Attend`.

**Check-in Status values:** `Not checked in`, `Checked in`.

**Cash currencies:** `NGN` uses `Amount`. Any other currency uses `Original Amount` + `Converted Naira`.

### Guest List columns M–R (check-in)

The check-in feature uses **six columns** in Guest List:

| Column | Header                | What it holds                                        |
| ------ | --------------------- | ---------------------------------------------------- |
| M      | `Group Name`          | Group label — blank for named guests                 |
| N      | `Check-in Status`     | `Not checked in` or `Checked in`                     |
| O      | `Check-ins Remaining` | Number — for group rows only; blank for named guests |
| P      | `Check-in Time`       | Auto-filled timestamp when someone checks in         |
| Q      | `Checked In By`       | Auto-filled station name (e.g. `Door 1`)             |
| R      | `Check-in Code`       | Unique `XXXX-XXXX` code — **auto-generated**         |

**For named guests:** leave M and O blank. The app handles them automatically.

**For group invites:** add one row per group. Set `Group Name` = the group label, `Number to expect` = total seats, and `Check-ins Remaining` = the same number (or leave blank — the app falls back to `Number to expect`).

**Example group rows:**

| Names              | Number to expect | Guest Response | Group Name         | Check-in Status | Check-ins Remaining | Check-in Code |
| ------------------ | ---------------- | -------------- | ------------------ | --------------- | ------------------- | ------------- |
| St. Mary's Choir   | 15               | Coming         | St. Mary's Choir   | Not checked in  | 15                  | `GRP2-X9HA`   |
| Village contingent | 20               | Coming         | Village contingent | Not checked in  | 20                  | `VCT7-K3BM`   |

**After adding the columns**, run these from Apps Script (in order):

1. **⚙️ Workbook Tools → Backfill Check-in Codes** — generates `XXXX-XXXX` for every guest
2. **⚙️ Workbook Tools → Backfill Check-in Status** — sets `Not checked in` for all rows
3. **⚙️ Workbook Tools → Backfill Group Seats** — copies `Number to expect` into `Check-ins Remaining` for group rows

**Optional but recommended:**
- Format column R (`Check-in Code`) as **Plain text** — otherwise Sheets may reinterpret `1234-5678` as a number
- Add a **data validation dropdown** on column N with values `Not checked in`, `Checked in` — prevents typos

---

## 💌 What the app emails you

| Email                              | Triggered by                                                                                                               |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Monthly check-in**               | Trigger #1 — 1st of each month (or sooner if tasks overdue): savings vs goal, monthly target, top overdue + due-soon tasks |
| **Deposit reminders**              | Trigger #2 (optional) — deposits due in 7 days                                                                             |
| **Day-Of broadcast**               | When you tap 📧 on Day-Of / Send Day-Of tab                                                                                 |
| **Guest invitations**              | Menu → *Generate ALL Guest Invitations* (creates PDFs — with code + QR if you've set up the template)                      |
| **Gift/cash thank-yous**           | Menu → *Generate Thank Yous* (creates Gmail drafts + WhatsApp links)                                                       |
| **Vendor thank-yous**              | Menu → *Send Post-Wedding Vendor Thank Yous* (sends directly)                                                              |
| **Morning Message + Private Vows** | Triggers #5 and #6 — wedding day only (see next section)                                                                   |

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
2. **Trigger 5:** `sendMorningMessage` → Time-driven → Day timer → **6am–7am**. Save.
3. **Trigger 6:** `sendPrivateVows` → Time-driven → Day timer → **1pm–2pm**. Save.

**The Morning Message subject line** is `For my husband, on our wedding morning 💛`. The Private Vows subject is `For your eyes (and ears) only 💌`.

---

## 📜 Golden Rules

1. **`budget_flat` and `new_home_flat` are mirrors — refreshed automatically every Sunday at midnight.** Insert or delete a row in the source sheet and the mirror will catch up on the next Sunday, or you can force it now via ⚙️ Workbook Tools → *Refresh budget_flat from Budget* / *Refresh new_home_flat from New Home*. Adding items through the app updates both immediately. **Closer to the wedding (4–6 weeks out)**, switch the trigger to daily.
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
13. **Two devices, one sheet.** Check-in uses `LockService` + deltas to prevent races, but there's a sub-second window — if the lock is busy, the app shows `Check-in busy, try again` and you should retry. Fine for a wedding door.
14. **Check-in Codes are `XXXX-XXXX`** — 8 chars, hyphenated midpoint, no ambiguous letters. Auto-generated on create; deduplicated against existing codes; backfilled for existing rows.
15. **`Check-ins Remaining` is the source of truth for group seats.** If blank, the app falls back to `Number to expect`. If you set it to 0 by hand, the group is FULL.
16. **The offline queue lives in `localStorage`** — it's per-device. If you clear the browser or switch devices, the queue is lost. Flush before you close the tab.

---

## 🔧 Troubleshooting

| Symptom                                                             | Fix                                                                                                                                                                     |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Not found" in content area                                         | The page matches no tab in `_app_config`                                                                                                                                |
| Login loops back to password box                                    | Wrong password, or the deployment URL changed, or the Script Properties aren't set                                                                                      |
| **Password isn't accepted (any password)**                          | Check `⚙️ Project Settings → Script Properties` — `API_SECRET` and `USHER_SECRET` must both be set                                                                       |
| A list is empty but the sheet has rows                              | The name column doesn't match the header in `_app_config`                                                                                                               |
| New items appear at row 450 and vanish                              | Same cause — the app is appending at the row limit                                                                                                                      |
| A new column doesn't show                                           | Hard-refresh the browser                                                                                                                                                |
| Vendor stage dropdown is empty                                      | Add a validation list for `Stage of Communication` in `_app_config`                                                                                                     |
| Toast: *"Unknown vendor sheet"*                                     | A new vendor sheet was added without the matching config entry                                                                                                          |
| Editing a row says save failed                                      | Rows shifted; reload                                                                                                                                                    |
| Status dropdown options don't stick                                 | The sheet's data validation doesn't include that value                                                                                                                  |
| App added a row but Budget totals didn't move                       | ⚙️ Workbook Tools → *Refresh budget_flat from Budget*                                                                                                                    |
| **Budget totals are wrong after editing the Budget sheet directly** | Inserting or deleting a row in the Budget sheet doesn't update `budget_flat` until the next Sunday refresh. Run ⚙️ Workbook Tools → *Refresh budget_flat from Budget*    |
| Savings bar looks frozen                                            | ₦52k ÷ ₦30M ≈ 0.17% — it's working, just tiny. Test with a larger number.                                                                                               |
| Vendor sync overwrote a Team role                                   | One role per vendor type (Rule 8) — fix the Team row manually                                                                                                           |
| **A scheduled email stopped arriving**                              | ⏰ Triggers → check the function still exists in the list. If missing, add it again. If present but "Last run" is stale, open and re-save it.                            |
| **Monthly check-in email shows the wrong savings total**            | Check `_app_meta` has no duplicate `savings` / `contact_email` keys, and that `Converted Naira` is filled for non-NGN cash rows.                                        |
| **Check-in tab is empty**                                           | No guests are marked `Coming` or `Attended`. Open Guest List and set RSVP to `Coming`.                                                                                  |
| **Check-in tab shows guests but no `+ Check in` button**            | Those are named guests, not groups. To see group rows, set `Group Name` in Guest List (column M) and `Check-ins Remaining` (column O).                                  |
| **Group shows FULL when it shouldn't**                              | Its `Check-ins Remaining` is blank. The app falls back to `Number to expect` — verify that's set. Or run ⚙️ Workbook Tools → *Backfill Group Seats*.                     |
| **Group counter is stuck at 0**                                     | All seats are used. Tap `−1` to free one up, or edit `Check-ins Remaining` in the sheet directly.                                                                       |
| **A new group shows FULL immediately**                              | `Check-ins Remaining` was left blank AND the fallback didn't kick in. Confirm `app.js` has the fallback in `renderGroupRow`. Hard-refresh.                              |
| **Undo button (`↺`) doesn't appear**                                | The `renderCheckinRow` markup wasn't updated. Check `app.js` for `undoCheckInIndividual`.                                                                               |
| **Walk-in dialog doesn't open**                                     | `showWalkInDialog` isn't defined. Check DevTools → Console for errors.                                                                                                  |
| **Check-in Log sheet not created**                                  | `logCheckin` isn't being called — or there's an error in `apiUpdate`. Check Apps Script → Executions for errors.                                                        |
| **Offline queue banner doesn't appear**                             | `apiWriteWithQueue` isn't being used by the check-in functions. Verify all 4 (`checkInIndividual`, `checkInGroup`, `undoCheckInGroup`, `undoCheckInIndividual`) use it. |
| **Search doesn't match code**                                       | `filterCheckin` isn't updated. Verify it checks `data-code`.                                                                                                            |
| **"Check-in busy, try again"**                                      | `LockService` couldn't get the lock within 5s — another write was in progress. Just retry.                                                                              |
| **Reset sets group seats to 0**                                     | `Number to expect` is blank on that row. Add the number, re-run backfill, re-run reset.                                                                                 |
| **Two devices disagree on count**                                   | Delta didn't deploy. Check `apiUpdate` in deployed code has the `_delta_remaining` branch.                                                                              |
| **`Check-in Code` column is blank after backfill**                  | Column not added, or wrong header name — verify it's exactly `Check-in Code`.                                                                                           |
| **`Check-ins Remaining` is blank after backfill**                   | Group rows don't have `Group Name` filled — verify column M has values for groups.                                                                                      |
| **Usher sees the full app, not the restricted view**                | Wrong password — ushers must log in with the usher password, not the couple one. If already logged in, tap **Lock App** first.                                          |
| **Usher landed on Today instead of Check-in**                       | They were already logged in from a couple session. Tap **Lock App** → log in with the usher password.                                                                   |
| **Couple's device is stuck in usher mode**                          | Tap **Lock App** → log in with the couple password.                                                                                                                     |

---

## 👩‍💻 For developers

Architecture, full API, `_app_config` schema, hard-coded strings, and design system live in **`HANDOVER.md`**.