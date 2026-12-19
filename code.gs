/** @OnlyCurrentDoc */

/**
 * WEDDING PLANNING WORKBOOK — MACROS + WEB APP API
 */

// ============================================================
// SHEET AUTOMATION CONFIG
// ============================================================

const CONFIG = {
  BATCH_SIZE: 200,
  BULK_TRIGGER_MINUTES: 5,
  MAX_ROW: 450,
  TIMEZONE: 'GMT+01:00',
  LAST_MODIFIED_SHEET: 'Table of Contents',
  LAST_MODIFIED_CELL: 'H2',

  DYNAMIC_CHECKBOX_SHEETS: [
    'Planning Schedule',
    'Bridal List',
    'New Home',
    'Day-Of Timeline'
  ],

  GIFTS_SHEETS: ['Gifts Received', 'Cash Contributions'],

  PROP_KEYS: {
    VENDOR_DIRTY: 'vendorsDirty'
  },

  FORMAT: {
    COMPLETED_BG: '#D9D9D9',
    COMPLETED_TEXT: '#808080',
    GUEST_SENT_BG: '#bdd7ee',
    GUEST_SENT_TEXT: '#002060',
    DEFAULT_BG: '#ffffff',
    DEFAULT_TEXT: '#000000'
  },
};

// ============================================================
// WEB APP API CONFIG
// ============================================================

// 🔐 Secrets are stored in Project Settings → Script Properties.
//    Add these two keys there before deploying:
//      API_SECRET   → e.g. rehoboth
//      USHER_SECRET → e.g. weddingday
const _scriptProps = PropertiesService.getScriptProperties();
const API_SECRET    = _scriptProps.getProperty('API_SECRET')    || '';
const USHER_SECRET  = _scriptProps.getProperty('USHER_SECRET')  || '';

const CONFIG_SHEET = '_app_config';
const META_SHEET = '_app_meta';
const BUDGET_FLAT_SHEET = 'budget_flat';

// ============================================================
// TRIGGERS & MENU
// ============================================================

function onEdit(e) {
  if (!e || !e.range) return;
  const isSelfEdit =
    e.range.getSheet().getName() === CONFIG.LAST_MODIFIED_SHEET &&
    e.range.getA1Notation() === CONFIG.LAST_MODIFIED_CELL;

  if (!isSelfEdit) {
    try { recordLastModifiedDate(); } catch (err) {}
  }

  try {
    const sheetName = e.range.getSheet().getName();
    switch (sheetName) {
      case 'Guest List': guestListCheckboxOnEdit(e); break;
      case 'Rentals Tracker': rentalsTrackerOnEdit(e); break;
      case 'Gifts Received':
      case 'Cash Contributions': giftsOnEdit(e); break;
      case 'Things to take back to new home': newHomeOnEdit(e); break;
      case 'Planning Schedule':
      case 'Bridal List':
      case 'New Home':
      case 'Day-Of Timeline': dynamicCheckboxesOnEdit(e); break;
      default: break;
    }
    if (/Vendor Sourcing$/i.test(sheetName)) {
      markVendorsDirty(e);
    }
  } catch (err) {
    console.error('onEdit error on ' + (e.range ? e.range.getSheet().getName() : 'unknown') + ': ' + err.message);
  }
}

function onOpen() {
  try {
    recordLastModifiedDate();
    buildCustomMenu();
  } catch (err) {
    console.error('onOpen error: ' + err.message);
  }
}

function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'processBulkJobs') {
      ScriptApp.deleteTrigger(t);
    }
  });

  SpreadsheetApp.getActiveSpreadsheet().toast(
    'Bulk triggers removed. The app now writes directly to source sheets.',
    'Setup Updated',
    8
  );
}

function buildCustomMenu() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('⚙️ Workbook Tools')
    .addItem('Rebuild all checkboxes now', 'runManualCheckboxSetup')
    .addSeparator()
    .addItem('Refresh budget_flat from Budget', 'extractBudgetToFlat')
    .addItem('Refresh new_home_flat from New Home', 'extractNewHomeToFlat')
    .addSeparator()
    .addItem('Backfill Check-in Codes', 'backfillCheckinCodes')
    .addItem('Backfill Check-in Status', 'backfillCheckinStatus')
    .addItem('Backfill Group Seats', 'backfillGroupSeats')
    .addItem('Reset ALL check-ins (dry run)', 'resetAllCheckins')
    .addSeparator()
    .addItem('1. Generate ALL Guest Invitations', 'generateInvites')
    .addItem('2. Generate Invite for Selected Row', 'generateInviteForSelectedRow')
    .addItem('Generate Thank Yous (Gifts & Cash)', 'generateThankYous')
    .addItem('Send Post-Wedding Vendor Thank Yous', 'sendVendorThankYous')
    .addSeparator()
    .addToUi();
}

// ============================================================
// LIGHTWEIGHT ONEDIT HANDLERS
// ============================================================

function recordLastModifiedDate() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.LAST_MODIFIED_SHEET);
  if (!sheet) return;
  const formatted = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
  sheet.getRange(CONFIG.LAST_MODIFIED_CELL).setValue(formatted);
}

function guestListCheckboxOnEdit(e) {
  const range = e.range;
  if (range.getColumn() !== 4) return;
  if (range.getRow() < 2 || range.getRow() > CONFIG.MAX_ROW) return;

  const sheet = range.getSheet();
  const row = range.getRow();
  const rowRange = sheet.getRange(row, 1, 1, 12);

  if (range.getValue() === true) {
    rowRange.setFontColor(CONFIG.FORMAT.GUEST_SENT_TEXT).setBackground(CONFIG.FORMAT.GUEST_SENT_BG);
  } else {
    rowRange.setFontColor(CONFIG.FORMAT.DEFAULT_TEXT).setBackground(CONFIG.FORMAT.DEFAULT_BG);
  }
}

function dynamicCheckboxesOnEdit(e) {
  const range = e.range;
  const sheet = range.getSheet();
  const row = range.getRow();
  const col = range.getColumn();

  if (col === 2 && row >= 1) {
    const cellA = sheet.getRange(row, 1);
    if (cellA.isBlank() && !range.isBlank()) {
      cellA.insertCheckboxes();
    }
  }

  if (col === 1 && row >= 1) {
    const rowRange = sheet.getRange(row, 1, 1, sheet.getLastColumn());
    applyRowGrey(rowRange, range.getValue() === true);
  }
}

function rentalsTrackerOnEdit(e) {
  const range = e.range;
  if (range.getColumn() !== 10) return;
  if (range.getRow() > CONFIG.MAX_ROW) return;
  const rowRange = range.getSheet().getRange(range.getRow(), 1, 1, range.getSheet().getLastColumn());
  applyRowGrey(rowRange, range.getValue() === true);
}

function giftsOnEdit(e) {
  const range = e.range;
  if (range.getColumn() !== 3) return;
  if (range.getRow() > CONFIG.MAX_ROW) return;
  const rowRange = range.getSheet().getRange(range.getRow(), 1, 1, range.getSheet().getLastColumn());
  applyRowGrey(rowRange, range.getValue() === true);
}

function newHomeOnEdit(e) {
  const range = e.range;
  if (range.getColumn() !== 2) return;
  if (range.getRow() > CONFIG.MAX_ROW) return;
  const rowRange = range.getSheet().getRange(range.getRow(), 1, 1, range.getSheet().getLastColumn());
  applyRowGrey(rowRange, range.getValue() === true);
}

function applyRowGrey(rowRange, isComplete) {
  if (isComplete) {
    rowRange.setBackground(CONFIG.FORMAT.COMPLETED_BG).setFontColor(CONFIG.FORMAT.COMPLETED_TEXT);
  } else {
    rowRange.setBackground(CONFIG.FORMAT.DEFAULT_BG).setFontColor(CONFIG.FORMAT.DEFAULT_TEXT);
  }
}

const ROW_FORMAT_MAP = {
  'Guest List':                       { col: 4,  style: 'guest' },
  'Rentals Tracker':                  { col: 10, style: 'grey'  },
  'Gifts Received':                   { col: 3,  style: 'grey'  },
  'Cash Contributions':               { col: 3,  style: 'grey'  },
  'Things to take back to new home':  { col: 2,  style: 'grey'  },
  'Planning Schedule':                { col: 1,  style: 'grey'  },
  'Bridal List':                      { col: 1,  style: 'grey'  },
  'New Home':                         { col: 1,  style: 'grey'  }
};

function applyRowFormattingForSheet(sheet, rowIndex) {
  const config = ROW_FORMAT_MAP[sheet.getName()];
  if (!config) return;
  const lastCol = sheet.getLastColumn();
  if (config.col < 1 || config.col > lastCol) return;

  const isDone = sheet.getRange(rowIndex, config.col).getValue() === true;

  if (config.style === 'guest') {
    const range = sheet.getRange(rowIndex, 1, 1, 12);
    if (isDone) {
      range.setFontColor(CONFIG.FORMAT.GUEST_SENT_TEXT).setBackground(CONFIG.FORMAT.GUEST_SENT_BG);
    } else {
      range.setFontColor(CONFIG.FORMAT.DEFAULT_TEXT).setBackground(CONFIG.FORMAT.DEFAULT_BG);
    }
  } else {
    applyRowGrey(sheet.getRange(rowIndex, 1, 1, lastCol), isDone);
  }
}

// ============================================================
// BULK JOBS & VENDOR SYNC
// ============================================================

function setupExistingData() {
  const start = Date.now();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  insertCheckboxColumn(ss, 'Guest List', 4, 2);
  insertCheckboxColumn(ss, 'Rentals Tracker', 10, 2);
  insertCheckboxColumn(ss, 'Things to take back to new home', 2, 2);
  insertCheckboxColumn(ss, 'Day-Of Timeline', 1, 2);

  const venueSheet = ss.getSheetByName('Things to get to and from venue');
  if (venueSheet) venueSheet.getRange(2, 3, CONFIG.MAX_ROW - 1, 4).insertCheckboxes();

  CONFIG.GIFTS_SHEETS.forEach(name => insertCheckboxColumn(ss, name, 3, 2));
  addDynamicCheckboxesOptimized(ss);
  console.log('setupExistingData completed in ' + ((Date.now() - start) / 1000).toFixed(1) + ' seconds');
}

function insertCheckboxColumn(ss, sheetName, column, startRow) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  const numRows = CONFIG.MAX_ROW - startRow + 1;
  sheet.getRange(startRow, column, numRows, 1).insertCheckboxes();
}

function addDynamicCheckboxesOptimized(ss) {
  CONFIG.DYNAMIC_CHECKBOX_SHEETS.forEach(sheetName => {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    const lastRow = Math.min(sheet.getLastRow(), CONFIG.MAX_ROW);
    if (lastRow < 1) return;
    const values = sheet.getRange(1, 1, lastRow, 2).getValues();
    const targetRows = [];

    for (let i = 0; i < values.length; i++) {
      const colA = values[i][0];
      const colB = values[i][1];
      const aBlank = (colA === '' || colA === null || colA === false);
      const bFilled = (colB !== '' && colB !== null);
      if (bFilled && aBlank) targetRows.push(i + 1);
    }
    if (targetRows.length === 0) return;

    const blocks = [];
    let blockStart = targetRows[0];
    let prevRow = targetRows[0];
    for (let i = 1; i < targetRows.length; i++) {
      const r = targetRows[i];
      if (r !== prevRow + 1) { blocks.push([blockStart, prevRow]); blockStart = r; }
      prevRow = r;
    }
    blocks.push([blockStart, prevRow]);
    blocks.forEach(([s, e]) => sheet.getRange(s, 1, e - s + 1, 1).insertCheckboxes());
  });
}

// ============================================================
// GUEST CHECK-IN BACKFILL (one-off helpers)
// ============================================================

/**
 * Sets "Check-in Status" = "Not checked in" for every Guest List row
 * that doesn't already have a value. Run once after adding the column.
 */
function backfillCheckinStatus() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Guest List');
  if (!sheet) return;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const statusCol = headers.findIndex(h => String(h).trim() === 'Check-in Status') + 1;
  if (statusCol === 0) {
    SpreadsheetApp.getUi().alert('Could not find "Check-in Status" header in row 1.');
    return;
  }
  const range = sheet.getRange(2, statusCol, lastRow - 1, 1);
  const values = range.getValues();
  let changed = 0;
  const out = values.map(r => {
    if (!r[0]) { changed++; return ['Not checked in']; }
    return [r[0]];
  });
  range.setValues(out);
  SpreadsheetApp.getUi().alert(`Backfilled ${changed} rows with "Not checked in".`);
}

/**
 * For every row that has a "Group Name", copies "Number to expect"
 * into "Check-ins Remaining" (only where Remaining is blank).
 */
function backfillGroupSeats() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Guest List');
  if (!sheet) return;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  const groupCol    = headers.findIndex(h => String(h).trim() === 'Group Name') + 1;
  const expectedCol = headers.findIndex(h => String(h).trim() === 'Number to expect') + 1;
  const remainCol   = headers.findIndex(h => String(h).trim() === 'Check-ins Remaining') + 1;

  if (!groupCol || !expectedCol || !remainCol) {
    SpreadsheetApp.getUi().alert('Could not find Group Name / Number to expect / Check-ins Remaining headers.');
    return;
  }

  const groups    = sheet.getRange(2, groupCol, lastRow - 1, 1).getValues();
  const expected  = sheet.getRange(2, expectedCol, lastRow - 1, 1).getValues();
  const remaining = sheet.getRange(2, remainCol, lastRow - 1, 1).getValues();

  let changed = 0;
  const out = remaining.map((r, i) => {
    const hasGroup = String(groups[i][0] || '').trim() !== '';
    if (hasGroup && !r[0]) {
      changed++;
      return [Number(expected[i][0]) || 0];
    }
    return [r[0]];
  });

  sheet.getRange(2, remainCol, lastRow - 1, 1).setValues(out);
  SpreadsheetApp.getUi().alert(`Backfilled ${changed} group rows with Check-ins Remaining.`);
}

// ============================================================
// GUEST CHECK-IN BACKFILL (one-off helpers)
// ============================================================
// ... (existing backfillCheckinStatus, backfillGroupSeats) ...

function generateCheckinCode() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let raw = '';
  for (let i = 0; i < 8; i++) {
    raw += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return raw.slice(0, 4) + '-' + raw.slice(4);
}

function generateUniqueCheckinCode(sheet, codeCol) {
  const existing = new Set();
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2 && codeCol) {
    const vals = sheet.getRange(2, codeCol, lastRow - 1, 1).getValues();
    vals.forEach(r => { if (r[0]) existing.add(String(r[0]).trim().toUpperCase()); });
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = generateCheckinCode();
    if (!existing.has(code)) return code;
  }
  return generateCheckinCode() + generateCheckinCode().slice(0, 4);
}

function backfillCheckinCodes() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Guest List');
  if (!sheet) return;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const codeCol = headers.findIndex(h => String(h).trim() === 'Check-in Code') + 1;
  const nameCol = headers.findIndex(h => String(h).trim() === 'Names') + 1;
  if (!codeCol) {
    SpreadsheetApp.getUi().alert('Add "Check-in Code" column first.');
    return;
  }
  const data = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  let changed = 0;
  data.forEach((r, i) => {
    const nameVal = nameCol ? r[nameCol - 1] : '';
    if (!nameVal) return;
    if (!r[codeCol - 1]) {
      const code = generateUniqueCheckinCode(sheet, codeCol);
      sheet.getRange(i + 2, codeCol).setValue(code);
      changed++;
    }
  });
  SpreadsheetApp.getUi().alert(`Backfilled ${changed} guest(s) with check-in codes.`);
}

// ============================================================
// WEB APP API
// ============================================================
// ... (getAppConfig, doGet, etc.) ...


function resetAllCheckins() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Guest List');
  if (!sheet) return;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  const statusCol   = headers.findIndex(h => String(h).trim() === 'Check-in Status') + 1;
  const remainCol   = headers.findIndex(h => String(h).trim() === 'Check-ins Remaining') + 1;
  const expectedCol = headers.findIndex(h => String(h).trim() === 'Number to expect') + 1;
  const groupCol    = headers.findIndex(h => String(h).trim() === 'Group Name') + 1;
  const timeCol     = headers.findIndex(h => String(h).trim() === 'Check-in Time') + 1;
  const byCol       = headers.findIndex(h => String(h).trim() === 'Checked In By') + 1;

  if (!statusCol) {
    SpreadsheetApp.getUi().alert('No "Check-in Status" column found.');
    return;
  }

  const ui = SpreadsheetApp.getUi();
  const resp = ui.alert(
    'Reset all check-ins?',
    'This will set every guest to "Not checked in" and restore all group seats. Continue?',
    ui.ButtonSet.YES_NO
  );
  if (resp !== ui.Button.YES) return;

  const data = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  data.forEach((r, i) => {
    sheet.getRange(i + 2, statusCol).setValue('Not checked in');
    if (timeCol) sheet.getRange(i + 2, timeCol).setValue('');
    if (byCol) sheet.getRange(i + 2, byCol).setValue('');
    if (remainCol && groupCol) {
      const hasGroup = String(r[groupCol - 1] || '').trim() !== '';
      if (hasGroup) {
        const expected = expectedCol ? Number(r[expectedCol - 1]) || 0 : 0;
        sheet.getRange(i + 2, remainCol).setValue(expected);
      }
    }
  });

  ui.alert(`Reset complete. All check-ins cleared.`);
}

// ============================================================
// WEB APP API
// ============================================================

function getAppConfig() {
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheetByName(CONFIG_SHEET);
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const rows = sheet.getRange(2, 1, lastRow - 1, 18).getValues();
  return rows.filter(r => r[0]).map(r => ({
    sheet:       String(r[0]),
    label:       String(r[1] || r[0]),
    headerRow:   Number(r[2]) || 1,
    dataStart:   Number(r[3]) || 2,
    idColumn:    Number(r[4]) || 1,
    visible:     r[5] === true || r[5] === 'TRUE',
    sortOrder:   Number(r[6]) || 100,
    fields:      r[7] ? safeParseJson(r[7]) : [],
    type:        String(r[8] || 'data'),
    url:         String(r[9] || ''),
    checkField:  String(r[10] || ''),
    nameField:   String(r[11] || ''),
    statusField: String(r[12] || ''),
    dateField:   String(r[13] || ''),
    quickAdd:    String(r[14] || '').split(',').map(s => s.trim()).filter(Boolean),
    vendorKind:  String(r[15] || ''),
    view:        String(r[16] || ''),
    budgetMode:  r[17] === true || r[17] === 'TRUE'
  }));
}

function safeParseJson(str) {
  try { return JSON.parse(str); } catch (e) { return []; }
}

function getSheetValidations(sheetName) {
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return {};
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return {};
  const sampleEnd = Math.min(lastRow, 31);
  const sampleCount = sampleEnd - 1;
  if (sampleCount < 1) return {};

  const range = sheet.getRange(2, 1, sampleCount, lastCol);
  const dataValidations = range.getDataValidations();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const validations = {};

  for (let col = 0; col < lastCol; col++) {
    const options = [];
    const seen = new Set();
    for (let r = 0; r < dataValidations.length; r++) {
      const dv = dataValidations[r][col];
      if (!dv) continue;
      const type = dv.getCriteriaType();
      let values = null;
      try {
        if (type === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) {
          values = dv.getCriteriaValues()[0];
        } else if (type === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE) {
          const src = dv.getCriteriaValues()[0];
          if (src && src.getNumRows() <= 500) values = src.getValues().flat();
        }
      } catch (err) {}
      if (values) {
        values.forEach(v => {
          const s = String(v == null ? '' : v).trim();
          if (s && !seen.has(s)) { seen.add(s); options.push(s); }
        });
      }
    }
    const header = String(headers[col] || '').trim();
    if (header && options.length > 0) validations[header] = options;
  }
  return validations;
}

function doGet(e) {
  if (e.parameter.secret !== API_SECRET && e.parameter.secret !== USHER_SECRET) {
    return apiJson({ error: 'unauthorized' });
  }
  if (e.parameter.schema === 'true') {
    const configs = getAppConfig().filter(c => c.visible || c.vendorKind).sort((a, b) => a.sortOrder - b.sortOrder).map(c => {
      try { c.validations = getSheetValidations(c.sheet); } catch (err) { c.validations = {}; }
      return c;
    });
    return apiJson({ schema: configs });
  }
  if (e.parameter.overview === 'true') return apiJson(buildOverview());
  if (e.parameter.ics === 'true') return generateICS();

  const sheetName = e.parameter.sheet;
  const config = getAppConfig().find(c => c.sheet === sheetName);
  if (!config) return apiJson({ error: 'sheet not configured' });
  const sheet = SpreadsheetApp.getActive().getSheetByName(sheetName);
  if (!sheet) return apiJson({ error: 'sheet not found' });
  return apiJson({ rows: readSheetAsObjects(sheet, config) });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return apiJson({ error: 'invalid body' }); }
  if (body.secret !== API_SECRET && body.secret !== USHER_SECRET) {
    return apiJson({ error: 'unauthorized' });
  }

  if (body.action === 'updateTeam') return apiJson(apiUpdateTeam(body));
  if (body.action === 'deleteTeam') return apiJson(apiDeleteTeam(body));
  if (body.action === 'createTeam') return apiJson(apiCreateTeam(body));
  if (body.action === 'broadcastDayOf') return apiJson(broadcastDayOf());

  const { sheet: sheetName, action, data, id, row } = body;
  const config = getAppConfig().find(c => c.sheet === sheetName);
  if (!config) return apiJson({ error: 'sheet not configured' });
  const sheet = SpreadsheetApp.getActive().getSheetByName(sheetName);
  if (!sheet) return apiJson({ error: 'sheet not found' });

  try {
    if (action === 'create') return apiJson(apiCreate(sheet, config, data));
    if (action === 'update') return apiJson(apiUpdate(sheet, config, id, data, row));
    if (action === 'delete') return apiJson(apiDelete(sheet, config, id, row));
    return apiJson({ error: 'unknown action' });
  } catch (err) {
    return apiJson({ error: err.message });
  }
}

function apiJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function readSheetAsObjects(sheet, config) {
  const headers = sheet.getRange(config.headerRow, 1, 1, sheet.getLastColumn()).getValues()[0];
  const lastRow = sheet.getLastRow();
  if (lastRow < config.dataStart) return [];
  const values = sheet.getRange(config.dataStart, 1, lastRow - config.dataStart + 1, headers.length).getDisplayValues();

  let nameIndex = -1;
  if (config.nameField) nameIndex = headers.findIndex(h => String(h).toLowerCase() === config.nameField.toLowerCase());
  if (nameIndex === -1 && config.idColumn) nameIndex = config.idColumn - 1;

  const rows = [];
  values.forEach((row, i) => {
    if (nameIndex >= 0) {
      const primaryVal = String(row[nameIndex] ?? '').trim();
      if (!primaryVal) return;
    }
    if (!row.some(c => c !== '' && c !== null)) return;
    const idHeader = String(headers[config.idColumn - 1] || '').trim();
    if (idHeader && String(row[config.idColumn - 1] || '').trim() === idHeader) return;

    const obj = { _row: config.dataStart + i };
    headers.forEach((h, j) => { obj[h] = row[j]; });
    rows.push(obj);
  });
  return rows;
}

function _findTeamHeaderRow(gi) {
  const scan = gi.getRange(1, 1, gi.getLastRow(), 1).getValues();
  for (let i = 0; i < scan.length; i++) {
    if (String(scan[i][0]).trim() === 'Team Member') return i + 1;
  }
  return -1;
}

function _findTeamTotalRow(gi, headerRow) {
  const scan = gi.getRange(1, 1, gi.getLastRow(), 1).getValues();
  for (let i = headerRow; i < scan.length; i++) {
    if (/^total/i.test(String(scan[i][0]).trim())) return i + 1;
  }
  return -1;
}

function apiUpdateTeam(body) {
  const { row, data } = body;
  if (!row || row < 2) return { error: 'row required' };
  const gi = SpreadsheetApp.getActive().getSheetByName('Team');
  if (!gi) return { error: 'sheet not found' };
  const headerRow = _findTeamHeaderRow(gi);
  if (headerRow < 1) return { error: 'team table not found' };
  if (row <= headerRow) return { error: 'cannot edit header' };

  const lastCol = gi.getLastColumn();
  const headers = gi.getRange(headerRow, 1, 1, lastCol).getValues()[0];

  const fieldMap = {
    role: ['Team Member', 'Role'], events: ['Events'], contact: ['Individual/Contact Person', 'Name', 'Contact Person'],
    phone: ['Phone numbers', 'Phone'], arrival: ['Arrival/Setup Date and Time', 'Arrival'], takedown: ['Takedown Date/Time', 'Takedown'],
    qty: ['Qty (to plan for food)', 'Qty', 'Quantity'], description: ['Description', 'Notes']
  };

  headers.forEach((h, i) => {
    const header = String(h).trim();
    for (const [appKey, candidates] of Object.entries(fieldMap)) {
      if (candidates.some(c => c.toLowerCase() === header.toLowerCase())) {
        if (data[appKey] !== undefined) gi.getRange(row, i + 1).setValue(data[appKey]);
      }
    }
  });
  return { ok: true };
}

function apiDeleteTeam(body) {
  const { row } = body;
  if (!row || row < 2) return { error: 'row required' };
  const gi = SpreadsheetApp.getActive().getSheetByName('Team');
  if (!gi) return { error: 'sheet not found' };
  const headerRow = _findTeamHeaderRow(gi);
  if (headerRow < 1) return { error: 'team table not found' };
  if (row <= headerRow) return { error: 'cannot delete header' };
  gi.deleteRow(row);
  return { ok: true };
}

function apiCreateTeam(body) {
  const data = body.data || {};
  const gi = SpreadsheetApp.getActive().getSheetByName('Team');
  if (!gi) return { error: 'sheet not found' };
  const headerRow = _findTeamHeaderRow(gi);
  if (headerRow < 1) return { error: 'team table not found' };
  const totalRow = _findTeamTotalRow(gi, headerRow);
  const insertAt = totalRow > 0 ? totalRow : gi.getLastRow() + 1;

  const lastCol = gi.getLastColumn();
  const headers = gi.getRange(headerRow, 1, 1, lastCol).getValues()[0];
  const fieldMap = {
    role: ['Team Member', 'Role'], events: ['Events'], contact: ['Individual/Contact Person', 'Name', 'Contact Person'],
    phone: ['Phone numbers', 'Phone'], arrival: ['Arrival/Setup Date and Time', 'Arrival'], takedown: ['Takedown Date/Time', 'Takedown'],
    qty: ['Qty (to plan for food)', 'Qty', 'Quantity'], description: ['Description', 'Notes']
  };

  const row = headers.map(h => {
    const header = String(h).trim();
    for (const [appKey, candidates] of Object.entries(fieldMap)) {
      if (candidates.some(c => c.toLowerCase() === header.toLowerCase())) {
        return data[appKey] !== undefined ? data[appKey] : '';
      }
    }
    return '';
  });

  gi.insertRowBefore(insertAt);
  gi.getRange(insertAt, 1, 1, headers.length).setValues([row]);
  return { ok: true };
}

function apiCreate(sheet, config, data) {
  const sectionName = data['_section'];
  delete data['_section'];

  const headers = sheet.getRange(config.headerRow, 1, 1, sheet.getLastColumn()).getValues()[0];
  let lastColWithHeader = headers.length;
  while (lastColWithHeader > 0 && String(headers[lastColWithHeader - 1]).trim() === '') {
    lastColWithHeader--;
  }

  const realHeaders = headers.slice(0, lastColWithHeader);
  const row = realHeaders.map(h => data[h] !== undefined ? data[h] : '');

  const lastRow = sheet.getLastRow();
  let lastDataRow = config.dataStart - 1;

  if (lastRow >= config.dataStart) {
    const numRows = lastRow - config.dataStart + 1;
    const sampleCols = Math.min(realHeaders.length, 5);
    const sampleData = sheet.getRange(config.dataStart, 1, numRows, sampleCols).getValues();

    for (let i = sampleData.length - 1; i >= 0; i--) {
      const hasData = sampleData[i].some(cell =>
        cell !== '' && cell !== null && cell !== false && cell !== true && String(cell).trim() !== ''
      );
      if (hasData) {
        lastDataRow = config.dataStart + i;
        break;
      }
    }
  }

  let insertAt = lastDataRow + 1;

  if (sectionName) {
    let nameColIndex = headers.findIndex(h => String(h).toLowerCase() === config.nameField.toLowerCase());
    if (nameColIndex === -1) {
      nameColIndex = headers.findIndex(h => /^(item|task|name|activity|vendor|company|wedding vendor\/company|name\/company)$/i.test(String(h).trim()));
    }
    if (nameColIndex === -1) nameColIndex = 1;

    if (nameColIndex >= 0 && nameColIndex < realHeaders.length) {
      const nameValues = sheet.getRange(1, nameColIndex + 1, lastDataRow, 1).getValues();
      let inSection = false;

      for (let i = 0; i < nameValues.length; i++) {
        const val = String(nameValues[i][0]).trim();
        const upper = val.toUpperCase();

        if (upper.includes(sectionName.toUpperCase())) {
          inSection = true;
          continue;
        }

        if (inSection) {
          const isSubtotal = /^(SUB-?TOTAL|TOTAL|GRAND TOTAL)/i.test(val);
          const isHeader = (upper === val && val.length > 3 && /[A-Z]/.test(val) && !isSubtotal);

          if (isSubtotal || isHeader) {
            insertAt = i + 1;
            break;
          }
        }
      }
    }
  }

  try {
    if (insertAt > sheet.getMaxRows()) {
      sheet.insertRowsAfter(sheet.getMaxRows(), (insertAt - sheet.getMaxRows()) + 50);
    }

    if (insertAt > 1 && insertAt <= sheet.getMaxRows()) {
      sheet.insertRowBefore(insertAt);
      sheet.getRange(insertAt, 1, 1, realHeaders.length).setValues([row]);

      if (CONFIG.DYNAMIC_CHECKBOX_SHEETS.includes(sheet.getName())) {
        sheet.getRange(insertAt, 1).insertCheckboxes();
      }
    } else {
      sheet.appendRow(row);
      insertAt = sheet.getLastRow();
    }
  } catch (e) {
    sheet.appendRow(row);
    insertAt = sheet.getLastRow();
  }

  if (sheet.getName() === BUDGET_FLAT_SHEET) createNewBudgetRow(sheet, insertAt, data);
if (sheet.getName() === 'new_home_flat') {
  try { createNewNewHomeRow(sheet, insertAt, data); } catch (err) { console.error('New Home create sync failed', err); }
}
if (/Vendor Sourcing$/i.test(sheet.getName())) {
  try { syncVendorToTeam(sheet.getName(), data); } catch (err) { console.error('Instant vendor sync failed', err); }
}

  applyRowFormattingForSheet(sheet, insertAt);
  return { ok: true };
} // Auto-fill Check-ins Remaining for new group rows
try {
  const allHeaders = sheet.getRange(config.headerRow, 1, 1, sheet.getLastColumn()).getValues()[0];
  const groupCol = allHeaders.findIndex(h => String(h).trim() === 'Group Name');
  const expectedCol = allHeaders.findIndex(h => String(h).trim() === 'Number to expect');
  const remainingCol = allHeaders.findIndex(h => String(h).trim() === 'Check-ins Remaining');
  if (groupCol > -1 && expectedCol > -1 && remainingCol > -1) {
    const insertedRow = sheet.getRange(insertAt, 1, 1, allHeaders.length).getValues()[0];
    const hasGroup = String(insertedRow[groupCol] || '').trim() !== '';
    const remainingBlank = insertedRow[remainingCol] === '' || insertedRow[remainingCol] == null;
    if (hasGroup && remainingBlank) {
      const expected = Number(insertedRow[expectedCol]) || 0;
      if (expected > 0) sheet.getRange(insertAt, remainingCol + 1).setValue(expected);
    }
  }
} catch (err) {
  console.error('Auto-fill Check-ins Remaining failed:', err);
}

function apiUpdate(sheet, config, id, data, rowHint) {
  let rowIndex;
  if (rowHint && Number(rowHint) >= 2) {
    rowIndex = Number(rowHint);
    if (id != null && String(id).trim() !== '' && String(id) !== String(rowHint)) {
      if (config.idColumn >= 1 && config.idColumn <= sheet.getLastColumn()) {
        const actualId = sheet.getRange(rowIndex, config.idColumn).getValue();
        if (String(actualId).trim() !== String(id).trim()) {
          rowIndex = findRowByKey(sheet, config, id);
        }
      }
    }
  } else {
    rowIndex = findRowByKey(sheet, config, id);
  }

  if (rowIndex === -1 || rowIndex > sheet.getLastRow()) return { error: 'not found' };

  // ── Atomic check-in seat decrement (race-safe) ─────────────────
  if (sheet.getName() === 'Guest List' && data['_delta_remaining'] !== undefined) {
    const lock = LockService.getScriptLock();
    try {
      lock.waitLock(5000);
      const headers = sheet.getRange(config.headerRow, 1, 1, sheet.getLastColumn()).getValues()[0];
      const remCol = headers.findIndex(h => String(h).trim() === 'Check-ins Remaining') + 1;
      if (remCol > 0) {
        const current = Number(sheet.getRange(rowIndex, remCol).getValue()) || 0;
        const delta = Number(data['_delta_remaining']) || 0;
        const newVal = Math.max(0, current + delta);
        sheet.getRange(rowIndex, remCol).setValue(newVal);
      }
      delete data['_delta_remaining'];
      headers.forEach((h, i) => {
        if (data[h] !== undefined) sheet.getRange(rowIndex, i + 1).setValue(data[h]);
      });
      return { ok: true };
    } catch (err) {
      console.error('Lock failed:', err);
      return { error: 'Check-in busy, try again' };
    } finally {
      try { lock.releaseLock(); } catch (e) {}
    }
  }

  // ── Normal update path ────────────────────────────────────────
  const headers = sheet.getRange(config.headerRow, 1, 1, sheet.getLastColumn()).getValues()[0];
  headers.forEach((h, i) => {
    if (data[h] !== undefined) sheet.getRange(rowIndex, i + 1).setValue(data[h]);
  });

  applyRowFormattingForSheet(sheet, rowIndex);

  if (sheet.getName() === BUDGET_FLAT_SHEET) syncFlatToBudget(sheet, id);
  if (sheet.getName() === 'new_home_flat' && data.done !== undefined) {
    try { syncNewHomeDone(sheet, rowIndex, data.done); } catch (err) { console.error('New Home update sync failed', err); }
  }
  if (/Vendor Sourcing$/i.test(sheet.getName())) {
    try { syncVendorToTeam(sheet.getName(), data); } catch (err) { console.error('Instant vendor sync failed', err); }
  }

  // ── Audit log for Guest List check-in ─────────────────────────
  if (sheet.getName() === 'Guest List' &&
      (data['Check-in Status'] === 'Checked in' || data['Check-in Status'] === 'Not checked in')) {
    try {
      const rowVals = sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()).getValues()[0];
      const nameCol = headers.findIndex(h => String(h).trim() === 'Names');
      const guestName = nameCol > -1 ? rowVals[nameCol] : '';
      const action = data['Check-in Status'] === 'Checked in' ? 'check-in' : 'undo';
      logCheckin(action, guestName, -1, data['Checked In By'] || '');
    } catch (err) { console.error('Checkin log failed:', err); }
  }

  return { ok: true };
}

function apiDelete(sheet, config, id, rowHint) {
  let rowIndex;
  if (rowHint && Number(rowHint) >= 2) {
    rowIndex = Number(rowHint);
    if (id != null && String(id).trim() !== '' && String(id) !== String(rowHint)) {
      if (config.idColumn >= 1 && config.idColumn <= sheet.getLastColumn()) {
        const actualId = sheet.getRange(rowIndex, config.idColumn).getValue();
        if (String(actualId).trim() !== String(id).trim()) {
          rowIndex = findRowByKey(sheet, config, id);
        }
      }
    }
  } else {
    rowIndex = findRowByKey(sheet, config, id);
  }
  if (rowIndex === -1 || rowIndex > sheet.getLastRow()) return { error: 'not found' };

  // Special handling for budget_flat: delete from source Budget too
  if (sheet.getName() === BUDGET_FLAT_SHEET) {
    try {
      const rowData = sheet.getRange(rowIndex, 1, 1, 10).getValues()[0];
      const budgetRow = Number(rowData[9]);   // column J = budget_row

      // 1) Delete the flat row first (so the later rebuild doesn't confuse rowIndex)
      sheet.deleteRow(rowIndex);

      // 2) Delete the matching Budget source row
      if (budgetRow && budgetRow >= 1) {
        const budgetSheet = SpreadsheetApp.getActive().getSheetByName('Budget');
        if (budgetSheet) budgetSheet.deleteRow(budgetRow);
      }

      // 3) Rebuild the flat mirror so budget_row values are correct
      extractBudgetToFlat();

      return { ok: true };
    } catch (err) {
      console.error('Budget delete sync failed:', err);
      // Fall through to plain flat delete as a fallback — but only if we
      // haven't already deleted it. In practice the try block either runs
      // fully or we return an error; if we got here, the flat row is gone.
      return { ok: true };
    }
  }

  // Special handling for new_home_flat: delete from source New Home too
  if (sheet.getName() === 'new_home_flat') {
    try { syncNewHomeDelete(sheet, rowIndex); } catch (err) { console.error('New Home delete sync failed', err); }
    sheet.deleteRow(rowIndex);
    return { ok: true };
  }

  // Default: just delete the flat/source row
  sheet.deleteRow(rowIndex);
  return { ok: true };
}

function findRowByKey(sheet, config, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < config.dataStart) return -1;
  const keys = sheet.getRange(config.dataStart, config.idColumn, lastRow - config.dataStart + 1, 1).getValues().flat();
  const idx = keys.findIndex(v => String(v) === String(id));
  return idx === -1 ? -1 : config.dataStart + idx;
}

// ============================================================
// SYNC & HELPER FUNCTIONS
// ============================================================

function extractBudgetToFlat() {
  const ss = SpreadsheetApp.getActive();
  const budget = ss.getSheetByName('Budget');
  const flat = ss.getSheetByName(BUDGET_FLAT_SHEET);
  if (!budget || !flat) return;

  const lastRow = budget.getLastRow();
  if (lastRow < 2) return;
  const data = budget.getRange(1, 1, lastRow, 9).getValues();
  const out = [['id', 'section', 'item', 'budgeted', 'actual', 'deposit', 'date_last_deposit', 'date_next_deposit', 'notes', 'budget_row']];

  let currentSection = '';
  let counter = 0;

  for (let i = 0; i < data.length; i++) {
    if (i < 20) continue;
    const row  = data[i];
    const colA = String(row[0] || '').trim();
    const colB = String(row[1] || '').trim();

    if (/^budgeted cost$/i.test(colB)) { currentSection = colA || currentSection; continue; }
    if (/^(sub-?total|total|grand total)/i.test(colA)) continue;

    const hasB = row[1] !== '' && row[1] !== null;
    const hasC = row[2] !== '' && row[2] !== null;
    const hasD = row[3] !== '' && row[3] !== null;
    if (!colA && !hasB && !hasC && !hasD) continue;

    counter++;
    out.push([
      'b' + String(counter).padStart(4, '0'), currentSection, colA || '(unnamed)',
      hasB ? row[1] : '', hasC ? row[2] : '', hasD ? row[3] : '',
      row[5] || '', row[6] || '', row[7] || '', i + 1
    ]);
  }

  flat.clearContents();
  flat.getRange(1, 1, out.length, out[0].length).setValues(out);
}

function extractNewHomeToFlat() {
  const ss = SpreadsheetApp.getActive();
  const src = ss.getSheetByName('New Home');
  const flat = ss.getSheetByName('new_home_flat');
  if (!src || !flat) {
    SpreadsheetApp.getUi().alert('Could not find "New Home" or "new_home_flat" sheet.');
    return;
  }

  // Preserve any `done` state that was set from the app (source_row keyed)
  const existingDoneByRow = {};
  if (flat.getLastRow() >= 2) {
    const prev = flat.getRange(2, 1, flat.getLastRow() - 1, 10).getValues();
    prev.forEach(r => {
      const sr = Number(r[9]);
      if (sr) existingDoneByRow[sr] = r[7];
    });
  }

  const lastRow = src.getLastRow();
  if (lastRow < 2) return;
  const data = src.getRange(1, 1, lastRow, 9).getValues();

  const out = [['id', 'section', 'item', 'priority', 'budgeted', 'actual', 'deposit', 'done', 'notes', 'source_row']];

  let currentSection = '';
  let counter = 0;

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const colA = String(row[0] || '').trim();
    const colB = String(row[1] || '').trim();
    const colC = String(row[2] || '').trim();
    const colD = row[3];
    const colE = row[4];
    const colF = row[5];
    const colH = row[7];

    // Skip the top summary rows (rows 1–7): TOTAL ACTUAL COST, etc.
    if (/^TOTAL\s+(ACTUAL|BUDGETED)|^MONEY SPENT|^Total Outstanding/i.test(colA)) continue;

    // Phase header row: colB starts with "PHASE N:"
    if (/^PHASE\s+\d+/i.test(colB)) {
      currentSection = colB;
      continue;
    }

    // Subtotal / grand total rows — skip
    if (/^(SUB-?TOTAL|GRAND TOTAL|TOTAL\s*\()/i.test(colA)) continue;
    if (/^(SUB-?TOTAL|GRAND TOTAL|TOTAL\s*\()/i.test(colB)) continue;

    // Skip empty rows
    if (!colB && !colC && !colD && !colE && !colF && !colH) continue;
    if (!colB) continue;

    const srcRow = i + 1;
    const doneFromApp = (srcRow in existingDoneByRow) ? existingDoneByRow[srcRow] : null;
    const doneFromSource = (colA === 'TRUE' || colA === true);
    const done = doneFromApp !== null ? doneFromApp : doneFromSource;

    counter++;
    out.push([
      'nh' + String(counter).padStart(4, '0'),
      currentSection,
      colB,
      colC,
      colD !== '' && colD !== null ? colD : '',
      colE !== '' && colE !== null ? colE : '',
      colF !== '' && colF !== null ? colF : '',
      done,
      colH || '',
      srcRow
    ]);
  }

  flat.clearContents();
  flat.getRange(1, 1, out.length, out[0].length).setValues(out);
  SpreadsheetApp.getUi().alert(`new_home_flat rebuilt — ${out.length - 1} items.`);
}

function createNewBudgetRow(flatSheet, flatRowIndex, data) {
  const ss = SpreadsheetApp.getActive();
  const budget = ss.getSheetByName('Budget');
  if (!budget) return;

  const sectionName = data.section || '';
  let insertAt = 150;

  if (sectionName) {
    const lastRow = budget.getLastRow();
    const aValues = budget.getRange(1, 1, lastRow, 2).getValues();
    let inSection = false;

    for (let i = 20; i < aValues.length; i++) {
      const colA = String(aValues[i][0]).trim();
      const colB = String(aValues[i][1]).trim();

      if (colA.toUpperCase() === sectionName.toUpperCase() && /^budgeted cost/i.test(colB)) {
        inSection = true;
        continue;
      }

      if (inSection) {
        const isSubtotal = /^(SUB-?TOTAL|TOTAL|GRAND TOTAL)/i.test(colA);
        const isHeader = (colA === colA.toUpperCase() && colA.length > 3 && /[A-Z]/.test(colA) && !isSubtotal) || colB === 'Budgeted Cost';
        if (isSubtotal || isHeader) { insertAt = i + 1; break; }
      }
    }
  }

  try {
    budget.insertRowBefore(insertAt);
    budget.getRange(insertAt, 1, 1, 4).setValues([[data.item || '', data.budgeted || '', data.actual || '', '']]);
    flatSheet.getRange(flatRowIndex, 10).setValue(insertAt);
    if (!data.id) {
      const newId = 'b' + String(flatRowIndex).padStart(4, '0');
      flatSheet.getRange(flatRowIndex, 1).setValue(newId);
    }
  } catch (err) {
    console.error('Failed to sync new budget row:', err);
  }
}

function syncFlatToBudget(flatSheet, flatId) {
  const ss = SpreadsheetApp.getActive();
  const budget = ss.getSheetByName('Budget');
  if (!budget) return;

  const lastRow = flatSheet.getLastRow();
  if (lastRow < 2) return;
  const flatData = flatSheet.getRange(2, 1, lastRow - 1, 10).getValues();
  const flatRow = flatData.find(r => String(r[0]) === String(flatId));
  if (!flatRow) return;

  const budgetRow = Number(flatRow[9]);
  if (!budgetRow) return;

  budget.getRange(budgetRow, 2, 1, 3).setValues([[flatRow[3], flatRow[4], flatRow[5]]]);
  budget.getRange(budgetRow, 6, 1, 3).setValues([[flatRow[6] || '', flatRow[7] || '', flatRow[8] || '']]);
}

function buildOverview() {
  const ss = SpreadsheetApp.getActive();

  const meta = {};
  const metaGrouped = {};
  const metaSheet = ss.getSheetByName(META_SHEET);
  if (metaSheet && metaSheet.getLastRow() >= 2) {
    const metaRows = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 4).getValues();
    metaRows.forEach(r => {
      if (!r[0]) return;
      const key = String(r[0]);
      meta[key] = r[1];
      const group = String(r[2] || 'Other');
      const label = String(r[3] || r[0]);
      if (!metaGrouped[group]) metaGrouped[group] = [];
      metaGrouped[group].push({ key, label, value: r[1] });
    });
  }

  const stats = {};
  const guests = readRawRows(ss, 'Guest List', 2, 3);
  stats.guests_total = guests.reduce((s, r) => s + (Number(r[5]) || 0), 0);
  stats.guests_coming = guests.filter(r => r[7] === 'Coming' || r[7] === 'Attended').reduce((s, r) => s + (Number(r[5]) || 0), 0);

  const budget = readRawRows(ss, BUDGET_FLAT_SHEET, 1, 2);
  stats.budget_budgeted = budget.reduce((s, r) => s + (Number(r[3]) || 0), 0);
  stats.budget_actual = budget.reduce((s, r) => s + (Number(r[4]) || 0), 0);

  let totalDeposits = 0;
  try {
    const depRange = ss.getRangeByName('Budget_Total_Deposits');
    if (depRange) totalDeposits = Number(depRange.getValue()) || 0;
  } catch (err) {}

  stats.budget_deposit = totalDeposits;
  stats.budget_outstanding = stats.budget_actual - stats.budget_deposit;

  const planRows = readRawRows(ss, 'Planning Schedule', 1, 3);
  stats.planning_total = planRows.length;
  stats.planning_done = planRows.filter(r => r[0] === true || r[0] === 'TRUE').length;

  const bridalRows = readRawRows(ss, 'Bridal List', 1, 2);
  stats.bridal_total = bridalRows.length;
  stats.bridal_done  = bridalRows.filter(r => r[0] === true || r[0] === 'TRUE').length;

  const vendorRows = readRawRows(ss, 'Wedding Vendor Sourcing', 2, 3);
  stats.vendors_chosen = vendorRows.filter(r => String(r[2] || '').trim() === 'Chosen/Approved').length;
  stats.vendors_total = vendorRows.length;

  const rentals = readRawRows(ss, 'Rentals Tracker', 1, 2);
  stats.rentals_total = rentals.length;
  stats.rentals_returned = rentals.filter(r => r[9] === true || r[9] === 'TRUE').length;

  const gifts = readRawRows(ss, 'Gifts Received', 1, 2);
  stats.gifts_count = gifts.length;

  const cash = readRawRows(ss, 'Cash Contributions', 1, 2);
  const cashSheet = ss.getSheetByName('Cash Contributions');
  let convertedColIdx = -1;
  if (cashSheet) {
    const headers = cashSheet.getRange(1, 1, 1, cashSheet.getLastColumn()).getValues()[0];
    convertedColIdx = headers.findIndex(h => String(h).toLowerCase() === 'converted naira');
  }

  stats.cash_total = cash.reduce((s, r) => {
    if (convertedColIdx > -1 && r[convertedColIdx] !== '' && r[convertedColIdx] != null) {
      return s + (Number(r[convertedColIdx]) || 0);
    }
    return s + (Number(r[1]) || 0);
  }, 0);

  let baseSavings = Number(meta['savings']) || 0;
  if (baseSavings === 0 && meta['cash_at_hand']) {
    baseSavings = Number(String(meta['cash_at_hand']).replace(/[^0-9.-]+/g, '')) || 0;
  }

  stats.budget_available = baseSavings + (stats.cash_total || 0) - (stats.budget_deposit || 0);
  stats.total_saved = (Number(meta['savings']) || 0) + (stats.cash_total || 0);

  const savingsGoal = Number(meta['savings_goal']) || 30000000;
  stats.savings_goal = savingsGoal;

  const daysLeft = Math.ceil((new Date(meta.wedding_date) - new Date()) / 86400000);
  stats.savings_months_left = Math.max(1, Math.ceil(daysLeft / 30));

  stats.usd_savings = Number(meta['usd_savings']) || 0;
  stats.usd_savings_goal = Number(meta['usd_savings_goal']) || 12500;
  stats.usd_remaining = Math.max(0, stats.usd_savings_goal - stats.usd_savings);

  const homeRows = readRawRows(ss, 'New Home', 15, 16);
  stats.home_total = homeRows.length;
  stats.home_done = homeRows.filter(r => r[0] === true || r[0] === 'TRUE').length;

  const team = [];
  const gi = ss.getSheetByName('Team');
  if (gi) {
    const giLast = gi.getLastRow();
    if (giLast >= 2) {
      const scan = gi.getRange(1, 1, giLast, 1).getValues();
      let headerRow = -1;
      for (let i = 0; i < scan.length; i++) {
        if (String(scan[i][0]).trim() === 'Team Member') { headerRow = i + 1; break; }
      }
      if (headerRow > 0) {
        const numRows = giLast - headerRow;
        if (numRows > 0) {
          const teamRows = gi.getRange(headerRow + 1, 1, numRows, 8).getValues();
          teamRows.forEach((r, i) => {
            const role = String(r[0] || '').trim();
            if (!role) return;
            if (/^total/i.test(role)) return;
            team.push({
              _row: headerRow + 1 + i,
              role:        String(r[0] || '').trim(),
              events:      String(r[1] || '').trim(),
              contact:     String(r[2] || '').trim(),
              phone:       String(r[3] || '').trim(),
              arrival:     String(r[4] || '').trim(),
              takedown:    String(r[5] || '').trim(),
              qty:         String(r[6] || '').trim(),
              description: String(r[7] || '').trim()
            });
          });
        }
      }
    }
  }

  return { meta, metaGrouped, stats, team };
}

function readRawRows(ss, sheetName, headerRow, dataStart) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  if (lastRow < dataStart) return [];
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) return [];
  const values = sheet.getRange(dataStart, 1, lastRow - dataStart + 1, lastCol).getValues();
  return values.filter(row => row.some(c => c !== '' && c !== null));
}

// ============================================================
// INVITATION, THANK YOUS & AUTOMATIONS
// ============================================================

function generateInvites() {
  const TEMPLATE_WHITE = '19Pss6onf8znF7rg8Ll0L6CqqQdmRi2RKI2e_rbQG00I';
  const TEMPLATE_TM = '1ktZbhZHnfJOlgOn7bL5UeZNf_J9-DPHoH23EvuA5e9Y';
  const FOLDER_EMAIL = '1L9v6hvDF9exblvc842RAYUr6R6hvHniz';
  const FOLDER_ECARD = '1TF4xnF0_XA8Z45J_34ilcyx_zOX9RZQw';

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Guest List');
  if (!sheet) return;

  const lastRow = sheet.getLastRow();
  if (lastRow < 3) return;

  const data = sheet.getRange(3, 1, lastRow - 2, 13).getValues();
  let count = 0;
  let skipped = 0;

  data.forEach((row, i) => {
    const guestName = String(row[0]).trim();
    const howToInvite = String(row[2]).toLowerCase().trim();
    const invitedTo = String(row[8]).toLowerCase().trim();
    const inviteStatus = String(row[12]).trim();

    if (!guestName || guestName.toUpperCase() === guestName) return;
    if (!invitedTo || !howToInvite) return;
    if (inviteStatus) { skipped++; return; }

    let targetFolderId = '';
    if (howToInvite.includes('email')) targetFolderId = FOLDER_EMAIL;
    else if (howToInvite.includes('e-invite') || howToInvite.includes('whatsapp') || howToInvite.includes('social') || howToInvite.includes('text')) targetFolderId = FOLDER_ECARD;
    else return;

    const folder = DriveApp.getFolderById(targetFolderId);
    const needsWhite = invitedTo.includes('white');
    const needsTM = invitedTo.includes('tm') || invitedTo.includes('traditional');

    let madeOne = false;

    const createPdf = (templateId, typeLabel) => {
      if (!templateId || templateId.includes('PASTE_')) return;
      const template = DriveApp.getFileById(templateId);
      const copy = template.makeCopy(`Invite - ${guestName} (${typeLabel})`, folder);
      const presentation = SlidesApp.openById(copy.getId());
      presentation.replaceAllText('<<Name>>', guestName);

      let stillHasPlaceholder = false;
      presentation.getSlides().forEach(slide => {
        if (slide.getPageElements().some(el => el.getText && el.getText().asString().includes('<<Name>>'))) stillHasPlaceholder = true;
      });

      presentation.saveAndClose();
      folder.createFile(copy.getAs('application/pdf')).setName(`Invite - ${guestName} (${typeLabel}).pdf`);
      copy.setTrashed(true);
      count++;
      madeOne = true;

      if (stillHasPlaceholder) console.warn(`⚠️ Could not find <<Name>> in ${typeLabel} template for ${guestName}. Check your Google Slide!`);
    };

    if (needsWhite) createPdf(TEMPLATE_WHITE, 'White Wedding');
    if (needsTM) createPdf(TEMPLATE_TM, 'TM');

    if (madeOne) sheet.getRange(i + 3, 13).setValue('Generated');
  });

  SpreadsheetApp.getUi().alert(`Success!\n\nGenerated ${count} new invites.\nSkipped ${skipped} guests who already had invites.`);
}

function generateInviteForSelectedRow() {
  const TEMPLATE_WHITE = '19Pss6onf8znF7rg8Ll0L6CqqQdmRi2RKI2e_rbQG00I';
  const TEMPLATE_TM = '1ktZbhZHnfJOlgOn7bL5UeZNf_J9-DPHoH23EvuA5e9Y';
  const FOLDER_EMAIL = '1L9v6hvDF9exblvc842RAYUr6R6hvHniz';
  const FOLDER_ECARD = '1TF4xnF0_XA8Z45J_34ilcyx_zOX9RZQw';

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Guest List');
  if (!sheet) return;

  const activeRow = sheet.getActiveRange().getRow();
  if (activeRow < 3) {
    SpreadsheetApp.getUi().alert('Please click on a guest row (Row 3 or below) first.');
    return;
  }

  const row = sheet.getRange(activeRow, 1, 1, 13).getValues()[0];
  const guestName = String(row[0]).trim();
  const howToInvite = String(row[2]).toLowerCase().trim();
  const invitedTo = String(row[8]).toLowerCase().trim();

  if (!guestName || !invitedTo || !howToInvite) {
    SpreadsheetApp.getUi().alert('This row is missing a Name, "How to invite", or "Invited to" value.');
    return;
  }

  let targetFolderId = '';
  if (howToInvite.includes('email')) {
    targetFolderId = FOLDER_EMAIL;
  } else if (howToInvite.includes('e-invite') || howToInvite.includes('whatsapp') || howToInvite.includes('social') || howToInvite.includes('text')) {
    targetFolderId = FOLDER_ECARD;
  } else {
    SpreadsheetApp.getUi().alert('This guest is marked for a physical invitation. The script only generates digital invites.');
    return;
  }

  const folder = DriveApp.getFolderById(targetFolderId);
  let count = 0;

  const createPdf = (templateId, typeLabel) => {
    if (!templateId || templateId.includes('PASTE_')) return;
    const template = DriveApp.getFileById(templateId);
    const copy = template.makeCopy(`Invite - ${guestName} (${typeLabel})`, folder);
    const presentation = SlidesApp.openById(copy.getId());
    presentation.replaceAllText('<<Name>>', guestName);

    let stillHasPlaceholder = false;
    presentation.getSlides().forEach(slide => {
      if (slide.getPageElements().some(el => el.getText && el.getText.asString().includes('<<Name>>'))) stillHasPlaceholder = true;
    });

    presentation.saveAndClose();
    folder.createFile(copy.getAs('application/pdf')).setName(`Invite - ${guestName} (${typeLabel}).pdf`);
    copy.setTrashed(true);
    count++;

    if (stillHasPlaceholder) console.warn(`⚠️ Could not find <<Name>> in ${typeLabel} template for ${guestName}. Check your Google Slide!`);
  };

  if (invitedTo.includes('white')) createPdf(TEMPLATE_WHITE, 'White Wedding');
  if (invitedTo.includes('tm') || invitedTo.includes('traditional')) createPdf(TEMPLATE_TM, 'TM');

  if (count > 0) {
    sheet.getRange(activeRow, 13).setValue('Generated');
    SpreadsheetApp.getUi().alert(`Successfully generated ${count} invite(s) for ${guestName}!`);
  } else {
    SpreadsheetApp.getUi().alert(`Could not determine which invite to generate. Check the "Invited to" column.`);
  }
}

function generateThankYous() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const giftsSheet = ss.getSheetByName('Gifts Received');
  const cashSheet = ss.getSheetByName('Cash Contributions');
  let count = 0;

  const processSheet = (sheet, isCash) => {
    if (!sheet) return;
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;

    const data = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
    data.forEach((row, i) => {
      const name = String(row[0]).trim();
      const item = String(row[1]).trim();
      const thanked = row[2];
      const phone = String(row[4]).replace(/\D/g, '');
      const email = String(row[5]).trim();
      const method = String(row[6]).toLowerCase().trim();
      const currentStatus = String(row[7]).trim();

      if (name && !thanked && method && !currentStatus) {
        const giftMention = isCash ? `generous contribution of ₦${item}` : `thoughtful gift of ${item}`;
        const message = `Dear ${name},\n\nThank you from the bottom of our hearts for your ${giftMention}. Your kindness and generosity have truly touched us as we begin this new chapter of our lives together.\n\nYour warm wishes mean so much to us, and we are incredibly grateful for your love and support.\n\nWith love and gratitude,\nMmedara & Ikedinachi`;

        if (method.includes('email') && email) {
          GmailApp.createDraft(email, `Thank you from Mmedara & Ikedinachi!`, message);
          sheet.getRange(i + 2, 8).setValue('DRAFT CREATED');
          count++;
        } else if (method.includes('whatsapp') && phone) {
          const intlPhone = phone.startsWith('0') ? '234' + phone.slice(1) : phone;
          const waLink = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
          sheet.getRange(i + 2, 8).setValue(waLink);
          count++;
        }
      }
    });
  };

  processSheet(giftsSheet, false);
  processSheet(cashSheet, true);
  SpreadsheetApp.getUi().alert(`Generated ${count} Thank Yous!\n\nCheck your Gmail Drafts for emails, and Column H for WhatsApp links.`);
}

function sendVendorThankYous() {
  const ss = SpreadsheetApp.getActive();
  const metaSheet = ss.getSheetByName('_app_meta');
  const coupleNames = String((metaSheet.getRange(2, 1, 10, 2).getValues().find(r => r[0] === 'couple_names') || [])[1] || 'The Couple');

  const sheetName = 'Wedding Vendor Sourcing';
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    SpreadsheetApp.getUi().alert('Error: Could not find the Wedding Vendor Sourcing sheet.');
    return;
  }

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const nameCol = headers.findIndex(h => /Wedding Vendor\/Company|Name\/Company|Vendor|Vendor\/Company/i.test(h));
  const stageCol = headers.findIndex(h => /Stage of Communication|Stage/i.test(h));
  const emailCol = headers.findIndex(h => /^Email$/i.test(h));
  const phoneCol = headers.findIndex(h => /Phone number|Phone numbers/i.test(h));
  const methodCol = headers.findIndex(h => /Thank You Method/i.test(h));
  const thankedCol = headers.findIndex(h => /Vendor Thanked/i.test(h));

  if (nameCol === -1 || stageCol === -1 || phoneCol === -1 || thankedCol === -1) {
    SpreadsheetApp.getUi().alert('Error: Missing a required column (Name, Stage, Phone, or Vendor Thanked).');
    return;
  }

  const data = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  let emailsSent = 0;
  let waLinks = 0;

  data.forEach((row, index) => {
    const name = String(row[nameCol]).trim();
    const stage = String(row[stageCol]).trim();
    const email = emailCol > -1 ? String(row[emailCol]).trim() : '';
    const phone = phoneCol > -1 ? String(row[phoneCol]).replace(/\D/g, '') : '';
    const method = methodCol > -1 ? String(row[methodCol]).toLowerCase().trim() : '';
    const alreadyThanked = String(row[thankedCol]).trim();

    const isChosen = stage && !stage.startsWith('Cut') && !['', 'Inquiries Made', 'Call Scheduled', 'Quote Received', 'Waiting on Final Proposal', 'Waiting for reply'].includes(stage);

    if (isChosen && alreadyThanked === '') {
      const message = `Dear ${name},\n\nWe are writing to say a massive thank you for being a part of our wedding.\n\nYour work on the day was absolutely incredible, and we are so grateful for the effort, time, and care you put into making our event special.\n\nThank you for helping us create memories we will cherish forever.\n\nWith love and gratitude,\n${coupleNames}`;

      if (method === 'whatsapp' || (!method && phone && !email)) {
        if (phone) {
          const intlPhone = phone.startsWith('0') ? '234' + phone.slice(1) : phone;
          const waLink = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
          sheet.getRange(index + 2, thankedCol + 1).setValue(waLink);
          waLinks++;
        }
      } else if (method === 'email' || (!method && email)) {
        if (email && email.includes('@')) {
          const body = `<div style="font-family: Arial, sans-serif; max-width: 600px; color: #333;">
            <h2 style="color: #c9973f;">Dear ${name},</h2>
            <p>We are writing to say a massive thank you for being a part of our wedding.</p>
            <p>Your work on the day was absolutely incredible, and we are so grateful for the effort, time, and care you put into making our event special.</p>
            <p>Thank you for helping us create memories we will cherish forever.</p>
            <br>
            <p>With love and gratitude,</p>
            <p><b>${coupleNames}</b></p>
          </div>`;
          MailApp.sendEmail({ to: email, subject: `Thank you from ${coupleNames}!`, htmlBody: body });
          sheet.getRange(index + 2, thankedCol + 1).setValue('Sent');
          emailsSent++;
        }
      }
    }
  });

  SpreadsheetApp.getUi().alert(`Vendor Thank Yous Complete!\n\nSent ${emailsSent} emails.\n\nGenerated ${waLinks} WhatsApp links.`);
}

function sendCountdownReminders() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const metaSheet = ss.getSheetByName('_app_meta');
  const planSheet = ss.getSheetByName('Planning Schedule');
  const cashSheet = ss.getSheetByName('Cash Contributions');

  if (!metaSheet || !planSheet) return;

  const meta = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 2).getValues();
  const getMeta = (key) => { const r = meta.find(x => x[0] === key); return r ? String(r[1]).trim() : ''; };

  const weddingDateStr = getMeta('wedding_date');
  const rawEmails = getMeta('contact_email');
  const coupleEmails = rawEmails.split(',').map(e => e.trim()).filter(e => e).join(',');
  const coupleName = getMeta('couple_names') || 'Couple';

  const baseSavings = Number(getMeta('savings')) || 0;
  const savingsGoal = Number(getMeta('savings_goal')) || 30000000;

  // Fix 1: prefer Converted Naira, fall back to Amount, lookup by header
  let cashTotal = 0;
  if (cashSheet && cashSheet.getLastRow() > 1) {
    const cashLastCol = cashSheet.getLastColumn();
    const cashHeaders = cashSheet.getRange(1, 1, 1, cashLastCol).getValues()[0];
    const convertedIdx = cashHeaders.findIndex(h =>
      String(h).toLowerCase().trim() === 'converted naira'
    );
    const amountIdx = cashHeaders.findIndex(h =>
      String(h).toLowerCase().trim() === 'amount'
    );
    const cashData = cashSheet
      .getRange(2, 1, cashSheet.getLastRow() - 1, cashLastCol)
      .getValues();
    cashTotal = cashData.reduce((sum, r) => {
      if (convertedIdx > -1 && r[convertedIdx] !== '' && r[convertedIdx] != null) {
        return sum + (Number(r[convertedIdx]) || 0);
      }
      if (amountIdx > -1) {
        return sum + (Number(r[amountIdx]) || 0);
      }
      return sum;
    }, 0);
  }
  const totalSaved = baseSavings + cashTotal;

  if (!weddingDateStr || !coupleEmails) return;

  const today = new Date(); today.setHours(0,0,0,0);
  const daysLeft = Math.ceil((new Date(weddingDateStr) - today) / 86400000);
  const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30));
  if (daysLeft < 0) return;

  const monthlySavingsNeeded = Math.ceil(Math.max(0, savingsGoal - totalSaved) / monthsLeft);

  let taskHtml = '';
  const upcoming = [];
  const overdue = [];

  // Fix 2: lookup Planning Schedule columns by header name
  const planLastRow = planSheet.getLastRow();
  if (planLastRow > 1) {
    const planLastCol = planSheet.getLastColumn();
    const planHeaders = planSheet.getRange(1, 1, 1, planLastCol).getValues()[0];
    const findCol = (patterns) => planHeaders.findIndex(h => {
      const s = String(h).toLowerCase().trim();
      return patterns.some(p => p.test(s));
    });
    const doneIdx = findCol([/^done$/, /^complete[d]?$/, /^✓$/, /^status$/]);
    const taskIdx = findCol([/^(task|activity|item|name)$/]);
    const dueIdx  = findCol([/^(due|due date|deadline|date)$/]);

    if (doneIdx === -1 || taskIdx === -1 || dueIdx === -1) {
      console.warn('sendCountdownReminders: could not identify Planning Schedule columns (Done, Task, Due Date).');
    } else {
      const planData = planSheet
        .getRange(2, 1, planLastRow - 1, planLastCol)
        .getValues();

      planData.forEach(row => {
        const isDone =
          row[doneIdx] === true ||
          String(row[doneIdx]).toUpperCase() === 'TRUE' ||
          String(row[doneIdx]).toUpperCase() === 'DONE';
        const taskName = String(row[taskIdx]).trim();
        const dueDateStr = row[dueIdx];

        if (isDone || !taskName) return;
        if (taskName === taskName.toUpperCase() && /[A-Z]/.test(taskName)) return;

        if (dueDateStr) {
          const dueDate = new Date(dueDateStr);
          if (isNaN(dueDate.getTime())) return;
          dueDate.setHours(0, 0, 0, 0);
          const days = Math.round((dueDate - today) / 86400000);
          if (days < 0) overdue.push({ name: taskName, days: Math.abs(days) });
          else if (days <= 30) upcoming.push({ name: taskName, days: days });
        }
      });
    }
  }

  if (overdue.length) {
    taskHtml += `<h3 style="color:#c04848;">🚨 Overdue</h3><ul>`;
    overdue.slice(0, 5).forEach(t => taskHtml += `<li><b>${t.name}</b> (${t.days}d ago)</li>`);
    taskHtml += `</ul>`;
  }
  if (upcoming.length) {
    taskHtml += `<h3 style="color:#c9973f;">⏳ Due Soon</h3><ul>`;
    upcoming.slice(0, 5).forEach(t => taskHtml += `<li><b>${t.name}</b> (in ${t.days}d)</li>`);
    taskHtml += `</ul>`;
  }

  const body = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; color: #333;">
      <h2>Hi ${coupleName},</h2>
      <p>You are <b>${monthsLeft} months</b> away! Here is your monthly check-in.</p>

      <div style="background: #fbf4e3; padding: 15px; border-radius: 8px; border-left: 4px solid #c9973f;">
        <h3 style="margin-top:0; color:#c9973f;">💰 Financial Goal</h3>
        <p>You have saved <b>₦${totalSaved.toLocaleString()}</b> out of your ₦${(savingsGoal/1000000)}M goal.</p>
        <p>To hit the target, save roughly <b>₦${monthlySavingsNeeded.toLocaleString()}</b> every month.</p>
      </div>

      <h3>📋 Action Items</h3>
      ${taskHtml || '<p>No urgent tasks! Enjoy the break.</p>'}
      <p>Open your <a href="https://mmedarau.github.io/wedding-planner/">Wedding App</a> to update.</p>
    </div>
  `;

  if (upcoming.length > 0 || overdue.length > 0 || today.getDate() === 1) {
    MailApp.sendEmail({
      to: coupleEmails,
      subject: `Wedding Update: ${monthsLeft} months to go!`,
      htmlBody: body
    });
  }
}

function sendPaymentReminders() {
  const ss = SpreadsheetApp.getActive();
  const flat = ss.getSheetByName('budget_flat');
  const meta = ss.getSheetByName('_app_meta').getRange(2, 1, 10, 2).getValues();
  const email = String((meta.find(r => r[0] === 'contact_email') || [])[1] || '');
  if (!email || !flat) return;

  const today = new Date(); today.setHours(0,0,0,0);
  const data = flat.getRange(2, 1, flat.getLastRow() - 1, 8).getValues();

  let dueSoon = [];
  data.forEach(row => {
    const item = row[2];
    const nextDate = row[7];
    if (nextDate && item) {
      const d = new Date(nextDate);
      const days = Math.round((d - today) / 86400000);
      if (days >= 0 && days <= 7) {
        dueSoon.push(`- <b>${item}</b> (Due in ${days} days)`);
      }
    }
  });

  if (dueSoon.length > 0) {
    MailApp.sendEmail({
      to: email,
      subject: `⚠️ Upcoming Wedding Deposits`,
      htmlBody: `<p>You have deposits due in the next 7 days:</p><ul>${dueSoon.join('')}</ul>`
    });
  }
}

// Fix 3: multi-event ICS with escaped LOCATION and photoshoot venue
function generateICS() {
  const ss = SpreadsheetApp.getActive();
  const metaSheet = ss.getSheetByName('_app_meta');
  const metaData = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 2).getValues();
  const getMeta = (key) => String((metaData.find(r => r[0] === key) || [])[1] || '');

  const escapeIcs = (s) => String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');

  const toIcsDate = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0].replace(/-/g, '');
  };

  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const couple = getMeta('couple_names') || 'Our';

  const events = [];

  const addEvent = (uid, summary, dateStr, location, description) => {
    const d = toIcsDate(dateStr);
    if (!d) return;
    events.push([
      'BEGIN:VEVENT',
      'UID:' + uid + '@weddingplanner',
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + d,
      'DTEND;VALUE=DATE:' + d,
      'SUMMARY:' + escapeIcs(summary),
      'LOCATION:' + escapeIcs(location || ''),
      'DESCRIPTION:' + escapeIcs(description || ''),
      'END:VEVENT'
    ].join('\r\n'));
  };

  addEvent(
    'photoshoot',
    'Pre-wedding Photoshoot',
    getMeta('pre_wedding_shoot_1_date'),
    getMeta('photoshoot_venue'),
    'Pre-wedding shoot at ' + (getMeta('photoshoot_venue') || 'TBC')
  );

  addEvent(
    'tm',
    'Traditional Marriage',
    getMeta('tm_date'),
    getMeta('tm_venue_name'),
    'Traditional Marriage ceremony'
  );

  addEvent(
    'wedding',
    couple + ' — Church Wedding',
    getMeta('wedding_date'),
    getMeta('wedding_venue_name'),
    'Church Wedding'
  );

  addEvent(
    'reception',
    'Reception',
    getMeta('reception_date'),
    getMeta('reception_venue_name'),
    'Wedding Reception'
  );

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wedding Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR'
  ].join('\r\n');

  return ContentService.createTextOutput(ics)
    .setMimeType(ContentService.MimeType.TEXT)
    .downloadAsFile('Wedding.ics');
}

// Fix 5: broadcastDayOf — correct Time vs Activity columns, optional Location
function broadcastDayOf() {
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheetByName('Day-Of Timeline');
  const metaSheet = ss.getSheetByName('_app_meta');
  if (!metaSheet) return { error: 'meta sheet not found' };

  const metaData = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 2).getValues();
  const email = String((metaData.find(r => r[0] === 'contact_email') || [])[1] || '');
  if (!email || !sheet) return { error: 'No email configured' };

  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const findCol = (patterns) => headers.findIndex(h => {
    const s = String(h).toLowerCase().trim();
    return patterns.some(p => p.test(s));
  });

  const doneIdx     = findCol([/^done$/]);
  const activityIdx = findCol([/^activity$/]);
  const timeIdx     = findCol([/^time$/]);
  const locationIdx = findCol([/^location$/]);

  if (activityIdx === -1) {
    return { error: 'Day-Of Timeline missing Activity column' };
  }

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { ok: true };

  const data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  let html = '<h2>Day-Of Schedule</h2>' +
    '<table border="1" cellpadding="8" style="border-collapse: collapse; font-family: Arial, sans-serif;">' +
    '<tr style="background:#fbf4e3;"><th>Time</th><th>Activity</th>' +
    (locationIdx > -1 ? '<th>Location</th>' : '') + '</tr>';

  let rowCount = 0;
  data.forEach(row => {
    const activity = String(row[activityIdx] || '').trim();
    if (!activity) return;

    const rawTime = timeIdx > -1 ? row[timeIdx] : '';
    let timeStr = 'TBD';
    if (rawTime) {
      if (rawTime instanceof Date && !isNaN(rawTime.getTime())) {
        timeStr = Utilities.formatDate(rawTime, 'Africa/Lagos', 'h:mm a');
      } else {
        timeStr = String(rawTime).trim();
      }
    }

    html += `<tr><td><b>${timeStr}</b></td><td>${activity}</td>`;
    if (locationIdx > -1) {
      html += `<td>${String(row[locationIdx] || '').trim()}</td>`;
    }
    html += '</tr>';
    rowCount++;
  });

  html += '</table>';
  if (rowCount === 0) {
    html += '<p><i>No activities found in the Day-Of Timeline sheet.</i></p>';
  }

  MailApp.sendEmail({
    to: email,
    subject: '⏱️ Day-Of Schedule',
    htmlBody: html
  });

  return { ok: true };
}

// Fix 7: syncVendorToTeam — don't clobber a manually-entered Team contact
function syncVendorToTeam(sheetName, data) {
  if (!/Vendor Sourcing$/i.test(sheetName)) return;

  const stage = data['Stage of Communication'] || data['Stage'] || '';
  const name  = data['Wedding Vendor/Company'] || data['Name/Company'] || data['Vendor'] || data['Vendor/Company'] || '';
  const type  = data['Type'] || data['Food items'] || '';
  const phone = data['Phone number'] || data['Phone numbers'] || '';

  if (!name || !type) return;

  const ss = SpreadsheetApp.getActive();
  const teamSheet = ss.getSheetByName('Team');
  if (!teamSheet) return;

  const isChosen = stage && !stage.startsWith('Cut') &&
    !['', 'Inquiries Made', 'Call Scheduled', 'Quote Received',
      'Waiting on Final Proposal', 'Waiting for reply'].includes(stage);
  const isCut = stage && stage.startsWith('Cut');

  const lastRow = teamSheet.getLastRow();
  if (lastRow < 2) {
    if (isChosen) teamSheet.appendRow([type, '', name, phone]);
    return;
  }

  const teamData = teamSheet.getRange(2, 1, lastRow - 1, 4).getValues();
  let existingRowIndex = -1;
  let existingContact = '';

  for (let i = 0; i < teamData.length; i++) {
    if (String(teamData[i][0]).trim().toLowerCase() === type.toLowerCase()) {
      existingRowIndex = i + 2;
      existingContact = String(teamData[i][2] || '').trim();
      break;
    }
  }

  if (isChosen) {
    if (existingRowIndex > -1) {
      if (existingContact && existingContact.toLowerCase() === name.toLowerCase()) {
        teamSheet.getRange(existingRowIndex, 3).setValue(name);
        teamSheet.getRange(existingRowIndex, 4).setValue(phone);
      } else if (existingContact) {
        console.log(
          `Vendor sync skipped: Team role "${type}" already assigned to "${existingContact}", ` +
          `not overwriting with "${name}". Update the Team sheet manually if this is wrong.`
        );
      } else {
        teamSheet.getRange(existingRowIndex, 3).setValue(name);
        teamSheet.getRange(existingRowIndex, 4).setValue(phone);
      }
    } else {
      teamSheet.appendRow([type, '', name, phone]);
    }
  } else if (isCut && existingRowIndex > -1) {
    if (existingContact && existingContact.toLowerCase() === name.toLowerCase()) {
      teamSheet.deleteRow(existingRowIndex);
    }
  }
}

function sendPrivateVows() {
  const ss = SpreadsheetApp.getActive();
  const metaSheet = ss.getSheetByName('_app_meta');
  const vowsSheet = ss.getSheetByName('Private_Vows');
  if (!metaSheet || !vowsSheet) return;

  // 🚨 TEST MODE: Change this to true to test the email right now.
  const TEST_MODE = false;

  const metaData = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 2).getValues();
  const weddingDateStr = (metaData.find(r => r[0] === 'wedding_date') || [])[1];
  if (!weddingDateStr) return;

  const weddingDate = new Date(weddingDateStr);
  const today = new Date();

  const wDate = weddingDate.toISOString().split('T')[0];
  const tDate = today.toISOString().split('T')[0];

  if (!TEST_MODE) {
    if (wDate !== tDate) return;
    if (today.getHours() < 12) return;
  }

  const lastRow = vowsSheet.getLastRow();
  if (lastRow < 2) return;

  const vows = vowsSheet.getRange(2, 1, lastRow - 1, 7).getValues();

  vows.forEach((vow, index) => {
    const sender = vow[0];
    const recipient = vow[1];
    const message = vow[2];
    const pdfId = vow[3];
    const audioId = vow[4];
    const status = vow[5];
    const type = vow[6];

    if (type === 'Morning') return;
    if (status === 'Sent' || !recipient || !message) return;

    let attachments = [];

    if (pdfId) {
      try {
        const file = DriveApp.getFileById(pdfId);
        attachments.push(file.getBlob());
      } catch (err) {
        console.error('Could not find PDF with ID: ' + pdfId);
      }
    }

    if (audioId) {
      try {
        const file = DriveApp.getFileById(audioId);
        attachments.push(file.getBlob());
      } catch (err) {
        console.error('Could not find Audio with ID: ' + audioId);
      }
    }

    MailApp.sendEmail({
      to: recipient,
      subject: `For your eyes (and ears) only 💌`,
      htmlBody: `<div style="font-family: 'Georgia', serif; font-size: 18px; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 30px; background-color: #faf9f7; border-radius: 10px; border: 1px solid #e8e4e0;">
        <p>${message.replace(/\n/g, '<br>')}</p>
      </div>`,
      attachments: attachments
    });

    vowsSheet.getRange(index + 2, 6).setValue('Sent');
  });
}

function sendMorningMessage() {
  const ss = SpreadsheetApp.getActive();
  const metaSheet = ss.getSheetByName('_app_meta');
  const vowsSheet = ss.getSheetByName('Private_Vows');
  if (!metaSheet || !vowsSheet) return;

  const TEST_MODE = false;

  const metaData = metaSheet.getRange(2, 1, metaSheet.getLastRow() - 1, 2).getValues();
  const weddingDateStr = (metaData.find(r => r[0] === 'wedding_date') || [])[1];
  if (!weddingDateStr) return;

  const weddingDate = new Date(weddingDateStr);
  const today = new Date();

  const wDate = weddingDate.toISOString().split('T')[0];
  const tDate = today.toISOString().split('T')[0];

  if (!TEST_MODE) {
    if (wDate !== tDate) return;
    if (today.getHours() < 5 || today.getHours() >= 8) return;
  }

  const lastRow = vowsSheet.getLastRow();
  if (lastRow < 2) return;

  const vows = vowsSheet.getRange(2, 1, lastRow - 1, 7).getValues();

  vows.forEach((vow, index) => {
    const sender = vow[0];
    const recipient = vow[1];
    const message = vow[2];
    const pdfId = vow[3];
    const audioId = vow[4];
    const status = vow[5];
    const type = vow[6];

    if (type !== 'Morning' || status === 'Sent' || !recipient || !message) return;

    let attachments = [];

    if (pdfId) {
      try {
        const file = DriveApp.getFileById(pdfId);
        attachments.push(file.getBlob());
      } catch (err) {
        console.error('Could not find PDF with ID: ' + pdfId);
      }
    }

    if (audioId) {
      try {
        const file = DriveApp.getFileById(audioId);
        attachments.push(file.getBlob());
      } catch (err) {
        console.error('Could not find Audio with ID: ' + audioId);
      }
    }

    MailApp.sendEmail({
      to: recipient,
      subject: `For my husband, on our wedding morning 💛`,
      htmlBody: `<div style="font-family: 'Georgia', serif; font-size: 18px; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 30px; background-color: #faf9f7; border-radius: 10px; border: 1px solid #e8e4e0;">
        <p>${message.replace(/\n/g, '<br>')}</p>
      </div>`,
      attachments: attachments
    });

    vowsSheet.getRange(index + 2, 6).setValue('Sent');
  });
}

function syncNewHomeDone(flatSheet, flatRow, doneValue) {
  const ss = SpreadsheetApp.getActive();
  const src = ss.getSheetByName('New Home');
  if (!src) return;
  if (!flatRow || flatRow < 2) return;

  const rowData = flatSheet.getRange(flatRow, 1, 1, 10).getValues()[0];
  const srcRow = Number(rowData[9]);
  if (!srcRow || srcRow < 1) return;

  src.getRange(srcRow, 1).setValue(doneValue === true);
}

function createNewNewHomeRow(flatSheet, flatRowIndex, data) {
  const ss = SpreadsheetApp.getActive();
  const src = ss.getSheetByName('New Home');
  if (!src) return;

  const sectionName = data.section || '';
  const itemName    = data.item || '';
  const priority    = data.priority || '';
  const budgeted    = data.budgeted || '';
  const actual      = data.actual || '';
  const deposit     = data.deposit || '';
  const notes       = data.notes || '';

  // Find the last row of the target phase
  let insertAt = src.getLastRow() + 1;
  if (sectionName) {
    const lastRow = src.getLastRow();
    const colB = src.getRange(1, 2, lastRow, 1).getValues().map(r => String(r[0] || '').trim());
    let inSection = false;
    for (let i = 0; i < colB.length; i++) {
      const val = colB[i];
      if (val === sectionName) { inSection = true; continue; }
      if (inSection) {
        const colAVal = String(src.getRange(i + 1, 1).getValue() || '').trim();
        const isNextPhase = /^PHASE\s+\d+/i.test(val);
        const isSubtotal = /^SUB-?TOTAL|^GRAND TOTAL|^TOTAL\s*\(/i.test(colAVal);
        if (isNextPhase || isSubtotal) {
          insertAt = i + 1;
          break;
        }
      }
    }
  }

  try {
    src.insertRowBefore(insertAt);
    // Columns: A Done | B item | C Priority | D Budgeted | E Actual | F Deposit | G Outstanding | H Notes | I (unused)
    src.getRange(insertAt, 1, 1, 8).setValues([[
      false, itemName, priority, budgeted, actual, deposit, '', notes
    ]]);
    // Sync source_row back into flat
    flatSheet.getRange(flatRowIndex, 10).setValue(insertAt);
    // Assign an id if missing
    if (!data.id) {
      const newId = 'nh' + String(flatRowIndex).padStart(4, '0');
      flatSheet.getRange(flatRowIndex, 1).setValue(newId);
    }
  } catch (err) {
    console.error('createNewNewHomeRow failed:', err);
  }
}


function syncNewHomeDelete(flatSheet, flatRow) {
  const ss = SpreadsheetApp.getActive();
  const src = ss.getSheetByName('New Home');
  if (!src) return;
  if (!flatRow || flatRow < 2) return;

  const rowData = flatSheet.getRange(flatRow, 1, 1, 10).getValues()[0];
  const srcRow = Number(rowData[9]);
  if (!srcRow || srcRow < 1) return;

  try {
    src.deleteRow(srcRow);
  } catch (err) {
    console.error('syncNewHomeDelete failed:', err);
  }
}

function logCheckin(action, guestName, delta, usherId) {
  const ss = SpreadsheetApp.getActive();
  let log = ss.getSheetByName('Check-in Log');
  if (!log) {
    log = ss.insertSheet('Check-in Log');
    log.getRange(1, 1, 1, 5).setValues([['Timestamp', 'Action', 'Guest / Group', 'Delta', 'Usher']]);
    log.setFrozenRows(1);
  }
  log.appendRow([
    new Date(),
    action,
    guestName || '',
    delta || '',
    usherId || ''
  ]);
}

function syncBudgetDelete(flatSheet, flatRow) {
  const ss = SpreadsheetApp.getActive();
  const src = ss.getSheetByName('Budget');
  if (!src) return;
  if (!flatRow || flatRow < 2) return;

  // Read budget_row from column J (index 9) BEFORE anything is deleted
  const rowData = flatSheet.getRange(flatRow, 1, 1, 10).getValues()[0];
  const budgetRow = Number(rowData[9]);
  if (!budgetRow || budgetRow < 1) return;

  // Delete the corresponding row in the source Budget sheet
  try {
    src.deleteRow(budgetRow);
  } catch (err) {
    console.error('syncBudgetDelete source delete failed:', err);
    return;
  }

  // NOTE: do NOT rebuild budget_flat here — apiDelete will delete the
  // flat row itself right after this returns. The next flattener run
  // (weekly or manual) will fix budget_row values. Until then, the
  // remaining flat rows still have valid budget_row values (they only
  // shifted by 1, but we'll rebuild before the next edit).

  // Actually — we DO need to rebuild, because budget_row values are now
  // stale (everything below budgetRow shifted up by 1). But the flat
  // row for the deleted item is still there. So we need to:
  //   1. Have apiDelete delete the flat row first
  //   2. Then rebuild the flat sheet from source
  //
  // See apiDelete below for the correct ordering.
}