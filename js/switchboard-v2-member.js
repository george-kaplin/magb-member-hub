// ============================================================================
// MAGB MEMBER HUB v2.0.0 — 8-BIT / 16-BIT FIREHOUSE SWITCHBOARD SHELL
// Derived from Executive Portal v2.0 Shell (Exec-Only Modules Stripped)
// 5 Playable Skins • 71 External HD Icons • Inset Footer • FCM Push
// Ask Janine Photo & Receipt Drop • Direct Own-Profile & Workshop Edits
// ============================================================================
(function initMagbMemberSwitchboardV2() {
  'use strict';

  const MAGB_FCM_VAPID_KEY = 'BBrWrCSWSv9DMHxGl1F9eBFio7JYHWl0i_39iF1934oog1zToCq7v4MgqFyTqxnq5RsyMy3_oGZFfnn-pZwX7tA';

  const BANNERS = {
    gb1984:    'https://lh3.googleusercontent.com/d/1gYO_jr0SuPdIWH6V-UdPlxzBfh-m9ijR=w1600',
    synthwave: 'https://lh3.googleusercontent.com/d/1xNWWkczemQ9kTXD_8C8qF5obvtdPtL7e=w1600',
    rgb:       'https://lh3.googleusercontent.com/d/15-VRPnfaGSsgkF2GiL3xEHUdoLr1c-nx=w1600',
    atc:       'https://lh3.googleusercontent.com/d/1NPQRFuCTmkjwwDyLilrB2J-QZ0Pb7fFT=w1600',
    sumerian:  'https://lh3.googleusercontent.com/d/1gYO_jr0SuPdIWH6V-UdPlxzBfh-m9ijR=w1600'
  };

  const ECTO_SPRITES = {
    gb1984:    './icons/ecto_1984_clean.png?v=2.2.106',
    synthwave: './icons/ecto_synth_countach.png?v=2.2.106',
    rgb:       './icons/ecto_rgb.png?v=2.2.106',
    atc:       './icons/ecto_2016.png?v=2.2.106',
    sumerian:  './icons/ecto_gozer_clean.png?v=2.2.106'
  };

  const SKINS = [
    { id: 'gb1984',    name: 'Default (1984)',        badge: 'Ecto-Lime • Midnight Slate' },
    { id: 'synthwave', name: 'Synthwave 80s',         badge: 'Neon Sunset • Pastel Icons' },
    { id: 'rgb',       name: 'The Real Ghostbusters', badge: 'SNES Cobalt • 4 Jumpsuits' },
    { id: 'atc',       name: 'Answer the Call 2016',  badge: 'Blueprint • Safety Orange' },
    { id: 'sumerian',  name: 'Sumerian / Gozer',      badge: 'Obsidian • Monster Icons' }
  ];

  const SKIN_ICONS = {
    gb1984:    { events:'15', rsvp:'2', photos:'20', dispatch:'7', janine:'44', polls:'9', roster:'16', workshop:'5', receipts:'expenses_gb', docs:'48', settings:'45' },
    synthwave: { events:'synth_countach', rsvp:'sw_2', photos:'sw_20', dispatch:'sw_7', janine:'sw_44', polls:'sw_9', roster:'sw_16', workshop:'sw_5', receipts:'expenses_sw', docs:'sw_48', settings:'sw_45' },
    rgb:       { events:'rgb_ecto', rsvp:'42', photos:'rgb_egon', dispatch:'rgb_dispatch', janine:'30', polls:'rgb_polls', roster:'27', workshop:'23', receipts:'expenses_rgb', docs:'rgb_docs', settings:'46' },
    atc:       { events:'28', rsvp:'43', photos:'atc_kevin_sax', dispatch:'atc_dispatch', janine:'31', polls:'atc_polls', roster:'24', workshop:'22', receipts:'expenses_atc', docs:'atc_docs', settings:'47' },
    sumerian:  { events:'gozer_ecto', rsvp:'40', photos:'39', dispatch:'33', janine:'25', polls:'37', roster:'8', workshop:'13', receipts:'expenses_sumerian', docs:'53', settings:'36' }
  };

  const SUBNAV_ICONS = {
    events:   ['15', '20'],
    dispatch: ['7', '9', '17']
  };

  // Strictly Member-safe tiles (Treasury, Sign-Off & Admin Settings permanently excluded)
  const DEFAULT_TILES = [
    { id:'events',   bank:'field',     title:'Events',     sub:'Calendar & Feedback', subtabs:['Troop Calendar & Details', 'Event Feedback & Debriefs'] },
    { id:'rsvp',     bank:'field',     title:'RSVP',       sub:'In / Maybe / Out',    subtabs:[] },
    { id:'photos',   bank:'field',     title:'Photos',     sub:'Shared Drive',        subtabs:[] },
    { id:'dispatch', bank:'firehouse', title:'Dispatch',   sub:'Announcements, Polls & Work Orders', subtabs:['Announcements', 'Polls', 'Work Orders'] },
    { id:'janine',   bank:'firehouse', title:'Ask Janine', sub:'AI Help & Drop',      subtabs:[] },
    { id:'polls',    bank:'firehouse', title:'Polls',      sub:'Crew Voting',         subtabs:[] },
    { id:'roster',   bank:'firehouse', title:'Roster',     sub:'Crew & My Profile',   subtabs:[] },
    { id:'workshop', bank:'firehouse', title:'Workshop',   sub:'Builds & Props',      subtabs:[] },
    { id:'receipts', bank:'firehouse', title:'Receipts',   sub:'Submit Receipt',      subtabs:[] },
    { id:'docs',     bank:'firehouse', title:'Docs',       sub:"Tobin's Guide",       subtabs:[] },
    { id:'settings', bank:'firehouse', title:'Settings',   sub:'Skins & Layout',      subtabs:[] }
  ];

  const SUMERIAN_LABELS = {
    events:'Portals', rsvp:'Summons', photos:'Visions', dispatch:'Screams',
    janine:'Oracle', polls:'Omens', roster:'Acolytes', workshop:'Forge',
    receipts:'Tithes', docs:'Scrolls', settings:'Rituals'
  };

  const v2 = {
    skin: (() => {
      try {
        const s = localStorage.getItem('magb_v2_skin') || 'gb1984';
        return SKINS.some(x => x.id === s) ? s : 'gb1984';
      } catch (_e) { return 'gb1984'; }
    })(),
    crtOn: (() => { try { return localStorage.getItem('magb_v2_crt') !== '0'; } catch (_e) { return true; } })(),
    sfxOn: (() => { try { return localStorage.getItem('magb_v2_sfx') === '1'; } catch (_e) { return false; } })(),
    backlitOn: (() => { try { return localStorage.getItem('magb_v2_backlit') !== '0'; } catch (_e) { return true; } })(),
    activeTile: (() => {
      try {
        const id = localStorage.getItem('magb_mv2_active_tile') || '';
        return id && DEFAULT_TILES.some(t => t.id === id) ? id : null;
      } catch (_e) { return null; }
    })(),
    activeSubTab: (() => {
      try { return Math.max(0, parseInt(localStorage.getItem('magb_mv2_active_subtab') || '0', 10) || 0); }
      catch (_e) { return 0; }
    })(),
    jiggleMode: false,
    adminTileToggles: {},
    tileOrder: (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('magb_v2_member_tile_order') || 'null');
        if (Array.isArray(saved) && saved.length) return saved;
      } catch (_e) {}
      return DEFAULT_TILES.map(t => t.id);
    })(),
    hiddenTiles: (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('magb_v2_member_hidden_tiles') || '[]');
        return Array.isArray(saved) ? saved : [];
      } catch (_e) { return []; }
    })(),
    janineMessages: [
      { role: 'bot', text: "Ghostbusters, whaddaya want? Ask me about upcoming troops, your tasks, or crew info — or tap 📎 to drop an Event Photo or Receipt!" }
    ],
    pendingDrop: null,
    photoSearch: '',
    photoSort: (() => { try { return localStorage.getItem('magb_mv2_photo_sort') || 'newest'; } catch (_e) { return 'newest'; } })(),
    photoCounts: (() => { try { return JSON.parse(localStorage.getItem('magb_v2_photo_counts') || '{}') || {}; } catch (_e) { return {}; } })(),
    photoCountsLoading: false,
    photoCountsLoaded: false,
    janineThinking: false,
    receiptForm: {
      dataUrl: '', mimeType: 'image/jpeg', fileName: '', vendor: '', amount: '',
      date: new Date().toISOString().slice(0, 10), purpose: '', linkedEvent: '',
      approvedBy: '', preApproved: false, needsReimbursement: false, scanning: false, busy: false, confirmation: null, error: ''
    }
  };

  window.magbMemberV2 = v2;

  // --- PWA App Icon Badge & FCM Web Push ---
  window.magbUpdateAppBadge = function magbUpdateAppBadge(count) {
    try {
      const n = Math.max(0, Number(count) || 0);
      if (n > 0 && typeof navigator.setAppBadge === 'function') navigator.setAppBadge(n).catch(() => {});
      else if (n === 0 && typeof navigator.clearAppBadge === 'function') navigator.clearAppBadge().catch(() => {});
    } catch (_e) {}
  };

  window.magbEnablePushNotifications = async function magbEnablePushNotifications() {
    try {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) {
        return { ok: false, error: 'Push requires a modern browser or Add to Home Screen on iOS.' };
      }
      const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (perm !== 'granted') {
        try { localStorage.setItem('magb_v2_push', '0'); } catch (_e) {}
        return { ok: false, error: 'Notification permission was not granted.' };
      }
      try { localStorage.setItem('magb_v2_push', '1'); } catch (_e) {}
      let token = '';
      try {
        if (typeof firebase !== 'undefined' && firebase.messaging) {
          const swReg = await navigator.serviceWorker.register('./firebase-messaging-sw.js', { scope: './firebase-cloud-messaging-push-scope' });
          token = await firebase.messaging().getToken({ vapidKey: MAGB_FCM_VAPID_KEY, serviceWorkerRegistration: swReg });
          if (token && window.magbDb) {
            const email = ((window.currentMemberUser && window.currentMemberUser.email) || localStorage.getItem('magb_member_email') || 'member').toLowerCase().trim();
            const docId = 'member_' + email.replace(/[^a-z0-9_.-]/g, '_');
            await window.magbDb.collection('fcmTokens').doc(docId).set({
              email, app: 'member', token, updatedAt: new Date().toISOString()
            }, { merge: true }).catch((e) => console.warn('Member FCM token save failed:', e));
          }
        }
      } catch (_tokErr) {}
      return { ok: true, token };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  };

  window.magbDisablePushNotifications = async function magbDisablePushNotifications() {
    try {
      try { localStorage.setItem('magb_v2_push', '0'); } catch (_e) {}
      try {
        if (typeof firebase !== 'undefined' && firebase.messaging) {
          await firebase.messaging().deleteToken().catch(() => {});
        }
      } catch (_mErr) {}
      const email = ((window.currentMemberUser && window.currentMemberUser.email) || localStorage.getItem('magb_member_email') || '').toLowerCase().trim();
      if (email && window.magbDb) {
        await window.magbDb.collection('fcmTokens').doc('member_' + email.replace(/[^a-z0-9_.-]/g, '_')).delete().catch(() => {});
      }
      return { ok: true };
    } catch (e) { return { ok: true }; }
  };

  // --- Lightweight 8-Bit SFX (OFF by default) ---
  let audioCtx = null;
  function syncLegacySfxFlag() {
    try { if (typeof window.magbSetSfxEnabled === 'function') window.magbSetSfxEnabled(!!v2.sfxOn); } catch (_e) {}
  }
  syncLegacySfxFlag();

  function playSfx(type) {
    if (!v2.sfxOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const tone = (freq, startOff, dur, wave, vol) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = wave || 'square';
        osc.frequency.setValueAtTime(freq, now + startOff);
        gain.gain.setValueAtTime(vol || 0.05, now + startOff);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + startOff + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + startOff);
        osc.stop(now + startOff + dur + 0.01);
      };
      if (type === 'open') {
        // PKE dual-chirp
        tone(523.25, 0.00, 0.055, 'square', 0.045);
        tone(783.99, 0.045, 0.065, 'square', 0.05);
        tone(1046.5, 0.095, 0.08, 'triangle', 0.055);
      } else if (type === 'back') {
        // Descending power-down
        tone(493.88, 0.00, 0.05, 'square', 0.045);
        tone(329.63, 0.045, 0.06, 'square', 0.045);
        tone(220.0, 0.095, 0.08, 'triangle', 0.04);
      } else if (type === 'confirm') {
        // 3-note Proton Power-Up arpeggio
        tone(523.25, 0.00, 0.05, 'square', 0.045);
        tone(659.25, 0.045, 0.05, 'square', 0.045);
        tone(783.99, 0.09, 0.055, 'square', 0.05);
        tone(1046.5, 0.135, 0.10, 'triangle', 0.06);
      } else if (type === 'delete') {
        // Low ghost-trap thud
        tone(220.0, 0.00, 0.07, 'sawtooth', 0.05);
        tone(123.47, 0.06, 0.11, 'sawtooth', 0.05);
      } else if (type === 'toggle') {
        // Crisp mechanical switch clack
        tone(740.0, 0.00, 0.035, 'triangle', 0.05);
        tone(587.33, 0.03, 0.045, 'square', 0.035);
      } else if (type === 'tab' || type === 'subtab') {
        // Quick arcade subtab tick
        tone(659.25, 0.00, 0.04, 'square', 0.04);
        tone(880.0, 0.035, 0.05, 'triangle', 0.045);
      } else {
        // Subtle UI button tap
        tone(540.0, 0.00, 0.04, 'triangle', 0.045);
      }
    } catch (_e) {}
  }

  if (!window.__magbV2SfxDelegated) {
    window.__magbV2SfxDelegated = true;
    document.addEventListener('click', (e) => {
      if (!v2.sfxOn) return;
      const btn = e.target && e.target.closest ? e.target.closest('button, [role="button"], a.hq-btn') : null;
      if (!btn || btn.disabled) return;
      const oc = String(btn.getAttribute('onclick') || '');
      if (btn.classList.contains('switch-key') || btn.classList.contains('subtab') || btn.classList.contains('skin-card') ||
          /magbMV2(OpenTile|GoHome|SelectSubTab|SetSkin|Toggle)\b/.test(oc)) return;
      const txt = (btn.textContent || btn.getAttribute('aria-label') || '').toLowerCase();
      if (/delete|remove|trash|clear|revoke|sign out/.test(txt)) playSfx('delete');
      else if (/save|approve|submit|send|export|csv|pdf|email|ai|push|confirm|add |create/.test(txt)) playSfx('confirm');
      else if (/cancel|close|back|←|✕|×/.test(txt)) playSfx('back');
      else if (/toggle|on|off|shown|hidden/.test(txt)) playSfx('toggle');
      else playSfx('tap');
    }, true);
  }

  function tileLabel(t) {
    if (v2.skin === 'sumerian' && SUMERIAN_LABELS[t.id]) return SUMERIAN_LABELS[t.id];
    if (v2.skin === 'atc' && t.id === 'janine') return 'Ask Kevin';
    return t.title;
  }

  function iconSrc(tileId) {
    const map = SKIN_ICONS[v2.skin] || SKIN_ICONS.gb1984;
    return `./icons/${map[tileId] || '15'}.png`;
  }

  const SUBNAV_TILE_MAP = {
    events:   { 0: 'events', 1: 'photos' },
    dispatch: { 0: 'dispatch' }
  };
  const SYNTHWAVE_SUBNAV_SW = new Set(['2', '5', '7', '9', '16', '18', '20', '44', '45', '48']);

  function subnavIconSrc(tileId, idx) {
    const mappedTile = SUBNAV_TILE_MAP[tileId] && SUBNAV_TILE_MAP[tileId][idx];
    if (mappedTile) return iconSrc(mappedTile);
    if (idx === 0) return iconSrc(tileId);
    const arr = SUBNAV_ICONS[tileId];
    const key = (arr && arr[idx]) || (SKIN_ICONS[v2.skin] && SKIN_ICONS[v2.skin][tileId]) || '15';
    if (v2.skin === 'synthwave' && SYNTHWAVE_SUBNAV_SW.has(String(key))) return `./icons/sw_${key}.png`;
    return `./icons/${key}.png`;
  }

  function getMemberLiveState() {
    let appData = null;
    let polls = [];
    try { if (typeof APP_DATA !== 'undefined' && APP_DATA) appData = APP_DATA; } catch (_e) {}
    try { if (typeof pollsData !== 'undefined' && Array.isArray(pollsData)) polls = pollsData; } catch (_e) {}
    const base = appData || window.state || {};
    return {
      events: Array.isArray(base.events) ? base.events : [],
      members: Array.isArray(base.members) ? base.members : [],
      tasks: Array.isArray(window._memberAllTasksRaw) ? window._memberAllTasksRaw : (Array.isArray(window._memberTasks) ? window._memberTasks : (Array.isArray(base.tasks) ? base.tasks : [])),
      alerts: Array.isArray(base.alerts) ? base.alerts : [],
      polls: polls.length ? polls : (Array.isArray(base.polls) ? base.polls : [])
    };
  }

  function getMemberUserLabel() {
    const prev = (typeof window.magbGetPreviewAs === 'function') ? window.magbGetPreviewAs() : null;
    if (prev && prev.name) return prev.name;
    let email = '';
    try { if (typeof memberAuthEmail !== 'undefined' && memberAuthEmail) email = String(memberAuthEmail).trim().toLowerCase(); } catch (_e) {}
    if (!email) {
      try { email = (localStorage.getItem('magb_member_email_v1') || localStorage.getItem('magb_member_email') || '').trim().toLowerCase(); } catch (_e) {}
    }
    if (!email && window.currentMemberUser && window.currentMemberUser.email) {
      email = String(window.currentMemberUser.email).trim().toLowerCase();
    }
    if (window.currentMemberUser && window.currentMemberUser.name) {
      return window.currentMemberUser.name;
    }
    if (email) {
      const st = getMemberLiveState();
      const hit = st.members.find(m => {
        const p1 = String(m.email || m.Email || m['Email Address'] || '').trim().toLowerCase();
        const p2 = String(m.secondaryEmail || m['Secondary Email'] || '').trim().toLowerCase();
        return (p1 && p1 === email) || (p2 && p2 === email);
      });
      if (hit && (hit.name || hit['Full Name'])) {
        const resolved = String(hit.name || hit['Full Name']).trim();
        try {
          if (!localStorage.getItem('magb_member_active_name')) localStorage.setItem('magb_member_active_name', resolved);
          if (!localStorage.getItem('magb_member_email_v1')) localStorage.setItem('magb_member_email_v1', email);
        } catch (_e) {}
        return resolved;
      }
    }
    try {
      const savedName = (localStorage.getItem('magb_member_active_name') || '').trim();
      if (savedName) return savedName;
    } catch (_e) {}
    try {
      if (typeof myMemberName !== 'undefined' && String(myMemberName || '').trim()) return String(myMemberName).trim();
    } catch (_e) {}
    if (email) return email;
    return 'CREW MEMBER';
  }

  async function postMemberActionJson(body) {
    let url = '';
    let tok = '';
    try { if (typeof syncUrl !== 'undefined' && syncUrl) url = syncUrl; } catch (_e) {}
    try { if (typeof memberPasscode !== 'undefined' && memberPasscode) tok = memberPasscode; } catch (_e) {}
    if (!url) return { ok: false, error: 'SYNC_URL_NOT_SET' };
    if (!navigator.onLine) return { ok: false, error: 'OFFLINE' };
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({}, body, tok ? { token: tok } : {}))
    });
    let parsed = null;
    try { parsed = await resp.json(); } catch (_e) {}
    return parsed || { ok: false, error: 'NON_JSON_RESPONSE' };
  }

  function getCurrentMemberNameLow() {
    try {
      const inp = document.getElementById('poll-voter-name') || document.getElementById('my-member-name');
      if (inp && inp.value && inp.value.trim()) return inp.value.trim().toLowerCase();
      if (typeof myMemberName === 'string' && myMemberName.trim()) return myMemberName.trim().toLowerCase();
      const saved = localStorage.getItem('magb_member_my_name_v1') || '';
      if (saved.trim()) return saved.trim().toLowerCase();
    } catch (_e) {}
    return '';
  }

  function hasMemberVotedPoll(p, meLow) {
    if (!p || !meLow) return false;
    const matchesMe = (s) => {
      const v = String(s || '').trim().toLowerCase();
      return !!v && (v === meLow || v.includes(meLow) || meLow.includes(v));
    };
    const isMc = String(p['Poll Type'] || '').trim() === 'Multiple Choice';
    if (isMc) {
      try {
        const raw = p['Options'];
        const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const votes = (obj && obj.votes && typeof obj.votes === 'object') ? obj.votes : {};
        if (Object.keys(votes).some(matchesMe)) return true;
      } catch (_e) {}
    } else {
      const yeas = String(p['Yea'] || '').split(',').map(s => s.trim()).filter(Boolean);
      const nays = String(p['Nay'] || '').split(',').map(s => s.trim()).filter(Boolean);
      const abstains = String(p['Abstain'] || '').split(',').map(s => s.trim()).filter(Boolean);
      if ([...yeas, ...nays, ...abstains].some(matchesMe)) return true;
    }
    return false;
  }

  function getMemberReadAlertsSet() {
    try { return new Set(JSON.parse(localStorage.getItem('magb_member_read_alerts_v1') || '[]').map(String)); } catch (_e) { return new Set(); }
  }

  function markMemberAlertsRead() {
    const st = getMemberLiveState();
    const readSet = getMemberReadAlertsSet();
    let changed = false;
    (st.alerts || []).forEach(a => {
      const k = String(a && (a['Alert ID'] || a._row) || '');
      if (k && !readSet.has(k)) { readSet.add(k); changed = true; }
    });
    if (changed) {
      try { localStorage.setItem('magb_member_read_alerts_v1', JSON.stringify(Array.from(readSet).slice(-200))); } catch (_e) {}
    }
  }

  function isMemberTaskOverdue(t) {
    const due = String((t && (t['Due Date'] || t.dueDate)) || '').trim().slice(0, 10);
    if (!due || !/^\d{4}-\d{2}-\d{2}$/.test(due)) return false;
    return due < new Date().toISOString().slice(0, 10);
  }

  function isMemberEventActionableForBadge(ev) {
    if (!ev) return false;
    const status = String(ev['Status'] || ev.status || '').trim().toLowerCase();
    if (!status || status.includes('cancel') || status.includes('complete') || status.includes('archive') || status.includes('postpone')) return false;
    if (status.includes('tentative')) {
      const gi = ev['Gauge Interest'] ?? ev.gaugeInterest ?? '';
      return gi === true || /^(yes|true|1)$/i.test(String(gi).trim());
    }
    return status.includes('confirm');
  }

  function normMemberPersonTokens(raw) {
    return String(raw || '').toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  }
  function memberPersonNamesMatch(aRaw, bRaw) {
    const a = normMemberPersonTokens(aRaw);
    const b = normMemberPersonTokens(bRaw);
    if (!a.length || !b.length) return false;
    const as = a.join(' '), bs = b.join(' ');
    if (as === bs) return true;
    // Match first + last name ignoring middle names/initials (e.g. "David A Silva" === "David Silva")
    if (a.length >= 2 && b.length >= 2 && a[0] === b[0] && a[a.length - 1] === b[b.length - 1]) return true;
    return false;
  }
  function memberRsvpMatchesUser(entryKeyOrObj, meLow, meEmail, meSec, meId) {
    const isObj = entryKeyOrObj && typeof entryKeyOrObj === 'object';
    const eName = isObj ? String(entryKeyOrObj.name || entryKeyOrObj['Member Name'] || '').trim() : String(entryKeyOrObj || '').trim();
    const eEmail = isObj ? String(entryKeyOrObj.email || entryKeyOrObj['Email Address'] || '').trim().toLowerCase() : '';
    const eId = isObj ? String(entryKeyOrObj.memberId || entryKeyOrObj['Member ID'] || '').trim().toLowerCase() : '';
    const eLow = eName.toLowerCase();
    if (meEmail && (eEmail === meEmail || eLow === meEmail)) return true;
    if (meSec && (eEmail === meSec || eLow === meSec)) return true;
    if (meId && (eId === meId || eLow === meId)) return true;
    if (meLow && memberPersonNamesMatch(eName, meLow)) return true;
    return false;
  }

  function getMemberUnrsvpdEventsCount(st, meLow) {
    if (!window.__magbMemberLiveHydrated || !window.__magbMemberRsvpsLoaded) return 0;
    const events = Array.isArray(st.events) ? st.events : [];
    const rsvpsMap = (typeof rsvpsByEvent !== 'undefined' && rsvpsByEvent && typeof rsvpsByEvent === 'object') ? rsvpsByEvent : {};
    const todayIso = new Date().toISOString().slice(0, 10);
    let meEmail = '', meSec = '', meId = '';
    try {
      const cu = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : (window.currentUser || {});
      meEmail = String(cu.email || window.currentMemberEmail || localStorage.getItem('magb_member_email') || '').trim().toLowerCase();
      meSec = String(cu.secondaryEmail || '').trim().toLowerCase();
      meId = String(cu.memberId || cu['Member ID'] || '').trim().toLowerCase();
    } catch (_e) {}
    if (!meLow && !meEmail && !meId) return 0;
    return events.filter(ev => {
      if (isHiddenExecMeeting(ev)) return false;
      if (!isMemberEventActionableForBadge(ev)) return false;
      const d = String(ev['End Date'] || ev['Start Date'] || ev.date || '').trim().slice(0, 10);
      if (d && d < todayIso) return false;
      const evName = String(ev['Event Name'] || ev.name || ev.title || '').trim();
      const evEntries = rsvpsMap[evName];
      let hasResp = false;
      if (Array.isArray(evEntries)) {
        hasResp = evEntries.some(r => {
          if (!r || typeof r !== 'object') return false;
          const val = String(r.status || r['Response'] || r['Status'] || '').trim();
          return !!val && memberRsvpMatchesUser(r, meLow, meEmail, meSec, meId);
        });
      } else if (evEntries && typeof evEntries === 'object') {
        hasResp = Object.keys(evEntries).some(k => {
          const val = String(evEntries[k] || '').trim();
          return !!val && memberRsvpMatchesUser(k, meLow, meEmail, meSec, meId);
        });
      }
      return !hasResp;
    }).length;
  }

  function isHiddenExecMeeting(ev) {
    if (!ev || typeof ev !== 'object') return false;
    const t = String(ev['Event Type'] || ev.type || '').trim();
    if (!/^meeting$/i.test(t)) return false;
    if (typeof window.magbIsMemberInvitedToRecord === 'function') {
      return !window.magbIsMemberInvitedToRecord(ev);
    }
    const aud = String(ev['Meeting Audience'] || ev.meetingAudience || '').trim();
    return !/^all\s+members$/i.test(aud);
  }

  function getLiveCounts() {
    const st = getMemberLiveState();
    const hydrated = !!window.__magbMemberLiveHydrated;
    const meLow = getCurrentMemberNameLow();
    const idReady = Boolean(meLow);
    const readAlerts = getMemberReadAlertsSet();
    const dismissedSet = getMemDismissedDispatch();
    const openTasksList = (hydrated && idReady) ? st.tasks.filter(t => {
      if (!t || /done|complete|closed/i.test(String(t.Status || t.status || ''))) return false;
      if (typeof window.magbIsTaskForMember === 'function') return window.magbIsTaskForMember(t);
      const aName = String(t['Assigned To Name'] || t.assignedToName || t['Assigned To'] || t.assignedTo || t.Assignee || '').trim().toLowerCase();
      const aEmail = String(t['Assigned To Email'] || t.assignedToEmail || '').trim().toLowerCase();
      const aSec = String(t['Assigned To Secondary Email'] || t.assignedToSecondaryEmail || '').trim().toLowerCase();
      if (/\b(exec|board|treasurer|admin|officer)\b/i.test(aName)) return false;
      if (/^(all|all members|all crew|everyone|crew)$/i.test(aName)) return true;
      if (!meLow) return false;
      return (aEmail && aEmail === meLow) || (aSec && aSec === meLow) || (aName && (aName === meLow || aName.includes(meLow) || meLow.includes(aName)));
    }) : [];
    const tasksOpen = openTasksList.length;
    const tasksOverdue = openTasksList.filter(isMemberTaskOverdue).length;
    const todayIso = new Date().toISOString().slice(0, 10);
    const unreadAlerts = hydrated ? st.alerts.filter(a => {
      if (!a || a.expired || /archived|expired|closed|inactive/i.test(String(a.Status || ''))) return false;
      const aud = String(a['Audience'] || 'All Crew').trim().toLowerCase();
      if (/\b(exec|executive|board|treasurer|admin|officer)\b/.test(aud)) return false;
      const exp = String(a['Expires'] || '').trim();
      if (exp && /^\d{4}-\d{2}-\d{2}$/.test(exp) && exp < todayIso) return false;
      const dKey = 'alt:' + String(a['Alert ID'] || a._row || a['Title'] || '') + ':' + String(a['Timestamp'] || '');
      if (dismissedSet.has(dKey)) return false;
      return true;
    }).length : 0;
    const polls = (hydrated && idReady) ? st.polls.filter(p => {
      if (!p || /closed|ended/i.test(String(p.Status || ''))) return false;
      if (!['yes', 'true'].includes(String(p['Share with Members'] || '').trim().toLowerCase())) return false;
      return !hasMemberVotedPoll(p, meLow);
    }).length : 0;
    const unrsvpdEvents = getMemberUnrsvpdEventsCount(st, meLow);
    const totalActionable = tasksOpen + polls + unrsvpdEvents;
    const total = totalActionable + unreadAlerts;
    try {
      if (typeof window.magbUpdateAppBadge === 'function') window.magbUpdateAppBadge(totalActionable);
      else if (totalActionable > 0 && typeof navigator.setAppBadge === 'function') navigator.setAppBadge(totalActionable).catch(() => {});
      else if (totalActionable === 0 && typeof navigator.clearAppBadge === 'function') navigator.clearAppBadge().catch(() => {});
    } catch (_badgeErr) {}
    return { events: 0, rsvp: unrsvpdEvents, dispatch: tasksOpen, tasksOpen, tasksOverdue, unreadAlerts, unreadAnns: unreadAlerts, polls, unrsvpdEvents, totalActionable, total };
  }

  function applyBodyClasses() {
    const b = document.body;
    b.classList.add('v2-active', 'bg-grid');
    SKINS.forEach(s => b.classList.remove('skin-' + s.id));
    b.classList.add('skin-' + v2.skin);
    ['nostromo-mode', 'theme-gb1989', 'theme-light', 'theme-synthwave-hc', 'sumerian-glyphs'].forEach(c => b.classList.remove(c));
    b.classList.toggle('crt-on', !!v2.crtOn);
    b.classList.toggle('alerts-backlit', !!v2.backlitOn);
    b.classList.toggle('v2-backlit-off', !v2.backlitOn);
    const isHome = !v2.activeTile;
    const isCustom = v2.activeTile === 'janine' || v2.activeTile === 'settings' || v2.activeTile === 'receipts' || v2.activeTile === 'photos' || v2.activeTile === 'rsvp';
    b.classList.toggle('v2-home-open', isHome);
    b.classList.toggle('v2-tool-open', !isHome && !isCustom);
    b.classList.toggle('v2-custom-panel-open', isCustom);
  }

  function renderBannerHtml() {
    const bannerImg = BANNERS[v2.skin] || BANNERS.gb1984;
    const ectoImg = ECTO_SPRITES[v2.skin] || ECTO_SPRITES.gb1984;
    let logoHtml = '';
    if (v2.skin === 'gb1984') {
      logoHtml = `
        <svg viewBox="-15 -10 950 215" role="img" aria-label="Massachusetts Ghostbusters" style="height:82px;width:auto;max-width:94%;overflow:visible;">
          <defs>
            <filter id="v2BlueGlowM" x="-25%" y="-35%" width="150%" height="170%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b1" />
              <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b2" />
              <feColorMatrix in="b1" type="matrix" values="0 0 0 0 0.30 0 0 0 0 0.64 0 0 0 0 1.00 0 0 0 0.95 0" result="g1" />
              <feColorMatrix in="b2" type="matrix" values="0 0 0 0 0.20 0 0 0 0 0.55 0 0 0 0 1.00 0 0 0 0.65 0" result="g2" />
              <feMerge><feMergeNode in="g2"/><feMergeNode in="g1"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <g filter="url(#v2BlueGlowM)" font-family="Cinzel, Georgia, serif" font-weight="900">
            <text x="38" y="74" font-size="44" letter-spacing="9" fill="#05070B" stroke="#4DA3FF" stroke-width="2.2" paint-order="stroke fill">MASSACHUSETTS</text>
            <text x="34" y="164" font-size="88" letter-spacing="4" fill="#05070B" stroke="#4DA3FF" stroke-width="3.2" paint-order="stroke fill">GHOSTBUSTERS</text>
          </g>
        </svg>`;
    } else if (v2.skin === 'rgb') {
      logoHtml = `<div class="brand-kicker">THE REAL</div><h1 class="brand-logo">MASSACHUSETTS GHOSTBUSTERS</h1>`;
    } else {
      logoHtml = `<div class="brand-kicker">MASSACHUSETTS</div><h1 class="brand-logo">GHOSTBUSTERS</h1>`;
    }
    return `
      <div class="hero-banner">
        <img class="banner-bg" src="${bannerImg}" alt="" referrerpolicy="no-referrer" decoding="async" onerror="if(!this.dataset.fb){this.dataset.fb='1';var m=this.src.match(/\/d\/([^=/?]+)/);if(m){this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1600';return;}}this.style.display='none';" />
        <div class="banner-vignette"></div>
        <div class="logo-overlay">${logoHtml}</div>
        <img class="ecto-cruiser" src="${ectoImg}" alt="Ecto-1" />
      </div>
      <div class="skin-trim-bar"></div>`;
  }

  function orderedTiles() {
    const map = new Map(DEFAULT_TILES.map(t => [t.id, t]));
    const out = [];
    v2.tileOrder.forEach(id => { if (map.has(id)) { out.push(map.get(id)); map.delete(id); } });
    map.forEach(t => out.push(t));
    return out;
  }

  function isTileAllowedByAdmin(tileId) {
    if (tileId === 'settings') return true;
    if (v2.adminTileToggles && v2.adminTileToggles[tileId] === false) return false;
    return true;
  }

  function renderSwitchKey(t, counts) {
    const badge = counts[t.id] || 0;
    const hasBadge = badge > 0;
    const isDispatch = t.id === 'dispatch';
    const isRsvp = t.id === 'rsvp';
    const isPolls = t.id === 'polls';
    const hasSoftNew = isDispatch && (counts.tasksOpen || 0) === 0 && (counts.unreadAnns || 0) > 0;
    const hasTileAction = (isDispatch && (counts.tasksOpen || 0) > 0) || (isRsvp && (counts.rsvp || 0) > 0) || (isPolls && (counts.polls || 0) > 0);
    const isUrgent = isDispatch && (counts.tasksOverdue || 0) > 0;
    let badgeText = String(badge);
    if (isDispatch && (counts.tasksOpen || 0) > 0) {
      badgeText = (counts.tasksOverdue || 0) > 0 ? `${counts.tasksOverdue} DUE` : `${counts.tasksOpen} OPEN`;
    } else if (hasSoftNew) {
      badgeText = `${counts.unreadAnns} NEW`;
    } else if (isRsvp && (counts.rsvp || 0) > 0) {
      badgeText = `${counts.rsvp} RSVP`;
    } else if (isPolls && (counts.polls || 0) > 0) {
      badgeText = `${counts.polls} POLL`;
    }
    const showBadge = hasBadge || hasSoftNew;
    const pulseCls = isUrgent ? 'has-urgent-pulse' : (hasTileAction ? 'has-action-pulse' : (hasSoftNew ? 'has-new-notice' : ''));
    return `
      <button type="button" class="switch-key ${showBadge ? 'has-badge' : ''} ${pulseCls}" data-v2-tile="${t.id}"
        onclick="window.magbMV2TileClick('${t.id}')">
        <span class="key-cursor">▶</span>
        
        ${v2.jiggleMode ? `<span class="hide-pill" title="Hide tile" onclick="event.stopPropagation();window.magbMV2HideTile('${t.id}')">−</span>` : ''}
        ${showBadge && !v2.jiggleMode ? `<span class="badge key-badge${hasSoftNew ? ' is-soft-new' : ''}">${badgeText}</span>` : ''}
        <img src="${iconSrc(t.id)}" alt="${tileLabel(t)}" />
        <span class="switch-title">${tileLabel(t)}</span>
        <span class="switch-sub">${t.sub}</span>
        ${v2.jiggleMode ? `
          <span class="jiggle-arrows" onclick="event.stopPropagation()">
            <span class="jiggle-arrow-btn" role="button" title="Move Left" onclick="event.stopPropagation();window.magbMV2MoveTileInBank('${t.id}', -1)">◀</span>
            <span class="jiggle-arrow-btn" role="button" title="Move Right" onclick="event.stopPropagation();window.magbMV2MoveTileInBank('${t.id}', 1)">▶</span>
          </span>` : ''}
      </button>`;
  }

  function normalizePhotoKey(name, dt) {
    return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function lookupPhotoCount(name, dt) {
    const key = normalizePhotoKey(name, dt);
    if (!key) return null;
    if (typeof v2.photoCounts[key] === 'number') return v2.photoCounts[key];
    for (const [k, val] of Object.entries(v2.photoCounts || {})) {
      if (typeof val !== 'number') continue;
      const nk = normalizePhotoKey(k);
      if (nk === key || (key.length >= 4 && nk.includes(key))) return val;
    }
    return v2.photoCountsLoaded ? 0 : null;
  }
  window.magbMV2RecordPhotoCount = (name, dt, count) => {
    const key = normalizePhotoKey(name, dt);
    if (!key) return;
    v2.photoCounts[key] = Number(count) || 0;
    try { localStorage.setItem('magb_v2_photo_counts', JSON.stringify(v2.photoCounts)); } catch (_e) {}
    if (v2.activeTile === 'photos') renderV2();
  };
  async function loadMemberPhotoCounts() {
    if (v2.photoCountsLoading || v2.photoCountsLoaded) return;
    v2.photoCountsLoading = true;
    if (v2.activeTile === 'photos') renderV2();
    try {
      const res = await postMemberActionJson({ action: 'listEventPhotoCounts' });
      if (res && res.ok && res.counts && typeof res.counts === 'object') {
        const next = { ...v2.photoCounts };
        for (const [fname, cnt] of Object.entries(res.counts)) {
          next[normalizePhotoKey(fname)] = Number(cnt) || 0;
        }
        v2.photoCounts = next;
        v2.photoCountsLoaded = true;
        try { localStorage.setItem('magb_v2_photo_counts', JSON.stringify(v2.photoCounts)); } catch (_e) {}
      }
    } catch (_e) {}
    v2.photoCountsLoading = false;
    if (v2.activeTile === 'photos') renderV2();
  }

  function renderPhotosPanel() {
    const st = getMemberLiveState();
    const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const escJs = (x) => String(x == null ? '' : x).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const q = String(v2.photoSearch || '').trim().toLowerCase();
    const toIso = (ev) => {
      const raw = String(ev.date || ev['Start Date'] || ev['Date'] || ev['Event Date'] || '').trim();
      if (!raw) return '';
      if (typeof normIsoDate === 'function') return normIsoDate(raw) || '';
      return raw;
    };
    const sortDir = v2.photoSort === 'oldest' ? 'oldest' : 'newest';
    const allEvents = (Array.isArray(st.events) ? st.events.slice() : []).sort((a, b) => {
      const da = toIso(a);
      const db = toIso(b);
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return sortDir === 'oldest' ? da.localeCompare(db) : db.localeCompare(da);
    });
    const filtered = allEvents.filter(e => {
      if (!q) return true;
      const hay = `${e.title || e['Event Name'] || ''} ${e.date || e['Start Date'] || e['Date'] || e['Event Date'] || ''} ${e.location || e['City/Town'] || ''}`.toLowerCase();
      return hay.includes(q);
    });

    return `
      <div class="v2-custom-panel">
        <div class="v2-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-bottom:6px;border-bottom:1px solid var(--border-soft);margin-bottom:8px;">
            <h3 style="margin:0;">📸 Event Photos</h3>
            
          </div>
          <p style="font-size:12px;color:#94a3b8;margin:0 0 10px;">Tap any troop below to view or upload show photos straight to its Shared Drive album.</p>
          <div style="display:flex;gap:8px;align-items:stretch;margin-bottom:10px;flex-wrap:wrap;">
            <input type="text" value="${esc(v2.photoSearch)}" placeholder="Search events by name, date, or town..."
              oninput="window.magbMV2SetPhotoSearch(this.value)"
              style="flex:1;min-width:170px;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px 10px;font-size:12.5px;" />
            <select aria-label="Sort event photos by date" onchange="window.magbMV2SetPhotoSort(this.value)"
              style="background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px 10px;font-size:12px;font-weight:700;cursor:pointer;">
              <option value="newest" ${sortDir === 'newest' ? 'selected' : ''}>Newest First</option>
              <option value="oldest" ${sortDir === 'oldest' ? 'selected' : ''}>Oldest First</option>
            </select>
          </div>
          ${v2.photoCountsLoading ? `<div style="margin-bottom:10px;padding:7px 10px;border:1px solid var(--border-soft);background:rgba(5,8,18,0.65);font-size:11px;color:#cbd5e1;text-align:center;">📡 Checking album photo counts<span class="v2-thinking-dots"><span></span><span></span><span></span></span><div class="v2-pke-bar"></div></div>` : ''}
          <div id="v2-m-photos-event-list" style="display:flex;flex-direction:column;gap:8px;">
            ${filtered.length ? filtered.slice(0, 60).map(e => {
              const name = String(e.title || e['Event Name'] || 'Event').trim();
              const dt = String(e.date || e['Start Date'] || e['Date'] || e['Event Date'] || '').trim();
              const loc = String(e.location || e['City/Town'] || '').trim();
              const cnt = lookupPhotoCount(name, dt);
              const badgeHtml = cnt === null
                ? (v2.photoCountsLoading
                    ? `<span class="v2-album-badge">Scanning<span class="v2-thinking-dots"><span></span><span></span><span></span></span></span>`
                    : `<span class="v2-album-badge">Tap to check</span>`)
                : (cnt > 0
                    ? `<span class="v2-album-badge has-photos">📸 ${cnt} ${cnt === 1 ? 'photo' : 'photos'}</span>`
                    : `<span class="v2-album-badge">0 photos • Empty</span>`);
              return `
                <div class="v2-photo-event-card">
                  <div>
                    <div style="font-weight:900;font-size:13px;color:#f8fafc;">${esc(name)}</div>
                    <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${esc([dt, loc].filter(Boolean).join(' • ') || 'Shared Drive Album')}</div>
                  </div>
                  <div class="v2-photo-event-foot">
                    ${badgeHtml}
                    <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;white-space:nowrap;margin-left:auto;"
                      onclick="window.magbMV2OpenEventPhotos('${escJs(name)}', '${escJs(dt)}')">📸 Photos</button>
                  </div>
                </div>`;
            }).join('') : '<div style="font-size:12px;color:#94a3b8;padding:12px 0;text-align:center;">No matching events found.</div>'}
          </div>
        </div>
      </div>`;
  }

  function renderReceiptsPanel() {
    const rf = v2.receiptForm;
    const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const events = Array.isArray(getMemberLiveState().events) ? getMemberLiveState().events : [];

    if (rf.confirmation) {
      const c = rf.confirmation;
      return `
        <div class="v2-custom-panel">
          <div class="v2-card" style="border-color:var(--accent);text-align:center;padding:22px 16px;">
            <div style="font-size:34px;margin-bottom:8px;">✅</div>
            <h3 style="margin-bottom:6px;">Receipt Submitted!</h3>
            <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 14px;">Your receipt has been uploaded and sent to the Treasurers &amp; Executive Board for reimbursement review.</p>
            <div style="text-align:left;background:rgba(0,0,0,0.35);border:1px solid var(--border-soft);padding:12px;font-size:12px;display:flex;flex-direction:column;gap:5px;margin-bottom:16px;">
              <div><strong>Confirmation ID:</strong> ${esc(c.receiptId)}</div>
              <div><strong>Vendor:</strong> ${esc(c.vendor)}</div>
              <div><strong>Amount:</strong> $${esc(c.amount)}</div>
              <div><strong>Receipt Date:</strong> ${esc(c.date)}</div>
              <div><strong>Submitted:</strong> ${esc(c.submittedAt)}</div>
            </div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;" onclick="window.magbMV2ResetReceipt()">+ Submit Another Receipt</button>
              <button type="button" class="hq-btn" onclick="window.magbMV2GoHome()">← Back to HQ</button>
            </div>
          </div>
        </div>`;
    }

    const evOpts = events.slice(0, 30).map(e => {
      const name = String(e.title || e['Event Name'] || '').trim();
      if (!name) return '';
      const dt = String(e.date || e['Event Date'] || '').trim();
      return `<option value="${esc(name)}" ${rf.linkedEvent === name ? 'selected' : ''}>${esc(dt ? dt + ' — ' + name : name)}</option>`;
    }).join('');

    const canSubmit = !!(rf.dataUrl && rf.vendor.trim() && Number(String(rf.amount).replace(/[^0-9.]/g, '')) > 0 && rf.preApproved && !rf.busy);

    return `
      <div class="v2-custom-panel">
        <div class="v2-card" style="border-color:#f59e0b;background:rgba(245,158,11,0.10);">
          <h3 style="color:#fde047;margin-bottom:6px;">⚠️ Prior Approval Required</h3>
          <p style="font-size:12px;color:#fef3c7;margin:0;line-height:1.45;">
            All MAGB purchases <strong>must be pre-approved by an Executive Board Officer</strong> before buying.
            Unapproved expenses may not be reimbursed. This upload is private &amp; write-only — once submitted, only Treasurers and Executives can view your receipt.
          </p>
        </div>

        <div class="v2-card">
          <h3>🧾 Submit Pre-Approved Receipt</h3>

          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-bottom:6px;">1. Receipt Photo *</label>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <label class="hq-btn" style="cursor:pointer;background:var(--accent);color:#05060a;border-color:#000;">
                📷 ${rf.dataUrl ? 'Change Receipt Photo' : 'Take / Choose Receipt Photo'}
                <input type="file" accept="image/*" style="display:none;" onchange="window.magbMV2ReceiptFile(this)" />
              </label>
              ${rf.dataUrl ? `
                <button type="button" class="hq-btn" ${rf.scanning ? 'disabled' : ''} onclick="window.magbMV2ReceiptScan()">
                  ${rf.scanning ? 'Scanning...' : '✨ Auto-Fill from Photo'}
                </button>` : ''}
            </div>
            ${rf.dataUrl ? `
              <div style="margin-top:8px;display:flex;align-items:center;gap:10px;">
                <img src="${rf.dataUrl}" alt="Receipt preview" style="width:68px;height:68px;object-fit:cover;border:2px solid var(--accent);" />
                <span style="font-size:11.5px;color:#cbd5e1;">${esc(rf.fileName || 'Receipt ready')}</span>
              </div>` : ''}
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:10px;">
            <div>
              <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">2. Vendor / Store *</label>
              <input type="text" value="${esc(rf.vendor)}" placeholder="e.g., Home Depot, Amazon"
                oninput="window.magbMV2ReceiptField('vendor', this.value)"
                style="width:100%;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px;font-size:12.5px;" />
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">3. Total Amount ($) *</label>
              <input type="number" step="0.01" min="0.01" value="${esc(rf.amount)}" placeholder="0.00"
                oninput="window.magbMV2ReceiptField('amount', this.value)"
                style="width:100%;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px;font-size:12.5px;" />
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">4. Receipt Date</label>
              <input type="date" value="${esc(rf.date)}"
                onchange="window.magbMV2ReceiptField('date', this.value)"
                style="width:100%;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px;font-size:12.5px;" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:10px;">
            <div>
              <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">5. Pre-Approved By (Officer)</label>
              <input type="text" value="${esc(rf.approvedBy)}" placeholder="e.g., David, Josh, Dave M."
                oninput="window.magbMV2ReceiptField('approvedBy', this.value)"
                style="width:100%;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px;font-size:12.5px;" />
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">6. Linked Event (Optional)</label>
              <select onchange="window.magbMV2ReceiptField('linkedEvent', this.value)"
                style="width:100%;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px;font-size:12.5px;">
                <option value="">— General / Workshop / None —</option>
                ${evOpts}
              </select>
            </div>
          </div>

          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:11px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin-bottom:4px;">7. What was this for?</label>
            <input type="text" value="${esc(rf.purpose)}" placeholder="Short note (e.g., Slime Lab glue &amp; cups)"
              oninput="window.magbMV2ReceiptField('purpose', this.value)"
              style="width:100%;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px;font-size:12.5px;" />
          </div>

          <label style="display:flex;align-items:flex-start;gap:8px;padding:10px;background:rgba(244,63,94,0.08);border:1px solid rgba(251,113,133,0.38);margin-bottom:10px;cursor:pointer;font-size:12px;color:#f8fafc;">
            <input type="checkbox" id="v2-m-needs-reimb" ${rf.needsReimbursement ? 'checked' : ''} onchange="window.magbMV2ReceiptToggleReimb(this.checked)" style="margin-top:2px;" />
            <span><strong>Does this require reimbursement?</strong><br /><span style="font-size:11px;color:#cbd5e1;">Leave unchecked for Rockland Debit / Pre-Approved (defaults to <strong>Approved</strong>). Check only if you paid out-of-pocket.</span></span>
          </label>

          <label style="display:flex;align-items:flex-start;gap:8px;padding:10px;background:rgba(0,0,0,0.35);border:1px solid var(--border-soft);margin-bottom:12px;cursor:pointer;font-size:12px;color:#f8fafc;">
            <input type="checkbox" ${rf.preApproved ? 'checked' : ''} onchange="window.magbMV2ReceiptToggleApproved(this.checked)" style="margin-top:2px;" />
            <span><strong>I confirm</strong> this purchase received prior approval from an MAGB Executive Board Officer.</span>
          </label>

          ${rf.error ? `<div style="padding:8px 10px;margin-bottom:10px;background:rgba(239,68,68,0.18);border:1px solid #ef4444;color:#fecaca;font-size:12px;">${esc(rf.error)}</div>` : ''}

          <button id="v2-m-receipt-submit" type="button" class="hq-btn"
            style="width:100%;padding:11px;font-size:13px;background:${canSubmit ? 'var(--accent)' : '#334155'};color:${canSubmit ? '#05060a' : '#94a3b8'};border-color:#000;"
            ${canSubmit ? '' : 'disabled'} onclick="window.magbMV2ReceiptSubmit()">
            ${rf.busy ? 'Uploading Receipt...' : (rf.needsReimbursement ? '✓ Submit Receipt for Reimbursement' : '✓ Submit Approved Receipt')}
          </button>
        </div>
        ${renderMemberMySubmissionsCard()}
      </div>`;
  }

  function renderMemberStatusBadge(statusRaw) {
    const s = String(statusRaw || 'Pending').trim();
    const low = s.toLowerCase();
    let cls = 'background:rgba(132,204,22,0.12);color:#a3e635;border:1px solid rgba(132,204,22,0.28);';
    if (low.includes('needs reimb') || (low.includes('pending') && low.includes('reimb'))) {
      cls = 'background:rgba(244,63,94,0.24);color:#fecdd3;border:1px solid rgba(251,113,133,0.75);box-shadow:0 0 8px rgba(244,63,94,0.25);';
    } else if (low.includes('reimb') || low.includes('process') || low.includes('paid')) {
      cls = 'background:rgba(56,189,248,0.18);color:#7dd3fc;border:1px solid rgba(56,189,248,0.4);';
    } else if (low.includes('approv') || low.includes('accept')) {
      cls = 'background:rgba(132,204,22,0.12);color:#a3e635;border:1px solid rgba(132,204,22,0.28);';
    } else if (low.includes('reject') || low.includes('deni')) {
      cls = 'background:rgba(239,68,68,0.18);color:#fca5a5;border:1px solid rgba(239,68,68,0.4);';
    } else if (low.includes('pending')) {
      cls = 'background:rgba(245,158,11,0.18);color:#fde047;border:1px solid rgba(245,158,11,0.4);';
    }
    return `<span style="font-size:10px;font-weight:800;padding:2px 7px;border-radius:4px;text-transform:uppercase;${cls}">${String(s).replace(/</g, '&lt;')}</span>`;
  }

  function renderMemberMySubmissionsCard() {
    const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const rows = Array.isArray(v2.myExpenses) ? v2.myExpenses : [];
    const listHtml = rows.length
      ? `<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
          ${rows.map((e) => `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:10px 12px;background:#050811;border:1px solid var(--border-soft);flex-wrap:wrap;">
              <div style="min-width:0;flex:1;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:12.5px;color:#fff;">${esc(e['Vendor / Payee'] || 'Receipt')}</strong>
                  <span style="font-size:12px;font-weight:800;color:var(--accent);">$${esc((parseFloat(String(e['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0).toFixed(2))}</span>
                  ${renderMemberStatusBadge((e['Needs Reimbursement'] === true && !/reimbursed/i.test(String(e['Status'] || ''))) ? 'Needs Reimbursement' : (e['Status'] || 'Approved'))}
                </div>
                <div style="font-size:11px;color:#94a3b8;margin-top:2px;">
                  ${esc(String(e['Expense Date'] || '').split('T')[0] || 'No date')}${e['Purpose / Event Description'] ? ' — ' + esc(e['Purpose / Event Description']) : ''}
                </div>
              </div>
            </div>`).join('')}
        </div>`
      : `<p style="font-size:12px;color:#94a3b8;margin:8px 0 0;">No receipts submitted by your account yet.</p>`;
    return `
      <div class="v2-card" id="member-my-submissions-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <h3 style="margin:0;color:var(--accent);">📄 My Submissions (${rows.length})</h3>
          <span style="font-size:10px;color:#94a3b8;text-transform:uppercase;">Read-only</span>
        </div>
        ${listHtml}
      </div>`;
  }

  function renderJaninePanel() {
    const isKevin = v2.skin === 'atc';
    const events = getMemberLiveState().events;
    const drop = v2.pendingDrop;
    let confirmHtml = '';
    if (drop) {
      const evOptions = events.slice(0, 30).map(e => {
        const title = String(e.title || e['Event Name'] || 'Event');
        const dt = String(e.date || e['Event Date'] || '');
        const sel = drop.targetEvent === title ? 'selected' : '';
        return `<option value="${title.replace(/"/g, '&quot;')}" ${sel}>${(dt ? dt + ' — ' + title : title).replace(/</g, '&lt;')}</option>`;
      }).join('');
      confirmHtml = `
        <div class="v2-confirm-card">
          <div style="display:flex;gap:10px;align-items:center;">
            <img src="${drop.dataUrl}" alt="Preview" style="width:68px;height:68px;object-fit:cover;border:2px solid var(--accent);" />
            <div style="flex:1;min-width:0;">
              <div style="font-weight:900;font-size:12px;color:var(--accent-2);text-transform:uppercase;">1-Tap Confirm Drop</div>
              <div style="font-size:11.5px;color:#cbd5e1;margin-top:3px;">
                <select onchange="window.magbMV2SetDropMode(this.value)" style="background:#050811;color:#fff;border:1px solid var(--border-soft);padding:3px 6px;font-size:11.5px;">
                  <option value="photo" ${drop.mode === 'photo' ? 'selected' : ''}>📷 Event Photo → Shared Drive (Zero AI Quota)</option>
                  <option value="receipt" ${drop.mode === 'receipt' ? 'selected' : ''}>🧾 Expense Receipt → Gemini Vision Scan</option>
                </select>
              </div>
              ${drop.mode === 'photo' ? `
                <div style="margin-top:6px;">
                  <select onchange="window.magbMV2SetDropEvent(this.value)" style="width:100%;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:4px 6px;font-size:11.5px;">
                    ${evOptions || '<option value="General">General Event Photos</option>'}
                  </select>
                </div>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="button" class="hq-btn" onclick="window.magbMV2CancelDrop()">Cancel</button>
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;" ${drop.busy ? 'disabled' : ''}
              onclick="window.magbMV2ConfirmDrop()">
              ${drop.busy ? 'Working...' : (drop.mode === 'photo' ? '✓ Upload to Event Photos' : '✓ Scan Receipt')}
            </button>
          </div>
        </div>`;
    }
    const repIcon = iconSrc('janine');
    const repName = isKevin ? 'Ask Kevin' : 'Ask Janine';
    return `
      <div class="v2-custom-panel">
        <div class="v2-card v2-janine-card">
          <div class="v2-janine-head">
            <img class="v2-janine-avatar" src="${repIcon}" alt="${repName}" />
            <div class="v2-janine-head-text">
              <h3>${repName}</h3>
              <p>Crew Help • Photo &amp; Receipt Drop</p>
            </div>
          </div>
          <div class="v2-janine-log" id="v2-m-janine-log">
            ${v2.janineMessages.map(m => m.role === 'bot'
              ? `<div class="v2-msg-row bot"><img class="v2-msg-avatar" src="${repIcon}" alt="" /><div class="v2-msg bot">${String(m.text).replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</div></div>`
              : `<div class="v2-msg user">${String(m.text).replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</div>`
            ).join('')}
            ${v2.janineThinking ? `
              <div class="v2-msg-row bot">
                <img class="v2-msg-avatar" src="${repIcon}" alt="" />
                <div class="v2-msg bot" style="min-width:170px;">
                  <span>${isKevin ? 'Kevin is looking into it' : 'Janine is checking HQ'}</span><span class="v2-thinking-dots"><span></span><span></span><span></span></span>
                  <div class="v2-pke-bar" style="margin:6px 0 0;max-width:160px;"></div>
                </div>
              </div>` : ''}
          </div>
          <div class="v2-janine-composer">
            <label class="hq-btn v2-janine-clip" title="Drop Event Photo or Receipt" style="cursor:pointer;">
              📎
              <input type="file" accept="image/*" style="display:none;" onchange="window.magbMV2HandleDropFile(this)" />
            </label>
            <input id="v2-m-janine-input" type="text" placeholder="${isKevin ? 'Ask Kevin or drop a photo...' : 'Ask Janine or drop a photo...'}"
              onkeydown="if(event.key==='Enter'){window.magbMV2SendJanine();}" />
            <button type="button" class="hq-btn v2-janine-send" style="background:var(--accent);color:#05060a;border-color:#000;" ${v2.janineThinking ? 'disabled' : ''} onclick="window.magbMV2SendJanine()">${v2.janineThinking ? '...' : 'Send'}</button>
          </div>
          ${confirmHtml}
        </div>
      </div>`;
  }

  function renderSettingsPanel() {
    const pushEnabled = (() => { try { return typeof Notification !== 'undefined' && Notification.permission === 'granted' && localStorage.getItem('magb_v2_push') !== '0'; } catch (_e) { return false; } })();
    const curSkinObj = SKINS.find(s => s.id === v2.skin) || SKINS[0];
    const tiles = orderedTiles().filter(t => isTileAllowedByAdmin(t.id));
    return `
      <div class="v2-custom-panel">
        <details class="v2-card" style="padding:12px;">
          <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--accent);">
            <span>🎨 5 Playable Skins</span>
            <span style="font-size:11px;color:#94a3b8;font-weight:600;text-transform:none;">${curSkinObj.name} ▾</span>
          </summary>
          <div class="skin-grid" style="margin-top:12px;">
            ${SKINS.map(s => `
              <button type="button" class="skin-card ${v2.skin === s.id ? 'active' : ''}" onclick="window.magbMV2SetSkin('${s.id}')">
                <strong style="font-size:12px;">${s.name}</strong><br/>
                <span style="font-size:10.5px;color:#94a3b8;">${s.badge}</span>
              </button>`).join('')}
          </div>
        </details>

        <details class="v2-card" style="padding:12px;">
          <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--accent);">
            <span>🔔 Display, Alerts &amp; Push Notifications</span>
            <span style="font-size:11px;color:${pushEnabled ? '#4ade80' : '#94a3b8'};font-weight:700;text-transform:none;">Push: ${pushEnabled ? 'ON' : 'OFF'} ▾</span>
          </summary>
          <div style="margin-top:10px;">
            <div class="toggle-row">
              <span><strong>Backlit Alert Tiles</strong> <small style="color:#94a3b8;">(ON by default)</small></span>
              <button type="button" class="hq-btn" onclick="window.magbMV2Toggle('backlitOn','magb_v2_backlit')">${v2.backlitOn ? 'ON' : 'OFF'}</button>
            </div>
            <div class="toggle-row">
              <span><strong>CRT Scanlines</strong> <small style="color:#94a3b8;">(ON by default)</small></span>
              <button type="button" class="hq-btn" onclick="window.magbMV2Toggle('crtOn','magb_v2_crt')">${v2.crtOn ? 'ON' : 'OFF'}</button>
            </div>
            <div class="toggle-row">
              <span><strong>8-Bit Chiptune SFX</strong> <small style="color:#94a3b8;">(OFF by default)</small></span>
              <button type="button" class="hq-btn" onclick="window.magbMV2Toggle('sfxOn','magb_v2_sfx')">${v2.sfxOn ? 'ON' : 'OFF'}</button>
            </div>
            <div class="toggle-row">
              <span><strong>Lock-Screen Push Alerts (FCM)</strong> <span style="font-size:10px;font-weight:800;padding:1px 6px;border:1px solid ${pushEnabled ? '#22c55e' : '#475569'};color:${pushEnabled ? '#4ade80' : '#94a3b8'};margin-left:4px;">${pushEnabled ? 'ON' : 'OFF'}</span> <small style="color:#94a3b8;">(Tasks, Polls &amp; Dispatches)</small></span>
              <button type="button" class="hq-btn" ${v2.pushBusy ? 'disabled' : ''} style="${pushEnabled ? 'border-color:#ef4444;color:#fca5a5;' : ''}" onclick="window.magbMV2TogglePush()">${v2.pushBusy ? 'WORKING...' : (pushEnabled ? 'DISABLE PUSH' : 'ENABLE PUSH')}</button>
            </div>
          </div>
        </details>

        <details class="v2-card" style="padding:12px;">
          <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--accent);">
            <span>🧩 Switchboard Layout Personalization</span>
            <span style="font-size:11px;color:#94a3b8;font-weight:600;text-transform:none;">${tiles.length} tiles ▾</span>
          </summary>
          <div style="margin-top:10px;">
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <button type="button" class="hq-btn" onclick="window.magbMV2StartJiggle()">✋ Enter Jiggle Mode</button>
              <button type="button" class="hq-btn" onclick="window.magbMV2ResetLayout()">↺ Reset Default Layout</button>
            </div>
            ${tiles.map((t, i) => {
              const hidden = v2.hiddenTiles.includes(t.id);
              return `
                <div class="toggle-row">
                  <span style="display:inline-flex;align-items:center;gap:8px;">
                    <img src="${iconSrc(t.id)}" alt="" style="width:24px;height:24px;image-rendering:pixelated;" />
                    <strong>${tileLabel(t)}</strong>
                  </span>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="hq-btn" onclick="window.magbMV2MoveTile('${t.id}', -1)" ${i === 0 ? 'disabled' : ''}>▲</button>
                    <button type="button" class="hq-btn" onclick="window.magbMV2MoveTile('${t.id}', 1)" ${i === tiles.length - 1 ? 'disabled' : ''}>▼</button>
                    <button type="button" class="hq-btn" onclick="window.magbMV2ToggleTileVisibility('${t.id}')">${hidden ? 'HIDDEN' : 'SHOWN'}</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </details>

        ${(typeof window.magbIsMemberHubAdmin === 'function' && window.magbIsMemberHubAdmin()) ? (() => {
          const prev = typeof window.magbGetPreviewAs === 'function' ? window.magbGetPreviewAs() : null;
          const st = getMemberLiveState();
          const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
          const roster = (st.members || [])
            .map(m => ({
              name: String(m.name || m['Full Name'] || '').trim(),
              email: String(m.email || m['Email Address'] || '').trim(),
              status: String(m.status || m['Status'] || 'Crew').trim()
            }))
            .filter(m => m.name)
            .sort((a, b) => a.name.localeCompare(b.name));
          const curVal = prev ? (prev.email || prev.name) : '';
          return `
            <details class="v2-card" style="padding:12px;border-color:#facc15;" ${prev ? 'open' : ''}>
              <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#fde047;">
                <span>👁️ Admin: Preview As Member</span>
                <span style="font-size:11px;color:${prev ? '#fde047' : '#94a3b8'};font-weight:700;text-transform:none;">${prev ? esc(prev.name) : 'Off'} ▾</span>
              </summary>
              <div style="margin-top:10px;">
                <p style="font-size:11.5px;color:#cbd5e1;margin:0 0 10px;">Only visible to <strong>david@maghostbusters.com</strong>. View the Member Hub as any crew member or a blank test member to verify their Tasks, Announcements, Polls, and Badges.</p>
                <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                  <select class="hq-btn" style="flex:1;min-width:210px;padding:7px 10px;text-transform:none;" onchange="window.magbMV2SelectPreview(this.value)">
                    <option value="" ${!curVal ? 'selected' : ''}>— My Real Account (${esc(getMemberUserLabel() || 'Member')}) —</option>
                    <option value="__TEST_CREW__" ${curVal === 'test.crew@example.com' ? 'selected' : ''}>🧪 Test Crew Member (Blank / No Tasks)</option>
                    ${roster.map(m => {
                      const val = m.email || m.name;
                      return `<option value="${esc(val)}" ${curVal === val ? 'selected' : ''}>${esc(m.name)} (${esc(m.status)})</option>`;
                    }).join('')}
                  </select>
                  ${prev ? `<button type="button" class="hq-btn" style="border-color:#facc15;color:#fde047;" onclick="window.magbMV2SelectPreview('')">✕ Exit Preview</button>` : ''}
                </div>
              </div>
            </details>`;
        })() : ''}
        ${(() => {
          const acctLabel = String(getMemberUserLabel() || '').trim();
          const isSignedIn = Boolean(acctLabel && acctLabel.toUpperCase() !== 'CREW MEMBER');
          const escAcct = (x) => String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
          return `
        <div class="v2-card" style="padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="min-width:0;">
            <div style="font-size:11.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--accent);">Account &amp; Session</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${isSignedIn ? `Signed in as <strong>${escAcct(acctLabel)}</strong>` : 'Not signed in — sign in to load your profile'}</div>
          </div>
          ${isSignedIn
            ? `<button type="button" id="v2-m-signout-btn" class="hq-btn v2-btn" style="border-color:#ef4444;color:#fca5a5;white-space:nowrap;transition:box-shadow 0.25s ease,transform 0.2s ease,background 0.25s ease;" onclick="if(typeof window.doMemberSignOut==='function')window.doMemberSignOut();">Sign Out</button>`
            : `<button type="button" id="v2-m-signin-btn" class="hq-btn v2-btn" style="border-color:var(--accent,#39ff14);color:var(--accent,#39ff14);white-space:nowrap;" onclick="if(typeof window.showPasscodeGate==='function')window.showPasscodeGate();">Sign In</button>`}
        </div>`;
        })()}
      </div>`;
  }

  function renderPreviewBannerHtml() {
    const prev = (typeof window.magbGetPreviewAs === 'function') ? window.magbGetPreviewAs() : null;
    if (!prev) return '';
    const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;margin-bottom:8px;background:rgba(250,204,21,0.16);border:2px solid #facc15;color:#fef08a;font-size:11.5px;font-weight:800;letter-spacing:0.04em;">
        <span>👁️ PREVIEWING AS: <strong style="color:#fff;">${esc(prev.name)}</strong>${prev.status ? ` (${esc(prev.status)})` : ''}</span>
        <button type="button" class="hq-btn" style="padding:4px 10px;font-size:11px;background:#facc15;color:#05060a;border-color:#000;" onclick="window.magbMV2SelectPreview('')">✕ Exit Preview</button>
      </div>`;
  }

  function resolveLockedMemberName() {
    try {
      if (typeof window.getLockedMemberRsvpName === 'function') {
        const nm = window.getLockedMemberRsvpName();
        if (nm) return nm;
      }
      if (typeof myMemberName !== 'undefined' && myMemberName) return String(myMemberName).trim();
    } catch (_e) {}
    return '';
  }

  function renderRsvpPanel() {
    const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const escJs = (x) => String(x == null ? '' : x).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, ' ');
    const _mSt = getMemberLiveState();
    const evs = Array.isArray(_mSt.events) ? _mSt.events : [];
    const rsvpsMap = (typeof rsvpsByEvent !== 'undefined' && rsvpsByEvent) ? rsvpsByEvent : {};
    const lockedName = resolveLockedMemberName();

    const isRoster = (nm) => {
      if (typeof isRosterMember === 'function') return isRosterMember(nm);
      const low = String(nm || '').trim().toLowerCase();
      const names = (typeof memberNames !== 'undefined' && Array.isArray(memberNames)) ? memberNames : [];
      return names.some((n) => String(n || '').trim().toLowerCase() === low);
    };

    const todayIso = new Date().toISOString().slice(0, 10);
    const parseIso = (s) => {
      const str = String(s || '').trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
      const t = Date.parse(str);
      return isNaN(t) ? '9999-12-31' : new Date(t).toISOString().slice(0, 10);
    };
    const activeEvs = evs.filter((e) => !isHiddenExecMeeting(e) && String(e.status || '').toLowerCase() !== 'cancelled')
      .slice()
      .sort((a, b) => parseIso(a.date).localeCompare(parseIso(b.date)));
    const upcoming = activeEvs.filter((e) => {
      const endIso = parseIso(e.endDate || e.date);
      return endIso >= todayIso && String(e.status || '').toLowerCase() !== 'completed';
    });
    const past = activeEvs.filter((e) => !upcoming.includes(e)).reverse();

    const buildCard = (evt, cardIdx) => {
      const title = String(evt.title || 'Untitled Event').trim();
      const rawStatus = String(evt.status || evt['Status'] || '').trim();
      const isTentative = /tentative/i.test(rawStatus);
      const isInterestCheck = isTentative && (evt.gaugeInterest === 'Yes' || evt['Gauge Interest'] === 'Yes' || evt.gaugeInterest === true);
      const statusBadge = isTentative
        ? `<span style="display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:900;background:rgba(245,158,11,0.16);color:#fcd34d;border:1px solid rgba(251,191,36,0.45);letter-spacing:.03em;white-space:nowrap;">TENTATIVE</span>`
        : `<span style="display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:900;background:rgba(132,204,22,0.16);color:#bef264;border:1px solid rgba(163,230,53,0.45);letter-spacing:.03em;white-space:nowrap;">BOOKED</span>`;
      const dt = typeof formatDate === 'function' ? formatDate(evt.date) : String(evt.date || 'Date TBD');
      const _evVenue = String(evt.venue || evt['Venue'] || '').trim();
      const _evCity = String(evt.city || evt['City'] || '').trim();
      const _evState = String(evt.state || evt['State'] || '').trim();
      const _evAddr = String(evt.address || evt['Street Address'] || '').trim();
      const _evRawLoc = String(evt.location || evt['Location'] || '').trim();
      const _evCityState = [_evCity, _evState].filter(Boolean).join(', ');
      const _locParts = [];
      if (_evVenue) _locParts.push(_evVenue);
      const _locSec = _evCityState || _evRawLoc || _evAddr;
      if (_locSec && _locSec.toLowerCase() !== _evVenue.toLowerCase()) _locParts.push(_locSec);
      const loc = _locParts.join(' • ') || 'Location TBD';
      const needed = parseInt(String(evt.crewNeeded || evt['Crew Needed'] || '').trim(), 10) || 0;
      const rawEntries = rsvpsMap[title] || [];
      const entries = Array.isArray(rawEntries) ? rawEntries : (rawEntries && typeof rawEntries === 'object' ? Object.keys(rawEntries).map((nm) => ({ name: nm, status: String(rawEntries[nm] || '') })) : []);
      const yesList = entries.filter((r) => r.status === 'Yes');
      const maybeList = entries.filter((r) => r.status === 'Tentative');
      const noList = entries.filter((r) => r.status === 'No');
      const myEntry = lockedName ? entries.find((r) => memberPersonNamesMatch(r.name, lockedName)) : null;
      const myStatus = myEntry ? myEntry.status : '';
      const myGuests = yesList.filter((r) => !isRoster(r.name) && typeof window.magbIsMyAddedGuest === 'function' && window.magbIsMyAddedGuest(title, r.name, r.note));

      // Bold Red / Green card styling ONLY when Crew Needed is set (> 0); Guests count toward totals
      let cardStyle = 'border:1px solid var(--border-soft);background:rgba(10,16,32,0.92);';
      let staffBadge = '';
      if (needed > 0) {
        const isFull = yesList.length >= needed;
        if (isFull) {
          cardStyle = 'border:2px solid #22c55e;background:linear-gradient(180deg, rgba(20,83,45,0.48), rgba(7,24,16,0.94));box-shadow:0 0 14px rgba(34,197,94,0.22);';
          staffBadge = `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:900;background:rgba(34,197,94,0.22);color:#86efac;border:1px solid #4ade80;">✓ FULLY STAFFED (${yesList.length} / ${needed})</span>`;
        } else {
          const shortBy = needed - yesList.length;
          cardStyle = 'border:2px solid #ef4444;background:linear-gradient(180deg, rgba(127,29,29,0.52), rgba(28,10,16,0.94));box-shadow:0 0 14px rgba(239,68,68,0.25);';
          staffBadge = `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:900;background:rgba(239,68,68,0.25);color:#fca5a5;border:1px solid #f87171;">⚠ NEEDS ${shortBy} MORE (${yesList.length} / ${needed})</span>`;
        }
      }

      const btnStyle = (active, bg, fg, bd) => active
        ? `background:${bg};color:${fg};border:1px solid ${bd};font-weight:900;`
        : `background:rgba(15,23,42,0.85);color:#cbd5e1;border:1px solid rgba(148,163,184,0.28);font-weight:700;`;

      const rosterSummary = needed > 0
        ? `👥 Who's Going (${yesList.length} / ${needed}${maybeList.length ? ' • ' + maybeList.length + ' Maybe' : ''})`
        : `👥 Who's Going (${yesList.length}${maybeList.length ? ' • ' + maybeList.length + ' Maybe' : ''})`;

      const fmtPerson = (r) => {
        const g = !isRoster(r.name);
        if (!g) return esc(r.name);
        return `${esc(r.name)} <span style="font-size:10px;padding:1px 4px;border-radius:4px;background:rgba(251,191,36,0.18);color:#fde68a;border:1px solid rgba(251,191,36,0.4);">GUEST</span>`;
      };

      const myGuestChips = myGuests.length ? `
        <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
          <span style="font-size:10.5px;font-weight:800;color:#fcd34d;">Your Guests:</span>
          ${myGuests.map((g) => `
            <span style="display:inline-flex;align-items:center;gap:5px;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;background:rgba(251,191,36,0.15);color:#fde68a;border:1px solid rgba(251,191,36,0.45);">
              ${esc(g.name)}
              <button type="button" title="Remove your guest" onclick="window.magbMemberRemoveGuestRsvp('${escJs(title)}','${escJs(g.name)}')" style="background:none;border:none;color:#fca5a5;font-weight:900;cursor:pointer;padding:0 2px;line-height:1;">✕</button>
            </span>`).join('')}
        </div>` : '';

      const guestInputId = `v2-mem-guest-${cardIdx}`;

      return `
        <div style="${cardStyle}border-radius:12px;padding:13px;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;max-width:100%;">
              ${statusBadge}
              ${isInterestCheck ? `<span style="display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:900;background:rgba(245,158,11,0.2);color:#fde68a;border:1px solid rgba(251,191,36,0.55);letter-spacing:.03em;white-space:nowrap;">INTEREST CHECK</span>` : ''}
              ${staffBadge}
            </div>
            <div style="width:100%;">
              <div style="font-size:15px;font-weight:900;color:#fff;line-height:1.25;">${esc(title)}</div>
              <div style="font-size:11.5px;color:#cbd5e1;margin-top:3px;">${esc(dt)} • ${esc(loc)}</div>
            </div>
          </div>

          ${isInterestCheck ? `
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">
            <button type="button" onclick="window.magbMemberQuickRsvp('${escJs(title)}','Yes')" style="padding:9px 6px;border-radius:8px;font-size:11.5px;cursor:pointer;${btnStyle(myStatus === 'Yes', '#22c55e', '#052e16', '#4ade80')}">✓ Interested / Yes</button>
            <button type="button" onclick="window.magbMemberQuickRsvp('${escJs(title)}','No')" style="padding:9px 6px;border-radius:8px;font-size:11.5px;cursor:pointer;${btnStyle(myStatus === 'No', '#ef4444', '#fff', '#f87171')}">✕ Can't Make It / No</button>
          </div>` : `
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
            <button type="button" onclick="window.magbMemberQuickRsvp('${escJs(title)}','Yes')" style="padding:8px 6px;border-radius:8px;font-size:12px;cursor:pointer;${btnStyle(myStatus === 'Yes', '#22c55e', '#052e16', '#4ade80')}">✓ Going</button>
            <button type="button" onclick="window.magbMemberQuickRsvp('${escJs(title)}','Tentative')" style="padding:8px 6px;border-radius:8px;font-size:12px;cursor:pointer;${btnStyle(myStatus === 'Tentative', '#f59e0b', '#451a03', '#fbbf24')}">? Maybe</button>
            <button type="button" onclick="window.magbMemberQuickRsvp('${escJs(title)}','No')" style="padding:8px 6px;border-radius:8px;font-size:12px;cursor:pointer;${btnStyle(myStatus === 'No', '#ef4444', '#fff', '#f87171')}">✕ Out</button>
          </div>`}

          <div style="display:flex;gap:6px;align-items:center;">
            <input id="${guestInputId}" type="text" placeholder="Add family / guest name..." style="flex:1;min-width:0;padding:6px 9px;border-radius:7px;font-size:11.5px;background:rgba(2,6,23,0.72);color:#fff;border:1px solid rgba(148,163,184,0.3);" onkeydown="if(event.key==='Enter'){event.preventDefault();window.magbMemberAddGuestRsvp('${escJs(title)}','${guestInputId}');}" />
            <button type="button" onclick="window.magbMemberAddGuestRsvp('${escJs(title)}','${guestInputId}')" style="padding:6px 10px;border-radius:7px;font-size:11px;font-weight:800;cursor:pointer;background:rgba(251,191,36,0.18);color:#fde68a;border:1px solid rgba(251,191,36,0.45);white-space:nowrap;">+ Guest</button>
          </div>
          ${myGuestChips}

          <details style="background:rgba(2,6,23,0.45);border:1px solid rgba(148,163,184,0.2);border-radius:8px;padding:7px 10px;">
            <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:800;color:#e2e8f0;">
              <span>${rosterSummary}</span>
              <span style="font-size:10.5px;color:#94a3b8;">Tap ▾</span>
            </summary>
            <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.15);display:flex;flex-direction:column;gap:6px;font-size:11.5px;">
              <div><strong style="color:#86efac;">Going (${yesList.length}):</strong> <span style="color:#e2e8f0;">${yesList.length ? yesList.map(fmtPerson).join(', ') : '<em style="color:#64748b;">None yet</em>'}</span></div>
              ${maybeList.length ? `<div><strong style="color:#fcd34d;">Maybe (${maybeList.length}):</strong> <span style="color:#e2e8f0;">${maybeList.map(fmtPerson).join(', ')}</span></div>` : ''}
              ${noList.length ? `<div><strong style="color:#fca5a5;">Out (${noList.length}):</strong> <span style="color:#94a3b8;">${noList.map(fmtPerson).join(', ')}</span></div>` : ''}
            </div>
          </details>
        </div>`;
    };

    return `
      <div class="v2-custom-panel" style="display:flex;flex-direction:column;gap:10px;">
        <div class="v2-card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;">
          <div>
            <div style="font-size:13px;font-weight:900;color:#fff;">Quick Event RSVP</div>
            <div style="font-size:11px;color:#94a3b8;">Red = needs crew • Green = fully staffed (guests count)</div>
          </div>
          <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:11.5px;font-weight:800;background:rgba(15,23,42,0.85);color:#bef264;border:1px solid rgba(163,230,53,0.45);">
            🔒 ${esc(lockedName || 'Sign in to RSVP')}
          </span>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:10px;">
          ${upcoming.length ? upcoming.map((e, i) => buildCard(e, i)).join('') : '<div class="v2-card" style="font-size:12px;color:#94a3b8;">No upcoming events scheduled.</div>'}
        </div>

        ${past.length ? `
        <details class="v2-card" style="padding:10px 12px;">
          <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:800;color:#94a3b8;">
            <span>📁 Past / Completed Events (${past.length})</span>
            <span style="font-size:11px;">Tap to expand ▾</span>
          </summary>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:10px;margin-top:10px;">
            ${past.map((e, i) => buildCard(e, upcoming.length + i)).join('')}
          </div>
        </details>` : ''}
      </div>`;
  }

  window.magbMemberQuickRsvp = (eventTitle, status) => {
    const who = resolveLockedMemberName();
    if (!who) {
      if (typeof showToast === 'function') showToast('Please sign in with your MAGB account to RSVP.', true);
      return;
    }
    if (typeof upsertRsvp === 'function') {
      upsertRsvp(eventTitle, who, status);
    }
    if (typeof playSfx === 'function') playSfx('toggle');
    renderV2();
  };

  window.magbMemberAddGuestRsvp = (eventTitle, inputId) => {
    const who = resolveLockedMemberName();
    if (!who) {
      if (typeof showToast === 'function') showToast('Please sign in with your MAGB account first.', true);
      return;
    }
    const inp = document.getElementById(inputId);
    const guestName = inp ? String(inp.value || '').trim() : '';
    if (!guestName) {
      if (typeof showToast === 'function') showToast('Enter a family or guest name first.', true);
      return;
    }
    if (typeof upsertRsvp === 'function') {
      upsertRsvp(eventTitle, guestName, 'Yes', { isGuest: true, hostName: who });
    }
    if (inp) inp.value = '';
    if (typeof playSfx === 'function') playSfx('toggle');
    renderV2();
  };

  window.magbMemberRemoveGuestRsvp = (eventTitle, guestName) => {
    if (typeof upsertRsvp === 'function') {
      upsertRsvp(eventTitle, guestName, 'No', { isGuest: true, note: 'Guest Removed' });
    }
    if (typeof playSfx === 'function') playSfx('toggle');
    renderV2();
  };

  const MEM_DISPATCH_DISMISSED_KEY = 'magb_member_dismissed_dispatch_v1';
  const MEM_DISPATCH_EXPANDED_KEY = 'magb_member_dispatch_expanded_v1';
  function getMemDismissedDispatchKey() {
    const who = String(getCurrentMemberNameLow() || 'anon').trim().replace(/[^a-z0-9@._-]+/g, '_');
    return MEM_DISPATCH_DISMISSED_KEY + '_' + who;
  }
  function getMemDismissedDispatch() {
    try {
      const perUser = JSON.parse(localStorage.getItem(getMemDismissedDispatchKey()) || 'null');
      if (Array.isArray(perUser)) return new Set(perUser.map(String));
      return new Set(JSON.parse(localStorage.getItem(MEM_DISPATCH_DISMISSED_KEY) || '[]').map(String));
    } catch (_e) { return new Set(); }
  }
  function saveMemDismissedDispatch(s) {
    try { localStorage.setItem(getMemDismissedDispatchKey(), JSON.stringify(Array.from(s).slice(-200))); } catch (_e) {}
  }
  window.magbMV2ToggleDispatch = () => {
    const cur = localStorage.getItem(MEM_DISPATCH_EXPANDED_KEY) === '1';
    try { localStorage.setItem(MEM_DISPATCH_EXPANDED_KEY, cur ? '0' : '1'); } catch (_e) {}
    v2._lastHomeSig = '';
    playSfx('tab');
    renderV2();
  };
  // === v2.2.112 STYLED IN-APP CONFIRMATION MODAL (no native browser confirm()) ===
  if (typeof window.magbConfirm !== 'function') {
    window.magbConfirm = function(opts) {
      const cfg = (typeof opts === 'string') ? { message: opts } : (opts || {});
      const title = cfg.title || (cfg.danger ? 'Confirm Delete' : 'Confirm Action');
      const message = cfg.message || '';
      const confirmText = cfg.confirmText || (cfg.danger ? 'Delete' : 'Confirm');
      const cancelText = cfg.cancelText || 'Cancel';
      const isDanger = Boolean(cfg.danger);

      let modal = document.getElementById('magb-confirm-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'magb-confirm-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'magb-confirm-title');
        modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:16px;';
        modal.innerHTML = `
          <div id="magb-confirm-card" style="background:#0f172a;border:1px solid rgba(56,189,248,0.5);border-radius:16px;max-width:380px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.65);font-family:inherit;color:#f1f5f9;">
            <h3 id="magb-confirm-title" style="margin:0 0 8px;font-size:15px;font-weight:800;color:#ffffff;"></h3>
            <p id="magb-confirm-msg" style="margin:0 0 18px;font-size:12.5px;line-height:1.45;color:#cbd5e1;white-space:pre-line;"></p>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button id="magb-confirm-cancel" type="button" style="padding:8px 14px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font-size:12px;font-weight:700;cursor:pointer;"></button>
              <button id="magb-confirm-ok" type="button" style="padding:8px 14px;border-radius:8px;border:none;font-size:12px;font-weight:800;cursor:pointer;"></button>
            </div>
          </div>`;
        document.body.appendChild(modal);
      }

      const card = document.getElementById('magb-confirm-card');
      const titleEl = document.getElementById('magb-confirm-title');
      const msgEl = document.getElementById('magb-confirm-msg');
      const okBtn = document.getElementById('magb-confirm-ok');
      const cancelBtn = document.getElementById('magb-confirm-cancel');
      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (okBtn) {
        okBtn.textContent = confirmText;
        okBtn.style.background = isDanger ? '#dc2626' : '#a3e635';
        okBtn.style.color = isDanger ? '#ffffff' : '#020617';
      }
      if (cancelBtn) cancelBtn.textContent = cancelText;
      if (card) card.style.borderColor = isDanger ? 'rgba(239,68,68,0.55)' : 'rgba(56,189,248,0.55)';

      modal.style.display = 'flex';
      try { if (okBtn) okBtn.focus(); } catch (_e) {}

      return new Promise((resolve) => {
        let settled = false;
        const finish = (val) => {
          if (settled) return;
          settled = true;
          modal.style.display = 'none';
          document.removeEventListener('keydown', onKey);
          modal.removeEventListener('click', onBackdrop);
          if (okBtn) okBtn.removeEventListener('click', onOk);
          if (cancelBtn) cancelBtn.removeEventListener('click', onCancel);
          resolve(val);
        };
        const onOk = () => finish(true);
        const onCancel = () => finish(false);
        const onBackdrop = (ev) => { if (ev.target === modal) finish(false); };
        const onKey = (ev) => { if (ev.key === 'Escape') finish(false); };
        document.addEventListener('keydown', onKey);
        modal.addEventListener('click', onBackdrop);
        if (okBtn) okBtn.addEventListener('click', onOk);
        if (cancelBtn) cancelBtn.addEventListener('click', onCancel);
      });
    };
  }

  window.magbMV2DismissDispatchItem = async (key, ev) => {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    const keyStr = String(key || '');
    const isAnn = keyStr.startsWith('alt:');
    if (typeof window.magbConfirm === 'function') {
      const feedMatch = buildMemberDispatchFeed(false).find(it => String(it.key || '') === keyStr);
      const itemTitle = (feedMatch && (feedMatch.title || feedMatch.label)) ? String(feedMatch.title || feedMatch.label).trim() : 'this notice';
      const ok = await window.magbConfirm({
        title: isAnn ? 'Dismiss Announcement?' : 'Dismiss Notice?',
        message: isAnn
          ? `Dismiss "${itemTitle}" from Firehouse Dispatch? It will stay readable in Dispatch → Announcements.`
          : `Dismiss "${itemTitle}" from Firehouse Dispatch?`,
        confirmText: isAnn ? 'Dismiss' : 'Clear',
        danger: !isAnn
      });
      if (!ok) return;
    }
    const s = getMemDismissedDispatch();
    s.add(keyStr);
    saveMemDismissedDispatch(s);
    if (keyStr.startsWith('alt:')) {
      try {
        const readKey = 'magb_member_read_alerts_v1';
        const rs = getMemberReadAlertsSet();
        const alertIdPart = keyStr.split(':')[1] || '';
        if (alertIdPart) {
          rs.add(alertIdPart);
          localStorage.setItem(readKey, JSON.stringify(Array.from(rs).slice(-200)));
        }
      } catch (_e) {}
      if (typeof showToast === 'function') showToast('Dismissed — still readable in Dispatch → Announcements.');
    }
    v2._lastHomeSig = '';
    playSfx('delete');
    renderV2();
  };
  window.magbMV2ClearAllDispatch = async (ev) => {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    const visibleFeed = buildMemberDispatchFeed(false);
    const count = visibleFeed.length;
    if (!count) return;
    if (typeof window.magbConfirm === 'function') {
      const ok = await window.magbConfirm({
        title: 'Clear Firehouse Dispatch?',
        message: `Clear all ${count} dismissible notice${count === 1 ? '' : 's'} from Firehouse Dispatch? Pinned meetings stay visible.`,
        confirmText: 'Clear All',
        danger: true
      });
      if (!ok) return;
    }
    const s = getMemDismissedDispatch();
    buildMemberDispatchFeed(true).forEach(it => { if (it.key) s.add(String(it.key)); });
    saveMemDismissedDispatch(s);
    try { localStorage.setItem(MEM_DISPATCH_EXPANDED_KEY, '0'); } catch (_e) {}
    v2._lastHomeSig = '';
    playSfx('delete');
    if (typeof showToast === 'function') showToast('Firehouse Dispatch cleared.');
    renderV2();
  };

  function buildMemberDispatchFeed(includeDismissed) {
    const dismissed = includeDismissed ? new Set() : getMemDismissedDispatch();
    const st = getMemberLiveState();
    const meLow = getCurrentMemberNameLow();
    const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const parseTs = (...vals) => {
      for (const v of vals) {
        if (!v) continue;
        const s = String(v).trim();
        if (!s) continue;
        const norm = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s) ? s.replace(' ', 'T') : s;
        const t = Date.parse(norm);
        if (!isNaN(t)) return t;
      }
      return 0;
    };
    const today = new Date().toISOString().slice(0, 10);
    const alerts = (typeof getCrewActiveAnnouncements === 'function')
      ? getCrewActiveAnnouncements()
      : (Array.isArray(st.alerts) ? st.alerts.filter(a => {
          if (!a || a.expired || /archived|expired|closed|inactive/i.test(String(a.Status || ''))) return false;
          const aud = String(a['Audience'] || 'All Crew').trim().toLowerCase();
          if (/\b(exec|executive|board|treasurer|admin|officer)\b/.test(aud)) return false;
          const exp = String(a['Expires'] || '').trim();
          if (exp && /^\d{4}-\d{2}-\d{2}$/.test(exp) && exp < today) return false;
          return true;
        }) : []);
    const polls = (Array.isArray(st.polls) ? st.polls : []).filter(p => {
      if (!p || /closed|ended/i.test(String(p.Status || ''))) return false;
      if (!['yes', 'true'].includes(String(p['Share with Members'] || '').trim().toLowerCase())) return false;
      return !hasMemberVotedPoll(p, meLow);
    });
    const tasks = (Array.isArray(st.tasks) ? st.tasks : []).filter(t => {
      if (!t || /done|complete|closed/i.test(String(t.Status || t.status || ''))) return false;
      if (typeof window.magbIsTaskForMember === 'function') return window.magbIsTaskForMember(t);
      const aName = String(t['Assigned To Name'] || t.assignedToName || t['Assigned To'] || t.assignedTo || t.Assignee || '').trim().toLowerCase();
      if (/\b(exec|board|treasurer|admin|officer)\b/i.test(aName)) return false;
      return /^(all|all members|all crew|everyone|crew)$/i.test(aName) || (meLow && aName.includes(meLow));
    });
    const feed = [];
    alerts.forEach(a => {
      const urgent = /urgent|code red/i.test(String(a['Priority'] || ''));
      const dtRaw = a['Timestamp'] || a['Date'] || a._updatedAt || '';
      feed.push({
        ts: parseTs(a['Timestamp'], a['Date'], a._updatedAt, a._migratedAt),
        key: 'alt:' + String(a['Alert ID'] || a._row || a['Title'] || '') + ':' + String(a['Timestamp'] || ''),
        badge: urgent ? '🚨 CODE RED' : '📢 ANNOUNCEMENT',
        badgeStyle: urgent ? 'background:rgba(239,68,68,.2);color:#fca5a5;border:1px solid rgba(239,68,68,.45);' : 'background:rgba(56,189,248,.18);color:#7dd3fc;border:1px solid rgba(56,189,248,.4);',
        title: esc(a['Title'] || 'Announcement'),
        meta: esc(String(dtRaw).slice(0, 16).replace('T', ' ')),
        onclick: "window.magbMV2OpenTile('dispatch', 0)"
      });
    });
    polls.forEach(p => {
      const dtRaw = p['Timestamp'] || p['Created'] || p['Date'] || p._updatedAt || '';
      feed.push({
        ts: parseTs(p['Timestamp'], p['Created'], p['Date'], p._updatedAt, p._migratedAt),
        key: 'poll:' + String(p['Poll ID'] || p._row || p['Question'] || ''),
        badge: '🗳️ POLL',
        badgeStyle: 'background:rgba(45,212,191,.16);color:#5eead4;border:1px solid rgba(45,212,191,.4);',
        title: esc(p['Question'] || p['Title'] || 'Crew Poll'),
        meta: dtRaw ? esc(String(dtRaw).slice(0, 16).replace('T', ' ')) : 'Open vote',
        onclick: "window.magbMV2OpenTile('dispatch', 1)"
      });
    });
    tasks.forEach(t => {
      const due = t['Due Date'] || '';
      feed.push({
        ts: parseTs(t['Timestamp'], t['Created At'], t['Date Assigned'], t._updatedAt, t['Due Date']),
        key: 'task:' + String(t['Task ID'] || t._row || t['Title'] || ''),
        badge: '📋 WORK ORDER',
        badgeStyle: 'background:rgba(192,132,252,.18);color:#e9d5ff;border:1px solid rgba(192,132,252,.4);',
        title: esc(t['Task Title'] || t['Title'] || t.title || 'Work Order'),
        meta: due ? 'Due ' + esc(due) : 'Open',
        onclick: "window.magbMV2OpenTile('dispatch', 2)"
      });
    });
    const out = includeDismissed ? feed : feed.filter(it => !dismissed.has(String(it.key || '')));
    out.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    return out;
  }

  function renderV2() {
    const mount = document.getElementById('v2-switchboard-mount');
    if (!mount) return;
    applyBodyClasses();
    const counts = getLiveCounts();
    const userLabel = getMemberUserLabel();

    if (!v2.activeTile) {
      const tiles = orderedTiles().filter(t => isTileAllowedByAdmin(t.id) && !v2.hiddenTiles.includes(t.id));
      const field = tiles.filter(t => t.bank === 'field');
      const firehouse = tiles.filter(t => t.bank === 'firehouse');
      const alertHeadline = counts.dispatch > 0
        ? `${counts.dispatch} active dispatch alert${counts.dispatch > 1 ? 's' : ''} / task${counts.dispatch > 1 ? 's' : ''} waiting.`
        : 'All Firehouse systems nominal — magb-suite live.';

      let dispatchFeed = [];
      try { dispatchFeed = buildMemberDispatchFeed(); } catch (e) { console.warn('Member dispatch feed err:', e); }
      const dispatchExpanded = localStorage.getItem(MEM_DISPATCH_EXPANDED_KEY) === '1';
      const _pmSig = (getMemberLiveState().events || []).filter(e => e && !isHiddenExecMeeting(e) && /^meeting$/i.test(String(e.type || e['Event Type'] || ''))).map(m => [m.id || m.title, m.rawStartDate || m.date, m.rescheduled, m.meetLink]);
      const homeSig = JSON.stringify([v2.skin, !!v2.jiggleMode, !!v2.backlitOn, userLabel, v2.tileOrder, v2.hiddenTiles, tiles.map(x => x.id), alertHeadline, counts, dispatchExpanded, dispatchFeed.map(x => [x.key, x.badge, x.title, x.ts]), _pmSig]);
      if (v2._lastHomeSig === homeSig && mount.querySelector('.bank-grid')) return;
      v2._lastHomeSig = homeSig;

      const upcomingMeetingsPinned = (() => {
        const st = getMemberLiveState();
        const evs = Array.isArray(st.events) ? st.events : [];
        const nowMs = Date.now();
        return evs.filter((e) => {
          if (!e || isHiddenExecMeeting(e)) return false;
          const t = String(e.type || e['Event Type'] || '').trim();
          const aud = String(e.meetingAudience || e['Meeting Audience'] || '').trim();
          if (!/^meeting$/i.test(t) || isHiddenExecMeeting(e)) return false;
          if (/cancel/i.test(String(e.status || e['Status'] || ''))) return false;
          const raw = String(e.rawStartDate || e['Start Date'] || e.date || '').trim();
          if (!raw) return false;
          const norm = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw) ? raw.replace(' ', 'T') : raw;
          const startMs = /^\d{4}-\d{2}-\d{2}$/.test(norm) ? Date.parse(norm + 'T23:59:59') : Date.parse(norm);
          return !isNaN(startMs) && startMs > nowMs;
        }).sort((a, b) => {
          const sa = String(a.rawStartDate || a['Start Date'] || a.date || '');
          const sb = String(b.rawStartDate || b['Start Date'] || b.date || '');
          return Date.parse(sa.replace(' ', 'T')) - Date.parse(sb.replace(' ', 'T'));
        });
      })();
      // Dedupe recurring series: show ONLY the next upcoming meeting per series (never stack 6-12 banners)
      const upcomingMeetingsPinnedDedup = (() => {
        const seen = new Set();
        return upcomingMeetingsPinned.filter((m) => {
          const sid = String(m.seriesId || m['Series ID'] || '').trim();
          const k = sid ? ('ser:' + sid) : ('one:' + String(m.id || m.title || ''));
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      })();
      const pinnedMeetingsHtml = upcomingMeetingsPinnedDedup.map((m) => {
        const escM = (x) => String(x == null ? '' : x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
        const mTitle = escM(m.title || m['Event Name'] || 'Meeting');
        const mDate = escM(m.rawStartDate || m['Start Date'] || m.date || '');
        const mLink = String(m.meetLink || m['Meet Link'] || '').trim();
        const isResched = /^(true|yes|1)$/i.test(String(m.rescheduled || m['Rescheduled'] || '').trim());
        const _isSpec = /^specific\s+people$/i.test(String(m.meetingAudience || m['Meeting Audience'] || '').trim());
        const _bStyle = _isSpec ? 'background:rgba(232,121,249,0.28);color:#fae8ff;' : 'background:rgba(56,189,248,0.28);color:#e0f2fe;';
        const _borderCol = _isSpec ? 'rgba(232,121,249,0.65)' : 'rgba(56,189,248,0.65)';
        return `<div class="dispatch-pinned-meeting" style="display:flex;align-items:center;gap:6px;border-top:1px solid rgba(255,255,255,.12);padding-top:6px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;flex:1;min-width:0;padding:6px 8px;background:rgba(2,6,23,.55);border:1px solid ${_borderCol};border-radius:6px;">
            <span style="min-width:0;flex:1;display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
              <span style="display:inline-block;padding:1px 5px;font-size:9px;font-weight:800;letter-spacing:.03em;border-radius:4px;${_bStyle}">MEETING • ${_isSpec ? 'INVITE ONLY' : 'ALL MEMBERS'}</span>
              ${isResched ? `<span style="display:inline-block;padding:1px 5px;font-size:9px;font-weight:800;letter-spacing:.03em;border-radius:4px;background:rgba(245,158,11,0.28);color:#fde68a;">RESCHEDULED</span>` : ''}
              <strong style="font-size:12px;color:#f8fafc;">📅 ${mTitle}</strong>
              <span style="font-size:10.5px;color:#94a3b8;">${mDate}</span>
            </span>
            <span style="display:flex;gap:5px;align-items:center;flex-shrink:0;">
              ${mLink ? `<a href="${escM(mLink)}" target="_blank" rel="noopener noreferrer" style="padding:3px 8px;font-size:10.5px;font-weight:900;background:#a3e635;color:#05060a;border-radius:5px;text-decoration:none;">Join Meet</a>` : ''}
              <button type="button" onclick="window.magbMV2OpenTile('events', 0); setTimeout(function(){ window.setMemberEventTypeSubTab && window.setMemberEventTypeSubTab('meetings'); }, 80);" style="padding:3px 8px;font-size:10.5px;font-weight:800;background:rgba(15,23,42,.85);color:#e2e8f0;border:1px solid rgba(148,163,184,.45);border-radius:5px;cursor:pointer;">RSVP</button>
              <span title="Pinned until meeting starts" style="font-size:12px;padding:0 2px;opacity:.85;">🔒</span>
            </span>
          </div>
        </div>`;
      }).join('');

      mount.innerHTML = `
        ${renderPreviewBannerHtml()}
        ${renderBannerHtml()}
        ${v2.jiggleMode ? `
          <div class="tool-topbar" style="justify-content:space-between;">
            <span class="role-badge">EDIT MODE — Tap ◀ ▶ to reorder, − to hide</span>
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;" onclick="window.magbMV2StopJiggle()">✓ Done</button>
          </div>` : ''}
        <div class="dispatch-banner" style="flex-direction:column;align-items:stretch;gap:8px;cursor:default;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <button type="button" onclick="window.magbMV2ToggleDispatch()" style="flex:1;min-width:0;display:flex;align-items:center;gap:6px;text-align:left;background:none;border:0;color:inherit;cursor:pointer;padding:0;font-size:12.5px;">
              <span><span class="alert-led"></span><strong>FIREHOUSE DISPATCH:</strong> ${(() => {
                const mtgCnt = upcomingMeetingsPinnedDedup.length;
                const actCnt = (counts.rsvp || 0) + (counts.tasksOpen || 0) + (counts.polls || 0);
                const noticeCnt = Math.max(0, dispatchFeed.length - ((counts.tasksOpen || 0) + (counts.polls || 0)));
                const parts = [];
                if (mtgCnt > 0) parts.push(`${mtgCnt} meeting${mtgCnt === 1 ? '' : 's'}`);
                if (actCnt > 0) parts.push(`${actCnt} action item${actCnt === 1 ? '' : 's'}`);
                if (noticeCnt > 0) parts.push(`${noticeCnt} notice${noticeCnt === 1 ? '' : 's'}`);
                return parts.length ? parts.join(' • ') : 'All clear';
              })()}</span>
              <span style="font-size:11px;color:#fde047;font-weight:900;margin-left:4px;">${dispatchFeed.length ? (dispatchExpanded ? '▲ Hide' : '▼ Show') : ''}</span>
            </button>
            ${dispatchFeed.length ? `<button type="button" onclick="window.magbMV2ClearAllDispatch(event)" style="padding:3px 7px;font-size:10px;font-weight:800;background:rgba(15,23,42,.7);color:#cbd5e1;border:1px solid rgba(148,163,184,.35);border-radius:4px;cursor:pointer;white-space:nowrap;">Clear All</button>` : ''}
          </div>
          ${pinnedMeetingsHtml}
          ${dispatchFeed.length && !dispatchExpanded && dispatchFeed.some(it => String(it.key || '').startsWith('alt:')) ? (() => {
            const topAnn = dispatchFeed.find(it => String(it.key || '').startsWith('alt:'));
            return `<div style="display:flex;align-items:center;gap:6px;border-top:1px solid rgba(255,255,255,.12);padding-top:6px;">
              <button type="button" onclick="${topAnn.onclick}" style="flex:1;min-width:0;display:flex;align-items:center;gap:6px;text-align:left;background:none;border:0;color:inherit;cursor:pointer;padding:0;">
                <span style="display:inline-block;padding:1px 5px;font-size:9px;font-weight:800;letter-spacing:.03em;flex-shrink:0;${topAnn.badgeStyle}">${topAnn.badge}</span>
                <span style="font-size:12px;font-weight:700;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${topAnn.title}</span>
              </button>
              <button type="button" class="hq-dismiss-btn" onclick="window.magbMV2DismissDispatchItem(decodeURIComponent('${encodeURIComponent(String(topAnn.key || ''))}'), event)" style="padding:4px 9px;font-size:10.5px;font-weight:800;background:rgba(132,204,22,.16);color:#bef264;border:1px solid rgba(132,204,22,.45);border-radius:6px;cursor:pointer;white-space:nowrap;">Got it</button>
            </div>`;
          })() : ''}
          ${dispatchFeed.length && dispatchExpanded ? `
            <div style="display:flex;flex-direction:column;gap:5px;border-top:1px solid rgba(255,255,255,.12);padding-top:7px;">
              ${dispatchFeed.slice(0, 6).map(item => {
                const isAnn = String(item.key || '').startsWith('alt:');
                return `<div style="display:flex;align-items:center;gap:5px;">
                  <button type="button" onclick="${item.onclick}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex:1;min-width:0;text-align:left;padding:6px 8px;background:rgba(2,6,23,.55);border:1px solid rgba(148,163,184,.22);border-radius:6px;cursor:pointer;color:#f8fafc;">
                    <span style="min-width:0;flex:1;display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                      <span style="display:inline-block;padding:1px 5px;font-size:9px;font-weight:800;letter-spacing:.03em;${item.badgeStyle}">${item.badge}</span>
                      <span style="font-size:12px;font-weight:800;color:#f8fafc;">${item.title}</span>
                      ${item.meta ? `<span style="font-size:10.5px;color:#94a3b8;">${item.meta}</span>` : ''}
                    </span>
                    <span style="font-size:11px;font-weight:900;color:#fde047;white-space:nowrap;">→</span>
                  </button>
                  <button type="button" title="${isAnn ? 'Dismiss announcement (still readable in Dispatch → Announcements)' : 'Clear from Dispatch'}" onclick="window.magbMV2DismissDispatchItem(decodeURIComponent('${encodeURIComponent(String(item.key || ''))}'), event)" style="padding:5px ${isAnn ? '9px' : '7px'};font-size:${isAnn ? '10.5px' : '11px'};font-weight:${isAnn ? '800' : '900'};background:${isAnn ? 'rgba(132,204,22,.16)' : 'rgba(15,23,42,.7)'};color:${isAnn ? '#bef264' : '#94a3b8'};border:1px solid ${isAnn ? 'rgba(132,204,22,.45)' : 'rgba(148,163,184,.28)'};border-radius:6px;cursor:pointer;white-space:nowrap;">${isAnn ? 'Got it' : '✕'}</button>
                </div>`;
              }).join('')}
            </div>` : ''}
        </div>
        <div class="${v2.jiggleMode ? 'jiggle-active' : ''}">
          <div class="bank bank-field">
            <div class="bank-label"><span>${v2.skin === 'sumerian' ? 'Field Rituals' : 'Field Ops'}</span><span>${field.length} tiles</span></div>
            <div class="bank-grid">${field.map(t => renderSwitchKey(t, counts)).join('')}</div>
          </div>
          <div class="bank bank-firehouse">
            <div class="bank-label"><span>${v2.skin === 'sumerian' ? 'Sanctum' : 'Firehouse'}</span><span>${firehouse.length} tiles</span></div>
            <div class="bank-grid">${firehouse.map(t => renderSwitchKey(t, counts)).join('')}</div>
          </div>
        </div>
        <div class="home-footer-box">
          <div class="home-footer-controls">
            <button type="button" class="role-badge v2-role-badge-btn" onclick="window.magbMV2OpenSignOut()" title="Open Settings &amp; Sign Out" aria-label="Open Settings and Sign Out">👻 ${String(userLabel).replace(/</g, '&lt;')}</button>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="chip ok">magb-suite • LIVE</span>
            </div>
          </div>
          <div class="home-footer-meta">
            <button type="button" onclick="window.magbMV2OpenWhatsNew()" style="background:rgba(132,204,22,0.12);border:1px solid rgba(132,204,22,0.38);color:#bef264;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:800;cursor:pointer;" title="See what's new">MAGB Member Hub ${(typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v2.2.106')} • What's New</button>
            <span style="display:inline-flex;align-items:center;gap:8px;"><span>501(c)(3) Nonprofit</span><span style="opacity:0.4;">•</span><button type="button" class="v2-bug-link" onclick="window.magbMV2OpenBugModal()" title="Report a bug to the app team"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-1px;"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.3 3.8 1.9 3.8 4"/></svg>Report a bug</button></span>
          </div>
        </div>`;
      return;
    }

    v2._lastHomeSig = '';
    const t = DEFAULT_TILES.find(x => x.id === v2.activeTile) || DEFAULT_TILES[0];
    const activeSubIdx = Math.min(Math.max(0, v2.activeSubTab || 0), Math.max(0, t.subtabs.length - 1));
    const activeSubLabel = t.subtabs.length ? t.subtabs[activeSubIdx] : '';
    const subnavHtml = t.subtabs.length ? `
      <div class="subnav" data-count="${t.subtabs.length}">
        ${t.subtabs.map((lbl, i) => {
          let subPulse = '';
          let subBadge = '';
          if (t.id === 'dispatch' && i === 1 && (counts.polls || 0) > 0) {
            subPulse = 'has-action-pulse';
            subBadge = `<span class="subtab-badge">${counts.polls} POLL</span>`;
          } else if (t.id === 'dispatch' && i === 2 && (counts.tasksOpen || 0) > 0) {
            const urg = (counts.tasksOverdue || 0) > 0;
            subPulse = urg ? 'has-urgent-pulse' : 'has-action-pulse';
            subBadge = `<span class="subtab-badge ${urg ? 'urgent' : ''}">${urg ? counts.tasksOverdue + ' DUE' : counts.tasksOpen + ' OPEN'}</span>`;
          }
          return `
          <button type="button" class="subtab ${v2.activeSubTab === i ? 'active' : ''} ${subPulse}" data-subtab-tint="${String(lbl || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}" onclick="window.magbMV2SelectSubTab(${i})">
            <img src="${subnavIconSrc(t.id, i)}" alt="" />${lbl}${subBadge}
          </button>`;
        }).join('')}
      </div>
      <div class="subnav-hero-bar">
        <div class="subnav-hero-frame">
          <img src="${subnavIconSrc(t.id, activeSubIdx)}" alt="${String(activeSubLabel).replace(/"/g, '&quot;')}" />
        </div>
        <div class="subnav-hero-text">
          <span class="subnav-hero-kicker">${tileLabel(t)} • Active Section</span>
          <span class="subnav-hero-title">${activeSubLabel}</span>
        </div>
      </div>` : '';
    const customBody = t.id === 'janine' ? renderJaninePanel() : (t.id === 'settings' ? renderSettingsPanel() : (t.id === 'receipts' ? renderReceiptsPanel() : (t.id === 'photos' ? renderPhotosPanel() : (t.id === 'rsvp' ? renderRsvpPanel() : ''))));

    mount.innerHTML = `
      ${renderPreviewBannerHtml()}
      <div class="tool-topbar">
        <button type="button" class="hq-btn" onclick="window.magbMV2GoHome()">← HQ</button>
        <div style="font-weight:900;font-size:14px;text-transform:uppercase;letter-spacing:0.08em;">${tileLabel(t)}</div>
        <span class="role-badge">CREW</span>
      </div>
      ${subnavHtml}
      ${customBody}`;
  }

  function routeUnderlyingLivePanel(tileId, subIdx) {
    if (tileId === 'photos') { loadMemberPhotoCounts(); return; }
    if (tileId === 'janine' || tileId === 'settings' || tileId === 'receipts' || tileId === 'rsvp') return;
    try {
      if (tileId === 'events') {
        if (typeof switchTab === 'function') switchTab(subIdx === 1 ? 'comments' : 'events');
      } else if (tileId === 'rsvp' || tileId === 'photos') {
        if (typeof switchTab === 'function') switchTab('events');
      } else if (tileId === 'dispatch') {
        if (subIdx === 0) {
          if (typeof switchTab === 'function') switchTab('announcements');
          if (typeof window.magbMemberRefreshAlerts === 'function') window.magbMemberRefreshAlerts();
          if (typeof renderMemberAnnouncements === 'function') renderMemberAnnouncements();
          markMemberAlertsRead();
        } else if (subIdx === 1) {
          if (typeof switchTab === 'function') switchTab('polls');
        } else {
          if (typeof switchTab === 'function') switchTab('tasks');
        }
      } else if (tileId === 'polls') {
        if (typeof switchTab === 'function') switchTab('polls');
      } else if (tileId === 'roster') {
        if (typeof switchTab === 'function') switchTab('roster');
      } else if (tileId === 'workshop') {
        if (typeof switchTab === 'function') switchTab('projects');
      } else if (tileId === 'docs') {
        if (typeof switchTab === 'function') switchTab('docs');
      }
    } catch (e) { console.warn('Member v2 route error:', e); }
  }

  // --- Public Window Handlers ---
  let holdTimer = null;
  window.magbMV2StartHold = () => {
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => { v2.jiggleMode = true; renderV2(); }, 550);
  };
  window.magbMV2CancelHold = () => clearTimeout(holdTimer);
  window.magbMV2StartJiggle = () => { v2.activeTile = null; v2.jiggleMode = true; renderV2(); };
  window.magbMV2StopJiggle = () => { v2.jiggleMode = false; renderV2(); };
  window.magbMV2TileClick = (id) => { if (!v2.jiggleMode) window.magbMV2OpenTile(id, 0); };
  window.magbMV2OpenTile = (id, subIdx) => {
    playSfx('open'); v2.activeTile = id; v2.activeSubTab = Number(subIdx) || 0;
    try { localStorage.setItem('magb_mv2_active_tile', id || ''); localStorage.setItem('magb_mv2_active_subtab', String(v2.activeSubTab)); } catch (_e) {}
    routeUnderlyingLivePanel(id, v2.activeSubTab); renderV2(); window.scrollTo({ top: 0, behavior: 'instant' });
  };
  window.magbMV2GoHome = () => { playSfx('back'); v2.activeTile = null; v2.activeSubTab = 0; try { localStorage.removeItem('magb_mv2_active_tile'); localStorage.removeItem('magb_mv2_active_subtab'); } catch (_e) {} renderV2(); window.scrollTo({ top: 0, behavior: 'instant' }); };
  window.magbMV2OpenSignOut = () => {
    window.magbMV2OpenTile('settings', 0);
    setTimeout(() => {
      const btn = document.getElementById('v2-m-signout-btn') || document.getElementById('v2-m-signin-btn');
      if (!btn) return;
      try { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_e) { btn.scrollIntoView(); }
      btn.classList.remove('v2-signout-pulse');
      void btn.offsetWidth;
      btn.classList.add('v2-signout-pulse');
      setTimeout(() => btn.classList.remove('v2-signout-pulse'), 1800);
    }, 60);
  };
  window.magbMV2SelectSubTab = (idx) => { playSfx('tab'); v2.activeSubTab = idx; try { localStorage.setItem('magb_mv2_active_subtab', String(idx)); } catch (_e) {} routeUnderlyingLivePanel(v2.activeTile, idx); renderV2(); };
  window.magbMV2SetSkin = (id) => { if (!SKINS.some(s => s.id === id)) return; v2.skin = id; try { localStorage.setItem('magb_v2_skin', id); } catch (_e) {} playSfx('open'); renderV2(); };
  window.magbMV2Toggle = (prop, key) => { v2[prop] = !v2[prop]; try { localStorage.setItem(key, v2[prop] ? '1' : '0'); } catch (_e) {} if (prop === 'sfxOn') syncLegacySfxFlag(); playSfx(prop === 'sfxOn' && v2.sfxOn ? 'confirm' : 'toggle'); renderV2(); };
  window.magbMV2TogglePush = async () => {
    if (v2.pushBusy) return;
    const isOn = (() => { try { return typeof Notification !== 'undefined' && Notification.permission === 'granted' && localStorage.getItem('magb_v2_push') !== '0'; } catch (_e) { return false; } })();
    v2.pushBusy = true;
    let _rafV2Pending = false;
  function scheduleRenderV2() {
    if (_rafV2Pending) return;
    _rafV2Pending = true;
    const run = () => {
      _rafV2Pending = false;
      const sy = typeof window.scrollY === 'number' ? window.scrollY : 0;
      renderV2();
      if (sy > 0 && typeof window.scrollTo === 'function') {
        try { window.scrollTo({ top: sy, behavior: 'instant' }); } catch (_e) {}
      }
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
    else setTimeout(run, 16);
  }
  window.magbMemberRenderV2 = scheduleRenderV2;
  renderV2();
    try {
      const res = isOn ? await window.magbDisablePushNotifications() : await window.magbEnablePushNotifications();
      playSfx(isOn ? 'back' : (res.ok ? 'confirm' : 'error'));
      if (typeof showToast === 'function') showToast(isOn ? 'Push alerts disabled.' : (res.ok ? 'Lock-screen push enabled!' : (res.error || 'Could not enable push')), !isOn && !res.ok);
    } finally {
      v2.pushBusy = false;
      renderV2();
    }
  };
  window.magbMV2HideTile = (id) => { if (!v2.hiddenTiles.includes(id)) v2.hiddenTiles.push(id); try { localStorage.setItem('magb_v2_member_hidden_tiles', JSON.stringify(v2.hiddenTiles)); } catch (_e) {} renderV2(); };
  window.magbMV2ToggleTileVisibility = (id) => { const i = v2.hiddenTiles.indexOf(id); if (i >= 0) v2.hiddenTiles.splice(i, 1); else v2.hiddenTiles.push(id); try { localStorage.setItem('magb_v2_member_hidden_tiles', JSON.stringify(v2.hiddenTiles)); } catch (_e) {} renderV2(); };
  window.magbMV2MoveTile = (id, dir) => {
    const arr = orderedTiles().map(t => t.id); const i = arr.indexOf(id); const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]]; v2.tileOrder = arr;
    try { localStorage.setItem('magb_v2_member_tile_order', JSON.stringify(arr)); } catch (_e) {}
    renderV2();
  };
  window.magbMV2MoveTileInBank = (id, dir) => {
    const all = orderedTiles();
    const me = all.find(t => t.id === id);
    if (!me) return;
    const visibleBank = all.filter(t => t.bank === me.bank && isTileAllowedByAdmin(t.id) && !v2.hiddenTiles.includes(t.id));
    const bi = visibleBank.findIndex(t => t.id === id);
    const bj = bi + dir;
    if (bi < 0 || bj < 0 || bj >= visibleBank.length) return;
    const neighborId = visibleBank[bj].id;
    const arr = all.map(t => t.id);
    const i = arr.indexOf(id);
    const j = arr.indexOf(neighborId);
    if (i < 0 || j < 0) return;
    [arr[i], arr[j]] = [arr[j], arr[i]]; v2.tileOrder = arr;
    try { localStorage.setItem('magb_v2_member_tile_order', JSON.stringify(arr)); } catch (_e) {}
    playSfx('tab');
    renderV2();
  };
  window.magbMV2SelectPreview = (val) => {
    if (typeof window.magbIsMemberHubAdmin !== 'function' || !window.magbIsMemberHubAdmin()) return;
    if (!val) {
      window.magbSetPreviewAs(null);
      v2._lastHomeSig = '';
      playSfx('back');
      if (typeof showToast === 'function') showToast('Exited Preview Mode — back to your account.');
      renderV2();
      return;
    }
    if (val === '__TEST_CREW__') {
      window.magbSetPreviewAs({ name: 'Test Crew Member', email: 'test.crew@example.com', status: 'Test Crew' });
      v2._lastHomeSig = '';
      playSfx('confirm');
      if (typeof showToast === 'function') showToast('Previewing as Test Crew Member');
      renderV2();
      return;
    }
    const st = getMemberLiveState();
    const hit = (st.members || []).find(m =>
      String(m.email || m['Email Address'] || '').trim() === val ||
      String(m.name || m['Full Name'] || '').trim() === val
    );
    const obj = hit
      ? { name: String(hit.name || hit['Full Name'] || val).trim(), email: String(hit.email || hit['Email Address'] || '').trim(), status: String(hit.status || hit['Status'] || 'Crew').trim() }
      : { name: val, email: val.includes('@') ? val : '', status: 'Crew' };
    window.magbSetPreviewAs(obj);
    v2._lastHomeSig = '';
    playSfx('confirm');
    if (typeof showToast === 'function') showToast('Previewing as ' + obj.name);
    renderV2();
  };

  window.magbMV2ResetLayout = () => {
    v2.tileOrder = DEFAULT_TILES.map(t => t.id); v2.hiddenTiles = [];
    try { localStorage.removeItem('magb_v2_member_tile_order'); localStorage.removeItem('magb_v2_member_hidden_tiles'); } catch (_e) {}
    renderV2();
  };

  // --- Ask Janine + Quota-Safe Photo & Receipt Drop (with client-side compression) ---
  function compressMemberDropImage(file, maxDim, quality) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve(null);
      reader.onload = () => {
        const rawUrl = reader.result;
        if (!file.type || !file.type.startsWith('image/') || file.type === 'image/gif') {
          return resolve({ dataUrl: rawUrl, mimeType: file.type || 'image/jpeg' });
        }
        const img = new Image();
        img.onerror = () => resolve({ dataUrl: rawUrl, mimeType: file.type || 'image/jpeg' });
        img.onload = () => {
          try {
            let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
              else { w = Math.round(w * (maxDim / h)); h = maxDim; }
            }
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve({ dataUrl: c.toDataURL('image/jpeg', quality), mimeType: 'image/jpeg' });
          } catch (_e) {
            resolve({ dataUrl: rawUrl, mimeType: file.type || 'image/jpeg' });
          }
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  window.magbMV2HandleDropFile = async (input) => {
    let file = input && input.files && input.files[0];
    if (!file) return;
    let dropFile = file;
    try {
      if (typeof window.magbConvertHeicIfNeeded === 'function') dropFile = await window.magbConvertHeicIfNeeded(file);
    } catch (heicErr) {
      v2.janineMessages.push({ role: 'bot', text: (heicErr && heicErr.message) ? heicErr.message : String(heicErr) });
      renderV2();
      return;
    }
    const compressed = await compressMemberDropImage(dropFile, 1600, 0.82);
    if (!compressed || !compressed.dataUrl) return;
    file = dropFile;
    const promptVal = (document.getElementById('v2-m-janine-input')?.value || '').toLowerCase();
    const looksLikeReceipt = /receipt|expense|cost|\$|bought|paid|reimburs/.test(promptVal) || /receipt|invoice/.test(file.name.toLowerCase());
    const events = getMemberLiveState().events;
    let matched = events[0] ? String(events[0].title || events[0]['Event Name'] || 'General') : 'General';
    if (promptVal) {
      const hit = events.find(e => {
        const n = String(e.title || e['Event Name'] || '').toLowerCase();
        return n && promptVal.split(/\s+/).some(w => w.length > 3 && n.includes(w));
      });
      if (hit) matched = String(hit.title || hit['Event Name']);
    }
    v2.pendingDrop = { file, dataUrl: compressed.dataUrl, mimeType: compressed.mimeType, mode: looksLikeReceipt ? 'receipt' : 'photo', targetEvent: matched, busy: false };
    renderV2();
  };
  window.magbMV2SetDropMode = (m) => { if (v2.pendingDrop) { v2.pendingDrop.mode = m; renderV2(); } };
  window.magbMV2SetDropEvent = (ev) => { if (v2.pendingDrop) v2.pendingDrop.targetEvent = ev; };
  window.magbMV2CancelDrop = () => { v2.pendingDrop = null; renderV2(); };

  window.magbMV2ConfirmDrop = async () => {
    if (!v2.pendingDrop || v2.pendingDrop.busy) return;
    v2.pendingDrop.busy = true; renderV2();
    try {
      const drop = v2.pendingDrop;
      const base64 = String(drop.dataUrl || '').split(',')[1] || '';
      if (drop.mode === 'photo') {
        const ev = getMemberLiveState().events.find(e => String(e.title || e['Event Name']) === drop.targetEvent) || {};
        const res = await postMemberActionJson({
          action: 'uploadEventPhoto',
          eventName: drop.targetEvent,
          eventDate: String(ev.date || ev['Start Date'] || ev['Event Date'] || new Date().toISOString().slice(0, 10)),
          fileName: drop.file.name || ('photo_' + Date.now() + '.jpg'),
          mimeType: drop.mimeType || 'image/jpeg',
          dataUrl: drop.dataUrl
        });
        v2.janineMessages.push({
          role: 'bot',
          text: (res && res.ok && res.photo) ? `Uploaded "${drop.file.name}" straight to Event Photos → ${drop.targetEvent} (zero AI quota used!).` : (`Upload failed: ${(res && (res.error || res.message)) ? (res.error || res.message) : 'Server did not confirm photo save.'}`)
        });
      } else {
        const res = await postMemberActionJson({
          action: 'scanReceiptWithGemini',
          mimeType: drop.mimeType || 'image/jpeg',
          base64Data: base64
        });
        const p = (res && res.parsed) || {};
        v2.janineMessages.push({
          role: 'bot',
          text: res && res.ok ? `Receipt scanned! Vendor: ${p.vendor || 'Unknown'} • Total: $${p.amount || '0.00'} • Date: ${p.date || 'Today'}. Use the Receipts tile to submit it directly to Treasurers.` : 'Could not read that receipt.'
        });
      }
    } catch (e) {
      v2.janineMessages.push({ role: 'bot', text: 'Drop error: ' + e.message });
    }
    v2.pendingDrop = null; renderV2();
  };

  function buildMemberJanineContext(q, st) {
    const MAX_LEN = 2900;
    const ql = String(q || '').toLowerCase();
    const stripMoney = (s) => String(s || '').replace(/\$\s?[\d,]+(?:\.\d{1,2})?/g, '[redacted]').trim();
    const parseEvDate = (e) => {
      const s = String(e.date || e['Start Date'] || e['Event Date'] || '').trim();
      if (!s) return 99999999;
      const m1 = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (m1) return (+m1[1]) * 10000 + (+m1[2]) * 100 + (+m1[3]);
      const d = new Date(s);
      return isNaN(d.getTime()) ? 99999999 : (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate());
    };
    const STOP = new Set(['the','and','for','with','what','when','where','who','how','many','next','step','status','event','events','time','date','tell','about','have','does','from','into','that','this','are','our','all','any','get','give','show','can','you','janine','kevin','member','members','coordinator','location']);
    const qTokens = ql.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 3 && !STOP.has(w));
    const matchesQuery = (text) => {
      const tl = String(text || '').toLowerCase();
      return !!tl && qTokens.some(tok => tl.includes(tok));
    };

    const events = Array.isArray(st.events) ? st.events : [];
    const members = Array.isArray(st.members) ? st.members : [];
    const rawTasks = Array.isArray(window._memberTasks) ? window._memberTasks : (Array.isArray(st.tasks) ? st.tasks : []); const tasks = typeof window.magbFilterTasksForMember === 'function' ? window.magbFilterTasksForMember(rawTasks) : rawTasks;
    const polls = Array.isArray(st.polls) ? st.polls : [];
    const alerts = (typeof alertsData !== 'undefined' && Array.isArray(alertsData)) ? alertsData : (Array.isArray(st.alerts) ? st.alerts : []);
    const projects = (typeof projectsData !== 'undefined' && Array.isArray(projectsData)) ? projectsData : [];
    const docs = (typeof docsData !== 'undefined' && Array.isArray(docsData)) ? docsData : [];
    const rsvpsObj = (typeof APP_DATA !== 'undefined' && APP_DATA && APP_DATA.rsvps) ? APP_DATA.rsvps : {};

    const getRsvps = (e) => {
      const key = e.id || e['Event ID'] || e.title || e['Event Name'] || '';
      const bucket = rsvpsObj[key] || rsvpsObj[e.title || e['Event Name']] || {};
      const yes = [], maybe = [];
      Object.entries(bucket).forEach(([who, val]) => {
        const v = String(typeof val === 'object' ? (val.status || val.rsvp || '') : val).toLowerCase();
        if (v === 'in' || v === 'yes' || v === 'going' || v === 'attending') yes.push(who);
        else if (v === 'maybe' || v === 'tentative') maybe.push(who);
      });
      return { yes, maybe };
    };

    const fmtEvent = (e, full) => {
      const name = e.title || e['Event Name'] || 'Untitled';
      const dt = e.date || e['Start Date'] || 'TBD';
      const status = e.status || e['Status'] || '';
      const loc = e.location || [e.venue || e['Venue'], e.address || e['Street Address'], e.city || e['City'], e.state || e['State']].filter(Boolean).join(', ') || 'TBD';
      const lead = e.coordinator || e.lead || e['Lead Coordinator'] || '';
      const co = e.coCoordinator || e['Co-Coordinator'] || '';
      const time = e.time || e.startTime || e['Start Time'] || '';
      const info = stripMoney(e.notes || e.description || e.additionalInfo || e['Additional Information'] || '').slice(0, full ? 140 : 65);
      const r = getRsvps(e);
      if (full) {
        return `${name} (${dt}${time ? ' @ ' + time : ''}) [${status}] | Loc: ${loc}${lead ? ' | Lead: ' + lead : ''}${co ? ', Co: ' + co : ''} | RSVPs In(${r.yes.length}): ${r.yes.slice(0, 10).join(', ') || 'none'}${info ? ' | Info: ' + info : ''}`;
      }
      return `${dt}${time ? ' ' + time : ''} ${name} [${status}] @ ${loc}${lead ? ' | Lead: ' + lead : ''} | In:${r.yes.length}${info ? ' | ' + info : ''}`;
    };

    const sections = [];
    const today = new Date().toISOString().slice(0, 10);
    sections.push(`NO-MONEY RULE: Never discuss or guess financial/money figures, balances, expenses, donations, or prices.\nToday: ${today}`);

    if (qTokens.length) {
      const matchedMembers = members.filter(m => matchesQuery(`${m.name || m['Full Name'] || ''} ${m.discord || m['Discord Name'] || ''}`)).slice(0, 4);
      if (matchedMembers.length) {
        sections.push('MATCHED CREW:\n' + matchedMembers.map(m => {
          const name = m.name || m['Full Name'] || 'Member';
          const status = m.status || m['Status'] || '';
          const role = m.role || m['Operational Role'] || '';
          const town = m.town || m['Town / City'] || '';
          const gear = m.gear || m['Equipment & Pack'] || '';
          const disc = m.discord || m['Discord Name'] || '';
          return `- ${name} [${status}]${role ? ' | Role: ' + role : ''}${town ? ' | Town: ' + town : ''}${disc ? ' | Discord: ' + disc : ''}${gear ? ' | Gear: ' + gear : ''}`;
        }).join('\n'));
      }
      const matchedEvents = events.filter(e => matchesQuery(`${e.title || e['Event Name'] || ''} ${e.location || e['Venue'] || ''} ${e.city || e['City'] || ''}`)).slice(0, 4);
      if (matchedEvents.length) {
        sections.push('MATCHED EVENTS:\n' + matchedEvents.map(e => '- ' + fmtEvent(e, true)).join('\n'));
      }
    }

    const sortedEvents = events.slice().sort((a, b) => parseEvDate(a) - parseEvDate(b));
    const todayNum = Number(today.replace(/-/g, ''));
    const upcoming = sortedEvents.filter(e => parseEvDate(e) >= todayNum && !/cancel|declined/i.test(String(e.status || e['Status'] || '')));
    const evList = upcoming.length ? upcoming : sortedEvents;
    sections.push(`UPCOMING EVENTS (${evList.length}):\n` + evList.slice(0, 8).map(e => '- ' + fmtEvent(e, false)).join('\n'));

    const openTasks = tasks.filter(t => !/done|complete|closed/i.test(String(t['Status'] || t.status || '')));
    if (openTasks.length && /task|work|order|todo|dispatch|assigned/.test(ql)) {
      sections.push(`OPEN TASKS (${openTasks.length}):\n` + openTasks.slice(0, 6).map(t => `- ${t['Task'] || t['Title'] || t.title || 'Task'} [${t['Status'] || 'Open'}] Assignee: ${t['Assigned To'] || t.assignee || 'Unassigned'}`).join('\n'));
    }
    const openPolls = polls.filter(p => !/closed|archived/i.test(String(p.status || p['Status'] || '')));
    if (openPolls.length) {
      sections.push(`OPEN POLLS (${openPolls.length}): ` + openPolls.slice(0, 4).map(p => p.question || p['Question'] || '').filter(Boolean).join('; '));
    }
    if (alerts.length && /alert|announce|dispatch|news|update/.test(ql)) {
      sections.push(`DISPATCH ALERTS (${alerts.length}):\n` + alerts.slice(0, 4).map(a => `- ${a.title || a['Title'] || ''}: ${stripMoney(a.message || a['Message'] || '').slice(0, 85)}`).join('\n'));
    }
    if (projects.length && /project|workshop|prop|pack|build|ecto/.test(ql)) {
      sections.push(`WORKSHOP PROJECTS (${projects.length}): ` + projects.slice(0, 8).map(p => `${p['Task'] || p['Project'] || p.title || ''} [${p['Status'] || ''}]`).join('; '));
    }
    if (docs.length && /doc|guide|manual|tobin|rule|bylaw|uniform/.test(ql)) {
      sections.push(`TOBIN'S GUIDE DOCS (${docs.length}): ` + docs.slice(0, 10).map(d => d['Title'] || d.title || '').filter(Boolean).join('; '));
    }

    let out = '';
    for (const sec of sections) {
      if (!sec) continue;
      const next = out ? out + '\n\n' + sec : sec;
      if (next.length <= MAX_LEN) out = next;
      else {
        const rem = MAX_LEN - out.length - 4;
        if (rem > 100) out += '\n\n' + sec.slice(0, rem) + '...';
        break;
      }
    }
    return out;
  }

  window.magbMV2SendJanine = async () => {
    if (v2.janineThinking) return;
    const inp = document.getElementById('v2-m-janine-input');
    const q = (inp && inp.value || '').trim();
    if (!q) return;
    inp.value = '';
    v2.janineMessages.push({ role: 'user', text: q });
    v2.janineThinking = true;
    renderV2();
    const logPre = document.getElementById('v2-m-janine-log');
    if (logPre) logPre.scrollTop = logPre.scrollHeight;
    try {
      const st = getMemberLiveState();
      const ctx = buildMemberJanineContext(q, st);
      const res = await postMemberActionJson({
        action: 'askJanine',
        prompt: q,
        persona: v2.skin === 'atc' ? 'kevin' : 'janine',
        contextSummary: ctx
      });
      const rawReply = res && res.reply;
      let replyText = typeof rawReply === 'string' ? rawReply.trim() : (rawReply && (rawReply.text || rawReply.message) || '');
      if (!replyText) {
        replyText = (res && (res.error || res.message))
          ? `Janine couldn't reach HQ (${res.error || res.message}).`
          : 'Janine is on break right now — make sure MAGB Member Sync is redeployed with a Gemini API key.';
      }
      v2.janineMessages.push({ role: 'bot', text: replyText });
    } catch (e) {
      v2.janineMessages.push({ role: 'bot', text: 'Connection hiccup: ' + e.message });
    }
    v2.janineThinking = false;
    renderV2();
    const log = document.getElementById('v2-m-janine-log');
    if (log) log.scrollTop = log.scrollHeight;
  };

  // Load Admin Global Member-App Tile Toggles from Firestore if available
  function syncAdminMemberToggles() {
    try {
      if (window.magbDb) {
        window.magbDb.collection('meta').doc('appConfig').get().then(doc => {
          const d = doc && doc.exists ? doc.data() : null;
          if (d && d.memberTileToggles) {
            v2.adminTileToggles = typeof d.memberTileToggles === 'string' ? JSON.parse(d.memberTileToggles) : d.memberTileToggles;
            renderV2();
          }
        }).catch(() => {});
      }
    } catch (_e) {}
  }

  window.renderMagbMemberSwitchboardV2 = renderV2;
  window.magbMemberRenderV2 = renderV2;
  document.addEventListener('DOMContentLoaded', () => {
    if (v2.activeTile) { try { routeUnderlyingLivePanel(v2.activeTile, v2.activeSubTab); } catch (_e) {} }
    renderV2();
    setTimeout(syncAdminMemberToggles, 1200);
    if (typeof window.render === 'function' && !window._magbMV2Wrapped) {
      window._magbMV2Wrapped = true;
      const orig = window.render;
      window.render = function wrappedMemberRender() {
        const r = orig.apply(this, arguments);
        try { if (!v2.activeTile) renderV2(); else getLiveCounts(); } catch (_e) {}
        return r;
      };
    }
  });
  // --- Write-Only Member Receipt Upload Handlers (v2.0.8) ---
  function updateReceiptSubmitBtn() {
    const rf = v2.receiptForm;
    const btn = document.getElementById('v2-m-receipt-submit');
    if (!btn) return;
    const ok = !!(rf.dataUrl && rf.vendor.trim() && Number(String(rf.amount).replace(/[^0-9.]/g, '')) > 0 && rf.preApproved && !rf.busy);
    btn.disabled = !ok;
    btn.style.background = ok ? 'var(--accent)' : '#334155';
    btn.style.color = ok ? '#05060a' : '#94a3b8';
  }
  window.magbMV2ReceiptField = (key, val) => {
    v2.receiptForm[key] = val;
    v2.receiptForm.error = '';
    updateReceiptSubmitBtn();
  };
  window.magbMV2ReceiptToggleApproved = (checked) => {
    v2.receiptForm.preApproved = !!checked;
    v2.receiptForm.error = '';
    updateReceiptSubmitBtn();
  };
  window.magbMV2ReceiptToggleReimb = (checked) => {
    v2.receiptForm.needsReimbursement = !!checked;
    v2.receiptForm.error = '';
    renderV2();
  };
  window.magbMV2ReceiptFile = async (input) => {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const compressed = await compressImageForUpload(file, 1600, 0.82);
    v2.receiptForm.dataUrl = compressed.dataUrl;
    v2.receiptForm.mimeType = compressed.mimeType || 'image/jpeg';
    v2.receiptForm.fileName = file.name || 'receipt.jpg';
    v2.receiptForm.error = '';
    renderV2();
  };
  window.magbMV2ReceiptScan = async () => {
    const rf = v2.receiptForm;
    if (!rf.dataUrl || rf.scanning) return;
    rf.scanning = true;
    rf.error = '';
    renderV2();
    try {
      const res = await postMemberActionJson({
        action: 'scanReceiptWithGemini',
        dataUrl: rf.dataUrl,
        mimeType: rf.mimeType
      });
      if (res && res.ok && res.parsed) {
        const p = res.parsed;
        if (p.vendor) rf.vendor = String(p.vendor).trim();
        if (p.amount) rf.amount = String(p.amount).replace(/[^0-9.]/g, '').trim();
        if (p.date && /^\d{4}-\d{2}-\d{2}$/.test(String(p.date).trim())) rf.date = String(p.date).trim();
        if (p.notes && !rf.purpose) rf.purpose = String(p.notes).trim();
      } else {
        rf.error = 'Auto-fill could not read all fields — please fill them in manually.';
      }
    } catch (err) {
      rf.error = 'Auto-fill hiccup — please enter the details manually.';
    }
    rf.scanning = false;
    renderV2();
  };
  window.magbMV2ReceiptSubmit = async () => {
    const rf = v2.receiptForm;
    if (rf.busy) return;
    rf.busy = true;
    rf.error = '';
    renderV2();
    try {
      const res = await postMemberActionJson({
        action: 'submitMemberReceipt',
        dataUrl: rf.dataUrl,
        mimeType: rf.mimeType,
        vendor: rf.vendor.trim(),
        amount: rf.amount,
        date: rf.date,
        purpose: rf.purpose.trim(),
        linkedEvent: rf.linkedEvent,
        approvedBy: rf.approvedBy.trim(),
        preApproved: rf.preApproved,
        needsReimbursement: !!rf.needsReimbursement,
        memberName: getMemberUserLabel()
      });
      if (res && res.ok) {
        rf.confirmation = {
          receiptId: res.receiptId || 'Submitted',
          vendor: res.vendor || rf.vendor.trim(),
          amount: res.amount || rf.amount,
          date: res.date || rf.date,
          submittedAt: res.submittedAt || new Date().toLocaleString()
        };
        if (!Array.isArray(v2.myExpenses)) v2.myExpenses = [];
        v2.myExpenses.unshift({
          'Expense ID': res.receiptId || '',
          'Expense Date': res.date || rf.date,
          'Vendor / Payee': res.vendor || rf.vendor.trim(),
          'Amount': res.amount || rf.amount,
          'Status': res.status || (rf.needsReimbursement ? 'Needs Reimbursement' : 'Approved'),
          'Needs Reimbursement': !!rf.needsReimbursement,
          'Purpose / Event Description': rf.purpose.trim()
        });
      } else {
        rf.error = (res && res.error) ? String(res.error) : 'Could not upload receipt. Please try again.';
      }
    } catch (err) {
      rf.error = 'Connection error: ' + err.message;
    }
    rf.busy = false;
    renderV2();
  };
  window.magbMV2ResetReceipt = () => {
    v2.receiptForm = {
      dataUrl: '', mimeType: 'image/jpeg', fileName: '', vendor: '', amount: '',
      date: new Date().toISOString().slice(0, 10), purpose: '', linkedEvent: '',
      approvedBy: '', preApproved: false, needsReimbursement: false, scanning: false, busy: false, confirmation: null, error: ''
    };
    renderV2();
  };

  window.magbMV2SetPhotoSort = (val) => {
    v2.photoSort = val === 'oldest' ? 'oldest' : 'newest';
    try { localStorage.setItem('magb_mv2_photo_sort', v2.photoSort); } catch (_e) {}
    renderV2();
  };
  window.magbMV2SetPhotoSearch = (val) => {
    v2.photoSearch = String(val || '');
    const list = document.getElementById('v2-m-photos-event-list');
    if (!list) { renderV2(); return; }
    const tmp = document.createElement('div');
    tmp.innerHTML = renderPhotosPanel();
    const fresh = tmp.querySelector('#v2-m-photos-event-list');
    if (fresh) list.innerHTML = fresh.innerHTML;
  };
  window.magbMV2OpenEventPhotos = (eventName, eventDate) => {
    if (typeof openMemberEventPhotosModal === 'function') {
      openMemberEventPhotosModal(eventName, eventDate);
    } else {
      window.open('https://drive.google.com/drive/folders/0AHUGJKkScZgBUk9PVA', '_blank', 'noopener');
    }
  };

  // --- Discreet Bug Report Modal (v2.2.91) ---
  window.magbMV2OpenWhatsNew = () => {
    const existing = document.getElementById('magb-whats-new-modal');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.id = 'magb-whats-new-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.8);display:flex;align-items:center;justify-content:center;padding:16px;';
    wrap.innerHTML = `<div style="max-width:420px;width:100%;background:var(--surface,#0f172a);border:1.5px solid var(--accent,#84cc16);border-radius:14px;padding:18px;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.6);">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <h3 style="margin:0;font-size:15px;font-weight:900;color:#bef264;">What's New — ${(typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v2.2.106')}</h3>
        <button type="button" onclick="document.getElementById('magb-whats-new-modal')?.remove()" style="background:rgba(15,23,42,0.8);color:#cbd5e1;border:1px solid rgba(148,163,184,0.35);border-radius:6px;padding:3px 8px;font-size:12px;font-weight:800;cursor:pointer;">✕</button>
      </div>
      <ul style="margin:0 0 14px;padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:12.5px;line-height:1.45;color:#e2e8f0;">
        <li><strong>Unified Dispatch Banner:</strong> Action chips live directly inside Firehouse Dispatch with 1-tap "Got it" dismiss for announcements.</li>
        <li><strong>Dedicated RSVP Tile &amp; Interest Checks:</strong> Upcoming 2027 events visible by default, one-tap Interested / Can't Make It buttons, and smarter name matching.</li>
        <li><strong>Poll Skip / Pass:</strong> Explicitly skip polls without blocking alerts or needing to guess an answer.</li>
        <li><strong>Honest Save Status:</strong> Live verification for saves — clearly shows "Saved ✓" or "Sent to sync — refresh to confirm".</li>
      </ul>
      <button type="button" onclick="document.getElementById('magb-whats-new-modal')?.remove()" style="width:100%;padding:8px;border-radius:8px;background:var(--accent,#84cc16);color:#05060a;border:0;font-weight:900;font-size:12.5px;cursor:pointer;">Got it</button>
    </div>`;
    wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });
    document.body.appendChild(wrap);
  };

  window.magbMV2OpenBugModal = () => {
    const existing = document.getElementById('v2-m-bug-modal');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.id = 'v2-m-bug-modal';
    wrap.className = 'v2-bug-backdrop';
    wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
    wrap.innerHTML = `
      <div class="v2-bug-dialog">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <strong style="font-size:13px;letter-spacing:0.04em;text-transform:uppercase;display:inline-flex;align-items:center;gap:6px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-1px;"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.3 3.8 1.9 3.8 4"/></svg> Report a Bug</strong>
          <button type="button" class="hq-btn" style="padding:3px 8px;font-size:11px;" onclick="document.getElementById('v2-m-bug-modal')?.remove()">✕</button>
        </div>
        <p style="font-size:11.5px;color:#94a3b8;margin:0 0 10px;">Tell us what happened — your app version, skin, and device info are attached automatically.</p>
        <textarea id="v2-m-bug-desc" rows="4" placeholder="Describe the issue (what you tapped and what went wrong)..."
          style="width:100%;box-sizing:border-box;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:8px;font-size:12.5px;margin-bottom:10px;resize:vertical;"></textarea>
        <div style="margin-top:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <label class="hq-btn" style="cursor:pointer;font-size:11px;padding:5px 10px;display:inline-flex;align-items:center;gap:6px;">
            📎 Attach Screenshot
            <input id="v2-m-bug-file" type="file" accept="image/*" style="display:none;" />
          </label>
          <span id="v2-m-bug-file-name" style="font-size:11px;color:#94a3b8;">Optional</span>
          <button id="v2-m-bug-file-clear" type="button" class="hq-btn" style="display:none;padding:2px 7px;font-size:10.5px;border-color:#ef4444;color:#fca5a5;">✕</button>
        </div>
        <img id="v2-m-bug-preview" alt="" style="display:none;margin-top:8px;max-height:110px;max-width:100%;border:1px solid var(--border-soft);object-fit:contain;" />
        <div id="v2-m-bug-status" style="font-size:11.5px;color:#fca5a5;margin-bottom:8px;display:none;"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="hq-btn" onclick="document.getElementById('v2-m-bug-modal')?.remove()">Cancel</button>
          <button id="v2-m-bug-send" type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;" onclick="window.magbMV2SendBugReport()">Send Report</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    setTimeout(() => document.getElementById('v2-m-bug-desc')?.focus(), 30);
  };

  function compressBugScreenshot(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file'));
        img.onload = () => {
          const maxDim = 1280;
          let w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = c.toDataURL('image/jpeg', 0.8);
          resolve({
            base64: dataUrl.split(',')[1] || '',
            mime: 'image/jpeg',
            name: ((file && file.name ? file.name.replace(/\.[^.]+$/, '') : 'screenshot') + '.jpg'),
            preview: dataUrl
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  let _bugShot_v2_m = null;
  document.addEventListener('change', async (e) => {
    if (!e.target || e.target.id !== 'v2-m-bug-file') return;
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const nm = document.getElementById('v2-m-bug-file-name');
    const prev = document.getElementById('v2-m-bug-preview');
    const clr = document.getElementById('v2-m-bug-file-clear');
    try {
      const res = await compressBugScreenshot(f);
      _bugShot_v2_m = res;
      if (nm) nm.textContent = res.name;
      if (prev) { prev.src = res.preview; prev.style.display = 'block'; }
      if (clr) clr.style.display = 'inline-block';
    } catch (_err) {
      if (nm) nm.textContent = 'Could not load image';
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target || e.target.id !== 'v2-m-bug-file-clear') return;
    _bugShot_v2_m = null;
    const inp = document.getElementById('v2-m-bug-file'); if (inp) inp.value = '';
    const nm = document.getElementById('v2-m-bug-file-name'); if (nm) nm.textContent = 'Optional';
    const prev = document.getElementById('v2-m-bug-preview'); if (prev) { prev.src = ''; prev.style.display = 'none'; }
    e.target.style.display = 'none';
  });
  window.magbMV2SendBugReport = async () => {
    const ta = document.getElementById('v2-m-bug-desc');
    const st = document.getElementById('v2-m-bug-status');
    const btn = document.getElementById('v2-m-bug-send');
    const desc = (ta && ta.value || '').trim();
    if (!desc) {
      if (st) { st.textContent = 'Please enter a short description of the issue.'; st.style.display = 'block'; }
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
    if (st) st.style.display = 'none';
    try {
      const res = await postMemberActionJson({
        action: 'reportAppBug',
        description: desc,
        appName: 'MAGB Member Hub',
        version: (typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v2.2.106'),
        skin: v2.skin,
        activeTile: v2.activeTile ? `${v2.activeTile} (sub ${v2.activeSubTab})` : 'Home',
        reporterName: getMemberUserLabel(),
        screenSize: `${window.innerWidth}x${window.innerHeight}`,
        userAgent: navigator.userAgent || '',
        screenshotBase64: (_bugShot_v2_m && _bugShot_v2_m.base64) || '',
        screenshotMime: (_bugShot_v2_m && _bugShot_v2_m.mime) || 'image/jpeg',
        screenshotName: (_bugShot_v2_m && _bugShot_v2_m.name) || 'bug_screenshot.jpg'
      });
      if (res && res.ok) {
        _bugShot_v2_m = null; document.getElementById('v2-m-bug-modal')?.remove();
        if (typeof showToast === 'function') showToast('Bug report sent — thank you!');
        else console.info('Bug report sent — thank you!');
      } else {
        if (st) { st.textContent = (res && res.error) || 'Could not send report — please try again.'; st.style.display = 'block'; }
        if (btn) { btn.disabled = false; btn.textContent = 'Send Report'; }
      }
    } catch (err) {
      if (st) { st.textContent = 'Connection error: ' + err.message; st.style.display = 'block'; }
      if (btn) { btn.disabled = false; btn.textContent = 'Send Report'; }
    }
  };

})();
