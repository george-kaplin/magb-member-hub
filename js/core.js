    const APP_VERSION = 'v2.0.0';
    const CURRENT_YEAR = String(new Date().getFullYear());
    document.querySelectorAll('.footer-current-year').forEach((el) => { el.textContent = CURRENT_YEAR; });
    const NEXT_YEAR = String(new Date().getFullYear() + 1);
    const TODAY_ISO = (() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })();
    function normIsoDate(v) {
      const s = String(v || '').trim();
      if (!s) return '';
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
      const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : s;
    }
    const EXEC_STORAGE_KEY = 'magb_exec_state_v1';
    const EXEC_SYNC_URL = 'https://script.google.com/macros/s/AKfycbwK9r63YkPt5lGJWVgtAIxnoH011s9M-i_LpibHebVXPCTiooyJImT-cJZ_MxPSrXj_Hg/exec';
    const EXEC_SYNC_KEY = 'magb_exec_sync_url_v1';

    const INITIAL_DOCS = [];
    const DOC_HEADERS = ["Category", "Title", "Audience", "URL", "Notes", "Share with Members"];
    const PROPS_SEED = {"headers":["Equipment / Prop Name","Category","Primary Handler","Storage Location","Operational Condition","Notes & Specifications","Prop ID","Photo"],"props":[]};
    const PROJ_SEED = {"projects":[],"priorities":["I had a dream...","I'm working here!","It's on the list","TOP PRIORITY","Yay, Complete!"],"statuses":["Completed","In progress","Not started","On hold","Ongoing","Researching"],"helpOpts":["No, Thank you","Yes, Help!"]};
    const PROJ_HEADERS = ["Priority", "Task", "Description", "Status", "Location", "Owner", "Volunteers", "Help Wanted", "Help Details", "Due Date", "Projected Launch", "Notes", "Support Files", "Expected Cost", "Allocated Budget", "Funding Decision"];
    const TREASURY_SEED = {"headers":{"deposits":["Deposit ID","Date","Event Name","Bank","Year","Amount","Notes"],"disbursements":["Disbursement ID","Date","Charity Recipient","Associated Event","Disbursement Method","Amount","Notes","Check Number"],"charities":["Charity Name","Legal Status","Primary Contact","Contact Email","Website","Location","Default Disbursement Method","Notes","SONY Approved"]},"deposits":[],"disbursements":[],"charities":[]};
    const DEFAULT_DROPDOWNS = {"eventStatuses": ["Booked", "Tentative", "Completed", "Cancelled", "In Progress", "Postponed"], "eventTypes": ["Comic Con & Expo", "Parade & Festival", "Haunt & Appearance", "Brewery Event", "Private Appearance", "Photoshoot", "Community Event", "Fundraiser"], "years": ["2025", "2026", "2027"], "donationMethods": ["Cash", "Zeffy", "Appearance Fee", "Benevity / Corporate Match", "Website Donation", "Fundraiser", "Etsy Merch / Payout", "PayPal / Zelle", "Physical Check"], "donationDesignations": ["General Fund", "Charity / Disbursement", "Equipment & Props", "Event Appearance"], "yesNo": ["Yes", "No"], "itemCategories": ["Pins & Badges", "Stickers & Prints", "Patches", "Collectibles", "Raffles & Tickets", "Raw Ingredients", "Interactive Samples", "Chemical Agents", "Packaging", "Kits", "Props & Set Pieces", "Plush & Toys", "Prop Replicas", "Apparel", "Art Prints", "Charity Swag", "Displays & Signage", "Additives", "Art & Prints", "Booth & Logistics", "Booth Graphics", "Interactive Booth Display", "Prop Maintenance & Supplies", "Props", "Signage", "Stage Backdrops", "Supplies", "Tickets"], "inventoryTypes": ["Merchandise", "Slime Lab"], "ticketTiers": ["Standard ($5)", "Wingspan ($25)"], "raffleStatuses": ["Out of Stock", "Ready"], "expenseCategories": ["Slime Lab Materials", "Project / Prop Build", "Show Food & Parking", "Merchandise Purchase", "Booth & Logistics", "Booth Graphics", "Software & Web", "Supplies", "Other"], "paymentMethods": ["Cash", "Rockland Trust Debit Card", "Rockland Trust Check", "Reimbursement", "ACH / Bank Transfer", "Credit Card", "None"], "memberStatuses": ["Active", "Applicant", "Rookie", "Trial Period", "Inactive", "Disgraced"], "memberships": ["Executive", "Member", "Family", "Friends"], "operationalRoles": ["CTO", "Member", "Event Coordinator", "Executive", "Family Member", "Friend of MAGB", "President / Treasurer / Prop Master"], "states": ["CT", "MA", "ME", "NH", "RI", "VT"], "docCategories": ["Agenda & Operations", "Financial", "Executive Responsibilities", "Procedural Documents", "Other"], "intakeStages": ["Wish List", "New Request", "Gathering Details", "Availability Check", "Contract / Invoice", "Ready to Book", "Promoted", "Declined"], "fundingDecisions": ["Approved / Pursue", "Under Review", "On Hold / Back Burner", "Funded / Complete"]};
    const INITIAL_DATA = {"headers":{"events":["Event ID","Event Name","Start Date","Status","Year","Cashbox","Starting Cash","Cash Collected","Total Cash","Digital Donations","Appearance Fee","Lead Coordinator","Co-Coordinator","Event Type","Charity","Location","Notes","Appearance Paid?","End Date","Venue","Event Contact Name","Checklist","Street Address","City","State","Event Contact Phone","Event Contact Email","Additional Information","Event Group"],"inventory":["Item SKU","Item Name","Category","Inventory Type","Quantity in Stock","Unit Cost","Retail Price","Storage Location","Status & Notes","Inventory Value","Stock Status","Photo","Vendor / Store","Reorder URL"],"raffles":["Item Name","Category","Donor","Estimated Value","Ticket Tier","Quantity","Storage Location","Target Show","Status","Notes","Raffle ID","Photo"],"expenses":["Expense ID","Expense Date","Category","Vendor / Payee","Purpose / Event Description","Amount","Payment Method","Receipt & Reference","Photo"],"members":["Member ID","Full Name","Operational Role","Status","Membership","Email Address","Phone Number","Street Address","Town / City","State","Zip Code","Equipment & Pack","Patch Achievement","Year Joined","Notes & Specialization","Discord Name","Active RSVPs","Patch Name","Relationship","Sponsoring Member","Onboarding","Dues Paid","Secondary Email"]},"events":[],"inventory":[],"raffles":[],"expenses":[],"members":[],"locations":["Central HQ / Prop Storage","Jeff Etsy Store","Josh House","Brie House","Bluestreak's House","Jeff's House"],"rsvps":{}};

    const INITIAL_FEEDBACK = [
      { id: "FBK-03", event: "Rhode Island Comic Con", type: "Comment", text: "We need to address staffing. We have too many people at the event and it blocked access to the booth. Need to either get a larger booth space or limit staff to 15 per day", author: "David Silva" },
      { id: "FBK-04", event: "Rhode Island Comic Con", type: "Improvement", text: "New sound system is great for getting people active. Early parking was easy. Discuss priority sightlines - Merch vs slime vs photo ops?", author: "Dave Fagerstrom" }
    ];
    let state = loadState();
    if (!Array.isArray(state.feedback)) state.feedback = INITIAL_FEEDBACK.slice();
    if (!state.headers.baskets) state.headers.baskets = ["Package ID", "Package Name", "Included Items", "Estimated Value", "Ticket Tier", "Quantity", "Storage Location", "Target Show", "Status"];
    if (!state.headers.polls) state.headers.polls = ["Poll ID", "Question", "Poll Type", "Allow Custom", "Share with Members", "Options", "Status", "Created Date", "Yea", "Nay", "Notes"];
      if (!Array.isArray(state.polls)) state.polls = [];
      if (!Array.isArray(state.tasks)) state.tasks = [];
      if (!state.headers.donations) state.headers.donations = ["Donation ID", "Donation Date", "Donor Name", "Associated Event", "Amount", "Donation Method", "Designation", "Notes"];
    if (!Array.isArray(state.donations)) state.donations = [{ _row: 2, "Donation ID": "DON-001", "Donation Date": "2026-08-08", "Donor Name": "Anonymous", "Associated Event": "Fan Expo Boston", "Amount": "25.00", "Donation Method": "Cash", "Designation": "Project Purple", "Notes": "Booth cash box donation" }];
    if (!state.headers.auctions) state.headers.auctions = ["Auction ID", "Item Name", "Category", "Donor", "Estimated Value", "Starting Bid", "Current / Winning Bid", "Winning Bidder", "Quantity", "Storage Location", "Target Show", "Status", "Notes", "Photo"];
    if (!Array.isArray(state.baskets)) state.baskets = [{ _row: 2, "Package ID": "PKG-01", "Package Name": "Ghostbusters Deluxe Fan Basket", "Included Items": "Stay Puft Marshmallow Giant Plush (24\"):1|Funko POP Movies: Ghostbusters Afterlife - Lucky, Multicolor, Standard, (48024):1", "Estimated Value": "150.00", "Ticket Tier": "Wingspan ($25)", "Quantity": "1", "Storage Location": "Central HQ / Prop Storage", "Target Show": "Rhode Island Comic Con", "Status": "Ready" }];
    if (!Array.isArray(state.auctions)) state.auctions = [{ _row: 2, "Auction ID": "AUC-04", "Item Name": "Slimer Painting", "Category": "Art & Prints", "Donor": "Stephanie Smith", "Estimated Value": "0.00", "Starting Bid": "0.00", "Current / Winning Bid": "0.00", "Winning Bidder": "Pending Event", "Quantity": "1", "Storage Location": "Central HQ / Prop Storage", "Target Show": "Rhode Island Comic Con", "Status": "Active", "Notes": "", "Photo": "" }];
    let syncUrl = EXEC_SYNC_URL;
    if (!syncUrl) {
      try { syncUrl = localStorage.getItem(EXEC_SYNC_KEY) || ''; } catch (e) {}
    }

    const ROLE_PERMISSIONS = {
      treasurer: { label: 'Treasurer (Full Access)', tabs: ['events', 'members', 'inventory', 'setsprojects', 'finance', 'docs'] },
      exec:      { label: 'Executive (No Finance)', tabs: ['events', 'members', 'inventory', 'setsprojects', 'docs'] }
    };
    let currentRole = 'exec';
    const ADMIN_EMAILS_UI = ['david@maghostbusters.com'];
    let isAppAdmin = false;
    let serverRole = null;

    function applyRolePermissions() {
      applyExecRolePermissions();
    }

    let currentTab = 'events';
    let eventFilter = 'upcoming';
    let eventYear = String(new Date().getFullYear());
    let modalCtx = null;
    let splitCtx = null;
    let pendingDelete = null;

    function loadState() {
      let base = JSON.parse(JSON.stringify(INITIAL_DATA));
      base.verifiedBank = null;
      try {
        localStorage.removeItem(EXEC_STORAGE_KEY);
        localStorage.removeItem('magb_verified_bank_v1');
      } catch (e) {}
      if (!base.dropdowns) base.dropdowns = JSON.parse(JSON.stringify(DEFAULT_DROPDOWNS));
      if (!base.docs) base.docs = JSON.parse(JSON.stringify(INITIAL_DOCS));
      base.headers.docs = [...DOC_HEADERS];
      if (!base.docs.some((d) => (d['Title'] || d.title) === 'Member App Rules & Guidelines')) {
        base.docs.push({ Category: 'Procedural Documents', Title: 'Member App Rules & Guidelines', Audience: 'All Members', URL: 'https://docs.google.com/document/d/1XKzwYM_4BeJpKkn3Ymv24HH2oCUx9VeJGjZLJY8VRN4/edit?usp=drivesdk', Notes: 'Short honor-system rules, how to update/cancel RSVPs, post-show feedback guidelines, and tab-by-tab guide for the Member App.', 'Share with Members': 'True' });
      }
      base.docs = (base.docs || []).map((d) => {
        const title = d['Title'] || d.title || '';
        const shared = d['Share with Members'] ?? d.shareWithMembers ?? (title === 'Uniform Guidelines' ? 'True' : 'False');
        return { ...d, 'Share with Members': shared };
      });
      if (!base.deposits) base.deposits = JSON.parse(JSON.stringify(TREASURY_SEED.deposits));
      if (!base.disbursements) base.disbursements = JSON.parse(JSON.stringify(TREASURY_SEED.disbursements));
      if (!base.charities) base.charities = JSON.parse(JSON.stringify(TREASURY_SEED.charities));
      base.charities = (base.charities || []).filter((c) => (c['Charity Name'] || '').trim() !== '');
      if (!base.headers.deposits) base.headers.deposits = [...TREASURY_SEED.headers.deposits];
      if (!base.headers.disbursements) base.headers.disbursements = [...TREASURY_SEED.headers.disbursements];
      if (!base.headers.charities) base.headers.charities = [...TREASURY_SEED.headers.charities];
      if (!base.projects) base.projects = JSON.parse(JSON.stringify(PROJ_SEED.projects));
      if (!base.headers.projects) base.headers.projects = [...PROJ_HEADERS];
      if (!base.props) base.props = JSON.parse(JSON.stringify(PROPS_SEED.props));
      if (!base.headers.props) base.headers.props = [...PROPS_SEED.headers];
      ['Street Address', 'City', 'State', 'Event Contact Phone', 'Event Contact Email', 'Checklist', 'Additional Information', 'Event Group'].forEach((c) => {
        if (!base.headers.events.includes(c)) base.headers.events.push(c);
      });
      ['inventory', 'raffles', 'baskets', 'auctions', 'props', 'expenses', 'disbursements', 'deposits', 'donations'].forEach((b) => {
        if (base.headers[b] && !base.headers[b].includes('Photo')) base.headers[b].push('Photo');
      });
      if (!Array.isArray(base.intake)) base.intake = [];
      if (!Array.isArray(base.dues)) base.dues = [];
      if (!Array.isArray(base.vendors)) base.vendors = [];
      if (!base.headers.vendors) base.headers.vendors = ["Vendor ID", "Vendor / Store Name", "Category", "Website / Reorder URL", "Items Ordered", "Lead Time / MOQ", "Account & Reorder Notes"];
      if (!base.headers.dues) base.headers.dues = ['Dues ID', 'Payment Date', 'Member Name', 'Payer Email', 'Amount', 'Payment Method', 'Dues Year', 'Zeffy Payment ID', 'Match Status', 'Notes'];
      if (!Array.isArray(base.invoices)) base.invoices = [];
      if (!base.headers.invoices) base.headers.invoices = ['Invoice ID', 'Invoice Date', 'Due Date', 'Linked Event', 'Client / Bill To', 'Client Email', 'Client Phone', 'Summary / Line Items', 'Amount', 'Status', 'Doc URL', 'Notes'];
      if (base.headers.members && !base.headers.members.includes('Dues Paid')) base.headers.members.push('Dues Paid');
      if (!base.headers.intake) base.headers.intake = ['Intake ID', 'Event Name', 'Event Date Start', 'Event Date End', 'Organizer / Contact', 'Contact Email', 'Contact Phone', 'Location / Venue', 'Event Type', 'Estimated Fee / Donation', 'Lead Coordinator', 'Stage', 'Approval Checklist', 'Notes', 'Target Event ID'];
      if (base.headers.members && !base.headers.members.includes('Onboarding')) base.headers.members.push('Onboarding');
      ['Expected Cost', 'Allocated Budget', 'Funding Decision'].forEach((c) => {
        if (base.headers.projects && !base.headers.projects.includes(c)) base.headers.projects.push(c);
      });
      return base;
    }


    // === OFFLINE SNAPSHOT & QUEUE STORAGE (IndexedDB) ===
    const MAGB_IDB_NAME = 'magb_offline_db_v1';
    function magbIdbOp(mode, fn) {
      return new Promise((resolve) => {
        if (typeof indexedDB === 'undefined') { resolve(null); return; }
        try {
          const req = indexedDB.open(MAGB_IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
          };
          req.onsuccess = () => {
            try {
              const db = req.result;
              const tx = db.transaction('kv', mode);
              const store = tx.objectStore('kv');
              fn(store, resolve, tx);
            } catch (e) { resolve(null); }
          };
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    }
    function magbIdbGet(key) {
      return magbIdbOp('readonly', (store, resolve) => {
        const r = store.get(key);
        r.onsuccess = () => resolve(r.result ?? null);
        r.onerror = () => resolve(null);
      });
    }
    function magbIdbSet(key, val) {
      return magbIdbOp('readwrite', (store, resolve, tx) => {
        store.put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    }
    function magbIdbDel(key) {
      return magbIdbOp('readwrite', (store, resolve, tx) => {
        store.delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    }

    function saveState() {
      // Security: keep operational & financial data strictly in active tab memory (never persisted to localStorage).
    }


    let sfxEnabled = true;
    let audioCtx = null;
    function getAudioCtx() {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    // Theme-aware UI click / nav blip:
    // Default = Retro 8-bit NES square chirp | Nostromo = MU-TH-UR 6000 / Esper telemetry double-pip
    function play8BitBeep(freq = 660, dur = 0.08) {
      if (!sfxEnabled) return;
      try {
        const ctx = getAudioCtx();
        const t = ctx.currentTime;
        if (document.body.classList.contains('nostromo-mode')) {
          [2100, 1580].forEach((f, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t + idx * 0.032);
            gain.gain.setValueAtTime(0.03, t + idx * 0.032);
            gain.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.032 + 0.045);
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(t + idx * 0.032); osc.stop(t + idx * 0.032 + 0.05);
          });
          return;
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.setValueAtTime(freq * 1.5, t + dur * 0.45);
        gain.gain.setValueAtTime(0.045, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.01);
      } catch (e) {}
    }

    // Tab switch / scan cue:
    // Default = 8-bit PKE meter 3-note warble | Nostromo = Aliens M314 Motion Tracker sonar ping
    function playPkeChirp() {
      if (!sfxEnabled) return;
      try {
        const ctx = getAudioCtx();
        const t = ctx.currentTime;
        if (document.body.classList.contains('nostromo-mode')) {
          [{ f: 1860, off: 0, amp: 0.05, d: 0.16 }, { f: 930, off: 0.09, amp: 0.025, d: 0.14 }].forEach((n) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(n.f, t + n.off);
            osc.frequency.exponentialRampToValueAtTime(n.f * 0.94, t + n.off + n.d);
            gain.gain.setValueAtTime(n.amp, t + n.off);
            gain.gain.exponentialRampToValueAtTime(0.0008, t + n.off + n.d);
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(t + n.off); osc.stop(t + n.off + n.d + 0.01);
          });
          return;
        }
        [880, 1175, 1568].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(f, t + i * 0.045);
          gain.gain.setValueAtTime(0.032, t + i * 0.045);
          gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.04);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(t + i * 0.045); osc.stop(t + i * 0.045 + 0.045);
        });
      } catch (e) {}
    }

    // Save / Confirm / Power-up cue:
    // Default = 8-bit 1-UP / Proton Pack arpeggio | Nostromo = Blade Runner CS-80 analog synth chord swell
    function playProtonPowerUp() {
      if (!sfxEnabled) return;
      try {
        const ctx = getAudioCtx();
        const t = ctx.currentTime;
        if (document.body.classList.contains('nostromo-mode')) {
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(420, t);
          filter.frequency.exponentialRampToValueAtTime(1900, t + 0.22);
          filter.frequency.exponentialRampToValueAtTime(700, t + 0.48);
          filter.connect(ctx.destination);
          [293.66, 440, 659.25].forEach((f, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = i === 0 ? 'triangle' : 'sawtooth';
            osc.frequency.setValueAtTime(f, t);
            osc.detune.setValueAtTime(i === 1 ? -6 : (i === 2 ? 6 : 0), t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.025, t + 0.06);
            gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);
            osc.connect(gain); gain.connect(filter);
            osc.start(t); osc.stop(t + 0.5);
          });
          return;
        }
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(f, t + i * 0.048);
          gain.gain.setValueAtTime(0.036, t + i * 0.048);
          gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.048 + 0.055);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(t + i * 0.048); osc.stop(t + i * 0.048 + 0.06);
        });
      } catch (e) {}
    }

    // Delete / Alert / Trap cue:
    // Default = 8-bit descending trap zap | Nostromo = Nostromo low warning klaxon
    function playGhostTrapSnap() {
      if (!sfxEnabled) return;
      try {
        const ctx = getAudioCtx();
        const t = ctx.currentTime;
        if (document.body.classList.contains('nostromo-mode')) {
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(900, t);
          filter.connect(ctx.destination);
          [145, 152].forEach((f) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, t);
            osc.frequency.exponentialRampToValueAtTime(65, t + 0.22);
            gain.gain.setValueAtTime(0.035, t);
            gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.23);
            osc.connect(gain); gain.connect(filter);
            osc.start(t); osc.stop(t + 0.24);
          });
          return;
        }
        [560, 320, 140].forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(f, t + i * 0.045);
          gain.gain.setValueAtTime(0.042, t + i * 0.045);
          gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.05);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(t + i * 0.045); osc.stop(t + i * 0.045 + 0.055);
        });
      } catch (e) {}
    }

    function showToast(msg, isError = false) {
      if (isError) play8BitBeep(220, 0.10);
      else if (/^(Deleted|Removed)/i.test(String(msg || ''))) playGhostTrapSnap();
      else if (/^(Saved|Added|Updated|Posted|Shared)/i.test(String(msg || ''))) playProtonPowerUp();
      else play8BitBeep(587, 0.08);
      const el = document.getElementById('toast');
      if (/^(Deleted|Removed|Completed)/i.test(String(msg || ''))) {
        el.innerHTML = `<svg class="w-4 h-4 inline-block mr-2 shrink-0 align-text-bottom" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="7" width="12" height="6" fill="#94a3b8"/><rect x="4" y="4" width="8" height="3" fill="#facc15"/><rect x="5" y="5" width="6" height="1" fill="#090d16"/><rect x="4" y="9" width="8" height="2" fill="#090d16"/><rect x="6" y="9" width="4" height="2" fill="#ef4444"/></svg>` + escapeHtml(msg);
      } else {
        el.textContent = msg;
      }
      el.className = isError
        ? 'fixed bottom-5 right-5 z-[100] max-w-sm px-4 py-3 rounded-xl text-sm font-medium border shadow-2xl backdrop-blur-md pointer-events-none bg-red-950/95 border-red-500/70 text-red-100'
        : 'fixed bottom-5 right-5 z-[100] max-w-sm px-4 py-3 rounded-xl text-sm font-medium border shadow-2xl backdrop-blur-md pointer-events-none bg-slate-900/95 border-lime-400/70 text-lime-200';
      clearTimeout(el._t);
      el._t = setTimeout(() => el.classList.add('hidden'), 3500);
    }


    function buildCalUrl(title, isoDate, location) {
      const d = (isoDate || '').replace(/-/g, '');
      const datesParam = d.length === 8 ? `&dates=${d}/${d}` : '';
      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title || 'MAGB Event')}${datesParam}&location=${encodeURIComponent(location || '')}`;
    }

    function buildMapUrl(location) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location || 'Massachusetts')}`;
    }

    function formatDate(iso) {
      if (!iso) return 'Date TBD';
      const p = iso.split('-');
      if (p.length !== 3) return iso;
      const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    }

    function fmtMoney(n) {
      return '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function parseMoney(v) {
      const n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.-]/g, ''));
      return Number.isFinite(n) ? n : 0;
    }

    function isRosterMember(name) {
      const target = String(name || '').trim().toLowerCase();
      return state.members.some((m) => (m['Full Name'] || '').trim().toLowerCase() === target);
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function isAppsScriptHost() {
      return typeof google !== 'undefined' && google.script && google.script.run;
    }

    async function syncFromSheet(notify = false, _retry = 0) {
      if (!isAppsScriptHost() && !syncUrl) return;
      if (!navigator.onLine) {
        updateOfflineBanner();
        if (notify) showToast('Offline — showing cached data.', true);
        return;
      }
      if (!isAppsScriptHost() && execIdToken && isExecTokenExpired(execIdToken)) {
        saveExecToken('', 0);
        showExecLoginGate('Your 24-hour session expired. Please sign in again.');
        return;
      }
      const syncLbl = document.getElementById('sync-status-label');
      if (syncLbl) syncLbl.textContent = notify ? 'Refreshing live...' : 'Syncing...';
      try {
        const p = await (isAppsScriptHost()
          ? new Promise((resolve, reject) => {
              google.script.run
                .withSuccessHandler(resolve)
                .withFailureHandler(reject)
                .getExecData(!!notify);
            })
          : (() => {
              const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
              const timer = ctrl ? setTimeout(() => ctrl.abort(), 45000) : null;
              return fetch(
                syncUrl + (syncUrl.includes('?') ? '&' : '?') + 'mode=json' + (notify ? '&forceRefresh=1' : '') + (execIdToken ? '&idToken=' + encodeURIComponent(execIdToken) : ''),
                ctrl ? { signal: ctrl.signal } : undefined
              ).then((res) => {
                if (timer) clearTimeout(timer);
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
              }).catch((err) => {
                if (timer) clearTimeout(timer);
                throw err;
              });
            })());
        if (!p || p.error === 'UNAUTHORIZED') {
          const errMsg = 'Unauthorized account: ' + (p && p.email ? p.email : 'please sign in with an authorized @maghostbusters.com account.');
          showToast(errMsg, true);
          if (!isAppsScriptHost()) showExecLoginGate(errMsg);
          return;
        }
        if (p.sessionToken) {
          saveExecToken(p.sessionToken, p.sessionExpiresAt || (Date.now() + 24 * 60 * 60 * 1000));
        }
        hideExecLoginGate();
        isAppAdmin = (p.isAdmin === true) || ADMIN_EMAILS_UI.includes(String(p.userEmail || '').trim().toLowerCase());
        const authBadge = document.getElementById('exec-auth-badge');
        if (authBadge && p.userEmail) {
          authBadge.textContent = (isAppAdmin ? '👑 ' : p.role === 'treasurer' ? '💰 ' : '🔒 ') + p.userEmail;
          authBadge.classList.remove('hidden');
        }
        if (p.verifiedBank && typeof p.verifiedBank.balance === 'number' && !isNaN(p.verifiedBank.balance)) {
          state.verifiedBank = p.verifiedBank;
        }
        if (p.pipelineTemplates) state.pipelineTemplates = p.pipelineTemplates;
        if (p.appConfig && typeof p.appConfig === 'object') {
          state.appConfig = p.appConfig;
          if (typeof renderNotificationSettings === 'function') renderNotificationSettings();
        }
        serverRole = (p.role === 'treasurer') ? 'treasurer' : 'exec';
        currentRole = serverRole;
        applyExecRolePermissions();
        if (Array.isArray(p.events)) state.events = p.events.sort((a, b) => (normIsoDate(b['Start Date']) || '0000-00-00').localeCompare(normIsoDate(a['Start Date']) || '0000-00-00'));
        if (Array.isArray(p.intake)) state.intake = p.intake;
        if (Array.isArray(p.rsvpRows)) {
          state.rsvpRows = p.rsvpRows;
          const map = {};
          p.rsvpRows.forEach((row) => {
            const evN = String(row['Event Name'] || '').trim();
            const mN = String(row['Member Name'] || '').trim();
            if (!evN || !mN) return;
            if (!map[evN]) map[evN] = [];
            const resp = String(row['Response'] || row['Status'] || 'Yes').trim() || 'Yes';
            map[evN].push({
              name: mN,
              status: resp,
              attendance: String(row['Attendance'] || '').trim(),
              attendanceNote: String(row['Attendance Note'] || '').trim(),
              reconciledBy: String(row['Reconciled By'] || '').trim(),
              note: String(row['Note'] || '').trim(),
              isGuest: !isRosterMember(mN)
            });
          });
          state.rsvps = map;
        }
        if (Array.isArray(p.vendors)) { state.vendors = p.vendors; if (p.vendors[0]) state.headers.vendors = Object.keys(p.vendors[0]).filter((k) => k !== '_row'); }
        if (Array.isArray(p.dues)) state.dues = p.dues;
        if (Array.isArray(p.invoices)) { state.invoices = p.invoices; if (p.invoices[0]) state.headers.invoices = Object.keys(p.invoices[0]).filter((k) => k !== '_row'); }
        if (Array.isArray(p.inventory)) state.inventory = p.inventory;
        if (Array.isArray(p.raffles)) state.raffles = p.raffles;
        if (Array.isArray(p.props)) state.props = p.props;
        if (Array.isArray(p.projects)) state.projects = p.projects.sort((a, b) => (Number(a['Priority Rank']) || 9999) - (Number(b['Priority Rank']) || 9999));
        if (Array.isArray(p.docs)) state.docs = p.docs;
        if (Array.isArray(p.expenses)) state.expenses = p.expenses;
        if (Array.isArray(p.deposits)) state.deposits = p.deposits;
        if (Array.isArray(p.donations)) state.donations = p.donations;
        if (Array.isArray(p.disbursements)) state.disbursements = p.disbursements;
        if (Array.isArray(p.charities)) state.charities = p.charities.filter((c) => (c['Charity Name'] || '').trim() !== '');
        if (Array.isArray(p.polls)) state.polls = p.polls;
        if (Array.isArray(p.tasks)) state.tasks = p.tasks;
      if (Array.isArray(p.alerts)) state.alerts = p.alerts;
        if (Array.isArray(p.alerts)) state.alerts = p.alerts;
        if (Array.isArray(p.pendingUpdates)) state.pendingUpdates = p.pendingUpdates;
        if (Array.isArray(p.members)) state.members = p.members;
        if (Array.isArray(p.feedback)) state.feedback = p.feedback;
        if (Array.isArray(p.baskets)) state.baskets = p.baskets;
        if (Array.isArray(p.auctions)) state.auctions = p.auctions;
        if (Array.isArray(p.storageLocations)) {
          state.storageLocations = p.storageLocations.filter((x) => String(x['Location Name'] || '').trim() && String(x['Location Name'] || '').trim() !== '__ADD_NEW__');
          const sheetLocs = state.storageLocations.map((x) => String(x['Location Name'] || '').trim()).filter(Boolean);
          if (sheetLocs.length) state.locations = Array.from(new Set(sheetLocs)).sort((a, b) => a.localeCompare(b));
        }
        saveState();
        try {
          magbIdbSet('exec_snapshot_v1', {
            ts: Date.now(),
            data: {
              verifiedBank: p.verifiedBank || null,
              pipelineTemplates: p.pipelineTemplates || null,
              role: p.role || 'exec',
              userEmail: p.userEmail || '',
              events: state.events,
              intake: state.intake,
              vendors: state.vendors,
              dues: state.dues,
              invoices: state.invoices,
              inventory: state.inventory,
              raffles: state.raffles,
              props: state.props,
              projects: state.projects,
              docs: state.docs,
              expenses: state.expenses,
              deposits: state.deposits,
              donations: state.donations,
              disbursements: state.disbursements,
              charities: state.charities,
              polls: state.polls,
              alerts: state.alerts || [],
              pendingUpdates: state.pendingUpdates,
              members: state.members,
              feedback: state.feedback,
              baskets: state.baskets,
              auctions: state.auctions,
              storageLocations: p.storageLocations || []
            }
          });
        } catch (e) {}
        applyExecRolePermissions();
        refreshDatalists();
        populateYearSelect();
        render();
        markSyncedNow();
        if (typeof startExecUsageTracking === 'function') startExecUsageTracking();
        if (notify) showToast('Synced live data from Google Sheet!');
      } catch (err) {
        if (_retry < 1 && navigator.onLine) {
          const stEl = document.getElementById('exec-login-status');
          if (stEl && !stEl.classList.contains('hidden')) stEl.textContent = 'Waking up database — retrying...';
          return syncFromSheet(notify, _retry + 1);
        }
        const lbl = document.getElementById('sync-status-label');
        if (lbl) lbl.textContent = navigator.onLine ? 'Sync Error' : 'Offline';
        const isAbort = err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')));
        const msg = isAbort ? 'Database took too long to respond — please tap Refresh (↻) again.' : ('Sync failed: ' + (err && err.message ? err.message : 'Check connection or sign in again.'));
        const gate = document.getElementById('exec-login-gate');
        const errEl = document.getElementById('exec-login-error');
        const stEl = document.getElementById('exec-login-status');
        const wrap = document.getElementById('g_id_signin_wrap');
        if (stEl) stEl.classList.add('hidden');
        if (wrap) wrap.classList.remove('hidden');
        if (gate && !gate.classList.contains('hidden') && errEl) {
          errEl.textContent = msg;
          errEl.classList.remove('hidden');
          renderGoogleSignInButton();
        }
        if (notify) showToast(msg, true);
      }
    }

    document.getElementById('btn-manual-refresh').addEventListener('click', () => syncFromSheet(true));
    document.getElementById('merch-low-stock-alert').addEventListener('click', () => { merchLowOnly = !merchLowOnly; renderMerch(); });
    document.getElementById('props-repair-alert').addEventListener('click', () => {
      const sel = document.getElementById('props-cond-filter');
      if (sel) { sel.value = sel.value === 'Needs Repair' ? 'ALL' : 'Needs Repair'; renderProps(); }
    });
    const topBtn = document.getElementById('btn-back-to-top');
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) topBtn.classList.remove('hidden');
      else topBtn.classList.add('hidden');
    }, { passive: true });
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    const EXEC_LIVE_ONLY_ACTIONS = new Set(['generateDoc', 'emailDoc', 'scanRocklandEmails', 'setupRocklandTrigger', 'testWeeklyUsageReportNow']);
    let execQueueFlushing = false;
    async function queueExecOfflineAction(body) {
      const q = (await magbIdbGet('exec_queue_v1')) || [];
      q.push({ ts: Date.now(), body });
      await magbIdbSet('exec_queue_v1', q);
      updateOfflineBanner();
      showToast('Saved offline — will sync automatically when reconnected.');
    }
    async function flushExecOfflineQueue() {
      if (execQueueFlushing || !navigator.onLine || !syncUrl) return;
      if (!isAppsScriptHost() && (!execIdToken || isExecTokenExpired(execIdToken))) return;
      const q = (await magbIdbGet('exec_queue_v1')) || [];
      if (!q.length) return;
      execQueueFlushing = true;
      let sent = 0;
      const remaining = [];
      for (let i = 0; i < q.length; i++) {
        try {
          const itemBody = q[i].body;
          if (isAppsScriptHost()) {
            await new Promise((resolve, reject) => {
              google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).postExecAction(itemBody);
            });
          } else {
            await fetch(syncUrl, {
              method: 'POST',
              mode: 'no-cors',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(Object.assign({}, itemBody, { idToken: execIdToken }))
            });
          }
          sent++;
        } catch (e) {
          remaining.push(...q.slice(i));
          break;
        }
      }
      await magbIdbSet('exec_queue_v1', remaining);
      execQueueFlushing = false;
      updateOfflineBanner();
      if (sent > 0) {
        showToast(`Synced ${sent} offline change${sent === 1 ? '' : 's'} to Google Sheet!`);
        syncFromSheet(false);
      }
    }

    async function postSheetAction(body) {
      if (!syncUrl) return;
      if (!navigator.onLine) {
        if (body && EXEC_LIVE_ONLY_ACTIONS.has(body.action)) {
          showToast('Requires internet connection — reconnect to run this action.', true);
          return;
        }
        await queueExecOfflineAction(body);
        return;
      }
      if (!isAppsScriptHost() && (!execIdToken || isExecTokenExpired(execIdToken))) {
        saveExecToken('', 0);
        showToast('Session expired — please sign in again before saving.', true);
        showExecLoginGate('Your 24-hour session expired. Sign in again to save changes.');
        return;
      }
      const lbl = document.getElementById('sync-status-label');
      const btn = document.getElementById('btn-manual-refresh');
      if (btn) btn.classList.remove('hidden');
      if (lbl) lbl.textContent = 'Saving...';
      if (body && body.action === 'upsertRow' && body.rowObj && body.rowObj['Photo'] && (String(body.rowObj['Photo']).indexOf('data:image/') === 0 || String(body.rowObj['Photo']).indexOf('data:application/pdf') === 0) && !body.photoFolder) {
        const sn = body.sheetName || '';
        if (sn === 'Expenses') body.photoFolder = 'Receipts';
        else if (sn === 'Charity Disbursements') body.photoFolder = 'Charity Receipts';
        else if (sn === 'Bank Deposits' || sn === 'Donations') body.photoFolder = 'Receipts';
        else if (sn === 'Raffle Packages') body.photoFolder = 'Raffles';
        else if (sn === 'Set Inventory') body.photoFolder = 'Set & Props';
        else if (sn === 'Raffle Items') body.photoFolder = 'Raffles';
        else if (sn === 'Auctions') body.photoFolder = 'Auctions';
        else if (sn === 'Inventory' && String(body.rowObj['Inventory Type'] || '').trim().toLowerCase() === 'slime lab') body.photoFolder = 'Slime Lab';
        else body.photoFolder = 'Merch';
      }
      try {
        if (isAppsScriptHost()) {
          const res = await new Promise((resolve, reject) => {
            google.script.run
              .withSuccessHandler(resolve)
              .withFailureHandler(reject)
              .execPostAction(body);
          });
          if (res && res.ok === false) {
            showToast('Save failed: ' + (res.error || 'Unknown error'), true);
          }
          await syncFromSheet(false);
          return res;
        } else {
          window.__lastLocalWriteAt = Date.now();
          if (window.__pendingPostSyncTimer) clearTimeout(window.__pendingPostSyncTimer);
          if (typeof window.magbFbDualWrite === 'function' && window.magbFbIsLive && window.magbFbIsLive()) {
            try { window.magbFbDualWrite(body); } catch (_fbErr) { console.warn('Firestore dual-write error:', _fbErr); }
          }
          const resp = await fetch(syncUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(execIdToken ? Object.assign({}, body, { idToken: execIdToken }) : body)
          });
          let parsed = null;
          try { parsed = await resp.json(); } catch (jsonErr) {}
          if (parsed && parsed.ok === false) {
            if (parsed.error === 'UNAUTHORIZED') {
              saveExecToken('', 0);
              showExecLoginGate('Your session expired. Sign in again to save changes.');
            }
            showToast('Could not save to Google Sheet: ' + (parsed.error || 'Error'), true);
            if (lbl) lbl.textContent = 'Save Failed';
            return parsed;
          }
          window.__lastLocalWriteAt = Date.now();
          const isDocGen = Boolean(body && (body.action === 'generateInvoiceDoc' || body.action === 'generateContractDoc'));
          const isFbLiveNow = Boolean(typeof window.magbFbIsLive === 'function' && window.magbFbIsLive());
          if (!isFbLiveNow || isDocGen) {
            const syncDelay = isDocGen ? 6500 : 4500;
            window.__pendingPostSyncTimer = setTimeout(() => {
              if (Date.now() - (window.__lastLocalWriteAt || 0) >= 4000) syncFromSheet(false);
            }, syncDelay);
          }
          return parsed || { ok: true };
        }
      } catch (e) {
        if (lbl) lbl.textContent = 'Sync Error';
        showToast('Save error — check your connection and try again.', true);
        return { ok: false, error: 'NETWORK_ERROR' };
      }
    }

    function refreshDatalists() {
      const isCoreMem = (m) => {
        const st = String(m['Status'] || '').toLowerCase();
        const mt = String(m['Membership'] || '').trim().toLowerCase();
        return (mt === 'executive' || mt === 'member') && st !== 'inactive' && st !== 'former' && st !== 'removed' && st !== 'disgraced';
      };
      const activeNames = Array.from(new Set(state.members.filter((m) => (m['Status'] || '').toLowerCase() === 'active').map((m) => m['Full Name']).filter(Boolean))).sort();
      const coreNames = Array.from(new Set(state.members.filter(isCoreMem).map((m) => m['Full Name']).filter(Boolean))).sort();
      document.getElementById('member-roster-list').innerHTML = activeNames.map((n) => `<option value="${escapeHtml(n)}"></option>`).join('');
      const coreDl = document.getElementById('core-member-roster-list');
      if (coreDl) coreDl.innerHTML = coreNames.map((n) => `<option value="${escapeHtml(n)}"></option>`).join('');
      document.getElementById('storage-locations-list').innerHTML = state.locations.map((l) => `<option value="${escapeHtml(l)}"></option>`).join('');
    }

    let invSubTab = 'all';
    let spSubTab = 'props';
    let finSubTab = 'expenses';
    let commsSubTab = 'announcements';

    let glitchEnabled = true;
    function isPdfUrl(u) {
      const s = String(u || '').trim().toLowerCase();
      return s.startsWith('data:application/pdf') || s.includes('.pdf') || s.includes('#pdf');
    }
    function getThumbSrc(u) {
      const s = String(u || '').trim();
      if (!s) return '';
      if (s.includes('drive.google.com/thumbnail?')) return s.replace(/sz=w\d+/i, 'sz=w240');
      return s;
    }
    function getFullSrc(u) {
      const s = String(u || '').trim();
      if (!s) return '';
      if (s.includes('drive.google.com/thumbnail?')) return s.replace(/sz=w\d+/i, 'sz=w2000');
      return s;
    }
    function renderMediaThumb(u, altText) {
      const s = String(u || '').trim();
      if (!s) return '';
      if (isPdfUrl(s)) {
        return `<a href="${escapeHtml(s)}" target="_blank" rel="noopener noreferrer" class="w-14 h-14 shrink-0 flex flex-col items-center justify-center bg-slate-950 border border-sky-500/50 text-sky-300 hover:text-lime-300 text-[10px] font-bold px-1 text-center" title="Open PDF in Drive"><span>PDF</span><span class="text-[9px] text-slate-400">Open</span></a>`;
      }
      return `<button type="button" data-action="view-photo" class="shrink-0"><img src="${escapeHtml(getThumbSrc(s))}" loading="lazy" alt="${escapeHtml(altText || 'Photo')}" class="w-14 h-14 object-cover border border-slate-700" /></button>`;
    }
    function showPanelGlitch(el) {
      if (!el) return;
      el.classList.remove('hidden');
      el.classList.remove('retro-glitch');
      if (glitchEnabled) {
        const cls = 'retro-glitch';
        void el.offsetWidth;
        el.classList.add(cls);
      }
    }

    function updateUnifiedInvButtons(activeKey) {
      document.querySelectorAll('[data-inv-sub]').forEach((b) => {
        const active = b.dataset.invSub === activeKey;
        if (b.dataset.invSub === 'lowstock') {
          b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-pink-500 text-slate-950 rounded' : 'px-3 py-1.5 text-xs font-semibold text-pink-300 hover:text-pink-200 rounded';
        } else {
          b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950 rounded' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300 rounded';
        }
      });
    }
    function switchInventorySubTab(sub) {
      const isRaffleGroup = ['raffles', 'raffle-items', 'raffle-baskets', 'auctions'].includes(sub);
      const rMap = { 'raffle-items': 'items', 'raffle-baskets': 'baskets', 'auctions': 'auctions' };
      const rRev = { 'items': 'raffle-items', 'baskets': 'raffle-baskets', 'auctions': 'auctions' };
      const activeKey = isRaffleGroup
        ? (rMap[sub] ? sub : (rRev[raffleSubTab] || 'raffle-items'))
        : (['all', 'merchandise', 'patches', 'slimelab', 'lowstock'].includes(sub) ? sub : (merchSubTab || 'all'));
      invSubTab = activeKey;
      try { localStorage.setItem('magb_exec_inv_sub', activeKey); } catch (_e) {}
      updateUnifiedInvButtons(activeKey);
      document.getElementById('panel-merch').classList.toggle('hidden', isRaffleGroup);
      document.getElementById('panel-raffles').classList.toggle('hidden', !isRaffleGroup);
      if (!isRaffleGroup) {
        renderVendors();
        switchMerchSubTab(activeKey);
      } else {
        switchRaffleSubTab(rMap[activeKey] || 'items');
      }
    }

    function switchSetsProjectsSubTab(sub) {
      spSubTab = (sub === 'props' || sub === 'projects' || sub === 'storage') ? sub : 'props';
      try { localStorage.setItem('magb_exec_sp_sub', spSubTab); } catch (_e) {}
      document.querySelectorAll('[data-sp-sub]').forEach((b) => {
        const active = b.dataset.spSub === spSubTab;
        b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300';
      });
      document.getElementById('panel-props').classList.toggle('hidden', spSubTab !== 'props');
      document.getElementById('panel-projects').classList.toggle('hidden', spSubTab !== 'projects');
      document.getElementById('panel-storage')?.classList.toggle('hidden', spSubTab !== 'storage');
      const fullV = document.getElementById('projects-full-view');
      const budV = document.getElementById('projects-budget-view');
      if (fullV) fullV.classList.remove('hidden');
      if (budV) budV.classList.add('hidden');
      if (spSubTab === 'props') renderProps();
      else if (spSubTab === 'storage') renderStorageLocations();
      else renderProjects();
    }

    let incomeSubPill = 'donations';
    function switchIncomePill(pill) {
      incomeSubPill = ['donations', 'dues', 'invoices', 'etsy'].includes(pill) ? pill : 'donations';
      document.querySelectorAll('[data-income-pill]').forEach((b) => {
        const active = b.dataset.incomePill === incomeSubPill;
        b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950 rounded' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300 rounded';
      });
      if (finSubTab === 'income') {
        switchTreasurySubTab(incomeSubPill);
        renderTreasury();
      }
    }

    function switchFinanceSubTab(sub) {
      if (['donations', 'dues', 'invoices', 'etsy'].includes(sub)) {
        incomeSubPill = sub;
        sub = 'income';
      } else if (sub === 'deposits') {
        sub = 'summary';
      } else if (sub === 'disbursements') {
        sub = 'charities';
      } else if (sub === 'budgets') {
        sub = 'expenses';
      }
      finSubTab = sub;
      try { localStorage.setItem('magb_exec_fin_sub', sub); } catch (_e) {}
      document.getElementById('exp-sort-select')?.addEventListener('change', () => renderExpenses());
      document.getElementById('donations-type-filter')?.addEventListener('change', () => { if (listPagerState.donations) listPagerState.donations.page = 1; renderTreasury(); });
      document.getElementById('donations-search')?.addEventListener('input', () => { if (listPagerState.donations) listPagerState.donations.page = 1; renderTreasury(); });
      document.querySelectorAll('[data-exp-filter]').forEach((b) => b.addEventListener('click', () => setExpenseFilter(b.dataset.expFilter)));
      document.querySelectorAll('[data-fin-sub]').forEach((b) => {
        const active = b.dataset.finSub === sub;
        b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300';
      });
      const isExp = sub === 'expenses';
      document.getElementById('panel-expenses').classList.toggle('hidden', !isExp);
      document.getElementById('panel-treasury').classList.toggle('hidden', isExp);
      const incomeBar = document.getElementById('income-pills-bar');
      if (incomeBar) incomeBar.classList.toggle('hidden', sub !== 'income');
      if (sub === 'summary') renderExpenses();
      if (isExp) {
        renderExpenses();
      } else if (sub === 'income') {
        switchIncomePill(incomeSubPill);
      } else {
        switchTreasurySubTab(sub);
        renderTreasury();
      }
    }

    function switchCommsSubTab(sub) {
      commsSubTab = ['announcements', 'polls', 'tasks', 'approvals'].includes(sub) ? sub : 'announcements';
      try { localStorage.setItem('magb_exec_comms_sub', commsSubTab); } catch (_e) {}
      document.querySelectorAll('[data-comms-sub]').forEach((b) => {
        const active = b.dataset.commsSub === commsSubTab;
        b.className = active
          ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950 cursor-pointer'
          : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300 cursor-pointer';
      });
      ['announcements', 'polls', 'tasks', 'approvals'].forEach((name) => {
        document.getElementById('panel-' + name)?.classList.toggle('hidden', commsSubTab !== name);
      });
      showPanelGlitch(document.getElementById('panel-' + commsSubTab));
      if (commsSubTab === 'announcements') {
        if (typeof markExecAnnouncementsRead === 'function') markExecAnnouncementsRead();
        if (typeof renderExecAnnouncements === 'function') renderExecAnnouncements();
      } else if (commsSubTab === 'polls' && typeof renderPolls === 'function') renderPolls();
      else if (commsSubTab === 'tasks' && typeof renderExecTasks === 'function') renderExecTasks();
      else if (commsSubTab === 'approvals' && typeof renderApprovals === 'function') renderApprovals();
      if (typeof syncProtonTaskAlert === 'function') syncProtonTaskAlert();
    }

    function switchTab(tab) {
      if (['announcements', 'polls', 'tasks', 'approvals'].includes(tab)) {
        commsSubTab = tab;
        tab = 'comms';
      }
      if (currentTab !== tab) playPkeChirp();
      currentTab = tab;
      try { localStorage.setItem('magb_exec_active_tab', tab); } catch (_e) {}
      if (typeof usageVisitedTabs !== 'undefined') usageVisitedTabs.add(tab);
      document.querySelectorAll('.nav-tab').forEach((b) => {
        const active = b.dataset.tab === tab;
        b.className = active
          ? 'nav-tab w-full xl:w-auto inline-flex items-center justify-center px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap bg-lime-400 text-slate-950'
          : 'nav-tab w-full xl:w-auto inline-flex items-center justify-center px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap text-slate-200 hover:text-pink-300';
      });
      ['events', 'merch', 'props', 'raffles', 'expenses', 'treasury', 'members', 'docs', 'announcements', 'polls', 'tasks', 'approvals', 'projects', 'storage'].forEach((name) => {
        document.getElementById('panel-' + name)?.classList.add('hidden');
      });
      document.getElementById('subnav-events')?.classList.toggle('hidden', tab !== 'events');
      document.getElementById('subnav-members')?.classList.toggle('hidden', tab !== 'members');
      document.getElementById('subnav-inventory')?.classList.toggle('hidden', tab !== 'inventory');
      document.getElementById('subnav-setsprojects')?.classList.toggle('hidden', tab !== 'setsprojects');
      document.getElementById('subnav-finance')?.classList.toggle('hidden', tab !== 'finance');
      document.getElementById('subnav-docs')?.classList.toggle('hidden', tab !== 'docs');
      document.getElementById('subnav-comms')?.classList.toggle('hidden', tab !== 'comms');
      if (typeof syncProtonTaskAlert === 'function') syncProtonTaskAlert();
      if (tab === 'events') showPanelGlitch(document.getElementById('panel-events'));
      else if (tab === 'members') showPanelGlitch(document.getElementById('panel-members'));
      else if (tab === 'docs') showPanelGlitch(document.getElementById('panel-docs'));
      else if (tab === 'comms') switchCommsSubTab(commsSubTab);
      else if (tab === 'inventory') switchInventorySubTab(invSubTab);
      else if (tab === 'setsprojects') switchSetsProjectsSubTab(spSubTab);
      else if (tab === 'finance') switchFinanceSubTab(finSubTab);
      render();
    }

    function upsertRsvp(eventTitle, rawName, status) {
      const name = rawName.trim();
      if (!name) { showToast('Pick or enter a name first.', true); return; }
      if (!state.rsvps[eventTitle]) state.rsvps[eventTitle] = [];
      const list = state.rsvps[eventTitle];
      const existing = list.find((r) => r.name.toLowerCase() === name.toLowerCase());
      const isGuest = !isRosterMember(name);
      if (existing) {
        existing.status = status;
      } else {
        list.push({ name, status });
      }
      saveState();
      postSheetAction({ action: 'upsertRsvp', eventName: eventTitle, memberName: name, status, note: isGuest ? 'Guest' : 'Exec RSVP' });
      showToast(`Saved ${name}${isGuest ? ' (Guest)' : ''} (${status}) for ${eventTitle}!`);
      renderEvents();
    }

    let evtSubTab = 'official';
    function switchEventSubTab(sub) {
      evtSubTab = sub;
      document.querySelectorAll('[data-evt-sub]').forEach((b) => {
        const active = b.dataset.evtSub === sub;
        b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300';
      });
      document.getElementById('subpanel-evt-official').classList.toggle('hidden', sub === 'intake');
      document.getElementById('subpanel-evt-intake').classList.toggle('hidden', sub !== 'intake');
      if (sub === 'intake') renderIntake();
      else renderEvents();
    }
    document.querySelectorAll('[data-evt-sub]').forEach((b) => {
      b.addEventListener('click', () => { play8BitBeep(660, 0.05); switchEventSubTab(b.dataset.evtSub); });
    });
    document.getElementById('btn-add-intake').addEventListener('click', () => openRecordModal('intake', -1));
    document.getElementById('btn-add-wishlist')?.addEventListener('click', () => {
      openRecordModal('intake', -1);
      document.getElementById('record-modal-title').textContent = 'Add Event Wish List Idea';
      const stEl = document.querySelector('#record-fields [data-col="Stage"]');
      if (stEl) stEl.value = 'Wish List';
      const leadEl = document.querySelector('#record-fields [data-col="Reminder Lead"]');
      if (leadEl) leadEl.value = '2 months early';
      const sentEl = document.querySelector('#record-fields [data-col="Reminder Sent"]');
      if (sentEl) sentEl.value = 'No';
    });
    document.querySelectorAll('[data-intake-filter]').forEach((b) => b.addEventListener('click', () => {
      intakeFilter = b.dataset.intakeFilter;
      document.querySelectorAll('[data-intake-filter]').forEach((x) => {
        const act = x.dataset.intakeFilter === intakeFilter;
        x.className = act ? 'px-3 py-1 text-xs font-semibold bg-lime-400 text-slate-950' : 'px-3 py-1 text-xs font-semibold text-slate-200 hover:text-lime-300';
      });
      renderIntake();
    }));
    document.getElementById('btn-add-dues')?.addEventListener('click', () => openRecordModal('dues', -1));
    document.getElementById('btn-add-invoice').addEventListener('click', () => openNewInvoiceModal());
    document.getElementById('btn-add-vendor').addEventListener('click', () => {
      openRecordModal('vendors', -1);
      const maxV = (state.vendors || []).reduce((mx, r) => {
        const m = String(r['Vendor ID'] || '').match(/(\d+)/);
        return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
      }, 0);
      const idEl = document.querySelector('#record-fields [data-col="Vendor ID"]');
      if (idEl && !idEl.value) idEl.value = 'VEND-' + String(maxV + 1).padStart(2, '0');
    });
    document.getElementById('vendors-search').addEventListener('input', renderVendors);

    function renderVendors() {
      const container = document.getElementById('vendors-list');
      if (!container) return;
      const q = (document.getElementById('vendors-search')?.value || '').trim().toLowerCase();
      const items = (state.vendors || []).filter((v) =>
        !q ||
        (v['Vendor / Store Name'] || '').toLowerCase().includes(q) ||
        (v['Category'] || '').toLowerCase().includes(q) ||
        (v['Items Ordered'] || '').toLowerCase().includes(q) ||
        (v['Account & Reorder Notes'] || '').toLowerCase().includes(q)
      );
      container.innerHTML = '';
      if (!items.length) {
        container.innerHTML = '<div class="bg-slate-900 border border-slate-800 p-4 text-xs text-slate-400">No vendors saved yet. Click "+ Add Vendor" to log where you order pins, patches, stickers, or slime supplies.</div>';
        return;
      }
      items.forEach((v) => {
        const idx = state.vendors.indexOf(v);
        const url = String(v['Website / Reorder URL'] || '').trim();
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-sm font-bold text-white">${escapeHtml(v['Vendor / Store Name'] || 'Unnamed Vendor')}</p>
              ${v['Category'] ? `<span class="px-2 py-0.5 text-[11px] font-semibold bg-sky-400/15 text-sky-300 border border-sky-400/30">${escapeHtml(v['Category'])}</span>` : ''}
            </div>
            ${v['Items Ordered'] ? `<p class="text-xs text-slate-300">Items: <strong class="text-white">${escapeHtml(v['Items Ordered'])}</strong></p>` : ''}
            ${v['Lead Time / MOQ'] ? `<p class="text-xs text-amber-300">Lead Time / MOQ: ${escapeHtml(v['Lead Time / MOQ'])}</p>` : ''}
            ${v['Account & Reorder Notes'] ? `<p class="text-xs text-slate-400 break-words">${escapeHtml(v['Account & Reorder Notes'])}</p>` : ''}
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            ${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold">Open Store ↗</a>` : '<span class="text-xs text-slate-500">No URL saved</span>'}
            <div class="flex gap-1.5">
              <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
              <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
            </div>
          </div>
        `;
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('vendors', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('vendors', idx, v['Vendor / Store Name'] || 'Vendor'));
        container.appendChild(card);
      });
    }

    function openNewInvoiceModal(prefill = {}) {
      openRecordModal('invoices', -1);
      const maxN = (state.invoices || []).reduce((mx, r) => {
        const m = String(r['Invoice ID'] || '').match(/(\d+)/);
        return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
      }, 0);
      const today = new Date().toISOString().slice(0, 10);
      const defaults = {
        'Invoice ID': 'INV-' + String(maxN + 1).padStart(3, '0'),
        'Invoice Date': today,
        'Due Date': today,
        'Status': 'Draft',
        ...prefill
      };
      document.querySelectorAll('#record-fields [data-col]').forEach((el) => {
        if (defaults[el.dataset.col] !== undefined) el.value = defaults[el.dataset.col];
      });
    }

    function openInvoiceFromEvent(evtIdx) {
      const evt = state.events[evtIdx];
      if (!evt) return;
      openNewInvoiceModal({
        'Linked Event': evt['Event Name'] || '',
        'Client / Bill To': evt['Event Contact Name'] || '',
        'Client Email': evt['Event Contact Email'] || '',
        'Client Phone': evt['Event Contact Phone'] || '',
        'Summary / Line Items': `Massachusetts Ghostbusters Appearance — ${evt['Event Name'] || 'Event'} (${evt['Start Date'] || ''})`,
        'Amount': String(evt['Appearance Fee'] || '0').replace(/[^0-9.-]/g, '')
      });
    }

    function renderInvoices() {
      const listEl = document.getElementById('invoices-list');
      if (!listEl) return;
      const items = (state.invoices || []).filter((inv) => matchesFinanceYear(inv['Invoice Date']));
      const total = items.reduce((s, r) => s + (parseFloat(String(r['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0), 0);
      const paid = items.filter((r) => String(r['Status'] || '').toLowerCase() === 'paid').reduce((s, r) => s + (parseFloat(String(r['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0), 0);
      const outstanding = total - paid;
      document.getElementById('stat-inv-total').textContent = fmtMoney(total);
      document.getElementById('stat-inv-paid').textContent = fmtMoney(paid);
      document.getElementById('stat-inv-outstanding').textContent = fmtMoney(Math.max(0, outstanding));
      document.getElementById('stat-inv-count').textContent = String(items.length);
      listEl.innerHTML = '';
      if (!items.length) {
        listEl.innerHTML = '<div class="bg-slate-900 border border-slate-800 p-4 text-xs text-slate-400">No invoices logged yet for this year. Click "+ New Invoice" or "+ Invoice" on an event card to create one.</div>';
        return;
      }
      items.forEach((inv) => {
        const idx = state.invoices.indexOf(inv);
        const st = String(inv['Status'] || 'Draft');
        const stCls = st.toLowerCase() === 'paid'
          ? 'bg-lime-400/15 text-lime-300 border-lime-400/30'
          : (st.toLowerCase() === 'sent' ? 'bg-sky-400/15 text-sky-300 border-sky-400/30' : 'bg-amber-500/15 text-amber-300 border-amber-500/40');
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-bold text-white">${escapeHtml(inv['Invoice ID'] || 'INV')} — ${escapeHtml(inv['Client / Bill To'] || 'Client')}</p>
                <span class="px-2 py-0.5 text-[11px] font-semibold border ${stCls}">${escapeHtml(st)}</span>
              </div>
              <span class="text-base font-bold text-lime-300">${fmtMoney(inv['Amount'] || 0)}</span>
            </div>
            <p class="text-xs text-slate-400">${escapeHtml(inv['Linked Event'] || 'General')} • Date: ${escapeHtml(inv['Invoice Date'] || '—')} • Due: ${escapeHtml(inv['Due Date'] || 'Upon Receipt')}</p>
            ${inv['Summary / Line Items'] ? `<p class="text-xs text-slate-300 break-words">${escapeHtml(inv['Summary / Line Items'])}</p>` : ''}
            ${inv['Client Email'] ? `<p class="text-[11px] text-slate-400">${escapeHtml(inv['Client Email'])}${inv['Client Phone'] ? ' • ' + escapeHtml(inv['Client Phone']) : ''}</p>` : ''}
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800">
            ${inv['Doc URL']
              ? `<a href="${escapeHtml(inv['Doc URL'])}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 bg-lime-400/15 hover:bg-lime-400/25 text-lime-300 text-xs font-semibold border border-lime-400/30">Open Google Doc</a>`
              : `<button type="button" data-action="gen-doc" class="px-2.5 py-1 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold">Generate Doc</button>`
            }
            <button type="button" data-action="email-inv" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold border border-slate-700">Email PDF</button>
            ${st.toLowerCase() !== 'paid' ? `<button type="button" data-action="mark-paid" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold border border-slate-700">Mark Paid</button>` : ''}
            <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
          </div>
        `;
        const gdBtn = card.querySelector('[data-action="gen-doc"]');
        if (gdBtn) gdBtn.addEventListener('click', () => {
          postSheetAction({ action: 'generateInvoiceDoc', sheetName: 'Invoices', rowIndex: inv._row || null, invoice: inv });
          showToast(`Generating Google Doc for ${inv['Invoice ID']} in Drive Invoices folder...`);
        });
        card.querySelector('[data-action="email-inv"]').addEventListener('click', () => openEmailDocModal({
          title: `Email Invoice ${inv['Invoice ID'] || ''}`,
          to: inv['Client Email'] || '',
          subject: `Massachusetts Ghostbusters Invoice ${inv['Invoice ID'] || ''} — ${inv['Linked Event'] || ''}`,
          body: `Hello ${inv['Client / Bill To'] || ''},\n\nPlease find attached our invoice (${inv['Invoice ID'] || ''}) for ${inv['Linked Event'] || 'your upcoming event'} in the amount of ${fmtMoney(inv['Amount'] || 0)}.\n${inv['Doc URL'] ? '\nDocument Link: ' + inv['Doc URL'] + '\n' : ''}\nThank you for supporting the Massachusetts Ghostbusters 501(c)(3)!`,
          docUrl: inv['Doc URL'] || '',
          onSent: () => {
            if (String(inv['Status'] || '').toLowerCase() === 'draft') {
              inv['Status'] = 'Sent';
              saveState();
              postSheetAction({ action: 'upsertRow', sheetName: 'Invoices', rowIndex: inv._row || null, rowObj: inv });
              renderInvoices();
            }
          }
        }));
        const mpBtn = card.querySelector('[data-action="mark-paid"]');
        if (mpBtn) mpBtn.addEventListener('click', () => {
          inv['Status'] = 'Paid';
          postSheetAction({ action: 'upsertRow', sheetName: 'Invoices', rowIndex: inv._row || null, rowObj: inv });
          const evName = String(inv['Linked Event'] || '').trim();
          const invAmt = parseFloat(String(inv['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0;
          if (invAmt > 0) {
            const alreadyDon = (state.donations || []).some((d) =>
              String(d['Associated Event'] || '').trim().toLowerCase() === evName.toLowerCase() &&
              String(d['Donation Method'] || '').toLowerCase().includes('appearance') &&
              Math.abs((parseFloat(String(d['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0) - invAmt) < 0.01
            );
            if (!alreadyDon) {
              const maxD = (state.donations || []).reduce((mx, r) => {
                const m = String(r['Donation ID'] || '').match(/(\d+)/);
                return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
              }, 0);
              const donObj = {
                'Donation ID': 'DON-' + String(maxD + 1).padStart(3, '0'),
                'Donation Date': new Date().toISOString().slice(0, 10),
                'Donor Name': inv['Client / Bill To'] || evName || 'Invoice Payment',
                'Associated Event': evName || 'General / Unassigned',
                'Amount': invAmt.toFixed(2),
                'Donation Method': 'Appearance Fee',
                'Designation': 'Event Appearance',
                'Notes': `Auto-logged from Paid Invoice ${inv['Invoice ID'] || ''}`
              };
              state.donations.unshift(donObj);
              postSheetAction({ action: 'upsertRow', sheetName: 'Donations', rowIndex: null, rowObj: donObj });
            }
          }
          if (evName) {
            const targetEv = (state.events || []).find((ev) => String(ev['Event Name'] || '').trim().toLowerCase() === evName.toLowerCase());
            if (targetEv) {
              targetEv['Appearance Paid?'] = 'Yes';
              postSheetAction({ action: 'upsertRow', sheetName: 'Events', rowIndex: targetEv._row || null, rowObj: targetEv });
            }
          }
          saveState();
          renderInvoices();
          renderTreasury();
          renderEvents();
          showToast(`Marked ${inv['Invoice ID']} Paid & logged Appearance Fee!`);
        });
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('invoices', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('invoices', idx, inv['Invoice ID'] || 'Invoice'));
        listEl.appendChild(card);
      });
    }

    let contractEvtIdx = -1;
    function openContractModal(evtIdx) {
      const evt = state.events[evtIdx];
      if (!evt) return;
      contractEvtIdx = evtIdx;
      document.getElementById('contract-modal-sub').textContent = `${evt['Event Name'] || 'Event'} (${evt['Start Date'] || 'TBD'})`;
      document.getElementById('ct-client').value = evt['Event Contact Name'] || '';
      document.getElementById('ct-org').value = '';
      document.getElementById('ct-email').value = evt['Event Contact Email'] || '';
      document.getElementById('ct-phone').value = evt['Event Contact Phone'] || '';
      document.getElementById('ct-fee').value = String(evt['Appearance Fee'] || '0').replace(/[^0-9.-]/g, '');
      document.getElementById('ct-scope').value = `Massachusetts Ghostbusters appearance at ${evt['Event Name'] || 'Event'} on ${evt['Start Date'] || 'TBD'}.`;
      document.getElementById('ct-reqs').value = evt['Additional Information'] || evt['Notes'] || '';
      document.getElementById('contract-modal').classList.remove('hidden');
    }
    document.getElementById('btn-close-contract').addEventListener('click', () => document.getElementById('contract-modal').classList.add('hidden'));
    document.getElementById('btn-cancel-contract').addEventListener('click', () => document.getElementById('contract-modal').classList.add('hidden'));
    document.getElementById('contract-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const evt = state.events[contractEvtIdx];
      if (!evt) return;
      const contract = {
        contractDate: new Date().toISOString().slice(0, 10),
        eventName: evt['Event Name'] || '',
        eventDate: evt['Start Date'] || '',
        venue: evt['Venue'] || evt['Location'] || '',
        clientName: document.getElementById('ct-client').value.trim(),
        organization: document.getElementById('ct-org').value.trim(),
        clientEmail: document.getElementById('ct-email').value.trim(),
        clientPhone: document.getElementById('ct-phone').value.trim(),
        appearanceFee: document.getElementById('ct-fee').value.trim() || '0.00',
        paymentTerms: document.getElementById('ct-terms').value.trim(),
        scopeSummary: document.getElementById('ct-scope').value.trim(),
        specialRequirements: document.getElementById('ct-reqs').value.trim()
      };
      postSheetAction({ action: 'generateContractDoc', sheetName: 'Events', rowIndex: evt._row || null, contract });
      document.getElementById('contract-modal').classList.add('hidden');
      showToast(`Generating Contract Doc for "${evt['Event Name']}" in Drive Contracts folder...`);
    });

    let emailDocCtx = null;
    function openEmailDocModal(ctx) {
      emailDocCtx = ctx;
      document.getElementById('email-doc-title').textContent = ctx.title || 'Send Document via Email';
      document.getElementById('em-to').value = ctx.to || '';
      document.getElementById('em-subject').value = ctx.subject || '';
      document.getElementById('em-body').value = ctx.body || '';
      document.getElementById('em-attach-pdf').checked = Boolean(ctx.docUrl);
      document.getElementById('email-doc-modal').classList.remove('hidden');
    }
    document.getElementById('btn-close-email-doc').addEventListener('click', () => document.getElementById('email-doc-modal').classList.add('hidden'));
    document.getElementById('btn-mailto-doc').addEventListener('click', () => {
      const to = document.getElementById('em-to').value.trim();
      const sub = document.getElementById('em-subject').value.trim();
      const body = document.getElementById('em-body').value.trim();
      window.open(`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`, '_blank');
      if (emailDocCtx && emailDocCtx.onSent) emailDocCtx.onSent();
      document.getElementById('email-doc-modal').classList.add('hidden');
    });
    document.getElementById('email-doc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const to = document.getElementById('em-to').value.trim();
      const subject = document.getElementById('em-subject').value.trim();
      const body = document.getElementById('em-body').value.trim();
      const attachPdf = document.getElementById('em-attach-pdf').checked;
      postSheetAction({ action: 'sendDocEmail', sheetName: 'Invoices', to, subject, body, attachPdf, docUrl: emailDocCtx?.docUrl || '' });
      if (emailDocCtx && emailDocCtx.onSent) emailDocCtx.onSent();
      document.getElementById('email-doc-modal').classList.add('hidden');
      showToast(`Email queued to ${to}!`);
    });
    document.getElementById('intake-search').addEventListener('input', () => renderIntake());

    const EVENT_APPROVAL_STEPS = [
      'Initial request received & organizer contact logged',
      'Replied for more details (fee, charity, gear)',
      'Member availability checked',
      'Event Lead & Backup Board Member assigned',
      'Contract drafted & sent',
      'Signed contract received',
      'Invoice sent (if applicable)',
      'Payment / deposit received',
      'Confirmation email sent & Drive/Discord/Zeffy set up',
      'Post-event closeout (photos, receipts & final financials)'
    ];
    const MEMBER_ONBOARDING_STEPS = [
      'Application received & receipt confirmed',
      'Ongoing email follow-up (3-day check)',
      'Google Meet interview scheduled (2+ Execs)',
      'Interview conducted & Rookie status approved',
      'Added to Discord with Rookie role',
      'Attended first official MAGB event (with buddy)',
      'Executive Board review completed',
      '$100 annual dues collected & Discord role updated',
      'Official membership patch distributed at 2nd event'
    ];

