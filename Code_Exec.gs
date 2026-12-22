// ============================================================================
// MAGB EXECUTIVE PORTAL — APPS SCRIPT HOST & SYNC BACKEND (Code_Exec.gs)
// Version: v2.0.0 (Matches MAGB Executive Portal v2.0.0)
// Deploy in david@maghostbusters.com's Apps Script project alongside exec_app.html
// Deployment settings: Execute as: Me | Who has access: Anyone within maghostbusters.com (or Anyone with Google account; script enforces EXEC_ALLOWED_EMAILS below)
// ============================================================================

var APP_VERSION = 'v2.0.0';
var SHEET_ID = '1Avfu8Q1AS4tN1CSrKhtCjfAcOMXn9KiDTQZzGblkgks';
var USAGE_REPORT_EMAIL = 'david@maghostbusters.com';

// Google Cloud OAuth 2.0 Web Client ID (for GitHub Pages Google Sign-In)
// Add your GitHub Pages origin (e.g. https://yourusername.github.io) to Authorized JavaScript origins in Google Cloud Console:
var GOOGLE_OAUTH_CLIENT_ID = '255247102438-n55cva4lpf0stisui8nts23dun6h5jj6.apps.googleusercontent.com';

// Any user with this Google Workspace domain can access the Executive Portal (non-Finance tabs):
var ALLOW_WORKSPACE_DOMAIN = 'maghostbusters.com';

// Extra individual emails allowed (e.g., before a @maghostbusters.com Workspace account is created):
var EXEC_ALLOWED_EMAILS = [
  'david@maghostbusters.com',
  'josh@maghostbusters.com',
  'davem@maghostbusters.com'
];

// Only emails listed here can access App Settings & Backend Admin controls (API keys, Sync, Firebase, Triggers, App Config):
var ADMIN_EMAILS = [
  'david@maghostbusters.com'
];

// Only emails listed here can access Finance tabs (Expenses, Bank Deposits, Donations, Dues, Invoices, Disbursements, Charities, Budgets):
var TREASURER_EMAILS = [
  'david@maghostbusters.com',
  'josh@maghostbusters.com',
  'davem@maghostbusters.com'
];

var EXEC_SESSIONS_PROP_KEY = 'EXEC_SESSIONS_JSON';
var EXEC_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function getExecSessions_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(EXEC_SESSIONS_PROP_KEY);
    var parsed = raw ? JSON.parse(raw) : {};
    var now = Date.now();
    var cleaned = {};
    Object.keys(parsed || {}).forEach(function(k) {
      var s = parsed[k];
      if (s && s.email && s.createdAt && (now - Number(s.createdAt)) < EXEC_SESSION_TTL_MS) {
        cleaned[k] = s;
      }
    });
    return cleaned;
  } catch (e) {
    return {};
  }
}

function saveExecSessions_(sessions) {
  try {
    PropertiesService.getScriptProperties().setProperty(EXEC_SESSIONS_PROP_KEY, JSON.stringify(sessions || {}));
  } catch (e) {}
}

function createExecSession_(email) {
  var tok = 'execsess_' + Utilities.getUuid() + '-' + Date.now().toString(36);
  var now = Date.now();
  var sessions = getExecSessions_();
  sessions[tok] = { email: String(email || '').trim().toLowerCase(), createdAt: now };
  saveExecSessions_(sessions);
  return { token: tok, expiresAt: now + EXEC_SESSION_TTL_MS };
}

function revokeExecSession_(tok) {
  var t = String(tok || '').trim();
  if (!t || t.indexOf('execsess_') !== 0) return;
  var sessions = getExecSessions_();
  if (sessions[t]) {
    delete sessions[t];
    saveExecSessions_(sessions);
  }
}

function verifyExecSessionToken_(tok) {
  var t = String(tok || '').trim();
  if (!t || t.indexOf('execsess_') !== 0) return '';
  var sessions = getExecSessions_();
  var s = sessions[t];
  if (!s || !s.email) return '';
  return String(s.email).trim().toLowerCase();
}

function verifyGoogleIdToken_(idToken) {
  if (!idToken) return '';
  var rawTok = String(idToken).trim();
  if (rawTok.indexOf('execsess_') === 0) return verifyExecSessionToken_(rawTok);
  try {
    var resp = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(rawTok), {
      muteHttpExceptions: true
    });
    if (resp.getResponseCode() !== 200) return '';
    var info = JSON.parse(resp.getContentText() || '{}');
    if (String(info.email_verified) !== 'true') return '';
    if (GOOGLE_OAUTH_CLIENT_ID && String(info.aud || '') !== GOOGLE_OAUTH_CLIENT_ID) return '';
    return String(info.email || '').trim().toLowerCase();
  } catch (e) {
    return '';
  }
}

function getAuthInfo_(idToken) {
  var email = verifyGoogleIdToken_(idToken) || (Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  var allowedList = EXEC_ALLOWED_EMAILS.map(function(x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
  var adminList = ADMIN_EMAILS.map(function(x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
  var treasList = TREASURER_EMAILS.map(function(x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
  var domainOk = ALLOW_WORKSPACE_DOMAIN && email && email.endsWith('@' + ALLOW_WORKSPACE_DOMAIN.toLowerCase());
  var isAllowed = !!(email && (domainOk || allowedList.indexOf(email) !== -1));
  var isAdmin = !!(isAllowed && adminList.indexOf(email) !== -1);
  var isTreasurer = !!(isAllowed && (isAdmin || treasList.indexOf(email) !== -1));
  return {
    email: email,
    allowed: isAllowed,
    isAdmin: isAdmin,
    role: isTreasurer ? 'treasurer' : 'exec'
  };
}

var EXEC_CACHE_TTL_SEC = 1800;
var EXEC_CACHE_CHUNK_SIZE = 90000;

function getExecCacheJson_(key) {
  try {
    var cache = CacheService.getScriptCache();
    var metaRaw = cache.get(key + ':meta');
    if (!metaRaw) return null;
    var count = parseInt(metaRaw, 10);
    if (!count || count < 1) return null;
    var keys = [];
    for (var i = 0; i < count; i++) keys.push(key + ':' + i);
    var parts = cache.getAll(keys);
    var joined = '';
    for (var j = 0; j < count; j++) {
      if (parts[key + ':' + j] === undefined || parts[key + ':' + j] === null) return null;
      joined += parts[key + ':' + j];
    }
    return JSON.parse(joined);
  } catch (e) {
    return null;
  }
}

function putExecCacheJson_(key, obj, ttlSec) {
  try {
    var raw = JSON.stringify(obj);
    var count = Math.ceil(raw.length / EXEC_CACHE_CHUNK_SIZE) || 1;
    if (count > 12) return;
    var map = {};
    map[key + ':meta'] = String(count);
    for (var i = 0; i < count; i++) {
      map[key + ':' + i] = raw.slice(i * EXEC_CACHE_CHUNK_SIZE, (i + 1) * EXEC_CACHE_CHUNK_SIZE);
    }
    CacheService.getScriptCache().putAll(map, ttlSec || EXEC_CACHE_TTL_SEC);
  } catch (e) {}
}

function invalidateExecCache_() {
  try {
    var keys = [];
    ['treasurer', 'exec'].forEach(function(r) {
      var base = 'magb_exec_payload_v1_' + r;
      keys.push(base + ':meta');
      for (var i = 0; i < 12; i++) keys.push(base + ':' + i);
    });
    CacheService.getScriptCache().removeAll(keys);
  } catch (e) {}
}

function doGet(e) {
  // One-click email Approve / Reject handler (secured by per-submission UUID Action Token)
  if (e && e.parameter && e.parameter.action === 'reviewPending' && e.parameter.id && e.parameter.token) {
    var ssRev = SpreadsheetApp.openById(SHEET_ID);
    var resRev = reviewPendingSubmission_(ssRev, String(e.parameter.id).trim(), String(e.parameter.decision || '').trim().toLowerCase(), 'david@maghostbusters.com (Email)', String(e.parameter.token).trim());
    var isOk = !!resRev.ok;
    var badgeColor = !isOk ? '#f59e0b' : (resRev.decision === 'approve' ? '#84cc16' : '#ef4444');
    var heading = !isOk
      ? (resRev.alreadyReviewed ? ('Already ' + resRev.status) : 'Invalid or Expired Link')
      : (resRev.decision === 'approve' ? 'Approved & Applied!' : 'Submission Rejected');
    var detailMsg = !isOk
      ? (resRev.message || 'This submission could not be processed.')
      : (resRev.decision === 'approve'
          ? ('Applied ' + (resRev.type || 'update') + ' for ' + (resRev.target || '') + ' to the live Google Sheet.')
          : ('Rejected ' + (resRev.type || 'update') + ' for ' + (resRev.target || '') + '. No live data was changed.'));
    var revHtml = [
      '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>MAGB Approval — ' + heading + '</title>',
      '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#090d16;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;padding:24px;}',
      '.card{max-width:480px;width:100%;background:#0f172a;border:2px solid ' + badgeColor + ';padding:28px;box-shadow:6px 6px 0 #000;}',
      'h1{margin:0 0 10px;font-size:22px;color:' + badgeColor + ';}p{margin:8px 0;font-size:14px;line-height:1.5;color:#cbd5e1;}',
      '.meta{margin-top:16px;padding:12px;background:#020617;border:1px solid #334155;font-size:12px;color:#94a3b8;white-space:pre-line;}</style>',
      '</head><body><div class="card">',
      '<h1>' + heading + '</h1>',
      '<p>' + detailMsg + '</p>',
      (resRev.summary ? ('<div class="meta">' + String(resRev.summary).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</div>') : ''),
      '<p style="margin-top:18px;font-size:12px;color:#64748b;">You can close this tab now.</p>',
      '</div></body></html>'
    ].join('');
    return HtmlService.createHtmlOutput(revHtml)
      .setTitle('MAGB Approval — ' + heading)
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  var auth = getAuthInfo_(e && e.parameter ? e.parameter.idToken : '');

  // Optional JSON mode for local/testing fetch calls
  if (e && e.parameter && e.parameter.mode === 'json') {
    if (!auth.allowed) {
      return ContentService.createTextOutput(JSON.stringify({
        error: 'UNAUTHORIZED',
        email: auth.email || 'anonymous'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    if (e.parameter.action === 'signOut') {
      revokeExecSession_(e.parameter.idToken || '');
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var forceRefresh = !!(e && e.parameter && e.parameter.forceRefresh === '1');
    var payloadOut = buildExecPayload_(auth, forceRefresh);
    var incomingTok = String((e && e.parameter && e.parameter.idToken) || '').trim();
    if (incomingTok && incomingTok.indexOf('execsess_') !== 0) {
      var sess = createExecSession_(auth.email);
      payloadOut.sessionToken = sess.token;
      payloadOut.sessionExpiresAt = sess.expiresAt;
    }
    return ContentService.createTextOutput(JSON.stringify(payloadOut))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // HtmlService mode (recommended): Google authenticates the user before serving the app
  if (!auth.allowed) {
    var deniedHtml = [
      '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>MAGB Executive Portal — Access Denied</title>',
      '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif;padding:24px;}',
      '.card{max-width:460px;background:#0f172a;border:1px solid #334155;border-radius:16px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,.5);}',
      'h1{margin:0 0 8px;font-size:20px;color:#f87171;}p{margin:8px 0;font-size:14px;line-height:1.5;color:#cbd5e1;}code{background:#1e293b;padding:2px 6px;border-radius:6px;color:#a3e635;}</style>',
      '</head><body><div class="card">',
      '<h1>Access Denied</h1>',
      '<p>The <strong>Massachusetts Ghostbusters Executive Portal</strong> is restricted to authorized officers.</p>',
      '<p>Signed-in account: <code>' + (auth.email || 'Not detected / Signed out') + '</code></p>',
      '<p>Please switch to an authorized <code>@maghostbusters.com</code> account and reload this page.</p>',
      '</div></body></html>'
    ].join('');
    return HtmlService.createHtmlOutput(deniedHtml)
      .setTitle('MAGB Executive Portal — Access Denied')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  return HtmlService.createHtmlOutputFromFile('exec_app')
    .setTitle('MAGB Executive Operations Portal')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Called directly by exec_app.html via google.script.run
function getExecData(forceRefresh) {
  var auth = getAuthInfo_();
  if (!auth.allowed) {
    throw new Error('UNAUTHORIZED: ' + (auth.email || 'unknown'));
  }
  return buildExecPayload_(auth, !!forceRefresh);
}

// Called directly by exec_app.html via google.script.run
function execPostAction(data) {
  var auth = getAuthInfo_();
  if (!auth.allowed) {
    throw new Error('UNAUTHORIZED: ' + (auth.email || 'unknown'));
  }
  return handleExecMutation_(data, auth);
}

function readPendingUpdatesLive_(ss) {
  var sh = ss.getSheetByName('Pending Updates');
  if (!sh || sh.getLastRow() < 2) return [];
  var vals = sh.getDataRange().getValues();
  var h = vals[0].map(function(x) { return String(x || '').trim(); });
  return vals.slice(1).map(function(r, idx) {
    var obj = { _row: idx + 2 };
    var has = false;
    h.forEach(function(col, ci) {
      if (!col || col === 'Action Token') return;
      var v = r[ci] instanceof Date
        ? Utilities.formatDate(r[ci], 'America/New_York', 'yyyy-MM-dd')
        : String(r[ci] === null || r[ci] === undefined ? '' : r[ci]).trim();
      if (v) has = true;
      obj[col] = v;
    });
    return has ? obj : null;
  }).filter(Boolean).reverse();
}

function buildExecPayload_(auth, forceRefresh) {
  var role = auth.role;
  var cacheKey = 'magb_exec_payload_v1_' + role;
  if (!forceRefresh) {
    var cached = getExecCacheJson_(cacheKey);
    if (cached) {
      try {
        var ssLive = SpreadsheetApp.openById(SHEET_ID);
        cached.pendingUpdates = readPendingUpdatesLive_(ssLive);
      } catch (e) {}
      cached.userEmail = auth.email;
      cached.role = role;
      cached.isAdmin = !!auth.isAdmin;
      cached.fromCache = true;
      return cached;
    }
  }
  var ss = SpreadsheetApp.openById(SHEET_ID);

  function readTab(name, exclude) {
    var sh = ss.getSheetByName(name);
    if (!sh) return [];
    var vals = sh.getDataRange().getValues();
    if (!vals.length) return [];
    var h = vals[0].map(function(x) { return String(x || '').trim(); });
    return vals.slice(1).map(function(r, idx) {
      var obj = { _row: idx + 2 };
      var has = false;
      h.forEach(function(col, ci) {
        if (!col || (exclude && exclude.indexOf(col) !== -1)) return;
        var v = r[ci] instanceof Date
          ? Utilities.formatDate(r[ci], 'America/New_York', 'yyyy-MM-dd')
          : String(r[ci] === null || r[ci] === undefined ? '' : r[ci]).trim();
        if (v) has = true;
        obj[col] = v;
      });
      return has ? obj : null;
    }).filter(Boolean);
  }

  var payloadObj = {
    userEmail: auth.email,
    role: role,
    isAdmin: !!auth.isAdmin,
    financeSyncMeta: (function() {
      var hasGeminiKey = false;
      try { hasGeminiKey = !!PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY'); } catch (e) {}
      if (role !== 'treasurer') return { hasGeminiKey: hasGeminiKey };
      var sSh = ss.getSheetByName('Settings');
      var zSync = '';
      if (sSh) {
        var sv = sSh.getDataRange().getValues();
        for (var i = 1; i < sv.length; i++) {
          var k = String(sv[i][0] || '').trim().toLowerCase();
          if (k === 'last zeffy sync') zSync = String(sv[i][1] || '').trim();
        }
      }
      var trigActive = false;
      try {
        var trigs = ScriptApp.getProjectTriggers();
        for (var t = 0; t < trigs.length; t++) {
          var fn = trigs[t].getHandlerFunction();
          if (fn === 'syncAllFinanceEmailAlerts' || fn === 'syncZeffyEmailAlerts') { trigActive = true; break; }
        }
      } catch (e) {}
      return { zeffyLastSync: zSync, triggerActive: trigActive, hasGeminiKey: hasGeminiKey };
    })(),
    verifiedBank: (function() {
      if (!globalThis.__settingsCache) {
        var sSh = ss.getSheetByName('Settings');
        globalThis.__settingsCache = sSh ? sSh.getDataRange().getValues() : [];
      }
      var sv = globalThis.__settingsCache;
      var bal = null, asOf = '';
      for (var i = 1; i < sv.length; i++) {
        var k = String(sv[i][0] || '').trim().toLowerCase();
        if (k === 'verified bank balance') bal = parseFloat(String(sv[i][1] || '').replace(/[^0-9.-]/g, ''));
        if (k === 'verified bank as of') asOf = String(sv[i][1] || '').trim();
      }
      return (bal !== null && !isNaN(bal)) ? { balance: bal, asOf: asOf } : null;
    })(),
    appConfig: (function() {
      var sv = globalThis.__settingsCache || [];
      for (var i = 1; i < sv.length; i++) {
        if (String(sv[i][0] || '').trim().toLowerCase() === 'app config json') {
          try { return JSON.parse(String(sv[i][1] || '{}')); } catch (e) { return null; }
        }
      }
      return null;
    })(),
    pipelineTemplates: (function() {
      var sv = globalThis.__settingsCache || [];
      var ev = null, mem = null;
      for (var i = 1; i < sv.length; i++) {
        var k = String(sv[i][0] || '').trim().toLowerCase();
        var v = String(sv[i][1] || '').trim();
        if (k === 'event comms procedure' && v) {
          ev = v.split('|').map(function(s) { return s.trim(); }).filter(Boolean);
        }
        if (k === 'member onboarding procedure' && v) {
          mem = v.split('|').map(function(s) { return s.trim(); }).filter(Boolean);
        }
      }
      globalThis.__settingsCache = null;
      return { event: (ev && ev.length) ? ev : null, member: (mem && mem.length) ? mem : null };
    })(),
    events: readTab('Events'),
    intake: readTab('Event Intake'),
    inventory: readTab('Inventory'),
    raffles: readTab('Raffle Items'),
    baskets: readTab('Raffle Packages'),
    auctions: readTab('Auctions'),
    storageLocations: readTab('Storage Locations'),
    vendors: readTab('Vendors'),
    props: readTab('Set Inventory'),
    projects: readTab('PROJECTS'),
    docs: readTab('Docs'),
    expenses: role === 'treasurer' ? readTab('Expenses') : [],
    deposits: role === 'treasurer' ? readTab('Bank Deposits') : [],
    donations: role === 'treasurer' ? readTab('Donations') : [],
    dues: role === 'treasurer' ? readTab('Membership Dues') : [],
    invoices: role === 'treasurer' ? readTab('Invoices') : [],
    disbursements: role === 'treasurer' ? readTab('Charity Disbursements') : [],
    charities: role === 'treasurer' ? readTab('Charities').filter(function(c) { return !!(c['Charity Name'] || '').trim(); }) : [],
    rsvpRows: readTab('RSVPs'),
    polls: readTab('Polls'),
    tasks: readTab('Tasks'),
    alerts: readTab('Alerts'),
    pendingUpdates: readTab('Pending Updates').map(function(row) {
      var clean = {};
      Object.keys(row).forEach(function(k) {
        if (k !== 'Action Token') clean[k] = row[k];
      });
      return clean;
    }).reverse(),
    members: readTab('Members'),
    feedback: (function() {
      var fSh = ss.getSheetByName('Event Feedback');
      if (!fSh) return [];
      return fSh.getDataRange().getValues().slice(1).filter(function(r) { return r[4]; }).map(function(r) {
        return {
          id: String(r[0] || ''),
          event: String(r[2] || ''),
          type: String(r[3] || 'Comment'),
          text: String(r[4] || ''),
          author: String(r[5] || 'Member')
        };
      }).reverse();
    })()
  };
  var toCache = {};
  Object.keys(payloadObj).forEach(function(k) {
    if (k !== 'userEmail' && k !== 'role') toCache[k] = payloadObj[k];
  });
  putExecCacheJson_(cacheKey, toCache, EXEC_CACHE_TTL_SEC);
  return payloadObj;
}

function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var auth = getAuthInfo_(data && data.idToken ? data.idToken : '');
  if (!auth.allowed) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'UNAUTHORIZED' }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var result = handleExecMutation_(data, auth);
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function handleExecMutation_(data, auth) {
  var res = handleExecMutationInner_(data, auth);
  if (res && res.ok !== false && data.action !== 'logUsage' && data.action !== 'listEventPhotos') invalidateExecCache_();
  return res;
}

function handleExecMutationInner_(data, auth) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var financeTabs = ['Bank Deposits', 'Donations', 'Membership Dues', 'Invoices', 'Charity Disbursements', 'Charities', 'Expenses'];
  var isExecNewExpense = (data.sheetName === 'Expenses' && data.action === 'upsertRow' && !data.rowIndex && auth.role === 'exec');
  if (data.sheetName && financeTabs.indexOf(data.sheetName) !== -1 && auth.role !== 'treasurer' && !isExecNewExpense) {
    return { ok: false, error: 'TREASURER_ONLY' };
  }
  if ((data.action === 'zeffyDues' || data.action === 'generateInvoiceDoc' || data.action === 'syncRocklandAlerts' || data.action === 'installRocklandTrigger') && auth.role !== 'treasurer') {
    return { ok: false, error: 'TREASURER_ONLY' };
  }

  if (data.action === 'logUsage') {
    return recordUsageLog_(ss, {
      app: 'Executive Portal',
      user: auth.email || 'Executive',
      sessionId: String(data.sessionId || '').trim(),
      durationSec: Number(data.durationSec) || 0,
      tabs: String(data.tabs || '').trim(),
      version: String(data.version || APP_VERSION).trim()
    });
  }

  if (data.action === 'approvePendingRecruit') {
    return approvePendingRecruitAction_(ss, data, auth);
  }

  if (data.action === 'saveMemberTileConfig') {
    if (!auth.isAdmin) return { ok: false, error: 'ADMIN_ONLY' };
    return saveMemberTileConfigAction_(ss, data.toggles || {});
  }

  if (data.action === 'syncAddToIntake') {
    return processAddToIntakeEmails_();
  }

  if (data.action === 'askJanine') {
    return askJanineAction_(data);
  }

  var sh = data.sheetName ? ss.getSheetByName(data.sheetName) : null;
  if (data.sheetName && !sh) return { ok: false, error: 'SHEET_NOT_FOUND' };

  if (data.action === 'zeffyDues') {
    var dSh = ss.getSheetByName('Membership Dues');
    var mSh = ss.getSheetByName('Members');
    var email = String(data.payerEmail || data.email || '').trim().toLowerCase();
    var pname = String(data.memberName || data.payerName || '').trim();
    var year = String(data.duesYear || new Date().getFullYear());
    var matchedName = '';
    var matchStatus = 'Unmatched';
    if (mSh) {
      var mVals = mSh.getDataRange().getValues();
      var mh = mVals[0].map(function(x) { return String(x || '').trim(); });
      var nameCol = mh.indexOf('Full Name');
      var emailCol = mh.indexOf('Email Address');
      var obCol = mh.indexOf('Onboarding');
      var duesCol = mh.indexOf('Dues Paid');
      for (var i = 1; i < mVals.length; i++) {
        var rEmail = emailCol >= 0 ? String(mVals[i][emailCol] || '').trim().toLowerCase() : '';
        var rName = nameCol >= 0 ? String(mVals[i][nameCol] || '').trim() : '';
        if ((email && rEmail && rEmail === email) || (pname && rName && rName.toLowerCase() === pname.toLowerCase())) {
          matchedName = rName;
          matchStatus = 'Matched';
          if (duesCol >= 0) mSh.getRange(i + 1, duesCol + 1).setValue(year);
          if (obCol >= 0) {
            var curOb = String(mVals[i][obCol] || '');
            var step8 = '$100 annual dues collected & Discord role updated';
            if (curOb && curOb.indexOf(step8 + ':0') !== -1) {
              mSh.getRange(i + 1, obCol + 1).setValue(curOb.replace(step8 + ':0', step8 + ':1'));
            }
          }
          break;
        }
      }
    }
    if (dSh) {
      dSh.appendRow([
        'DUE-' + Date.now().toString().slice(-5),
        data.paymentDate || Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd'),
        matchedName || pname || 'Unknown Payer',
        email,
        data.amount || 100,
        data.paymentMethod || 'Zeffy',
        year,
        data.zeffyId || '',
        matchStatus,
        data.notes || 'Zeffy automated payment'
      ]);
    }
    return { ok: true, matchStatus: matchStatus, matchedName: matchedName };
  }

  if (data.action === 'castPollVote' && data.memberName && (data.pollId || data.rowIndex)) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var pSh = ss.getSheetByName('Polls');
      if (pSh && pSh.getLastRow() >= 2) {
        var pVals = pSh.getDataRange().getValues();
        var ph = pVals[0].map(function(x) { return String(x || '').trim(); });
        var idCol = ph.indexOf('Poll ID'), yeaCol = ph.indexOf('Yea'), nayCol = ph.indexOf('Nay'), stCol = ph.indexOf('Status');
        var targetRow = -1;
        for (var pi = 1; pi < pVals.length; pi++) {
          if ((data.pollId && idCol >= 0 && String(pVals[pi][idCol] || '').trim() === String(data.pollId).trim()) ||
              (data.rowIndex && Number(data.rowIndex) === pi + 1)) {
            targetRow = pi + 1;
            break;
          }
        }
        if (targetRow > 0) {
          var statusVal = stCol >= 0 ? String(pVals[targetRow - 1][stCol] || 'Open').trim().toLowerCase() : 'open';
          if (statusVal !== 'closed') {
            var mName = String(data.memberName).trim();
            var mLow = mName.toLowerCase();
            var parseList = function(raw) {
              return String(raw || '').split(',').map(function(x) { return x.trim(); }).filter(function(x) { return x && x.toLowerCase() !== mLow; });
            };
            var yeaList = yeaCol >= 0 ? parseList(pVals[targetRow - 1][yeaCol]) : [];
            var nayList = nayCol >= 0 ? parseList(pVals[targetRow - 1][nayCol]) : [];
            if (String(data.vote || '').toLowerCase() === 'yea') yeaList.push(mName);
            else if (String(data.vote || '').toLowerCase() === 'nay') nayList.push(mName);
            if (yeaCol >= 0) pSh.getRange(targetRow, yeaCol + 1).setValue(yeaList.join(', '));
            if (nayCol >= 0) pSh.getRange(targetRow, nayCol + 1).setValue(nayList.join(', '));
          }
        }
      }
    } finally {
      lock.releaseLock();
    }
    return { ok: true };
  }

  if (data.action === 'reviewPending' && data.submissionId && data.decision) {
    return reviewPendingSubmission_(ss, String(data.submissionId).trim(), String(data.decision).trim().toLowerCase(), auth.email || 'officer', null);
  }

  if (data.action === 'addFeedback' && data.text) {
    var fSh = ss.getSheetByName('Event Feedback');
    if (fSh) {
      fSh.appendRow(['FBK-' + Date.now(), new Date(), data.eventName || '', data.type || 'Comment', data.text, data.author || auth.email || 'Executive', 'Open', '', 'Executive Portal']);
    }
    return { ok: true };
  }

  if (data.action === 'upsertRsvp') {
    var rSh = ss.getSheetByName('RSVPs');
    var rVals = rSh.getDataRange().getValues();
    var fRow = -1;
    for (var ri = 1; ri < rVals.length; ri++) {
      if (String(rVals[ri][2]).trim() === String(data.eventName).trim() && String(rVals[ri][3]).trim().toLowerCase() === String(data.memberName).trim().toLowerCase()) {
        fRow = ri + 1;
        break;
      }
    }
    if (fRow > 0) {
      rSh.getRange(fRow, 2).setValue(new Date());
      rSh.getRange(fRow, 5).setValue(data.status || 'Yes');
      rSh.getRange(fRow, 6).setValue(data.note || 'Exec RSVP');
    } else {
      rSh.appendRow(['RSVP-' + Math.floor(1000 + Math.random() * 9000), new Date(), data.eventName, data.memberName, data.status || 'Yes', data.note || 'Exec RSVP', 'Day 1']);
    }
    return { ok: true };
  }

  if (data.action === 'saveAttendanceReconciliation' && data.eventName && Array.isArray(data.entries) && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var rShRec = ss.getSheetByName('RSVPs');
    if (!rShRec) {
      rShRec = ss.insertSheet('RSVPs');
      rShRec.appendRow(['RSVP ID', 'Timestamp', 'Event Name', 'Member Name', 'Response', 'Note', 'Day', 'Attendance', 'Attendance Note', 'Reconciled By']);
    }
    var rHdr = rShRec.getRange(1, 1, 1, Math.max(7, rShRec.getLastColumn())).getValues()[0].map(function(x) { return String(x || '').trim(); });
    var colOf = function(name) {
      for (var ci = 0; ci < rHdr.length; ci++) { if (rHdr[ci].toLowerCase() === name.toLowerCase()) return ci + 1; }
      return -1;
    };
    var attCol = colOf('Attendance');
    if (attCol < 1) { attCol = rHdr.length + 1; rShRec.getRange(1, attCol).setValue('Attendance'); rHdr.push('Attendance'); }
    var noteCol = colOf('Attendance Note');
    if (noteCol < 1) { noteCol = rHdr.length + 1; rShRec.getRange(1, noteCol).setValue('Attendance Note'); rHdr.push('Attendance Note'); }
    var byCol = colOf('Reconciled By');
    if (byCol < 1) { byCol = rHdr.length + 1; rShRec.getRange(1, byCol).setValue('Reconciled By'); rHdr.push('Reconciled By'); }

    var rValsRec = rShRec.getDataRange().getValues();
    var targetEv = String(data.eventName || '').trim().toLowerCase();
    var stampRec = String(auth.email || 'exec').trim().toLowerCase() + ' ' + new Date().toISOString().slice(0, 10);
    var updated = 0;
    for (var ei = 0; ei < data.entries.length; ei++) {
      var ent = data.entries[ei] || {};
      var mNm = String(ent.memberName || '').trim();
      if (!mNm) continue;
      var attVal = String(ent.attendance || '').trim();
      var attNote = String(ent.note || '').trim();
      var matchRow = -1;
      for (var ri2 = 1; ri2 < rValsRec.length; ri2++) {
        if (String(rValsRec[ri2][2] || '').trim().toLowerCase() === targetEv && String(rValsRec[ri2][3] || '').trim().toLowerCase() === mNm.toLowerCase()) {
          matchRow = ri2 + 1;
          break;
        }
      }
      if (matchRow > 0) {
        rShRec.getRange(matchRow, attCol).setValue(attVal);
        rShRec.getRange(matchRow, noteCol).setValue(attNote);
        rShRec.getRange(matchRow, byCol).setValue(stampRec);
      } else {
        var newR = new Array(Math.max(rHdr.length, byCol)).fill('');
        newR[0] = 'RSVP-' + Math.floor(1000 + Math.random() * 9000);
        newR[1] = new Date();
        newR[2] = String(data.eventName || '').trim();
        newR[3] = mNm;
        newR[4] = String(ent.status || 'Walk-On').trim();
        newR[5] = 'Added during reconciliation';
        newR[6] = 'Day 1';
        newR[attCol - 1] = attVal;
        newR[noteCol - 1] = attNote;
        newR[byCol - 1] = stampRec;
        rShRec.appendRow(newR);
      }
      updated++;
    }
    invalidateExecCache_();
    return { ok: true, updatedCount: updated, reconciledBy: stampRec };
  }

  if (data.action === 'deleteRow' && data.rowIndex >= 2 && sh) {
    sh.deleteRow(Number(data.rowIndex));
    return { ok: true };
  }

  if (data.action === 'upsertRow' && data.rowObj && sh) {
    if (data.rowObj['Photo'] && (String(data.rowObj['Photo']).indexOf('data:image/') === 0 || String(data.rowObj['Photo']).indexOf('data:application/pdf') === 0)) {
      var parts = String(data.rowObj['Photo']).split(',');
      var mime = (parts[0].match(/data:([^;]+);/) || [])[1] || 'image/jpeg';
      var isPdf = mime.indexOf('pdf') !== -1;
      var ext = isPdf ? '.pdf' : '.jpg';
      var bytes = Utilities.base64Decode(parts[1]);
      var itemLabel = String(data.rowObj['Item Name'] || data.rowObj['Equipment / Prop Name'] || data.rowObj['Vendor / Payee'] || data.rowObj['Expense ID'] || 'magb_item').replace(/[^a-zA-Z0-9_-]/g, '_');
      var blob = Utilities.newBlob(bytes, mime, itemLabel + '_' + Date.now() + ext);
      var rootFolder = DriveApp.getFolderById('1d0MIq2ZSzWpM745G13yOBla3qPPtpwqQ');
      var subName = String(data.photoFolder || '').trim();
      var folder = rootFolder;
      if (subName) {
        var subs = rootFolder.getFoldersByName(subName);
        folder = subs.hasNext() ? subs.next() : rootFolder.createFolder(subName);
      }
      var file = folder.createFile(blob);
      try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (shareErr) {}
      data.rowObj['Photo'] = isPdf
        ? ('https://drive.google.com/file/d/' + file.getId() + '/view?usp=drivesdk#pdf')
        : ('https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w2000');
    }
    if (data.rowObj['URL'] && String(data.rowObj['URL']).indexOf('data:') === 0) {
      var dParts = String(data.rowObj['URL']).split(',');
      var dMime = (dParts[0].match(/data:([^;]+);/) || [])[1] || 'application/pdf';
      var dBytes = Utilities.base64Decode(dParts[1]);
      var dName = String(data.docFileName || data.rowObj['Title'] || 'MAGB_Document').replace(/[^a-zA-Z0-9_.-]/g, '_');
      var docFolder = DriveApp.getFolderById('1O4KeJgvOjuGEjD0DglhDLNryPh4RywzJ');
      var oldUrl = String(data.oldDocUrl || '');
      if (oldUrl) {
        try {
          var existing = docFolder.getFilesByName(dName);
          while (existing.hasNext()) { existing.next().setTrashed(true); }
        } catch (err) {}
      }
      var dBlob = Utilities.newBlob(dBytes, dMime, dName);
      var dFile = docFolder.createFile(dBlob);
      try { dFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (shareErr) {}
      data.rowObj['URL'] = dFile.getUrl();
    }
    var h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
    var snTrim = String(data.sheetName || '').trim();
    var reqColsMap = {
      'Polls': ['Poll Type', 'Allow Custom', 'Share with Members', 'Options'],
      'Event Intake': ['Event Date Start', 'Event Date End'],
      'PROJECTS': ['Priority Rank'],
      'Storage Locations': ['Location ID', 'Location Name', 'Address', 'Contact / Handler', 'Notes']
    };
    if (reqColsMap[snTrim]) {
      reqColsMap[snTrim].forEach(function(reqCol) {
        if (h.indexOf(reqCol) === -1) {
          sh.getRange(1, h.length + 1).setValue(reqCol);
          h.push(reqCol);
        }
      });
    }
    var forceAppendRow = !!data.forceAppend;
    var rowNum = (!forceAppendRow && data.rowIndex && Number(data.rowIndex) >= 2) ? Number(data.rowIndex) : 0;
    if (isExecNewExpense || forceAppendRow) rowNum = 0;
    if (!rowNum && !isExecNewExpense && !forceAppendRow && sh.getLastRow() >= 2) {
      var idCols = ['Intake ID', 'Event ID', 'Expense ID', 'Member ID', 'Invoice ID', 'Dues ID', 'Poll ID', 'Prop ID', 'Doc ID', 'Project ID', 'Item SKU', 'Alert ID', 'Location ID'];
      var locColIdx = h.indexOf('Storage Location');
      var targetLocVal = String(data.rowObj['Storage Location'] || '').trim().toLowerCase();
      var locColVals = (snTrim === 'Inventory' && locColIdx !== -1) ? sh.getRange(2, locColIdx + 1, sh.getLastRow() - 1, 1).getValues() : null;
      for (var ic = 0; ic < idCols.length; ic++) {
        var idColName = idCols[ic];
        var idVal = String(data.rowObj[idColName] || '').trim();
        var colIdx = h.indexOf(idColName);
        if (idVal && colIdx !== -1) {
          var colVals = sh.getRange(2, colIdx + 1, sh.getLastRow() - 1, 1).getValues();
          for (var rIdx = 0; rIdx < colVals.length; rIdx++) {
            if (String(colVals[rIdx][0] || '').trim() === idVal) {
              if (idColName === 'Item SKU' && locColVals) {
                var rowLocVal = String(locColVals[rIdx][0] || '').trim().toLowerCase();
                if (rowLocVal !== targetLocVal) continue;
              }
              rowNum = rIdx + 2;
              break;
            }
          }
          if (rowNum) break;
        }
      }
    }
    if (!rowNum) rowNum = sh.getLastRow() + 1;
    var arr = h.map(function(col, ci) {
      if (Object.prototype.hasOwnProperty.call(data.rowObj, col)) return data.rowObj[col];
      return rowNum <= sh.getLastRow() ? sh.getRange(rowNum, ci + 1).getValue() : '';
    });
    sh.getRange(rowNum, 1, 1, arr.length).setValues([arr]);
    if (isExecNewExpense) {
      try {
        var alertSh = ss.getSheetByName('Alerts');
        if (alertSh) {
          var aH = alertSh.getRange(1, 1, 1, alertSh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
          var vend = String(data.rowObj['Vendor / Payee'] || 'Expense').trim();
          var amt = String(data.rowObj['Amount'] || '').trim();
          var paidBy = String(data.rowObj['Paid By'] || auth.email || 'Exec').trim();
          var aObj = {
            'Alert ID': 'ALT-' + Date.now().toString().slice(-6),
            'Title': 'New Expense Submitted: ' + vend + (amt ? ' ($' + amt.replace(/[^0-9.-]/g, '') + ')' : ''),
            'Message': 'Submitted by ' + paidBy + (data.rowObj['Linked Event / Project'] ? ' • ' + data.rowObj['Linked Event / Project'] : '') + ' — review in Finance → Expenses.',
            'Audience': 'Executive Board',
            'Created At': new Date().toISOString(),
            'Created By': auth.email || 'Executive',
            'Status': 'Active'
          };
          alertSh.appendRow(aH.map(function(col) { return aObj[col] !== undefined ? aObj[col] : ''; }));
        }
      } catch (alErr) {}
    }
    if (data.sheetName === 'Events' && data.rowObj && data.rowObj['Event Name']) {
      var stLow = String(data.rowObj['Status'] || '').trim().toLowerCase();
      if (stLow !== 'cancelled' && stLow !== 'canceled') {
        try { getOrCreateEventPhotoFolder_(data.rowObj['Event Name'], data.rowObj['Date'] || '', true); } catch (epErr) {}
      }
    }
    return { ok: true, row: rowNum };
  }

  if (data.action === 'generateInvoiceDoc' && data.invoice) {
    var inv = data.invoice;
    var tpl = DriveApp.getFileById('1lLarOKJbVaJsh0qVYdqbtpQrEDScBmlkg2n-CAQWZSE');
    var invFolder = DriveApp.getFolderById('1vPh8b2EGkiht_y3kpKZ-DVJMmf8Z1V1Y');
    var docTitle = (inv['Invoice ID'] || 'INV') + ' - ' + (inv['Client / Bill To'] || inv['Linked Event'] || 'MAGB Invoice');
    var copy = tpl.makeCopy(docTitle, invFolder);
    try { copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (shareErr) {}
    var doc = DocumentApp.openById(copy.getId());
    var body = doc.getBody();
    body.replaceText('\\{\\{INVOICE_NO\\}\\}', String(inv['Invoice ID'] || ''));
    body.replaceText('\\{\\{INVOICE_DATE\\}\\}', String(inv['Invoice Date'] || ''));
    body.replaceText('\\{\\{DUE_DATE\\}\\}', String(inv['Due Date'] || 'Upon Receipt'));
    body.replaceText('\\{\\{BILL_TO\\}\\}', String(inv['Client / Bill To'] || ''));
    body.replaceText('\\{\\{EMAIL\\}\\}', String(inv['Client Email'] || ''));
    body.replaceText('\\{\\{PHONE\\}\\}', String(inv['Client Phone'] || ''));
    body.replaceText('\\{\\{EVENT_NAME\\}\\}', String(inv['Linked Event'] || 'General Appearance'));
    body.replaceText('\\{\\{SUMMARY\\}\\}', String(inv['Summary / Line Items'] || ''));
    body.replaceText('\\{\\{AMOUNT\\}\\}', String(inv['Amount'] || '0.00'));
    body.replaceText('\\{\\{NOTES\\}\\}', String(inv['Notes'] || ''));
    doc.saveAndClose();
    var docUrl = copy.getUrl();
    if (data.rowIndex && Number(data.rowIndex) >= 2 && sh) {
      var ih = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
      var uCol = ih.indexOf('Doc URL');
      if (uCol >= 0) sh.getRange(Number(data.rowIndex), uCol + 1).setValue(docUrl);
    }
    return { ok: true, docUrl: docUrl };
  }

  if (data.action === 'generateContractDoc' && data.contract) {
    var ct = data.contract;
    var cTpl = DriveApp.getFileById('1shKiRHWm0wg3udSDYpwRlmxBjt6sVmRv9cMQCnDhzpE');
    var cFolder = DriveApp.getFolderById('10JlDnmZgxdkipVNa9Uvgq4PKLGY8m7sF');
    var cTitle = 'Contract - ' + (ct.eventName || 'Event') + ' (' + (ct.eventDate || '') + ')';
    var cCopy = cTpl.makeCopy(cTitle, cFolder);
    try { cCopy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (shareErr) {}
    var cDoc = DocumentApp.openById(cCopy.getId());
    var cBody = cDoc.getBody();
    cBody.replaceText('\\{\\{CONTRACT_DATE\\}\\}', String(ct.contractDate || ''));
    cBody.replaceText('\\{\\{EVENT_NAME\\}\\}', String(ct.eventName || ''));
    cBody.replaceText('\\{\\{EVENT_DATE\\}\\}', String(ct.eventDate || ''));
    cBody.replaceText('\\{\\{VENUE\\}\\}', String(ct.venue || ''));
    cBody.replaceText('\\{\\{CLIENT_NAME\\}\\}', String(ct.clientName || ''));
    cBody.replaceText('\\{\\{ORGANIZATION\\}\\}', String(ct.organization || ''));
    cBody.replaceText('\\{\\{CLIENT_EMAIL\\}\\}', String(ct.clientEmail || ''));
    cBody.replaceText('\\{\\{CLIENT_PHONE\\}\\}', String(ct.clientPhone || ''));
    cBody.replaceText('\\{\\{SCOPE_SUMMARY\\}\\}', String(ct.scopeSummary || ''));
    cBody.replaceText('\\{\\{APPEARANCE_FEE\\}\\}', String(ct.appearanceFee || '0.00'));
    cBody.replaceText('\\{\\{PAYMENT_TERMS\\}\\}', String(ct.paymentTerms || 'Due upon receipt'));
    cBody.replaceText('\\{\\{SPECIAL_REQUIREMENTS\\}\\}', String(ct.specialRequirements || 'None'));
    cDoc.saveAndClose();
    var cUrl = cCopy.getUrl();
    if (data.rowIndex && Number(data.rowIndex) >= 2 && sh) {
      var eh = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
      var cCol = eh.indexOf('Contract URL');
      if (cCol >= 0) sh.getRange(Number(data.rowIndex), cCol + 1).setValue(cUrl);
    }
    return { ok: true, docUrl: cUrl };
  }

  if (data.action === 'sendDocEmail' && data.to) {
    var mailOpts = {};
    if (data.attachPdf && data.docUrl) {
      var idM = String(data.docUrl).match(/[-\w]{25,}/);
      if (idM) {
        try {
          var pdfBlob = DriveApp.getFileById(idM[0]).getAs('application/pdf');
          mailOpts.attachments = [pdfBlob];
        } catch (err) {}
      }
    }
    MailApp.sendEmail(String(data.to), String(data.subject || 'Massachusetts Ghostbusters Document'), String(data.body || ''), mailOpts);
    return { ok: true };
  }

  if (data.action === 'notifyCrewEvent' && (auth.role === 'exec' || auth.role === 'treasurer')) {
    return notifyCrewEvent_(data);
  }

  if ((data.action === 'syncFinanceAlerts' || data.action === 'syncRocklandAlerts') && auth.role === 'treasurer') {
    return syncAllFinanceEmailAlerts(data.daysBack || 30);
  }

  if (data.action === 'installFinanceTrigger' || data.action === 'installRocklandTrigger') {
    if (!auth.isAdmin) return { ok: false, error: 'ADMIN_ONLY' };
    return installRocklandAlertTrigger();
  }

  if (data.action === 'saveGeminiApiKey') {
    if (!auth.isAdmin) return { ok: false, error: 'ADMIN_ONLY' };
    var keyVal = String(data.apiKey || '').trim();
    if (!keyVal) return { ok: false, message: 'Enter a valid Gemini API key.' };
    PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', keyVal);
    try { clearExecCache(); } catch (e) {}
    return { ok: true, message: 'Gemini API key saved securely to Apps Script!' };
  }

  if (data.action === 'scanReceiptWithGemini') {
    return scanReceiptWithGemini_(data.dataUrl || '', data.mimeType || 'image/jpeg');
  }

  if (data.action === 'aiParseInquiry') {
    return aiParseInquiry_(data.text || '');
  }

  if (data.action === 'aiDraftEventPost') {
    return aiDraftEventPost_(data);
  }

  if (data.action === 'aiParseStatement' && (auth.role === 'treasurer' || (auth.role === 'exec' && String(data.source || '').toLowerCase() === 'receipt'))) {
    return aiParseStatement_(data);
  }

  if (data.action === 'aiSummarizeBoardReport') {
    if (data.kind === 'finance' && auth.role !== 'treasurer') return { ok: false, message: 'Treasurer access required.' };
    return aiSummarizeBoardReport_(data);
  }

  if (data.action === 'aiMatchZeffyDues' && auth.role === 'treasurer') {
    return aiMatchZeffyDues_(data);
  }

  if (data.action === 'upsertTask' && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tSh = getOrCreateTasksSheet_(ss);
    var tData = data.task || {};
    var title = String(tData.title || '').trim();
    if (!title) return { status: 'error', message: 'Task title is required.' };
    var rawList = Array.isArray(tData.assignees) && tData.assignees.length
      ? tData.assignees
      : [{ name: tData.assignedToName || '', email: tData.assignedToEmail || '', secondaryEmail: tData.assignedToSecondaryEmail || '' }];
    var mRowsCache = null;
    var resolved = [];
    var seenNames = {};
    for (var ai = 0; ai < rawList.length; ai++) {
      var rawA = rawList[ai] || {};
      var aName = String(rawA.name || rawA.assignedToName || '').trim();
      var aEmail = String(rawA.email || rawA.assignedToEmail || '').trim().toLowerCase();
      var aSec = String(rawA.secondaryEmail || rawA.assignedToSecondaryEmail || '').trim().toLowerCase();
      if (!aName && !aEmail) continue;
      var dedupeKey = (aName || aEmail).toLowerCase();
      if (seenNames[dedupeKey]) continue;
      seenNames[dedupeKey] = true;
      if (aName && (!aEmail || !aSec)) {
        if (!mRowsCache) mRowsCache = readTabObjs_(ss, 'Members');
        for (var mi = 0; mi < mRowsCache.length; mi++) {
          var mr = mRowsCache[mi];
          var mFull = String(mr['Full Name'] || mr['Name'] || '').trim();
          if (mFull.toLowerCase() === aName.toLowerCase()) {
            if (!aEmail) aEmail = String(mr['Email Address'] || mr['Email'] || '').trim().toLowerCase();
            if (!aSec) aSec = String(mr['Secondary Email'] || '').trim().toLowerCase();
            break;
          }
        }
      }
      resolved.push({ name: aName, email: aEmail, sec: aSec });
    }
    if (!resolved.length) return { status: 'error', message: 'Please select at least one assignee.' };
    var nowIso = new Date().toISOString();
    var todayStr = nowIso.slice(0, 10);
    var groupId = resolved.length > 1
      ? (String(tData.groupId || '').trim() || ('GRP-' + Utilities.getUuid().slice(0, 8).toUpperCase()))
      : '';
    var assignerEmail = String(auth.email || '').trim().toLowerCase();
    var assignerName = String(tData.assignedByName || auth.name || assignerEmail).trim();
    var dueDate = String(tData.dueDate || '').trim();
    var eventName = String(tData.eventName || '').trim();
    var details = String(tData.details || '').trim();
    var savedAttachments = saveTaskAttachments_(tData.attachments);
    var attachJson = savedAttachments.length ? JSON.stringify(savedAttachments) : '[]';
    var attachEmailBlock = savedAttachments.length
      ? ('Attachments:\n' + savedAttachments.map(function(at) { return ' - ' + at.name + ': ' + at.url; }).join('\n') + '\n')
      : '';
    var lastReminded = data.sendEmailNow ? (todayStr + ' ' + nowIso.slice(11, 16)) : '';
    var createdIds = [];
    for (var ri = 0; ri < resolved.length; ri++) {
      var a = resolved[ri];
      var tid = (resolved.length === 1 && String(tData.taskId || '').trim())
        ? String(tData.taskId || '').trim()
        : ('TSK-' + Utilities.getUuid().slice(0, 8).toUpperCase());
      tSh.appendRow([tid, title, details, a.name, a.email, a.sec, assignerName, assignerEmail, dueDate, eventName, 'Open', todayStr, '', lastReminded, '[]', groupId, attachJson]);
      try {
        fbWriteDoc_('tasks', tid, {
          'Task ID': tid, 'Title': title, 'Details': details,
          'Assigned To Name': a.name, 'Assigned To Email': a.email, 'Assigned To Secondary Email': a.sec,
          'Assigned By Name': assignerName, 'Assigned By Email': assignerEmail,
          'Due Date': dueDate, 'Event Name': eventName, 'Status': 'Open',
          'Created Date': todayStr, 'Completed Date': '', 'Last Reminded': lastReminded,
          'Replies JSON': '[]', 'Group ID': groupId, 'Attachments JSON': attachJson
        });
      } catch (_fbE3) {}
      createdIds.push(tid);
      if (data.sendEmailNow) {
        var recips = [a.email, a.sec].filter(Boolean);
        var subj = '[MAGB Task] ' + title + (dueDate ? (' (Due ' + dueDate + ')') : '');
        var grpLine = resolved.length > 1 ? ('Group Task: Assigned to ' + resolved.length + ' crew members (completion status is visible to the group)\n') : '';
        var body = 'Hi ' + (a.name || 'Crew') + ',\n\n'
          + assignerName + ' assigned you a new task in the MAGB Hub:\n\n'
          + 'Task: ' + title + '\n'
          + grpLine
          + (dueDate ? ('Due Date: ' + dueDate + '\n') : '')
          + (eventName ? ('Event: ' + eventName + '\n') : '')
          + (details ? ('Details: ' + details + '\n') : '')
          + attachEmailBlock
          + '\nSign in to the Member Hub or Executive Portal to reply or check it off when complete.\n';
        sendTaskEmails_(recips, subj, body);
      }
    }
    invalidateExecCache_();
    return { status: 'ok', taskId: createdIds[0], groupId: groupId, createdIds: createdIds, lastReminded: lastReminded, attachments: savedAttachments };
  }
  if (data.action === 'toggleTaskStatus' && data.taskId && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tSh2 = getOrCreateTasksSheet_(ss);
    var rowNum2 = findTaskRow_(tSh2, data.taskId);
    if (rowNum2 < 2) return { status: 'error', message: 'Task not found.' };
    var vals2 = tSh2.getRange(rowNum2, 1, 1, 8).getValues()[0];
    var assignedEmail2 = String(vals2[4] || '').trim().toLowerCase();
    var assignedSec2 = String(vals2[5] || '').trim().toLowerCase();
    var creatorEmail2 = String(vals2[7] || '').trim().toLowerCase();
    var actorEmail2 = String(auth.email || '').trim().toLowerCase();
    if (!actorEmail2 || (actorEmail2 !== assignedEmail2 && actorEmail2 !== assignedSec2 && actorEmail2 !== creatorEmail2)) {
      return { status: 'error', message: 'Only the assigned person or the task creator can change completion status.' };
    }
    var newStatus = (String(data.status || '').trim() === 'Done') ? 'Done' : 'Open';
    tSh2.getRange(rowNum2, 11).setValue(newStatus);
    tSh2.getRange(rowNum2, 13).setValue(newStatus === 'Done' ? new Date().toISOString().slice(0, 10) : '');
    invalidateExecCache_();
    return { status: 'ok', taskId: data.taskId, newStatus: newStatus };
  }
  if (data.action === 'replyTask' && data.taskId && data.text && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tSh3 = getOrCreateTasksSheet_(ss);
    var rowNum3 = findTaskRow_(tSh3, data.taskId);
    if (rowNum3 < 2) return { status: 'error', message: 'Task not found.' };
    var vals3 = tSh3.getRange(rowNum3, 1, 1, 15).getValues()[0];
    var replies3 = [];
    try { replies3 = JSON.parse(String(vals3[14] || '[]')); if (!Array.isArray(replies3)) replies3 = []; } catch (e) { replies3 = []; }
    var rAuthor = String(data.author || auth.email || 'Exec').trim();
    var rText = String(data.text || '').trim();
    replies3.push({ author: rAuthor, role: 'exec', timestamp: new Date().toISOString(), text: rText });
    tSh3.getRange(rowNum3, 15).setValue(JSON.stringify(replies3));
    if (data.notifyAssignee !== false) {
      var recips3 = [String(vals3[4] || ''), String(vals3[5] || '')].filter(Boolean);
      sendTaskEmails_(recips3, '[MAGB Task Reply] ' + String(vals3[1] || 'Task'),
        rAuthor + ' replied on task "' + String(vals3[1] || '') + '":\n\n' + rText + '\n\nView and respond in the MAGB Member Hub or Executive Portal.');
    }
    invalidateExecCache_();
    return { status: 'ok', taskId: data.taskId, replies: replies3 };
  }
  if (data.action === 'remindTask' && data.taskId && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tSh4 = getOrCreateTasksSheet_(ss);
    var rowNum4 = findTaskRow_(tSh4, data.taskId);
    if (rowNum4 < 2) return { status: 'error', message: 'Task not found.' };
    var vals4 = tSh4.getRange(rowNum4, 1, 1, 15).getValues()[0];
    var recips4 = [String(vals4[4] || ''), String(vals4[5] || '')].filter(Boolean);
    var now4 = new Date().toISOString();
    var stamp4 = now4.slice(0, 10) + ' ' + now4.slice(11, 16);
    var sent4 = sendTaskEmails_(recips4, '[MAGB Task Reminder] ' + String(vals4[1] || 'Task'),
      'Friendly reminder from ' + String(auth.email || 'MAGB Execs') + ':\n\n'
      + 'Task: ' + String(vals4[1] || '') + '\n'
      + (vals4[8] ? ('Due Date: ' + String(vals4[8]) + '\n') : '')
      + (vals4[9] ? ('Event: ' + String(vals4[9]) + '\n') : '')
      + (vals4[2] ? ('Details: ' + String(vals4[2]) + '\n') : '')
      + '\nPlease sign in to the MAGB Hub to reply or mark it complete.');
    tSh4.getRange(rowNum4, 14).setValue(stamp4);
    invalidateExecCache_();
    return { status: 'ok', taskId: data.taskId, lastReminded: stamp4, sentTo: sent4 };
  }
  if (data.action === 'deleteTask' && data.taskId && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tSh5 = getOrCreateTasksSheet_(ss);
    var rowNum5 = findTaskRow_(tSh5, data.taskId);
    if (rowNum5 < 2) return { status: 'error', message: 'Task not found.' };
    tSh5.deleteRow(rowNum5);
    invalidateExecCache_();
    return { status: 'ok', taskId: data.taskId };
  }
  if (data.action === 'remindTaskGroup' && data.groupId && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tShRg = getOrCreateTasksSheet_(ss);
    var targetG = String(data.groupId || '').trim();
    var valsRg = tShRg.getDataRange().getValues();
    var nowRg = new Date().toISOString();
    var stampRg = nowRg.slice(0, 10) + ' ' + nowRg.slice(11, 16);
    var remindedCount = 0;
    for (var gi = 1; gi < valsRg.length; gi++) {
      var r = valsRg[gi];
      if (String(r[15] || '').trim() !== targetG) continue;
      if (String(r[10] || 'Open').trim().toLowerCase() === 'done') continue;
      var recipsRg = [String(r[4] || ''), String(r[5] || '')].filter(Boolean);
      sendTaskEmails_(recipsRg, '[MAGB Task Reminder] ' + String(r[1] || 'Task'),
        'Friendly reminder from ' + String(auth.email || 'MAGB Execs') + ':\n\n'
        + 'Task: ' + String(r[1] || '') + '\n'
        + (r[8] ? ('Due Date: ' + String(r[8]) + '\n') : '')
        + (r[9] ? ('Event: ' + String(r[9]) + '\n') : '')
        + (r[2] ? ('Details: ' + String(r[2]) + '\n') : '')
        + '\nOther crew members are waiting on the roll call — please sign in to the MAGB Hub to mark it complete!');
      tShRg.getRange(gi + 1, 14).setValue(stampRg);
      remindedCount++;
    }
    invalidateExecCache_();
    return { status: 'ok', groupId: targetG, remindedCount: remindedCount, lastReminded: stampRg };
  }
  if (data.action === 'updateTaskDetails' && (data.taskId || data.groupId) && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tShUp = getOrCreateTasksSheet_(ss);
    var upTitle = String(data.title || '').trim();
    if (!upTitle) return { status: 'error', message: 'Task title is required.' };
    var upDetails = String(data.details || '').trim();
    var upDue = String(data.dueDate || '').trim();
    var upEvent = String(data.eventName || '').trim();
    var targetGrp = String(data.groupId || '').trim();
    var targetTid = String(data.taskId || '').trim();
    var valsUp = tShUp.getDataRange().getValues();
    var updatedCount = 0;
    for (var ui = 1; ui < valsUp.length; ui++) {
      var rowTid = String(valsUp[ui][0] || '').trim();
      var rowGrp = String(valsUp[ui][15] || '').trim();
      var match = targetGrp ? (rowGrp === targetGrp) : (targetTid && rowTid === targetTid);
      if (match) {
        tShUp.getRange(ui + 1, 2).setValue(upTitle);
        tShUp.getRange(ui + 1, 3).setValue(upDetails);
        tShUp.getRange(ui + 1, 9).setValue(upDue);
        tShUp.getRange(ui + 1, 10).setValue(upEvent);
        updatedCount++;
      }
    }
    if (!updatedCount) return { status: 'error', message: 'Task not found.' };
    invalidateExecCache_();
    return { status: 'ok', updatedCount: updatedCount, groupId: targetGrp, taskId: targetTid };
  }
  if (data.action === 'deleteTaskGroup' && data.groupId && (auth.role === 'exec' || auth.role === 'treasurer')) {
    var tShDg = getOrCreateTasksSheet_(ss);
    var delG = String(data.groupId || '').trim();
    var valsDg = tShDg.getDataRange().getValues();
    var deletedCount = 0;
    for (var di = valsDg.length - 1; di >= 1; di--) {
      if (String(valsDg[di][15] || '').trim() === delG) {
        tShDg.deleteRow(di + 1);
        deletedCount++;
      }
    }
    invalidateExecCache_();
    return { status: 'ok', groupId: delG, deletedCount: deletedCount };
  }
  if (data.action === 'saveAppConfig' && data.config && typeof data.config === 'object') {
    if (!auth.isAdmin) return { ok: false, error: 'ADMIN_ONLY' };
    var cfgSh = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
    var cv = cfgSh.getLastRow() >= 1 ? cfgSh.getDataRange().getValues() : [];
    if (cv.length === 0) cfgSh.appendRow(['Setting', 'Value', 'Notes']);
    var cfgRow = -1;
    for (var ci = 1; ci < cv.length; ci++) {
      if (String(cv[ci][0] || '').trim().toLowerCase() === 'app config json') {
        cfgRow = ci + 1;
        break;
      }
    }
    var cfgJson = JSON.stringify(data.config);
    if (cfgRow > 0) cfgSh.getRange(cfgRow, 2).setValue(cfgJson);
    else cfgSh.appendRow(['App Config JSON', cfgJson, 'Notification alerts & feature toggles']);
    try { invalidateExecCache_(); } catch (e) {}
    return ContentService.createTextOutput(JSON.stringify({ ok: true, appConfig: data.config }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (data.action === 'savePipelineTemplate' && Array.isArray(data.steps)) {
    if (!auth.isAdmin) return { ok: false, error: 'ADMIN_ONLY' };
    var tSh = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
    var keyLabel = data.kind === 'member' ? 'Member Onboarding Procedure' : 'Event Comms Procedure';
    var cleanSteps = data.steps.map(function(s) { return String(s || '').replace(/[|:]/g, ' ').trim(); }).filter(Boolean);
    var joined = cleanSteps.join('|');
    var tv = tSh.getLastRow() >= 1 ? tSh.getDataRange().getValues() : [];
    if (tv.length === 0) tSh.appendRow(['Setting', 'Value', 'Notes']);
    var foundRow = -1;
    for (var ti = 1; ti < tv.length; ti++) {
      if (String(tv[ti][0] || '').trim().toLowerCase() === keyLabel.toLowerCase()) {
        foundRow = ti + 1;
        break;
      }
    }
    if (foundRow > 0) tSh.getRange(foundRow, 2).setValue(joined);
    else tSh.appendRow([keyLabel, joined, 'Editable default checklist procedure']);

    if (data.applyToAll) {
      var renames = (data.renames && typeof data.renames === 'object') ? data.renames : {};
      var deletedList = Array.isArray(data.deletedSteps) ? data.deletedSteps.map(function(x) { return String(x || '').trim(); }) : [];
      var prevDefaults = Array.isArray(data.prevDefaults) ? data.prevDefaults.map(function(x) { return String(x || '').trim(); }) : [];

      function rebuildChecklistStr_(rawStr) {
        var s = String(rawStr || '').trim();
        var doneMap = {};
        var extras = [];
        if (s && s !== 'NONE') {
          s.split('|').forEach(function(part) {
            var bits = part.split(':');
            if (bits.length >= 2) {
              var done = bits.pop() === '1';
              var lbl = bits.join(':').trim();
              if (lbl) {
                var mappedLbl = renames[lbl] || lbl;
                if (done) doneMap[mappedLbl] = true;
                if (cleanSteps.indexOf(mappedLbl) === -1 && deletedList.indexOf(lbl) === -1 && prevDefaults.indexOf(lbl) === -1) {
                  extras.push(lbl + ':' + (done ? '1' : '0'));
                }
              }
            }
          });
        }
        var rebuilt = cleanSteps.map(function(lbl) {
          return lbl + ':' + (doneMap[lbl] ? '1' : '0');
        });
        return rebuilt.concat(extras).join('|');
      }

      var targetTargets = data.kind === 'member'
        ? [{ name: 'Members', col: 'Onboarding' }]
        : [{ name: 'Event Intake', col: 'Approval Checklist' }, { name: 'Events', col: 'Comms Checklist' }];

      targetTargets.forEach(function(tgt) {
        var rSh = ss.getSheetByName(tgt.name);
        if (!rSh || rSh.getLastRow() < 2) return;
        var rh = rSh.getRange(1, 1, 1, rSh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
        var cIdx = rh.indexOf(tgt.col);
        if (cIdx === -1) return;
        var colVals = rSh.getRange(2, cIdx + 1, rSh.getLastRow() - 1, 1).getValues();
        for (var ri = 0; ri < colVals.length; ri++) {
          var curVal = String(colVals[ri][0] || '').trim();
          if (!curVal && tgt.name === 'Events') continue;
          colVals[ri][0] = rebuildChecklistStr_(curVal);
        }
        rSh.getRange(2, cIdx + 1, colVals.length, 1).setValues(colVals);
      });
    }
    return { ok: true };
  }

  if (data.action === 'saveBankBalance' && auth.role === 'treasurer') {
    var sSh = ss.getSheetByName('Settings');
    if (sSh) {
      var sv = sSh.getDataRange().getValues();
      var rBal = -1, rAsOf = -1;
      for (var si = 1; si < sv.length; si++) {
        var sk = String(sv[si][0] || '').trim().toLowerCase();
        if (sk === 'verified bank balance') rBal = si + 1;
        if (sk === 'verified bank as of') rAsOf = si + 1;
      }
      if (rBal > 0) sSh.getRange(rBal, 2).setValue(Number(data.balance || 0).toFixed(2));
      else sSh.appendRow(['Verified Bank Balance', Number(data.balance || 0).toFixed(2), 'Rockland Trust MAGB Main Checking **6440']);
      if (rAsOf > 0) sSh.getRange(rAsOf, 2).setValue(String(data.asOf || ''));
      else sSh.appendRow(['Verified Bank As Of', String(data.asOf || ''), 'Updated from Executive Portal']);
    }
    return { ok: true };
  }

  if (data.action === 'saveProjectOrder' && Array.isArray(data.order)) {
    var pSh = ss.getSheetByName('PROJECTS');
    if (pSh && pSh.getLastRow() >= 2) {
      var ph = pSh.getRange(1, 1, 1, pSh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
      var rankCol = ph.indexOf('Priority Rank');
      if (rankCol === -1) {
        rankCol = ph.length;
        pSh.getRange(1, rankCol + 1).setValue('Priority Rank');
      }
      var taskCol = ph.indexOf('Task');
      var allRows = pSh.getRange(2, 1, pSh.getLastRow() - 1, pSh.getLastColumn()).getValues();
      data.order.forEach(function(item, idx) {
        var targetRow = item && item.row && Number(item.row) >= 2 ? Number(item.row) : 0;
        if (!targetRow && item && item.task && taskCol >= 0) {
          for (var ri = 0; ri < allRows.length; ri++) {
            if (String(allRows[ri][taskCol] || '').trim() === String(item.task).trim()) {
              targetRow = ri + 2;
              break;
            }
          }
        }
        if (targetRow >= 2 && targetRow <= pSh.getLastRow()) {
          pSh.getRange(targetRow, rankCol + 1).setValue(idx + 1);
        }
      });
    }
    return { ok: true };
  }

  if (data.action === 'emailReport') {
    var rType = String(data.reportType || '').trim();
    if ((rType === 'expenses' || rType === 'yearEnd') && auth.role !== 'treasurer') {
      return { ok: false, error: 'TREASURER_ONLY' };
    }
    var toEmail = String(data.to || auth.email || '').trim();
    if (!toEmail || toEmail.indexOf('@') === -1) {
      return { ok: false, error: 'INVALID_RECIPIENT' };
    }
    var folderUrl = '';
    var textBody = String(data.textBody || 'See attached/below report.');
    var htmlBody = String(data.htmlBody || '');
    if (data.bundleReceipts && auth.role === 'treasurer' && Array.isArray(data.receiptUrls) && data.receiptUrls.length) {
      try {
        var yrLabel = String(data.year || 'ALL').replace(/[^a-zA-Z0-9_-]/g, '');
        var rootIt = DriveApp.getFoldersByName('MAGB_Report_Exports');
        var rootExp = rootIt.hasNext() ? rootIt.next() : DriveApp.createFolder('MAGB_Report_Exports');
        var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'America/New_York', 'yyyy-MM-dd_HHmm');
        var subFolder = rootExp.createFolder('MAGB_' + yrLabel + '_Receipts_' + stamp);
        var copiedIds = {};
        var copiedCount = 0;
        data.receiptUrls.forEach(function(u) {
          var m = String(u || '').match(/[-\w]{25,}/);
          if (!m || copiedIds[m[0]]) return;
          copiedIds[m[0]] = true;
          try {
            var f = DriveApp.getFileById(m[0]);
            f.makeCopy(f.getName(), subFolder);
            copiedCount++;
          } catch (copyErr) {}
        });
        if (copiedCount > 0) {
          TREASURER_EMAILS.forEach(function(em) {
            try { subFolder.addViewer(em); } catch (shErr) {}
          });
          try { subFolder.addViewer(toEmail); } catch (shErr2) {}
          folderUrl = subFolder.getUrl();
          textBody = 'Bundled Receipts Folder (' + copiedCount + ' files): ' + folderUrl + '\n\n' + textBody;
          htmlBody = '<p style="padding:10px 14px;background:#ecfccb;border:1px solid #84cc16;border-radius:6px;font-family:sans-serif;"><strong>Bundled Receipts Folder (' + copiedCount + ' files):</strong> <a href="' + folderUrl + '">' + folderUrl + '</a></p>' + htmlBody;
        }
      } catch (bundleErr) {}
    }
    MailApp.sendEmail(toEmail, String(data.subject || 'MAGB Report'), textBody, {
      htmlBody: htmlBody || undefined
    });
    return { ok: true, to: toEmail, folderUrl: folderUrl };
  }

  if (data.action === 'listEventPhotos' && data.eventName) {
    return listEventPhotosAction_(data.eventName, data.eventDate || '');
  }
  if (data.action === 'syncEventPhotoFolders' && (auth.role === 'exec' || auth.role === 'treasurer')) {
    return prepopulateEventPhotoFolders_(ss, String(data.year || '2026'));
  }
  if (data.action === 'uploadEventPhoto' && data.eventName && data.dataUrl) {
    var upName = data.uploader || (auth && auth.email ? auth.email.split('@')[0] : 'Exec');
    return uploadEventPhotoAction_(data.eventName, data.eventDate || '', data.dataUrl, upName, data.fileName || '');
  }
  if (data.action === 'deleteEventPhoto' && data.fileId && (auth.role === 'exec' || auth.role === 'treasurer')) {
    try {
      DriveApp.getFileById(String(data.fileId)).setTrashed(true);
      return { ok: true };
    } catch (delErr) {
      return { ok: false, error: String(delErr) };
    }
  }

  return { ok: true };
}

var EVENT_PHOTOS_ROOT_ID = '0AHUGJKkScZgBUk9PVA';

function sanitizeDriveFolderPart_(str) {
  return String(str || '').replace(/[\/\\:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
}

function getOrCreateEventPhotoFolder_(eventName, eventDate, createIfMissing) {
  var root = DriveApp.getFolderById(EVENT_PHOTOS_ROOT_ID);
  var dateStr = String(eventDate || '').trim();
  var yrMatch = dateStr.match(/\b(20\d{2})\b/) || String(eventName || '').match(/\b(20\d{2})\b/);
  var yearStr = yrMatch ? yrMatch[1] : String(new Date().getFullYear());
  var isoDate = /^\d{4}-\d{2}-\d{2}/.test(dateStr) ? dateStr.slice(0, 10) : '';
  var cleanEvent = sanitizeDriveFolderPart_(eventName || 'Untitled Event');
  var folderName = isoDate ? (isoDate + ' - ' + cleanEvent) : cleanEvent;

  var yearFolder = null;
  var yIt = root.getFoldersByName(yearStr);
  if (yIt.hasNext()) {
    yearFolder = yIt.next();
  } else if (createIfMissing) {
    yearFolder = root.createFolder(yearStr);
    try { yearFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  } else {
    return null;
  }

  var evtFolder = null;
  var eIt = yearFolder.getFoldersByName(folderName);
  if (eIt.hasNext()) {
    evtFolder = eIt.next();
  } else {
    // Also match manually created folders like "RICC 2026" inside the year folder
    var allSubs = yearFolder.getFolders();
    var targetLow = cleanEvent.toLowerCase();
    while (allSubs.hasNext()) {
      var cand = allSubs.next();
      var cname = cand.getName().toLowerCase();
      if (cname === targetLow || cname.indexOf(targetLow) !== -1) {
        evtFolder = cand;
        break;
      }
    }
    if (!evtFolder && createIfMissing) {
      evtFolder = yearFolder.createFolder(folderName);
      try { evtFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    }
  }
  return evtFolder;
}

function serializeDrivePhoto_(f) {
  var fid = f.getId();
  var desc = '';
  try { desc = f.getDescription() || ''; } catch (e) {}
  return {
    id: fid,
    name: f.getName(),
    thumbUrl: 'https://drive.google.com/thumbnail?id=' + fid + '&sz=w600',
    fullUrl: 'https://drive.google.com/thumbnail?id=' + fid + '&sz=w1600',
    viewUrl: 'https://drive.google.com/file/d/' + fid + '/view',
    created: f.getDateCreated ? f.getDateCreated().toISOString() : '',
    uploader: desc
  };
}

function listEventPhotosAction_(eventName, eventDate) {
  var folder = getOrCreateEventPhotoFolder_(eventName, eventDate, false);
  if (!folder) {
    return {
      ok: true,
      folderId: '',
      folderName: '',
      folderUrl: 'https://drive.google.com/drive/folders/' + EVENT_PHOTOS_ROOT_ID,
      photos: []
    };
  }
  var photos = [];
  var files = folder.getFiles();
  while (files.hasNext()) {
    var f = files.next();
    if (f.isTrashed()) continue;
    var mime = String(f.getMimeType() || '').toLowerCase();
    if (mime.indexOf('image/') !== 0) continue;
    photos.push(serializeDrivePhoto_(f));
  }
  photos.sort(function(a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });
  return {
    ok: true,
    folderId: folder.getId(),
    folderName: folder.getName(),
    folderUrl: folder.getUrl(),
    photos: photos
  };
}

function uploadEventPhotoAction_(eventName, eventDate, dataUrl, uploaderName, origName) {
  var parts = String(dataUrl || '').split(',');
  if (parts.length < 2) return { ok: false, error: 'INVALID_IMAGE_DATA' };
  var mime = (parts[0].match(/data:([^;]+);/) || [])[1] || 'image/jpeg';
  var bytes = Utilities.base64Decode(parts[1]);
  var ext = mime.indexOf('png') !== -1 ? '.png' : (mime.indexOf('webp') !== -1 ? '.webp' : '.jpg');
  var folder = getOrCreateEventPhotoFolder_(eventName, eventDate, true);
  var safeEvt = String(eventName || 'Event').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) || 'Event';
  var safeUp = String(uploaderName || 'Crew').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'Crew';
  var isoDate = /^\d{4}-\d{2}-\d{2}/.test(String(eventDate || '').trim()) ? String(eventDate).trim().slice(0, 10) : Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var fname = isoDate + '_' + safeEvt + '_' + safeUp + '_' + String(Date.now()).slice(-6) + ext;
  var blob = Utilities.newBlob(bytes, mime, fname);
  var file = folder.createFile(blob);
  try { file.setDescription('Uploaded by ' + (uploaderName || 'MAGB Crew') + (origName ? ' (' + origName + ')' : '')); } catch (e) {}
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  return {
    ok: true,
    folderId: folder.getId(),
    folderName: folder.getName(),
    folderUrl: folder.getUrl(),
    photo: serializeDrivePhoto_(file)
  };
}


function ensureEventPhotosReadme_() {
  var root = DriveApp.getFolderById(EVENT_PHOTOS_ROOT_ID);
  var title = '_READ_ME_FIRST — How to Add Event Photos';
  var existing = root.getFilesByName(title);
  if (existing.hasNext()) {
    return existing.next().getUrl();
  }
  var doc = DocumentApp.create(title);
  var body = doc.getBody();
  body.clear();
  body.appendParagraph('MASSACHUSETTS GHOSTBUSTERS — EVENT PHOTOS GUIDE').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph('Welcome to the official MAGB Event Photos Shared Drive! Both the Member Hub and Executive Portal scan this drive automatically so crew can view and share show photos without bloating the apps.');

  body.appendParagraph('1. Easiest Way: Upload Right from the App').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('Open any event card in the MAGB Member Hub or Executive Portal and tap "📸 Photos" → "⬆️ Upload Photos". The app automatically resizes phone shots for fast upload, credits your name, and files them in the right folder.');

  body.appendParagraph('2. Uploading Manually (DSLR / Bulk Laptop Uploads)').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('• Open the 4-digit Year folder (for example: 2026 or 2027).');
  body.appendParagraph('• Open the existing event subfolder for your show and drag your photos inside.');
  body.appendParagraph('• Photos dropped here automatically appear in both apps the next time anyone opens that event\'s gallery (or taps Refresh).');

  body.appendParagraph('3. Folder Naming Rules (Important!)').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('Folders for booked events are created automatically, so check the Year folder first before making a new one. If you ever need to create an event folder manually so the apps can find it:');
  body.appendParagraph('• Always place it inside the 4-digit Year folder (e.g., Event Photos / 2026 / ...).');
  body.appendParagraph('• Use the exact format: YYYY-MM-DD - Event Name');
  body.appendParagraph('  Example: 2026-11-06 - RICC 2026');
  body.appendParagraph('  Next year: Event Photos / 2027 / 2027-11-05 - RICC 2027');
  body.appendParagraph('• Match the Event Name shown in the MAGB app (avoid nicknames or extra punctuation), and please do not drop loose photos or random folders in this root directory.');

  body.appendParagraph('4. Quick Photo Tips').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('• Supported formats for in-app previews: JPG, PNG, and WEBP.');
  body.appendParagraph('• Want social media photo credit? Upload through the app or include your name in the file name.');
  body.appendParagraph('• Questions or need a photo removed? Reach out to Command Staff.');
  doc.saveAndClose();

  var file = DriveApp.getFileById(doc.getId());
  file.moveTo(root);
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  return file.getUrl();
}

function prepopulateEventPhotoFolders_(ss, targetYear) {
  var sh = ss.getSheetByName('Events');
  if (!sh) return { ok: false, error: 'NO_EVENTS_SHEET' };
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return { ok: true, count: 0, year: targetYear || '2026', folderUrl: 'https://drive.google.com/drive/folders/' + EVENT_PHOTOS_ROOT_ID };
  var h = vals[0].map(function(x) { return String(x || '').trim(); });
  var cName = h.indexOf('Event Name');
  var cDate = h.indexOf('Start Date');
  if (cDate === -1) cDate = h.indexOf('Date');
  var cYear = h.indexOf('Year');
  var cStatus = h.indexOf('Status');
  if (cName === -1) return { ok: false, error: 'NO_EVENT_NAME_COL' };
  var yrFilter = String(targetYear || '2026').trim();
  var count = 0;
  var yearFolderUrl = 'https://drive.google.com/drive/folders/' + EVENT_PHOTOS_ROOT_ID;
  for (var i = 1; i < vals.length; i++) {
    var name = String(vals[i][cName] || '').trim();
    if (!name) continue;
    var status = cStatus !== -1 ? String(vals[i][cStatus] || '').trim().toLowerCase() : '';
    if (status === 'cancelled' || status === 'canceled') continue;
    var rawDate = cDate !== -1 ? vals[i][cDate] : '';
    var dateStr = '';
    if (rawDate instanceof Date && !isNaN(rawDate.getTime())) {
      dateStr = Utilities.formatDate(rawDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      dateStr = String(rawDate || '').trim();
    }
    var yrColVal = cYear !== -1 ? String(vals[i][cYear] || '').trim() : '';
    var yrMatch = dateStr.match(/\b(20\d{2})\b/) || yrColVal.match(/\b(20\d{2})\b/) || name.match(/\b(20\d{2})\b/);
    var evtYear = yrMatch ? yrMatch[1] : '';
    if (yrFilter !== 'all' && evtYear !== yrFilter) continue;
    try {
      var f = getOrCreateEventPhotoFolder_(name, dateStr, true);
      if (f) count++;
    } catch (e) {}
  }
  try {
    var root = DriveApp.getFolderById(EVENT_PHOTOS_ROOT_ID);
    if (yrFilter !== 'all') {
      var yIt = root.getFoldersByName(yrFilter);
      if (yIt.hasNext()) yearFolderUrl = yIt.next().getUrl();
    }
  } catch (e) {}
  var readmeUrl = '';
  try { readmeUrl = ensureEventPhotosReadme_(); } catch (rmErr) {}
  return { ok: true, count: count, year: yrFilter, folderUrl: yearFolderUrl, readmeUrl: readmeUrl };
}

function prepopulate2026EventPhotoFolders() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  return prepopulateEventPhotoFolders_(ss, '2026');
}

function checkEventOutreachReminders() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName('Event Intake');
  if (!sh) return;
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return;
  var h = vals[0].map(function(x) { return String(x || '').trim(); });
  var cName = h.indexOf('Event Name'), cDate = h.indexOf('Proposed Date'), cStage = h.indexOf('Stage');
  var cLead = h.indexOf('Reminder Lead'), cSent = h.indexOf('Reminder Sent'), cEmail = h.indexOf('Contact Email');
  var today = new Date();
  var dueList = [];
  for (var i = 1; i < vals.length; i++) {
    var st = String(vals[i][cStage] || '').trim().toLowerCase();
    var sent = String(vals[i][cSent] || '').trim().toLowerCase();
    if (st !== 'wish list' || sent === 'yes' || sent === 'true') continue;
    var dtStr = String(vals[i][cDate] || '').trim();
    var leadStr = String(vals[i][cLead] || '').trim();
    var mMatch = leadStr.match(/(\d+)\s*month/i);
    if (!dtStr || !mMatch) continue;
    var dt = new Date(dtStr);
    if (isNaN(dt.getTime())) continue;
    var remDate = new Date(dt.getTime());
    remDate.setMonth(remDate.getMonth() - parseInt(mMatch[1], 10));
    if (today >= remDate) {
      dueList.push((vals[i][cName] || 'Event') + ' (Target: ' + dtStr + ', ' + leadStr + (cEmail >= 0 && vals[i][cEmail] ? ', Contact: ' + vals[i][cEmail] : '') + ')');
      if (cSent >= 0) sh.getRange(i + 1, cSent + 1).setValue('Yes');
    }
  }
  if (dueList.length && TREASURER_EMAILS.length) {
    MailApp.sendEmail(
      TREASURER_EMAILS.join(','),
      'MAGB Event Outreach Reminder (' + dueList.length + ' due)',
      'Hey! It is time to reach out to these Wish List events:\n\n- ' + dueList.join('\n- ') + '\n\nOpen your MAGB Executive Portal -> Events & RSVP -> Intake & Wish List to start outreach.'
    );
  }
}

// ============================================================================
// ROCKLAND TRUST AUTOMATED EMAIL-ALERT PARSER (david@maghostbusters.com)
// ============================================================================
function classifyRocklandChannel_(text) {
  var u = String(text || '').toUpperCase();
  if (u.indexOf('ZEFFY') !== -1 || u.indexOf('MAGHOSTBUSTERS.C') !== -1) return 'Zeffy / Website';
  if (u.indexOf('AMER ONLINE GIV') !== -1 || u.indexOf('CYBERGRANTS') !== -1 || u.indexOf('BENEVITY') !== -1) return 'Corporate Matching';
  if (u.indexOf('PAYPAL') !== -1) return 'PayPal';
  if (u.indexOf('ETSY') !== -1) return 'Etsy';
  if (u.indexOf('ZELLE') !== -1) return 'Zelle';
  if (u.indexOf('DOUBLE GOOD') !== -1 || u.indexOf('FUNDRAISER') !== -1) return 'Fundraiser';
  if (u.indexOf('MDEPOSIT') !== -1 || u.indexOf('DEPOSIT') !== -1 || u.indexOf('TELE TRF') !== -1) return 'Cash / Check Deposit';
  if (u.indexOf('SSC VENDOR') !== -1) return 'Appearance / EFT';
  if (u.indexOf('RETURN') !== -1) return 'Merchant Return';
  return 'Other';
}

function classifyRocklandExpenseCat_(text) {
  var u = String(text || '').toUpperCase();
  if (u.indexOf('SQSP') !== -1 || u.indexOf('SQUARESPACE') !== -1) return 'Website / Domain (Recurring)';
  if (u.indexOf('NCOURT') !== -1 || u.indexOf('MAOFFICE OF AT') !== -1) return 'Gov / Filing Fees (Recurring)';
  if (u.indexOf('AMAZON') !== -1 || u.indexOf('AMZN') !== -1) return 'Supplies & Gear';
  if (u.indexOf('STAPLES') !== -1 || u.indexOf('MICHAELS') !== -1) return 'Print & Craft Supplies';
  if (u.indexOf('HOME DEPOT') !== -1 || u.indexOf('LOWES') !== -1) return 'Build & Hardware';
  if (u.indexOf('U-HAUL') !== -1 || u.indexOf('SUNBELT') !== -1) return 'Transport & Rental';
  if (u.indexOf('PROJECT PURPLE') !== -1 || u.indexOf('LUSTGARTEN') !== -1 || u.indexOf('SWEET PEAS') !== -1 || u.indexOf('N-LOREM') !== -1) return 'Charity Disbursement';
  return 'Bank Debit / Operating';
}

function syncRocklandEmailAlerts(daysBack) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var depSh = ss.getSheetByName('Bank Deposits');
  var expSh = ss.getSheetByName('Expenses');
  var setSh = ss.getSheetByName('Settings');
  var days = Number(daysBack || 30);
  if (isNaN(days) || days < 1) days = 30;

  var props = PropertiesService.getScriptProperties();
  var processedRaw = props.getProperty('ROCKLAND_PROCESSED_MSG_IDS') || '[]';
  var processedIds = [];
  try { processedIds = JSON.parse(processedRaw); } catch (e) { processedIds = []; }
  var processedSet = {};
  processedIds.forEach(function(id) { processedSet[id] = true; });

  // Build existing signature sets for deduplication
  var depSigs = {};
  if (depSh && depSh.getLastRow() > 1) {
    var dVals = depSh.getDataRange().getValues();
    var dh = dVals[0].map(function(x) { return String(x || '').trim(); });
    var dDateCol = dh.indexOf('Date'), dAmtCol = dh.indexOf('Amount'), dSrcCol = dh.indexOf('Source');
    for (var di = 1; di < dVals.length; di++) {
      var dd = dDateCol >= 0 ? (dVals[di][dDateCol] instanceof Date ? Utilities.formatDate(dVals[di][dDateCol], 'America/New_York', 'yyyy-MM-dd') : String(dVals[di][dDateCol] || '').trim()) : '';
      var da = dAmtCol >= 0 ? Number(String(dVals[di][dAmtCol] || 0).replace(/[^0-9.-]/g, '')).toFixed(2) : '0.00';
      var ds = dSrcCol >= 0 ? String(dVals[di][dSrcCol] || '').trim().toLowerCase().slice(0, 24) : '';
      if (dd && da !== '0.00') depSigs[dd + '|' + da + '|' + ds] = true;
    }
  }
  var expSigs = {};
  if (expSh && expSh.getLastRow() > 1) {
    var eVals = expSh.getDataRange().getValues();
    var eh = eVals[0].map(function(x) { return String(x || '').trim(); });
    var eDateCol = eh.indexOf('Expense Date'), eAmtCol = eh.indexOf('Amount'), eVenCol = eh.indexOf('Vendor / Payee');
    for (var ei = 1; ei < eVals.length; ei++) {
      var ed = eDateCol >= 0 ? (eVals[ei][eDateCol] instanceof Date ? Utilities.formatDate(eVals[ei][eDateCol], 'America/New_York', 'yyyy-MM-dd') : String(eVals[ei][eDateCol] || '').trim()) : '';
      var ea = eAmtCol >= 0 ? Number(String(eVals[ei][eAmtCol] || 0).replace(/[^0-9.-]/g, '')).toFixed(2) : '0.00';
      var ev = eVenCol >= 0 ? String(eVals[ei][eVenCol] || '').trim().toLowerCase().slice(0, 24) : '';
      if (ed && ea !== '0.00') expSigs[ed + '|' + ea + '|' + ev] = true;
    }
  }

  var query = '(from:rocklandtrust.com OR "Rockland Trust") newer_than:' + days + 'd';
  var threads = GmailApp.search(query, 0, 50);
  var addedDeposits = 0;
  var addedExpenses = 0;
  var skipped = 0;
  var latestBal = null;
  var latestBalDate = '';

  threads.forEach(function(thread) {
    thread.getMessages().forEach(function(msg) {
      var msgId = msg.getId();
      if (processedSet[msgId]) {
        skipped++;
        return;
      }
      var subj = String(msg.getSubject() || '');
      var body = String(msg.getPlainBody() || '').replace(/\s+/g, ' ').trim();
      if (!body) body = String(msg.getBody() || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      var combined = (subj + ' ' + body);

      // Extract balance if present
      var balMatch = combined.match(/(?:available|current|account)\s+balance[^\$]{0,25}\$([0-9,]+\.\d{2})/i);
      if (balMatch) {
        var parsedBal = parseFloat(balMatch[1].replace(/,/g, ''));
        if (!isNaN(parsedBal)) {
          latestBal = parsedBal;
          latestBalDate = Utilities.formatDate(msg.getDate(), 'America/New_York', 'MMM d, yyyy');
        }
      }

      // Extract transaction amount
      var amtMatch = combined.match(/(?:amount|deposit|credit|debit|withdrawal|purchase|payment|transaction)[^\$]{0,30}\$([0-9,]+\.\d{2})/i) || combined.match(/\$([0-9,]+\.\d{2})/);
      if (!amtMatch) {
        processedSet[msgId] = true;
        processedIds.push(msgId);
        return;
      }
      var amt = parseFloat(amtMatch[1].replace(/,/g, ''));
      if (isNaN(amt) || amt <= 0) {
        processedSet[msgId] = true;
        processedIds.push(msgId);
        return;
      }

      // Extract date or fallback to email date
      var txDate = Utilities.formatDate(msg.getDate(), 'America/New_York', 'yyyy-MM-dd');
      var dtMatch = combined.match(/\b(20\d{2}-\d{2}-\d{2})\b/) || combined.match(/\b(\d{1,2}\/\d{1,2}\/20\d{2})\b/);
      if (dtMatch) {
        if (dtMatch[1].indexOf('/') !== -1) {
          var p = dtMatch[1].split('/');
          txDate = p[2] + '-' + ('0' + p[0]).slice(-2) + '-' + ('0' + p[1]).slice(-2);
        } else {
          txDate = dtMatch[1];
        }
      }

      // Determine credit vs debit
      var lower = combined.toLowerCase();
      var isCredit = /\b(deposit|credit|direct deposit|incoming|received|refund|ach credit)\b/.test(lower) && !/\b(debit|withdrawal|purchase|pos|check\s+#?\d+)\b/.test(lower);

      // Extract merchant / source description
      var descMatch = combined.match(/(?:merchant|description|from|at|payee|source)[:\s]+([A-Za-z0-9 &*#'./-]{3,55})/i);
      var sourceName = descMatch ? descMatch[1].trim() : subj.replace(/Rockland Trust\s*-?\s*/i, '').trim().slice(0, 55) || 'Rockland Trust Alert';
      var sig = txDate + '|' + amt.toFixed(2) + '|' + sourceName.toLowerCase().slice(0, 24);

      if (isCredit) {
        if (depSigs[sig]) {
          skipped++;
        } else if (depSh) {
          var dh2 = depSh.getRange(1, 1, 1, depSh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
          var depObj = {
            'Deposit ID': 'DEP-ML-' + Date.now().toString().slice(-5),
            'Date': txDate,
            'Year': txDate.slice(0, 4),
            'Source': sourceName,
            'Channel': classifyRocklandChannel_(combined),
            'Account': 'Rockland Trust **6440',
            'Amount': amt.toFixed(2),
            'Notes': 'Auto-imported from Rockland Trust email alert: ' + subj.slice(0, 80)
          };
          depSh.appendRow(dh2.map(function(col) { return depObj[col] || ''; }));
          depSigs[sig] = true;
          addedDeposits++;
        }
      } else {
        if (expSigs[sig]) {
          skipped++;
        } else if (expSh) {
          var eh2 = expSh.getRange(1, 1, 1, expSh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
          var expObj = {
            'Expense ID': 'EXP-ML-' + Date.now().toString().slice(-5),
            'Expense Date': txDate,
            'Vendor / Payee': sourceName,
            'Category': classifyRocklandExpenseCat_(combined),
            'Purpose / Event Description': subj.slice(0, 80),
            'Amount': amt.toFixed(2),
            'Payment Method': 'Rockland Trust **6440',
            'Notes': 'Auto-imported from Rockland Trust email alert'
          };
          expSh.appendRow(eh2.map(function(col) { return expObj[col] || ''; }));
          expSigs[sig] = true;
          addedExpenses++;
        }
      }

      processedSet[msgId] = true;
      processedIds.push(msgId);
    });
  });

  if (latestBal !== null && setSh) {
    var sv = setSh.getDataRange().getValues();
    var rBal = -1, rAsOf = -1;
    for (var si = 1; si < sv.length; si++) {
      var sk = String(sv[si][0] || '').trim().toLowerCase();
      if (sk === 'verified bank balance') rBal = si + 1;
      if (sk === 'verified bank as of') rAsOf = si + 1;
    }
    if (rBal > 0) setSh.getRange(rBal, 2).setValue(latestBal.toFixed(2));
    if (rAsOf > 0 && latestBalDate) setSh.getRange(rAsOf, 2).setValue(latestBalDate + ' (Email Alert)');
  }

  // Keep last 500 processed message IDs
  if (processedIds.length > 500) processedIds = processedIds.slice(processedIds.length - 500);
  props.setProperty('ROCKLAND_PROCESSED_MSG_IDS', JSON.stringify(processedIds));
  saveSettingValue_(ss, 'Last Rockland Sync', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMM d, h:mm a'), 'Automated Rockland email sync');

  return {
    ok: true,
    addedDeposits: addedDeposits,
    addedExpenses: addedExpenses,
    skipped: skipped,
    updatedBalance: latestBal
  };
}

function saveSettingValue_(ss, keyLabel, val, note) {
  var sSh = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
  var sv = sSh.getLastRow() >= 1 ? sSh.getDataRange().getValues() : [];
  var target = String(keyLabel || '').trim().toLowerCase();
  for (var i = 1; i < sv.length; i++) {
    if (String(sv[i][0] || '').trim().toLowerCase() === target) {
      sSh.getRange(i + 1, 2).setValue(val);
      if (note) sSh.getRange(i + 1, 3).setValue(note);
      return;
    }
  }
  sSh.appendRow([keyLabel, val, note || '']);
}

// ============================================================================
// ZEFFY AUTOMATED EMAIL PARSER (Donations, Show-Floor Tap-to-Pay & Dues)
// ============================================================================
function syncZeffyEmailAlerts(daysBack) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var donSh = ss.getSheetByName('Donations');
  var duesSh = ss.getSheetByName('Membership Dues');
  var memSh = ss.getSheetByName('Members');
  var props = PropertiesService.getScriptProperties();

  var processedRaw = props.getProperty('ZEFFY_PROCESSED_MSG_IDS') || '[]';
  var processedIds = [];
  try { processedIds = JSON.parse(processedRaw); } catch (e) { processedIds = []; }
  var processedSet = {};
  processedIds.forEach(function(id) { processedSet[id] = true; });

  var donSigs = {};
  if (donSh && donSh.getLastRow() > 1) {
    var dv = donSh.getDataRange().getValues();
    var dh = dv[0].map(function(x) { return String(x || '').trim(); });
    var dDateIdx = dh.indexOf('Donation Date') >= 0 ? dh.indexOf('Donation Date') : dh.indexOf('Date');
    var dAmtIdx = dh.indexOf('Amount');
    var dSrcIdx = dh.indexOf('Donor / Source') >= 0 ? dh.indexOf('Donor / Source') : dh.indexOf('Source');
    for (var i = 1; i < dv.length; i++) {
      var sigD = String(dv[i][dDateIdx] || '').slice(0, 10) + '|' + Number(dv[i][dAmtIdx] || 0).toFixed(2) + '|' + String(dv[i][dSrcIdx] || '').toLowerCase().slice(0, 24);
      donSigs[sigD] = true;
    }
  }

  var duesSigs = {};
  if (duesSh && duesSh.getLastRow() > 1) {
    var uv = duesSh.getDataRange().getValues();
    var uh = uv[0].map(function(x) { return String(x || '').trim(); });
    var uDateIdx = uh.indexOf('Payment Date');
    var uAmtIdx = uh.indexOf('Amount');
    var uNameIdx = uh.indexOf('Member Name');
    for (var ui = 1; ui < uv.length; ui++) {
      var sigU = String(uv[ui][uDateIdx] || '').slice(0, 10) + '|' + Number(uv[ui][uAmtIdx] || 0).toFixed(2) + '|' + String(uv[ui][uNameIdx] || '').toLowerCase().slice(0, 24);
      duesSigs[sigU] = true;
    }
  }

  var days = Math.max(1, Math.min(90, Number(daysBack || 30)));
  var threads = GmailApp.search('(from:zeffy.com OR "zeffy") newer_than:' + days + 'd', 0, 50);
  var addedDonations = 0, addedDues = 0, matchedMembers = 0, skipped = 0;

  threads.forEach(function(th) {
    th.getMessages().forEach(function(msg) {
      var msgId = msg.getId();
      if (processedSet[msgId]) { skipped++; return; }

      var subj = String(msg.getSubject() || '');
      var body = String(msg.getPlainBody() || '');
      var combined = subj + '\n' + body;
      var lower = combined.toLowerCase();

      // Skip payout transfers to bank (handled by Rockland Trust alerts) or non-payment emails
      if (lower.indexOf('payout') !== -1 || lower.indexOf('bank transfer') !== -1 || lower.indexOf('deposited into your bank') !== -1) {
        processedSet[msgId] = true;
        processedIds.push(msgId);
        skipped++;
        return;
      }

      var amtMatch = combined.match(/\$\s*([0-9,]+\.[0-9]{2})/) || combined.match(/(?:amount|total|paid|donation)[:\s]*\$\s*([0-9,]+(?:\.[0-9]{2})?)/i);
      if (!amtMatch) {
        processedSet[msgId] = true;
        processedIds.push(msgId);
        skipped++;
        return;
      }
      var amt = parseFloat(amtMatch[1].replace(/,/g, ''));
      if (isNaN(amt) || amt <= 0) { skipped++; return; }

      var txDate = Utilities.formatDate(msg.getDate(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
      var txYear = txDate.slice(0, 4);

      var nameMatch = combined.match(/(?:donor|member|payer|supporter|from|name)[:\s]+([A-Za-z][A-Za-z .'-]{1,45})/i) ||
                      combined.match(/([A-Za-z][A-Za-z .'-]{1,40})\s+(?:donated|paid|contributed|just made a payment)/i);
      var payerName = nameMatch ? nameMatch[1].trim() : 'Zeffy Supporter';

      var emailMatches = combined.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
      var payerEmail = '';
      for (var em = 0; em < emailMatches.length; em++) {
        var cand = emailMatches[em].toLowerCase();
        if (cand.indexOf('zeffy.com') === -1 && cand.indexOf('maghostbusters.com') === -1) {
          payerEmail = cand;
          break;
        }
      }

      var campMatch = combined.match(/(?:campaign|form|event)[:\s]+([^\n\r]{3,60})/i);
      var campaign = campMatch ? campMatch[1].trim() : subj.slice(0, 60);

      var isDues = (lower.indexOf('dues') !== -1 || lower.indexOf('membership') !== -1) && amt >= 50;
      var sig = txDate + '|' + amt.toFixed(2) + '|' + payerName.toLowerCase().slice(0, 24);

      if (isDues && duesSh) {
        if (duesSigs[sig]) {
          skipped++;
        } else {
          var matchedName = '';
          if (memSh && memSh.getLastRow() > 1) {
            var mv = memSh.getDataRange().getValues();
            var mh = mv[0].map(function(x) { return String(x || '').trim(); });
            var nCol = mh.indexOf('Full Name');
            var eCol = mh.indexOf('Email');
            var duesCol = mh.indexOf('Dues Paid');
            var obCol = mh.indexOf('Onboarding');
            for (var mi = 1; mi < mv.length; mi++) {
              var mName = nCol >= 0 ? String(mv[mi][nCol] || '').trim() : '';
              var mEmail = eCol >= 0 ? String(mv[mi][eCol] || '').trim().toLowerCase() : '';
              if ((payerEmail && mEmail === payerEmail) || (mName && payerName.toLowerCase() === mName.toLowerCase())) {
                matchedName = mName;
                if (duesCol >= 0) {
                  var curDues = String(mv[mi][duesCol] || '').trim();
                  if (curDues.indexOf(txYear) === -1) {
                    var nextDues = curDues ? (curDues + ', ' + txYear) : txYear;
                    memSh.getRange(mi + 1, duesCol + 1).setValue(nextDues);
                  }
                }
                if (obCol >= 0) {
                  var curOb = String(mv[mi][obCol] || '');
                  var step8 = '$100 annual dues collected & Discord role updated';
                  if (curOb && curOb.indexOf(step8 + ':0') !== -1) {
                    memSh.getRange(mi + 1, obCol + 1).setValue(curOb.replace(step8 + ':0', step8 + ':1'));
                  }
                }
                matchedMembers++;
                break;
              }
            }
          }
          var duesId = 'DUE-ZF-' + Date.now().toString().slice(-5);
          duesSh.appendRow([
            duesId,
            matchedName || payerName,
            payerEmail,
            txYear,
            amt.toFixed(2),
            txDate,
            'Zeffy',
            matchedName ? 'Matched' : 'Unmatched',
            msgId.slice(0, 14),
            'Auto-imported from Zeffy email: ' + subj.slice(0, 60)
          ]);
          duesSigs[sig] = true;
          addedDues++;
        }
      } else if (donSh) {
        if (donSigs[sig]) {
          skipped++;
        } else {
          var dh2 = donSh.getRange(1, 1, 1, donSh.getLastColumn()).getValues()[0].map(function(x) { return String(x || '').trim(); });
          var donObj = {
            'Donation ID': 'DON-ZF-' + Date.now().toString().slice(-5),
            'Donation Date': txDate,
            'Date': txDate,
            'Year': txYear,
            'Donor / Source': payerName,
            'Source': payerName,
            'Channel': 'Zeffy',
            'Donation Type': 'Zeffy',
            'Amount': amt.toFixed(2),
            'Notes': 'Auto-imported from Zeffy email (' + campaign + ')'
          };
          donSh.appendRow(dh2.map(function(col) { return donObj[col] || ''; }));
          donSigs[sig] = true;
          addedDonations++;
        }
      }

      processedSet[msgId] = true;
      processedIds.push(msgId);
    });
  });

  if (processedIds.length > 500) processedIds = processedIds.slice(processedIds.length - 500);
  props.setProperty('ZEFFY_PROCESSED_MSG_IDS', JSON.stringify(processedIds));
  saveSettingValue_(ss, 'Last Zeffy Sync', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMM d, h:mm a'), 'Automated Zeffy email sync');

  if (addedDonations > 0 || addedDues > 0) {
    try { clearExecCache(); } catch (e) {}
  }

  return {
    ok: true,
    addedDonations: addedDonations,
    addedDues: addedDues,
    matchedMembers: matchedMembers,
    skipped: skipped
  };
}

function syncAllFinanceEmailAlerts(daysBack) {
  var z = syncZeffyEmailAlerts(daysBack || 30);
  var intakeRes = { added: 0 };
  try { intakeRes = processAddToIntakeEmails_(); } catch (e) { Logger.log('Add-to-Intake watcher skipped: ' + e); }
  try { sendMonthlyAdoptionDigest_(); } catch (e2) { Logger.log('Monthly adoption digest skipped: ' + e2); }
  return {
    ok: true,
    addedDonations: z.addedDonations || 0,
    addedDues: z.addedDues || 0,
    matchedMembers: z.matchedMembers || 0,
    skipped: z.skipped || 0,
    addedIntakes: intakeRes.added || 0
  };
}

function installRocklandAlertTrigger() {
  var existing = ScriptApp.getProjectTriggers();
  for (var i = 0; i < existing.length; i++) {
    if (existing[i].getHandlerFunction() === 'syncAllFinanceEmailAlerts') {
      return { ok: true, alreadyInstalled: true, message: 'Hourly Zeffy email auto-sync trigger is already active.' };
    }
    if (existing[i].getHandlerFunction() === 'syncRocklandEmailAlerts') {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }
  ScriptApp.newTrigger('syncAllFinanceEmailAlerts')
    .timeBased()
    .everyHours(1)
    .create();
  return { ok: true, alreadyInstalled: false, message: 'Hourly Zeffy email auto-sync trigger installed!' };
}

function callGemini_(promptText, extraParts, expectJson) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    return {
      ok: false,
      missingKey: true,
      message: 'No Gemini API key configured yet. Open Settings (⚙️) to paste your free Google AI Studio key.'
    };
  }
  var parts = [{ text: String(promptText || '') }];
  if (Array.isArray(extraParts)) {
    extraParts.forEach(function(p) { parts.push(p); });
  }
  var payload = {
    contents: [{ parts: parts }],
    generationConfig: { temperature: expectJson ? 0.1 : 0.5 }
  };
  if (expectJson) payload.generationConfig.responseMimeType = 'application/json';
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
  try {
    var resp = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
    var code = resp.getResponseCode();
    var body = JSON.parse(resp.getContentText() || '{}');
    if (code >= 400) {
      return { ok: false, message: (body.error && body.error.message) ? body.error.message : ('Gemini API error ' + code) };
    }
    var txt = (body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts && body.candidates[0].content.parts[0] && body.candidates[0].content.parts[0].text) || '';
    if (expectJson) {
      return { ok: true, data: JSON.parse(txt || '{}') };
    }
    return { ok: true, text: String(txt || '').trim() };
  } catch (err) {
    return { ok: false, message: 'AI request failed: ' + err.message };
  }
}

function scanReceiptWithGemini_(dataUrl, fallbackMime) {
  var raw = String(dataUrl || '');
  var b64 = raw;
  var mime = fallbackMime || 'image/jpeg';
  var m = raw.match(/^data:([^;]+);base64,(.+)$/);
  if (m) {
    mime = m[1];
    b64 = m[2];
  }
  if (!b64 || b64.length < 32) {
    return { ok: false, message: 'Attach a receipt image or PDF first.' };
  }
  var promptText = 'Extract the receipt details as strict JSON with keys: vendor (string, store/merchant name), date (string YYYY-MM-DD, or empty if unclear), total (string like "42.50", final total paid), category (one of: "Slime Lab Materials", "Project / Prop Build", "Show Food & Parking", "Merchandise Purchase", "Booth & Logistics", "Booth Graphics", "Software & Web", "Supplies", "Other"), description (short 4-8 word summary of items bought). Return ONLY raw JSON.';
  var res = callGemini_(promptText, [{ inline_data: { mime_type: mime, data: b64 } }], true);
  if (!res.ok) return res;
  var p = res.data || {};
  return {
    ok: true,
    vendor: String(p.vendor || '').trim(),
    date: String(p.date || '').trim(),
    total: p.total !== undefined && p.total !== null ? String(p.total).replace(/[^0-9.]/g, '') : '',
    category: String(p.category || '').trim(),
    description: String(p.description || '').trim()
  };
}

function aiParseInquiry_(rawText) {
  var txt = String(rawText || '').trim();
  if (!txt) return { ok: false, message: 'Paste an organizer email or DM first.' };
  var promptText = 'Extract event inquiry details for Massachusetts Ghostbusters from the message below as strict JSON with keys: eventName, startDate (YYYY-MM-DD or empty), endDate (YYYY-MM-DD or empty), venue, streetAddress, city, state (2-letter code like MA), eventType (one of: "Charity Event", "Community Appearance", "Parade", "Comic Con / Expo", "Private Party", "Corporate Event", "School / Library", "Other"), estFee (numeric string like "250" or "0"), contactName, contactEmail, contactPhone, notes (brief summary of times, parking, or special requests). Return ONLY raw JSON.\n\nMESSAGE:\n' + txt.slice(0, 6000);
  var res = callGemini_(promptText, [], true);
  if (!res.ok) return res;
  return { ok: true, fields: res.data || {} };
}

function aiDraftEventPost_(data) {
  var mode = String(data.mode || 'crew');
  var evt = data.eventObj || {};
  var rsvps = Array.isArray(data.rsvpNames) ? data.rsvpNames : [];
  var props = Array.isArray(data.propNames) ? data.propNames : [];
  var instruction = (mode === 'recap')
    ? 'Write a warm, upbeat public Facebook/Instagram thank-you recap post for Massachusetts Ghostbusters (a 501(c)(3) charity Ghostbusters group). Thank the host/venue, mention highlights if known, keep it 2 short paragraphs + 3 relevant hashtags. Ready to copy-paste.'
    : 'Write a crisp, high-energy Discord crew call-out post for Massachusetts Ghostbusters members. Include Event Name, Date, Location/Venue, Coordinator, Call/Parking Notes, who is currently signed up, and props needed/packed. Use clean Discord markdown (**bold**, bullet points). Ready to copy-paste.';
  var context = 'EVENT:\n' + JSON.stringify(evt) + '\nATTENDING CREW: ' + (rsvps.join(', ') || 'None yet') + '\nPROPS CHECKLIST: ' + (props.join(', ') || 'None listed');
  var res = callGemini_(instruction + '\n\n' + context, [], false);
  if (!res.ok) return res;
  return { ok: true, draft: res.text };
}

function aiParseStatement_(data) {
  var source = String(data.source || 'rockland').toLowerCase();
  var rawText = String(data.rawText || '').trim();
  var dataUrl = String(data.dataUrl || '');
  var parts = [];
  if (dataUrl) {
    var m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (m) {
      if (m[1].indexOf('text/') === 0 || m[1].indexOf('csv') !== -1) {
        try { rawText = Utilities.newBlob(Utilities.base64Decode(m[2])).getDataAsString(); } catch (e) {}
      } else {
        parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
      }
    }
  }
  if (!parts.length && !rawText) {
    return { ok: false, message: 'Upload a PDF/image/CSV or paste statement text first.' };
  }
  var promptText = (source === 'etsy')
    ? 'Parse this Etsy monthly report, order export, shipping/sale email, or screenshot for Massachusetts Ghostbusters (shop MAGhostbusters) as strict JSON: { orders: [{ orderId: "order number digits if shown else empty", date: "YYYY-MM-DD if shown else empty", title: "item or listing name", variation: "variation if shown else empty", sku: "sku if shown else empty", qty: 1, price: "item total or price numeric string e.g. 10.00 else empty", buyer: "buyer name if shown else empty" }] }. Include one entry per purchased item row; skip standalone fee/postage/payout summary lines. Return ONLY raw JSON.'
    : (source === 'zeffy')
    ? 'Parse this Zeffy statement/export for Massachusetts Ghostbusters as strict JSON: { endingBalance: "", asOfDate: "", transactions: [{ type: "donation" or "dues", date: "YYYY-MM-DD", name: "payer or donor name", email: "email if shown else empty", amount: "numeric string e.g. 100.00", category: "campaign or form name", notes: "short note" }] }. Mark type="dues" if it mentions membership or $100 annual dues, otherwise "donation". Skip payout transfers to bank. Return ONLY raw JSON.'
    : 'Parse this Rockland Trust bank statement for Massachusetts Ghostbusters as strict JSON: { endingBalance: "numeric string if shown else empty", asOfDate: "YYYY-MM-DD if shown else empty", transactions: [{ type: "deposit" or "expense", date: "YYYY-MM-DD", name: "merchant or deposit source", email: "", amount: "positive numeric string e.g. 45.00", category: "for expenses pick one of Props & Fabrication, Supplies, Travel & Parking, Software & Web, Merchandise, Food & Hospitality, Bank Debit / Operating, Other; for deposits pick Zeffy / Website, Cash / Show Floor, Benevity / Corporate, Check / Direct, Other", notes: "short description" }] }. Return ONLY raw JSON.';
  if (rawText) promptText += '\n\nSTATEMENT TEXT:\n' + rawText.slice(0, 24000);
  var res = callGemini_(promptText, parts, true);
  if (!res.ok) return res;
  var p = res.data || {};
  if (source === 'etsy') {
    return {
      ok: true,
      orders: Array.isArray(p.orders) ? p.orders : []
    };
  }
  return {
    ok: true,
    endingBalance: String(p.endingBalance || '').replace(/[^0-9.]/g, ''),
    asOfDate: String(p.asOfDate || '').trim(),
    transactions: Array.isArray(p.transactions) ? p.transactions : []
  };
}

function aiSummarizeBoardReport_(data) {
  var kind = String(data.kind || 'feedback');
  var summaryData = String(data.itemsSummary || '').trim();
  if (!summaryData) return { ok: false, message: 'No data available to summarize.' };
  var promptText = (kind === 'finance')
    ? 'Write a concise 4-5 bullet executive board & donor summary for Massachusetts Ghostbusters (501(c)(3) charity) based on these finance figures. Highlight key totals, net impact, and any notable spending or fundraising patterns in plain, clear language.\n\nDATA:\n' + summaryData.slice(0, 12000)
    : 'Summarize these Massachusetts Ghostbusters event feedback comments into 4-5 concise, actionable bullets for a board meeting (what went well, recurring logistics/parking/prop notes, and suggested improvements).\n\nFEEDBACK:\n' + summaryData.slice(0, 12000);
  var res = callGemini_(promptText, [], false);
  if (!res.ok) return res;
  return { ok: true, summary: res.text };
}

function aiMatchZeffyDues_(data) {
  var unmatched = Array.isArray(data.unmatchedRows) ? data.unmatchedRows : [];
  var roster = Array.isArray(data.memberRoster) ? data.memberRoster : [];
  if (!unmatched.length || !roster.length) return { ok: false, message: 'Nothing to match.' };
  var promptText = 'Match each unmatched Zeffy $100 dues payment to the most likely active Massachusetts Ghostbusters member (considering nicknames, last names, spouse names, or similar emails). Return strict JSON: { matches: [{ duesId: string, suggestedMember: exact Full Name from roster or "", confidence: "high"|"medium"|"low", reason: short 4-8 word explanation }] }. Only suggest a member if reasonably plausible, otherwise leave suggestedMember empty.\n\nUNMATCHED PAYMENTS:\n' + JSON.stringify(unmatched) + '\n\nACTIVE ROSTER:\n' + JSON.stringify(roster);
  var res = callGemini_(promptText, [], true);
  if (!res.ok) return res;
  var p = res.data || {};
  return { ok: true, matches: Array.isArray(p.matches) ? p.matches : [] };
}


// ============================================================================
// GOOGLE FORM -> EVENT INTAKE AUTO-SYNC (HIRE US FORM)
// ============================================================================
function setupHireUsGoogleForm() {
  var props = PropertiesService.getScriptProperties();
  var existingId = props.getProperty('HIREUS_FORM_ID');
  var form = existingId ? FormApp.openById(existingId) : FormApp.create('Massachusetts Ghostbusters — Event Request Form');

  if (!existingId) {
    form.setDescription(
      'Thank you for considering the Massachusetts Ghostbusters, Inc. (501(c)(3) non-profit) for your event! ' +
      'We require a charitable donation for appearances (typically $250 to $1,000+ depending on time, location, crew size, and setup). ' +
      'Note: We do not own a 1984 Ecto-1, though we can connect you with a friend who books his separately.'
    );
    form.setCollectEmail(false);
    form.setConfirmationMessage('Thank you! Your event request has been logged with our Executive Board. A coordinator will be in touch soon!');

    form.addTextItem().setTitle('Event Name').setRequired(true);
    form.addListItem().setTitle('Event Type').setChoiceValues([
      'Comic Con & Expo', 'Parade & Festival', 'Haunt & Appearance',
      'Brewery Event', 'Private Appearance', 'Photoshoot',
      'Community Event', 'Fundraiser'
    ]).setRequired(true);
    form.addDateItem().setTitle('Start Date').setRequired(true);
    form.addDateItem().setTitle('End Date (if multi-day)');
    form.addTextItem().setTitle('Event Times (Start - End)');
    form.addTextItem().setTitle('Venue Name').setRequired(true);
    form.addTextItem().setTitle('Street Address');
    form.addTextItem().setTitle('City & State').setRequired(true);
    form.addParagraphTextItem().setTitle('Indoor / Outdoor, Power & Parking Notes');
    form.addCheckboxItem().setTitle('Setup / Props Requested').setChoiceValues([
      'Roaming Ghostbusters',
      'Photo Op / Backdrop',
      'Containment Unit / Set Pieces',
      'Slime Lab',
      'Merch / Fundraising Table'
    ]);
    form.addMultipleChoiceItem().setTitle('Can MAGB Fundraise On-Site?').setChoiceValues([
      'Yes', 'No', 'Unsure — let us discuss'
    ]);
    form.addTextItem().setTitle('Estimated Charity Donation / Budget').setHelpText('Typical range: $250 - $1,000+');
    form.addTextItem().setTitle('Contact Name').setRequired(true);
    form.addTextItem().setTitle('Contact Email').setRequired(true);
    form.addTextItem().setTitle('Contact Phone');

    props.setProperty('HIREUS_FORM_ID', form.getId());
    props.setProperty('HIREUS_FORM_URL', form.getPublishedUrl());
  }

  var triggers = ScriptApp.getProjectTriggers();
  var hasTrig = triggers.some(function(t) { return t.getHandlerFunction() === 'onHireUsFormSubmit'; });
  if (!hasTrig) {
    ScriptApp.newTrigger('onHireUsFormSubmit').forForm(form).onFormSubmit().create();
  }

  Logger.log('Hire Us Form Edit URL: ' + form.getEditUrl());
  Logger.log('Hire Us Form Public / Embed URL: ' + form.getPublishedUrl());
  return { ok: true, formId: form.getId(), editUrl: form.getEditUrl(), publishedUrl: form.getPublishedUrl() };
}

function onHireUsFormSubmit(e) {
  if (!e || !e.response) return;
  var answers = {};
  e.response.getItemResponses().forEach(function(ir) {
    var title = String(ir.getItem().getTitle() || '').trim();
    var val = ir.getResponse();
    answers[title] = Array.isArray(val) ? val.join(', ') : String(val || '').trim();
  });

  var eventName = answers['Event Name'] || 'Website Event Request';
  var startDate = answers['Start Date'] || '';
  var endDate = answers['End Date (if multi-day)'] || startDate;
  var contactName = answers['Contact Name'] || '';
  var contactEmail = answers['Contact Email'] || '';
  var contactPhone = answers['Contact Phone'] || '';
  var venueParts = [answers['Venue Name'], answers['Street Address'], answers['City & State']].filter(Boolean);
  var locationStr = venueParts.join(', ');
  var estFee = String(answers['Estimated Charity Donation / Budget'] || '').replace(/[^0-9.]/g, '');

  var ss = getSs_();
  var intakeSh = ss.getSheetByName('Event Intake');
  if (!intakeSh) return;

  // Duplicate guard (same Contact Email + Start Date in Event Intake)
  var intakeRows = readTab('Event Intake');
  var isDup = intakeRows.some(function(r) {
    return contactEmail &&
      String(r['Contact Email'] || '').trim().toLowerCase() === contactEmail.toLowerCase() &&
      String(r['Event Date Start'] || r['Proposed Date'] || '').slice(0, 10) === startDate.slice(0, 10);
  });
  if (isDup) return;

  // Date conflict check against Events
  var conflicts = [];
  if (startDate) {
    readTab('Events').forEach(function(ev) {
      var evStart = String(ev['Start Date'] || '').slice(0, 10);
      var evEnd = String(ev['End Date'] || evStart).slice(0, 10);
      var st = String(ev['Status'] || '').toLowerCase();
      if (st === 'cancelled') return;
      if (evStart && startDate <= (evEnd || evStart) && (endDate || startDate) >= evStart) {
        conflicts.push(ev['Event Name'] || evStart);
      }
    });
  }

  var noteLines = [];
  if (conflicts.length) noteLines.push('⚠️ DATE CONFLICT with: ' + conflicts.join(', '));
  if (answers['Event Times (Start - End)']) noteLines.push('Times: ' + answers['Event Times (Start - End)']);
  if (answers['Setup / Props Requested']) noteLines.push('Setup/Props: ' + answers['Setup / Props Requested']);
  if (answers['Can MAGB Fundraise On-Site?']) noteLines.push('On-Site Fundraising: ' + answers['Can MAGB Fundraise On-Site?']);
  if (answers['Indoor / Outdoor, Power & Parking Notes']) noteLines.push('Logistics: ' + answers['Indoor / Outdoor, Power & Parking Notes']);

  var reqId = 'REQ-' + String(intakeRows.length + 1).padStart(3, '0');
  var rowObj = {
    'Request ID': reqId,
    'Stage': 'New Request',
    'Event Name': eventName,
    'Event Date Start': startDate,
    'Event Date End': endDate,
    'Proposed Date': startDate,
    'Event Type': answers['Event Type'] || '',
    'Location / Venue': locationStr,
    'Organizer / Contact': contactName,
    'Contact Email': contactEmail,
    'Contact Phone': contactPhone,
    'Estimated Fee / Donation': estFee,
    'Notes': noteLines.join(' | ')
  };

  var headers = intakeSh.getRange(1, 1, 1, intakeSh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  var newRow = headers.map(function(h) { return rowObj.hasOwnProperty(h) ? rowObj[h] : ''; });
  intakeSh.appendRow(newRow);
  try { fbWriteDoc_('intake', reqId, rowObj); } catch (_fbE1) {}

  // Add Executive Alert so the Bell badge lights up
  var alertSh = ss.getSheetByName('Alerts');
  if (alertSh) {
    var aHeaders = alertSh.getRange(1, 1, 1, alertSh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
    var aObj = {
      'Alert ID': 'ALT-' + Date.now().toString().slice(-6),
      'Title': 'New Event Request: ' + eventName,
      'Message': (startDate ? startDate + ' • ' : '') + (locationStr || 'Location TBD') + (conflicts.length ? ' (⚠️ Date conflict)' : '') + ' — waiting in Intake & Wish List.',
      'Audience': 'Executive Board',
      'Created At': new Date().toISOString(),
      'Created By': 'Hire Us Form',
      'Status': 'Active'
    };
    alertSh.appendRow(aHeaders.map(function(h) { return aObj.hasOwnProperty(h) ? aObj[h] : ''; }));
    try { fbWriteDoc_('alerts', aObj['Alert ID'], aObj); } catch (_fbE2) {}
  }

  // Notify Executive inbox
  try {
    var coordEmail = 'events@maghostbusters.com';
    MailApp.sendEmail(
      coordEmail,
      'MAGB New Event Request: ' + eventName + (startDate ? ' (' + startDate + ')' : ''),
      'A new Hire Us form submission was added to Intake & Wish List (Stage: New Request):\n\n' +
      'Event: ' + eventName + '\n' +
      'Date: ' + startDate + (endDate && endDate !== startDate ? ' to ' + endDate : '') + '\n' +
      'Location: ' + locationStr + '\n' +
      'Contact: ' + contactName + ' (' + contactEmail + (contactPhone ? ', ' + contactPhone : '') + ')\n' +
      'Est. Donation: ' + (estFee ? '$' + estFee : 'Not specified') + '\n' +
      (noteLines.length ? 'Details: ' + noteLines.join('\n') + '\n' : '') +
      '\nOpen the MAGB Executive Portal -> Events -> Intake & Wish List to review and promote.'
    );
  } catch (err1) {}

  // Auto-reply confirmation to Organizer
  if (contactEmail && contactEmail.indexOf('@') !== -1) {
    try {
      MailApp.sendEmail(
        contactEmail,
        'Massachusetts Ghostbusters — Event Request Received (' + eventName + ')',
        'Hi ' + (contactName || 'there') + ',\n\n' +
        'Thank you for reaching out to the Massachusetts Ghostbusters, Inc.! We received your event request for "' + eventName + '"' +
        (startDate ? ' on ' + startDate : '') + '.\n\n' +
        'Our volunteer Executive Board will review your request and follow up soon to discuss availability, setup, and charitable donation details.\n\n' +
        'Best,\nMassachusetts Ghostbusters, Inc.\nhttps://www.maghostbusters.com'
      );
    } catch (err2) {}
  }
}


function notifyCrewEvent_(data) {
  var evName = String(data.eventName || 'New MAGB Event').trim();
  var startDate = String(data.startDate || '').trim();
  var endDate = String(data.endDate || '').trim();
  var location = String(data.location || 'TBD').trim();
  var evType = String(data.eventType || '').trim();
  var notes = String(data.notes || '').trim();

  var members = readTab('Members');
  var seen = {};
  var bcc = [];
  members.forEach(function(m) {
    var st = String(m['Status'] || '').trim().toLowerCase();
    var em = String(m['Email Address'] || '').trim();
    if (!em || em.indexOf('@') === -1) return;
    if (st === 'active' || st === 'rookie') {
      var low = em.toLowerCase();
      if (!seen[low]) { seen[low] = true; bcc.push(em); }
    }
  });
  if (!bcc.length) return { ok: false, message: 'No Active or Rookie member email addresses found on the Members tab.' };

  var dateStr = startDate + (endDate && endDate !== startDate ? ' to ' + endDate : '');
  var body =
    'Hey Ghostbusters!\n\n' +
    'A new official event is open for RSVPs:\n\n' +
    'Event: ' + evName + '\n' +
    (dateStr ? 'Date: ' + dateStr + '\n' : '') +
    (evType ? 'Type: ' + evType + '\n' : '') +
    'Location: ' + location + '\n' +
    (notes ? 'Details: ' + notes + '\n' : '') +
    '\nOpen the MAGB Member App to RSVP and check crew details!\n\n' +
    '— Massachusetts Ghostbusters Executive Board';

  MailApp.sendEmail({
    to: 'events@maghostbusters.com',
    bcc: bcc.join(','),
    subject: 'MAGB Event Call: ' + evName + (startDate ? ' (' + startDate + ')' : ''),
    body: body
  });
  return { ok: true, count: bcc.length, message: 'Emailed ' + bcc.length + ' Active & Rookie member(s)!' };
}

var TASK_ATTACHMENTS_FOLDER_ID = '1U9M8-zizuQ6k23BGx2joKxsspc_HlY01';
function saveTaskAttachments_(rawList) {
  if (!Array.isArray(rawList) || !rawList.length) return [];
  var folder = null;
  var out = [];
  for (var i = 0; i < rawList.length; i++) {
    var item = rawList[i] || {};
    var name = String(item.name || 'attachment').replace(/[^a-zA-Z0-9._ -]/g, '_').trim() || ('attachment_' + (i + 1));
    var dataUrl = String(item.dataUrl || '');
    if (dataUrl.indexOf('data:') === 0 && dataUrl.indexOf(',') !== -1) {
      if (!folder) folder = DriveApp.getFolderById(TASK_ATTACHMENTS_FOLDER_ID);
      var parts = dataUrl.split(',');
      var mime = (parts[0].match(/data:([^;]+);/) || [])[1] || String(item.mime || 'application/octet-stream');
      var bytes = Utilities.base64Decode(parts[1]);
      var blob = Utilities.newBlob(bytes, mime, Date.now() + '_' + name);
      var file = folder.createFile(blob);
      try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
      out.push({ name: name, url: file.getUrl(), mime: mime, fileId: file.getId() });
    } else if (item.url && String(item.url).indexOf('http') === 0) {
      out.push({ name: name, url: String(item.url), mime: String(item.mime || ''), fileId: String(item.fileId || '') });
    }
  }
  return out;
}
function getOrCreateTasksSheet_(ss) {
  var sh = ss.getSheetByName('Tasks');
  if (!sh) {
    sh = ss.insertSheet('Tasks');
    sh.appendRow(['Task ID', 'Title', 'Details', 'Assigned To Name', 'Assigned To Email', 'Assigned To Secondary Email', 'Assigned By Name', 'Assigned By Email', 'Due Date', 'Event Name', 'Status', 'Created Date', 'Completed Date', 'Last Reminded', 'Replies JSON', 'Group ID', 'Attachments JSON']);
  } else {
    if (sh.getLastColumn() < 16) sh.getRange(1, 16).setValue('Group ID');
    if (sh.getLastColumn() < 17) sh.getRange(1, 17).setValue('Attachments JSON');
  }
  return sh;
}
function findTaskRow_(sh, taskId) {
  var target = String(taskId || '').trim();
  if (!target) return -1;
  var vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === target) return i + 1;
  }
  return -1;
}
function readTabObjs_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh) return [];
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  var hdrs = vals[0].map(function(h) { return String(h || '').trim(); });
  var out = [];
  for (var i = 1; i < vals.length; i++) {
    var obj = {};
    for (var j = 0; j < hdrs.length; j++) {
      if (hdrs[j]) obj[hdrs[j]] = vals[i][j];
    }
    out.push(obj);
  }
  return out;
}
function sendTaskEmails_(recipients, subject, bodyText) {
  var unique = {};
  var list = [];
  (recipients || []).forEach(function(e) {
    var clean = String(e || '').trim().toLowerCase();
    if (clean && clean.indexOf('@') > 0 && !unique[clean]) {
      unique[clean] = true;
      list.push(clean);
    }
  });
  if (!list.length) return [];
  try {
    MailApp.sendEmail({ to: list.join(','), subject: subject, body: bodyText });
  } catch (e) {
    Logger.log('sendTaskEmails_ error: ' + e);
  }
  return list;
}


// === v1.7.69 APPS SCRIPT -> FIRESTORE REST BRIDGE (FREE, ZERO SERVICE-ACCOUNT KEYS) ===
var MAGB_FB_PROJECT_ID = 'magb-suite';

function fbToValue_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    if (!isFinite(v)) return { stringValue: String(v) };
    return (Math.floor(v) === v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  if (v instanceof Date && !isNaN(v.getTime())) return { stringValue: v.toISOString() };
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map(function(x) { return fbToValue_(x); }) } };
  }
  if (typeof v === 'object') {
    var mFields = {};
    Object.keys(v).forEach(function(k) {
      if (v[k] !== undefined && typeof v[k] !== 'function') mFields[k] = fbToValue_(v[k]);
    });
    return { mapValue: { fields: mFields } };
  }
  return { stringValue: String(v) };
}

function fbSafeId_(raw) {
  return String(raw || '').trim().replace(/[\/#?\[\]%]+/g, '_').replace(/\s+/g, '_').slice(0, 180) || ('doc_' + Date.now());
}

function fbWriteDoc_(collection, docId, obj) {
  try {
    if (!collection || !obj) return false;
    var safeId = fbSafeId_(docId);
    var fields = {};
    Object.keys(obj).forEach(function(k) {
      var val = obj[k];
      if (val === undefined || typeof val === 'function') return;
      fields[k] = fbToValue_(val);
    });
    fields['_updatedAt'] = { stringValue: new Date().toISOString() };
    var url = 'https://firestore.googleapis.com/v1/projects/' + MAGB_FB_PROJECT_ID +
      '/databases/(default)/documents/' + encodeURIComponent(collection) + '/' + encodeURIComponent(safeId);
    var res = UrlFetchApp.fetch(url, {
      method: 'patch',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      payload: JSON.stringify({ fields: fields }),
      muteHttpExceptions: true
    });
    var code = res.getResponseCode();
    if (code >= 200 && code < 300) return true;
    Logger.log('fbWriteDoc_ (' + collection + '/' + safeId + ') HTTP ' + code + ': ' + res.getContentText().slice(0, 200));
    return false;
  } catch (err) {
    Logger.log('fbWriteDoc_ error: ' + err);
    return false;
  }
}

function syncAllSheetToFirestore() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var map = {
    'Events': ['events', 'Event ID'],
    'Event Intake': ['intake', 'Request ID'],
    'Members': ['members', 'Member ID'],
    'Tasks': ['tasks', 'Task ID'],
    'Alerts': ['alerts', 'Alert ID'],
    'PROJECTS': ['projects', 'Task'],
    'Polls': ['polls', 'Poll ID'],
    'Docs': ['docs', 'Title']
  };
  var total = 0;
  Object.keys(map).forEach(function(tab) {
    var col = map[tab][0];
    var idCol = map[tab][1];
    var rows = readTabObjs_(ss, tab) || [];
    rows.forEach(function(r, idx) {
      var rawId = (r && r[idCol]) ? r[idCol] : ('row_' + (r._row || (idx + 2)));
      if (fbWriteDoc_(col, rawId, r)) total++;
    });
  });
  Logger.log('syncAllSheetToFirestore complete: ' + total + ' docs mirrored.');
  return { ok: true, count: total };
}


// ============================================================================
// MAGB v2.0 ADDITIONS — RECRUIT APPROVE, ADD-TO-INTAKE WATCHER, MEMBER TILE
// TOGGLES, MONTHLY ADMIN ADOPTION DIGEST & ASK JANINE
// ============================================================================

function approvePendingRecruitAction_(ss, data, auth) {
  var sh = ss.getSheetByName('Members');
  if (!sh) return { ok: false, error: 'Members sheet not found' };
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return { ok: false, error: 'No members found' };
  var headers = vals[0].map(function(h) { return String(h || '').trim(); });
  var idCol = headers.indexOf('Member ID');
  var nameCol = headers.indexOf('Full Name');
  var statusCol = headers.indexOf('Status');
  if (statusCol < 0) return { ok: false, error: 'Status column not found' };

  var targetRow = Number(data.rowIndex) || 0;
  var targetId = String(data.memberId || '').trim();
  var targetName = String(data.fullName || '').trim().toLowerCase();

  if (targetRow < 2 || targetRow > vals.length) {
    for (var i = 1; i < vals.length; i++) {
      var rId = idCol >= 0 ? String(vals[i][idCol] || '').trim() : '';
      var rName = nameCol >= 0 ? String(vals[i][nameCol] || '').trim().toLowerCase() : '';
      if ((targetId && rId === targetId) || (targetName && rName === targetName)) {
        targetRow = i + 1;
        break;
      }
    }
  }
  if (targetRow < 2) return { ok: false, error: 'Recruit row not found' };

  sh.getRange(targetRow, statusCol + 1).setValue('Rookie');
  var updatedRow = sh.getRange(targetRow, 1, 1, headers.length).getValues()[0];
  var docObj = { _row: targetRow };
  headers.forEach(function(h, idx) {
    if (!h) return;
    var v = updatedRow[idx];
    docObj[h] = (v instanceof Date) ? Utilities.formatDate(v, 'America/New_York', 'yyyy-MM-dd') : (v === null || v === undefined ? '' : String(v));
  });
  var docId = fbSafeId_(docObj['Member ID'] || docObj['Full Name'] || ('row_' + targetRow));
  try { fbWriteDoc_('members', docId, docObj); } catch (e) {}
  return { ok: true, row: targetRow, member: docObj, approvedBy: auth.email || '' };
}

function saveMemberTileConfigAction_(ss, toggles) {
  var safe = {};
  var allowed = ['events', 'rsvp', 'photos', 'dispatch', 'janine', 'polls', 'roster', 'merch', 'workshop', 'expenses', 'docs', 'settings'];
  allowed.forEach(function(k) {
    safe[k] = toggles[k] !== false;
  });
  // Hard-lock executive-only tiles out of Member Hub regardless of client payload
  safe.treasury = false;
  safe.signoff = false;
  safe.adminSettings = false;

  saveSettingValue_(ss, 'MemberTileToggles', JSON.stringify(safe));
  try {
    fbWriteDoc_('meta', 'appConfig', {
      memberTileToggles: JSON.stringify(safe),
      memberTileUpdatedAt: new Date().toISOString()
    });
  } catch (e) {}
  return { ok: true, toggles: safe };
}

function processAddToIntakeEmails_() {
  var label = GmailApp.getUserLabelByName('Add-to-Intake');
  if (!label) return { ok: true, added: 0, note: 'No Add-to-Intake Gmail label found' };
  var threads = label.getThreads(0, 10);
  if (!threads.length) return { ok: true, added: 0 };

  var ss = SpreadsheetApp.openById(SHEET_ID);
  var intakeSh = ss.getSheetByName('Event Intake');
  var eventsSh = ss.getSheetByName('Events');
  if (!intakeSh) return { ok: false, error: 'Event Intake sheet not found' };

  var existingDates = {};
  if (eventsSh) {
    var evVals = eventsSh.getDataRange().getValues();
    if (evVals.length > 1) {
      var eh = evVals[0].map(function(x) { return String(x || '').trim(); });
      var dCol = eh.indexOf('Event Date');
      var tCol = eh.indexOf('Event Name');
      for (var e = 1; e < evVals.length; e++) {
        var rawD = dCol >= 0 ? evVals[e][dCol] : '';
        var ds = (rawD instanceof Date) ? Utilities.formatDate(rawD, 'America/New_York', 'yyyy-MM-dd') : String(rawD || '').trim();
        if (ds) existingDates[ds] = (existingDates[ds] ? existingDates[ds] + ', ' : '') + String(tCol >= 0 ? evVals[e][tCol] : 'Booked Event');
      }
    }
  }

  var headers = intakeSh.getRange(1, 1, 1, intakeSh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  var added = 0;

  threads.forEach(function(thread) {
    try {
      var msgs = thread.getMessages();
      var lastMsg = msgs[msgs.length - 1];
      var subj = lastMsg.getSubject() || 'Email Inquiry';
      var body = (lastMsg.getPlainBody() || '').slice(0, 3500);
      var parsed = {};
      try {
        var aiRes = aiParseInquiry_('Subject: ' + subj + '\nFrom: ' + lastMsg.getFrom() + '\n\n' + body);
        if (aiRes && aiRes.parsed) parsed = aiRes.parsed;
      } catch (_aiErr) {}

      var evDate = String(parsed.eventDate || parsed.date || '').trim();
      var conflictNote = (evDate && existingDates[evDate]) ? ('DATE CONFLICT: ' + existingDates[evDate]) : '';
      var recId = 'INT-' + Date.now().toString().slice(-5) + added;
      var map = {
        'Intake ID': recId,
        'Event Name': parsed.eventName || subj,
        'Event Date': evDate,
        'Location': parsed.location || '',
        'Contact Name': parsed.contactName || lastMsg.getFrom(),
        'Contact Email': parsed.contactEmail || '',
        'Contact Phone': parsed.contactPhone || '',
        'Stage': 'New Request',
        'Source': 'Gmail Add-to-Intake',
        'Notes': (conflictNote ? conflictNote + ' | ' : '') + (parsed.notes || body.slice(0, 350)),
        'Date Added': Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd')
      };
      var rowOut = headers.map(function(h) { return map[h] !== undefined ? map[h] : ''; });
      intakeSh.appendRow(rowOut);
      var newRowNum = intakeSh.getLastRow();
      map._row = newRowNum;
      try { fbWriteDoc_('intakes', fbSafeId_(recId), map); } catch (_fbErr) {}
      thread.removeLabel(label);
      added++;
    } catch (err) {
      Logger.log('Add-to-Intake thread error: ' + err);
    }
  });
  return { ok: true, added: added };
}

function sendMonthlyAdoptionDigest_() {
  var now = new Date();
  if (now.getDate() !== 1) return { ok: true, skipped: 'Not 1st of month' };
  var props = PropertiesService.getScriptProperties();
  var ym = Utilities.formatDate(now, 'America/New_York', 'yyyy-MM');
  if (props.getProperty('LAST_ADOPTION_DIGEST_YM') === ym) return { ok: true, skipped: 'Already sent for ' + ym };

  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName('Usage Log');
  if (!sh) return { ok: true, skipped: 'No Usage Log sheet' };
  var vals = sh.getDataRange().getValues();
  if (vals.length < 2) return { ok: true, skipped: 'No usage rows' };

  var prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  var prevYm = Utilities.formatDate(prevMonthDate, 'America/New_York', 'yyyy-MM');
  var prevLabel = Utilities.formatDate(prevMonthDate, 'America/New_York', 'MMMM yyyy');

  var users = {};
  var tabCounts = {};
  var execSessions = 0;
  var memberSessions = 0;
  for (var i = 1; i < vals.length; i++) {
    var ts = vals[i][0];
    var tsStr = (ts instanceof Date) ? Utilities.formatDate(ts, 'America/New_York', 'yyyy-MM') : String(ts || '').slice(0, 7);
    if (tsStr !== prevYm) continue;
    var app = String(vals[i][1] || '');
    var user = String(vals[i][2] || 'Unknown');
    var tabs = String(vals[i][5] || '');
    users[user] = (users[user] || 0) + 1;
    if (app.toLowerCase().indexOf('member') >= 0) memberSessions++;
    else execSessions++;
    tabs.split(',').forEach(function(t) {
      var k = t.trim();
      if (k) tabCounts[k] = (tabCounts[k] || 0) + 1;
    });
  }

  var topTabs = Object.keys(tabCounts).sort(function(a, b) { return tabCounts[b] - tabCounts[a]; }).slice(0, 6)
    .map(function(k) { return '  - ' + k + ': ' + tabCounts[k] + ' visits'; }).join('\n');
  var body = [
    'MAGB App Suite — Monthly Adoption Digest (' + prevLabel + ')',
    '---------------------------------------------------------',
    'Unique Active Users: ' + Object.keys(users).length,
    'Executive Portal Sessions: ' + execSessions,
    'Member Hub Sessions: ' + memberSessions,
    '',
    'Top Visited Areas:',
    topTabs || '  (No tab data recorded)',
    '',
    'Sent automatically to Admin (' + USAGE_REPORT_EMAIL + ').'
  ].join('\n');

  MailApp.sendEmail(USAGE_REPORT_EMAIL, 'MAGB Monthly App Adoption Digest — ' + prevLabel, body);
  props.setProperty('LAST_ADOPTION_DIGEST_YM', ym);
  return { ok: true, sent: true, month: prevLabel };
}

function askJanineAction_(data) {
  var prompt = String(data.prompt || '').trim();
  if (!prompt) return { ok: false, error: 'Empty question' };
  var persona = data.persona === 'kevin'
    ? 'You are Kevin Beckman, the cheerful but slightly literal receptionist for the Massachusetts Ghostbusters (2016 Answer the Call mode). Give accurate, helpful, concise answers.'
    : 'You are Janine Melnitz, the sharp, witty, no-nonsense Firehouse HQ receptionist for the Massachusetts Ghostbusters charity group. Give concise, helpful, practical answers.';
  var ctx = String(data.contextSummary || '').slice(0, 3500);
  var fullPrompt = persona + '\n\nLive HQ Snapshot (non-sensitive operational summary):\n' + ctx + '\n\nUser Question: ' + prompt + '\n\nKeep your reply concise (2-5 sentences or tight bullets) and actionable.';
  var g = callGemini_(fullPrompt);
  if (typeof g === 'string') return { ok: true, reply: g };
  return { ok: !!(g && g.ok), reply: (g && (g.text || g.message)) || 'No response from Gemini.' };
}

// ============================================================================
// FOLDED RECRUIT FORM SETUP & AUTO-INTAKE (Previously Standalone Script)
// ============================================================================
/**
 * ============================================================================
 * MASSACHUSETTS GHOSTBUSTERS (MAGB) — MEMBERSHIP APPLICANT FORM & AUTO-INTAKE
 * ============================================================================
 * Paste this entire file into a new script file (e.g. "RecruitForm.gs") inside
 * your "MAGB Dashboard - 2026" Apps Script project (Extensions -> Apps Script).
 *
 * ONE-TIME SETUP:
 *   1. Confirm RECRUIT_NOTIFY_EMAIL below (default: recruits@maghostbusters.com).
 *   2. Select "setupRecruitGoogleForm" in the top toolbar and click Run.
 *   3. Approve permissions when prompted.
 *   4. Copy the Form Edit URL, Public URL, and Website Embed code from the
 *      Execution Log (or popup dialog) to replace the Zeffy embed on
 *      maghostbusters.com/joinus.
 *
 * WHAT HAPPENS ON EVERY NEW APPLICATION:
 *   - Google Forms saves the untouched raw answers to "Recruit Form Responses".
 *   - onRecruitFormSubmit() automatically creates a new MEM-### row in the
 *     "Members" tab with Status = "Pending Recruit" and Onboarding =
 *     "Application Received (Awaiting Interview)".
 *   - Sends a formatted application summary email to recruits@maghostbusters.com.
 * ============================================================================
 */

const RECRUIT_CONFIG = {
  SHEET_ID: '1Avfu8Q1AS4tN1CSrKhtCjfAcOMXn9KiDTQZzGblkgks',
  NOTIFY_EMAIL: 'recruits@maghostbusters.com', // Change anytime; comma-separate for multiple recipients
  FORM_TITLE: 'Massachusetts Ghostbusters — Membership Application',
  RAW_RESPONSES_TAB: 'Recruit Form Responses',
  MEMBERS_TAB: 'Members',
  DEFAULT_STATUS: 'Pending Recruit',
  DEFAULT_MEMBERSHIP: 'Pending Recruit',
  DEFAULT_ROLE: 'Recruit',
  DEFAULT_ONBOARDING: 'Application Received (Awaiting Interview)',
  WEBSITE_JOIN_URL: 'https://www.maghostbusters.com/joinus'
};

/**
 * ONE-TIME BUILDER:
 * Creates the Google Form matching maghostbusters.com/joinus, links it to this
 * spreadsheet, renames the response tab, and installs the auto-intake trigger.
 */
function setupRecruitGoogleForm() {
  const ss = (SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(RECRUIT_CONFIG.SHEET_ID));
  if (!ss) {
    throw new Error('Open this script from inside your "MAGB Dashboard - 2026" Google Sheet (Extensions -> Apps Script).');
  }

  const form = FormApp.create(RECRUIT_CONFIG.FORM_TITLE);
  form.setDescription(
    'Welcome, Future Massachusetts Ghostbuster!\n\n' +
    'Massachusetts Ghostbusters, Inc. is a registered 501(c)(3) nonprofit organization run by a Board of Directors and Official Members. ' +
    'Applying is FREE — annual dues ($100/household, or $50 mid-year) are only paid after your video interview and application approval.\n\n' +
    'Core Requirements (www.maghostbusters.com/joinus):\n' +
    '• Must be 18 years or older\n' +
    '• Reasonably screen-accurate Ghostbusters uniform (proton pack not required to join)\n' +
    '• Annual household dues ($100/yr after approval) & minimum 1 paid event/yr outside FanExpo and RICC\n' +
    '• Active Discord communication & family-friendly public professionalism\n' +
    '• Video interview with our Head of Recruiting'
  );
  form.setCollectEmail(false); // We collect Email explicitly as a clean labeled field below
  form.setConfirmationMessage(
    'Thank you for applying to join the Massachusetts Ghostbusters!\n\n' +
    'Your application has been logged with our Recruiting Team. Our Head of Recruiting will review your answers and reach out to schedule a video interview.\n\n' +
    'Who ya gonna call? Hopefully… us!'
  );

  // --------------------------------------------------------------------------
  // SECTION 1: APPLICANT CONTACT INFORMATION (replaces Zeffy Buyer Info step)
  // --------------------------------------------------------------------------
  form.addSectionHeaderItem()
    .setTitle('Applicant Contact Information')
    .setHelpText('Used by our Head of Recruiting to reach out and set up your video interview.');

  form.addTextItem()
    .setTitle('Full Name')
    .setRequired(true);

  const emailValidation = FormApp.createTextValidation()
    .requireTextIsEmail()
    .setHelpText('Please enter a valid email address.')
    .build();
  form.addTextItem()
    .setTitle('Email Address')
    .setValidation(emailValidation)
    .setRequired(true);

  form.addTextItem()
    .setTitle('Phone Number')
    .setRequired(true);

  form.addTextItem()
    .setTitle('Street Address')
    .setRequired(false);

  form.addTextItem()
    .setTitle('Town / City')
    .setRequired(true);

  form.addTextItem()
    .setTitle('State')
    .setHelpText('Example: MA, RI, NH, CT')
    .setRequired(true);

  form.addTextItem()
    .setTitle('Zip Code')
    .setRequired(false);

  form.addTextItem()
    .setTitle('Discord Username')
    .setHelpText('Optional — all group communications take place on Discord once approved.')
    .setRequired(false);

  form.addMultipleChoiceItem()
    .setTitle('Are you 18 years of age or older?')
    .setChoiceValues(['Yes', 'No'])
    .setRequired(true);

  // --------------------------------------------------------------------------
  // SECTION 2: MEMBERSHIP APPLICATION QUESTIONS (Exact match to /joinus)
  // --------------------------------------------------------------------------
  form.addPageBreakItem()
    .setTitle('Ghostbusters Application Questions')
    .setHelpText('Tell us a bit about yourself, your gear, and how you want to get involved.');

  form.addTextItem()
    .setTitle('How did you hear about the Massachusetts Ghostbusters?')
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Why would you like to join Massachusetts Ghostbusters?')
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Do you have any previous volunteer experience? If so, briefly describe.')
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('What are your goals for joining and what are you looking to get out of your involvement?')
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('List any special skills you would like us to be aware of that would be helpful to the group (building/making props & sets, experience with event planning, marketing/promotion/charity experience etc.)')
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('Do you have some availability on weekends or weeknights to attend and work group events?')
    .setChoiceValues(['Yes', 'No', 'Limited'])
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Describe your current Ghostbuster gear and equipment.')
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Do you have family in your household that would like to attend events? If so, please list people and ages.')
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('Please check Yes to indicate you have read and meet the Core requirements listed on our Join Us page. (www.maghostbusters.com/joinus)')
    .setChoiceValues(['Yes'])
    .setRequired(true);

  // --------------------------------------------------------------------------
  // LINK FORM TO THIS SPREADSHEET & RENAME RESPONSE TAB
  // --------------------------------------------------------------------------
  const existingSheets = ss.getSheets().map(s => s.getSheetId());
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();

  const newSheet = ss.getSheets().find(s => existingSheets.indexOf(s.getSheetId()) === -1);
  if (newSheet) {
    const existingTarget = ss.getSheetByName(RECRUIT_CONFIG.RAW_RESPONSES_TAB);
    if (!existingTarget) {
      newSheet.setName(RECRUIT_CONFIG.RAW_RESPONSES_TAB);
    }
  }

  // Save Form ID in Script Properties for future reference
  PropertiesService.getScriptProperties().setProperty('MAGB_RECRUIT_FORM_ID', form.getId());

  // --------------------------------------------------------------------------
  // INSTALL AUTO-INTAKE TRIGGER (Deduplicated)
  // --------------------------------------------------------------------------
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => {
    if (t.getHandlerFunction() === 'onRecruitFormSubmit') {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger('onRecruitFormSubmit')
    .forSpreadsheet(ss)
    .onFormSubmit()
    .create();

  const editUrl = form.getEditUrl();
  const publicUrl = form.getPublishedUrl();
  const embedUrl = publicUrl.replace('/viewform', '/viewform?embedded=true');
  const iframeSnippet =
    '<iframe src="' + embedUrl + '" width="100%" height="1850" frameborder="0" marginheight="0" marginwidth="0">Loading…</iframe>';

  Logger.log('====================================================');
  Logger.log('MAGB MEMBERSHIP APPLICATION FORM CREATED & LINKED!');
  Logger.log('Form Edit URL:   ' + editUrl);
  Logger.log('Public Form URL: ' + publicUrl);
  Logger.log('Website Embed:\n' + iframeSnippet);
  Logger.log('====================================================');

  try {
    SpreadsheetApp.getUi().alert(
      'MAGB Recruit Form Ready!',
      'Your Google Form has been created, linked to "' + RECRUIT_CONFIG.RAW_RESPONSES_TAB + '", and wired to auto-create Pending Recruits.\n\n' +
      'Edit URL:\n' + editUrl + '\n\n' +
      'Public URL:\n' + publicUrl + '\n\n' +
      'Full Squarespace embed code is printed in the Apps Script Execution Log.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  } catch (e) {
    // Running headless from Apps Script editor without active Sheet UI — URLs are in Execution Log
  }
}

/**
 * INSTALLABLE TRIGGER:
 * Runs automatically on every Google Form submission to this spreadsheet.
 * Filters strictly to the Recruit Form Responses tab so it never interferes
 * with your Hire Us form trigger.
 */
function onRecruitFormSubmit(e) {
  if (!e || !e.namedValues) return;

  // Guard: ignore submissions from other forms (e.g. Hire Us event form)
  const sourceSheet = e.range ? e.range.getSheet() : null;
  if (sourceSheet && sourceSheet.getName() !== RECRUIT_CONFIG.RAW_RESPONSES_TAB) {
    // Also double-check by looking for our signature question header
    if (!e.namedValues['Why would you like to join Massachusetts Ghostbusters?']) {
      return;
    }
  }

  const getVal = (key) => {
    const arr = e.namedValues[key];
    return arr && arr.length ? String(arr[0]).trim() : '';
  };

  const recruit = {
    timestamp: getVal('Timestamp') || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'),
    fullName: getVal('Full Name'),
    email: getVal('Email Address'),
    phone: getVal('Phone Number'),
    street: getVal('Street Address'),
    city: getVal('Town / City'),
    state: getVal('State'),
    zip: getVal('Zip Code'),
    discord: getVal('Discord Username'),
    age18Plus: getVal('Are you 18 years of age or older?'),
    howHeard: getVal('How did you hear about the Massachusetts Ghostbusters?'),
    whyJoin: getVal('Why would you like to join Massachusetts Ghostbusters?'),
    volunteerExp: getVal('Do you have any previous volunteer experience? If so, briefly describe.'),
    goals: getVal('What are your goals for joining and what are you looking to get out of your involvement?'),
    skills: getVal('List any special skills you would like us to be aware of that would be helpful to the group (building/making props & sets, experience with event planning, marketing/promotion/charity experience etc.)'),
    availability: getVal('Do you have some availability on weekends or weeknights to attend and work group events?'),
    gear: getVal('Describe your current Ghostbuster gear and equipment.'),
    household: getVal('Do you have family in your household that would like to attend events? If so, please list people and ages.'),
    coreReqsConfirmed: getVal('Please check Yes to indicate you have read and meet the Core requirements listed on our Join Us page. (www.maghostbusters.com/joinus)')
  };

  if (!recruit.fullName && !recruit.email) return;

  const result = upsertPendingRecruitMember_(recruit);
  sendRecruitNotificationEmail_(recruit, result);
}

/**
 * Inserts (or updates if email already exists) a Pending Recruit row in the
 * "Members" tab using exact column header matching (A:W).
 */
function upsertPendingRecruitMember_(recruit) {
  const ss = (SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(RECRUIT_CONFIG.SHEET_ID));
  const sheet = ss.getSheetByName(RECRUIT_CONFIG.MEMBERS_TAB);
  if (!sheet) {
    throw new Error('Could not find sheet tab "' + RECRUIT_CONFIG.MEMBERS_TAB + '".');
  }

  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
  const colIdx = (name) => headers.indexOf(name);

  const lastRow = sheet.getLastRow();
  const allRows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];

  // Build formatted application summary for "Notes & Specialization"
  const appSummary = [
    '[APPLICATION ' + recruit.timestamp + ']',
    '18+: ' + (recruit.age18Plus || 'Unspecified') + ' | Availability: ' + (recruit.availability || 'Unspecified') + ' | Core Reqs: ' + (recruit.coreReqsConfirmed || 'No'),
    'How Heard: ' + recruit.howHeard,
    'Why Join: ' + recruit.whyJoin,
    'Goals: ' + recruit.goals,
    'Special Skills: ' + recruit.skills,
    'Volunteer Exp: ' + recruit.volunteerExp,
    'Household Family: ' + recruit.household
  ].join('\n');

  // Deduplicate by Email Address (case-insensitive)
  const emailCol = colIdx('Email Address');
  let existingRowIndex = -1;
  if (emailCol !== -1 && recruit.email) {
    const targetEmail = recruit.email.toLowerCase();
    for (let i = 0; i < allRows.length; i++) {
      if (String(allRows[i][emailCol] || '').trim().toLowerCase() === targetEmail) {
        existingRowIndex = i + 2; // 1-based sheet row
        break;
      }
    }
  }

  if (existingRowIndex !== -1) {
    const notesCol = colIdx('Notes & Specialization');
    if (notesCol !== -1) {
      const prevNotes = String(sheet.getRange(existingRowIndex, notesCol + 1).getValue() || '').trim();
      sheet.getRange(existingRowIndex, notesCol + 1).setValue(
        prevNotes ? prevNotes + '\n\n' + appSummary : appSummary
      );
    }
    const existingId = colIdx('Member ID') !== -1 ? String(sheet.getRange(existingRowIndex, colIdx('Member ID') + 1).getValue()) : '';
    return { action: 'updated', memberId: existingId, rowNumber: existingRowIndex };
  }

  // Generate next sequential MEM-### ID
  const memberId = generateNextMemberId_(allRows, colIdx('Member ID'));
  const currentYear = String(new Date().getFullYear());

  // Build row matching exact Members sheet columns
  const newRow = new Array(lastCol).fill('');
  const setField = (colName, value) => {
    const idx = colIdx(colName);
    if (idx !== -1) newRow[idx] = value;
  };

  setField('Member ID', memberId);
  setField('Full Name', recruit.fullName);
  setField('Operational Role', RECRUIT_CONFIG.DEFAULT_ROLE);
  setField('Status', RECRUIT_CONFIG.DEFAULT_STATUS);
  setField('Membership', RECRUIT_CONFIG.DEFAULT_MEMBERSHIP);
  setField('Email Address', recruit.email);
  setField('Phone Number', recruit.phone);
  setField('Street Address', recruit.street);
  setField('Town / City', recruit.city);
  setField('State', recruit.state);
  setField('Zip Code', recruit.zip);
  setField('Equipment & Pack', recruit.gear);
  setField('Year Joined', currentYear);
  setField('Notes & Specialization', appSummary);
  setField('Discord Name', recruit.discord);
  setField('Active RSVPs', 0);
  setField('Onboarding', RECRUIT_CONFIG.DEFAULT_ONBOARDING);

  sheet.appendRow(newRow);
  const newRowNum = sheet.getLastRow();

  // Mirror newly created recruit directly into Firestore (v1.7.69 Live Cutover)
  try {
    if (typeof fbWriteDoc_ === 'function') {
      const fbDoc = { _rowNumber: newRowNum };
      headers.forEach((h, i) => {
        const key = String(h || '').trim();
        if (key) fbDoc[key] = newRow[i] !== undefined ? newRow[i] : '';
      });
      fbWriteDoc_('members', memberId, fbDoc);
    }
  } catch (fbErr) {
    Logger.log('Firestore recruit mirror warning: ' + fbErr.message);
  }

  return { action: 'created', memberId: memberId, rowNumber: newRowNum };
}

/**
 * Finds the highest existing MEM-### number and returns the next one (e.g. MEM-072).
 */
function generateNextMemberId_(rows, idColIndex) {
  let maxNum = 0;
  if (idColIndex !== -1) {
    rows.forEach(r => {
      const m = String(r[idColIndex] || '').match(/^MEM-(\d+)$/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
  }
  const next = maxNum + 1;
  return 'MEM-' + String(next).padStart(3, '0');
}

/**
 * Emails recruits@maghostbusters.com with the full formatted application.
 */
function sendRecruitNotificationEmail_(recruit, result) {
  if (!RECRUIT_CONFIG.NOTIFY_EMAIL) return;

  const ssUrl = (SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(RECRUIT_CONFIG.SHEET_ID)).getUrl();
  const subject = '[MAGB Recruit] New Application: ' + recruit.fullName + ' (' + result.memberId + ')';

  const plainBody = [
    'New Massachusetts Ghostbusters Membership Application Received!',
    '',
    'Member ID: ' + result.memberId + ' (' + result.action.toUpperCase() + ' as Pending Recruit)',
    'Name: ' + recruit.fullName,
    'Email: ' + recruit.email,
    'Phone: ' + recruit.phone,
    'Location: ' + [recruit.street, recruit.city, recruit.state, recruit.zip].filter(Boolean).join(', '),
    'Discord: ' + (recruit.discord || 'Not provided'),
    '18+ Confirmed: ' + recruit.age18Plus,
    'Availability: ' + recruit.availability,
    'Core Requirements Confirmed: ' + recruit.coreReqsConfirmed,
    '',
    '--- APPLICATION ANSWERS ---',
    'How did you hear about MAGB?\n' + recruit.howHeard,
    '',
    'Why would you like to join?\n' + recruit.whyJoin,
    '',
    'Previous volunteer experience:\n' + recruit.volunteerExp,
    '',
    'Goals for joining:\n' + recruit.goals,
    '',
    'Special skills:\n' + recruit.skills,
    '',
    'Current Ghostbuster gear & equipment:\n' + recruit.gear,
    '',
    'Household family interested in events:\n' + recruit.household,
    '',
    'Open MAGB Dashboard: ' + ssUrl
  ].join('\n');

  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

  const htmlBody =
    '<div style="font-family:Arial,sans-serif;max-width:640px;color:#1e293b;">' +
      '<div style="background:#090d16;color:#facc15;padding:14px 18px;border-bottom:4px solid #84cc16;">' +
        '<h2 style="margin:0;font-size:18px;">New MAGB Membership Application</h2>' +
        '<div style="color:#cbd5e1;font-size:13px;margin-top:4px;">Logged automatically as <strong>Pending Recruit</strong> (' + esc(result.memberId) + ')</div>' +
      '</div>' +
      '<div style="padding:16px;background:#f8fafc;border:1px solid #cbd5e1;">' +
        '<p style="margin:0 0 8px;"><strong>Name:</strong> ' + esc(recruit.fullName) + '</p>' +
        '<p style="margin:0 0 8px;"><strong>Email:</strong> ' + esc(recruit.email) + ' &nbsp;|&nbsp; <strong>Phone:</strong> ' + esc(recruit.phone) + '</p>' +
        '<p style="margin:0 0 8px;"><strong>Location:</strong> ' + esc([recruit.street, recruit.city, recruit.state, recruit.zip].filter(Boolean).join(', ')) + '</p>' +
        '<p style="margin:0 0 8px;"><strong>Discord:</strong> ' + esc(recruit.discord || 'Not provided') + ' &nbsp;|&nbsp; <strong>18+:</strong> ' + esc(recruit.age18Plus) + ' &nbsp;|&nbsp; <strong>Availability:</strong> ' + esc(recruit.availability) + '</p>' +
        '<p style="margin:0;"><strong>Core Requirements Confirmed:</strong> ' + esc(recruit.coreReqsConfirmed) + '</p>' +
      '</div>' +
      '<div style="padding:16px;border:1px solid #cbd5e1;border-top:none;">' +
        '<p><strong>How did you hear about MAGB?</strong><br>' + esc(recruit.howHeard) + '</p>' +
        '<p><strong>Why would you like to join?</strong><br>' + esc(recruit.whyJoin) + '</p>' +
        '<p><strong>Previous volunteer experience:</strong><br>' + esc(recruit.volunteerExp) + '</p>' +
        '<p><strong>Goals for joining:</strong><br>' + esc(recruit.goals) + '</p>' +
        '<p><strong>Special skills:</strong><br>' + esc(recruit.skills) + '</p>' +
        '<p><strong>Current Ghostbuster gear &amp; equipment:</strong><br>' + esc(recruit.gear) + '</p>' +
        '<p><strong>Household family interested in events:</strong><br>' + esc(recruit.household) + '</p>' +
        '<p style="margin-top:18px;"><a href="' + ssUrl + '" style="display:inline-block;background:#090d16;color:#facc15;padding:10px 16px;text-decoration:none;font-weight:bold;">Open MAGB Dashboard Sheet</a></p>' +
      '</div>' +
    '</div>';

  MailApp.sendEmail({
    to: RECRUIT_CONFIG.NOTIFY_EMAIL,
    replyTo: recruit.email || RECRUIT_CONFIG.NOTIFY_EMAIL,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody
  });
}

/**
 * OPTIONAL TEST HELPER:
 * Run this manually from the Apps Script editor to test creating a fake
 * Pending Recruit row and sending a test email to recruits@maghostbusters.com.
 */
function testRecruitSubmit() {
  const fakeEvent = {
    namedValues: {
      'Timestamp': [Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm')],
      'Full Name': ['Winston Testmore'],
      'Email Address': ['winston.test@example.com'],
      'Phone Number': ['(508) 555-0199'],
      'Street Address': ['14 N Moore St'],
      'Town / City': ['Worcester'],
      'State': ['MA'],
      'Zip Code': ['01608'],
      'Discord Username': ['winston_gb84'],
      'Are you 18 years of age or older?': ['Yes'],
      'How did you hear about the Massachusetts Ghostbusters?': ['Saw you at FanExpo Boston!'],
      'Why would you like to join Massachusetts Ghostbusters?': ['Love Ghostbusters and raising money for local charities.'],
      'Do you have any previous volunteer experience? If so, briefly describe.': ['5 years volunteering at local food pantry and charity 5Ks.'],
      'What are your goals for joining and what are you looking to get out of your involvement?': ['Attend parades/cons and help build booth props.'],
      'List any special skills you would like us to be aware of that would be helpful to the group (building/making props & sets, experience with event planning, marketing/promotion/charity experience etc.)': ['3D printing, Arduino wiring, carpentry.'],
      'Do you have some availability on weekends or weeknights to attend and work group events?': ['Yes'],
      'Describe your current Ghostbuster gear and equipment.': ['1984 khaki flightsuit with patch, working on a HasLab pack.'],
      'Do you have family in your household that would like to attend events? If so, please list people and ages.': ['Spouse (34) may join for parades.'],
      'Please check Yes to indicate you have read and meet the Core requirements listed on our Join Us page. (www.maghostbusters.com/joinus)': ['Yes']
    }
  };
  onRecruitFormSubmit(fakeEvent);
  Logger.log('Test recruit submitted! Check the bottom of the Members tab and ' + RECRUIT_CONFIG.NOTIFY_EMAIL);
}

// --- Self-contained Firestore REST Mirror (v1.7.69) ---
var MAGB_FB_PROJECT_ID = 'magb-suite';

