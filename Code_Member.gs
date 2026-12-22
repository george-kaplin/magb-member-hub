// ============================================================================
// MAGB MEMBER APP — APPS SCRIPT SYNC BACKEND (Code_Member.gs)
// Version: v2.0.0 (Matches MAGB Member Hub v2.0.0)
// Deploy in MAGB Member Sync (Execute as: Me | Who has access: Anyone)
// Auth: Strictly Individual Email OTP (Legacy shared "2016" passcode retired in v2.0.0)
// ============================================================================

var APP_VERSION = 'v2.0.0';
var SHEET_ID = '1Avfu8Q1AS4tN1CSrKhtCjfAcOMXn9KiDTQZzGblkgks';
var APPROVAL_NOTIFY_EMAIL = 'david@maghostbusters.com';
var EXEC_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwK9r63YkPt5lGJWVgtAIxnoH011s9M-i_LpibHebVXPCTiooyJImT-cJZ_MxPSrXj_Hg/exec';

function readTab_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh) return [];
  var vals = sh.getDataRange().getValues();
  if (!vals.length) return [];
  var h = vals[0].map(function(x) { return String(x || '').trim(); });
  return vals.slice(1).map(function(r, idx) {
    var obj = { _row: idx + 2 };
    var has = false;
    h.forEach(function(col, ci) {
      if (!col) return;
      var v = r[ci] instanceof Date
        ? Utilities.formatDate(r[ci], 'America/New_York', 'yyyy-MM-dd')
        : String(r[ci] === null || r[ci] === undefined ? '' : r[ci]).trim();
      if (v) has = true;
      obj[col] = v;
    });
    return has ? obj : null;
  }).filter(Boolean);
}

var MEMBER_CACHE_TTL_SEC = 1800;
var MEMBER_CACHE_CHUNK_SIZE = 90000;
var MEMBER_PAYLOAD_CACHE_KEY = 'magb_member_payload_v1';
var MEMBER_PASSCODE_CACHE_KEY = 'magb_member_passcode_v1';

function getMemberCacheJson_(key) {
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

function putMemberCacheJson_(key, obj, ttlSec) {
  try {
    var raw = JSON.stringify(obj);
    var count = Math.ceil(raw.length / MEMBER_CACHE_CHUNK_SIZE) || 1;
    if (count > 12) return;
    var map = {};
    map[key + ':meta'] = String(count);
    for (var i = 0; i < count; i++) {
      map[key + ':' + i] = raw.slice(i * MEMBER_CACHE_CHUNK_SIZE, (i + 1) * MEMBER_CACHE_CHUNK_SIZE);
    }
    CacheService.getScriptCache().putAll(map, ttlSec || MEMBER_CACHE_TTL_SEC);
  } catch (e) {}
}

function invalidateMemberCache_() {
  try {
    var keys = [MEMBER_PASSCODE_CACHE_KEY, MEMBER_PAYLOAD_CACHE_KEY + ':meta'];
    for (var i = 0; i < 12; i++) keys.push(MEMBER_PAYLOAD_CACHE_KEY + ':' + i);
    CacheService.getScriptCache().removeAll(keys);
  } catch (e) {}
}


var MEMBER_SESSIONS_PROP_KEY = 'MEMBER_SESSIONS_JSON';
var MEMBER_SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

function findActiveMemberByEmail_(ss, email) {
  var target = String(email || '').trim().toLowerCase();
  if (!target || target.indexOf('@') === -1) return null;
  var members = readTab_(ss, 'Members');
  for (var i = 0; i < members.length; i++) {
    var m = members[i];
    var mEmail = String(m['Email Address'] || m['Email'] || '').trim().toLowerCase();
    var mSecEmail = String(m['Secondary Email'] || '').trim().toLowerCase();
    if ((!mEmail || mEmail !== target) && (!mSecEmail || mSecEmail !== target)) continue;
    var st = String(m['Status'] || 'Active').trim().toLowerCase();
    if (st === 'inactive' || st === 'former' || st === 'removed' || st === 'suspended' || st === 'disgraced') return null;
    var memship = String(m['Membership'] || '').trim().toLowerCase();
    if (memship === 'friends' || memship === 'family') return null;
    return {
      email: mEmail || mSecEmail,
      secondaryEmail: mSecEmail,
      name: String(m['Full Name'] || m['Name'] || '').trim() || mEmail || mSecEmail,
      status: String(m['Status'] || 'Active').trim()
    };
  }
  return null;
}

function otpCacheKey_(email) {
  var safe = Utilities.base64EncodeWebSafe(String(email || '').trim().toLowerCase()).replace(/[^a-zA-Z0-9_-]/g, '');
  return 'magb_otp_' + safe.slice(0, 60);
}

function getMemberSessions_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(MEMBER_SESSIONS_PROP_KEY);
    var parsed = raw ? JSON.parse(raw) : {};
    var now = Date.now();
    var cleaned = {};
    Object.keys(parsed || {}).forEach(function(k) {
      var s = parsed[k];
      if (s && s.email && s.createdAt && (now - Number(s.createdAt)) < MEMBER_SESSION_TTL_MS) {
        cleaned[k] = s;
      }
    });
    return cleaned;
  } catch (e) {
    return {};
  }
}

function saveMemberSessions_(sessions) {
  try {
    PropertiesService.getScriptProperties().setProperty(MEMBER_SESSIONS_PROP_KEY, JSON.stringify(sessions || {}));
  } catch (e) {}
}

function verifyMemberToken_(ss, token) {
  var tok = String(token || '').trim();
  if (!tok) return null;
  var sessions = getMemberSessions_();
  var sess = sessions[tok];
  if (!sess || !sess.email) return null;
  var m = findActiveMemberByEmail_(ss, sess.email);
  if (!m) return null;
  return m;
}

function handleMemberAuthAction_(ss, action, email, code) {
  if (action === 'requestMemberCode') {
    var reqEmail = String(email || '').trim().toLowerCase();
    var m = findActiveMemberByEmail_(ss, reqEmail);
    if (!m) {
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: 'EMAIL_NOT_FOUND',
        message: 'That email is not listed as an Active or Rookie member. Ask an officer to update your roster email.'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var deliveryEmail = reqEmail || m.email;
    CacheService.getScriptCache().put(otpCacheKey_(deliveryEmail), JSON.stringify({ code: otp, email: deliveryEmail, primaryEmail: m.email, name: m.name }), 600);
    MailApp.sendEmail({
      to: deliveryEmail,
      subject: 'MAGB Crew Hub — Your 6-Digit Login Code: ' + otp,
      body: 'Hey ' + m.name + ',\n\nYour 6-digit login code for the Massachusetts Ghostbusters Crew Hub is:\n\n' + otp + '\n\nThis code expires in 10 minutes. Once signed in, your device stays unlocked for 90 days.'
    });
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      email: deliveryEmail,
      message: '6-digit code sent to ' + deliveryEmail + '!'
    })).setMimeType(ContentService.MimeType.JSON);
  }
  if (action === 'verifyMemberCode') {
    var verEmail = String(email || '').trim().toLowerCase();
    var verCode = String(code || '').trim();
    var cache = CacheService.getScriptCache();
    var rawOtp = cache.get(otpCacheKey_(verEmail));
    var otpObj = null;
    try { otpObj = rawOtp ? JSON.parse(rawOtp) : null; } catch (err) {}
    if (!otpObj || String(otpObj.code) !== verCode) {
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: 'INVALID_CODE',
        message: 'Invalid or expired 6-digit code. Please try again or request a new code.'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    try { cache.remove(otpCacheKey_(verEmail)); } catch (err) {}
    var newTok = Utilities.getUuid() + '-' + Date.now().toString(36);
    var sessions = getMemberSessions_();
    sessions[newTok] = { email: otpObj.email, name: otpObj.name, createdAt: Date.now() };
    saveMemberSessions_(sessions);
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      token: newTok,
      email: otpObj.email,
      memberName: otpObj.name
    })).setMimeType(ContentService.MimeType.JSON);
  }
  return null;
}

function doGet(e) {
  try {
    var reqAction = String((e && e.parameter && e.parameter.action) || '').trim();
    if (reqAction === 'requestMemberCode' || reqAction === 'verifyMemberCode') {
      var authSs = SpreadsheetApp.openById(SHEET_ID);
      return handleMemberAuthAction_(authSs, reqAction, e.parameter.email, e.parameter.code);
    }
  } catch (authErr) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: 'AUTH_ERROR',
      message: authErr && authErr.message ? authErr.message : 'Server auth error'
    })).setMimeType(ContentService.MimeType.JSON);
  }
  var suppliedToken = String((e && e.parameter && e.parameter.token) || '').trim();
  var forceRefresh = !!(e && e.parameter && e.parameter.forceRefresh === '1');
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var currentUser = suppliedToken ? verifyMemberToken_(ss, suppliedToken) : null;
  if (!currentUser) {
    return ContentService.createTextOutput(JSON.stringify({
      error: 'INVALID_SESSION',
      emailAuthEnforced: true
    })).setMimeType(ContentService.MimeType.JSON);
  }
  if (!forceRefresh) {
    var cachedPayload = getMemberCacheJson_(MEMBER_PAYLOAD_CACHE_KEY);
    if (cachedPayload) {
      cachedPayload.fromCache = true;
      if (currentUser) { cachedPayload.currentUser = currentUser; cachedPayload.tasks = readMemberTasks_(ss, currentUser); }
      return ContentService.createTextOutput(JSON.stringify(cachedPayload)).setMimeType(ContentService.MimeType.JSON);
    }
  }

  var eventsRaw = readTab_(ss, 'Events');
  var events = eventsRaw.map(function(ev) {
    return {
      id: ev['Event ID'] || '',
      title: ev['Event Name'] || '',
      date: ev['Start Date'] || '',
      endDate: ev['End Date'] || '',
      time: ev['Start Time'] || '',
      endTime: ev['End Time'] || '',
      status: ev['Status'] || '',
      location: ev['Venue / Address'] || '',
      type: ev['Event Type'] || '',
      notes: ev['Notes'] || '',
      uniform: ev['Uniform / Gear'] || '',
      coordinator: ev['Coordinator'] || ''
    };
  }).filter(function(ev) { return !!ev.title; });

  var membersRaw = readTab_(ss, 'Members');
  var members = membersRaw.map(function(m) {
    var city = m['Town / City'] || m['City'] || '';
    var state = m['State'] || '';
    var town = [city, state].filter(Boolean).join(', ');
    return {
      name: m['Full Name'] || '',
      role: m['Operational Role'] || m['Membership'] || 'Member',
      membership: m['Membership'] || '',
      status: m['Status'] || 'Active',
      yearJoined: m['Year Joined'] || '',
      phone: m['Phone Number'] || m['Phone'] || '',
      email: m['Email Address'] || '',
      discord: m['Discord Name'] || m['Discord'] || '',
      street: m['Street Address'] || '',
      city: city,
      state: state,
      zip: m['Zip Code'] || m['Zip'] || '',
      town: town,
      achievements: m['Patch Achievement'] || '',
      patch: m['Patch Name'] || m['Member Patch'] || '',
      chevron: m['Chevron'] || '',
      duesPaid: m['Dues Paid'] || '',
      gear: m['Equipment & Pack'] || m['Gear'] || '',
      secondaryEmail: m['Secondary Email'] || '',
      specialty: m['Notes & Specialization'] || m['Specialty'] || ''
    };
  }).filter(function(m) { return !!m.name; });

  var rsvpRows = readTab_(ss, 'RSVPs');
  var rsvps = {};
  rsvpRows.forEach(function(r) {
    var en = r['Event Name'];
    if (!en) return;
    if (!rsvps[en]) rsvps[en] = [];
    rsvps[en].push({
      name: r['Member Name'] || '',
      status: r['RSVP Status'] || 'Yes',
      note: r['Notes'] || '',
      day: r['Event Day'] || 'Day 1'
    });
  });

  var projects = readTab_(ss, 'PROJECTS');
  var docs = readTab_(ss, 'Docs');
  var todayIso = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'America/New_York', 'yyyy-MM-dd');
  var alerts = readTab_(ss, 'Alerts').filter(function(a) {
    var st = String(a['Status'] || 'Active').trim().toLowerCase();
    var aud = String(a['Audience'] || 'All Crew').trim().toLowerCase();
    var exp = String(a['Expires'] || '').trim();
    if (st === 'archived' || st === 'expired' || st === 'closed' || st === 'inactive') return false;
    if (aud.indexOf('exec') !== -1) return false;
    if (exp && /^\d{4}-\d{2}-\d{2}$/.test(exp) && exp < todayIso) return false;
    return true;
  });
  var polls = readTab_(ss, 'Polls').filter(function(p) {
    var swm = String(p['Share with Members'] || '').trim().toLowerCase();
    return swm === 'yes' || swm === 'true';
  });

  var fSh = ss.getSheetByName('Event Feedback');
  var comments = [];
  if (fSh) {
    comments = fSh.getDataRange().getValues().slice(1).filter(function(r) { return r[4]; }).map(function(r) {
      return {
        id: String(r[0] || ''),
        event: String(r[2] || ''),
        type: String(r[3] || 'Comment'),
        text: String(r[4] || ''),
        author: String(r[5] || 'Member')
      };
    }).reverse();
  }

  var payloadObj = {
    passcodeEnforced: true,
    events: events,
    members: members,
    rsvps: rsvps,
    projects: projects,
    docs: docs,
    polls: polls,
    alerts: alerts,
    comments: comments
  };
  putMemberCacheJson_(MEMBER_PAYLOAD_CACHE_KEY, payloadObj, MEMBER_CACHE_TTL_SEC);
  if (currentUser) {
    payloadObj.currentUser = currentUser;
    payloadObj.tasks = readMemberTasks_(ss, currentUser);
  }
  return ContentService.createTextOutput(JSON.stringify(payloadObj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var out = doPostInner_(e);
  invalidateMemberCache_();
  return out;
}

function getOrCreatePendingSheet_(ss) {
  var sh = ss.getSheetByName('Pending Updates');
  if (!sh) {
    sh = ss.insertSheet('Pending Updates');
    sh.appendRow(['Submission ID', 'Submitted At', 'Type', 'Target', 'Submitted By', 'Status', 'Summary', 'Payload JSON', 'Action Token', 'Reviewed By', 'Reviewed At']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function escapeHtmlEmail_(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function queuePendingUpdate_(ss, type, target, submittedBy, summary, payloadObj) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  var subId = 'UPD-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900);
  var token = Utilities.getUuid();
  var nowStr = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd HH:mm:ss');
  try {
    var sh = getOrCreatePendingSheet_(ss);
    sh.appendRow([
      subId,
      nowStr,
      type,
      target,
      submittedBy || 'Member',
      'Pending',
      summary,
      JSON.stringify(payloadObj || {}),
      token,
      '',
      ''
    ]);
  } finally {
    lock.releaseLock();
  }

  try {
    if (APPROVAL_NOTIFY_EMAIL && EXEC_WEB_APP_URL) {
      var approveUrl = EXEC_WEB_APP_URL + '?action=reviewPending&id=' + encodeURIComponent(subId) + '&decision=approve&token=' + encodeURIComponent(token);
      var rejectUrl = EXEC_WEB_APP_URL + '?action=reviewPending&id=' + encodeURIComponent(subId) + '&decision=reject&token=' + encodeURIComponent(token);
      var htmlBody = [
        '<div style="font-family:Arial,Helvetica,sans-serif;background:#090d16;color:#f1f5f9;padding:24px;border:2px solid #facc15;">',
        '<h2 style="margin:0 0 8px;color:#a3e635;">MAGB Pending Member Update</h2>',
        '<p style="margin:0 0 16px;color:#94a3b8;font-size:13px;">A member submitted a change from the Member Hub. Nothing has been written to the live sheet yet.</p>',
        '<table style="width:100%;border-collapse:collapse;background:#0f172a;border:1px solid #334155;margin-bottom:18px;font-size:14px;">',
        '<tr><td style="padding:8px 12px;color:#94a3b8;width:130px;"><strong>Submission ID</strong></td><td style="padding:8px 12px;color:#f8fafc;">' + escapeHtmlEmail_(subId) + '</td></tr>',
        '<tr><td style="padding:8px 12px;color:#94a3b8;"><strong>Type</strong></td><td style="padding:8px 12px;color:#facc15;"><strong>' + escapeHtmlEmail_(type) + '</strong></td></tr>',
        '<tr><td style="padding:8px 12px;color:#94a3b8;"><strong>Target</strong></td><td style="padding:8px 12px;color:#f8fafc;">' + escapeHtmlEmail_(target) + '</td></tr>',
        '<tr><td style="padding:8px 12px;color:#94a3b8;"><strong>Submitted By</strong></td><td style="padding:8px 12px;color:#f8fafc;">' + escapeHtmlEmail_(submittedBy || 'Member') + '</td></tr>',
        '<tr><td style="padding:8px 12px;color:#94a3b8;vertical-align:top;"><strong>Changes</strong></td><td style="padding:8px 12px;color:#e2e8f0;white-space:pre-line;">' + escapeHtmlEmail_(summary) + '</td></tr>',
        '</table>',
        '<div style="margin:20px 0;">',
        '<a href="' + approveUrl + '" style="display:inline-block;background:#84cc16;color:#090d16;font-weight:bold;text-decoration:none;padding:12px 20px;margin-right:10px;border:2px solid #000;">&#10003; Approve &amp; Apply</a>',
        '<a href="' + rejectUrl + '" style="display:inline-block;background:#ef4444;color:#ffffff;font-weight:bold;text-decoration:none;padding:12px 20px;border:2px solid #000;">&#10005; Reject</a>',
        '</div>',
        '<p style="margin:12px 0 0;color:#64748b;font-size:12px;">You can also review and approve this inside the Executive Portal &rarr; Approvals tab.</p>',
        '</div>'
      ].join('');
      MailApp.sendEmail({
        to: APPROVAL_NOTIFY_EMAIL,
        subject: '[MAGB Approval] ' + type + ': ' + target,
        body: 'Pending MAGB update (' + subId + ')\nType: ' + type + '\nTarget: ' + target + '\nSubmitted By: ' + (submittedBy || 'Member') + '\n\n' + summary + '\n\nApprove: ' + approveUrl + '\nReject: ' + rejectUrl,
        htmlBody: htmlBody
      });
    }
  } catch (mailErr) {}

  return subId;
}

function doPostInner_(e) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var data = JSON.parse(e.postData.contents);

  if (data.action === 'requestMemberCode') {
    var reqEmail = String(data.email || '').trim().toLowerCase();
    var m = findActiveMemberByEmail_(ss, reqEmail);
    if (!m) {
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: 'EMAIL_NOT_FOUND',
        message: 'That email is not listed as an Active or Rookie member. Ask an officer to update your roster email.'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var deliveryEmail = reqEmail || m.email;
    CacheService.getScriptCache().put(otpCacheKey_(deliveryEmail), JSON.stringify({ code: otp, email: deliveryEmail, primaryEmail: m.email, name: m.name }), 600);
    MailApp.sendEmail({
      to: deliveryEmail,
      subject: 'MAGB Crew Hub — Your 6-Digit Login Code: ' + otp,
      body: 'Hey ' + m.name + ',\n\nYour 6-digit login code for the Massachusetts Ghostbusters Crew Hub is:\n\n' + otp + '\n\nThis code expires in 10 minutes. Once signed in, your device stays unlocked for 90 days.'
    });
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      email: deliveryEmail,
      message: '6-digit code sent to ' + deliveryEmail + '!'
    })).setMimeType(ContentService.MimeType.JSON);
  }

  if (data.action === 'verifyMemberCode') {
    var verEmail = String(data.email || '').trim().toLowerCase();
    var verCode = String(data.code || '').trim();
    var cache = CacheService.getScriptCache();
    var rawOtp = cache.get(otpCacheKey_(verEmail));
    var otpObj = null;
    try { otpObj = rawOtp ? JSON.parse(rawOtp) : null; } catch (err) {}
    if (!otpObj || String(otpObj.code) !== verCode) {
      return ContentService.createTextOutput(JSON.stringify({
        ok: false,
        error: 'INVALID_CODE',
        message: 'Invalid or expired 6-digit code. Please try again or request a new code.'
      })).setMimeType(ContentService.MimeType.JSON);
    }
    try { cache.remove(otpCacheKey_(verEmail)); } catch (err) {}
    var newTok = Utilities.getUuid() + '-' + Date.now().toString(36);
    var sessions = getMemberSessions_();
    sessions[newTok] = { email: otpObj.email, name: otpObj.name, createdAt: Date.now() };
    saveMemberSessions_(sessions);
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      token: newTok,
      email: otpObj.email,
      memberName: otpObj.name
    })).setMimeType(ContentService.MimeType.JSON);
  }

  var suppliedToken = String(data.token || '').trim();
  var authedUser = suppliedToken ? verifyMemberToken_(ss, suppliedToken) : null;
  if (!authedUser) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'INVALID_SESSION', emailAuthEnforced: true }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // 0. Silent Usage Tracking (Member App -> Usage Log tab)
  if (data.action === 'logUsage') {
    var uSh = ss.getSheetByName('Usage Log');
    if (!uSh) {
      uSh = ss.insertSheet('Usage Log');
      uSh.appendRow(['Timestamp', 'App', 'User', 'Session ID', 'Last Seen', 'Duration Sec', 'Tabs Visited', 'App Version']);
      uSh.setFrozenRows(1);
    }
    var now = new Date();
    var sessId = String(data.sessionId || ('msess-' + now.getTime())).trim();
    var dur = Math.max(0, Math.round(Number(data.durationSec) || 0));
    var userLabel = String(data.memberName || '').trim() || 'Anonymous Crew';
    var tabsStr = String(data.tabs || '').trim();
    var verStr = String(data.version || APP_VERSION).trim();
    var lastRow = uSh.getLastRow();
    var foundRow = -1;
    if (lastRow >= 2) {
      var startRow = Math.max(2, lastRow - 200);
      var numRows = lastRow - startRow + 1;
      var uVals = uSh.getRange(startRow, 1, numRows, 8).getValues();
      for (var ui = uVals.length - 1; ui >= 0; ui--) {
        if (String(uVals[ui][3] || '').trim() === sessId) {
          foundRow = startRow + ui;
          var prevU = String(uVals[ui][2] || '').trim();
          if (userLabel === 'Anonymous Crew' && prevU && prevU !== 'Anonymous Crew') userLabel = prevU;
          var prevD = Number(uVals[ui][5]) || 0;
          if (prevD > dur) dur = prevD;
          break;
        }
      }
    }
    if (foundRow > 0) {
      uSh.getRange(foundRow, 3).setValue(userLabel);
      uSh.getRange(foundRow, 5).setValue(now);
      uSh.getRange(foundRow, 6).setValue(dur);
      if (tabsStr) uSh.getRange(foundRow, 7).setValue(tabsStr);
      if (verStr) uSh.getRange(foundRow, 8).setValue(verStr);
    } else {
      uSh.appendRow([now, 'Member App', userLabel, sessId, now, dur, tabsStr, verStr]);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  }

  // 1. RSVPs remain instant
  if (data.action === 'rsvp' && data.eventName && data.memberName) {
    var rSh = ss.getSheetByName('RSVPs');
    var rVals = rSh.getDataRange().getValues();
    var fRow = -1;
    for (var i = 1; i < rVals.length; i++) {
      if (String(rVals[i][2]).trim() === String(data.eventName).trim() &&
          String(rVals[i][3]).trim().toLowerCase() === String(data.memberName).trim().toLowerCase()) {
        fRow = i + 1;
        break;
      }
    }
    if (fRow > 0) {
      rSh.getRange(fRow, 2).setValue(new Date());
      rSh.getRange(fRow, 5).setValue(data.status || 'Yes');
      rSh.getRange(fRow, 6).setValue(data.note || '');
    } else {
      rSh.appendRow(['RSVP-' + Math.floor(1000 + Math.random() * 9000), new Date(), data.eventName, data.memberName, data.status || 'Yes', data.note || '', 'Day 1']);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  }

  // 2. Direct Own-Profile Self-Edit (v2.0.0 — Session-Token Ownership Lock, Live Sheet + Firestore)
  if (data.action === 'updateMemberContact') {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var mSh = ss.getSheetByName('Members');
      if (!mSh || mSh.getLastRow() < 2) {
        return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'MEMBERS_SHEET_MISSING' })).setMimeType(ContentService.MimeType.JSON);
      }
      var mVals = mSh.getDataRange().getValues();
      var mh = mVals[0].map(function(x) { return String(x || '').trim(); });
      var nameCol = mh.indexOf('Full Name');
      var emailCol = mh.indexOf('Email Address');
      var secCol = mh.indexOf('Secondary Email');
      var idCol = mh.indexOf('Member ID');
      var authedEmail = String(authedUser.email || '').trim().toLowerCase();
      var authedSec = String(authedUser.secondaryEmail || '').trim().toLowerCase();
      var authedName = String(authedUser.name || '').trim().toLowerCase();

      // Strictly locate ONLY the authenticated member's own row
      var targetRow = -1;
      for (var mi = 1; mi < mVals.length; mi++) {
        var rE = emailCol >= 0 ? String(mVals[mi][emailCol] || '').trim().toLowerCase() : '';
        var rS = secCol >= 0 ? String(mVals[mi][secCol] || '').trim().toLowerCase() : '';
        var rN = nameCol >= 0 ? String(mVals[mi][nameCol] || '').trim().toLowerCase() : '';
        if ((authedEmail && (rE === authedEmail || rS === authedEmail)) ||
            (authedSec && (rE === authedSec || rS === authedSec)) ||
            (authedName && rN === authedName)) {
          targetRow = mi + 1;
          break;
        }
      }
      if (targetRow < 2) {
        return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'OWN_PROFILE_NOT_FOUND' })).setMimeType(ContentService.MimeType.JSON);
      }
      // Reject if request explicitly tries to edit someone else's name
      if (data.memberName && String(data.memberName).trim().toLowerCase() !== String(mVals[targetRow - 1][nameCol] || '').trim().toLowerCase()) {
        return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'OWN_PROFILE_ONLY' })).setMimeType(ContentService.MimeType.JSON);
      }

      // Safe self-edit fields ONLY (Status, Role, Membership, Dues Paid, Member ID, Onboarding remain hard-locked)
      var fieldMap = {
        'Phone Number': data.phone,
        'Email Address': data.email,
        'Secondary Email': data.secondaryEmail,
        'Discord Name': data.discord,
        'Year Joined': data.yearJoined,
        'Street Address': data.street,
        'Town / City': data.city,
        'State': data.state,
        'Zip Code': data.zip,
        'Patch Name': data.patch,
        'Equipment & Pack': data.gear,
        'Notes & Specialization': data.specialty
      };
      Object.keys(fieldMap).forEach(function(colName) {
        var ci = mh.indexOf(colName);
        if (ci >= 0 && fieldMap[colName] !== undefined) {
          mSh.getRange(targetRow, ci + 1).setValue(String(fieldMap[colName] || '').trim());
        }
      });

      var updatedRow = mSh.getRange(targetRow, 1, 1, mh.length).getValues()[0];
      var docObj = { _row: targetRow };
      mh.forEach(function(h, idx) {
        if (!h) return;
        var v = updatedRow[idx];
        docObj[h] = (v instanceof Date) ? Utilities.formatDate(v, 'America/New_York', 'yyyy-MM-dd') : (v === null || v === undefined ? '' : String(v));
      });
      var docId = fbMemberSafeId_(docObj['Member ID'] || docObj['Full Name'] || ('row_' + targetRow));
      try { fbMemberWriteDoc_('members', docId, docObj); } catch (_fbErr) {}

      // Keep active OTP session valid if member updated their login email
      var newPrimary = String(docObj['Email Address'] || '').trim().toLowerCase();
      if (newPrimary && suppliedToken) {
        var sessions = getMemberSessions_();
        if (sessions[suppliedToken]) {
          sessions[suppliedToken].email = newPrimary;
          saveMemberSessions_(sessions);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({ ok: true, directSaved: true, member: docObj })).setMimeType(ContentService.MimeType.JSON);
    } finally {
      lock.releaseLock();
    }
  }

  // 3. Direct Workshop Build / Volunteer Save (v2.0.0 — No Officer Approval Required)
  if (data.action === 'upsertProject' && data.project) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var pSh = ss.getSheetByName('Projects');
      if (!pSh) return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'PROJECTS_SHEET_MISSING' })).setMimeType(ContentService.MimeType.JSON);
      var pVals = pSh.getDataRange().getValues();
      var ph = pVals[0].map(function(x) { return String(x || '').trim(); });
      var proj = data.project || {};
      var targetRow = (data.rowIndex && Number(data.rowIndex) >= 2 && Number(data.rowIndex) <= pVals.length) ? Number(data.rowIndex) : -1;
      if (targetRow > 0) {
        ph.forEach(function(col, ci) {
          if (col && proj[col] !== undefined) pSh.getRange(targetRow, ci + 1).setValue(proj[col]);
        });
      } else {
        if (!proj['Project ID']) proj['Project ID'] = 'PRJ-' + Date.now().toString().slice(-5);
        if (!proj['Owner']) proj['Owner'] = authedUser.name || 'Member';
        if (!proj['Status']) proj['Status'] = 'In Progress';
        var newRow = ph.map(function(col) { return proj[col] !== undefined ? proj[col] : ''; });
        pSh.appendRow(newRow);
        targetRow = pSh.getLastRow();
      }
      var savedRow = pSh.getRange(targetRow, 1, 1, ph.length).getValues()[0];
      var pDoc = { _row: targetRow };
      ph.forEach(function(h, idx) {
        if (!h) return;
        var v = savedRow[idx];
        pDoc[h] = (v instanceof Date) ? Utilities.formatDate(v, 'America/New_York', 'yyyy-MM-dd') : (v === null || v === undefined ? '' : String(v));
      });
      var pid = fbMemberSafeId_(pDoc['Project ID'] || pDoc['Task'] || ('row_' + targetRow));
      try { fbMemberWriteDoc_('projects', pid, pDoc); } catch (_fbErr) {}
      return ContentService.createTextOutput(JSON.stringify({ ok: true, directSaved: true, rowIndex: targetRow, project: pDoc })).setMimeType(ContentService.MimeType.JSON);
    } finally {
      lock.releaseLock();
    }
  }


  // 3b. Ask Janine AI Help Desk & Receipt Scan (v2.0.0)
  if (data.action === 'askJanine') {
    return ContentService.createTextOutput(JSON.stringify(memberAskJanineAction_(ss, data))).setMimeType(ContentService.MimeType.JSON);
  }
  if (data.action === 'scanReceiptWithGemini') {
    return ContentService.createTextOutput(JSON.stringify(memberScanReceiptAction_(ss, data))).setMimeType(ContentService.MimeType.JSON);
  }

  // 4. Crew Poll Vote (Shared Member Polls: instant Yes/No, Multiple Choice & optional Write-In)
  if (data.action === 'castPollVote' && data.memberName && (data.pollId || data.rowIndex)) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var pSh = ss.getSheetByName('Polls');
      if (pSh && pSh.getLastRow() >= 2) {
        var pVals = pSh.getDataRange().getValues();
        var ph = pVals[0].map(function(x) { return String(x || '').trim(); });
        var idCol = ph.indexOf('Poll ID'), yeaCol = ph.indexOf('Yea'), nayCol = ph.indexOf('Nay'), stCol = ph.indexOf('Status');
        var typeCol = ph.indexOf('Poll Type'), allowCol = ph.indexOf('Allow Custom'), optCol = ph.indexOf('Options'), shareCol = ph.indexOf('Share with Members');
        var targetRow = -1;
        for (var pi = 1; pi < pVals.length; pi++) {
          if ((data.pollId && idCol >= 0 && String(pVals[pi][idCol] || '').trim() === String(data.pollId).trim()) ||
              (data.rowIndex && Number(data.rowIndex) === pi + 1)) {
            targetRow = pi + 1;
            break;
          }
        }
        if (targetRow > 0) {
          var rowVals = pVals[targetRow - 1];
          var stVal = stCol >= 0 ? String(rowVals[stCol] || 'Open').trim().toLowerCase() : 'open';
          var shVal = shareCol >= 0 ? String(rowVals[shareCol] || '').trim().toLowerCase() : '';
          if (stVal === 'closed') {
            return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'POLL_CLOSED' })).setMimeType(ContentService.MimeType.JSON);
          }
          if (shVal !== 'yes' && shVal !== 'true') {
            return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'EXEC_ONLY_POLL' })).setMimeType(ContentService.MimeType.JSON);
          }
          var voter = String(data.memberName || '').trim();
          var isMc = typeCol >= 0 && String(rowVals[typeCol] || '').trim() === 'Multiple Choice';
          if (isMc && optCol >= 0) {
            var optObj = { choices: [], votes: {} };
            try {
              var rawOpt = String(rowVals[optCol] || '').trim();
              if (rawOpt) {
                var parsed = JSON.parse(rawOpt);
                if (parsed && Array.isArray(parsed.choices)) optObj.choices = parsed.choices;
                if (parsed && parsed.votes && typeof parsed.votes === 'object') optObj.votes = parsed.votes;
              }
            } catch (err) {}
            var choice = String(data.choice || data.vote || '').trim();
            var allowCust = allowCol >= 0 && String(rowVals[allowCol] || 'Yes').trim().toLowerCase() !== 'no';
            if (data.customOption && allowCust) {
              var newCh = String(data.customOption).trim();
              if (newCh) {
                var exists = optObj.choices.some(function(c) { return String(c).toLowerCase() === newCh.toLowerCase(); });
                if (!exists) optObj.choices.push(newCh);
                choice = optObj.choices.filter(function(c) { return String(c).toLowerCase() === newCh.toLowerCase(); })[0] || newCh;
              }
            }
            if (choice && optObj.choices.indexOf(choice) !== -1) {
              if (optObj.votes[voter] === choice && !data.customOption) delete optObj.votes[voter];
              else optObj.votes[voter] = choice;
              pSh.getRange(targetRow, optCol + 1).setValue(JSON.stringify(optObj));
            }
          } else {
            var parseList = function(raw) { return String(raw || '').split(',').map(function(x) { return x.trim(); }).filter(Boolean); };
            var yeas = yeaCol >= 0 ? parseList(rowVals[yeaCol]).filter(function(x) { return x.toLowerCase() !== voter.toLowerCase(); }) : [];
            var nays = nayCol >= 0 ? parseList(rowVals[nayCol]).filter(function(x) { return x.toLowerCase() !== voter.toLowerCase(); }) : [];
            var vLow = String(data.vote || '').trim().toLowerCase();
            if (vLow === 'yea' || vLow === 'yes') yeas.push(voter);
            else if (vLow === 'nay' || vLow === 'no') nays.push(voter);
            if (yeaCol >= 0) pSh.getRange(targetRow, yeaCol + 1).setValue(yeas.join(', '));
            if (nayCol >= 0) pSh.getRange(targetRow, nayCol + 1).setValue(nays.join(', '));
          }
          return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
        }
      }
    } finally {
      lock.releaseLock();
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'POLL_NOT_FOUND' })).setMimeType(ContentService.MimeType.JSON);
  }

  // 5. Event Comment / Feedback -> Append directly to Event Feedback tab (shared with Exec Feedback)
  if (data.action === 'completeMemberTask' && data.taskId) {
    var taskUserM = verifyMemberToken_(ss, String(data.token || '').trim());
    if (!taskUserM) return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Please sign in first.' })).setMimeType(ContentService.MimeType.JSON);
    var tShM = ss.getSheetByName('Tasks');
    if (!tShM) return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Tasks sheet not found.' })).setMimeType(ContentService.MimeType.JSON);
    var rowM = findMemberTaskRow_(tShM, data.taskId, taskUserM);
    if (rowM < 2) return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Task not found or not assigned to you.' })).setMimeType(ContentService.MimeType.JSON);
    var valsM = tShM.getRange(rowM, 1, 1, 15).getValues()[0];
    var nextSt = (String(data.status || 'Done').trim() === 'Open') ? 'Open' : 'Done';
    tShM.getRange(rowM, 11).setValue(nextSt);
    tShM.getRange(rowM, 13).setValue(nextSt === 'Done' ? new Date().toISOString().slice(0, 10) : '');
    var assignerEm = String(valsM[7] || '').trim().toLowerCase();
    if (assignerEm && assignerEm.indexOf('@') > 0 && nextSt === 'Done') {
      try {
        MailApp.sendEmail({
          to: assignerEm,
          subject: '[MAGB Task Complete] ' + String(valsM[1] || 'Task'),
          body: taskUserM.name + ' marked the task "' + String(valsM[1] || '') + '" as Complete!\n\nOpen the MAGB Executive Portal to view details.'
        });
      } catch (e) {}
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'ok', taskId: data.taskId, newStatus: nextSt })).setMimeType(ContentService.MimeType.JSON);
  }
  if (data.action === 'replyMemberTask' && data.taskId && data.text) {
    var taskUserR = verifyMemberToken_(ss, String(data.token || '').trim());
    if (!taskUserR) return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Please sign in first.' })).setMimeType(ContentService.MimeType.JSON);
    var tShR = ss.getSheetByName('Tasks');
    if (!tShR) return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Tasks sheet not found.' })).setMimeType(ContentService.MimeType.JSON);
    var rowR = findMemberTaskRow_(tShR, data.taskId, taskUserR);
    if (rowR < 2) return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'Task not found or not assigned to you.' })).setMimeType(ContentService.MimeType.JSON);
    var valsR = tShR.getRange(rowR, 1, 1, 15).getValues()[0];
    var repliesR = [];
    try { repliesR = JSON.parse(String(valsR[14] || '[]')); if (!Array.isArray(repliesR)) repliesR = []; } catch (e) { repliesR = []; }
    var textR = String(data.text || '').trim();
    repliesR.push({ author: taskUserR.name, role: 'member', timestamp: new Date().toISOString(), text: textR });
    tShR.getRange(rowR, 15).setValue(JSON.stringify(repliesR));
    var assignerEmR = String(valsR[7] || '').trim().toLowerCase();
    if (assignerEmR && assignerEmR.indexOf('@') > 0) {
      try {
        MailApp.sendEmail({
          to: assignerEmR,
          subject: '[MAGB Task Reply] ' + String(valsR[1] || 'Task'),
          body: taskUserR.name + ' replied on task "' + String(valsR[1] || '') + '":\n\n' + textR + '\n\nReply directly inside the MAGB Executive Portal.'
        });
      } catch (e) {}
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'ok', taskId: data.taskId, replies: repliesR })).setMimeType(ContentService.MimeType.JSON);
  }
  if (data.action === 'comment' && data.text) {
    var fSh = ss.getSheetByName('Event Feedback');
    if (fSh) {
      fSh.appendRow(['FBK-' + Date.now(), new Date(), data.eventName || '', 'Comment', data.text, data.author || 'Member', 'Open', '', 'Member App']);
      try { clearMemberCache_(); } catch (e) {}
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  }

  if (data.action === 'listEventPhotos' && data.eventName) {
    var listRes = listEventPhotosAction_(data.eventName, data.eventDate || '');
    return ContentService.createTextOutput(JSON.stringify(listRes)).setMimeType(ContentService.MimeType.JSON);
  }
  if (data.action === 'uploadEventPhoto' && data.eventName && data.dataUrl) {
    var upRes = uploadEventPhotoAction_(data.eventName, data.eventDate || '', data.dataUrl, data.uploader || (authedUser && authedUser.name) || 'MAGB Crew', data.fileName || '');
    return ContentService.createTextOutput(JSON.stringify(upRes)).setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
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

function readMemberTasks_(ss, user) {
  if (!user) return [];
  var rows = readTab_(ss, 'Tasks');
  var uEm = String(user.email || '').trim().toLowerCase();
  var uSec = String(user.secondaryEmail || '').trim().toLowerCase();
  var uName = String(user.name || '').trim().toLowerCase();
  var groupRollCalls = {};
  for (var i = 0; i < rows.length; i++) {
    var gr = rows[i];
    var gid = String(gr['Group ID'] || '').trim();
    if (!gid) continue;
    if (!groupRollCalls[gid]) groupRollCalls[gid] = [];
    groupRollCalls[gid].push({
      name: String(gr['Assigned To Name'] || 'Crew Member').trim(),
      status: String(gr['Status'] || 'Open').trim().toLowerCase() === 'done' ? 'Done' : 'Open',
      completedDate: String(gr['Completed Date'] || '').trim()
    });
  }
  return rows.filter(function(t) {
    var aEm = String(t['Assigned To Email'] || '').trim().toLowerCase();
    var aSec = String(t['Assigned To Secondary Email'] || '').trim().toLowerCase();
    var aName = String(t['Assigned To Name'] || '').trim().toLowerCase();
    if (uEm && (aEm === uEm || aSec === uEm)) return true;
    if (uSec && (aEm === uSec || aSec === uSec)) return true;
    if (uName && aName === uName) return true;
    return false;
  }).map(function(t) {
    var gid = String(t['Group ID'] || '').trim();
    if (gid && groupRollCalls[gid] && groupRollCalls[gid].length > 1) {
      t.groupRollCall = groupRollCalls[gid];
    }
    return t;
  });
}
function findMemberTaskRow_(sh, taskId, user) {
  var target = String(taskId || '').trim();
  if (!target || !user) return -1;
  var vals = sh.getDataRange().getValues();
  var uEm = String(user.email || '').trim().toLowerCase();
  var uSec = String(user.secondaryEmail || '').trim().toLowerCase();
  var uName = String(user.name || '').trim().toLowerCase();
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() !== target) continue;
    var aEm = String(vals[i][4] || '').trim().toLowerCase();
    var aSec = String(vals[i][5] || '').trim().toLowerCase();
    var aName = String(vals[i][3] || '').trim().toLowerCase();
    if ((uEm && (aEm === uEm || aSec === uEm)) || (uSec && (aEm === uSec || aSec === uSec)) || (uName && aName === uName)) {
      return i + 1;
    }
  }
  return -1;
}


// ============================================================================
// MAGB MEMBER HUB v2.0.0 — FIRESTORE MIRROR & ASK JANINE / RECEIPT HELPERS
// ============================================================================
var MEMBER_FIRESTORE_PROJECT_ID = 'magb-suite';

function fbMemberSafeId_(raw) {
  return String(raw || '').trim().replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 120) || ('doc_' + Date.now());
}

function fbMemberToValue_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number' && isFinite(v)) return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { stringValue: String(v) };
}

function fbMemberWriteDoc_(collection, docId, obj) {
  var fields = {};
  Object.keys(obj || {}).forEach(function(k) { fields[k] = fbMemberToValue_(obj[k]); });
  var url = 'https://firestore.googleapis.com/v1/projects/' + MEMBER_FIRESTORE_PROJECT_ID +
    '/databases/(default)/documents/' + encodeURIComponent(collection) + '/' + encodeURIComponent(docId);
  UrlFetchApp.fetch(url, {
    method: 'patch',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ fields: fields }),
    muteHttpExceptions: true
  });
}

function getMemberGeminiKey_(ss) {
  var k = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || '';
  if (k) return k;
  var sh = ss.getSheetByName('Settings');
  if (sh) {
    var vals = sh.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0] || '').trim().toLowerCase() === 'gemini api key') return String(vals[i][1] || '').trim();
    }
  }
  return '';
}

function memberAskJanineAction_(ss, data) {
  var apiKey = getMemberGeminiKey_(ss);
  if (!apiKey) return { ok: false, error: 'Gemini API key not configured.' };
  var prompt = String(data.prompt || '').trim();
  if (!prompt) return { ok: false, error: 'Empty prompt.' };
  var persona = data.persona === 'kevin'
    ? 'You are Kevin Beckman, the cheerful receptionist for the Massachusetts Ghostbusters (2016 mode). Be helpful, accurate, and concise.'
    : 'You are Janine Melnitz, the witty Firehouse HQ receptionist for the Massachusetts Ghostbusters. Be helpful, accurate, and concise.';
  var ctx = String(data.contextSummary || '').slice(0, 3000);
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
  var resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      contents: [{ parts: [{ text: persona + '\n\nCrew Hub Summary (non-sensitive):\n' + ctx + '\n\nMember Question: ' + prompt }] }]
    }),
    muteHttpExceptions: true
  });
  var json = JSON.parse(resp.getContentText() || '{}');
  var text = json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0] && json.candidates[0].content.parts[0].text;
  return text ? { ok: true, reply: text } : { ok: false, error: 'No response from Gemini.' };
}

function memberScanReceiptAction_(ss, data) {
  var apiKey = getMemberGeminiKey_(ss);
  if (!apiKey) return { ok: false, error: 'Gemini API key not configured.' };
  var b64 = String(data.base64Data || '').trim();
  if (!b64) return { ok: false, error: 'No image data provided.' };
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
  var resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      contents: [{
        parts: [
          { text: 'Extract receipt details as strict JSON with keys: vendor, amount, date (YYYY-MM-DD), category, notes. Return ONLY valid JSON.' },
          { inline_data: { mime_type: data.mimeType || 'image/jpeg', data: b64 } }
        ]
      }]
    }),
    muteHttpExceptions: true
  });
  var json = JSON.parse(resp.getContentText() || '{}');
  var raw = (json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0] && json.candidates[0].content.parts[0].text) || '{}';
  var clean = raw.replace(/```json|```/g, '').trim();
  try { return { ok: true, parsed: JSON.parse(clean) }; } catch (e) { return { ok: true, parsed: { vendor: 'Receipt', amount: '', date: '', notes: clean } }; }
}
