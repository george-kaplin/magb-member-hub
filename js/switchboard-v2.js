// ============================================================================
// MAGB EXECUTIVE PORTAL v2.0.0 — 8-BIT / 16-BIT FIREHOUSE SWITCHBOARD SHELL
// 5 Playable Skins • 71 External HD 128x128 Icons • Inset Footer • FCM Push
// Ask Janine Photo & Receipt Drop • Pending Recruits Queue • Member Tile Toggles
// ============================================================================
(function initMagbSwitchboardV2() {
  'use strict';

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
    gb1984:    { events:'15', rsvp:'2', photos:'20', dispatch:'7', janine:'44', polls:'9', roster:'16', merch:'21', workshop:'5', expenses:'18', docs:'48', settings:'45', treasury:'32', signoff:'1' },
    synthwave: { events:'synth_ferrari', rsvp:'sw_2', photos:'sw_20', dispatch:'sw_7', janine:'sw_44', polls:'sw_9', roster:'sw_16', merch:'21', workshop:'sw_5', expenses:'sw_18', docs:'sw_48', settings:'sw_45', treasury:'sw_32', signoff:'sw_1' },
    rgb:       { events:'rgb_ecto', rsvp:'42', photos:'20', dispatch:'7', janine:'30', polls:'9', roster:'27', merch:'21', workshop:'23', expenses:'18', docs:'48', settings:'46', treasury:'6', signoff:'41' },
    atc:       { events:'28', rsvp:'43', photos:'20', dispatch:'7', janine:'31', polls:'9', roster:'24', merch:'21', workshop:'22', expenses:'18', docs:'48', settings:'47', treasury:'6', signoff:'29' },
    sumerian:  { events:'gozer_ecto', rsvp:'40', photos:'39', dispatch:'33', janine:'25', polls:'37', roster:'8', merch:'35', workshop:'13', expenses:'18', docs:'53', settings:'36', treasury:'38', signoff:'14' }
  };

  const SUBNAV_ICONS = {
    events:   ['15', '58', '20'],
    dispatch: ['7', '17'],
    roster:   ['16', '58', '27'],
    merch:    ['21', '12', '49'],
    workshop: ['5', '22']
  };

  const DEFAULT_TILES = [
    { id:'events',   bank:'field',     title:'Events',    sub:'Calendar & Intake',   subtabs:['Troop Calendar & Details', 'Event Intake & Leads', 'Event Feedback'] },
    { id:'rsvp',     bank:'field',     title:'RSVP',      sub:'In / Maybe / Out',    subtabs:[] },
    { id:'photos',   bank:'field',     title:'Photos',    sub:'Shared Drive',        subtabs:[] },
    { id:'dispatch', bank:'firehouse', title:'Dispatch',  sub:'Bulletins & Tasks',   subtabs:['Bulletins & Code Red', 'Action Tasks'] },
    { id:'janine',   bank:'firehouse', title:'Ask Janine',sub:'AI Help & Drop',      subtabs:[] },
    { id:'polls',    bank:'firehouse', title:'Polls',     sub:'Crew Voting',         subtabs:[] },
    { id:'roster',   bank:'firehouse', title:'Roster',    sub:'Crew & Recruits',     subtabs:['Active & Rookies', 'Pending Recruits'] },
    { id:'merch',    bank:'firehouse', title:'Merch',     sub:'Stock & Raffles',     subtabs:['Merch Inventory & Sales', 'Raffles & Prize Draws', 'Storage Locations'] },
    { id:'workshop', bank:'firehouse', title:'Workshop',  sub:'Sets & Builds',       subtabs:['Sets & Props', 'Workshop Builds'] },
    { id:'expenses', bank:'firehouse', title:'Expenses',  sub:'Submit Receipt',      subtabs:[] },
    { id:'docs',     bank:'firehouse', title:'Docs',      sub:"Tobin's Guide",       subtabs:[] },
    { id:'settings', bank:'firehouse', title:'Settings',  sub:'Skins & Layout',      subtabs:[] },
    { id:'treasury', bank:'command',   title:'Treasury',  sub:'Deposits & Charity',  subtabs:[], treasurerOnly:true },
    { id:'signoff',  bank:'command',   title:'Sign-Off',  sub:'Chief Approvals',     subtabs:[] }
  ];

  const SUMERIAN_LABELS = {
    events:'Portals', rsvp:'Summons', photos:'Visions', dispatch:'Screams',
    janine:'Oracle', polls:'Omens', roster:'Acolytes', merch:'Relics',
    workshop:'Forge', expenses:'Tithes', docs:'Scrolls', settings:'Rituals',
    treasury:'Vault', signoff:'Decrees'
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
    tileOrder: (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('magb_v2_tile_order') || 'null');
        if (Array.isArray(saved) && saved.length) return saved;
      } catch (_e) {}
      return DEFAULT_TILES.map(t => t.id);
    })(),
    hiddenTiles: (() => {
      try {
        const saved = JSON.parse(localStorage.getItem('magb_v2_hidden_tiles') || '[]');
        return Array.isArray(saved) ? saved : [];
      } catch (_e) { return []; }
    })(),
    janineMessages: [
      { role: 'bot', text: "Ghostbusters, whaddaya want? Ask me about upcoming troops, open tasks, crew stats — or tap 📎 to drop an Event Photo or Expense Receipt and I'll route it for you." }
    ],
    pendingDrop: null, // { file, dataUrl, mode: 'photo'|'receipt', targetEvent, parsedReceipt, busy }
    memberTileToggles: {
      events:true, rsvp:true, photos:true, dispatch:true, janine:true, polls:true,
      roster:true, merch:true, workshop:true, expenses:true, docs:true, settings:true
    }
  };

  window.magbV2 = v2;

  // --- Lightweight Web Audio 8-Bit Chiptune SFX (OFF by default) ---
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
      if (type === 'open') {
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(783.99, now + 0.05);
      } else if (type === 'back') {
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(329.63, now + 0.05);
      } else {
        osc.frequency.setValueAtTime(660, now);
      }
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (_e) {}
  }

  function getRoleInfo() {
    const email = (window.currentUserEmail || localStorage.getItem('magb_exec_user_email') || '').toLowerCase().trim();
    const isAdmin = !!(window.isCurrentUserAdmin || email === 'david@maghostbusters.com');
    const isTreasurer = !!(isAdmin || window.isCurrentUserTreasurer || ['josh@maghostbusters.com', 'davem@maghostbusters.com'].includes(email));
    return { email, isAdmin, isTreasurer, label: isAdmin ? 'ADMIN' : (isTreasurer ? 'TREASURER' : 'EXEC') };
  }

  function tileLabel(t) {
    if (v2.skin === 'sumerian' && SUMERIAN_LABELS[t.id]) return SUMERIAN_LABELS[t.id];
    if (v2.skin === 'atc' && t.id === 'janine') return 'Ask Kevin';
    return t.title;
  }

  function iconSrc(tileId) {
    const map = SKIN_ICONS[v2.skin] || SKIN_ICONS.gb1984;
    const key = map[tileId] || '15';
    return `./icons/${key}.png`;
  }

  function subnavIconSrc(tileId, idx) {
    if (tileId === 'events' && idx === 0) return iconSrc('events');
    if (v2.skin === 'synthwave' && tileId === 'dispatch' && idx === 0) return './icons/sw_7.png';
    const arr = SUBNAV_ICONS[tileId];
    const key = (arr && arr[idx]) || (SKIN_ICONS[v2.skin] && SKIN_ICONS[v2.skin][tileId]) || '15';
    return `./icons/${key}.png`;
  }

  function getLiveCounts() {
    const st = window.state || {};
    const intakes = Array.isArray(st.intake) ? st.intake.filter(r => /new|pending|inquiry/i.test(String(r.Stage || r.Status || ''))).length : 0;
    const recruits = Array.isArray(st.members) ? st.members.filter(m => /pending|applicant|recruit/i.test(String(m.Status || '')) && !/^rookie$/i.test(String(m.Status || ''))).length : 0;
    const tasks = Array.isArray(st.tasks) ? st.tasks.filter(t => !/done|complete|closed/i.test(String(t.Status || t.status || ''))).length : 0;
    const alerts = Array.isArray(st.alerts) ? st.alerts.filter(a => a && !a.expired).length : 0;
    const polls = Array.isArray(st.polls) ? st.polls.filter(p => !/closed|ended/i.test(String(p.Status || ''))).length : 0;
    const approvals = Array.isArray(st.pendingUpdates) ? st.pendingUpdates.length : 0;
    const total = intakes + recruits + tasks + approvals;
    if (typeof window.magbUpdateAppBadge === 'function') window.magbUpdateAppBadge(total);
    return {
      events: intakes,
      dispatch: tasks + (alerts > 0 ? 1 : 0),
      polls,
      roster: recruits,
      signoff: approvals,
      total
    };
  }

  function applyBodyClasses() {
    const b = document.body;
    b.classList.add('v2-active', 'bg-grid');
    SKINS.forEach(s => b.classList.remove('skin-' + s.id));
    b.classList.add('skin-' + v2.skin);
    // Strip any retired skin classes if lingering
    ['nostromo-mode', 'theme-gb1989', 'theme-light', 'theme-synthwave-hc', 'sumerian-glyphs'].forEach(c => b.classList.remove(c));
    b.classList.toggle('crt-on', !!v2.crtOn);
    b.classList.toggle('v2-backlit-off', !v2.backlitOn);
    const isHome = !v2.activeTile;
    const isCustom = v2.activeTile === 'janine' || v2.activeTile === 'settings' || (v2.activeTile === 'roster' && v2.activeSubTab === 1);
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
            <filter id="v2BlueGlow" x="-25%" y="-35%" width="150%" height="170%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b1" />
              <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b2" />
              <feColorMatrix in="b1" type="matrix" values="0 0 0 0 0.30 0 0 0 0 0.64 0 0 0 0 1.00 0 0 0 0.95 0" result="g1" />
              <feColorMatrix in="b2" type="matrix" values="0 0 0 0 0.20 0 0 0 0 0.55 0 0 0 0 1.00 0 0 0 0.65 0" result="g2" />
              <feMerge><feMergeNode in="g2"/><feMergeNode in="g1"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <g filter="url(#v2BlueGlow)" font-family="Cinzel, Georgia, serif" font-weight="900">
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
      <div class="skin-trim-bar"></div>
    `;
  }

  function orderedTiles() {
    const map = new Map(DEFAULT_TILES.map(t => [t.id, t]));
    const out = [];
    v2.tileOrder.forEach(id => { if (map.has(id)) { out.push(map.get(id)); map.delete(id); } });
    map.forEach(t => out.push(t));
    return out;
  }

  function renderSwitchKey(t, counts) {
    const badge = counts[t.id] || 0;
    const hasBadge = badge > 0;
    return `
      <button type="button" class="switch-key ${hasBadge ? 'has-badge' : ''}" data-v2-tile="${t.id}"
        onmousedown="window.magbV2StartHold()" onmouseup="window.magbV2CancelHold()" onmouseleave="window.magbV2CancelHold()"
        ontouchstart="window.magbV2StartHold()" ontouchend="window.magbV2CancelHold()"
        onclick="window.magbV2TileClick('${t.id}')">
        <span class="key-cursor">▶</span>
        ${v2.jiggleMode ? `<span class="hide-pill" onclick="event.stopPropagation();window.magbV2HideTile('${t.id}')">−</span>` : ''}
        ${hasBadge ? `<span class="badge">${badge}</span>` : ''}
        <img src="${iconSrc(t.id)}" alt="${tileLabel(t)}" />
        <span class="switch-title">${tileLabel(t)}</span>
        <span class="switch-sub">${t.sub}</span>
      </button>
    `;
  }

  function renderPendingRecruitsPanel() {
    const st = window.state || {};
    const recruits = Array.isArray(st.members)
      ? st.members.filter(m => /pending|applicant|recruit/i.test(String(m.Status || '')) && !/^rookie$/i.test(String(m.Status || '')))
      : [];
    if (!recruits.length) {
      return `
        <div class="v2-custom-panel">
          <div class="v2-card">
            <h3>Pending Recruits Queue</h3>
            <p style="font-size:13px;color:#cbd5e1;margin:0;">All caught up — no pending membership applications waiting for review.</p>
          </div>
        </div>`;
    }
    return `
      <div class="v2-custom-panel">
        <div class="v2-card">
          <h3>Pending Recruits (${recruits.length}) — 1-Click Approve to Rookie</h3>
          ${recruits.map(r => {
            const name = String(r['Full Name'] || 'Applicant').replace(/</g, '&lt;');
            const email = String(r['Email Address'] || '').replace(/</g, '&lt;');
            const city = String(r['City/Town'] || r.City || '').replace(/</g, '&lt;');
            const mid = String(r['Member ID'] || '').replace(/'/g, '');
            const row = Number(r._row) || 0;
            return `
              <div class="v2-recruit-row">
                <div>
                  <div style="font-weight:900;font-size:13.5px;color:#f8fafc;">${name}</div>
                  <div style="font-size:11.5px;color:#94a3b8;">${email}${city ? ' • ' + city : ''}</div>
                </div>
                <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;"
                  onclick="window.magbV2ApproveRecruit(${row}, '${mid}', '${name.replace(/'/g, "\\'")}')">
                  ✓ Approve → Rookie
                </button>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  function renderJaninePanel() {
    const isKevin = v2.skin === 'atc';
    const events = Array.isArray((window.state || {}).events) ? window.state.events : [];
    const drop = v2.pendingDrop;
    let confirmHtml = '';
    if (drop) {
      const evOptions = events.slice(0, 30).map(e => {
        const title = String(e['Event Name'] || e.title || 'Event');
        const dt = String(e['Event Date'] || e.date || '');
        const label = dt ? `${dt} — ${title}` : title;
        const sel = drop.targetEvent === title ? 'selected' : '';
        return `<option value="${title.replace(/"/g, '&quot;')}" ${sel}>${label.replace(/</g, '&lt;')}</option>`;
      }).join('');
      confirmHtml = `
        <div class="v2-confirm-card">
          <div style="display:flex;gap:10px;align-items:center;">
            <img src="${drop.dataUrl}" alt="Preview" style="width:68px;height:68px;object-fit:cover;border:2px solid var(--accent);" />
            <div style="flex:1;min-width:0;">
              <div style="font-weight:900;font-size:12px;color:var(--accent-2);text-transform:uppercase;">1-Tap Confirm Drop</div>
              <div style="font-size:11.5px;color:#cbd5e1;margin-top:3px;">
                Mode:
                <select onchange="window.magbV2SetDropMode(this.value)" style="background:#050811;color:#fff;border:1px solid var(--border-soft);padding:3px 6px;font-size:11.5px;">
                  <option value="photo" ${drop.mode === 'photo' ? 'selected' : ''}>📷 Event Photo → Shared Drive (Zero AI Quota)</option>
                  <option value="receipt" ${drop.mode === 'receipt' ? 'selected' : ''}>🧾 Expense Receipt → Gemini Vision Scan</option>
                </select>
              </div>
              ${drop.mode === 'photo' ? `
                <div style="margin-top:6px;">
                  <select onchange="window.magbV2SetDropEvent(this.value)" style="width:100%;background:#050811;color:#fff;border:1px solid var(--border-soft);padding:4px 6px;font-size:11.5px;">
                    ${evOptions || '<option value="General">General Event Photos</option>'}
                  </select>
                </div>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="button" class="hq-btn" onclick="window.magbV2CancelDrop()">Cancel</button>
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;" ${drop.busy ? 'disabled' : ''}
              onclick="window.magbV2ConfirmDrop()">
              ${drop.busy ? 'Working...' : (drop.mode === 'photo' ? '✓ Upload to Event Photos' : '✓ Scan Receipt with Gemini')}
            </button>
          </div>
        </div>`;
    }
    return `
      <div class="v2-custom-panel">
        <div class="v2-card">
          <h3>${isKevin ? 'Ask Kevin — HQ Receptionist & Photo/Receipt Drop' : 'Ask Janine — HQ Receptionist & Photo/Receipt Drop'}</h3>
          <div class="v2-janine-log" id="v2-janine-log">
            ${v2.janineMessages.map(m => `<div class="v2-msg ${m.role}">${String(m.text).replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</div>`).join('')}
          </div>
          <div class="v2-janine-composer">
            <label class="hq-btn" title="Drop Event Photo or Expense Receipt" style="cursor:pointer;">
              📎
              <input type="file" accept="image/*" style="display:none;" onchange="window.magbV2HandleDropFile(this)" />
            </label>
            <input id="v2-janine-input" type="text" placeholder="${isKevin ? 'Ask Kevin or drop a photo/receipt...' : 'Ask Janine or drop a photo/receipt...'}"
              onkeydown="if(event.key==='Enter'){window.magbV2SendJanine();}" />
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;" onclick="window.magbV2SendJanine()">Send</button>
          </div>
          ${confirmHtml}
        </div>
      </div>`;
  }

  function renderSettingsPanel() {
    const role = getRoleInfo();
    const pushEnabled = (() => { try { return localStorage.getItem('magb_v2_push') === '1' && Notification.permission === 'granted'; } catch (_e) { return false; } })();
    const tiles = orderedTiles();
    const memberToggleKeys = [
      ['events','Events'], ['rsvp','RSVP'], ['photos','Photos'], ['dispatch','Dispatch'],
      ['janine','Ask Janine'], ['polls','Polls'], ['roster','Roster'], ['merch','Merch'],
      ['workshop','Workshop'], ['expenses','Expenses'], ['docs','Docs']
    ];
    return `
      <div class="v2-custom-panel">
        <div class="v2-card">
          <h3>5 Playable Skins</h3>
          <div class="skin-grid">
            ${SKINS.map(s => `
              <button type="button" class="skin-card ${v2.skin === s.id ? 'active' : ''}" onclick="window.magbV2SetSkin('${s.id}')">
                <strong style="font-size:12px;">${s.name}</strong><br/>
                <span style="font-size:10.5px;color:#94a3b8;">${s.badge}</span>
              </button>`).join('')}
          </div>
        </div>

        <div class="v2-card">
          <h3>Display, Alerts &amp; Push Notifications</h3>
          <div class="toggle-row">
            <span><strong>Backlit Alert Tiles</strong> <small style="color:#94a3b8;">(ON by default)</small></span>
            <button type="button" class="hq-btn" onclick="window.magbV2Toggle('backlitOn','magb_v2_backlit')">${v2.backlitOn ? 'ON' : 'OFF'}</button>
          </div>
          <div class="toggle-row">
            <span><strong>CRT Scanlines</strong> <small style="color:#94a3b8;">(ON by default)</small></span>
            <button type="button" class="hq-btn" onclick="window.magbV2Toggle('crtOn','magb_v2_crt')">${v2.crtOn ? 'ON' : 'OFF'}</button>
          </div>
          <div class="toggle-row">
            <span><strong>8-Bit Chiptune SFX</strong> <small style="color:#94a3b8;">(OFF by default)</small></span>
            <button type="button" class="hq-btn" onclick="window.magbV2Toggle('sfxOn','magb_v2_sfx')">${v2.sfxOn ? 'ON' : 'OFF'}</button>
          </div>
          <div class="toggle-row">
            <span><strong>Lock-Screen Push Alerts (FCM)</strong> <small style="color:#94a3b8;">(Tasks, Intakes &amp; Recruits)</small></span>
            <button type="button" class="hq-btn" onclick="window.magbV2TogglePush()">${pushEnabled ? 'ENABLED' : 'ENABLE PUSH'}</button>
          </div>
        </div>

        <div class="v2-card">
          <h3>Switchboard Layout Personalization</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <button type="button" class="hq-btn" onclick="window.magbV2StartJiggle()">✋ Enter Jiggle Mode</button>
            <button type="button" class="hq-btn" onclick="window.magbV2ResetLayout()">↺ Reset Default Layout</button>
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
                  <button type="button" class="hq-btn" onclick="window.magbV2MoveTile('${t.id}', -1)" ${i === 0 ? 'disabled' : ''}>▲</button>
                  <button type="button" class="hq-btn" onclick="window.magbV2MoveTile('${t.id}', 1)" ${i === tiles.length - 1 ? 'disabled' : ''}>▼</button>
                  <button type="button" class="hq-btn" onclick="window.magbV2ToggleTileVisibility('${t.id}')">${hidden ? 'HIDDEN' : 'SHOWN'}</button>
                </div>
              </div>`;
          }).join('')}
        </div>

        ${role.isAdmin ? `
        <div class="v2-card" style="border-color:var(--accent);">
          <h3>Admin Controls (david@maghostbusters.com)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;border-color:#000;" onclick="document.getElementById('btn-open-settings')?.click()">⚙ Backend Admin Settings (API Keys / Sync / Triggers)</button>
            <button type="button" class="hq-btn" onclick="window.magbV2RunAddToIntake()">📥 Sync Add-to-Intake Gmail Now</button>
          </div>
          <div style="font-size:11.5px;color:#cbd5e1;margin-bottom:8px;"><strong>Global Member Hub Tile Toggles</strong> (Treasury &amp; Admin Settings are permanently hard-locked out):</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-bottom:10px;">
            ${memberToggleKeys.map(([k, lbl]) => `
              <label style="display:flex;align-items:center;gap:6px;padding:6px 8px;background:rgba(0,0,0,0.3);border:1px solid var(--border-soft);font-size:11.5px;cursor:pointer;">
                <input type="checkbox" ${v2.memberTileToggles[k] !== false ? 'checked' : ''} onchange="window.magbV2SetMemberToggle('${k}', this.checked)" />
                <span>${lbl}</span>
              </label>`).join('')}
          </div>
          <button type="button" class="hq-btn" onclick="window.magbV2SaveMemberToggles()">💾 Save Member Hub Tile Toggles</button>
        </div>` : ''}
      </div>`;
  }

  function renderV2() {
    const mount = document.getElementById('v2-switchboard-mount');
    if (!mount) return;
    applyBodyClasses();
    const role = getRoleInfo();
    const counts = getLiveCounts();

    if (!v2.activeTile) {
      const tiles = orderedTiles().filter(t => (!t.treasurerOnly || role.isTreasurer) && !v2.hiddenTiles.includes(t.id));
      const field = tiles.filter(t => t.bank === 'field');
      const firehouse = tiles.filter(t => t.bank === 'firehouse');
      const command = tiles.filter(t => t.bank === 'command');

      const alertHeadline = counts.roster > 0
        ? `${counts.roster} pending recruit${counts.roster > 1 ? 's' : ''} &amp; ${counts.events} intake${counts.events === 1 ? '' : 's'} waiting.`
        : (counts.dispatch > 0 ? `${counts.dispatch} active dispatch alert${counts.dispatch > 1 ? 's' : ''} / task${counts.dispatch > 1 ? 's' : ''}.`
          : 'All Firehouse systems nominal — magb-suite live.');

      mount.innerHTML = `
        ${renderBannerHtml()}
        ${v2.jiggleMode ? `
          <div class="tool-topbar" style="justify-content:space-between;">
            <span class="role-badge">EDIT MODE — Tap − to hide tiles</span>
            <button type="button" class="hq-btn" style="background:var(--accent);color:#05060a;" onclick="window.magbV2StopJiggle()">✓ Done</button>
          </div>` : ''}
        <div class="dispatch-banner" onclick="window.magbV2OpenTile('dispatch')">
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
          ${command.length ? `
          <div class="bank bank-command">
            <div class="bank-label"><span>${v2.skin === 'sumerian' ? 'High Altar' : 'Command'}</span><span>${command.length} tiles</span></div>
            <div class="bank-grid command">${command.map(t => renderSwitchKey(t, counts)).join('')}</div>
          </div>` : ''}
        </div>
        <div class="home-footer-box">
          <div class="home-footer-controls">
            <span class="role-badge">${role.isAdmin ? '👑 ' : ''}${role.label}${role.email ? ' • ' + role.email : ''}</span>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="hq-btn" onclick="window.magbV2OpenTile('settings')">⚙ Customize</button>
              <button type="button" class="hq-btn" onclick="document.getElementById('btn-header-guide')?.click()">📖 Manual</button>
              <button type="button" class="hq-btn" onclick="document.getElementById('btn-exec-signout-header')?.click()">Sign Out</button>
              <span class="chip ok">magb-suite • LIVE</span>
            </div>
          </div>
          <div class="home-footer-meta">
            <span>MAGB Executive Portal v2.0.0 • 5 Skins • Native Pixel Scaling</span>
            <span>501(c)(3) Nonprofit</span>
          </div>
        </div>
      `;
      return;
    }

    const t = DEFAULT_TILES.find(x => x.id === v2.activeTile) || DEFAULT_TILES[0];
    const subnavHtml = t.subtabs.length ? `
      <div class="subnav" data-count="${t.subtabs.length}">
        ${t.subtabs.map((lbl, i) => `
          <button type="button" class="subtab ${v2.activeSubTab === i ? 'active' : ''}" onclick="window.magbV2SelectSubTab(${i})">
            <img src="${subnavIconSrc(t.id, i)}" alt="" />${lbl}
          </button>`).join('')}
      </div>` : '';

    let customBody = '';
    if (t.id === 'janine') customBody = renderJaninePanel();
    else if (t.id === 'settings') customBody = renderSettingsPanel();
    else if (t.id === 'roster' && v2.activeSubTab === 1) customBody = renderPendingRecruitsPanel();

    mount.innerHTML = `
      <div class="tool-topbar">
        <button type="button" class="hq-btn" onclick="window.magbV2GoHome()">← HQ</button>
        <div style="font-weight:900;font-size:14px;text-transform:uppercase;letter-spacing:0.08em;">${tileLabel(t)}</div>
        <span class="role-badge">${role.label}</span>
      </div>
      ${subnavHtml}
      ${customBody}
    `;
  }

  function routeUnderlyingLivePanel(tileId, subIdx) {
    if (tileId === 'janine' || tileId === 'settings') return;
    if (tileId === 'roster' && subIdx === 1) return; // native Pending Recruits panel
    try {
      if (tileId === 'events' || tileId === 'rsvp' || tileId === 'photos') {
        if (typeof switchTab === 'function') switchTab('events');
        if (tileId === 'events' && subIdx === 1 && typeof switchEventSubTab === 'function') switchEventSubTab('intake');
        else if (typeof switchEventSubTab === 'function') switchEventSubTab('official');
      } else if (tileId === 'dispatch') {
        if (typeof switchTab === 'function') switchTab(subIdx === 1 ? 'tasks' : 'announcements');
      } else if (tileId === 'polls') {
        if (typeof switchTab === 'function') switchTab('polls');
      } else if (tileId === 'roster') {
        if (typeof switchTab === 'function') switchTab('members');
      } else if (tileId === 'merch') {
        if (typeof switchTab === 'function') switchTab('inventory');
        if (typeof switchInventorySubTab === 'function') {
          switchInventorySubTab(subIdx === 1 ? 'raffles' : (subIdx === 2 ? 'storage' : 'merch'));
        }
      } else if (tileId === 'workshop') {
        if (typeof switchTab === 'function') switchTab('setsprojects');
        if (typeof switchSetsProjectsSubTab === 'function') {
          switchSetsProjectsSubTab(subIdx === 1 ? 'projects' : 'props');
        }
      } else if (tileId === 'expenses') {
        if (typeof switchTab === 'function') switchTab('finance');
        if (typeof switchFinanceSubTab === 'function') switchFinanceSubTab('expenses');
      } else if (tileId === 'treasury') {
        if (typeof switchTab === 'function') switchTab('finance');
        if (typeof switchFinanceSubTab === 'function') switchFinanceSubTab('treasury');
      } else if (tileId === 'docs') {
        if (typeof switchTab === 'function') switchTab('docs');
      } else if (tileId === 'signoff') {
        if (typeof switchTab === 'function') switchTab('approvals');
      }
    } catch (err) {
      console.warn('v2 routeUnderlyingLivePanel:', err);
    }
  }

  // --- Public Window Handlers ---
  let holdTimer = null;
  window.magbV2StartHold = () => {
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      v2.jiggleMode = true;
      if (typeof showToast === 'function') showToast('Edit Mode ON — tap − to hide or Done');
      renderV2();
    }, 550);
  };
  window.magbV2CancelHold = () => clearTimeout(holdTimer);
  window.magbV2StartJiggle = () => { v2.activeTile = null; v2.jiggleMode = true; renderV2(); };
  window.magbV2StopJiggle = () => { v2.jiggleMode = false; renderV2(); };

  window.magbV2TileClick = (id) => {
    if (v2.jiggleMode) return;
    window.magbV2OpenTile(id, 0);
  };

  window.magbV2OpenTile = (id, subIdx) => {
    playSfx('open');
    v2.activeTile = id;
    v2.activeSubTab = Number(subIdx) || 0;
    routeUnderlyingLivePanel(id, v2.activeSubTab);
    renderV2();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  window.magbV2GoHome = () => {
    playSfx('back');
    v2.activeTile = null;
    v2.activeSubTab = 0;
    renderV2();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  window.magbV2SelectSubTab = (idx) => {
    playSfx('tab');
    v2.activeSubTab = idx;
    routeUnderlyingLivePanel(v2.activeTile, idx);
    renderV2();
  };

  window.magbV2SetSkin = (skinId) => {
    if (!SKINS.some(s => s.id === skinId)) return;
    v2.skin = skinId;
    try { localStorage.setItem('magb_v2_skin', skinId); } catch (_e) {}
    playSfx('open');
    renderV2();
  };

  window.magbV2Toggle = (prop, storageKey) => {
    v2[prop] = !v2[prop];
    try { localStorage.setItem(storageKey, v2[prop] ? '1' : '0'); } catch (_e) {}
    playSfx('tab');
    renderV2();
  };

  window.magbV2TogglePush = async () => {
    const isOn = (() => { try { return localStorage.getItem('magb_v2_push') === '1' && Notification.permission === 'granted'; } catch (_e) { return false; } })();
    if (isOn) {
      await window.magbDisablePushNotifications();
      if (typeof showToast === 'function') showToast('Lock-screen push notifications disabled.');
    } else {
      const res = await window.magbEnablePushNotifications();
      if (typeof showToast === 'function') showToast(res.ok ? 'Lock-screen push alerts enabled!' : (res.error || 'Could not enable push'), !res.ok);
    }
    renderV2();
  };

  window.magbV2HideTile = (id) => {
    if (!v2.hiddenTiles.includes(id)) v2.hiddenTiles.push(id);
    try { localStorage.setItem('magb_v2_hidden_tiles', JSON.stringify(v2.hiddenTiles)); } catch (_e) {}
    renderV2();
  };

  window.magbV2ToggleTileVisibility = (id) => {
    const idx = v2.hiddenTiles.indexOf(id);
    if (idx >= 0) v2.hiddenTiles.splice(idx, 1);
    else v2.hiddenTiles.push(id);
    try { localStorage.setItem('magb_v2_hidden_tiles', JSON.stringify(v2.hiddenTiles)); } catch (_e) {}
    renderV2();
  };

  window.magbV2MoveTile = (id, dir) => {
    const arr = orderedTiles().map(t => t.id);
    const i = arr.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    v2.tileOrder = arr;
    try { localStorage.setItem('magb_v2_tile_order', JSON.stringify(arr)); } catch (_e) {}
    renderV2();
  };

  window.magbV2ResetLayout = () => {
    v2.tileOrder = DEFAULT_TILES.map(t => t.id);
    v2.hiddenTiles = [];
    try {
      localStorage.removeItem('magb_v2_tile_order');
      localStorage.removeItem('magb_v2_hidden_tiles');
    } catch (_e) {}
    if (typeof showToast === 'function') showToast('Switchboard layout reset to default.');
    renderV2();
  };

  window.magbV2ApproveRecruit = async (rowIndex, memberId, fullName) => {
    try {
      if (typeof postSheetAction === 'function') {
        const res = await postSheetAction({ action: 'approvePendingRecruit', rowIndex, memberId, fullName });
        if (res && res.ok) {
          if (window.state && Array.isArray(window.state.members)) {
            const m = window.state.members.find(x => (memberId && x['Member ID'] === memberId) || x._row === rowIndex);
            if (m) m.Status = 'Rookie';
          }
          if (typeof showToast === 'function') showToast(`Approved ${fullName} as Rookie!`);
          renderV2();
          return;
        }
      }
      if (typeof showToast === 'function') showToast('Could not approve recruit — check sync connection.', true);
    } catch (e) {
      if (typeof showToast === 'function') showToast('Approve error: ' + e.message, true);
    }
  };

  window.magbV2SetMemberToggle = (k, val) => { v2.memberTileToggles[k] = !!val; };
  window.magbV2SaveMemberToggles = async () => {
    if (typeof postSheetAction !== 'function') return;
    const res = await postSheetAction({ action: 'saveMemberTileConfig', toggles: v2.memberTileToggles });
    if (typeof showToast === 'function') showToast(res && res.ok ? 'Saved Member Hub tile toggles!' : 'Failed to save toggles', !(res && res.ok));
  };

  window.magbV2RunAddToIntake = async () => {
    if (typeof postSheetAction !== 'function') return;
    if (typeof showToast === 'function') showToast('Checking Gmail Add-to-Intake label...');
    const res = await postSheetAction({ action: 'syncAddToIntake' });
    if (typeof showToast === 'function') showToast(res && res.ok ? `Synced Add-to-Intake (${res.added || 0} new).` : 'Add-to-Intake sync failed.', !(res && res.ok));
  };

  // --- Ask Janine + Quota-Safe Photo & Receipt Drop ---
  window.magbV2HandleDropFile = (input) => {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const promptVal = (document.getElementById('v2-janine-input')?.value || '').toLowerCase();
      const looksLikeReceipt = /receipt|expense|cost|\$|bought|paid|reimburs/.test(promptVal) || /receipt|invoice/.test(file.name.toLowerCase());
      const events = Array.isArray((window.state || {}).events) ? window.state.events : [];
      // Local text match against upcoming/recent events (zero AI tokens used!)
      let matched = events[0] ? String(events[0]['Event Name'] || events[0].title || 'General') : 'General';
      if (promptVal) {
        const hit = events.find(e => {
          const n = String(e['Event Name'] || e.title || '').toLowerCase();
          return n && promptVal.split(/\s+/).some(w => w.length > 3 && n.includes(w));
        });
        if (hit) matched = String(hit['Event Name'] || hit.title);
      }
      v2.pendingDrop = { file, dataUrl: reader.result, mode: looksLikeReceipt ? 'receipt' : 'photo', targetEvent: matched, busy: false };
      renderV2();
    };
    reader.readAsDataURL(file);
  };
  window.magbV2SetDropMode = (mode) => { if (v2.pendingDrop) { v2.pendingDrop.mode = mode; renderV2(); } };
  window.magbV2SetDropEvent = (ev) => { if (v2.pendingDrop) v2.pendingDrop.targetEvent = ev; };
  window.magbV2CancelDrop = () => { v2.pendingDrop = null; renderV2(); };

  window.magbV2ConfirmDrop = async () => {
    if (!v2.pendingDrop || v2.pendingDrop.busy) return;
    v2.pendingDrop.busy = true;
    renderV2();
    try {
      const drop = v2.pendingDrop;
      const base64 = String(drop.dataUrl || '').split(',')[1] || '';
      if (drop.mode === 'photo') {
        const ev = ((window.state || {}).events || []).find(e => String(e['Event Name'] || e.title) === drop.targetEvent) || {};
        const res = await postSheetAction({
          action: 'uploadEventPhoto',
          eventName: drop.targetEvent,
          eventDate: String(ev['Event Date'] || ev.date || new Date().toISOString().slice(0, 10)),
          fileName: drop.file.name || ('photo_' + Date.now() + '.jpg'),
          mimeType: drop.file.type || 'image/jpeg',
          base64Data: base64
        });
        v2.janineMessages.push({
          role: 'bot',
          text: res && res.ok ? `Uploaded "${drop.file.name}" straight to Event Photos → ${drop.targetEvent} (zero Gemini quota used!).` : 'Upload failed — check your connection and try again.'
        });
      } else {
        const res = await postSheetAction({
          action: 'scanReceiptWithGemini',
          mimeType: drop.file.type || 'image/jpeg',
          base64Data: base64
        });
        const p = (res && (res.parsed || res.data)) || {};
        v2.janineMessages.push({
          role: 'bot',
          text: res && res.ok
            ? `Receipt scanned! Vendor: ${p.vendor || p.Vendor || 'Unknown'} • Total: $${p.amount || p.Amount || '0.00'} • Date: ${p.date || p.Date || 'Today'}. Open the Expenses tile to finalize or attach.`
            : 'Could not read that receipt — try a clearer photo or open Expenses directly.'
        });
      }
    } catch (err) {
      v2.janineMessages.push({ role: 'bot', text: 'Drop error: ' + err.message });
    }
    v2.pendingDrop = null;
    renderV2();
  };

  window.magbV2SendJanine = async () => {
    const inp = document.getElementById('v2-janine-input');
    const q = (inp && inp.value || '').trim();
    if (!q) return;
    inp.value = '';
    v2.janineMessages.push({ role: 'user', text: q });
    renderV2();
    try {
      const st = window.state || {};
      const counts = getLiveCounts();
      const nextEvents = (st.events || []).slice(0, 8).map(e => `${e['Start Date'] || e['Event Date'] || ''} ${e['Event Name'] || ''}`).join('; ');
      const invSummary = (st.inventory || []).slice(0, 60).map(item => {
        const name = item['Item Name'] || item['Name'] || item['Item'] || '';
        const qty = item['Quantity'] !== undefined ? item['Quantity'] : (item['Qty'] !== undefined ? item['Qty'] : '');
        const loc = item['Storage Location'] || item['Location'] || '';
        return name ? `${name}: qty ${qty}${loc ? ' (' + loc + ')' : ''}` : '';
      }).filter(Boolean).join('; ');
      const raffleSummary = (st.raffles || []).slice(0, 25).map(r => `${r['Item Name'] || r['Item'] || ''}: qty ${r['Quantity'] ?? r['Qty'] ?? ''}`).filter(Boolean).join('; ');
      const projSummary = (st.projects || []).slice(0, 15).map(p => `${p['Task'] || p['Project'] || ''} [${p['Status'] || ''}]`).filter(Boolean).join('; ');
      const ctx = [
        `Upcoming events: ${nextEvents || 'None listed'}`,
        `Open tasks: ${counts.dispatch}, Pending intakes: ${counts.events}, Pending recruits: ${counts.roster}`,
        invSummary ? `Merch Inventory: ${invSummary}` : '',
        raffleSummary ? `Raffles: ${raffleSummary}` : '',
        projSummary ? `Workshop Projects: ${projSummary}` : ''
      ].filter(Boolean).join('\n');
      const res = await postSheetAction({
        action: 'askJanine',
        prompt: q,
        persona: v2.skin === 'atc' ? 'kevin' : 'janine',
        contextSummary: ctx
      });
      const rawReply = res && res.reply;
      const replyText = typeof rawReply === 'string'
        ? rawReply
        : (rawReply && (rawReply.text || rawReply.message)) || (res && (res.text || res.message)) || 'Janine is on break — check your Gemini API key in Admin Settings.';
      v2.janineMessages.push({ role: 'bot', text: replyText });
    } catch (err) {
      v2.janineMessages.push({ role: 'bot', text: 'Connection hiccup: ' + err.message });
    }
    renderV2();
    const log = document.getElementById('v2-janine-log');
    if (log) log.scrollTop = log.scrollHeight;
  };

  // --- Deep-link from FCM push notification click ---
  function handleDeepLink() {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('v2tab');
      if (tab === 'tasks') window.magbV2OpenTile('dispatch', 1);
      else if (tab && DEFAULT_TILES.some(t => t.id === tab)) window.magbV2OpenTile(tab, 0);
    } catch (_e) {}
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (ev) => {
        if (ev.data && ev.data.type === 'MAGB_OPEN_TAB') {
          if (ev.data.tab === 'tasks') window.magbV2OpenTile('dispatch', 1);
          else window.magbV2OpenTile(ev.data.tab || 'dispatch', 0);
        }
      });
    }
  }

  // --- Boot & Hook Live Refresh ---
  window.renderMagbSwitchboardV2 = renderV2;
  document.addEventListener('DOMContentLoaded', () => {
    renderV2();
    handleDeepLink();
    // Refresh badges whenever live data refreshes
    if (typeof window.render === 'function' && !window._magbV2RenderWrapped) {
      window._magbV2RenderWrapped = true;
      const origRender = window.render;
      window.render = function wrappedRender() {
        const r = origRender.apply(this, arguments);
        try { if (!v2.activeTile) renderV2(); else getLiveCounts(); } catch (_e) {}
        return r;
      };
    }
  });
})();
