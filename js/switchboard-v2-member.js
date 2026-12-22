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
    gb1984:    './icons/ecto_1984_clean.png',
    synthwave: 'https://lh3.googleusercontent.com/d/11O-DU2708l5xjrfOF6-fzeY3hb_Z0g0w',
    rgb:       './icons/ecto_rgb.png',
    atc:       './icons/ecto_2016.png',
    sumerian:  './icons/ecto_gozer_clean.png'
  };

  const SKINS = [
    { id: 'gb1984',    name: 'Default (1984)',        badge: 'Ecto-Lime • Midnight Slate' },
    { id: 'synthwave', name: 'Synthwave 80s',         badge: 'Neon Sunset • Pastel Icons' },
    { id: 'rgb',       name: 'The Real Ghostbusters', badge: 'SNES Cobalt • 4 Jumpsuits' },
    { id: 'atc',       name: 'Answer the Call 2016',  badge: 'Blueprint • Safety Orange' },
    { id: 'sumerian',  name: 'Sumerian / Gozer',      badge: 'Obsidian • Monster Icons' }
  ];

  const SKIN_ICONS = {
    gb1984:    { events:'15', rsvp:'2', photos:'20', dispatch:'7', janine:'44', polls:'9', roster:'16', workshop:'5', docs:'48', settings:'45' },
    synthwave: { events:'synth_ferrari', rsvp:'sw_2', photos:'sw_20', dispatch:'sw_7', janine:'sw_44', polls:'sw_9', roster:'sw_16', workshop:'sw_5', docs:'sw_48', settings:'sw_45' },
    rgb:       { events:'rgb_ecto', rsvp:'42', photos:'rgb_egon', dispatch:'rgb_dispatch', janine:'30', polls:'rgb_polls', roster:'27', workshop:'23', docs:'rgb_docs', settings:'46' },
    atc:       { events:'28', rsvp:'43', photos:'atc_holtzmann', dispatch:'atc_dispatch', janine:'31', polls:'atc_polls', roster:'24', workshop:'22', docs:'atc_docs', settings:'47' },
    sumerian:  { events:'gozer_ecto', rsvp:'40', photos:'39', dispatch:'33', janine:'25', polls:'37', roster:'8', workshop:'13', docs:'53', settings:'36' }
  };

  const SUBNAV_ICONS = {
    events:   ['15', '20'],
    dispatch: ['7', '17']
  };

  // Strictly Member-safe tiles (Treasury, Sign-Off & Admin Settings permanently excluded)
  const DEFAULT_TILES = [
    { id:'events',   bank:'field',     title:'Events',     sub:'Calendar & Feedback', subtabs:['Troop Calendar & Details', 'Event Feedback & Debriefs'] },
    { id:'rsvp',     bank:'field',     title:'RSVP',       sub:'In / Maybe / Out',    subtabs:[] },
    { id:'photos',   bank:'field',     title:'Photos',     sub:'Shared Drive',        subtabs:[] },
    { id:'dispatch', bank:'firehouse', title:'Dispatch',   sub:'Announcements & Work Orders', subtabs:['Announcements', 'Work Orders'] },
    { id:'janine',   bank:'firehouse', title:'Ask Janine', sub:'AI Help & Drop',      subtabs:[] },
    { id:'polls',    bank:'firehouse', title:'Polls',      sub:'Crew Voting',         subtabs:[] },
    { id:'roster',   bank:'firehouse', title:'Roster',     sub:'Crew & My Profile',   subtabs:[] },
    { id:'workshop', bank:'firehouse', title:'Workshop',   sub:'Builds & Props',      subtabs:[] },
    { id:'docs',     bank:'firehouse', title:'Docs',       sub:"Tobin's Guide",       subtabs:[] },
    { id:'settings', bank:'firehouse', title:'Settings',   sub:'Skins & Layout',      subtabs:[] }
  ];

  const SUMERIAN_LABELS = {
    events:'Portals', rsvp:'Summons', photos:'Visions', dispatch:'Screams',
    janine:'Oracle', polls:'Omens', roster:'Acolytes', workshop:'Forge',
    docs:'Scrolls', settings:'Rituals'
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
    activeTile: null,
    activeSubTab: 0,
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
    pendingDrop: null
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
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, error: 'Notification permission was not granted.' };
      if (typeof firebase === 'undefined' || !firebase.messaging) return { ok: false, error: 'Firebase Messaging SDK not loaded.' };
      const swReg = await navigator.serviceWorker.register('./firebase-messaging-sw.js');
      const token = await firebase.messaging().getToken({ vapidKey: MAGB_FCM_VAPID_KEY, serviceWorkerRegistration: swReg });
      if (!token) return { ok: false, error: 'Could not retrieve push token.' };
      const email = ((window.currentMemberUser && window.currentMemberUser.email) || localStorage.getItem('magb_member_email') || 'member').toLowerCase().trim();
      const docId = 'member_' + email.replace(/[^a-z0-9_.-]/g, '_');
      if (window.magbDb) {
        await window.magbDb.collection('fcmTokens').doc(docId).set({
          email, app: 'member', token, updatedAt: new Date().toISOString()
        }, { merge: true });
      }
      try { localStorage.setItem('magb_v2_push', '1'); } catch (_e) {}
      return { ok: true, token };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  };

  window.magbDisablePushNotifications = async function magbDisablePushNotifications() {
    try {
      localStorage.setItem('magb_v2_push', '0');
      const email = ((window.currentMemberUser && window.currentMemberUser.email) || localStorage.getItem('magb_member_email') || '').toLowerCase().trim();
      if (email && window.magbDb) {
        await window.magbDb.collection('fcmTokens').doc('member_' + email.replace(/[^a-z0-9_.-]/g, '_')).delete().catch(() => {});
      }
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e) }; }
  };

  // --- Lightweight 8-Bit SFX (OFF by default) ---
  let audioCtx = null;
  function playSfx(type) {
    if (!v2.sfxOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(type === 'back' ? 440 : 587.33, now);
      osc.frequency.setValueAtTime(type === 'back' ? 329.63 : 783.99, now + 0.05);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (_e) {}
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

  function subnavIconSrc(tileId, idx) {
    if (tileId === 'events' && idx === 0) return iconSrc('events');
    if (v2.skin === 'synthwave' && tileId === 'dispatch' && idx === 0) return './icons/sw_7.png';
    const arr = SUBNAV_ICONS[tileId];
    return `./icons/${(arr && arr[idx]) || (SKIN_ICONS[v2.skin] && SKIN_ICONS[v2.skin][tileId]) || '15'}.png`;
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
      tasks: Array.isArray(base.tasks) ? base.tasks : [],
      alerts: Array.isArray(base.alerts) ? base.alerts : [],
      polls: polls.length ? polls : (Array.isArray(base.polls) ? base.polls : [])
    };
  }

  function getMemberUserLabel() {
    let email = '';
    try { if (typeof memberAuthEmail !== 'undefined' && memberAuthEmail) email = String(memberAuthEmail).trim().toLowerCase(); } catch (_e) {}
    if (!email) {
      try { email = (localStorage.getItem('magb_member_email_v1') || localStorage.getItem('magb_member_email') || '').trim().toLowerCase(); } catch (_e) {}
    }
    if (window.currentMemberUser && (window.currentMemberUser.name || window.currentMemberUser.email)) {
      return window.currentMemberUser.name || window.currentMemberUser.email;
    }
    if (email) {
      const st = getMemberLiveState();
      const hit = st.members.find(m => String(m.email || m.Email || '').toLowerCase() === email || String(m.secondaryEmail || m['Secondary Email'] || '').toLowerCase() === email);
      if (hit && (hit.name || hit['Full Name'])) return hit.name || hit['Full Name'];
      return email;
    }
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

  function getLiveCounts() {
    const st = getMemberLiveState();
    const tasks = st.tasks.filter(t => !/done|complete|closed/i.test(String(t.Status || t.status || ''))).length;
    const alerts = st.alerts.filter(a => a && !a.expired).length;
    const polls = st.polls.filter(p => !/closed|ended/i.test(String(p.Status || ''))).length;
    const total = tasks + polls;
    window.magbUpdateAppBadge(total);
    return { dispatch: tasks + (alerts > 0 ? 1 : 0), polls, total };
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
    const isCustom = v2.activeTile === 'janine' || v2.activeTile === 'settings';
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
        <img class="banner-bg" src="${bannerImg}" alt="" onerror="this.style.display='none'" />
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
    return `
      <button type="button" class="switch-key ${hasBadge ? 'has-badge' : ''}" data-v2-tile="${t.id}"
        onclick="window.magbMV2TileClick('${t.id}')">
        <span class="key-cursor">▶</span>
        ${v2.jiggleMode ? `<span class="hide-pill" title="Hide tile" onclick="event.stopPropagation();window.magbMV2HideTile('${t.id}')">−</span>` : ''}
        ${hasBadge && !v2.jiggleMode ? `<span class="badge key-badge">${badge}</span>` : ''}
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
    return `
      <div class="v2-custom-panel">
        <div class="v2-card">
          <h3>${isKevin ? 'Ask Kevin — Crew Help & Photo/Receipt Drop' : 'Ask Janine — Crew Help & Photo/Receipt Drop'}</h3>
          <div class="v2-janine-log" id="v2-m-janine-log">
            ${v2.janineMessages.map(m => `<div class="v2-msg ${m.role}">${String(m.text).replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</div>`).join('')}
          </div>
          <div class="v2-janine-composer">
            <label class="hq-btn" title="Drop Event Photo or Receipt" style="cursor:pointer;">
              📎
              <input type="file" accept="image/*" style="display:none;" onchange="window.magbMV2HandleDropFile(this)" />
            </label>
            <input id="v2-m-janine-input" type="text" placeholder="${isKevin ? 'Ask Kevin or drop a photo/receipt...' : 'Ask Janine or drop a photo/receipt...'}"
              onkeydown="if(event.key==='Enter'){window.magbMV2SendJanine();}" />
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;" onclick="window.magbMV2SendJanine()">Send</button>
          </div>
          ${confirmHtml}
        </div>
      </div>`;
  }

  function renderSettingsPanel() {
    const pushEnabled = (() => { try { return localStorage.getItem('magb_v2_push') === '1' && Notification.permission === 'granted'; } catch (_e) { return false; } })();
    const tiles = orderedTiles().filter(t => isTileAllowedByAdmin(t.id));
    return `
      <div class="v2-custom-panel">
        <div class="v2-card">
          <h3>5 Playable Skins</h3>
          <div class="skin-grid">
            ${SKINS.map(s => `
              <button type="button" class="skin-card ${v2.skin === s.id ? 'active' : ''}" onclick="window.magbMV2SetSkin('${s.id}')">
                <strong style="font-size:12px;">${s.name}</strong><br/>
                <span style="font-size:10.5px;color:#94a3b8;">${s.badge}</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="v2-card">
          <h3>Display, Alerts &amp; Push Notifications</h3>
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
            <span><strong>Lock-Screen Push Alerts (FCM)</strong> <small style="color:#94a3b8;">(Tasks, Polls &amp; Dispatches)</small></span>
            <button type="button" class="hq-btn" onclick="window.magbMV2TogglePush()">${pushEnabled ? 'ENABLED' : 'ENABLE PUSH'}</button>
          </div>
        </div>
        <div class="v2-card">
          <h3>Switchboard Layout Personalization</h3>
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
      </div>`;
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

      mount.innerHTML = `
        ${renderBannerHtml()}
        ${v2.jiggleMode ? `
          <div class="tool-topbar" style="justify-content:space-between;">
            <span class="role-badge">EDIT MODE — Tap ◀ ▶ to reorder, − to hide</span>
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;" onclick="window.magbMV2StopJiggle()">✓ Done</button>
          </div>` : ''}
        <div class="dispatch-banner" onclick="window.magbMV2OpenTile('dispatch')">
          <span><span class="alert-led"></span><strong>FIREHOUSE DISPATCH:</strong> ${alertHeadline}</span>
          <span style="font-weight:900;color:#fde047;white-space:nowrap;">OPEN →</span>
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
            <span class="role-badge">👻 ${String(userLabel).replace(/</g, '&lt;')}</span>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="hq-btn" onclick="window.magbMV2OpenTile('settings')">⚙ Customize</button>
              <span class="chip ok">magb-suite • LIVE</span>
            </div>
          </div>
          <div class="home-footer-meta">
            <span>MAGB Member Hub v2.0.7 • 5 Skins • Native Pixel Scaling</span>
            <span>501(c)(3) Nonprofit</span>
          </div>
        </div>`;
      return;
    }

    const t = DEFAULT_TILES.find(x => x.id === v2.activeTile) || DEFAULT_TILES[0];
    const subnavHtml = t.subtabs.length ? `
      <div class="subnav" data-count="${t.subtabs.length}">
        ${t.subtabs.map((lbl, i) => `
          <button type="button" class="subtab ${v2.activeSubTab === i ? 'active' : ''}" onclick="window.magbMV2SelectSubTab(${i})">
            <img src="${subnavIconSrc(t.id, i)}" alt="" />${lbl}
          </button>`).join('')}
      </div>` : '';
    const customBody = t.id === 'janine' ? renderJaninePanel() : (t.id === 'settings' ? renderSettingsPanel() : '');

    mount.innerHTML = `
      <div class="tool-topbar">
        <button type="button" class="hq-btn" onclick="window.magbMV2GoHome()">← HQ</button>
        <div style="font-weight:900;font-size:14px;text-transform:uppercase;letter-spacing:0.08em;">${tileLabel(t)}</div>
        <span class="role-badge">CREW</span>
      </div>
      ${subnavHtml}
      ${customBody}`;
  }

  function routeUnderlyingLivePanel(tileId, subIdx) {
    if (tileId === 'janine' || tileId === 'settings') return;
    try {
      if (tileId === 'events') {
        if (typeof switchTab === 'function') switchTab(subIdx === 1 ? 'comments' : 'events');
      } else if (tileId === 'rsvp' || tileId === 'photos') {
        if (typeof switchTab === 'function') switchTab('events');
      } else if (tileId === 'dispatch') {
        if (typeof switchTab === 'function') switchTab(subIdx === 1 ? 'tasks' : 'announcements');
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
    routeUnderlyingLivePanel(id, v2.activeSubTab); renderV2(); window.scrollTo({ top: 0, behavior: 'instant' });
  };
  window.magbMV2GoHome = () => { playSfx('back'); v2.activeTile = null; v2.activeSubTab = 0; renderV2(); window.scrollTo({ top: 0, behavior: 'instant' }); };
  window.magbMV2SelectSubTab = (idx) => { playSfx('tab'); v2.activeSubTab = idx; routeUnderlyingLivePanel(v2.activeTile, idx); renderV2(); };
  window.magbMV2SetSkin = (id) => { if (!SKINS.some(s => s.id === id)) return; v2.skin = id; try { localStorage.setItem('magb_v2_skin', id); } catch (_e) {} playSfx('open'); renderV2(); };
  window.magbMV2Toggle = (prop, key) => { v2[prop] = !v2[prop]; try { localStorage.setItem(key, v2[prop] ? '1' : '0'); } catch (_e) {} playSfx('tab'); renderV2(); };
  window.magbMV2TogglePush = async () => {
    const isOn = (() => { try { return localStorage.getItem('magb_v2_push') === '1' && Notification.permission === 'granted'; } catch (_e) { return false; } })();
    const res = isOn ? await window.magbDisablePushNotifications() : await window.magbEnablePushNotifications();
    if (typeof showToast === 'function') showToast(isOn ? 'Push alerts disabled.' : (res.ok ? 'Lock-screen push enabled!' : (res.error || 'Could not enable push')), !isOn && !res.ok);
    renderV2();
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
    const file = input && input.files && input.files[0];
    if (!file) return;
    const compressed = await compressMemberDropImage(file, 1600, 0.82);
    if (!compressed || !compressed.dataUrl) return;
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
          text: res && res.ok ? `Uploaded "${drop.file.name}" straight to Event Photos → ${drop.targetEvent} (zero AI quota used!).` : (`Upload failed${res && res.error ? ' (' + res.error + ')' : ''} — check your connection.`)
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
          text: res && res.ok ? `Receipt scanned! Vendor: ${p.vendor || 'Unknown'} • Total: $${p.amount || '0.00'} • Date: ${p.date || 'Today'}. Share with a Treasurer if you need reimbursement.` : 'Could not read that receipt.'
        });
      }
    } catch (e) {
      v2.janineMessages.push({ role: 'bot', text: 'Drop error: ' + e.message });
    }
    v2.pendingDrop = null; renderV2();
  };

  window.magbMV2SendJanine = async () => {
    const inp = document.getElementById('v2-m-janine-input');
    const q = (inp && inp.value || '').trim();
    if (!q) return;
    inp.value = '';
    v2.janineMessages.push({ role: 'user', text: q });
    renderV2();
    try {
      const st = getMemberLiveState();
      const nextEvents = (st.events || []).slice(0, 8).map(e => `${e.date || e['Start Date'] || ''} ${e.title || e['Event Name'] || ''}`).join('; ');
      const res = await postMemberActionJson({
        action: 'askJanine',
        prompt: q,
        persona: v2.skin === 'atc' ? 'kevin' : 'janine',
        contextSummary: `Upcoming events: ${nextEvents || 'None listed'}.`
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

  document.addEventListener('DOMContentLoaded', () => {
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
})();
