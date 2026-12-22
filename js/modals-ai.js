    function getDropdownConfig(bucket, colName) {
      const dd = state.dropdowns || {};
      const evNames = Array.from(new Set((state.events || []).map((e) => String(e['Event Name'] || '').trim()).filter(Boolean)));
      const charityNames = Array.from(new Set((state.charities || []).map((c) => String(c['Charity Name'] || '').trim()).filter(Boolean))).sort();
      const coreMemberNames = Array.from(new Set((state.members || []).filter((m) => {
        const st = String(m['Status'] || '').toLowerCase();
        const mt = String(m['Membership'] || '').trim().toLowerCase();
        return (mt === 'executive' || mt === 'member') && st !== 'inactive' && st !== 'former' && st !== 'removed' && st !== 'disgraced';
      }).map((m) => String(m['Full Name'] || '').trim()).filter(Boolean))).sort();
      const merchVendorNames = Array.from(new Set(
        (state.vendors || []).map((v) => String(v['Vendor / Store Name'] || '').trim()).filter(Boolean)
      )).sort();
      const vendorNames = Array.from(new Set([
        ...merchVendorNames,
        ...(state.expenses || []).map((e) => String(e['Vendor / Payee'] || '').trim()).filter((n) => n && !/^check\s*#?\d+/i.test(n))
      ])).sort();

      if (colName === 'Storage Location') return { key: '__locations__', options: state.locations };
      if (colName === 'SONY Approved') return { key: null, options: ['Yes', 'No', 'Pending'] };
      if (colName === 'Lead Coordinator' || colName === 'Co-Coordinator' || colName === 'Primary Handler' || colName === 'Owner') {
        return { key: null, options: coreMemberNames };
      }
      if (colName === 'Sponsoring Member' || colName === 'Member Name') {
        return { key: null, options: coreMemberNames };
      }
      if (colName === 'Target Show' || colName === 'Linked Event' || colName === 'Assigned Event') {
        return { key: null, options: evNames };
      }
      if (colName === 'Associated Event') {
        return { key: null, options: ['General / Unassigned', ...evNames] };
      }
      if (colName === 'Event Name' && bucket !== 'events' && bucket !== 'intake') {
        return { key: null, options: ['General / Unassigned', ...evNames] };
      }
      if (colName === 'Charity Recipient') {
        return { key: null, options: charityNames };
      }
      if (colName === 'Charity') {
        return { key: null, options: charityNames };
      }
      if (colName === 'Vendor / Store') {
        return { key: 'merchVendors', options: merchVendorNames };
      }
      if (bucket === 'donations') {
        if (colName === 'Donation Method') {
          const baseMethods = dd.donationMethods || ['Cash', 'Zeffy', 'Appearance Fee', 'Benevity / Corporate Match', 'Website Donation', 'Fundraiser', 'Etsy Merch / Payout', 'PayPal / Zelle', 'Physical Check'];
          return { key: 'donationMethods', options: baseMethods };
        }
        if (colName === 'Designation') {
          const baseDes = Array.from(new Set([...(dd.donationDesignations || ['General Fund', 'Charity / Disbursement', 'Equipment & Props', 'Event Appearance']), ...charityNames]));
          return { key: 'donationDesignations', options: baseDes };
        }
      }
      const cleanPayMethods = (dd.paymentMethods || []).filter((m) => String(m || '').trim().toLowerCase() !== 'zombie leader link');
      if (bucket === 'disbursements') {
        if (colName === 'Disbursement Method') {
          const disbMethods = Array.from(new Set([...cleanPayMethods, 'Zombie Leader Link']));
          return { key: 'disbursementMethods', options: disbMethods };
        }
      }
      if (bucket === 'deposits') {
        if (colName === 'Channel') {
          return { key: 'depositChannels', options: dd.depositChannels || ['Zeffy / Website', 'Corporate Matching', 'Cash / Check Deposit', 'Fundraiser', 'Etsy', 'PayPal', 'Zelle', 'Appearance / EFT', 'Merchant Return', 'Other'] };
        }
        if (colName === 'Payment Method') return { key: 'paymentMethods', options: cleanPayMethods };
        if (colName === 'Year') return { key: 'years', options: (dd.years || ['2025', CURRENT_YEAR, NEXT_YEAR]) };
      }
      if (bucket === 'events') {
        if (colName === 'Status') return { key: 'eventStatuses', options: dd.eventStatuses };
        if (colName === 'Event Type') return { key: 'eventTypes', options: dd.eventTypes };
        if (colName === 'Year') return { key: 'years', options: (dd.years || ['2025', CURRENT_YEAR, NEXT_YEAR]) };
        if (colName === 'Cashbox') return { key: null, options: ['Cashbox 1', 'Cashbox 2', 'None'] };
        if (colName === 'Appearance Paid?') return { key: null, options: dd.yesNo };
        if (colName === 'State') return { key: 'states', options: dd.states };
      }
      if (bucket === 'inventory') {
        if (colName === 'Category') return { key: 'itemCategories', options: dd.itemCategories };
        if (colName === 'Inventory Type') return { key: 'inventoryTypes', options: dd.inventoryTypes };
      }
      if (bucket === 'raffles' || bucket === 'baskets' || bucket === 'auctions') {
        if (colName === 'Category') return { key: 'itemCategories', options: dd.itemCategories };
        if (colName === 'Ticket Tier') return { key: 'ticketTiers', options: dd.ticketTiers };
        if (colName === 'Status') return { key: 'raffleStatuses', options: dd.raffleStatuses };
      }
      if (bucket === 'expenses') {
        if (colName === 'Category') return { key: 'expenseCategories', options: Array.from(new Set([...(DEFAULT_DROPDOWNS.expenseCategories || []), ...(dd.expenseCategories || [])])) };
        if (colName === 'Payment Method') return { key: 'paymentMethods', options: cleanPayMethods };
        if (colName === 'Vendor / Payee') return { key: 'expenseVendors', options: vendorNames };
        if (colName === 'Linked Event / Project') {
          const projTags = (state.projects || []).map((pr) => String(pr['Task'] || '').trim()).filter(Boolean).map((t) => `Project: ${t}`);
          const evTags = evNames.map((n) => `Event: ${n}`);
          return { key: null, options: [...evTags, ...projTags, 'General Operating', 'Recurring / Annual'] };
        }
      }
      if (bucket === 'members') {
        if (colName === 'Status') return { key: 'memberStatuses', options: dd.memberStatuses };
        if (colName === 'Membership') return { key: 'memberships', options: dd.memberships };
        if (colName === 'Operational Role') return { key: 'operationalRoles', options: dd.operationalRoles };
        if (colName === 'State') return { key: 'states', options: dd.states };
      }
      if (bucket === 'docs' && colName === 'Category') {
        const cats = Array.from(new Set([
          ...((dd && dd.docCategories) || ['Agenda & Operations', 'Financial', 'Executive Responsibilities', 'Procedural Documents', 'Other']),
          ...(state.docs || []).map((d) => String(d['Category'] || d.category || '').trim()).filter(Boolean)
        ]));
        return { key: 'docCategories', options: cats };
      }
      if (bucket === 'docs' && colName === 'Share with Members') {
        return { key: null, options: ['Yes', 'No'] };
      }
      if (bucket === 'invoices') {
        if (colName === 'Status') return { key: null, options: ['Draft', 'Sent', 'Paid', 'Void'] };
      }
      if (bucket === 'dues') {
        if (colName === 'Payment Method') return { key: 'paymentMethods', options: ['Zeffy', ...(dd.paymentMethods || [])] };
        if (colName === 'Match Status') return { key: null, options: ['Matched', 'Unmatched'] };
      }
      if (bucket === 'intake') {
        if (colName === 'Event Type') return { key: 'eventTypes', options: dd.eventTypes };
        if (colName === 'Stage') return { key: 'intakeStages', options: dd.intakeStages || ['Wish List', 'New Request', 'Gathering Details', 'Availability Check', 'Contract / Invoice', 'Ready to Book', 'Promoted', 'Declined'] };
        if (colName === 'Reminder Lead') return { key: null, options: ['None', '1 month early', '2 months early', '3 months early', '4 months early', '6 months early'] };
        if (colName === 'Reminder Sent') return { key: null, options: ['No', 'Yes'] };
      }
      if (bucket === 'projects') {
        if (colName === 'Funding Decision') return { key: 'fundingDecisions', options: dd.fundingDecisions || ['Approved / Pursue', 'Under Review', 'On Hold / Back Burner', 'Funded / Complete'] };
        if (colName === 'Priority') return { key: null, options: PROJ_SEED.priorities };
        if (colName === 'Status') return { key: null, options: PROJ_SEED.statuses };
        if (colName === 'Help Wanted') return { key: null, options: PROJ_SEED.helpOpts };
        if (colName === 'Location') return { key: '__locations__', options: state.locations };
      }
      if (bucket === 'polls') {
        if (colName === 'Status') return { key: null, options: ['Open', 'Closed'] };
      }
      if (bucket === 'props') {
        if (colName === 'Operational Condition') return { key: null, options: ['Excellent', 'Good', 'Needs Repair'] };
      }
      return null;
    }

    function openPhotoModal(title, src) {
      document.getElementById('photo-modal-title').textContent = title || 'Item Photo';
      document.getElementById('photo-modal-img').src = src;
      document.getElementById('photo-modal').classList.remove('hidden');
    }

    function compressImageFile(file, maxDim = 1024) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const img = new Image();
          img.onerror = reject;
          img.onload = () => {
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
              else { w = Math.round(w * maxDim / h); h = maxDim; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function bumpDateYear(iso) {
      const s = String(iso || '').trim();
      const m = s.match(/^(\d{4})(-\d{2}-\d{2})$/);
      if (!m) return s;
      return String(parseInt(m[1], 10) + 1) + m[2];
    }

    function rollEventToWishList(index) {
      const evt = state.events[index];
      if (!evt) return;
      const nextDate = bumpDateYear(evt['Start Date'] || '');
      const wl = {
        'Intake ID': 'INT-' + String((state.intake || []).length + 1).padStart(3, '0'),
        'Event Name': evt['Event Name'] || 'Returning Event',
        'Proposed Date': nextDate,
        'Organizer / Contact': evt['Event Contact Name'] || '',
        'Contact Email': evt['Event Contact Email'] || '',
        'Contact Phone': evt['Event Contact Phone'] || '',
        'Location / Venue': evt['Venue'] || evt['Location'] || '',
        'Event Type': evt['Event Type'] || '',
        'Estimated Fee / Donation': evt['Appearance Fee'] || '0',
        'Lead Coordinator': evt['Lead Coordinator'] || '',
        'Stage': 'Wish List',
        'Approval Checklist': '',
        'Notes': evt['Notes'] || '',
        'Target Event ID': '',
        'Reminder Lead': '2 months early',
        'Reminder Sent': 'No'
      };
      state.intake.unshift(wl);
      saveState();
      postSheetAction({ action: 'upsertRow', sheetName: 'Event Intake', rowIndex: null, rowObj: wl });
      showToast(`Rolled "${wl['Event Name']}" to Wish List (${nextDate || 'TBD'}) with 2-month reminder!`);
      switchEventSubTab('intake');
      const wlFilter = document.querySelector('[data-intake-filter="wishlist"]');
      if (wlFilter) wlFilter.click();
    }

    function openCopyEventModal(index) {
      const src = state.events[index];
      if (!src) return;
      openRecordModal('events', -1);
      document.getElementById('record-modal-title').textContent = 'Copy Event (New Version)';
      const yrStr = String(src['Year'] || '');
      const nextFy = yrStr.replace(/(\d{4})/g, (y) => String(parseInt(y, 10) + 1));
      const copyMap = {
        ...src,
        'Start Date': bumpDateYear(src['Start Date']),
        'End Date': bumpDateYear(src['End Date']),
        'Year': nextFy,
        'Status': 'Tentative',
        'Total Cash': '0',
        'Digital Donations': '0',
        'Appearance Fee': '0',
        'Appearance Paid?': ''
      };
      document.querySelectorAll('#record-fields [data-col]').forEach((el) => {
        const col = el.dataset.col;
        if (copyMap[col] !== undefined) el.value = copyMap[col];
      });
      const feeInp = document.querySelector('#record-fields [data-col="Appearance Fee"]');
      if (feeInp) feeInp.dispatchEvent(new Event('input'));
      showToast(`Copied "${src['Event Name'] || 'Event'}" — adjust date & click Save Changes!`);
    }

    function openRecordModal(bucket, index, prefillObj = null) {
      if (bucket === 'storageLocations') {
        const base = ['Location ID', 'Location Name', 'Address', 'Contact / Handler', 'Notes'];
        const existingCols = Array.isArray(state.headers.storageLocations) ? state.headers.storageLocations : [];
        state.headers.storageLocations = Array.from(new Set([...base, ...existingCols]));
      }
      const headers = state.headers[bucket];
      const hasIdx = index !== null && index !== undefined && index >= 0;
      const existing = hasIdx ? state[bucket][index] : prefillObj;
      modalCtx = { bucket, index: hasIdx ? index : -1, rowNum: hasIdx && existing ? existing._row : null };

      const labels = { events: 'Event', intake: 'Event Request', dues: 'Dues Payment', donations: 'Donation', polls: 'Executive Vote', inventory: 'Merch Item', raffles: 'Raffle Item', expenses: 'Expense', members: 'Member', docs: 'Document', deposits: 'Bank Deposit', disbursements: 'Charity Disbursement', charities: 'Charity', projects: 'Project', props: 'Booth Exhibit / Prop', storageLocations: 'Storage Location' };
      document.getElementById('record-modal-title').textContent = hasIdx ? `Edit ${labels[bucket]}` : `Add ${labels[bucket]}`;
      document.getElementById('record-modal-subtitle').textContent = `Showing all ${headers.length} columns from ${SHEET_MAP[bucket]}.`;

      const fieldsDiv = document.getElementById('record-fields');
      fieldsDiv.innerHTML = '';
      if (bucket === 'intake') {
        const aiBox = document.createElement('div');
        aiBox.className = 'rounded-xl border border-sky-500/40 bg-sky-950/25 p-3 space-y-2';
        aiBox.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-sky-300">✨ Paste Inquiry Email or Social DM</span>
            <button type="button" id="btn-ai-parse-inquiry" class="px-3 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold">✨ Auto-Fill Form</button>
          </div>
          <textarea id="ai-inquiry-paste" rows="3" placeholder="Paste the organizer's email or message here to auto-fill event details..." class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"></textarea>
        `;
        fieldsDiv.appendChild(aiBox);
        aiBox.querySelector('#btn-ai-parse-inquiry').addEventListener('click', async () => {
          const txt = aiBox.querySelector('#ai-inquiry-paste').value.trim();
          if (!txt) { showToast('Paste an inquiry email or DM first.', true); return; }
          if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
          const btn = aiBox.querySelector('#btn-ai-parse-inquiry');
          const orig = btn.textContent;
          btn.disabled = true; btn.textContent = '⏳ Parsing...';
          const res = await postSheetAction({ action: 'aiParseInquiry', text: txt });
          btn.disabled = false; btn.textContent = orig;
          if (!res || !res.ok || !res.fields) {
            showToast((res && res.message) ? res.message : 'Could not parse inquiry.', true);
            return;
          }
          const f = res.fields;
          const setF = (col, v) => {
            if (!v) return;
            const el = fieldsDiv.querySelector(`[data-col="${col}"]`);
            if (!el) return;
            if (el.tagName === 'SELECT') {
              const m = Array.from(el.options).find((o) => o.value.toLowerCase() === String(v).toLowerCase());
              if (m) el.value = m.value;
            } else el.value = v;
          };
          setF('Event Name', f.eventName);
          setF('Event Date Start', f.startDate);
          setF('Event Date End', f.endDate || f.startDate);
          setF('Venue', f.venue);
          setF('Street Address', f.streetAddress);
          setF('City', f.city);
          setF('State', f.state);
          setF('Event Type', f.eventType);
          setF('Estimated Fee / Donation', f.estFee);
          setF('Organizer / Contact', f.contactName);
          setF('Contact Email', f.contactEmail);
          setF('Contact Phone', f.contactPhone);
          setF('Notes', f.notes);
          playProtonPowerUp();
          showToast('Form auto-filled from inquiry!');
        });
      }

      const CAT_DEFS = {
        core: {
          title: bucket === 'events' || bucket === 'intake' ? '📅 Schedule, Venue & Event Info' : '📌 Core Details & Identity',
          card: 'border-sky-500/40 bg-sky-950/20',
          hdr: 'text-sky-300 border-sky-500/30',
          lbl: 'text-sky-200/90',
          inp: 'border-sky-500/40 focus:border-sky-400'
        },
        people: {
          title: '👥 People, Coordinators & Contacts',
          card: 'border-violet-500/40 bg-violet-950/20',
          hdr: 'text-violet-300 border-violet-500/30',
          lbl: 'text-violet-200/90',
          inp: 'border-violet-500/40 focus:border-violet-400'
        },
        finance: {
          title: '💰 Financials, Pricing & Budget',
          card: 'border-amber-500/40 bg-amber-950/20',
          hdr: 'text-amber-300 border-amber-500/30',
          lbl: 'text-amber-200/90',
          inp: 'border-amber-500/40 focus:border-amber-400'
        },
        gear: {
          title: '🎒 Gear, Stock, Storage & Status',
          card: 'border-emerald-500/40 bg-emerald-950/20',
          hdr: 'text-emerald-300 border-emerald-500/30',
          lbl: 'text-emerald-200/90',
          inp: 'border-emerald-500/40 focus:border-emerald-400'
        },
        notes: {
          title: '📝 Links, Media & Notes',
          card: 'border-pink-500/40 bg-pink-950/20',
          hdr: 'text-pink-300 border-pink-500/30',
          lbl: 'text-pink-200/90',
          inp: 'border-pink-500/40 focus:border-pink-400'
        }
      };
      function getFieldCatKey(col) {
        const s = String(col || '').toLowerCase();
        if (/(amount|fee|cash|donation|cost|budget|price|value|paid|funding|invoice|zeffy|tax|ein)/.test(s)) return 'finance';
        if (/(coordinator|organizer|contact|full name|email|phone|discord|role|owner|lead|assigned|client|bill to|member name|payer|charity name|vendor|payee)/.test(s)) return 'people';
        if (/(notes|description|summary|purpose|url|photo|receipt|ref|contract|doc|share|sony)/.test(s)) return 'notes';
        if (/(quantity|stock|sku|storage|uniform|gear|equipment|prop|specialty|patch|chevron|dues|reorder|reminder|category|priority|help wanted)/.test(s)) return 'gear';
        return 'core';
      }
      const catBuckets = { core: [], people: [], finance: [], gear: [], notes: [] };
      const catGridMap = {};
      Object.keys(CAT_DEFS).forEach((k) => {
        const cfg = CAT_DEFS[k];
        const sec = document.createElement('div');
        sec.className = `hidden rounded-xl border ${cfg.card} p-3.5 space-y-2.5`;
        sec.innerHTML = `<div class="text-[11px] font-bold uppercase tracking-wider pb-1.5 border-b ${cfg.hdr}">${cfg.title}</div><div class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>`;
        fieldsDiv.appendChild(sec);
        catGridMap[k] = { sec, grid: sec.lastElementChild, cfg };
      });
      let modalHeaders = [...headers];
      if (bucket === 'events') {
        const prefOrder = ['Event Name', 'Start Date', 'End Date', 'Status', 'Year', 'Event Type', 'Venue', 'Street Address', 'City', 'State'];
        const prefSet = new Set(prefOrder);
        modalHeaders = [...prefOrder.filter((x) => modalHeaders.includes(x)), ...modalHeaders.filter((x) => !prefSet.has(x))];
      } else if (bucket === 'intake') {
        const cleaned = modalHeaders.filter((x) => x !== 'Payment Date' && x !== 'Proposed Date' && x !== 'Event Date Start' && x !== 'Event Date End');
        const nameIdx = cleaned.indexOf('Event Name');
        cleaned.splice(nameIdx >= 0 ? nameIdx + 1 : 0, 0, 'Event Date Start', 'Event Date End');
        modalHeaders = cleaned;
      }
      const AUTO_ID_COLS = new Set(['Expense ID', 'Deposit ID', 'Donation ID', 'Dues ID', 'Invoice ID', 'Disbursement ID', 'Charity ID', 'Project ID', 'Doc ID', 'Poll ID', 'Prop ID', 'Raffle ID', 'Auction ID', 'Event ID', 'Intake ID', 'Member ID', 'Feedback ID', 'Alert ID']);
      modalHeaders.forEach((h) => {
        if (AUTO_ID_COLS.has(h)) return;
        if (bucket === 'members' && ['Active RSVPs', 'Onboarding'].includes(h)) return;
        if (bucket === 'intake' && ['Approval Checklist', 'Target Event ID', 'Payment Date'].includes(h)) return;
        if (bucket === 'events' && ['Cashbox', 'Starting Cash', 'Cash Collected', 'Total Cash', 'Digital Donations', 'Zeffy Donations', 'Checklist', 'Location'].includes(h)) return;
        const isLockedFin = bucket === 'events' && currentRole !== 'treasurer' && ['Total Cash', 'Digital Donations', 'Appearance Fee', 'Appearance Paid?'].includes(h);
        const baseLabel = (bucket === 'events' && h === 'Appearance Fee') ? 'Est. Appearance Fee ($)' : ((bucket === 'donations' && h === 'Donation Method') ? 'Donation Type / Method' : h);
        const labelText = isLockedFin ? `${baseLabel} (Treasurer Only)` : baseLabel;
        let val = existing ? (existing[h] || '') : '';
        if (bucket === 'intake' && h === 'Event Date Start' && !val && existing) val = existing['Proposed Date'] || existing['Start Date'] || '';
        if (bucket === 'intake' && h === 'Event Date End' && !val && existing) val = existing['End Date'] || '';
        if (h === 'SONY Approved' || (bucket === 'docs' && h === 'Share with Members')) {
          const low = String(val).trim().toLowerCase();
          if (low === 'true' || low === 'yes') val = 'Yes';
          else if (low === 'false' || low === 'no') val = 'No';
        }
        const wrap = document.createElement('div');
        const ddCfg = getDropdownConfig(bucket, h);

        if (DATE_FIELDS.has(h)) {
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">${escapeHtml(labelText)}</label>
            <input type="date" data-col="${escapeHtml(h)}" value="${escapeHtml((() => { const s = String(val || '').trim(); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}` : ''; })())}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-lime-400" />
          `;
        } else if (bucket === 'expenses' && h === 'Linked Event / Project') {
          wrap.className = 'sm:col-span-2';
          const evList = Array.from(new Set((state.events || []).map((e) => String(e['Event Name'] || '').trim()).filter(Boolean)));
          const prList = Array.from(new Set((state.projects || []).map((pr) => String(pr['Task'] || '').trim()).filter(Boolean)));
          const curStr = String(val || '').trim();
          let initKind = curStr === 'Recurring / Annual' ? 'recurring' : curStr.startsWith('Event:') ? 'event' : curStr.startsWith('Project:') ? 'project' : 'general';
          const initShow = curStr.startsWith('Event:') ? curStr.slice(6).trim() : '';
          const initProj = curStr.startsWith('Project:') ? curStr.slice(8).trim() : '';
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">Link Expense To (Optional Show or Project)</label>
            <input type="hidden" data-col="Linked Event / Project" value="${escapeHtml(curStr || 'General Operating')}" />
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select data-link-kind class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-lime-400">
                <option value="general" ${initKind === 'general' ? 'selected' : ''}>General Operating (No Show/Project)</option>
                <option value="event" ${initKind === 'event' ? 'selected' : ''}>Specific Show / Event</option>
                <option value="project" ${initKind === 'project' ? 'selected' : ''}>Specific Project</option>
                <option value="recurring" ${initKind === 'recurring' ? 'selected' : ''}>Recurring / Annual</option>
              </select>
              <select data-link-show class="${initKind === 'event' ? '' : 'hidden '}w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-lime-400">
                <option value="">-- Select Show / Event --</option>
                ${initShow && !evList.includes(initShow) ? `<option value="${escapeHtml(initShow)}" selected>${escapeHtml(initShow)}</option>` : ''}
                ${evList.map((n) => `<option value="${escapeHtml(n)}" ${n === initShow ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
              </select>
              <select data-link-project class="${initKind === 'project' ? '' : 'hidden '}w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-lime-400">
                <option value="">-- Select Project --</option>
                ${initProj && !prList.includes(initProj) ? `<option value="${escapeHtml(initProj)}" selected>${escapeHtml(initProj)}</option>` : ''}
                ${prList.map((t) => `<option value="${escapeHtml(t)}" ${t === initProj ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
            </div>
          `;
          const hiddenLink = wrap.querySelector('input[data-col="Linked Event / Project"]');
          const kindSel = wrap.querySelector('[data-link-kind]');
          const showSel = wrap.querySelector('[data-link-show]');
          const projSel = wrap.querySelector('[data-link-project]');
          const syncLinkVal = () => {
            const k = kindSel.value;
            showSel.classList.toggle('hidden', k !== 'event');
            projSel.classList.toggle('hidden', k !== 'project');
            if (k === 'event') hiddenLink.value = showSel.value ? `Event: ${showSel.value}` : '';
            else if (k === 'project') hiddenLink.value = projSel.value ? `Project: ${projSel.value}` : '';
            else if (k === 'recurring') hiddenLink.value = 'Recurring / Annual';
            else hiddenLink.value = 'General Operating';
          };
          kindSel.addEventListener('change', syncLinkVal);
          showSel.addEventListener('change', syncLinkVal);
          projSel.addEventListener('change', syncLinkVal);
        } else if (ddCfg) {
          const opts = Array.from(new Set([...(ddCfg.options || []), ...(val ? [val] : [])]));
          const optsHtml = '<option value="">— Select —</option>' +
            opts.map((o) => `<option value="${escapeHtml(o)}" ${o === val ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('') +
            (ddCfg.key ? '<option value="__ADD_NEW__">+ Add new...</option>' : '');

          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">${escapeHtml(labelText)}</label>
            <select data-col="${escapeHtml(h)}" ${isLockedFin ? 'disabled' : ''} class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-lime-400 ${isLockedFin ? 'opacity-60 cursor-not-allowed' : ''}">${optsHtml}</select>
            ${ddCfg.key ? `<div class="add-new-wrap hidden mt-1.5 flex gap-1.5">
              <input type="text" placeholder="New ${escapeHtml(h)}..." class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white" />
              <button type="button" class="px-2.5 py-1 rounded-lg bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Add</button>
            </div>` : ''}
          `;

          if (ddCfg.key) {
            const sel = wrap.querySelector('select');
            const addWrap = wrap.querySelector('.add-new-wrap');
            const addInput = addWrap.querySelector('input');
            const addBtn = addWrap.querySelector('button');

            sel.addEventListener('change', () => {
              if (sel.value === '__ADD_NEW__') {
                addWrap.classList.remove('hidden');
                addInput.focus();
              } else {
                addWrap.classList.add('hidden');
              }
            });

            addBtn.addEventListener('click', () => {
              const newVal = addInput.value.trim();
              if (!newVal) return;
              if (ddCfg.key === '__locations__') {
                if (!state.locations.includes(newVal)) {
                  state.locations.push(newVal);
                  postSheetAction({ action: 'upsertRow', sheetName: 'Storage Locations', rowIndex: null, rowObj: { 'Location ID': 'LOC-' + Date.now().toString().slice(-4), 'Location Name': newVal } });
                }
              } else {
                if (!Array.isArray(state.dropdowns[ddCfg.key])) state.dropdowns[ddCfg.key] = [];
                if (!state.dropdowns[ddCfg.key].includes(newVal)) state.dropdowns[ddCfg.key].push(newVal);
              }
              saveState();
              refreshDatalists();
              const newOpt = document.createElement('option');
              newOpt.value = newVal;
              newOpt.textContent = newVal;
              sel.insertBefore(newOpt, sel.lastElementChild);
              sel.value = newVal;
              addInput.value = '';
              addWrap.classList.add('hidden');
              showToast(`Added "${newVal}" to ${h} options!`);
            });
          }
        } else if (bucket === 'members' && h === 'Patch Achievement') {
          const mYear = getMemberYear();
          const ach = parseAchievements(val, mYear);
          wrap.className = 'sm:col-span-2';
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">Achievements (${escapeHtml(mYear)})</label>
            <input type="hidden" data-col="Patch Achievement" value="${escapeHtml(val)}" />
            <div class="flex flex-wrap items-center gap-4 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2">
              <label class="inline-flex items-center gap-1.5 text-xs text-white cursor-pointer">
                <input type="checkbox" data-modal-ach="patch" ${ach.patch ? 'checked' : ''} class="w-4 h-4 accent-lime-400 rounded" />
                <span>Member Patch (One-Time)</span>
              </label>
              <label class="inline-flex items-center gap-1.5 text-xs text-white cursor-pointer">
                <input type="checkbox" data-modal-ach="giveback" ${ach.giveBack ? 'checked' : ''} class="w-4 h-4 accent-sky-400 rounded" />
                <span>Give Back Patch (One-Time)</span>
              </label>
              <label class="inline-flex items-center gap-1.5 text-xs text-white cursor-pointer">
                <input type="checkbox" data-modal-ach="chevron" ${ach.chevron ? 'checked' : ''} class="w-4 h-4 accent-amber-400 rounded" />
                <span>${escapeHtml(mYear)} Charity Chevron</span>
              </label>
            </div>
          `;
          const hiddenInp = wrap.querySelector('input[data-col="Patch Achievement"]');
          const cbP = wrap.querySelector('[data-modal-ach="patch"]');
          const cbG = wrap.querySelector('[data-modal-ach="giveback"]');
          const cbC = wrap.querySelector('[data-modal-ach="chevron"]');
          const syncHidden = () => {
            let cur = setYearPatch(hiddenInp.value, cbP.checked);
            cur = setGiveBackPatch(cur, cbG.checked);
            cur = setYearChevron(cur, mYear, cbC.checked);
            hiddenInp.value = cur;
          };
          cbP.addEventListener('change', syncHidden);
          cbG.addEventListener('change', syncHidden);
          cbC.addEventListener('change', syncHidden);
        } else if (bucket === 'members' && h === 'Dues Paid') {
          if (existing && isDuesExempt(existing)) return;
          const mYear = getMemberYear();
          const paid = isMemberDuesPaid(val, mYear);
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">${escapeHtml(mYear)} Membership Dues</label>
            <input type="hidden" data-col="Dues Paid" value="${escapeHtml(val)}" />
            <div class="flex items-center gap-3 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2">
              <label class="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                <input type="checkbox" data-modal-dues ${paid ? 'checked' : ''} class="w-4 h-4 accent-sky-400 rounded" />
                <span>${escapeHtml(mYear)} Dues Paid</span>
              </label>
            </div>
          `;
          const hiddenDues = wrap.querySelector('input[data-col="Dues Paid"]');
          const cbD = wrap.querySelector('[data-modal-dues]');
          cbD.addEventListener('change', () => {
            hiddenDues.value = toggleMemberDuesYear(hiddenDues.value, mYear, cbD.checked);
          });
        } else if (h === 'Photo') {
          wrap.className = 'sm:col-span-2';
          const isPdf = isPdfUrl(val);
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">Photo or PDF Receipt (Auto-resized &amp; saved to Workspace Drive folder)</label>
            <input type="hidden" data-col="Photo" value="${escapeHtml(val)}" />
            <div class="bg-slate-950 border border-slate-700 p-3 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-photo-trigger class="px-3.5 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-xs cursor-pointer inline-flex items-center gap-1.5 border border-lime-300 shadow">
                  <span>Upload Photo / PDF</span>
                </button>
                ${bucket === 'expenses' ? `<button type="button" data-ai-scan-receipt class="${val.startsWith('data:') ? '' : 'hidden '}px-3 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs cursor-pointer inline-flex items-center gap-1.5 border border-sky-300 shadow">✨ AI Scan Receipt</button>` : ''}
                <input type="file" accept="image/*,application/pdf,.pdf" data-photo-file class="hidden" />
                <button type="button" data-photo-clear class="${val ? '' : 'hidden '}px-2.5 py-2 rounded-lg bg-slate-800 text-red-400 border border-slate-700 text-xs font-semibold">Remove</button>
              </div>
              <img data-photo-preview src="${(!isPdf && val) ? escapeHtml(getThumbSrc(val)) : ''}" alt="Preview" class="${(!isPdf && val) ? '' : 'hidden '}w-24 h-24 object-cover border border-slate-700" />
              <div data-pdf-preview class="${isPdf ? '' : 'hidden '}text-xs text-sky-300 font-semibold">PDF attached — ready to view/save</div>
              <input type="text" data-photo-url value="${val.startsWith('data:') ? '' : escapeHtml(val)}" placeholder="Or paste an image/PDF URL..." class="w-full bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs text-white" />
            </div>
          `;
          const hiddenInp = wrap.querySelector('input[data-col="Photo"]');
          const fileInp = wrap.querySelector('[data-photo-file]');
          const triggerBtn = wrap.querySelector('[data-photo-trigger]');
          if (triggerBtn && fileInp) triggerBtn.addEventListener('click', () => fileInp.click());
          const urlInp = wrap.querySelector('[data-photo-url]');
          const prevImg = wrap.querySelector('[data-photo-preview]');
          const prevPdf = wrap.querySelector('[data-pdf-preview]');
          const clearBtn = wrap.querySelector('[data-photo-clear]');
          fileInp.addEventListener('change', async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            try {
              const isFilePdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
              if (isFilePdf) {
                const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => res(r.result); r.readAsDataURL(f); });
                hiddenInp.value = dataUrl;
                prevImg.classList.add('hidden');
                prevPdf.textContent = `PDF attached: ${f.name} — will upload to Drive on Save!`;
                prevPdf.classList.remove('hidden');
              } else {
                const dataUrl = await compressImageFile(f, 1200);
                hiddenInp.value = dataUrl;
                prevImg.src = dataUrl;
                prevImg.classList.remove('hidden');
                prevPdf.classList.add('hidden');
              }
              clearBtn.classList.remove('hidden');
              const aiBtn = wrap.querySelector('[data-ai-scan-receipt]');
              if (aiBtn) aiBtn.classList.remove('hidden');
              urlInp.value = '';
              if (bucket === 'expenses' && aiBtn && syncUrl) {
                const vVal = document.querySelector('#record-fields [data-col="Vendor / Payee"]')?.value?.trim();
                const aVal = document.querySelector('#record-fields [data-col="Amount"]')?.value?.trim();
                if (!vVal && !aVal) { aiBtn.click(); }
                else showToast(`${isFilePdf ? 'PDF' : 'High-res photo'} attached — click ✨ AI Scan Receipt or Save!`);
              } else {
                showToast(`${isFilePdf ? 'PDF' : 'High-res photo'} attached — click ✨ AI Scan Receipt or Save!`);
              }
            } catch (err) {
              showToast('Could not read that file.', true);
            }
          });
          urlInp.addEventListener('input', () => {
            const u = urlInp.value.trim();
            hiddenInp.value = u;
            if (u) {
              if (isPdfUrl(u)) { prevImg.classList.add('hidden'); prevPdf.classList.remove('hidden'); }
              else { prevImg.src = getThumbSrc(u); prevImg.classList.remove('hidden'); prevPdf.classList.add('hidden'); }
              clearBtn.classList.remove('hidden');
            } else {
              prevImg.classList.add('hidden');
              prevPdf.classList.add('hidden');
              clearBtn.classList.add('hidden');
            }
          });
          clearBtn.addEventListener('click', () => {
            requestConfirm({
              title: 'Remove Attached File?',
              message: 'Remove the attached photo or receipt from this record? (Click Save afterward to update the sheet.)',
              confirmLabel: 'Yes, Remove',
              tone: 'danger',
              onConfirm: () => {
                hiddenInp.value = '';
                urlInp.value = '';
                fileInp.value = '';
                prevImg.src = '';
                prevImg.classList.add('hidden');
                prevPdf.classList.add('hidden');
                clearBtn.classList.add('hidden');
                const aiBtn = wrap.querySelector('[data-ai-scan-receipt]');
                if (aiBtn) aiBtn.classList.add('hidden');
              }
            });
          });
          const aiScanBtn = wrap.querySelector('[data-ai-scan-receipt]');
          if (aiScanBtn) {
            aiScanBtn.addEventListener('click', async () => {
              const dataUrl = hiddenInp.value || '';
              if (!dataUrl.startsWith('data:')) { showToast('Upload a receipt photo or PDF first.', true); return; }
              if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
              const origTxt = aiScanBtn.textContent;
              aiScanBtn.disabled = true;
              aiScanBtn.textContent = '⏳ Scanning...';
              const res = await postSheetAction({ action: 'scanReceiptWithGemini', dataUrl });
              aiScanBtn.disabled = false;
              aiScanBtn.textContent = origTxt;
              if (!res || !res.ok) {
                showToast((res && res.message) ? res.message : 'Could not scan receipt.', true);
                return;
              }
              const setField = (col, v) => {
                if (!v) return;
                const el = document.querySelector(`#record-fields [data-col="${col}"]`);
                if (!el) return;
                if (el.tagName === 'SELECT') {
                  const match = Array.from(el.options).find((o) => o.value.toLowerCase() === v.toLowerCase());
                  if (match) el.value = match.value;
                } else {
                  el.value = v;
                }
              };
              setField('Vendor / Payee', res.vendor);
              setField('Expense Date', res.date);
              setField('Amount', res.total);
              setField('Category', res.category);
              setField('Purpose / Event Description', res.description);
              playProtonPowerUp();
              showToast(`AI extracted: ${res.vendor || 'Receipt'} ($${res.total || '?'})`);
            });
          }
        } else if (bucket === 'docs' && h === 'URL') {
          wrap.className = 'sm:col-span-2';
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">Document File or URL (Upload/replace file in Drive or paste link)</label>
            <div class="bg-slate-950 border border-slate-700 p-3 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-doc-trigger class="px-3.5 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-xs cursor-pointer inline-flex items-center gap-1.5 border border-lime-300 shadow">
                  <span>Click to Upload Document / PDF</span>
                </button>
                <input type="file" accept=".pdf,.doc,.docx,.txt,.md,image/*,application/pdf" data-doc-file class="hidden" />
                <span data-doc-file-label class="text-xs text-sky-300 hidden"></span>
              </div>
              <input type="text" data-col="URL" value="${escapeHtml(val)}" placeholder="https://docs.google.com/..." class="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-lime-400" />
            </div>
          `;
          const urlInp = wrap.querySelector('input[data-col="URL"]');
          const docFileInp = wrap.querySelector('[data-doc-file]');
          const docTriggerBtn = wrap.querySelector('[data-doc-trigger]');
          if (docTriggerBtn && docFileInp) docTriggerBtn.addEventListener('click', () => docFileInp.click());
          const docLbl = wrap.querySelector('[data-doc-file-label]');
          urlInp.dataset.oldDocUrl = val;
          docFileInp.addEventListener('change', async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            try {
              const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => res(r.result); r.readAsDataURL(f); });
              urlInp.value = dataUrl;
              urlInp.dataset.docFileName = f.name;
              docLbl.textContent = `Ready to upload: ${f.name} (replaces existing doc on Save)`;
              docLbl.classList.remove('hidden');
              showToast(`Attached "${f.name}" — click Save Changes to upload to Documents folder!`);
            } catch (err) {
              showToast('Could not read document file.', true);
            }
          });
        } else if (h === 'Additional Information') {
          wrap.className = 'sm:col-span-2';
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">${escapeHtml(labelText)} (Driving directions, parking, arrival notes — visible to members)</label>
            <textarea rows="4" data-col="${escapeHtml(h)}" placeholder="Add driving directions, parking info, check-in details..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-lime-400">${escapeHtml(val)}</textarea>
          `;
        } else if (['Amount', 'Unit Cost', 'Retail Price', 'Estimated Value', 'Starting Bid', 'Current / Winning Bid', 'Total Cash', 'Digital Donations', 'Zeffy Donations', 'Appearance Fee', 'Starting Cash', 'Cash Collected', 'Deposit Amount', 'Disbursement Amount', 'Estimated Fee / Donation', 'Expected Cost', 'Allocated Budget'].includes(h)) {
          const numVal = String(val || '').replace(/[^0-9.-]/g, '');
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">${escapeHtml(labelText)}</label>
            <div class="relative flex items-center">
              <span class="absolute left-3 text-xs font-bold text-lime-300 pointer-events-none">$</span>
              <input type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" data-col="${escapeHtml(h)}" value="${escapeHtml(numVal)}" ${isLockedFin ? 'readonly' : ''} class="w-full bg-slate-950 border border-slate-700 rounded-lg pl-7 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-lime-400 ${isLockedFin ? 'opacity-60 cursor-not-allowed' : ''}" />
            </div>
          `;
        } else {
          let fieldVal = val;
          if (bucket === 'expenses' && h === 'Expense ID' && index < 0 && !fieldVal) {
            if (currentRole !== 'treasurer') {
              fieldVal = 'EXP-EX-' + Date.now().toString().slice(-5);
            } else {
              const maxNum = (state.expenses || []).reduce((mx, r) => {
                const m = String(r['Expense ID'] || '').match(/(\d+)/);
                return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
              }, 0);
              fieldVal = 'EXP-' + String(maxNum + 1).padStart(3, '0');
            }
          }
          const phMap = {
            'Expense ID': 'e.g., EXP-007',
            'Vendor / Payee': 'e.g., Home Depot, Amazon, Staples',
            'Purpose / Event Description': 'e.g., Booth supplies or event expense',
            'Receipt & Reference': 'e.g., Receipt # or Paid By name',
            'Event Group': 'e.g., Northshore Collector Fest (leave blank if single-day)',
            'Event Name': 'Enter event name...',
            'Venue': 'e.g., RI Convention Center',
            'Street Address': 'e.g., 123 Main Street',
            'City': 'e.g., Boston',
            'Town / City': 'e.g., Boston',
            'Zip Code': 'e.g., 02101',
            'Event Contact Name': 'Primary contact name',
            'Event Contact Phone': 'e.g., (508) 555-1234',
            'Event Contact Email': 'e.g., contact@example.com',
            'Full Name': 'e.g., Peter Venkman',
            'Email Address': 'e.g., member@maghostbusters.com',
            'Secondary Email': 'e.g., personal@gmail.com',
            'Phone Number': 'e.g., (508) 555-1234',
            'Discord Name': 'e.g., Venkman84',
            'Patch Name': 'Name on uniform patch',
            'Year Joined': 'e.g., 2026',
            'Equipment & Pack': 'e.g., HasLab Proton Pack, flight suit, PKE meter',
            'Notes & Specialization': 'e.g., Prop building, event lead, electronics',
            'Relationship': 'e.g., Spouse, Child, Friend',
            'Sponsoring Member': 'e.g., David Silva',
            'Title': 'Document title...',
            'Category': 'e.g., Procedural Documents',
            'Audience': 'e.g., All Members or Executive Board',
            'URL': 'https://docs.google.com/...',
            'Equipment / Prop Name': 'e.g., Containment Unit, Ghost Trap',
            'Primary Handler': 'Member responsible for this item',
            'Notes & Specifications': 'Dimensions, power needs, repair notes...',
            'Prop ID': 'e.g., MAGB-PR-15',
            'Item SKU': 'e.g., MAGB-M-40',
            'Item Name': 'Enter item name...',
            'Quantity in Stock': 'e.g., 25',
            'Quantity': 'e.g., 1',
            'Donor': 'Donor name or organization',
            'Winning Bidder': 'Bidder name (if sold)',
            'Notes': 'Internal notes...'
          };
          const ph = phMap[h] || `Enter ${h}...`;
          wrap.innerHTML = `
            <label class="block text-[11px] font-medium text-slate-400 mb-1">${escapeHtml(labelText)}</label>
            <input type="text" data-col="${escapeHtml(h)}" value="${escapeHtml(fieldVal)}" placeholder="${escapeHtml(ph)}" ${isLockedFin ? 'readonly' : ''} class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-lime-400 ${isLockedFin ? 'opacity-60 cursor-not-allowed' : ''}" />
          `;
        }
        const ck = getFieldCatKey(h);
        const target = catGridMap[ck];
        target.sec.classList.remove('hidden');
        if (/(notes|description|summary|purpose|venue|address|photo|url|receipt|ref|uniform|gear|specialty|items)/i.test(h)) {
          wrap.classList.add('sm:col-span-2');
        }
        wrap.querySelectorAll('label').forEach((lb) => {
          lb.className = `block text-[11px] font-semibold mb-1 ${target.cfg.lbl}`;
        });
        wrap.querySelectorAll('input, select, textarea').forEach((inp) => {
          inp.className = inp.className.replace('border-slate-700', target.cfg.inp).replace('focus:border-lime-400', '');
        });
        target.grid.appendChild(wrap);
      });

      if (bucket === 'events') {
        const feeInp = fieldsDiv.querySelector('[data-col="Appearance Fee"]');
        const paidSel = fieldsDiv.querySelector('[data-col="Appearance Paid?"]');
        const paidWrap = paidSel ? paidSel.closest('div') : null;
        const syncPaidVis = () => {
          if (!feeInp || !paidWrap) return;
          const feeVal = parseFloat(String(feeInp.value || '0').replace(/[^0-9.-]/g, '')) || 0;
          if (feeVal <= 0) {
            paidWrap.classList.add('hidden');
          } else {
            paidWrap.classList.remove('hidden');
          }
        };
        syncPaidVis();
        if (feeInp) feeInp.addEventListener('input', syncPaidVis);
      }

      document.getElementById('record-modal').classList.remove('hidden');
    }

    let pendingConfirmAction = null;
    function requestConfirm({ title = 'Confirm Action', message = 'Are you sure?', confirmLabel = 'Confirm', tone = 'danger', onConfirm = null } = {}) {
      pendingConfirmAction = onConfirm;
      const modal = document.getElementById('delete-confirm-modal');
      const card = document.getElementById('delete-modal-card');
      const titleEl = document.getElementById('delete-modal-title');
      const descEl = document.getElementById('delete-modal-desc');
      const confirmBtn = document.getElementById('btn-confirm-delete');
      if (titleEl) titleEl.textContent = title;
      if (descEl) descEl.textContent = message;
      if (confirmBtn) {
        confirmBtn.textContent = confirmLabel;
        confirmBtn.className = tone === 'warning'
          ? 'px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs'
          : 'px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs';
      }
      if (card) {
        card.className = tone === 'warning'
          ? 'bg-slate-900 border border-amber-400/50 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl'
          : 'bg-slate-900 border border-red-500/40 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl';
      }
      if (modal) modal.classList.remove('hidden');
    }

    function requestDelete(bucket, index, label) {
      requestConfirm({
        title: 'Confirm Delete',
        message: `Are you sure you want to permanently delete "${label}" from ${SHEET_MAP[bucket]}?`,
        confirmLabel: 'Yes, Delete',
        tone: 'danger',
        onConfirm: () => deleteRecord(bucket, index)
      });
    }

    document.getElementById('btn-cancel-delete').addEventListener('click', () => {
      pendingDelete = null;
      pendingConfirmAction = null;
      document.getElementById('delete-confirm-modal').classList.add('hidden');
    });

    document.getElementById('btn-confirm-delete').addEventListener('click', () => {
      const fn = pendingConfirmAction;
      pendingDelete = null;
      pendingConfirmAction = null;
      document.getElementById('delete-confirm-modal').classList.add('hidden');
      if (typeof fn === 'function') fn();
    });

    function deleteRecord(bucket, index) {
      const rec = state[bucket][index];
      if (!rec) return;
      state[bucket].splice(index, 1);
      if (rec._row) {
        (state[bucket] || []).forEach((item) => {
          if (item && item._row && Number(item._row) > Number(rec._row)) {
            item._row = Number(item._row) - 1;
          }
        });
      }
      saveState();
      refreshDatalists();
      if (window.magbDb && typeof window.magbFbIsLive === 'function' && window.magbFbIsLive() && typeof MAGB_SHEET_TO_COL !== 'undefined') {
        const delCol = MAGB_SHEET_TO_COL[SHEET_MAP[bucket]];
        if (delCol && typeof fbSafeDocId === 'function') {
          const delDocId = fbSafeDocId(rec, delCol, rec._row || 0);
          if (delDocId) window.magbDb.collection(delCol).doc(delDocId).delete().catch((_e) => console.warn('FB deleteRecord mirror:', _e));
        }
      }
      if (rec._row) postSheetAction({ action: 'deleteRow', sheetName: SHEET_MAP[bucket], rowIndex: rec._row });
      if (bucket === 'storageLocations') {
        state.locations = Array.from(new Set((state.storageLocations || []).map((x) => String(x['Location Name'] || '').trim()).filter((n) => n && n !== '__ADD_NEW__'))).sort((a, b) => a.localeCompare(b));
        refreshDatalists();
        if (typeof renderStorageLocations === 'function') renderStorageLocations();
      }
      showToast(`Deleted from ${SHEET_MAP[bucket]}.`);
      render();
    }

    function openSplitModal(bucket, index) {
      const item = state[bucket][index];
      const qtyKey = bucket === 'inventory' ? 'Quantity in Stock' : 'Quantity';
      const currentQty = parseInt(item[qtyKey] || '0', 10);
      if (currentQty <= 1) {
        showToast('Need at least 2 in stock to split across storage areas (use Edit to move 1 item).', true);
        return;
      }
      splitCtx = { bucket, index, qtyKey, currentQty };
      document.getElementById('split-modal-desc').textContent = `Moving part of "${item['Item Name']}" (currently ${currentQty} at ${item['Storage Location'] || 'Unassigned'}).`;
      const qtyInput = document.getElementById('split-qty');
      qtyInput.max = currentQty - 1;
      qtyInput.value = Math.floor(currentQty / 2);
      const locSel = document.getElementById('split-target-loc');
      locSel.innerHTML = '<option value="">— Select Storage Location —</option>' +
        state.locations.map((l) => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('') +
        '<option value="__ADD_NEW__">+ Add new...</option>';
      document.getElementById('split-new-loc-wrap').classList.add('hidden');
      const _snl = document.getElementById('split-new-loc-input');
      if (_snl) _snl.value = '';
      document.getElementById('split-modal').classList.remove('hidden');
    }

    document.getElementById('record-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!modalCtx) return;
      const { bucket, index, rowNum } = modalCtx;
      const obj = index >= 0 ? { ...state[bucket][index] } : {};
      document.querySelectorAll('#record-fields [data-col]').forEach((el) => {
        if (bucket === 'events' && currentRole !== 'treasurer' && ['Total Cash', 'Digital Donations', 'Appearance Fee', 'Appearance Paid?'].includes(el.dataset.col)) {
          return;
        }
        let v = el.value.trim();
        if (v === '__ADD_NEW__') {
          const typedNew = (el.parentElement?.querySelector('.add-new-wrap input')?.value || '').trim();
          if (typedNew) {
            v = typedNew;
            if (el.dataset.col === 'Storage Location' && !state.locations.includes(typedNew)) {
              state.locations.push(typedNew);
              postSheetAction({ action: 'upsertRow', sheetName: 'Storage Locations', rowIndex: null, rowObj: { 'Location ID': 'LOC-' + Date.now().toString().slice(-4), 'Location Name': typedNew } });
              refreshDatalists();
            }
          } else {
            v = '';
          }
        }
        obj[el.dataset.col] = v;
      });
      if (index >= 0) {
        state[bucket][index] = obj;
      } else {
        state[bucket].unshift(obj);
      }
      if (bucket === 'donations') {
        if (!obj['Donation ID']) {
          const maxD = (state.donations || []).reduce((mx, r) => {
            const m = String(r['Donation ID'] || '').match(/(\d+)/);
            return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
          }, 0);
          obj['Donation ID'] = 'DON-' + String(maxD + 1).padStart(3, '0');
        }
        const mLow = String(obj['Donation Method'] || '').toLowerCase();
        const evName = String(obj['Associated Event'] || '').trim();
        if (mLow.includes('appearance') && evName && evName !== 'General / Unassigned') {
          const targetEv = (state.events || []).find((ev) => String(ev['Event Name'] || '').trim().toLowerCase() === evName.toLowerCase());
          if (targetEv) {
            targetEv['Appearance Paid?'] = 'Yes';
            postSheetAction({ action: 'upsertRow', sheetName: 'Events', rowIndex: targetEv._row || null, rowObj: targetEv });
          }
        }
      }
      if (bucket === 'members' && index < 0) {
        if (!obj['Member ID']) {
          const maxM = (state.members || []).reduce((mx, r) => {
            const m = String(r['Member ID'] || '').match(/(\d+)/);
            return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
          }, 0);
          obj['Member ID'] = 'MEM-' + String(maxM + 1).padStart(3, '0');
        }
        if (!obj['Status']) obj['Status'] = 'Active';
      }
      if (bucket === 'polls') {
        if (!obj['Poll ID']) {
          const maxP = (state.polls || []).reduce((mx, r) => {
            const m = String(r['Poll ID'] || '').match(/(\d+)/);
            return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
          }, 0);
          obj['Poll ID'] = 'POLL-' + String(maxP + 1).padStart(3, '0');
        }
        if (!obj['Status']) obj['Status'] = 'Open';
        if (!obj['Created Date']) obj['Created Date'] = TODAY_ISO;
      }
      if (bucket === 'intake') {
        if (!obj['Intake ID']) {
          const maxI = (state.intake || []).reduce((mx, r) => {
            const m = String(r['Intake ID'] || '').match(/(\d+)/);
            return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
          }, 0);
          obj['Intake ID'] = 'INT-' + String(maxI + 1).padStart(3, '0');
        }
        if (obj['Event Date Start']) obj['Proposed Date'] = obj['Event Date Start'];
        if (!obj['Stage']) obj['Stage'] = 'New Request';
      }
      if (bucket === 'events') {
        if (!obj['Event ID']) {
          const maxE = (state.events || []).reduce((mx, r) => {
            const m = String(r['Event ID'] || '').match(/(\d+)/);
            return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
          }, 0);
          obj['Event ID'] = 'EVT-' + String(maxE + 1).padStart(3, '0');
        }
        const composedLoc = [obj['Street Address'], obj['City'], obj['State']].filter(Boolean).join(', ');
        if (composedLoc) obj['Location'] = composedLoc;
        if (obj['Start Date'] && obj['Start Date'].length >= 4) {
          const yr = obj['Start Date'].slice(0, 4);
          obj['Year'] = yr;
          eventYear = yr;
        }
        state.events.sort((a, b) => (normIsoDate(b['Start Date']) || '0000-00-00').localeCompare(normIsoDate(a['Start Date']) || '0000-00-00'));
        populateYearSelect();
      }
      saveState();
      refreshDatalists();
      const urlEl = document.querySelector('#record-fields [data-col="URL"]');
      const extraDocMeta = (bucket === 'docs' && urlEl && urlEl.dataset.docFileName) ? { docFileName: urlEl.dataset.docFileName, oldDocUrl: urlEl.dataset.oldDocUrl || '' } : {};
      postSheetAction({ action: 'upsertRow', sheetName: SHEET_MAP[bucket], rowIndex: rowNum, rowObj: obj, ...extraDocMeta }).then((res) => {
        if (res && res.row) { obj._row = res.row; saveState(); }
      });
      if (bucket === 'expenses' && currentRole !== 'treasurer') {
        state.expenses = [];
      }
      document.getElementById('record-modal').classList.add('hidden');
      if (bucket === 'storageLocations') {
        state.storageLocations = (state.storageLocations || []).filter((x) => String(x['Location Name'] || '').trim() && String(x['Location Name'] || '').trim() !== '__ADD_NEW__');
        state.locations = Array.from(new Set(state.storageLocations.map((x) => String(x['Location Name'] || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
        refreshDatalists();
        if (typeof renderStorageLocations === 'function') renderStorageLocations();
      }
      showToast((bucket === 'expenses' && currentRole !== 'treasurer') ? 'Expense submitted for Treasurer review!' : `Saved to ${SHEET_MAP[bucket]}!`);
      render();
    });

    document.getElementById('split-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!splitCtx) return;
      const { bucket, index, qtyKey, currentQty } = splitCtx;
      const moveQty = parseInt(document.getElementById('split-qty').value, 10);
      let targetLoc = document.getElementById('split-target-loc').value.trim();
      if (targetLoc === '__ADD_NEW__') {
        const newLocInp = document.getElementById('split-new-loc-input');
        const customLoc = (newLocInp?.value || '').trim();
        if (!customLoc) {
          showToast('Type the new storage location name before splitting.', true);
          newLocInp?.focus();
          return;
        }
        if (!state.locations.includes(customLoc)) {
          state.locations.push(customLoc);
          postSheetAction({ action: 'upsertRow', sheetName: 'Storage Locations', rowIndex: null, rowObj: { 'Location ID': 'LOC-' + Date.now().toString().slice(-4), 'Location Name': customLoc } });
        }
        refreshDatalists();
        if (newLocInp) newLocInp.value = '';
        targetLoc = customLoc;
      }
      if (!moveQty || moveQty < 1 || moveQty >= currentQty || !targetLoc) {
        showToast('Enter a valid quantity less than the current stock.', true);
        return;
      }
      const orig = state[bucket][index];
      orig[qtyKey] = String(currentQty - moveQty);
      const splitCopy = { ...orig, [qtyKey]: String(moveQty), 'Storage Location': targetLoc };
      delete splitCopy._row;
      state[bucket].splice(index + 1, 0, splitCopy);

      saveState();
      postSheetAction({ action: 'upsertRow', sheetName: SHEET_MAP[bucket], rowIndex: orig._row, rowObj: orig });
      postSheetAction({ action: 'upsertRow', sheetName: SHEET_MAP[bucket], rowIndex: null, forceAppend: true, rowObj: splitCopy }).then((res) => {
        if (res && res.row) { splitCopy._row = res.row; saveState(); }
      });
      document.getElementById('split-modal').classList.add('hidden');
      showToast(`Split ${moveQty} to ${targetLoc}!`);
      render();
    });

    function updateSyncButtonVisibility() {
      const btn = document.getElementById('btn-open-sync');
      const refBtn = document.getElementById('btn-manual-refresh');
      if (syncUrl) {
        btn.classList.add('hidden');
        if (refBtn) refBtn.classList.remove('hidden');
      } else {
        btn.classList.remove('hidden');
        if (refBtn) refBtn.classList.add('hidden');
      }
    }
    function markSyncedNow() {
      const lbl = document.getElementById('sync-status-label');
      if (lbl) {
        const d = new Date();
        lbl.textContent = 'Synced ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    }

    // Listeners
    document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.getElementById('filter-upcoming').addEventListener('click', () => {
      eventFilter = 'upcoming';
      document.getElementById('filter-upcoming').className = 'px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-800 text-white whitespace-nowrap';
      document.getElementById('filter-all').className = 'px-3 py-1.5 text-xs font-semibold rounded-md text-slate-400 hover:text-white whitespace-nowrap';
      renderEvents();
    });
    document.getElementById('filter-all').addEventListener('click', () => {
      eventFilter = 'all';
      document.getElementById('filter-all').className = 'px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-800 text-white whitespace-nowrap';
      document.getElementById('filter-upcoming').className = 'px-3 py-1.5 text-xs font-semibold rounded-md text-slate-400 hover:text-white whitespace-nowrap';
      renderEvents();
    });

    document.getElementById('event-year-select').addEventListener('change', (e) => { eventYear = e.target.value; renderEvents(); });
    document.getElementById('event-sort-select')?.addEventListener('change', renderEvents);
    document.getElementById('event-search').addEventListener('input', renderEvents);
    document.getElementById('merch-search').addEventListener('input', renderMerch);
    document.getElementById('props-search').addEventListener('input', renderProps);
    document.getElementById('props-loc-filter').addEventListener('change', renderProps);
    document.getElementById('props-cond-filter').addEventListener('change', renderProps);
    document.getElementById('btn-add-prop').addEventListener('click', () => openRecordModal('props', -1));
    document.getElementById('raffle-search').addEventListener('input', renderRaffles);
    document.getElementById('member-search').addEventListener('input', renderMembers);
    document.getElementById('member-sort').addEventListener('change', renderMembers);
    document.getElementById('docs-search').addEventListener('input', renderDocs);

    document.getElementById('btn-add-event').addEventListener('click', () => openRecordModal('events', -1));
    document.getElementById('btn-add-merch').addEventListener('click', () => openRecordModal('inventory', -1));
    document.getElementById('btn-add-raffle').addEventListener('click', () => openRecordModal('raffles', -1));
    document.getElementById('btn-add-basket').addEventListener('click', () => openRecordModal('baskets', -1));
    document.getElementById('btn-add-auction').addEventListener('click', () => openRecordModal('auctions', -1));
    document.getElementById('auction-search').addEventListener('input', renderAuctions);
    document.querySelectorAll('[data-raffle-sub]').forEach((b) => b.addEventListener('click', () => switchRaffleSubTab(b.dataset.raffleSub)));
    document.querySelectorAll('[data-merch-sub]').forEach((b) => b.addEventListener('click', () => switchMerchSubTab(b.dataset.merchSub)));
    document.querySelectorAll('[data-income-pill]').forEach((b) => b.addEventListener('click', () => switchIncomePill(b.dataset.incomePill)));
    document.querySelectorAll('[data-mem-sub]').forEach((b) => b.addEventListener('click', () => switchMemberSubTab(b.dataset.memSub)));
    document.querySelectorAll('[data-inv-sub]').forEach((b) => b.addEventListener('click', () => switchInventorySubTab(b.dataset.invSub)));
    document.querySelectorAll('[data-sp-sub]').forEach((b) => b.addEventListener('click', () => switchSetsProjectsSubTab(b.dataset.spSub)));
    document.querySelectorAll('[data-fin-sub]').forEach((b) => b.addEventListener('click', () => switchFinanceSubTab(b.dataset.finSub)));
    document.getElementById('btn-close-basket').addEventListener('click', () => document.getElementById('basket-modal').classList.add('hidden'));
    document.getElementById('btn-cancel-basket').addEventListener('click', () => document.getElementById('basket-modal').classList.add('hidden'));
    document.getElementById('btn-add-expense').addEventListener('click', () => openRecordModal('expenses', -1));
    document.getElementById('btn-scan-expense')?.addEventListener('click', () => { openRecordModal('expenses', -1); document.querySelector('#record-fields [data-photo-file]')?.click(); });
    document.getElementById('btn-header-scan-expense')?.addEventListener('click', () => { openRecordModal('expenses', -1); document.querySelector('#record-fields [data-photo-file]')?.click(); });
    document.getElementById('btn-add-member').addEventListener('click', () => openRecordModal('members', -1));
    document.getElementById('btn-add-project').addEventListener('click', () => openRecordModal('projects', -1));
    document.getElementById('proj-search').addEventListener('input', renderProjects);
    document.getElementById('proj-hide-done').addEventListener('change', renderProjects);
    document.getElementById('proj-sort').addEventListener('change', renderProjects);
    document.getElementById('proj-funding-filter')?.addEventListener('change', renderProjects);
    document.getElementById('finance-year-select')?.addEventListener('change', () => {
      if (finSubTab === 'expenses') renderExpenses();
      else renderTreasury();
    });
    document.getElementById('member-year-select')?.addEventListener('change', () => renderMembers());


    document.getElementById('btn-scan-rockland-emails')?.addEventListener('click', async () => {
        if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
        showToast('Scanning Zeffy confirmation emails...');
        const res = await postSheetAction({ action: 'syncFinanceAlerts', daysBack: 30 });
        if (res && typeof res.addedDonations === 'number') {
          showToast(`Zeffy sync complete: +${res.addedDonations} donations, +${res.addedDues || 0} dues (${res.skipped || 0} skipped).`);
          loadSheetData();
        } else {
          showToast('Zeffy email sync triggered — refreshing sheet...');
        }
      });
      document.getElementById('btn-install-rockland-trigger')?.addEventListener('click', async () => {
        if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
        const res = await postSheetAction({ action: 'installFinanceTrigger' });
        if (res && res.ok) {
          if (!state.financeSyncMeta) state.financeSyncMeta = {};
          state.financeSyncMeta.triggerActive = true;
          renderTreasury();
        }
        showToast((res && res.message) ? res.message : 'Hourly Rockland & Zeffy email auto-sync trigger enabled!');
      });
      document.getElementById('btn-save-bank-bal')?.addEventListener('click', () => {
      const val = parseFloat(document.getElementById('verified-bank-input')?.value || '');
      if (isNaN(val)) { showToast('Enter a valid bank balance amount'); return; }
      const asOf = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      state.verifiedBank = { balance: val, asOf };
      postSheetAction({ action: 'saveBankBalance', balance: val, asOf });
      playProtonPowerUp();
      renderTreasury();
      showToast(`Verified Rockland Trust balance updated (${fmtMoney(val)})`);
    });
    document.getElementById('proj-filter-all').addEventListener('click', () => {
      projFilter = 'all';
      document.getElementById('proj-filter-all').className = 'px-3 py-1.5 text-xs font-semibold bg-slate-800 text-white';
      document.getElementById('proj-filter-help').className = 'px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-pink-300';
      renderProjects();
    });
    document.getElementById('proj-filter-help').addEventListener('click', () => {
      projFilter = 'help';
      document.getElementById('proj-filter-help').className = 'px-3 py-1.5 text-xs font-semibold bg-pink-500/20 text-pink-300';
      document.getElementById('proj-filter-all').className = 'px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white';
      renderProjects();
    });
    document.getElementById('btn-add-doc').addEventListener('click', () => openRecordModal('docs', -1));

    document.getElementById('btn-close-photo-modal').addEventListener('click', () => document.getElementById('photo-modal').classList.add('hidden'));

    // === v1.7.69 AI ASSISTANT HANDLERS ===
    let aiOutputCtx = null;
    async function runAiOutputModal() {
      if (!aiOutputCtx) return;
      const txtEl = document.getElementById('ai-output-text');
      const modeBar = document.getElementById('ai-draft-mode-bar');
      txtEl.value = '✨ Thinking with Gemini...';
      if (aiOutputCtx.type === 'eventDraft') {
        modeBar.classList.remove('hidden');
        modeBar.querySelectorAll('[data-ai-mode]').forEach((b) => {
          const active = b.dataset.aiMode === aiOutputCtx.mode;
          b.className = active ? 'px-3 py-1 rounded-lg text-xs font-bold bg-lime-400 text-slate-950' : 'px-3 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700';
        });
        const evt = aiOutputCtx.evt;
        const title = evt['Event Name'] || '';
        const rsvpNames = (state.rsvps || []).filter((r) => String(r['Event Name'] || '').trim().toLowerCase() === title.trim().toLowerCase() && String(r['Response'] || '').toLowerCase() === 'yes').map((r) => r['Member Name']);
        const propNames = String(evt['Checklist'] || '').split('|').map((s) => s.split(':')[0].trim()).filter(Boolean);
        const res = await postSheetAction({ action: 'aiDraftEventPost', mode: aiOutputCtx.mode, eventObj: evt, rsvpNames, propNames });
        txtEl.value = (res && res.ok) ? res.draft : ((res && res.message) ? res.message : 'Could not generate draft.');
      } else if (aiOutputCtx.type === 'boardSummary') {
        modeBar.classList.add('hidden');
        const res = await postSheetAction({ action: 'aiSummarizeBoardReport', kind: aiOutputCtx.kind, itemsSummary: aiOutputCtx.itemsSummary });
        txtEl.value = (res && res.ok) ? res.summary : ((res && res.message) ? res.message : 'Could not generate summary.');
      }
    }
    function openAiEventDraftModal(evt) {
      if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
      aiOutputCtx = { type: 'eventDraft', evt, mode: 'crew' };
      document.getElementById('ai-output-title').textContent = `✨ Draft Post — ${evt['Event Name'] || 'Event'}`;
      document.getElementById('ai-output-modal').classList.remove('hidden');
      runAiOutputModal();
    }
    function openAiFeedbackSummaryModal() {
      if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
      const lines = (state.feedback || []).slice(0, 60).map((f) => `[${f.event}] (${f.author || 'Member'}): ${f.text}`);
      if (!lines.length) { showToast('No feedback comments yet to summarize.', true); return; }
      aiOutputCtx = { type: 'boardSummary', kind: 'feedback', itemsSummary: lines.join('\n') };
      document.getElementById('ai-output-title').textContent = '✨ AI Event Feedback Board Summary';
      document.getElementById('ai-output-modal').classList.remove('hidden');
      runAiOutputModal();
    }
    document.getElementById('btn-ai-fin-summary')?.addEventListener('click', () => {
      if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
      const lines = [
        `Finance Year Filter: ${document.getElementById('finance-year-select')?.value || CURRENT_YEAR}`,
        `Verified Bank Balance: ${document.getElementById('stat-bank-verified')?.textContent || 'Not set'}`,
        `Total Expenses: ${document.getElementById('stat-exp-total')?.textContent || '$0.00'}`,
        `Bank Deposits: ${fmtMoney((state.deposits || []).reduce((s, r) => s + parseMoney(r['Amount']), 0))}`,
        `Direct Donations: ${fmtMoney((state.donations || []).reduce((s, r) => s + parseMoney(r['Amount']), 0))}`,
        `Charity Disbursements: ${fmtMoney((state.disbursements || []).reduce((s, r) => s + parseMoney(r['Amount']), 0))}`,
        `Dues Collected: ${document.getElementById('stat-dues-total')?.textContent || '$0.00'} (${document.getElementById('stat-dues-paid')?.textContent || '0'} paid, ${document.getElementById('stat-dues-unpaid')?.textContent || '0'} unpaid)`
      ];
      aiOutputCtx = { type: 'boardSummary', kind: 'finance', itemsSummary: lines.join('\n') };
      document.getElementById('ai-output-title').textContent = '✨ AI Finance Board Summary';
      document.getElementById('ai-output-modal').classList.remove('hidden');
      runAiOutputModal();
    });
    document.querySelectorAll('#ai-draft-mode-bar [data-ai-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!aiOutputCtx || aiOutputCtx.type !== 'eventDraft') return;
        aiOutputCtx.mode = btn.dataset.aiMode;
        runAiOutputModal();
      });
    });
    document.getElementById('btn-ai-regenerate')?.addEventListener('click', runAiOutputModal);
    document.getElementById('btn-ai-copy')?.addEventListener('click', async () => {
      const txt = document.getElementById('ai-output-text')?.value || '';
      if (!txt) return;
      try { await navigator.clipboard.writeText(txt); showToast('Copied to clipboard!'); } catch (e) { showToast('Select text and copy manually.', true); }
    });
    document.getElementById('btn-close-ai-output')?.addEventListener('click', () => document.getElementById('ai-output-modal').classList.add('hidden'));

    // Statement Scanner Modal
    let aiStmtDataUrl = '';
    let aiStmtParsed = [];
    let aiStmtEndBal = '';
    let aiStmtAsOf = '';
    document.getElementById('btn-open-ai-statement')?.addEventListener('click', () => {
      aiStmtDataUrl = ''; aiStmtParsed = []; aiStmtEndBal = ''; aiStmtAsOf = '';
      document.getElementById('ai-stmt-filename').textContent = '';
      document.getElementById('ai-stmt-paste').value = '';
      document.getElementById('ai-stmt-bal-note').textContent = '';
      document.getElementById('ai-stmt-results').classList.add('hidden');
      document.getElementById('btn-ai-stmt-import').classList.add('hidden');
      document.getElementById('ai-statement-modal').classList.remove('hidden');
    });
    ['btn-close-ai-stmt', 'btn-cancel-ai-stmt'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => document.getElementById('ai-statement-modal').classList.add('hidden'));
    });
    document.getElementById('btn-ai-stmt-upload')?.addEventListener('click', () => document.getElementById('ai-stmt-file')?.click());
    document.getElementById('ai-stmt-file')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      document.getElementById('ai-stmt-filename').textContent = f.name;
      aiStmtDataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => res(r.result); r.readAsDataURL(f); });
      showToast(`Attached ${f.name} — click ✨ Scan Statement`);
    });
    document.getElementById('btn-ai-stmt-scan')?.addEventListener('click', async () => {
      if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
      const source = document.getElementById('ai-stmt-source').value;
      const rawText = document.getElementById('ai-stmt-paste').value.trim();
      if (!aiStmtDataUrl && !rawText) { showToast('Upload a statement file or paste text first.', true); return; }
      const btn = document.getElementById('btn-ai-stmt-scan');
      const orig = btn.textContent;
      btn.disabled = true; btn.textContent = '⏳ Scanning...';
      const res = await postSheetAction({ action: 'aiParseStatement', source, dataUrl: aiStmtDataUrl, rawText });
      btn.disabled = false; btn.textContent = orig;
      if (!res || !res.ok) { showToast((res && res.message) ? res.message : 'Statement scan failed.', true); return; }
      aiStmtParsed = res.transactions || [];
      aiStmtEndBal = res.endingBalance || '';
      aiStmtAsOf = res.asOfDate || '';
      document.getElementById('ai-stmt-bal-note').textContent = aiStmtEndBal ? `Ending Balance: ${fmtMoney(aiStmtEndBal)}${aiStmtAsOf ? ' (' + aiStmtAsOf + ')' : ''}` : '';
      const listEl = document.getElementById('ai-stmt-list');
      listEl.innerHTML = aiStmtParsed.length ? aiStmtParsed.map((tx, i) => `
        <label class="flex items-start gap-2.5 p-2 bg-slate-950 border border-slate-800 rounded-lg text-xs cursor-pointer">
          <input type="checkbox" data-stmt-idx="${i}" checked class="mt-0.5 w-4 h-4 accent-lime-400 shrink-0" />
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center justify-between gap-1">
              <span class="font-bold text-white">${escapeHtml(tx.name || 'Transaction')}</span>
              <span class="font-bold ${tx.type === 'expense' ? 'text-amber-300' : 'text-lime-300'}">${tx.type === 'expense' ? '-' : '+'}${fmtMoney(tx.amount || 0)}</span>
            </div>
            <p class="text-[11px] text-slate-400">${escapeHtml(tx.date || '')} • <span class="uppercase">${escapeHtml(tx.type || '')}</span> • ${escapeHtml(tx.category || '')}</p>
          </div>
        </label>
      `).join('') : '<p class="text-xs text-slate-400 italic">No transactions detected.</p>';
      document.getElementById('ai-stmt-results').classList.remove('hidden');
      document.getElementById('btn-ai-stmt-import').classList.toggle('hidden', aiStmtParsed.length === 0);
    });
    document.getElementById('btn-ai-stmt-toggle-all')?.addEventListener('click', () => {
      const boxes = Array.from(document.querySelectorAll('#ai-stmt-list [data-stmt-idx]'));
      const allChecked = boxes.every((b) => b.checked);
      boxes.forEach((b) => { b.checked = !allChecked; });
    });
    document.getElementById('btn-ai-stmt-import')?.addEventListener('click', async () => {
      const boxes = Array.from(document.querySelectorAll('#ai-stmt-list [data-stmt-idx]:checked'));
      let imported = 0;
      for (const b of boxes) {
        const tx = aiStmtParsed[Number(b.dataset.stmtIdx)];
        if (!tx) continue;
        const amt = parseFloat(String(tx.amount || 0).replace(/[^0-9.-]/g, '')) || 0;
        if (amt <= 0) continue;
        const dt = tx.date || TODAY_ISO;
        if (tx.type === 'expense') {
          const row = { 'Expense ID': 'EXP-AI-' + Date.now().toString().slice(-4) + imported, 'Expense Date': dt, 'Vendor / Payee': tx.name || 'Vendor', 'Category': tx.category || 'Other', 'Purpose / Event Description': tx.notes || 'Imported from statement', 'Amount': amt.toFixed(2), 'Payment Method': 'Rockland Trust **6440' };
          state.expenses.unshift(row);
          postSheetAction({ action: 'upsertRow', sheetName: 'Expenses', rowIndex: null, rowObj: row });
        } else if (tx.type === 'deposit') {
          const row = { 'Deposit ID': 'DEP-AI-' + Date.now().toString().slice(-4) + imported, 'Date': dt, 'Year': dt.slice(0, 4), 'Source': tx.name || 'Deposit', 'Channel': tx.category || 'Other', 'Account': 'Rockland Trust **6440', 'Amount': amt.toFixed(2), 'Notes': tx.notes || 'Imported from statement' };
          state.deposits.unshift(row);
          postSheetAction({ action: 'upsertRow', sheetName: 'Bank Deposits', rowIndex: null, rowObj: row });
        } else if (tx.type === 'dues') {
          const row = { 'Dues ID': 'DUE-AI-' + Date.now().toString().slice(-4) + imported, 'Member Name': tx.name || 'Zeffy Payer', 'Payer Email': tx.email || '', 'Dues Year': dt.slice(0, 4), 'Amount': amt.toFixed(2), 'Payment Date': dt, 'Payment Method': 'Zeffy', 'Match Status': 'Unmatched', 'Notes': tx.notes || 'Imported from Zeffy statement' };
          state.dues.unshift(row);
          postSheetAction({ action: 'upsertRow', sheetName: 'Membership Dues', rowIndex: null, rowObj: row });
        } else {
          const row = { 'Donation ID': 'DON-AI-' + Date.now().toString().slice(-4) + imported, 'Donation Date': dt, 'Date': dt, 'Year': dt.slice(0, 4), 'Donor / Source': tx.name || 'Zeffy Supporter', 'Channel': 'Zeffy', 'Donation Type': 'Zeffy', 'Amount': amt.toFixed(2), 'Notes': tx.notes || tx.category || 'Imported from Zeffy statement' };
          state.donations.unshift(row);
          postSheetAction({ action: 'upsertRow', sheetName: 'Donations', rowIndex: null, rowObj: row });
        }
        imported++;
      }
      if (aiStmtEndBal && document.getElementById('ai-stmt-source').value === 'rockland') {
        const balNum = parseFloat(aiStmtEndBal);
        if (!isNaN(balNum)) {
          state.verifiedBank = { balance: balNum, asOf: aiStmtAsOf || TODAY_ISO };
          postSheetAction({ action: 'saveBankBalance', balance: balNum, asOf: aiStmtAsOf || TODAY_ISO });
        }
      }
      saveState();
      render();
      document.getElementById('ai-statement-modal').classList.add('hidden');
      playProtonPowerUp();
      showToast(`Imported ${imported} statement transactions!`);
    });

    // Smart Zeffy Dues AI Matcher
    document.getElementById('btn-ai-match-dues')?.addEventListener('click', async () => {
      if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
      const unmatchedRows = (state.dues || []).filter((d) => String(d['Match Status'] || '').toLowerCase() === 'unmatched').map((d) => ({
        duesId: d['Dues ID'] || '',
        payerName: d['Member Name'] || '',
        payerEmail: d['Payer Email'] || '',
        amount: d['Amount'] || ''
      }));
      if (!unmatchedRows.length) { showToast('No unmatched Zeffy dues right now.'); return; }
      const memberRoster = (state.members || []).filter((m) => { const st = String(m['Status'] || '').toLowerCase(); const mt = String(m['Membership'] || '').trim().toLowerCase(); return (mt === 'executive' || mt === 'member') && st !== 'inactive' && st !== 'former' && st !== 'removed' && st !== 'disgraced'; }).map((m) => ({
        name: m['Full Name'] || '',
        email: m['Email'] || ''
      }));
      const btn = document.getElementById('btn-ai-match-dues');
      const orig = btn.textContent;
      btn.disabled = true; btn.textContent = '⏳ Matching...';
      const res = await postSheetAction({ action: 'aiMatchZeffyDues', unmatchedRows, memberRoster });
      btn.disabled = false; btn.textContent = orig;
      if (!res || !res.ok) { showToast((res && res.message) ? res.message : 'AI matching failed.', true); return; }
      const matches = res.matches || [];
      let applied = 0;
      matches.forEach((m) => {
        if (!m.suggestedMember) return;
        const sel = Array.from(document.querySelectorAll('#dues-unmatched-list select')).find((s) => {
          const rowTxt = s.closest('div')?.parentElement?.textContent || '';
          return m.payerName && rowTxt.includes(m.payerName);
        });
        if (sel) {
          const opt = Array.from(sel.options).find((o) => o.value === m.suggestedMember);
          if (opt) { sel.value = opt.value; applied++; }
        }
      });
      playProtonPowerUp();
      showToast(applied ? `AI pre-selected ${applied} member match(es) — review and click Link!` : 'No clear member matches found.');
    });

        document.getElementById('btn-close-record').addEventListener('click', () => document.getElementById('record-modal').classList.add('hidden'));
    document.getElementById('btn-cancel-record').addEventListener('click', () => document.getElementById('record-modal').classList.add('hidden'));
    document.getElementById('split-target-loc').addEventListener('change', (e) => {
      const wrap = document.getElementById('split-new-loc-wrap');
      if (e.target.value === '__ADD_NEW__') {
        wrap.classList.remove('hidden');
        document.getElementById('split-new-loc-input').focus();
      } else {
        wrap.classList.add('hidden');
      }
    });
    document.getElementById('btn-add-split-loc').addEventListener('click', () => {
      const inp = document.getElementById('split-new-loc-input');
      const val = inp.value.trim();
      if (!val) return;
      if (!state.locations.includes(val)) {
        state.locations.push(val);
        postSheetAction({ action: 'upsertRow', sheetName: 'Storage Locations', rowIndex: null, rowObj: { 'Location ID': 'LOC-' + Date.now().toString().slice(-4), 'Location Name': val } });
      }
      refreshDatalists();
      const sel = document.getElementById('split-target-loc');
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      sel.insertBefore(opt, sel.lastElementChild);
      sel.value = val;
      inp.value = '';
      document.getElementById('split-new-loc-wrap').classList.add('hidden');
      showToast(`Added "${val}" to Storage Locations!`);
    });

    document.getElementById('btn-close-split').addEventListener('click', () => document.getElementById('split-modal').classList.add('hidden'));
    document.getElementById('btn-cancel-split').addEventListener('click', () => document.getElementById('split-modal').classList.add('hidden'));

    const THEME_KEY = 'magb_theme_v1';
    const SFX_KEY = 'magb_sfx_v1';
    const GLITCH_KEY = 'magb_glitch_v1';
    try {
      const savedSfx = localStorage.getItem(SFX_KEY);
      if (savedSfx !== null) sfxEnabled = savedSfx === '1';
      const savedGlitch = localStorage.getItem(GLITCH_KEY);
      if (savedGlitch !== null) glitchEnabled = savedGlitch === '1';
    } catch (e) {}

    function applyTheme(mode) {
      const norm = mode === 'hardcore' ? 'synthwave' : (mode === 'nostromo' ? 'default' : mode);
      const valid = ['default', 'synthwave', 'gb1984', 'gb1989', 'gb2016', 'rgb'];
      const m = valid.includes(norm) ? norm : 'default';
      document.body.classList.remove('light-mode', 'synthwave-hardcore-mode');
      document.body.classList.remove('nostromo-mode');
      document.body.classList.toggle('synthwave-mode', m === 'synthwave');
      document.body.classList.toggle('gb1984-mode', m === 'gb1984');
      document.body.classList.toggle('gb1989-mode', m === 'gb1989');
      document.body.classList.toggle('gb2016-mode', m === 'gb2016');
      document.body.classList.toggle('rgb-mode', m === 'rgb');
      const activeCls = 'px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-700 bg-lime-400 text-slate-950';
      const idleCls = 'px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-700 bg-slate-800 text-slate-200';
      valid.forEach((k) => {
        const b = document.getElementById('btn-theme-' + k);
        if (b) b.className = m === k ? activeCls : idleCls;
      });
      try { localStorage.setItem(THEME_KEY, m); } catch (e) {}
    }

    function updateSfxButton() {
      const btn = document.getElementById('btn-toggle-sfx');
      if (!btn) return;
      btn.textContent = sfxEnabled ? 'ON' : 'OFF';
      btn.className = sfxEnabled
        ? 'px-3 py-1.5 text-xs pixel-font rounded-lg border border-slate-700 bg-lime-400 text-slate-950 font-bold'
        : 'px-3 py-1.5 text-xs pixel-font rounded-lg border border-slate-700 bg-slate-800 text-slate-300 font-bold';
    }

    function updateGlitchButton() {
      const btn = document.getElementById('btn-toggle-glitch');
      if (!btn) return;
      btn.textContent = glitchEnabled ? 'ON' : 'OFF';
      btn.className = glitchEnabled
        ? 'px-3 py-1.5 text-xs pixel-font rounded-lg border border-slate-700 bg-lime-400 text-slate-950 font-bold'
        : 'px-3 py-1.5 text-xs pixel-font rounded-lg border border-slate-700 bg-slate-800 text-slate-300 font-bold';
    }

    try { applyTheme(localStorage.getItem(THEME_KEY) || 'default'); } catch (e) { applyTheme('default'); }
    updateSfxButton();
    updateGlitchButton();

    document.getElementById('btn-header-guide')?.addEventListener('click', () => {
      document.getElementById('guide-modal')?.classList.remove('hidden');
    });
    document.getElementById('btn-open-settings').addEventListener('click', () => {
      if (!isAppAdmin) return;
      const gemBox = document.getElementById('settings-gemini-box');
      const gemStat = document.getElementById('gemini-key-status');
      if (gemBox) gemBox.classList.toggle('hidden', !isAppAdmin);
      if (gemStat && state.financeSyncMeta && state.financeSyncMeta.hasGeminiKey) {
        gemStat.innerHTML = '<span class="text-emerald-300 font-semibold">✓ Gemini API key saved</span> — paste a new key anytime to replace it.';
      }
      updateSfxButton();
      updateGlitchButton();
      document.getElementById('settings-modal').classList.remove('hidden');
    });
    document.getElementById('btn-open-guide').addEventListener('click', () => {
      document.getElementById('settings-modal').classList.add('hidden');
      document.getElementById('guide-modal').classList.remove('hidden');
    });
    document.getElementById('btn-close-guide').addEventListener('click', () => {
      document.getElementById('guide-modal').classList.add('hidden');
    });
    document.getElementById('settings-modal').addEventListener('click', (e) => { if (e.target && e.target.id === 'settings-modal') document.getElementById('settings-modal').classList.add('hidden'); });
    document.getElementById('btn-save-gemini-key')?.addEventListener('click', async () => {
      const inp = document.getElementById('gemini-api-key-input');
      const apiKey = (inp?.value || '').trim();
      if (!apiKey) { showToast('Paste your Gemini API key first.', true); return; }
      const res = await postSheetAction({ action: 'saveGeminiApiKey', apiKey });
      if (res && res.ok) {
        if (inp) inp.value = '';
        if (!state.financeSyncMeta) state.financeSyncMeta = {};
        state.financeSyncMeta.hasGeminiKey = true;
        const gemStat = document.getElementById('gemini-key-status');
        if (gemStat) gemStat.innerHTML = '<span class="text-emerald-300 font-semibold">✓ Gemini API key saved</span> — AI Receipt Scanner is ready!';
        playProtonPowerUp();
      }
      showToast((res && res.message) ? res.message : 'Gemini API key saved!');
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      document.getElementById('settings-modal').classList.add('hidden');
    });
    document.getElementById('btn-toggle-sfx').addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      try { localStorage.setItem(SFX_KEY, sfxEnabled ? '1' : '0'); } catch (e) {}
      updateSfxButton();
      if (sfxEnabled) play8BitBeep(784, 0.08);
    });
    document.getElementById('btn-toggle-glitch').addEventListener('click', () => {
      glitchEnabled = !glitchEnabled;
      try { localStorage.setItem(GLITCH_KEY, glitchEnabled ? '1' : '0'); } catch (e) {}
      updateGlitchButton();
      if (sfxEnabled) play8BitBeep(glitchEnabled ? 880 : 440, 0.08);
    });
    document.getElementById('btn-theme-default').addEventListener('click', () => applyTheme('default'));
    // Nostromo skin retired (thank you for your service, xenomorph!)
    document.getElementById('btn-theme-synthwave')?.addEventListener('click', () => applyTheme('synthwave'));
    const LANG_KEY = 'magb_lang_v1';
    const SUMERIAN_MAP = {
      'Events & RSVP': 'GOZER-GIG & ZUUL',
      'Event Comments': 'SHANDOR-SCRIBE',
      'Members': 'CLORTHO-CLAN',
      'Projects': 'TEMPLE-BUILDS',
      'Docs': 'CUNEIFORM-DOCS',
      'Merch': 'ECTO-WARES',
      'Raffles': 'GIFT-OF-GOZER',
      'Expenses': 'TRIBUTE-COSTS',
      'Treasury': 'GOZER-VAULT',
      'Settings': 'KEYMASTER',
      'Sync Setup': 'GATEKEEPER',
      'Upcoming': 'COMING-REIGN',
      'All Events': 'ALL-EPOCHS',
      'Quick Links:': 'PORTALS:',
      'MAGB Site': 'TEMPLE-SITE',
      'Donate': 'OFFERINGS',
      'Merch Store': 'RELIC-BAZAAR',
      'Save RSVP': 'SEAL-OATH',
      'Member Events, RSVPs & Dispatch Board': 'SUMERIAN TABLET OF ZUUL & DISPATCH',
      'Executive Operations & Containment Portal': 'GOZERIAN HIGH COUNCIL & CONTAINMENT',
      'Needs Help!': 'SUMMON-AID!',
      'Hide Completed': 'SEAL-PAST-AGES',
      '+ Add Project': '+ CARVE-TABLET',
      '+ New Event': '+ SUMMON-GIG',
      'Sort Entries': 'ORDER-CLAY',
      'Bank Deposits': 'UR-COFFERS',
      'Charity Disbursements': 'SACRED-TITHES',
      'Charities': 'TEMPLES'
    };
    const SUMER_SYL = ['DINGIR', 'ZUUL', 'GOZER', 'KUR', 'ENLIL', 'UR', 'GAL', 'NAM', 'SHANDOR', 'CLORTHO', 'KI', 'ME', 'GISH', 'NIBIRU'];
    function toFauxSumerian(txt) {
      const t = txt.trim();
      if (!t) return txt;
      if (SUMERIAN_MAP[t]) return SUMERIAN_MAP[t];
      return t.split(/\s+/).map((w, i) => {
        let h = i * 7;
        for (let c = 0; c < w.length; c++) h = (h * 31 + w.charCodeAt(c)) >>> 0;
        return SUMER_SYL[h % SUMER_SYL.length] + '-' + SUMER_SYL[(h >>> 3) % SUMER_SYL.length];
      }).join(' ');
    }

    let currentLang = 'en';
    function applyLanguage(lang) {
      currentLang = lang === 'sumerian' ? 'sumerian' : 'en';
      const enBtn = document.getElementById('btn-lang-en');
      const sumBtn = document.getElementById('btn-lang-sumerian');
      if (enBtn && sumBtn) {
        enBtn.className = currentLang === 'en'
          ? 'px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-700 bg-lime-400 text-slate-950'
          : 'px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-700 bg-slate-800 text-slate-200';
        sumBtn.className = currentLang === 'sumerian'
          ? 'px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-700 bg-lime-400 text-slate-950'
          : 'px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-700 bg-slate-800 text-slate-200';
      }
      const targets = document.querySelectorAll('h2, h3, h4, .nav-tab, header p, #btn-open-sync, #btn-open-settings span, #filter-upcoming, #filter-all, label, button[type="submit"]');
      targets.forEach((el) => {
        if (el.closest('[data-no-sumerian="1"]') || el.closest('pre')) return;
        const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.nodeValue.trim());
        if (!textNodes.length) return;
        if (!el.dataset.origEn) el.dataset.origEn = textNodes.map((n) => n.nodeValue).join(' ').trim();
        const targetText = currentLang === 'sumerian' ? toFauxSumerian(el.dataset.origEn) : el.dataset.origEn;
        textNodes[0].nodeValue = targetText;
        for (let i = 1; i < textNodes.length; i++) textNodes[i].nodeValue = '';
      });
      try { localStorage.setItem(LANG_KEY, currentLang); } catch (e) {}
    }

    document.getElementById('btn-lang-en').addEventListener('click', () => applyLanguage('en'));
    document.getElementById('btn-lang-sumerian').addEventListener('click', () => {
      applyLanguage('sumerian');
      if (sfxEnabled) play8BitBeep(330, 0.14);
    });
    try { if (localStorage.getItem(LANG_KEY) === 'sumerian') applyLanguage('sumerian'); } catch (e) {}
    document.getElementById('btn-open-sync').addEventListener('click', () => {
      document.getElementById('sync-url-input').value = syncUrl;
      document.getElementById('sync-modal').classList.remove('hidden');
    });
    document.getElementById('btn-close-sync').addEventListener('click', () => document.getElementById('sync-modal').classList.add('hidden'));
    document.getElementById('btn-save-sync').addEventListener('click', () => {
      const val = document.getElementById('sync-url-input').value.trim();
      if (!val.startsWith('https://script.google.com/')) {
        showToast('Please enter a valid https://script.google.com/... URL.', true);
        return;
      }
      syncUrl = val;
      try { localStorage.setItem(EXEC_SYNC_KEY, val); } catch (e) {}
      document.getElementById('sync-modal').classList.add('hidden');
      updateSyncButtonVisibility();
      syncFromSheet(true);
    });
    document.getElementById('btn-add-deposit').addEventListener('click', () => openRecordModal('deposits', -1));
    document.getElementById('btn-add-donation').addEventListener('click', () => openRecordModal('donations', -1));
    document.getElementById('btn-add-disbursement').addEventListener('click', () => openRecordModal('disbursements', -1));
    document.getElementById('btn-add-charity').addEventListener('click', () => openRecordModal('charities', -1));
    document.getElementById('charities-search').addEventListener('input', renderTreasury);
    document.getElementById('treasury-sort').addEventListener('change', renderTreasury);


    let checklistEventIdx = -1;
    let checklistWorkingItems = [];

    function parseEventChecklist(raw) {
      const s = String(raw || '').trim();
      if (!s || s === 'NONE') return [];
      return s.split('|').filter(Boolean).map((entry) => {
        const [name, done, cat] = entry.split(':');
        return { name: (name || '').trim(), packed: done === '1', category: (cat || 'Props').trim() };
      }).filter((x) => x.name);
    }

    function renderChecklistModalItems() {
      const container = document.getElementById('checklist-items-container');
      container.innerHTML = '';
      checklistWorkingItems.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'bg-slate-950 border border-slate-800 px-3 py-2 flex items-center justify-between gap-3';
        row.innerHTML = `
          <label class="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
            <input type="checkbox" data-chk-include="${idx}" ${item.selected ? 'checked' : ''} class="w-4 h-4 accent-lime-400 shrink-0" />
            <div class="min-w-0">
              <p class="text-xs font-bold text-white truncate">${escapeHtml(item.name)}</p>
              <p class="text-[11px] text-slate-400 truncate">${escapeHtml(item.category)}${item.location ? ' • ' + escapeHtml(item.location) : ''}${item.condition ? ' • ' + escapeHtml(item.condition) : ''}</p>
            </div>
          </label>
          <label class="flex items-center gap-1.5 text-[11px] font-semibold shrink-0 cursor-pointer ${item.selected ? 'text-lime-300' : 'text-slate-500'}">
            <input type="checkbox" data-chk-packed="${idx}" ${item.packed ? 'checked' : ''} ${!item.selected ? 'disabled' : ''} class="w-3.5 h-3.5 accent-sky-400" />
            <span>Packed</span>
          </label>
        `;
        row.querySelector('[data-chk-include]').addEventListener('change', (e) => {
          checklistWorkingItems[idx].selected = e.target.checked;
          if (!e.target.checked) checklistWorkingItems[idx].packed = false;
          renderChecklistModalItems();
        });
        row.querySelector('[data-chk-packed]').addEventListener('change', (e) => {
          checklistWorkingItems[idx].packed = e.target.checked;
        });
        container.appendChild(row);
      });
    }

    function openChecklistModal(eventIdx) {
      const evt = state.events[eventIdx];
      if (!evt) return;
      checklistEventIdx = eventIdx;
      document.getElementById('checklist-modal-subtitle').textContent = `${evt['Event Name'] || 'Event'} (${formatDate(evt['Start Date'])})`;
      const existing = parseEventChecklist(evt['Checklist']);
      const existingMap = new Map(existing.map((x) => [x.name.toLowerCase(), x]));

      checklistWorkingItems = (state.props || []).map((p) => {
        const name = (p['Equipment / Prop Name'] || '').trim();
        const match = existingMap.get(name.toLowerCase());
        if (match) existingMap.delete(name.toLowerCase());
        return {
          name,
          category: (p['Category'] || 'Props').trim(),
          location: (p['Storage Location'] || '').trim(),
          condition: (p['Operational Condition'] || '').trim(),
          selected: !!match,
          packed: match ? match.packed : false
        };
      });
      existingMap.forEach((extra) => {
        checklistWorkingItems.push({
          name: extra.name,
          category: extra.category || 'Custom',
          location: 'Custom Item',
          condition: '',
          selected: true,
          packed: extra.packed
        });
      });

      renderChecklistModalItems();
      document.getElementById('checklist-modal').classList.remove('hidden');
    }

    document.getElementById('btn-close-checklist').addEventListener('click', () => document.getElementById('checklist-modal').classList.add('hidden'));
    document.getElementById('btn-cancel-checklist').addEventListener('click', () => document.getElementById('checklist-modal').classList.add('hidden'));
    document.getElementById('btn-add-custom-checklist').addEventListener('click', () => {
      const inp = document.getElementById('checklist-custom-input');
      const val = inp.value.trim();
      if (!val) return;
      checklistWorkingItems.push({ name: val, category: 'Custom', location: 'Custom Item', condition: '', selected: true, packed: false });
      inp.value = '';
      renderChecklistModalItems();
    });
    document.getElementById('btn-save-checklist').addEventListener('click', () => {
      if (checklistEventIdx < 0) return;
      const evt = state.events[checklistEventIdx];
      const chosen = checklistWorkingItems.filter((x) => x.selected);
      const serialized = chosen.length
        ? chosen.map((x) => `${x.name}:${x.packed ? '1' : '0'}:${x.category}`).join('|')
        : 'NONE';
      evt['Checklist'] = serialized;
      saveState();

      postSheetAction({ action: 'upsertRow', sheetName: 'Events', rowIndex: evt._row || null, rowObj: evt });
      document.getElementById('checklist-modal').classList.add('hidden');
      showToast(`Saved set piece checklist for "${evt['Event Name'] || 'Event'}"!`);
      renderEvents();
    });

    // --- Google Cloud OAuth Sign-In Gate (GitHub Pages) & Role Permissions ---
    const DEFAULT_OAUTH_CLIENT_ID = '255247102438-n55cva4lpf0stisui8nts23dun6h5jj6.apps.googleusercontent.com';
    const OAUTH_CID_KEY = 'magb_exec_oauth_client_id_v1';
    const OAUTH_TOK_KEY = 'magb_exec_id_token_v1';
    const OAUTH_EXP_KEY = 'magb_exec_token_exp_v1';
    let execOAuthClientId = (() => {
      try { return localStorage.getItem(OAUTH_CID_KEY) || DEFAULT_OAUTH_CLIENT_ID; } catch (e) { return DEFAULT_OAUTH_CLIENT_ID; }
    })();
    let execIdToken = (() => {
      try { return localStorage.getItem(OAUTH_TOK_KEY) || sessionStorage.getItem(OAUTH_TOK_KEY) || ''; } catch (e) { return ''; }
    })();
    let execTokenExp = (() => {
      try { return Number(localStorage.getItem(OAUTH_EXP_KEY) || sessionStorage.getItem(OAUTH_EXP_KEY) || 0) || 0; } catch (e) { return 0; }
    })();
    function saveExecToken(tok, expMs) {
      execIdToken = tok || '';
      execTokenExp = Number(expMs) || 0;
      try {
        if (execIdToken) {
          localStorage.setItem(OAUTH_TOK_KEY, execIdToken);
          sessionStorage.setItem(OAUTH_TOK_KEY, execIdToken);
          if (execTokenExp) {
            localStorage.setItem(OAUTH_EXP_KEY, String(execTokenExp));
            sessionStorage.setItem(OAUTH_EXP_KEY, String(execTokenExp));
          } else {
            localStorage.removeItem(OAUTH_EXP_KEY);
            sessionStorage.removeItem(OAUTH_EXP_KEY);
          }
        } else {
          localStorage.removeItem(OAUTH_TOK_KEY);
          sessionStorage.removeItem(OAUTH_TOK_KEY);
          localStorage.removeItem(OAUTH_EXP_KEY);
          sessionStorage.removeItem(OAUTH_EXP_KEY);
        }
      } catch (e) {}
    }

    applyRolePermissions();
    refreshDatalists();
    populateYearSelect();
    updateSyncButtonVisibility();
    render();
    if (syncUrl) {
      if (isAppsScriptHost() || (execIdToken && !isExecTokenExpired(execIdToken))) {
        if (!isAppsScriptHost() && Array.isArray(state.events) && state.events.length > 0 && typeof hideExecLoginGate === 'function') {
          hideExecLoginGate();
          const authBadgeBoot = document.getElementById('exec-auth-badge');
          const bootEmail = typeof getSignedInExecEmail === 'function' ? getSignedInExecEmail() : '';
          if (bootEmail && ADMIN_EMAILS_UI.includes(bootEmail.trim().toLowerCase())) {
            isAppAdmin = true;
            applyExecRolePermissions();
          }
          if (authBadgeBoot && bootEmail) {
            authBadgeBoot.textContent = (isAppAdmin ? '👑 ' : currentRole === 'treasurer' ? '💰 ' : '🔒 ') + bootEmail;
            authBadgeBoot.classList.remove('hidden');
          }
          const lblBoot = document.getElementById('sync-status-label');
          if (lblBoot) lblBoot.textContent = 'Updating...';
        }
        syncFromSheet(false);
      }
      setInterval(() => {
        if (Date.now() - (window.__lastLocalWriteAt || 0) < 8000) return;
        if (navigator.onLine && (isAppsScriptHost() || (execIdToken && !isExecTokenExpired(execIdToken)))) {
          syncFromSheet(false);
        }
      }, 60000);
    }
  


    (function autoSelectCurrentYear() {
      const curYr = String(new Date().getFullYear());
      ['member-year-select', 'finance-year-select', 'event-year-select'].forEach((id) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        if (!Array.from(sel.options).some((o) => o.value === curYr)) {
          const opt = document.createElement('option');
          opt.value = curYr;
          opt.textContent = 'Year: ' + curYr;
          const allOpt = Array.from(sel.options).find((o) => o.value === 'ALL');
          if (allOpt) sel.insertBefore(opt, allOpt);
          else sel.appendChild(opt);
        }
        sel.value = curYr;
      });
    })();

    // --- Etsy Orders CSV & AI Monthly Report Importer ---
    let etsyPendingUpdates = [];
    let etsyPendingOrders = [];
    let etsyAiDataUrl = '';
    const ETSY_IMPORTED_KEY = 'magb_etsy_imported_orders';

    function getKnownEtsyOrderIds() {
      const ids = new Set();
      try {
        const saved = JSON.parse(localStorage.getItem(ETSY_IMPORTED_KEY) || '[]');
        if (Array.isArray(saved)) saved.forEach((id) => { if (id) ids.add(String(id).trim()); });
      } catch (e) {}
      (state.donations || []).forEach((d) => {
        const txt = String(d['Notes'] || '') + ' ' + String(d['Donor / Source'] || '');
        const matches = txt.match(/Etsy\s*#(\d{6,})/ig) || [];
        matches.forEach((m) => {
          const num = m.replace(/[^0-9]/g, '');
          if (num) ids.add(num);
        });
      });
      return ids;
    }

    function saveKnownEtsyOrderIds(newIds) {
      if (!newIds.length) return;
      const cur = getKnownEtsyOrderIds();
      newIds.forEach((id) => { if (id) cur.add(String(id).trim()); });
      try { localStorage.setItem(ETSY_IMPORTED_KEY, JSON.stringify(Array.from(cur).slice(-500))); } catch (e) {}
    }

    function parseEtsyCsvText(text) {
      const lines = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim());
      if (lines.length < 2) return [];
      const parseLine = (line) => {
        const out = [];
        let cur = '', inQ = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
            else inQ = !inQ;
          } else if (ch === ',' && !inQ) {
            out.push(cur.trim()); cur = '';
          } else cur += ch;
        }
        out.push(cur.trim());
        return out;
      };
      const hdrs = parseLine(lines[0]).map((h) => h.toLowerCase());
      const iTitle = hdrs.findIndex((h) => h.includes('item name') || h === 'title' || h.includes('listing'));
      const iQty = hdrs.findIndex((h) => h === 'quantity' || h.includes('qty'));
      const iVar = hdrs.findIndex((h) => h.includes('variation'));
      const iSku = hdrs.findIndex((h) => h === 'sku');
      const iOrder = hdrs.findIndex((h) => h.includes('order id') || h === 'order' || h.includes('receipt'));
      const iDate = hdrs.findIndex((h) => h.includes('sale date') || h === 'date');
      const iPrice = hdrs.findIndex((h) => h === 'item total' || h === 'price' || h.includes('order total'));
      const iBuyer = hdrs.findIndex((h) => h.includes('buyer') || h.includes('ship name'));
      if (iTitle < 0) return [];
      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseLine(lines[i]);
        const title = cols[iTitle] || '';
        const qty = Math.max(1, parseInt(cols[iQty >= 0 ? iQty : -1] || '1', 10) || 1);
        const variation = iVar >= 0 ? (cols[iVar] || '') : '';
        const sku = iSku >= 0 ? (cols[iSku] || '') : '';
        const orderId = iOrder >= 0 ? String(cols[iOrder] || '').replace(/[^0-9]/g, '') : '';
        const date = iDate >= 0 ? (cols[iDate] || '') : '';
        const price = iPrice >= 0 ? String(cols[iPrice] || '').replace(/[^0-9.]/g, '') : '';
        const buyer = iBuyer >= 0 ? (cols[iBuyer] || '') : '';
        if (title) rows.push({ orderId, date, title, qty, variation, sku, price, buyer });
      }
      return rows;
    }

    function matchEtsyItemToInventory(row) {
      const inv = state.inventory || [];
      const tLow = ((row.title || '') + ' ' + (row.variation || '')).toLowerCase();
      if (tLow.includes('giclee') || tLow.includes('all nighter') || tLow.includes('cute little spud') || tLow.includes('teepublic')) {
        return { pod: true, targets: [] };
      }
      const findBest = (keywords) => {
        const etsyMatches = inv.filter((it) => {
          const loc = String(it['Storage Location'] || '').toLowerCase();
          const name = String(it['Item Name'] || '').toLowerCase();
          return loc.includes('etsy') && keywords.every((k) => name.includes(k));
        });
        if (etsyMatches.length) return etsyMatches[0];
        const anyMatches = inv.filter((it) => keywords.every((k) => String(it['Item Name'] || '').toLowerCase().includes(k)));
        return anyMatches[0] || null;
      };
      if (tLow.includes('fan pack')) {
        const targets = [
          findBest(['lanyard']),
          findBest(['patch']),
          tLow.includes('coffee') ? findBest(['bustin', 'enamel']) : findBest(['enamel']),
          findBest(['button']),
          findBest(['sticker'])
        ].filter(Boolean);
        return { pod: false, bundle: true, targets };
      }
      if (row.sku) {
        const bySku = inv.find((it) => String(it['Item SKU'] || '').trim().toLowerCase() === String(row.sku).trim().toLowerCase());
        if (bySku) return { pod: false, targets: [bySku] };
      }
      let target = null;
      if (tLow.includes('lanyard')) target = findBest(['lanyard']);
      else if (tLow.includes('enamel') && tLow.includes('coffee')) target = findBest(['bustin', 'enamel']);
      else if (tLow.includes('enamel')) target = findBest(['enamel']);
      else if (tLow.includes('metal button')) target = findBest(['metal', 'button']);
      else if (tLow.includes('plastic button')) target = findBest(['plastic', 'button']);
      else if (tLow.includes('button')) target = findBest(['button']);
      else if (tLow.includes('wristband') || tLow.includes('band')) target = findBest(['band']);
      else if (tLow.includes('sticker')) target = findBest(['sticker']);
      else if (tLow.includes('patch')) target = findBest(['patch']);
      return { pod: false, targets: target ? [target] : [] };
    }

    function previewEtsyRows(rows) {
      const listEl = document.getElementById('etsy-preview-list');
      const sumEl = document.getElementById('etsy-preview-summary');
      const applyBtn = document.getElementById('btn-apply-etsy-import');
      listEl.innerHTML = '';
      etsyPendingUpdates = [];
      etsyPendingOrders = [];
      if (!rows || !rows.length) {
        sumEl.textContent = 'No valid Etsy order rows found.';
        applyBtn.disabled = true;
        return;
      }
      const knownIds = getKnownEtsyOrderIds();
      const deductMap = new Map();
      let podCount = 0, unmatched = 0, dupCount = 0;
      rows.forEach((r) => {
        const oid = String(r.orderId || '').replace(/[^0-9]/g, '');
        if (oid && knownIds.has(oid)) {
          dupCount++;
          listEl.innerHTML += `<div class="bg-slate-950/60 border border-slate-800 rounded px-3 py-1.5 text-slate-400 flex items-center justify-between gap-2"><span>Duplicate skipped: <strong>#${escapeHtml(oid)}</strong> — ${escapeHtml(r.title)}</span><span class="px-1.5 py-0.5 text-[10px] bg-slate-800 rounded">Already Imported</span></div>`;
          return;
        }
        etsyPendingOrders.push({ ...r, orderId: oid });
        const m = matchEtsyItemToInventory(r);
        if (m.pod) { podCount++; return; }
        if (!m.targets.length) {
          unmatched++;
          listEl.innerHTML += `<div class="bg-amber-950/30 border border-amber-500/30 rounded px-3 py-1.5 text-amber-300">Unmatched: ${escapeHtml(r.title)} (qty ${r.qty}${oid ? ` • #${escapeHtml(oid)}` : ''})</div>`;
          return;
        }
        m.targets.forEach((it) => {
          const cur = deductMap.get(it) || 0;
          deductMap.set(it, cur + (parseInt(r.qty, 10) || 1));
        });
      });
      deductMap.forEach((deductQty, it) => {
        const oldQ = parseInt(it['Quantity in Stock'] || '0', 10) || 0;
        const newQ = Math.max(0, oldQ - deductQty);
        etsyPendingUpdates.push({ item: it, deductQty, oldQ, newQ });
        listEl.innerHTML += `<div class="bg-slate-950 border border-slate-800 rounded px-3 py-1.5 flex items-center justify-between gap-2"><span class="text-white font-semibold">${escapeHtml(it['Item Name'])} <span class="text-slate-400 font-normal">(${escapeHtml(it['Storage Location'] || '')})</span></span><span class="text-lime-300 font-bold">${oldQ} → ${newQ} (-${deductQty})</span></div>`;
      });
      sumEl.textContent = `${etsyPendingUpdates.length} SKU(s) to update • ${dupCount} duplicate(s) skipped • ${podCount} POD • ${unmatched} unmatched`;
      applyBtn.disabled = etsyPendingUpdates.length === 0 && etsyPendingOrders.length === 0;
    }

    function previewEtsyImport() {
      const txt = document.getElementById('etsy-csv-paste').value;
      previewEtsyRows(parseEtsyCsvText(txt));
    }

    async function runAiEtsyParse() {
      if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
      const rawText = document.getElementById('etsy-csv-paste').value.trim();
      if (!etsyAiDataUrl && !rawText) { showToast('Upload a PDF/CSV/image or paste Etsy report text first.', true); return; }
      const btn = document.getElementById('btn-ai-parse-etsy');
      const prevTxt = btn.textContent;
      btn.disabled = true;
      btn.textContent = '✨ Parsing with Gemini...';
      const res = await postSheetAction({ action: 'aiParseStatement', source: 'etsy', dataUrl: etsyAiDataUrl, rawText });
      btn.disabled = false;
      btn.textContent = prevTxt;
      if (!res || !res.ok) { showToast((res && res.message) || 'AI Etsy parse failed.', true); return; }
      const orders = (res.orders || []).map((o) => ({
        orderId: String(o.orderId || '').replace(/[^0-9]/g, ''),
        date: String(o.date || '').trim(),
        title: String(o.title || '').trim(),
        variation: String(o.variation || '').trim(),
        sku: String(o.sku || '').trim(),
        qty: Math.max(1, parseInt(o.qty || '1', 10) || 1),
        price: String(o.price || '').replace(/[^0-9.]/g, ''),
        buyer: String(o.buyer || '').trim()
      })).filter((o) => o.title);
      previewEtsyRows(orders);
      showToast(`Gemini parsed ${orders.length} Etsy item row(s)!`);
    }

    document.getElementById('etsy-sales-search')?.addEventListener('input', () => renderTreasury());
    document.getElementById('btn-income-import-etsy')?.addEventListener('click', () => document.getElementById('btn-open-etsy-import')?.click());
    document.getElementById('btn-open-etsy-import')?.addEventListener('click', () => {
      etsyAiDataUrl = '';
      etsyPendingUpdates = [];
      etsyPendingOrders = [];
      document.getElementById('etsy-csv-paste').value = '';
      document.getElementById('etsy-csv-file').value = '';
      document.getElementById('etsy-file-label').textContent = 'or paste Etsy CSV / email / report text below:';
      document.getElementById('etsy-preview-list').innerHTML = '';
      document.getElementById('etsy-preview-summary').textContent = '';
      document.getElementById('btn-apply-etsy-import').disabled = true;
      document.getElementById('etsy-import-modal').classList.remove('hidden');
    });
    ['btn-close-etsy-import', 'btn-cancel-etsy-import'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => document.getElementById('etsy-import-modal').classList.add('hidden'));
    });
    document.getElementById('btn-choose-etsy-csv')?.addEventListener('click', () => document.getElementById('etsy-csv-file').click());
    document.getElementById('etsy-csv-file')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      document.getElementById('etsy-file-label').textContent = `Loaded: ${f.name}`;
      const isTextCsv = f.type.startsWith('text/') || /\.(csv|txt)$/i.test(f.name);
      if (isTextCsv) {
        etsyAiDataUrl = '';
        const r = new FileReader();
        r.onload = () => {
          document.getElementById('etsy-csv-paste').value = r.result;
          if (/\.csv$/i.test(f.name)) previewEtsyImport();
          else runAiEtsyParse();
        };
        r.readAsText(f);
      } else {
        const r = new FileReader();
        r.onload = () => { etsyAiDataUrl = r.result; runAiEtsyParse(); };
        r.readAsDataURL(f);
      }
    });
    document.getElementById('btn-preview-etsy-csv')?.addEventListener('click', previewEtsyImport);
    document.getElementById('btn-ai-parse-etsy')?.addEventListener('click', runAiEtsyParse);
    document.getElementById('btn-apply-etsy-import')?.addEventListener('click', async () => {
      if (!etsyPendingUpdates.length && !etsyPendingOrders.length) return;
      for (const u of etsyPendingUpdates) {
        u.item['Quantity in Stock'] = String(u.newQ);
        await postSheetAction({ action: 'upsertRow', sheetName: 'Inventory', rowIndex: u.item._row || null, rowObj: u.item });
      }
      const logDonations = document.getElementById('etsy-log-donations-chk')?.checked;
      let loggedDon = 0;
      const newOrderIds = [];
      if (etsyPendingOrders.length) {
        const orderMap = new Map();
        etsyPendingOrders.forEach((o) => {
          if (o.orderId) newOrderIds.push(o.orderId);
          if (!logDonations) return;
          const amt = parseFloat(o.price || '0') || 0;
          if (amt <= 0) return;
          const key = o.orderId || `${o.date}|${o.buyer}|${o.title}`;
          if (!orderMap.has(key)) orderMap.set(key, { orderId: o.orderId, date: o.date, buyer: o.buyer, total: 0, items: [] });
          const grp = orderMap.get(key);
          grp.total += amt;
          grp.items.push(`${o.qty}x ${o.title}`);
        });
        let maxDon = (state.donations || []).reduce((mx, r) => {
          const m = String(r['Donation ID'] || '').match(/(\d+)/);
          return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
        }, 0);
        for (const grp of orderMap.values()) {
          maxDon++;
          const obj = {
            'Donation ID': 'DON-' + String(maxDon).padStart(3, '0'),
            'Donation Date': grp.date || new Date().toISOString().slice(0, 10),
            'Donor Name': grp.buyer ? `Etsy — ${grp.buyer}` : 'Etsy Store (MAGhostbusters)',
            'Donation Method': 'Etsy Merch / Payout',
            'Amount': grp.total.toFixed(2),
            'Associated Event': '',
            'Notes': `${grp.orderId ? `Etsy #${grp.orderId} — ` : ''}${grp.items.join(', ')}`
          };
          state.donations.unshift(obj);
          await postSheetAction({ action: 'upsertRow', sheetName: 'Donations', rowIndex: null, rowObj: obj });
          loggedDon++;
        }
        saveKnownEtsyOrderIds(newOrderIds);
      }
      saveState();
      renderMerch();
      if (loggedDon) renderTreasury();
      document.getElementById('etsy-import-modal').classList.add('hidden');
      showToast(`Updated ${etsyPendingUpdates.length} SKU(s)${loggedDon ? ` & logged ${loggedDon} Etsy sale(s)` : ''}!`);
    });

    function getSignedInExecName() {
      try {
        if (execIdToken && String(execIdToken).includes('.')) {
          const b64 = String(execIdToken).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
          const payload = JSON.parse(atob(b64));
          const em = String(payload.email || '').trim().toLowerCase();
          if (em) {
            const match = (state.members || []).find((m) => String(m['Email Address'] || '').trim().toLowerCase() === em);
            if (match && match['Full Name']) return String(match['Full Name']).trim();
            if (payload.name) return String(payload.name).trim();
            return em.split('@')[0];
          }
        }
      } catch (e) {}
      return 'Executive';
    }

    function parsePollOptionsData(p) {
      try {
        const raw = String(p['Options'] || '').trim();
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.choices)) {
            return { choices: parsed.choices.map((c) => String(c || '').trim()).filter(Boolean), votes: parsed.votes && typeof parsed.votes === 'object' ? parsed.votes : {} };
          }
        }
      } catch (e) {}
      return { choices: [], votes: {} };
    }

    let pollModalIdx = -1;
    function setPollBuilderType(t) {
      const isMc = t === 'Multiple Choice';
      document.getElementById('poll-type-input').value = isMc ? 'Multiple Choice' : 'Yes / No';
      document.getElementById('poll-choices-wrap').classList.toggle('hidden', !isMc);
      document.querySelectorAll('[data-poll-type-btn]').forEach((btn) => {
        const active = btn.dataset.pollTypeBtn === (isMc ? 'Multiple Choice' : 'Yes / No');
        btn.className = active
          ? 'px-3 py-2 rounded-lg border text-xs font-bold bg-lime-400 text-slate-950 border-lime-400'
          : 'px-3 py-2 rounded-lg border text-xs font-semibold bg-slate-950 text-slate-300 border-slate-700 hover:border-lime-400';
      });
    }
    document.querySelectorAll('[data-poll-type-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setPollBuilderType(btn.dataset.pollTypeBtn));
    });
    function openPollModal(idx) {
      pollModalIdx = idx;
      const isEdit = idx >= 0 && state.polls[idx];
      const p = isEdit ? state.polls[idx] : {};
      document.getElementById('poll-modal-title').textContent = isEdit ? 'Edit Executive Poll' : 'New Executive Poll';
      document.getElementById('poll-q-input').value = p['Question'] || '';
      const pType = String(p['Poll Type'] || '').trim() === 'Multiple Choice' ? 'Multiple Choice' : 'Yes / No';
      setPollBuilderType(pType);
      const optData = parsePollOptionsData(p);
      document.getElementById('poll-choices-input').value = optData.choices.join('\n');
      document.getElementById('poll-allow-custom-input').checked = isEdit ? (String(p['Allow Custom'] || 'Yes').toLowerCase() !== 'no') : true;
      document.getElementById('poll-share-members-input').checked = isEdit && ['yes', 'true'].includes(String(p['Share with Members'] || '').trim().toLowerCase());
      document.getElementById('poll-status-input').value = String(p['Status'] || 'Open').trim() === 'Closed' ? 'Closed' : 'Open';
      document.getElementById('poll-notes-input').value = p['Notes'] || '';
      document.getElementById('poll-modal').classList.remove('hidden');
    }
    document.getElementById('btn-close-poll-modal')?.addEventListener('click', () => document.getElementById('poll-modal').classList.add('hidden'));
    document.getElementById('btn-cancel-poll-modal')?.addEventListener('click', () => document.getElementById('poll-modal').classList.add('hidden'));
    document.getElementById('poll-builder-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('poll-q-input').value.trim();
      if (!q) return;
      const pType = document.getElementById('poll-type-input').value === 'Multiple Choice' ? 'Multiple Choice' : 'Yes / No';
      const status = document.getElementById('poll-status-input').value || 'Open';
      const notes = document.getElementById('poll-notes-input').value.trim();
      const allowCustom = document.getElementById('poll-allow-custom-input').checked ? 'Yes' : 'No';
      const rawChoices = document.getElementById('poll-choices-input').value.split('\n').map((x) => x.trim()).filter(Boolean);
      const isEdit = pollModalIdx >= 0 && state.polls[pollModalIdx];
      let obj = isEdit ? { ...state.polls[pollModalIdx] } : { 'Created Date': TODAY_ISO, 'Yea': '', 'Nay': '' };
      if (!obj['Poll ID']) {
        const maxP = (state.polls || []).reduce((mx, r) => {
          const m = String(r['Poll ID'] || '').match(/(\d+)/);
          return m ? Math.max(mx, parseInt(m[1], 10)) : mx;
        }, 0);
        obj['Poll ID'] = 'POLL-' + String(maxP + 1).padStart(3, '0');
      }
      obj['Question'] = q;
      obj['Poll Type'] = pType;
      obj['Allow Custom'] = pType === 'Multiple Choice' ? allowCustom : 'No';
      obj['Share with Members'] = document.getElementById('poll-share-members-input').checked ? 'Yes' : 'No';
      obj['Status'] = status;
      obj['Notes'] = notes;
      if (pType === 'Multiple Choice') {
        const prev = isEdit ? parsePollOptionsData(obj) : { choices: [], votes: {} };
        const mergedChoices = Array.from(new Set(rawChoices));
        const keptVotes = {};
        Object.keys(prev.votes || {}).forEach((voter) => {
          if (mergedChoices.includes(prev.votes[voter])) keptVotes[voter] = prev.votes[voter];
        });
        obj['Options'] = JSON.stringify({ choices: mergedChoices, votes: keptVotes });
      }
      if (isEdit) state.polls[pollModalIdx] = obj;
      else state.polls.unshift(obj);
      saveState();
      postSheetAction({ action: 'upsertRow', sheetName: 'Polls', rowIndex: obj._row || null, rowObj: obj }).then((res) => {
        if (res && res.row) { obj._row = res.row; saveState(); }
      });
      document.getElementById('poll-modal').classList.add('hidden');
      renderPolls();
      showToast(isEdit ? 'Poll updated!' : 'Poll created!');
    });

    function renderPolls() {
      const allPolls = state.polls || [];
      const openCount = allPolls.filter((p) => String(p['Status'] || 'Open').trim().toLowerCase() !== 'closed').length;
      const badge = document.getElementById('nav-polls-badge');
      if (badge) {
        badge.textContent = String(openCount);
        badge.classList.toggle('hidden', openCount === 0);
      }
      const listEl = document.getElementById('polls-list');
      if (!listEl) return;
      const mode = document.getElementById('polls-status-filter')?.value || 'open';
      const rows = [...(mode === 'open'
        ? allPolls.filter((p) => String(p['Status'] || 'Open').trim().toLowerCase() !== 'closed')
        : allPolls)].sort((a, b) => {
        const ca = String(a['Status'] || 'Open').trim().toLowerCase() === 'closed' ? 1 : 0;
        const cb = String(b['Status'] || 'Open').trim().toLowerCase() === 'closed' ? 1 : 0;
        if (ca !== cb) return ca - cb;
        const dCmp = String(b['Created Date'] || '').localeCompare(String(a['Created Date'] || ''));
        if (dCmp !== 0) return dCmp;
        const rDiff = (Number(b._row) || 0) - (Number(a._row) || 0);
        if (rDiff !== 0) return rDiff;
        return allPolls.indexOf(b) - allPolls.indexOf(a);
      });
      listEl.innerHTML = '';
      if (!rows.length) {
        listEl.innerHTML = '<div class="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 text-xs text-slate-400">No polls found for this filter. Click <strong>+ New Poll</strong> to create a Yes/No or Multiple Choice executive poll.</div>';
        return;
      }
      const execVoter = getSignedInExecName();
      const execNames = (state.members || [])
        .filter((m) => String(m['Status'] || '').toLowerCase() === 'active' && /exec|admin|founder|captain|treasurer|president|secretary/i.test(m['Operational Role'] || m['Membership'] || ''))
        .map((m) => String(m['Full Name'] || '').trim())
        .filter(Boolean);

      const parseNames = (raw) => String(raw || '').split(',').map((x) => x.trim()).filter(Boolean);

      rows.forEach((p) => {
        const idx = allPolls.indexOf(p);
        const isClosed = String(p['Status'] || 'Open').trim().toLowerCase() === 'closed';
        const isMc = String(p['Poll Type'] || '').trim() === 'Multiple Choice';
        const allowCustom = isMc && String(p['Allow Custom'] || 'Yes').trim().toLowerCase() !== 'no';
        const isShared = ['yes', 'true'].includes(String(p['Share with Members'] || '').trim().toLowerCase());
        const targetVoterPool = isShared
          ? (state.members || []).filter((m) => String(m['Status'] || '').toLowerCase() === 'active' && !/family|friend/i.test(m['Membership'] || m['Operational Role'] || '')).map((m) => String(m['Full Name'] || '').trim()).filter(Boolean)
          : execNames;

        const card = document.createElement('article');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3';

        let voteBodyHtml = '';
        if (isMc) {
          const optData = parsePollOptionsData(p);
          const votesMap = optData.votes || {};
          const totalVotes = Object.keys(votesMap).length;
          const myChoice = votesMap[execVoter] || '';
          const votedSet = new Set(Object.keys(votesMap).map((n) => n.toLowerCase()));
          const pending = targetVoterPool.filter((n) => !votedSet.has(n.toLowerCase()));

          voteBodyHtml = `
            <div class="space-y-2">
              <div class="flex items-center justify-between text-[11px] text-slate-400">
                <span>Voting as <strong class="text-lime-300">${escapeHtml(execVoter)}</strong></span>
                <span>${totalVotes} voted${targetVoterPool.length ? ` • ${pending.length} pending` : ''}</span>
              </div>
              <div class="space-y-1.5">
                ${optData.choices.length ? optData.choices.map((ch) => {
                  const voters = Object.keys(votesMap).filter((v) => votesMap[v] === ch);
                  const pct = totalVotes > 0 ? Math.round((voters.length / totalVotes) * 100) : 0;
                  const isMine = myChoice === ch;
                  return `
                    <button type="button" data-mc-choice="${escapeHtml(ch)}" ${isClosed ? 'disabled' : ''} class="w-full text-left rounded-lg border p-2 transition-colors ${isMine ? 'bg-lime-400/15 border-lime-400 text-white' : 'bg-slate-950 border-slate-800 hover:border-sky-400 text-slate-200'} ${isClosed ? 'opacity-75 cursor-default' : 'cursor-pointer'}">
                      <div class="flex items-center justify-between text-xs font-semibold">
                        <span>${isMine ? '✓ ' : ''}${escapeHtml(ch)}</span>
                        <span class="${isMine ? 'text-lime-300' : 'text-slate-400'}">${voters.length} (${pct}%)</span>
                      </div>
                      <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                        <div class="h-full ${isMine ? 'bg-lime-400' : 'bg-sky-400'}" style="width:${pct}%"></div>
                      </div>
                      ${voters.length ? `<div class="flex flex-wrap gap-1 mt-1.5">${voters.map((vn) => `<span class="px-1.5 py-0.5 text-[10px] bg-slate-900 text-slate-300 border border-slate-700 rounded">${escapeHtml(vn)}</span>`).join('')}</div>` : ''}
                    </button>
                  `;
                }).join('') : '<p class="text-xs text-slate-500 italic">No options added yet.</p>'}
              </div>
              ${(!isClosed && allowCustom) ? `
                <form data-custom-opt-form class="flex gap-2 pt-1">
                  <input type="text" placeholder="Add your own option..." class="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-lime-400" />
                  <button type="submit" class="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold shrink-0">+ Add &amp; Vote</button>
                </form>
              ` : ''}
              ${(!isClosed && pending.length) ? `<details class="text-[11px] text-slate-400 pt-1"><summary class="cursor-pointer hover:text-amber-300 font-semibold">${isShared ? 'Members' : 'Execs'} Not Yet Voted (${pending.length})</summary><div class="flex flex-wrap gap-1 mt-1.5">${pending.map((n) => `<span class="px-1.5 py-0.5 bg-slate-950 text-slate-400 border border-slate-800 rounded">${escapeHtml(n)}</span>`).join('')}</div></details>` : ''}
            </div>
          `;
        } else {
          const yeas = parseNames(p['Yea']);
          const nays = parseNames(p['Nay']);
          const votedSet = new Set([...yeas, ...nays].map((n) => n.toLowerCase()));
          const pending = targetVoterPool.filter((n) => !votedSet.has(n.toLowerCase()));
          const total = yeas.length + nays.length;
          const yeaPct = total > 0 ? Math.round((yeas.length / total) * 100) : 0;
          const myYea = yeas.some((n) => n.toLowerCase() === execVoter.toLowerCase());
          const myNay = nays.some((n) => n.toLowerCase() === execVoter.toLowerCase());

          voteBodyHtml = `
            <div class="space-y-2">
              <div class="flex items-center justify-between text-[11px] text-slate-400">
                <span>Voting as <strong class="text-lime-300">${escapeHtml(execVoter)}</strong></span>
                <span>${total} voted${targetVoterPool.length ? ` • ${pending.length} pending` : ''}</span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button type="button" data-yn-vote="Yea" ${isClosed ? 'disabled' : ''} class="px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${myYea ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-950 hover:border-lime-400 text-lime-300 border-slate-700'} ${isClosed ? 'opacity-75 cursor-default' : ''}">👍 Yes (${yeas.length})</button>
                <button type="button" data-yn-vote="Nay" ${isClosed ? 'disabled' : ''} class="px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${myNay ? 'bg-red-500 text-white border-red-400' : 'bg-slate-950 hover:border-red-400 text-red-300 border-slate-700'} ${isClosed ? 'opacity-75 cursor-default' : ''}">👎 No (${nays.length})</button>
              </div>
              <div class="w-full h-2 bg-red-950/60 rounded-full overflow-hidden border border-slate-800">
                <div class="h-full bg-lime-400" style="width:${yeaPct}%"></div>
              </div>
              <div class="space-y-1.5 text-[11px]">
                ${yeas.length ? `<div class="flex flex-wrap gap-1"><span class="text-lime-300 font-semibold mr-1">Yes:</span>${yeas.map((n) => `<span class="px-1.5 py-0.5 bg-lime-400/15 text-lime-200 border border-lime-400/30 rounded">${escapeHtml(n)}</span>`).join('')}</div>` : ''}
                ${nays.length ? `<div class="flex flex-wrap gap-1"><span class="text-red-300 font-semibold mr-1">No:</span>${nays.map((n) => `<span class="px-1.5 py-0.5 bg-red-500/15 text-red-200 border border-red-500/30 rounded">${escapeHtml(n)}</span>`).join('')}</div>` : ''}
                ${(!isClosed && pending.length) ? `<details class="text-slate-400 pt-1"><summary class="cursor-pointer hover:text-amber-300 font-semibold">${isShared ? 'Members' : 'Execs'} Not Yet Voted (${pending.length})</summary><div class="flex flex-wrap gap-1 mt-1.5">${pending.map((n) => `<span class="px-1.5 py-0.5 bg-slate-950 text-slate-400 border border-slate-800 rounded">${escapeHtml(n)}</span>`).join('')}</div></details>` : ''}
              </div>
            </div>
          `;
        }

        card.innerHTML = `
          <div class="space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div class="space-y-0.5">
                <p class="text-sm font-bold text-white">${escapeHtml(p['Question'] || 'Untitled Poll')}</p>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-slate-800 text-sky-300 border border-slate-700 rounded">${isMc ? (allowCustom ? 'Multiple Choice + Write-ins' : 'Multiple Choice') : 'Yes / No'}</span>
                  <span class="inline-block px-1.5 py-0.5 text-[10px] font-semibold border rounded ${isShared ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40' : 'bg-slate-800 text-amber-300 border-slate-700'}">${isShared ? '🌐 Shared w/ Members' : '🔒 Execs Only'}</span>
                </div>
              </div>
              <span class="px-2 py-0.5 text-[10px] font-bold border rounded shrink-0 ${isClosed ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-lime-400/15 text-lime-300 border-lime-400/40'}">${isClosed ? 'Closed' : 'Open'}</span>
            </div>
            ${p['Notes'] ? `<p class="text-xs text-slate-400">${escapeHtml(p['Notes'])}</p>` : ''}
            ${voteBodyHtml}
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
            <span class="text-[11px] text-slate-500">${escapeHtml(p['Created Date'] || '')}</span>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-action="toggle-share" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold border border-slate-700">${isShared ? 'Make Exec-Only' : 'Share w/ Members'}</button>
              <button type="button" data-action="toggle-poll" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold border border-slate-700">${isClosed ? 'Reopen Poll' : 'End Poll'}</button>
              <button type="button" data-action="edit" class="px-2.5 py-1 rounded-lg bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
              <button type="button" data-action="delete" class="px-2.5 py-1 rounded-lg bg-slate-800 text-red-400 text-xs font-semibold border border-slate-700">Delete</button>
            </div>
          </div>
        `;

        card.querySelectorAll('[data-yn-vote]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (isClosed) return;
            const side = btn.dataset.ynVote;
            let yeas = parseNames(p['Yea']).filter((n) => n.toLowerCase() !== execVoter.toLowerCase());
            let nays = parseNames(p['Nay']).filter((n) => n.toLowerCase() !== execVoter.toLowerCase());
            const wasYea = parseNames(p['Yea']).some((n) => n.toLowerCase() === execVoter.toLowerCase());
            const wasNay = parseNames(p['Nay']).some((n) => n.toLowerCase() === execVoter.toLowerCase());
            if (side === 'Yea' && !wasYea) yeas.push(execVoter);
            if (side === 'Nay' && !wasNay) nays.push(execVoter);
            p['Yea'] = yeas.join(', ');
            p['Nay'] = nays.join(', ');
            saveState();
            postSheetAction({ action: 'upsertRow', sheetName: 'Polls', rowIndex: p._row || null, rowObj: p }).then((res) => { if (res && res.row) { p._row = res.row; saveState(); } });
            renderPolls();
          });
        });

        card.querySelectorAll('[data-mc-choice]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (isClosed) return;
            const choice = btn.dataset.mcChoice;
            const optData = parsePollOptionsData(p);
            if (optData.votes[execVoter] === choice) delete optData.votes[execVoter];
            else optData.votes[execVoter] = choice;
            p['Options'] = JSON.stringify(optData);
            saveState();
            postSheetAction({ action: 'upsertRow', sheetName: 'Polls', rowIndex: p._row || null, rowObj: p }).then((res) => { if (res && res.row) { p._row = res.row; saveState(); } });
            renderPolls();
          });
        });

        const customForm = card.querySelector('[data-custom-opt-form]');
        if (customForm) {
          customForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (isClosed) return;
            const inp = customForm.querySelector('input');
            const newChoice = (inp.value || '').trim();
            if (!newChoice) return;
            const optData = parsePollOptionsData(p);
            if (!optData.choices.some((c) => c.toLowerCase() === newChoice.toLowerCase())) {
              optData.choices.push(newChoice);
            }
            const exact = optData.choices.find((c) => c.toLowerCase() === newChoice.toLowerCase()) || newChoice;
            optData.votes[execVoter] = exact;
            p['Options'] = JSON.stringify(optData);
            saveState();
            postSheetAction({ action: 'upsertRow', sheetName: 'Polls', rowIndex: p._row || null, rowObj: p }).then((res) => { if (res && res.row) { p._row = res.row; saveState(); } });
            renderPolls();
            showToast(`Added "${exact}" and recorded your vote!`);
          });
        }

        card.querySelector('[data-action="toggle-share"]').addEventListener('click', () => {
          p['Share with Members'] = isShared ? 'No' : 'Yes';
          saveState();
          postSheetAction({ action: 'upsertRow', sheetName: 'Polls', rowIndex: p._row || null, rowObj: p }).then((res) => { if (res && res.row) { p._row = res.row; saveState(); } });
          renderPolls();
          showToast(isShared ? 'Poll set to Executives Only.' : 'Poll shared to Member App!');
        });
        card.querySelector('[data-action="toggle-poll"]').addEventListener('click', () => {
          const applyToggle = () => {
            p['Status'] = isClosed ? 'Open' : 'Closed';
            saveState();
            postSheetAction({ action: 'upsertRow', sheetName: 'Polls', rowIndex: p._row || null, rowObj: p }).then((res) => { if (res && res.row) { p._row = res.row; saveState(); } });
            renderPolls();
            showToast(isClosed ? 'Poll reopened for voting.' : 'Poll ended and locked.');
          };
          if (!isClosed) {
            requestConfirm({
              title: 'End Poll?',
              message: `Are you sure you want to end "${p['Question'] || 'this poll'}"? Voting will be locked until reopened.`,
              confirmLabel: 'Yes, End Poll',
              tone: 'warning',
              onConfirm: applyToggle
            });
          } else {
            applyToggle();
          }
        });
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openPollModal(idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('polls', idx, p['Question'] || 'Poll'));
        listEl.appendChild(card);
      });
    }

    document.getElementById('btn-add-poll')?.addEventListener('click', () => openPollModal(-1));
    document.getElementById('polls-status-filter')?.addEventListener('change', renderPolls);


    function applyExecRolePermissions() {
      const isTreas = currentRole === 'treasurer' || isAppAdmin;
      document.querySelector('[data-tab="finance"]')?.classList.toggle('hidden', !isTreas);
      document.getElementById('btn-open-settings')?.classList.toggle('hidden', !isAppAdmin);
      if (!isAppAdmin) document.getElementById('settings-modal')?.classList.add('hidden');
      if (!isTreas && currentTab === 'finance') switchTab('events');
    }

    function showExecLoginGate(errMsg = '') {
      if (isAppsScriptHost()) return;
      const gate = document.getElementById('exec-login-gate');
      const errEl = document.getElementById('exec-login-error');
      if (!gate) return;
      gate.classList.remove('hidden');
      if (errEl) {
        errEl.textContent = errMsg;
        errEl.classList.toggle('hidden', !errMsg);
      }
      renderGoogleSignInButton();
    }

    function hideExecLoginGate() {
      document.getElementById('exec-login-gate')?.classList.add('hidden');
      document.getElementById('exec-login-status')?.classList.add('hidden');
      document.getElementById('g_id_signin_wrap')?.classList.remove('hidden');
      if (!isAppsScriptHost() && execIdToken) {
        document.getElementById('btn-exec-signout')?.classList.remove('hidden');
        document.getElementById('btn-exec-signout-header')?.classList.remove('hidden');
      document.getElementById('btn-header-scan-expense')?.classList.remove('hidden');
      }
    }

    function renderGoogleSignInButton() {
      const wrap = document.getElementById('g_id_signin_wrap');
      if (!wrap) return;
      if (!execOAuthClientId) {
        wrap.innerHTML = '<p class="text-xs text-amber-300 font-semibold">OAuth Client ID required for external hosting.</p>';
        return;
      }
      if (typeof google === 'undefined' || !google.accounts || !google.accounts.id) {
        wrap.innerHTML = '<p class="text-xs text-slate-400">Loading Google Sign-In...</p>';
        setTimeout(renderGoogleSignInButton, 400);
        return;
      }
      wrap.innerHTML = '';
      google.accounts.id.initialize({
        client_id: execOAuthClientId,
        callback: (resp) => {
          if (resp && resp.credential) {
            saveExecToken(resp.credential, 0);
            document.getElementById('exec-login-error')?.classList.add('hidden');
            let greetEmail = '';
            try {
              const parts = String(execIdToken).split('.');
              if (parts.length >= 2) {
                const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
                if (payload && payload.email) greetEmail = payload.email;
              }
            } catch (e) {}
            const stEl = document.getElementById('exec-login-status');
            if (stEl) {
              stEl.textContent = greetEmail ? `Signed in as ${greetEmail} — loading dashboard...` : 'Signed in — loading dashboard...';
              stEl.classList.remove('hidden');
            }
            document.getElementById('g_id_signin_wrap')?.classList.add('hidden');
            flushExecOfflineQueue().then(() => syncFromSheet(false));
          }
        }
      });
      google.accounts.id.renderButton(wrap, { theme: 'filled_black', size: 'large', width: 280, text: 'signin_with' });
    }


    function isExecTokenExpired(tok) {
      if (!tok) return true;
      const s = String(tok);
      if (s.startsWith('execsess_')) {
        if (!execTokenExp) return false;
        return Date.now() >= (execTokenExp - 30000);
      }
      try {
        const parts = s.split('.');
        if (parts.length < 2) return false;
        const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(b64));
        if (payload && payload.exp) {
          return (Date.now() / 1000) >= (Number(payload.exp) - 60);
        }
      } catch (e) {}
      return false;
    }

    async function updateOfflineBanner() {
      const b = document.getElementById('offline-banner');
      if (!b) return;
      const q = (await magbIdbGet('exec_queue_v1')) || [];
      if (!navigator.onLine) {
        b.textContent = q.length
          ? `📡 Offline — viewing cached data (${q.length} pending sync).`
          : '📡 Offline — viewing cached data. Changes will queue until reconnected.';
        b.classList.remove('hidden');
      } else if (q.length) {
        b.textContent = `🔄 Reconnected — ${q.length} offline change${q.length === 1 ? '' : 's'} waiting to sync.`;
        b.classList.remove('hidden');
      } else {
        b.classList.add('hidden');
      }
    }
    window.addEventListener('online', async () => {
      await updateOfflineBanner();
      if (isAppsScriptHost() || (execIdToken && !isExecTokenExpired(execIdToken))) {
        await flushExecOfflineQueue();
        syncFromSheet(false);
      } else {
        const q = (await magbIdbGet('exec_queue_v1')) || [];
        if (q.length) showExecLoginGate(`Reconnected — sign in to sync ${q.length} offline change${q.length === 1 ? '' : 's'}.`);
      }
    });
    window.addEventListener('offline', updateOfflineBanner);
    updateOfflineBanner();

    function applyExecOfflineSnapshot(snap) {
      if (!snap || !snap.data) return false;
      const p = snap.data;
      if (p.verifiedBank && typeof p.verifiedBank.balance === 'number' && !isNaN(p.verifiedBank.balance)) state.verifiedBank = p.verifiedBank;
      if (p.pipelineTemplates) state.pipelineTemplates = p.pipelineTemplates;
      isAppAdmin = (p.isAdmin === true) || ADMIN_EMAILS_UI.includes(String(p.userEmail || '').trim().toLowerCase());
      serverRole = (p.role === 'treasurer') ? 'treasurer' : 'exec';
      currentRole = serverRole;
      applyExecRolePermissions();
      if (Array.isArray(p.events)) state.events = p.events;
      if (Array.isArray(p.intake)) state.intake = p.intake;
      if (Array.isArray(p.vendors)) state.vendors = p.vendors;
      if (Array.isArray(p.dues)) state.dues = p.dues;
      if (Array.isArray(p.invoices)) state.invoices = p.invoices;
      if (Array.isArray(p.inventory)) state.inventory = p.inventory;
      if (Array.isArray(p.raffles)) state.raffles = p.raffles;
      if (Array.isArray(p.props)) state.props = p.props;
      if (Array.isArray(p.projects)) state.projects = p.projects;
      if (Array.isArray(p.docs)) state.docs = p.docs;
      if (Array.isArray(p.expenses)) state.expenses = p.expenses;
      if (Array.isArray(p.deposits)) state.deposits = p.deposits;
      if (Array.isArray(p.donations)) state.donations = p.donations;
      if (Array.isArray(p.disbursements)) state.disbursements = p.disbursements;
      if (Array.isArray(p.charities)) state.charities = p.charities;
      if (Array.isArray(p.polls)) state.polls = p.polls;
        if (Array.isArray(p.tasks)) state.tasks = p.tasks;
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
      const authBadge = document.getElementById('exec-auth-badge');
      if (authBadge && p.userEmail) {
        authBadge.textContent = '📡 ' + p.userEmail;
        authBadge.classList.remove('hidden');
      }
      hideExecLoginGate();
      applyExecRolePermissions();
      refreshDatalists();
      populateYearSelect();
      render();
      return true;
    }

    function doExecSignOut() {
      const oldTok = execIdToken;
      if (oldTok && oldTok.startsWith('execsess_') && syncUrl && navigator.onLine) {
        try {
          fetch(syncUrl + (syncUrl.includes('?') ? '&' : '?') + 'mode=json&action=signOut&idToken=' + encodeURIComponent(oldTok)).catch(() => {});
        } catch (e) {}
      }
      saveExecToken('', 0);
      currentRole = 'exec';
      serverRole = null;
      try {
        localStorage.removeItem(EXEC_STORAGE_KEY);
        localStorage.removeItem('magb_verified_bank_v1');
      } catch (e) {}
      magbIdbDel('exec_snapshot_v1');
      magbIdbDel('exec_queue_v1');
      state = loadState();
      applyExecRolePermissions();
      render();
      if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
        google.accounts.id.disableAutoSelect();
      }
      document.getElementById('btn-exec-signout')?.classList.add('hidden');
      document.getElementById('btn-exec-signout-header')?.classList.add('hidden');
      document.getElementById('btn-header-scan-expense')?.classList.add('hidden');
      document.getElementById('settings-modal')?.classList.add('hidden');
      showExecLoginGate('');
    }
    document.getElementById('btn-exec-signout')?.addEventListener('click', doExecSignOut);
    document.getElementById('btn-exec-signout-header')?.addEventListener('click', doExecSignOut);

    if (!isAppsScriptHost() && (!execIdToken || isExecTokenExpired(execIdToken))) {
      if (execIdToken && isExecTokenExpired(execIdToken)) {
        saveExecToken('', 0);
      }
      if (!navigator.onLine) {
        magbIdbGet('exec_snapshot_v1').then((snap) => {
          if (!applyExecOfflineSnapshot(snap)) showExecLoginGate('Offline and no cached session found — connect to sign in.');
        });
      } else {
        showExecLoginGate('');
      }
    }

    if ('serviceWorker' in navigator && !isAppsScriptHost()) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
    }


