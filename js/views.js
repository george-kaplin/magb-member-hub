    function getPipelineDefaults(kind) {
      const tpl = state.pipelineTemplates || {};
      if (kind === 'member') {
        return (Array.isArray(tpl.member) && tpl.member.length) ? tpl.member : MEMBER_ONBOARDING_STEPS;
      }
      return (Array.isArray(tpl.event) && tpl.event.length) ? tpl.event : EVENT_APPROVAL_STEPS;
    }

    function parsePipelineSteps(rawStr, defaults) {
      const s = String(rawStr || '').trim();
      const parsed = [];
      if (s && s !== 'NONE') {
        s.split('|').forEach((part) => {
          const bits = part.split(':');
          if (bits.length >= 2) {
            const done = bits.pop() === '1';
            const label = bits.join(':').trim();
            if (label) parsed.push({ label, done });
          }
        });
      }
      if (parsed.length) return parsed;
      return (defaults || []).map((label) => ({ label, done: false }));
    }
    function formatPipelineSteps(items) {
      return (items || []).map((it) => `${it.label.replace(/[|:]/g, ' ')}:${it.done ? '1' : '0'}`).join('|');
    }
    function countPipelineDone(rawStr, defaults) {
      const items = parsePipelineSteps(rawStr, defaults);
      return { done: items.filter((x) => x.done).length, total: items.length };
    }

    let intakeFilter = 'all';
    function getWishListReminderInfo(r) {
      const stage = String(r['Stage'] || '').trim().toLowerCase();
      const dtStr = String(r['Proposed Date'] || '').trim();
      const leadStr = String(r['Reminder Lead'] || '').trim();
      const m = leadStr.match(/(\d+)\s*month/i);
      if (!dtStr || !m) return { hasReminder: false, dueDateIso: '', isDue: false };
      const dt = new Date(dtStr + 'T12:00:00');
      if (isNaN(dt.getTime())) return { hasReminder: false, dueDateIso: '', isDue: false };
      const rem = new Date(dt.getTime());
      rem.setMonth(rem.getMonth() - parseInt(m[1], 10));
      const dueDateIso = rem.toISOString().slice(0, 10);
      const todayIso = new Date().toISOString().slice(0, 10);
      const isDue = stage === 'wish list' && dueDateIso <= todayIso;
      return { hasReminder: true, dueDateIso, isDue, leadStr };
    }
    function updatePipelineBadges() {
      const pendingIntake = (state.intake || []).filter((r) => !['promoted', 'declined'].includes(String(r['Stage'] || '').trim().toLowerCase())).length;
      const outreachDueCount = (state.intake || []).filter((r) => getWishListReminderInfo(r).isDue).length;
      const onboardingCount = (state.members || []).filter((m) => ['applicant', 'rookie', 'trial period'].includes(String(m['Status'] || '').trim().toLowerCase())).length;
      const lowStockCount = (state.inventory || []).filter((i) => (parseInt(i['Quantity in Stock'] || '0', 10) || 0) <= 10).length;
      const unmatchedDuesCount = (state.dues || []).filter((d) => String(d['Match Status'] || '').toLowerCase() === 'unmatched').length;

      // Sub-nav badges
      const intakeBadge = document.getElementById('intake-count-badge');
      if (intakeBadge) { intakeBadge.textContent = pendingIntake; intakeBadge.classList.toggle('hidden', pendingIntake === 0); }
      const outBadge = document.getElementById('outreach-count-badge');
      if (outBadge) { outBadge.textContent = '🔔 ' + outreachDueCount; outBadge.classList.toggle('hidden', outreachDueCount === 0); }
      const obBadge = document.getElementById('onboarding-count-badge');
      if (obBadge) { obBadge.textContent = onboardingCount; obBadge.classList.toggle('hidden', onboardingCount === 0); }
      const lowBadge = document.getElementById('lowstock-count-badge');
      if (lowBadge) { lowBadge.textContent = lowStockCount; lowBadge.classList.toggle('hidden', lowStockCount === 0); }
      const duesBadge = document.getElementById('dues-count-badge');
      if (duesBadge) { duesBadge.textContent = unmatchedDuesCount; duesBadge.classList.toggle('hidden', unmatchedDuesCount === 0); }

      // Main nav badges (subtle alert pills)
      const navEv = document.getElementById('nav-events-badge');
      if (navEv) {
        const evAlert = outreachDueCount > 0 ? outreachDueCount : pendingIntake;
        navEv.textContent = outreachDueCount > 0 ? '🔔 ' + outreachDueCount : String(pendingIntake);
        navEv.className = 'ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded ' + (outreachDueCount > 0 ? 'bg-amber-400 text-slate-950' : 'bg-sky-400 text-slate-950') + (evAlert === 0 ? ' hidden' : '');
      }
      const navMem = document.getElementById('nav-members-badge');
      if (navMem) { navMem.textContent = String(onboardingCount); navMem.classList.toggle('hidden', onboardingCount === 0); }
      const navInv = document.getElementById('nav-inventory-badge');
      if (navInv) { navInv.textContent = String(lowStockCount); navInv.classList.toggle('hidden', lowStockCount === 0); }
      const navFin = document.getElementById('nav-finance-badge');
      if (navFin) { navFin.textContent = String(unmatchedDuesCount); navFin.classList.toggle('hidden', unmatchedDuesCount === 0 || currentRole !== 'treasurer'); }
    }

    function renderIntake() {
      updatePipelineBadges();
      const q = (document.getElementById('intake-search')?.value || '').trim().toLowerCase();
      const items = (state.intake || []).filter((r) => {
        const st = String(r['Stage'] || '').trim().toLowerCase();
        const evDt = normIsoDate(r['Event Date End'] || r['Event Date Start'] || r['Proposed Date'] || r['Start Date'] || '');
        const isPastClosed = (st === 'promoted' || st === 'declined') && (!evDt || evDt < TODAY_ISO);
        if (intakeFilter === 'all' && isPastClosed) return false;
        if (intakeFilter === 'archived' && st !== 'promoted' && st !== 'declined') return false;
        if (intakeFilter === 'wishlist' && st !== 'wish list') return false;
        if (intakeFilter === 'due' && !getWishListReminderInfo(r).isDue) return false;
        if (intakeFilter === 'requests' && (st === 'wish list' || st === 'promoted' || st === 'declined')) return false;
        return !q ||
          (r['Event Name'] || '').toLowerCase().includes(q) ||
          (r['Organizer / Contact'] || '').toLowerCase().includes(q) ||
          (r['Location / Venue'] || '').toLowerCase().includes(q) ||
          (r['Stage'] || '').toLowerCase().includes(q);
      });
      items.sort((a, b) => {
        const da = normIsoDate(a['Event Date Start'] || a['Proposed Date'] || a['Start Date']) || '0000-00-00';
        const db = normIsoDate(b['Event Date Start'] || b['Proposed Date'] || b['Start Date']) || '0000-00-00';
        return db.localeCompare(da) || String(a['Event Name'] || '').localeCompare(String(b['Event Name'] || ''));
      });
      const container = document.getElementById('intake-list');
      if (!container) return;
      container.innerHTML = '';
      if (!items.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 italic">No event requests in the intake pipeline yet. Click + New Request to log one.</p>';
        return;
      }
      items.forEach((r) => {
        const idx = state.intake.indexOf(r);
        const stage = r['Stage'] || 'New Request';
        const isPromoted = stage.toLowerCase() === 'promoted';
        const isDeclined = stage.toLowerCase() === 'declined';
        const prog = countPipelineDone(r['Approval Checklist'], getPipelineDefaults('intake'));
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-sm font-bold text-white">${escapeHtml(r['Event Name'] || 'Untitled Request')}</p>
              <span class="px-2 py-0.5 text-[11px] font-semibold border ${isPromoted ? 'bg-lime-400/15 text-lime-300 border-lime-400/30' : (isDeclined ? 'bg-red-500/20 text-red-300 border-red-500/40' : (stage.toLowerCase() === 'wish list' ? 'bg-sky-400/15 text-sky-300 border-sky-400/40' : 'bg-amber-400/15 text-amber-300 border-amber-400/40'))}">${escapeHtml(stage)}</span>
              ${(() => { const rem = getWishListReminderInfo(r); if (!rem.hasReminder) return ''; return rem.isDue ? `<span class="px-2 py-0.5 text-[11px] font-bold bg-amber-500/25 text-amber-200 border border-amber-400">🔔 Outreach Due (${escapeHtml(rem.leadStr)})</span>` : `<span class="px-2 py-0.5 text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">Remind: ${escapeHtml(rem.dueDateIso)}</span>`; })()}
              <button type="button" data-action="pipeline" class="px-2 py-0.5 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/40">Comms: ${prog.done}/${prog.total}</button>
            </div>
            ${(() => { const sD = r['Event Date Start'] || r['Proposed Date'] || r['Start Date'] || ''; const eD = r['Event Date End'] || r['End Date'] || ''; const dStr = sD ? (eD && eD !== sD ? `${formatDate(sD)} – ${formatDate(eD)}` : formatDate(sD)) : 'Date TBD'; return `<p class="text-xs text-slate-300">${escapeHtml(dStr)} • ${escapeHtml(r['Location / Venue'] || 'Location TBD')}</p>`; })()}
            <p class="text-xs text-slate-400">Contact: <strong class="text-slate-200">${escapeHtml(r['Organizer / Contact'] || 'TBD')}</strong>${r['Contact Email'] ? ' • ' + escapeHtml(r['Contact Email']) : ''}${r['Contact Phone'] ? ' • ' + escapeHtml(r['Contact Phone']) : ''}</p>
            <p class="text-xs text-slate-400">Type: ${escapeHtml(r['Event Type'] || 'TBD')} • Est. Fee: <strong class="text-lime-300">${fmtMoney(r['Estimated Fee / Donation'] || 0)}</strong> • Lead: ${escapeHtml(r['Lead Coordinator'] || 'Unassigned')}</p>
            ${r['Notes'] ? `<p class="text-xs text-slate-500">${escapeHtml(r['Notes'])}</p>` : ''}
          </div>
          <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
            ${stage.toLowerCase() === 'wish list' ? `<button type="button" data-action="start-outreach" class="px-2.5 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold">Start Outreach</button>` : ''}
            ${!isPromoted ? `<button type="button" data-action="promote" class="px-2.5 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold">Promote to Official Event</button>` : `<span class="text-xs text-lime-300 font-semibold self-center">✓ Promoted${r['Target Event ID'] ? ' (' + escapeHtml(r['Target Event ID']) + ')' : ''}</span><button type="button" data-action="unpromote" class="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold border border-amber-400/40">Demote to Request</button>`}
            <button type="button" data-action="edit" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-action="delete" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
          </div>
        `;
        card.querySelector('[data-action="pipeline"]').addEventListener('click', () => openPipelineModal('intake', idx));
        const soBtn = card.querySelector('[data-action="start-outreach"]');
        if (soBtn) soBtn.addEventListener('click', () => {
          r['Stage'] = 'Gathering Details';
          r['Reminder Sent'] = 'Yes';
          saveState();
          postSheetAction({ action: 'upsertRow', sheetName: 'Event Intake', rowIndex: r._row || null, rowObj: r });
          renderIntake();
          openPipelineModal('intake', idx);
          showToast(`Started outreach for "${r['Event Name']}"!`);
        });
        const promBtn = card.querySelector('[data-action="promote"]');
        if (promBtn) promBtn.addEventListener('click', () => promoteIntakeToEvent(idx));
        const unpromBtn = card.querySelector('[data-action="unpromote"]');
        if (unpromBtn) unpromBtn.addEventListener('click', () => {
          requestConfirm({
            title: 'Demote to New Request?',
            message: `Move "${r['Event Name'] || 'this request'}" back to New Request and clear its promoted event link?`,
            confirmLabel: 'Yes, Demote',
            tone: 'warning',
            onConfirm: () => {
              r['Stage'] = 'New Request';
              r['Target Event ID'] = '';
              saveState();
              postSheetAction({ action: 'upsertRow', sheetName: 'Event Intake', rowIndex: r._row || null, rowObj: r }).then((res) => { if (res && res.row) { r._row = res.row; saveState(); } });
              renderIntake();
              showToast(`Demoted "${r['Event Name'] || 'Request'}" back to New Request.`);
            }
          });
        });
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('intake', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('intake', idx, r['Event Name'] || 'Event Request'));
        container.appendChild(card);
      });
    }

    function promoteIntakeToEvent(idx) {
      const r = state.intake[idx];
      if (!r) return;
      const evtId = 'EVT-' + String((state.events || []).length + 1).padStart(3, '0');
      const newEvt = {
        'Event ID': evtId,
        'Event Name': r['Event Name'] || 'New Event',
        'Start Date': r['Event Date Start'] || r['Proposed Date'] || '',
        'End Date': r['Event Date End'] || r['End Date'] || r['Event Date Start'] || r['Proposed Date'] || '',
        'Status': 'Booked',
        'Year': (((r['Event Date Start'] || r['Proposed Date'] || '').slice(0, 4)) || CURRENT_YEAR),
        'Appearance Fee': r['Estimated Fee / Donation'] || '0',
        'Lead Coordinator': r['Lead Coordinator'] || '',
        'Event Type': r['Event Type'] || '',
        'Venue': r['Location / Venue'] || '',
        'Location': r['Location / Venue'] || '',
        'Event Contact Name': r['Organizer / Contact'] || '',
        'Event Contact Email': r['Contact Email'] || '',
        'Event Contact Phone': r['Contact Phone'] || '',
        'Notes': r['Notes'] || ''
      };
      state.events.push(newEvt);
      state.events.sort((a, b) => (normIsoDate(b['Start Date']) || '0000-00-00').localeCompare(normIsoDate(a['Start Date']) || '0000-00-00'));
      r['Stage'] = 'Promoted';
      r['Target Event ID'] = evtId;
      saveState();
      postSheetAction({ action: 'upsertRow', sheetName: 'Events', rowIndex: null, rowObj: newEvt }).then((res) => { if (res && res.row) { newEvt._row = res.row; saveState(); } });
      postSheetAction({ action: 'upsertRow', sheetName: 'Event Intake', rowIndex: r._row || null, rowObj: r }).then((res) => { if (res && res.row) { r._row = res.row; saveState(); } });
      playProtonPowerUp();
      showToast(`Promoted "${newEvt['Event Name']}" to Official Events (${evtId})!`);
      switchEventSubTab('official');
      requestConfirm({
        title: 'Email Crew to RSVP?',
        message: `Send an email notification to all Active & Rookie members about "${newEvt['Event Name']}"?`,
        confirmLabel: '📣 Email Crew Now',
        cancelLabel: 'Skip for Now',
        tone: 'info',
        onConfirm: () => notifyCrewForEvent(newEvt, true)
      });
    }

    async function notifyCrewForEvent(evt, skipConfirm) {
      if (!evt) return;
      const runSend = async () => {
        if (!syncUrl) { showToast('Connect Apps Script Sync first.', true); return; }
        showToast('Emailing Active & Rookie members...');
        const loc = [evt['Venue'], evt['Street Address'], evt['City'], evt['State']].filter(Boolean).join(', ') || evt['Location'] || 'TBD';
        const res = await postSheetAction({
          action: 'notifyCrewEvent',
          eventName: evt['Event Name'] || '',
          startDate: evt['Start Date'] || '',
          endDate: evt['End Date'] || '',
          location: loc,
          eventType: evt['Event Type'] || '',
          notes: evt['Notes'] || ''
        });
        if (res && res.ok) showToast(res.message || `Emailed ${res.count || ''} member(s)!`);
        else showToast((res && res.message) || 'Could not send crew email.', true);
      };
      if (skipConfirm) { runSend(); return; }
      requestConfirm({
        title: 'Notify Crew by Email?',
        message: `Send a BCC RSVP notification for "${evt['Event Name'] || 'this event'}" to all Active & Rookie members?`,
        confirmLabel: '📣 Send Crew Email',
        tone: 'info',
        onConfirm: runSend
      });
    }

    function getEventCommsRecord(evt) {
      const eid = String(evt['Event ID'] || '').trim();
      const etitle = String(evt['Event Name'] || '').trim().toLowerCase();
      return (state.intake || []).find((r) => (eid && String(r['Target Event ID'] || '').trim() === eid) || (etitle && String(r['Event Name'] || '').trim().toLowerCase() === etitle));
    }
    let pipelineCtx = null;
    function openPipelineModal(kind, idx) {
      const rec = kind === 'intake' ? state.intake[idx] : (kind === 'event' ? state.events[idx] : state.members[idx]);
      if (!rec) return;
      const defaults = getPipelineDefaults(kind);
      let raw = '';
      if (kind === 'intake') raw = rec['Approval Checklist'];
      else if (kind === 'event') {
        const linked = getEventCommsRecord(rec);
        raw = linked ? linked['Approval Checklist'] : (rec['Comms Checklist'] || '');
      } else raw = rec['Onboarding'];
      const items = parsePipelineSteps(raw, defaults);
      pipelineCtx = { kind, idx, items };
      document.getElementById('pipeline-modal-title').textContent = kind === 'member' ? 'New Member Onboarding Checklist' : 'Event Communication & Approval Checklist';
      document.getElementById('pipeline-modal-subtitle').textContent = kind === 'intake'
        ? `${rec['Event Name'] || 'Event Request'} (${rec['Stage'] || 'New Request'})`
        : (kind === 'event' ? `${rec['Event Name'] || 'Official Event'} (${rec['Status'] || 'Booked'})` : `${rec['Full Name'] || 'Applicant'} (${rec['Status'] || 'Applicant'})`);
      const actBtn = document.getElementById('btn-pipeline-activate-member');
      if (kind === 'member' && String(rec['Status'] || '').toLowerCase() !== 'active') {
        actBtn.classList.remove('hidden');
      } else {
        actBtn.classList.add('hidden');
      }
      pipelineEditMode = false;
      pipelineEditSnapshot = null;
      pipelineRenames = {};
      pipelineDeleted = [];
      editingPipelineStepIdx = -1;
      document.getElementById('pipeline-custom-step').value = '';
      syncPipelineModeUI();
      renderPipelineModalItems();
      document.getElementById('pipeline-modal').classList.remove('hidden');
    }

    let pipelineEditMode = false;
    let pipelineEditSnapshot = null;
    let pipelineRenames = {};
    let pipelineDeleted = [];
    let editingPipelineStepIdx = -1;

    function syncPipelineModeUI() {
      const isEdit = !!pipelineEditMode;
      const isMember = pipelineCtx && pipelineCtx.kind === 'member';
      document.getElementById('pipeline-edit-banner')?.classList.toggle('hidden', !isEdit);
      document.getElementById('pipeline-add-row')?.classList.toggle('hidden', !isEdit);
      document.getElementById('pipeline-footer-normal')?.classList.toggle('hidden', isEdit);
      document.getElementById('pipeline-footer-edit')?.classList.toggle('hidden', !isEdit);
      const localBtn = document.getElementById('btn-apply-pipeline-local');
      if (localBtn) localBtn.textContent = isMember ? 'Apply to This Member Only' : 'Apply to This Event Only';
    }

    function renderPipelineModalItems() {
      const box = document.getElementById('pipeline-modal-items');
      box.innerHTML = '';
      const list = pipelineCtx?.items || [];
      if (!list.length) {
        box.innerHTML = '<p class="text-xs text-slate-400 italic py-2">No steps yet.</p>';
        return;
      }
      list.forEach((it, i) => {
        if (!pipelineEditMode) {
          const row = document.createElement('label');
          row.className = 'flex items-start gap-2.5 p-2.5 bg-slate-950 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-600';
          row.innerHTML = `
            <input type="checkbox" ${it.done ? 'checked' : ''} class="mt-0.5 w-4 h-4 accent-lime-400 shrink-0" />
            <span class="text-xs break-words ${it.done ? 'text-lime-300 line-through' : 'text-slate-200'}">${i + 1}. ${escapeHtml(it.label)}</span>
          `;
          row.querySelector('input').addEventListener('change', (e) => {
            it.done = e.target.checked;
            renderPipelineModalItems();
          });
          box.appendChild(row);
          return;
        }

        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 p-2.5 bg-slate-950 border border-amber-500/30 rounded-lg';
        if (editingPipelineStepIdx === i) {
          row.innerHTML = `
            <div class="flex-1 flex items-center gap-2 min-w-0">
              <span class="text-xs text-slate-500 font-semibold shrink-0">${i + 1}.</span>
              <input type="text" data-step-edit-input class="flex-1 min-w-0 bg-slate-900 border border-lime-400/60 rounded px-2.5 py-1 text-xs text-white focus:outline-none" value="${escapeHtml(it.label)}" />
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-step-save class="px-2 py-1 rounded bg-lime-400 hover:bg-lime-300 text-slate-950 text-[11px] font-bold">Save</button>
              <button type="button" data-step-cancel class="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px]">Cancel</button>
            </div>
          `;
          const inp = row.querySelector('[data-step-edit-input]');
          const commit = () => {
            const v = inp.value.replace(/[|:]/g, ' ').trim();
            if (v && v !== it.label) {
              const origKey = Object.keys(pipelineRenames).find((k) => pipelineRenames[k] === it.label) || it.label;
              pipelineRenames[origKey] = v;
              it.label = v;
            }
            editingPipelineStepIdx = -1;
            renderPipelineModalItems();
          };
          row.querySelector('[data-step-save]').addEventListener('click', commit);
          row.querySelector('[data-step-cancel]').addEventListener('click', () => { editingPipelineStepIdx = -1; renderPipelineModalItems(); });
          inp.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
            if (ev.key === 'Escape') { editingPipelineStepIdx = -1; renderPipelineModalItems(); }
          });
          setTimeout(() => inp.focus(), 0);
        } else {
          row.innerHTML = `
            <div class="flex items-start gap-2 flex-1 min-w-0">
              <span class="text-xs text-amber-300 font-semibold shrink-0">${i + 1}.</span>
              <span class="text-xs break-words text-slate-200">${escapeHtml(it.label)}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-step-up title="Move Up" ${i === 0 ? 'disabled' : ''} class="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] ${i === 0 ? 'text-slate-600 opacity-40 cursor-not-allowed' : 'text-slate-300 hover:text-lime-300'}">▲</button>
              <button type="button" data-step-down title="Move Down" ${i === list.length - 1 ? 'disabled' : ''} class="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] ${i === list.length - 1 ? 'text-slate-600 opacity-40 cursor-not-allowed' : 'text-slate-300 hover:text-lime-300'}">▼</button>
              <button type="button" data-step-edit title="Edit Step" class="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-sky-300 hover:text-sky-200">✏️</button>
              <button type="button" data-step-del title="Remove Step" class="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-red-400 hover:text-red-300">✕</button>
            </div>
          `;
          row.querySelector('[data-step-up]').addEventListener('click', () => {
            if (i === 0) return;
            [list[i - 1], list[i]] = [list[i], list[i - 1]];
            renderPipelineModalItems();
          });
          row.querySelector('[data-step-down]').addEventListener('click', () => {
            if (i >= list.length - 1) return;
            [list[i], list[i + 1]] = [list[i + 1], list[i]];
            renderPipelineModalItems();
          });
          row.querySelector('[data-step-edit]').addEventListener('click', () => {
            editingPipelineStepIdx = i;
            renderPipelineModalItems();
          });
          row.querySelector('[data-step-del]').addEventListener('click', () => {
            requestConfirm({
              title: 'Remove Procedure Step?',
              message: `Remove "${it.label}" from the procedure?`,
              confirmLabel: 'Yes, Remove',
              tone: 'danger',
              onConfirm: () => {
                pipelineDeleted.push(it.label);
                list.splice(i, 1);
                if (editingPipelineStepIdx === i) editingPipelineStepIdx = -1;
                renderPipelineModalItems();
              }
            });
          });
        }
        box.appendChild(row);
      });
    }

    function saveCurrentPipelineRecord() {
      if (!pipelineCtx) return;
      const { kind, idx, items } = pipelineCtx;
      const encoded = formatPipelineSteps(items);
      if (kind === 'intake') {
        const rec = state.intake[idx];
        rec['Approval Checklist'] = encoded;
        saveState();
        postSheetAction({ action: 'upsertRow', sheetName: 'Event Intake', rowIndex: rec._row || null, rowObj: rec });
        renderIntake();
      } else if (kind === 'event') {
        const evt = state.events[idx];
        let linked = getEventCommsRecord(evt);
        if (!linked) {
          linked = {
            'Intake ID': 'INT-' + String((state.intake || []).length + 1).padStart(3, '0'),
            'Event Name': evt['Event Name'] || '',
            'Proposed Date': evt['Start Date'] || '',
            'Organizer / Contact': evt['Event Contact Name'] || '',
            'Contact Email': evt['Event Contact Email'] || '',
            'Contact Phone': evt['Event Contact Phone'] || '',
            'Location / Venue': evt['Venue'] || evt['Location'] || '',
            'Event Type': evt['Event Type'] || '',
            'Estimated Fee / Donation': evt['Appearance Fee'] || '0',
            'Lead Coordinator': evt['Lead Coordinator'] || '',
            'Stage': 'Promoted',
            'Approval Checklist': encoded,
            'Notes': evt['Notes'] || '',
            'Target Event ID': evt['Event ID'] || ''
          };
          state.intake.unshift(linked);
        } else {
          linked['Approval Checklist'] = encoded;
        }
        evt['Comms Checklist'] = encoded;
        saveState();
        postSheetAction({ action: 'upsertRow', sheetName: 'Event Intake', rowIndex: linked._row || null, rowObj: linked });
        renderEvents();
        renderIntake();
      } else {
        const rec = state.members[idx];
        rec['Onboarding'] = encoded;
        saveState();
        postSheetAction({ action: 'upsertRow', sheetName: 'Members', rowIndex: rec._row || null, rowObj: rec });
        renderMembers();
      }
    }

    document.getElementById('btn-enter-pipeline-edit')?.addEventListener('click', () => {
      if (!pipelineCtx) return;
      pipelineEditSnapshot = (pipelineCtx.items || []).map((x) => ({ label: x.label, done: x.done }));
      pipelineRenames = {};
      pipelineDeleted = [];
      editingPipelineStepIdx = -1;
      pipelineEditMode = true;
      syncPipelineModeUI();
      renderPipelineModalItems();
    });

    document.getElementById('btn-cancel-pipeline-edit')?.addEventListener('click', () => {
      if (pipelineCtx && pipelineEditSnapshot) {
        pipelineCtx.items = pipelineEditSnapshot;
      }
      pipelineEditMode = false;
      pipelineEditSnapshot = null;
      editingPipelineStepIdx = -1;
      syncPipelineModeUI();
      renderPipelineModalItems();
    });

    document.getElementById('btn-apply-pipeline-local')?.addEventListener('click', () => {
      if (!pipelineCtx) return;
      pipelineEditMode = false;
      pipelineEditSnapshot = null;
      editingPipelineStepIdx = -1;
      syncPipelineModeUI();
      renderPipelineModalItems();
      saveCurrentPipelineRecord();
      playProtonPowerUp();
      showToast('Updated procedure for this item only!');
    });

    document.getElementById('btn-apply-pipeline-global')?.addEventListener('click', () => {
      if (!pipelineCtx) return;
      const tplKind = pipelineCtx.kind === 'member' ? 'member' : 'event';
      const stepLabels = (pipelineCtx.items || []).map((x) => x.label.replace(/[|:]/g, ' ').trim()).filter(Boolean);
      if (!stepLabels.length) { showToast('Add at least one step first.', true); return; }
      const prevDefaults = [...getPipelineDefaults(pipelineCtx.kind)];
      requestConfirm({
        title: 'Apply Procedure Globally?',
        message: `Update the ${tplKind === 'member' ? 'Member Onboarding' : 'Event Comms & Approval'} procedure (${stepLabels.length} steps) across ALL existing and future ${tplKind === 'member' ? 'members' : 'events'}? Existing checkmarks will be preserved.`,
        confirmLabel: 'Yes, Apply Globally',
        tone: 'warning',
        onConfirm: async () => {
          if (!state.pipelineTemplates) state.pipelineTemplates = { event: null, member: null };
          state.pipelineTemplates[tplKind] = stepLabels;
          const rebuildLocal = (rawStr) => {
            const doneMap = {};
            const extras = [];
            String(rawStr || '').split('|').forEach((part) => {
              const bits = part.split(':');
              if (bits.length >= 2) {
                const done = bits.pop() === '1';
                const lbl = bits.join(':').trim();
                if (lbl) {
                  const mapped = pipelineRenames[lbl] || lbl;
                  if (done) doneMap[mapped] = true;
                  if (!stepLabels.includes(mapped) && !pipelineDeleted.includes(lbl) && !prevDefaults.includes(lbl)) {
                    extras.push(`${lbl}:${done ? '1' : '0'}`);
                  }
                }
              }
            });
            return [...stepLabels.map((l) => `${l}:${doneMap[l] ? '1' : '0'}`), ...extras].join('|');
          };
          if (tplKind === 'member') {
            (state.members || []).forEach((m) => { m['Onboarding'] = rebuildLocal(m['Onboarding']); });
          } else {
            (state.intake || []).forEach((r) => { r['Approval Checklist'] = rebuildLocal(r['Approval Checklist']); });
            (state.events || []).forEach((ev) => { if (ev['Comms Checklist']) ev['Comms Checklist'] = rebuildLocal(ev['Comms Checklist']); });
          }
          saveState();
          pipelineEditMode = false;
          pipelineEditSnapshot = null;
          editingPipelineStepIdx = -1;
          syncPipelineModeUI();
          renderPipelineModalItems();
          render();
          await postSheetAction({
            action: 'savePipelineTemplate',
            kind: tplKind,
            steps: stepLabels,
            renames: pipelineRenames,
            deletedSteps: pipelineDeleted,
            prevDefaults,
            applyToAll: true
          });
          playProtonPowerUp();
          showToast(`Updated ${tplKind === 'member' ? 'Member Onboarding' : 'Event Comms'} procedure globally!`);
        }
      });
    });

    document.getElementById('btn-add-pipeline-step').addEventListener('click', () => {
      if (!pipelineCtx) return;
      const inp = document.getElementById('pipeline-custom-step');
      const txt = inp.value.replace(/[|:]/g, ' ').trim();
      if (!txt) return;
      pipelineCtx.items.push({ label: txt, done: false });
      inp.value = '';
      renderPipelineModalItems();
    });
    document.getElementById('pipeline-custom-step').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('btn-add-pipeline-step').click();
      }
    });
    document.getElementById('btn-close-pipeline').addEventListener('click', () => document.getElementById('pipeline-modal').classList.add('hidden'));
    document.getElementById('btn-cancel-pipeline').addEventListener('click', () => document.getElementById('pipeline-modal').classList.add('hidden'));
    document.getElementById('btn-save-pipeline').addEventListener('click', () => {
      if (!pipelineCtx) return;
      saveCurrentPipelineRecord();
      playProtonPowerUp();
      document.getElementById('pipeline-modal').classList.add('hidden');
      showToast('Checklist saved!');
    });
    document.getElementById('btn-pipeline-activate-member').addEventListener('click', () => {
      if (!pipelineCtx || pipelineCtx.kind !== 'member') return;
      const rec = state.members[pipelineCtx.idx];
      rec['Onboarding'] = formatPipelineSteps(pipelineCtx.items);
      rec['Status'] = 'Active';
      saveState();
      postSheetAction({ action: 'upsertRow', sheetName: 'Members', rowIndex: rec._row || null, rowObj: rec });
      playProtonPowerUp();
      document.getElementById('pipeline-modal').classList.add('hidden');
      renderMembers();
      showToast(`${rec['Full Name']} marked Active Full Member!`);
    });

    function render() {
      updatePipelineBadges();
      renderPolls();
      if (typeof renderExecTasks === 'function') renderExecTasks();
      if (typeof renderApprovals === 'function') renderApprovals();
      if (typeof updateExecAlertsBadge === 'function') updateExecAlertsBadge();
      if (currentTab === 'events') { if (evtSubTab === 'intake') renderIntake(); else renderEvents(); }
      else if (currentTab === 'members') renderMembers();
      else if (currentTab === 'docs') renderDocs();
      else if (currentTab === 'comms') {
        if (commsSubTab === 'announcements' && typeof renderExecAnnouncements === 'function') renderExecAnnouncements();
        else if (commsSubTab === 'polls') renderPolls();
        else if (commsSubTab === 'tasks' && typeof renderExecTasks === 'function') renderExecTasks();
        else if (commsSubTab === 'approvals' && typeof renderApprovals === 'function') renderApprovals();
      }
      else if (currentTab === 'inventory') {
        if (invSubTab === 'raffles') {
          if (raffleSubTab === 'baskets') renderBaskets();
          else if (raffleSubTab === 'auctions') renderAuctions();
          else renderRaffles();
        } else {
          renderVendors();
          renderMerch();
        }
      } else if (currentTab === 'setsprojects') {
        if (spSubTab === 'props') renderProps();
        else if (spSubTab === 'storage' && typeof renderStorageLocations === 'function') renderStorageLocations();
        else renderProjects();
      } else if (currentTab === 'finance') {
        if (finSubTab === 'expenses') renderExpenses();
        else renderTreasury();
      }
    }

    function populateYearSelect() {
      const sel = document.getElementById('event-year-select');
      const years = new Set([CURRENT_YEAR, NEXT_YEAR]);
      state.events.forEach((e) => {
        const d = e['Start Date'] || '';
        if (d.length >= 4) years.add(d.slice(0, 4));
      });
      const sorted = Array.from(years).sort();
      sel.innerHTML = sorted.map((y) => `<option value="${y}" ${y === eventYear ? 'selected' : ''}>${y}</option>`).join('') +
        `<option value="ALL" ${eventYear === 'ALL' ? 'selected' : ''}>All Years</option>`;
    }

    function renderEvents() {
      const q = (document.getElementById('event-search').value || '').trim().toLowerCase();
      let list = eventFilter === 'upcoming'
        ? state.events.filter((e) => { const ed = normIsoDate(e['End Date'] || e['Start Date']); return !ed || ed >= TODAY_ISO; })
        : state.events;
      if (eventYear !== 'ALL') {
        list = list.filter((e) => !e['Start Date'] || e['Start Date'].startsWith(eventYear));
      }
      if (q) {
        list = list.filter((e) =>
          (e['Event Name'] || '').toLowerCase().includes(q) ||
          (e['Venue'] || e['Location'] || '').toLowerCase().includes(q)
        );
      }
      const evSort = document.getElementById('event-sort-select')?.value || 'date-desc';
      list = [...list].sort((a, b) => {
        const na = String(a['Event Name'] || '').trim();
        const nb = String(b['Event Name'] || '').trim();
        const da = normIsoDate(a['Start Date']) || '9999-12-31';
        const db = normIsoDate(b['Start Date']) || '9999-12-31';
        if (evSort === 'name-asc') return na.localeCompare(nb) || da.localeCompare(db);
        if (evSort === 'name-desc') return nb.localeCompare(na) || da.localeCompare(db);
        if (evSort === 'date-desc') return (normIsoDate(b['Start Date']) || '0000-00-00').localeCompare(normIsoDate(a['Start Date']) || '0000-00-00') || na.localeCompare(nb);
        return da.localeCompare(db) || na.localeCompare(nb);
      });
      document.getElementById('events-count-label').textContent = `${list.length} event${list.length === 1 ? '' : 's'}`;

      const container = document.getElementById('events-list');
      container.innerHTML = '';
      if (evtSubTab === 'feedback') {
        const subHdr = document.createElement('div');
        subHdr.className = 'flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 px-4 py-2.5';
        subHdr.innerHTML = '<span class="text-xs text-slate-300">Member comments &amp; executive feedback grouped by event (closed by default).</span><button id="btn-ai-fb-summary" type="button" class="px-3 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs shrink-0">✨ AI Feedback Summary</button>';
        container.appendChild(subHdr);
        subHdr.querySelector('#btn-ai-fb-summary')?.addEventListener('click', openAiFeedbackSummaryModal);
      }

      const getGroupName = (evt) => {
        const g = String(evt['Event Group'] || '').trim();
        if (g) return g;
        const name = String(evt['Event Name'] || '').trim();
        const m = name.match(/^(.+?):\s*(?:DAY\s+\w+|Day\s+\d+|Friday|Saturday|Sunday)$/i);
        return m ? m[1].trim() : '';
      };

      const groupCounts = {};
      list.forEach((e) => {
        const gn = getGroupName(e);
        if (gn) groupCounts[gn] = (groupCounts[gn] || 0) + 1;
      });
      const renderedGroups = new Set();

      if (!list.length) {
        const isUp = eventFilter === 'upcoming' && !q;
        const yrTxt = eventYear !== 'ALL' ? eventYear : 'this year';
        const emptyCard = document.createElement('div');
        emptyCard.className = 'bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3';
        emptyCard.innerHTML = isUp
          ? `<div class="text-3xl">👻🚫</div>
             <h3 class="text-base font-bold text-white">No more events scheduled for ${escapeHtml(yrTxt)}!</h3>
             <p class="text-xs text-slate-400 max-w-md mx-auto">The containment unit is topped off and Ecto-1 is parked for the season. See you next year, crew — or switch to All Events to look back at past gigs.</p>
             <button type="button" id="btn-empty-view-all-events" class="px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-xs">View All Events</button>`
          : `<div class="text-2xl">🔍</div>
             <h3 class="text-sm font-bold text-white">No events match your current filter.</h3>
             <p class="text-xs text-slate-400">Try clearing your search or switching to All Events.</p>
             <button type="button" id="btn-empty-view-all-events" class="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 border border-slate-700 font-bold text-xs">Show All Events</button>`;
        container.appendChild(emptyCard);
        emptyCard.querySelector('#btn-empty-view-all-events')?.addEventListener('click', () => {
          document.getElementById('event-search').value = '';
          eventYear = 'ALL';
          const ySel = document.getElementById('event-year-select'); if (ySel) ySel.value = 'ALL';
          document.getElementById('filter-all')?.click();
        });
        return;
      }

      const renderEventCard = (evt, targetParent) => {
        const title = evt['Event Name'] || 'Untitled Event';
        const addrParts = [evt['Street Address'], evt['City'], evt['State']].filter(Boolean).join(', ');
        const loc = [evt['Venue'], addrParts || evt['Location']].filter(Boolean).join(' • ') || 'Location TBD';
        const mapLoc = [evt['Venue'], addrParts || evt['Location']].filter(Boolean).join(', ') || 'Massachusetts';
        const entries = state.rsvps[title] || [];
        const going = entries.filter((r) => r.status === 'Yes' || r.status === 'Tentative');

        const card = document.createElement('article');
        card.className = 'bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3';
        const chkItems = parseEventChecklist(evt['Checklist']);
        const chkPacked = chkItems.filter((x) => x.packed).length;
        const appFee = parseFloat(String(evt['Appearance Fee'] || '0').replace(/[^0-9.-]/g, '')) || 0;
        const dateRange = evt['End Date'] && evt['End Date'] !== evt['Start Date']
          ? `${formatDate(evt['Start Date'])} – ${formatDate(evt['End Date'])}`
          : formatDate(evt['Start Date']);

        const fbList = (state.feedback || []).filter((f) => String(f.event || '').trim().toLowerCase() === title.trim().toLowerCase());
        const linkedComms = getEventCommsRecord(evt);
        const cp = countPipelineDone(linkedComms ? linkedComms['Approval Checklist'] : (evt['Comms Checklist'] || ''), getPipelineDefaults('event'));
        const evKey = String(title || '').trim().toLowerCase();
        const linkedDons = (state.donations || []).filter((d) => String(d['Associated Event'] || '').trim().toLowerCase() === evKey);
        const donNum = (d) => parseFloat(String(d['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0;
        const linkedCash = linkedDons.filter((d) => String(d['Donation Method'] || '').toLowerCase().includes('cash')).reduce((s, d) => s + donNum(d), 0);
        const linkedAppFee = linkedDons.filter((d) => String(d['Donation Method'] || '').toLowerCase().includes('appearance')).reduce((s, d) => s + donNum(d), 0);
        const linkedOnline = linkedDons.filter((d) => {
          const m = String(d['Donation Method'] || '').toLowerCase();
          return !m.includes('cash') && !m.includes('appearance');
        }).reduce((s, d) => s + donNum(d), 0);
        const cashVal = fmtMoney(linkedCash > 0 ? linkedCash : (evt['Total Cash'] || 0));
        const zeffyVal = fmtMoney(linkedOnline > 0 ? linkedOnline : (evt['Zeffy Donations'] ?? evt['Digital Donations'] ?? 0));
        const feePaid = linkedAppFee > 0 || ['yes','true'].includes(String(evt['Appearance Paid?'] || '').toLowerCase());

        const baseHeader = `
          <div class="min-w-0">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-base font-bold text-white break-words">${escapeHtml(title)}</h3>
              <span class="px-2 py-0.5 text-[11px] font-semibold shrink-0 ${evt['Status'] === 'Cancelled' ? 'bg-red-500/20 text-red-300 border border-red-500/50' : (['Tentative','Postponed'].includes(evt['Status']) ? 'bg-yellow-400/15 text-yellow-300 border border-yellow-400/40' : 'bg-lime-400/15 text-lime-300 border border-lime-400/30')}">${escapeHtml(evt['Status'] || 'Booked')}</span>
            </div>
            <p class="text-xs text-slate-300 mt-1">${escapeHtml(dateRange)} • ${escapeHtml(loc)}</p>
            <div class="flex flex-wrap items-center gap-3 mt-1 text-xs">
              <a href="${buildCalUrl(title, evt['Start Date'], mapLoc)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-lime-300 hover:underline">+ Calendar</a>
              <a href="${buildMapUrl(mapLoc)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-sky-300 hover:underline">Map</a>
              ${evt['Event Type'] ? `<span class="text-slate-400">${escapeHtml(evt['Event Type'])}</span>` : ''}
            </div>
          </div>
        `;

        let bodyHtml = '';
        if (evtSubTab === 'feedback') {
          bodyHtml = `
            <div class="pt-2.5 border-t border-slate-800/80">
              <details class="group bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                <summary class="flex items-center justify-between gap-2 text-xs font-bold text-amber-300 cursor-pointer select-none list-none">
                  <span>▸ Event Feedback &amp; Member Comments (${fbList.length})</span>
                  <span class="text-[11px] font-normal text-slate-400 group-open:hidden">Tap to expand</span>
                  <span class="text-[11px] font-normal text-slate-400 hidden group-open:inline">Tap to collapse</span>
                </summary>
                <div class="mt-3 space-y-2.5">
                  ${fbList.length ? `<div class="space-y-1.5 max-h-56 overflow-y-auto pr-1">${fbList.map((f) => `
                    <div class="bg-slate-950 border border-slate-800 px-3 py-2 text-xs space-y-1">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-semibold text-pink-300">${escapeHtml(f.author || 'Member')}</span>
                        <span class="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-900 border border-slate-700 text-slate-400">${escapeHtml(f.type || 'Comment')}</span>
                      </div>
                      <p class="text-slate-200 whitespace-pre-line">${escapeHtml(f.text || '')}</p>
                    </div>
                  `).join('')}</div>` : '<p class="text-xs text-slate-500 italic">No feedback posted yet.</p>'}
                  <form data-feedback-form class="flex flex-wrap gap-2 pt-1">
                    <input type="text" data-fb-author list="core-member-roster-list" placeholder="Your name..." class="w-full sm:w-36 bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-lime-400" />
                    <input type="text" data-fb-text placeholder="Add feedback..." class="flex-1 min-w-[140px] bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-lime-400" />
                    <button type="submit" class="px-3.5 py-1.5 bg-slate-800 hover:bg-pink-500 hover:text-white text-pink-300 text-xs font-bold border border-slate-700">Post</button>
                  </form>
                </div>
              </details>
            </div>
          `;
        } else {
          const hasInfo = Boolean((evt['Additional Information'] || '').trim() || evt['Event Contact Name'] || evt['Event Contact Email'] || evt['Event Contact Phone']);
          const linkedComms = getEventCommsRecord(evt);
          const rawComms = linkedComms ? linkedComms['Approval Checklist'] : (evt['Comms Checklist'] || '');
          const commsItems = parsePipelineSteps(rawComms, getPipelineDefaults('event'));
          const coordName = String(evt['Lead Coordinator'] || '').trim() || 'None';
          const coCoordName = String(evt['Co-Coordinator'] || '').trim() || 'None';
          bodyHtml = `
            <div class="pt-2.5 border-t border-slate-800/80 space-y-2.5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                <span>Coordinator: <strong class="text-white">${escapeHtml(coordName)}</strong></span>
                <span>Co-Coordinator: <strong class="text-slate-200">${escapeHtml(coCoordName)}</strong></span>
              </div>
              <p class="text-xs text-slate-400 flex flex-wrap items-center gap-1.5"><span>Cash: <strong class="text-lime-300">${cashVal}</strong></span> • <span>Online / Zeffy: <strong class="text-sky-400">${zeffyVal}</strong></span> • <span>Est. Fee: <strong class="text-white">${fmtMoney(appFee)}</strong></span>${(appFee > 0 || feePaid) ? (feePaid ? '<span class="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-400/15 text-emerald-300 border border-emerald-400/40 rounded">✓ Paid</span>' : '<span class="px-1.5 py-0.5 text-[10px] font-bold bg-amber-400/15 text-amber-300 border border-amber-400/40 rounded">Unpaid</span>') : ''}</p>
              <div class="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <button type="button" data-open-section="rsvps" class="hover:underline text-left">Attending: <strong class="text-pink-300">${going.length}</strong></button>
                <span>•</span>
                <button type="button" data-open-section="sets" class="hover:underline text-left">Props: <strong class="text-sky-300">${chkPacked}/${chkItems.length}</strong></button>
                <span>•</span>
                <button type="button" data-open-section="comms" class="hover:underline text-left">Comms: <strong data-comms-count class="text-lime-300">${cp.done}/${cp.total}</strong></button>
                <span>•</span>
                <button type="button" data-goto-sub="feedback" class="hover:underline text-left">Feedback: <strong class="text-amber-300">${fbList.length}</strong></button>
              </div>

              <div class="space-y-1.5 pt-1">
                ${hasInfo ? `
                <details data-sec="info" class="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
                  <summary class="text-xs font-semibold text-sky-300 cursor-pointer select-none">Event Info &amp; Parking Notes</summary>
                  <div class="mt-2 pt-2 border-t border-slate-800/80 space-y-1.5 text-xs text-slate-200">
                    ${(evt['Event Contact Name'] || evt['Event Contact Email'] || evt['Event Contact Phone']) ? `<p class="text-slate-400">Organizer: ${escapeHtml([evt['Event Contact Name'], evt['Event Contact Email'], evt['Event Contact Phone']].filter(Boolean).join(' • '))}</p>` : ''}
                    ${(evt['Additional Information'] || '').trim() ? `<p class="whitespace-pre-line leading-relaxed">${escapeHtml(evt['Additional Information'])}</p>` : ''}
                  </div>
                </details>` : ''}

                <details data-sec="comms" class="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
                  <summary data-comms-summary class="text-xs font-semibold text-lime-300 cursor-pointer select-none">Communications (${cp.done}/${cp.total} complete)</summary>
                  <div class="mt-2 pt-2 border-t border-slate-800/80 space-y-2">
                    <div class="space-y-1.5">
                      ${commsItems.length ? commsItems.map((it, i) => `
                        <label class="flex items-start gap-2.5 p-2 bg-slate-900/80 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-600">
                          <input type="checkbox" data-comms-chk="${i}" ${it.done ? 'checked' : ''} class="mt-0.5 w-4 h-4 accent-lime-400 shrink-0" />
                          <span class="text-xs break-words ${it.done ? 'text-lime-300 line-through' : 'text-slate-200'}">${i + 1}. ${escapeHtml(it.label)}</span>
                        </label>
                      `).join('') : '<p class="text-xs text-slate-500 italic">No communication steps yet.</p>'}
                    </div>
                    <button type="button" data-action="comms-evt" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold border border-sky-500/40">✏️ Edit Procedure</button>
                  </div>
                </details>

                <details data-sec="rsvps" class="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
                  <summary class="text-xs font-semibold text-pink-300 cursor-pointer select-none">RSVPs (${going.length} attending)</summary>
                  <div class="mt-2 pt-2 border-t border-slate-800/80 space-y-2.5">
                    <div class="flex flex-wrap gap-1.5">
                      ${entries.length ? entries.map((r) => {
                        const isGuest = !isRosterMember(r.name);
                        const att = String(r.attendance || '').trim().toLowerCase();
                        const cls = att === 'no-show'
                          ? 'bg-red-950/70 text-red-200 border-red-500 font-semibold'
                          : (att === 'attended'
                            ? 'bg-lime-500/15 text-lime-200 border-lime-400/50'
                            : (att === 'excused'
                              ? 'bg-amber-500/15 text-amber-200 border-amber-400/50'
                              : (r.status === 'No'
                                ? 'bg-red-950/50 text-red-300 border-red-500/40 line-through'
                                : (isGuest ? 'bg-amber-950/50 text-amber-200 border-amber-400/60' : 'bg-slate-800 text-slate-200 border-slate-700'))));
                        const attPrefix = att === 'attended' ? '✓ ' : (att === 'no-show' ? '✗ ' : (att === 'excused' ? '~ ' : (r.status === 'Tentative' ? '? ' : '')));
                        const gTag = isGuest ? ' <span class="px-1 py-0.5 text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/50">GUEST</span>' : '';
                        const tip = r.attendanceNote ? ` title="${escapeHtml(r.attendanceNote)}"` : '';
                        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 text-xs border ${cls}"${tip}>${attPrefix}${escapeHtml(r.name)}${gTag}</span>`;
                      }).join('') : '<span class="text-xs text-slate-500 italic">No RSVPs yet</span>'}
                    </div>
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      ${(() => {
                        const attDone = entries.filter((r) => r.attendance).length;
                        const noShowCnt = entries.filter((r) => String(r.attendance || '').toLowerCase() === 'no-show').length;
                        const label = noShowCnt > 0
                          ? `⚠ Reconcile (${noShowCnt} No-Show${noShowCnt === 1 ? '' : 's'})`
                          : (attDone > 0 ? `✓ Attendance (${attDone}/${entries.length})` : '📋 Reconcile Attendance');
                        const bCls = noShowCnt > 0
                          ? 'bg-red-500/20 hover:bg-red-500/35 text-red-200 border-red-400/60'
                          : (attDone > 0 ? 'bg-lime-500/15 hover:bg-lime-500/25 text-lime-200 border-lime-400/40' : 'bg-slate-800 hover:bg-sky-500/25 text-sky-200 border-sky-400/40');
                        return `<button type="button" data-action="reconcile-evt" class="px-2.5 py-1 text-[11px] font-bold border ${bCls} cursor-pointer">${label}</button>`;
                      })()}
                    </div>
                    <form data-rsvp-form class="flex flex-wrap gap-2">
                      <input type="text" list="member-roster-list" placeholder="Member name..." class="flex-1 min-w-[140px] bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-lime-400" />
                      <select class="bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white shrink-0">
                        <option value="Yes">Yes</option>
                        <option value="Tentative">Tentative</option>
                        <option value="No">No</option>
                      </select>
                      <button type="submit" class="px-3.5 py-1.5 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold shrink-0">Save RSVP</button>
                    </form>
                  </div>
                </details>

                <details data-sec="sets" class="bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
                  <summary class="text-xs font-semibold text-sky-300 cursor-pointer select-none">Sets Checklist (${chkPacked}/${chkItems.length} Packed)</summary>
                  <div class="mt-2 pt-2 border-t border-slate-800/80 space-y-2.5">
                    <div class="flex flex-wrap gap-1.5">
                      ${chkItems.length ? chkItems.map((c) => `
                        <span class="px-2 py-0.5 text-xs border ${c.packed ? 'bg-lime-400/15 text-lime-300 border-lime-400/30' : 'bg-slate-950 text-slate-300 border-slate-700'}">${c.packed ? '✓' : '☐'} ${escapeHtml(c.name)}</span>
                      `).join('') : '<span class="text-xs text-slate-500 italic">No set pieces or props assigned yet.</span>'}
                    </div>
                    <button type="button" data-action="checklist-evt" class="px-2.5 py-1 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold">${chkItems.length ? 'Edit Set &amp; Props' : '+ Add Set &amp; Props'}</button>
                  </div>
                </details>
              </div>

              <div class="flex flex-wrap items-center gap-1.5 pt-1">
                <button type="button" data-action="edit-evt" class="px-3 py-1 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold">Edit</button>
                <button type="button" data-action="ai-draft-evt" class="px-2.5 py-1 bg-sky-400/15 hover:bg-sky-400/25 text-sky-300 text-xs font-semibold border border-sky-400/40">✨ Draft Post</button>
                <button type="button" data-action="photos-evt" class="px-2.5 py-1 bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 text-xs font-semibold border border-amber-400/40 cursor-pointer">📸 Photos</button>
                ${evt['Contract URL'] ? `<a href="${escapeHtml(evt['Contract URL'])}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 bg-lime-400/15 hover:bg-lime-400/25 text-lime-300 text-xs font-semibold border border-lime-400/30">Open Contract</a>` : `<button type="button" data-action="contract-evt" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold border border-slate-700">+ Contract</button>`}
                <button type="button" data-action="invoice-evt" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-pink-300 text-xs font-semibold border border-slate-700">+ Invoice</button>
                <details class="relative inline-block">
                  <summary class="list-none cursor-pointer px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 select-none">⋯ More</summary>
                  <div class="mt-1 flex flex-wrap gap-1.5 bg-slate-950 border border-slate-700 rounded-lg p-1.5 shadow-lg">
                    <button type="button" data-action="notify-crew-evt" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">📣 Notify Crew</button>
                    <button type="button" data-action="copy-evt" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold border border-slate-700">Copy</button>
                    <button type="button" data-action="wishlist-evt" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-200 text-xs font-semibold border border-slate-700">+1 Yr Wish List</button>
                    <button type="button" data-action="delete-evt" class="px-2.5 py-1 bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
                  </div>
                </details>
              </div>
            </div>
          `;
        }

        card.innerHTML = baseHeader + bodyHtml;

        card.querySelectorAll('[data-goto-sub]').forEach((btn) => {
          btn.addEventListener('click', () => { play8BitBeep(660, 0.05); switchEventSubTab(btn.dataset.gotoSub); });
        });
        card.querySelectorAll('[data-open-section]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const sec = card.querySelector(`details[data-sec="${btn.dataset.openSection}"]`);
            if (sec) { sec.open = true; sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
          });
        });
        card.querySelectorAll('[data-action="comms-evt"]').forEach((commsBtn) => {
          commsBtn.addEventListener('click', () => openPipelineModal('event', state.events.indexOf(evt)));
        });
        card.querySelectorAll('[data-comms-chk]').forEach((chkEl) => {
          chkEl.addEventListener('change', (e) => {
            const stepIdx = Number(e.target.dataset.commsChk);
            let linked = getEventCommsRecord(evt);
            const raw = linked ? linked['Approval Checklist'] : (evt['Comms Checklist'] || '');
            const items = parsePipelineSteps(raw, getPipelineDefaults('event'));
            if (!items[stepIdx]) return;
            items[stepIdx].done = e.target.checked;
            const encoded = formatPipelineSteps(items);
            if (!linked) {
              linked = {
                'Intake ID': 'INT-' + String((state.intake || []).length + 1).padStart(3, '0'),
                'Event Name': evt['Event Name'] || '',
                'Proposed Date': evt['Start Date'] || '',
                'Organizer / Contact': evt['Event Contact Name'] || '',
                'Contact Email': evt['Event Contact Email'] || '',
                'Contact Phone': evt['Event Contact Phone'] || '',
                'Location / Venue': evt['Venue'] || evt['Location'] || '',
                'Event Type': evt['Event Type'] || '',
                'Estimated Fee / Donation': evt['Appearance Fee'] || '0',
                'Lead Coordinator': evt['Lead Coordinator'] || '',
                'Stage': 'Promoted',
                'Approval Checklist': encoded,
                'Notes': evt['Notes'] || '',
                'Target Event ID': evt['Event ID'] || ''
              };
              state.intake.unshift(linked);
            } else {
              linked['Approval Checklist'] = encoded;
            }
            evt['Comms Checklist'] = encoded;
            saveState();
            postSheetAction({ action: 'upsertRow', sheetName: 'Event Intake', rowIndex: linked._row || null, rowObj: linked });
            const lblSpan = e.target.nextElementSibling;
            if (lblSpan) {
              lblSpan.classList.toggle('text-lime-300', e.target.checked);
              lblSpan.classList.toggle('line-through', e.target.checked);
              lblSpan.classList.toggle('text-slate-200', !e.target.checked);
            }
            const doneCnt = items.filter((x) => x.done).length;
            const totCnt = items.length;
            const cntEl = card.querySelector('[data-comms-count]');
            if (cntEl) cntEl.textContent = `${doneCnt}/${totCnt}`;
            const sumEl = card.querySelector('[data-comms-summary]');
            if (sumEl) sumEl.textContent = `Communications (${doneCnt}/${totCnt} complete)`;
            updatePipelineBadges();
            renderIntake();
          });
        });
        const ctBtn = card.querySelector('[data-action="contract-evt"]');
        if (ctBtn) ctBtn.addEventListener('click', () => openContractModal(state.events.indexOf(evt)));
        const invBtn = card.querySelector('[data-action="invoice-evt"]');
        if (invBtn) invBtn.addEventListener('click', () => openInvoiceFromEvent(state.events.indexOf(evt)));
        const ncBtn = card.querySelector('[data-action="notify-crew-evt"]');
        if (ncBtn) ncBtn.addEventListener('click', () => notifyCrewForEvent(evt));
        const wlBtn = card.querySelector('[data-action="wishlist-evt"]');
        if (wlBtn) wlBtn.addEventListener('click', () => rollEventToWishList(state.events.indexOf(evt)));
        const cpBtn = card.querySelector('[data-action="copy-evt"]');
        if (cpBtn) cpBtn.addEventListener('click', () => openCopyEventModal(state.events.indexOf(evt)));
        const chkBtn = card.querySelector('[data-action="checklist-evt"]');
        if (chkBtn) chkBtn.addEventListener('click', () => openChecklistModal(state.events.indexOf(evt)));
        const edBtn = card.querySelector('[data-action="edit-evt"]');
        if (edBtn) edBtn.addEventListener('click', () => openRecordModal('events', state.events.indexOf(evt)));
        const recBtn = card.querySelector('[data-action="reconcile-evt"]');
        if (recBtn) recBtn.addEventListener('click', () => openReconcileModal(title));
        const draftBtn = card.querySelector('[data-action="ai-draft-evt"]');
        if (draftBtn) draftBtn.addEventListener('click', () => openAiEventDraftModal(evt));
        const photosBtn = card.querySelector('[data-action="photos-evt"]');
        if (photosBtn) photosBtn.addEventListener('click', () => openEventPhotosModal(title, evt['Date'] || ''));
        const delBtn = card.querySelector('[data-action="delete-evt"]');
        if (delBtn) delBtn.addEventListener('click', () => requestDelete('events', state.events.indexOf(evt), title));

        const form = card.querySelector('[data-rsvp-form]');
        if (form) {
          const input = form.querySelector('input');
          const sel = form.querySelector('select');
          form.addEventListener('submit', (e) => { e.preventDefault(); upsertRsvp(title, input.value, sel.value); });
        }
        const fbForm = card.querySelector('[data-feedback-form]');
        if (fbForm) {
          fbForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const author = fbForm.querySelector('[data-fb-author]').value.trim() || 'Executive';
            const textEl = fbForm.querySelector('[data-fb-text]');
            const text = textEl.value.trim();
            if (!text) return;
            state.feedback.unshift({ id: 'FBK-' + Date.now(), event: title, type: 'Comment', text, author });
            saveState();
            postSheetAction({ action: 'addFeedback', eventName: title, author, text });
            textEl.value = '';
            showToast(`Posted feedback on ${title}!`);
            renderEvents();
          });
        }
        targetParent.appendChild(card);
      };

      list.forEach((evt) => {
        const gn = getGroupName(evt);
        if (gn && groupCounts[gn] > 1) {
          if (renderedGroups.has(gn)) return;
          renderedGroups.add(gn);
          const groupEvts = list.filter((x) => getGroupName(x) === gn);
          const sumCash = groupEvts.reduce((s, x) => s + (parseFloat(x['Total Cash'] || 0) || 0), 0);
          const sumZeffy = groupEvts.reduce((s, x) => s + (parseFloat(x['Zeffy Donations'] ?? x['Digital Donations'] ?? 0) || 0), 0);
          const sumFee = groupEvts.reduce((s, x) => s + (parseFloat(x['Appearance Fee'] || 0) || 0), 0);
          const box = document.createElement('div');
          box.className = 'bg-slate-950 border-2 border-pink-500/40 p-3 sm:p-4 space-y-3';
          box.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2 py-0.5 text-[10px] font-bold bg-pink-500/20 text-pink-300 border border-pink-500/40 pixel-font">MULTI-DAY (${groupEvts.length} DAYS)</span>
                <h3 class="text-sm font-bold text-white">${escapeHtml(gn)}</h3>
              </div>
              <div class="flex flex-wrap items-center gap-3 text-xs">
                <span class="text-slate-300">Combined Cash: <strong class="text-lime-300">${fmtMoney(sumCash)}</strong></span>
                <span class="text-slate-300">Combined Zeffy: <strong class="text-sky-400">${fmtMoney(sumZeffy)}</strong></span>
                ${sumFee > 0 ? `<span class="text-slate-300">Combined Fee: <strong class="text-white">${fmtMoney(sumFee)}</strong></span>` : ''}
              </div>
            </div>
            <div class="space-y-3" data-group-cards></div>
          `;
          const inner = box.querySelector('[data-group-cards]');
          groupEvts.forEach((ge) => renderEventCard(ge, inner));
          container.appendChild(box);
        } else {
          renderEventCard(evt, container);
        }
      });
    }


    function renderProps() {
      const repairCount = (state.props || []).filter((p) => (p['Operational Condition'] || '').toLowerCase().includes('repair')).length;
      const repPill = document.getElementById('props-repair-alert');
      if (repPill) {
        if (repairCount > 0) {
          repPill.classList.remove('hidden');
          repPill.textContent = `! ${repairCount} Needs Repair`;
        } else {
          repPill.classList.add('hidden');
        }
      }
      const q = (document.getElementById('props-search')?.value || '').trim().toLowerCase();
      const locSel = document.getElementById('props-loc-filter');
      if (locSel) {
        const curLoc = locSel.value || 'ALL';
        const locs = Array.from(new Set((state.props || []).map((p) => (p['Storage Location'] || '').trim()).filter(Boolean))).sort();
        locSel.innerHTML = '<option value="ALL">All Locations</option>' + locs.map((l) => `<option value="${escapeHtml(l)}" ${l === curLoc ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('');
      }
      const locFilter = locSel ? locSel.value : 'ALL';
      const condFilter = document.getElementById('props-cond-filter')?.value || 'ALL';
      const items = (state.props || []).filter((p) => {
        if (locFilter !== 'ALL' && (p['Storage Location'] || '').trim() !== locFilter) return false;
        if (condFilter !== 'ALL' && (p['Operational Condition'] || '').trim().toLowerCase() !== condFilter.toLowerCase()) return false;
        if (!q) return true;
        return (p['Equipment / Prop Name'] || '').toLowerCase().includes(q) ||
          (p['Storage Location'] || '').toLowerCase().includes(q) ||
          (p['Primary Handler'] || '').toLowerCase().includes(q) ||
          (p['Assigned Event'] || '').toLowerCase().includes(q);
      });
      const container = document.getElementById('props-list');
      container.innerHTML = '';
      items.forEach((p) => {
        const idx = state.props.indexOf(p);
        const needsRepair = (p['Operational Condition'] || '').toLowerCase().includes('repair');
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 p-4 space-y-2';
        card.innerHTML = `
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-start gap-3">
              ${renderMediaThumb(p['Photo'], p['Equipment / Prop Name'] || 'Prop')}
              <div>
                <p class="text-sm font-bold text-white">${escapeHtml(p['Equipment / Prop Name'] || 'Prop')}</p>
              <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(p['Category'] || 'Exhibit')} • Location: <strong class="text-slate-200">${escapeHtml(p['Storage Location'] || 'TBD')}</strong></p>
              </div>
            </div>
            <span class="px-2 py-0.5 text-[10px] font-bold border shrink-0 ${needsRepair ? 'bg-red-500/20 text-red-300 border-red-500/50' : 'bg-lime-400/15 text-lime-300 border-lime-400/30'}">${escapeHtml(p['Operational Condition'] || 'Excellent')}</span>
          </div>
          <p class="text-xs text-slate-400">Handler: ${escapeHtml(p['Primary Handler'] || 'TBD')}${p['Assigned Event'] ? ' • Assigned: <strong class="text-pink-300">' + escapeHtml(p['Assigned Event']) + '</strong>' : ''}</p>
          ${p['Notes & Specifications'] ? `<p class="text-xs text-slate-500">${escapeHtml(p['Notes & Specifications'])}</p>` : ''}
          <div class="flex justify-end items-center gap-1.5 pt-2 border-t border-slate-800">
            <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit / Assign</button>
            <button type="button" data-action="delete" class="px-2 py-1 bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700 inline-flex items-center justify-center" title="Delete" aria-label="Delete">🗑️</button>
          </div>
        `;
        const vp = card.querySelector('[data-action="view-photo"]'); if (vp) vp.addEventListener('click', () => openPhotoModal(p['Equipment / Prop Name'], getFullSrc(p['Photo'])));
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('props', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('props', idx, p['Equipment / Prop Name'] || 'Prop'));
        container.appendChild(card);
      });
    }

    let merchLowOnly = false;
    function renderMerch() {
      const lowCount = (state.inventory || []).filter((m) => (parseInt(m['Quantity in Stock'] || '0', 10) || 0) <= 5).length;
      const lowPill = document.getElementById('merch-low-stock-alert');
      if (lowPill) {
        if (lowCount > 0) {
          lowPill.classList.remove('hidden');
          lowPill.textContent = merchLowOnly ? `Showing ${lowCount} Low Stock (Clear)` : `! ${lowCount} Low Stock (≤5)`;
        } else {
          lowPill.classList.add('hidden');
        }
      }
      const q = (document.getElementById('merch-search').value || '').trim().toLowerCase();
      const items = state.inventory.filter((m) => {
        const isPatch = (m['Category'] || '').trim().toLowerCase() === 'patches';
        const isSlime = (m['Inventory Type'] || '').trim().toLowerCase() === 'slime lab';
        if (merchSubTab === 'patches' && !isPatch) return false;
        if (merchSubTab === 'slimelab' && !isSlime) return false;
        if (merchSubTab === 'merchandise' && (isPatch || isSlime)) return false;
        return true;
      }).filter((m) => (!merchLowOnly || (parseInt(m['Quantity in Stock'] || '0', 10) || 0) <= 5) && (
        !q || (m['Item Name'] || '').toLowerCase().includes(q) || (m['Storage Location'] || '').toLowerCase().includes(q) || (m['Category'] || '').toLowerCase().includes(q)
      ));
      const container = document.getElementById('merch-list');
      container.innerHTML = '';
      const merchGroups = [];
      const merchMap = new Map();
      items.forEach((item) => {
        const key = (item['Item Name'] || 'Unnamed Merch').trim().toLowerCase() + '||' + (item['Category'] || '').trim().toLowerCase();
        if (!merchMap.has(key)) {
          const grp = { primary: item, rows: [] };
          merchMap.set(key, grp);
          merchGroups.push(grp);
        }
        const grp = merchMap.get(key);
        grp.rows.push(item);
        if (!grp.primary['Photo'] && item['Photo']) grp.primary = item;
      });
      paginateItems('merch', merchGroups, container, renderMerch).forEach((grp) => {
        const primary = grp.primary;
        const rows = grp.rows;
        const totalQty = rows.reduce((s, r) => s + (parseInt(r['Quantity in Stock'] || '0', 10) || 0), 0);
        const primaryIdx = state.inventory.indexOf(rows[0]);
        const photoItem = rows.find((r) => r['Photo']) || primary;
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        const isSplit = rows.length > 1;
        const splitHtml = isSplit
          ? `<div class="mt-2 space-y-1.5 bg-slate-950/70 border border-slate-800 p-2">
              <p class="text-[11px] font-semibold text-slate-400">Storage Breakdown (${rows.length} locations):</p>
              ${rows.map((r) => {
                const rIdx = state.inventory.indexOf(r);
                const rq = parseInt(r['Quantity in Stock'] || '0', 10) || 0;
                return `<div class="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-slate-800/70 pt-1 first:border-t-0 first:pt-0">
                  <span class="text-slate-200 font-medium">${escapeHtml(r['Storage Location'] || 'Unassigned')}</span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" data-loc-dec="${rIdx}" class="px-1.5 py-0.5 bg-slate-800 hover:bg-red-950 text-red-300 text-[11px] font-bold border border-slate-700">-1</button>
                    <span class="px-1.5 py-0.5 text-[11px] font-semibold ${rq <= 5 ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40' : 'bg-lime-400/15 text-lime-300 border border-lime-400/30'}">${rq}</span>
                    <button type="button" data-loc-inc="${rIdx}" class="px-1.5 py-0.5 bg-slate-800 hover:bg-lime-400 hover:text-slate-950 text-lime-300 text-[11px] font-bold border border-slate-700">+1</button>
                    <button type="button" data-loc-split="${rIdx}" title="Split from this location" class="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] border border-slate-700">Split</button>
                    <button type="button" data-loc-edit="${rIdx}" class="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-lime-300 text-[11px] border border-slate-700">Edit</button>
                    <button type="button" data-loc-del="${rIdx}" class="px-1.5 py-0.5 bg-slate-800 hover:bg-red-950 text-red-400 text-[11px] border border-slate-700">Del</button>
                  </div>
                </div>`;
              }).join('')}
            </div>`
          : `<p class="text-xs text-slate-400 mt-1">Storage: <strong class="text-slate-200">${escapeHtml(primary['Storage Location'] || 'Unassigned')}</strong> • ${escapeHtml(primary['Category'] || 'Merch')} • Retail: $${escapeHtml(primary['Retail Price'] || '0')}</p>`;
        card.innerHTML = `
          <div class="flex items-start gap-3">
            ${renderMediaThumb(photoItem['Photo'], primary['Item Name'] || 'Merch')}
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-bold text-white break-words">${escapeHtml(primary['Item Name'] || 'Unnamed Merch')}</p>
                ${isSplit
                  ? `<span class="px-2 py-0.5 rounded text-xs font-semibold ${totalQty <= 5 ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40' : 'bg-lime-400/15 text-lime-300 border border-lime-400/30'}">Total Qty: ${totalQty}</span>`
                  : `<div class="inline-flex items-center gap-1">
                      <button type="button" data-action="qty-dec" title="Decrease stock by 1" class="px-1.5 py-0.5 bg-slate-800 hover:bg-red-950 text-red-300 text-xs font-bold border border-slate-700">-1</button>
                      <span class="px-2 py-0.5 rounded text-xs font-semibold ${totalQty <= 5 ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40' : 'bg-lime-400/15 text-lime-300 border border-lime-400/30'}">Qty: ${totalQty}</span>
                      <button type="button" data-action="qty-inc" title="Increase stock by 1" class="px-1.5 py-0.5 bg-slate-800 hover:bg-lime-400 hover:text-slate-950 text-lime-300 text-xs font-bold border border-slate-700">+1</button>
                    </div>`
                }
              </div>
              ${isSplit ? `<p class="text-xs text-slate-400 mt-0.5">${escapeHtml(primary['Category'] || 'Merch')} • Retail: $${escapeHtml(primary['Retail Price'] || '0')}</p>` : ''}
              ${(primary['Vendor / Store'] || primary['Reorder URL']) ? `<p class="text-xs text-sky-300 mt-0.5">Vendor: <strong>${escapeHtml(primary['Vendor / Store'] || 'Supplier')}</strong>${primary['Reorder URL'] ? ` • <a href="${escapeHtml(primary['Reorder URL'])}" target="_blank" rel="noopener noreferrer" class="text-lime-300 underline font-semibold">Reorder ↗</a>` : ''}</p>` : ''}
              ${splitHtml}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <button type="button" data-action="split" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold border border-slate-700">Split Storage</button>
            <button type="button" data-action="edit" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-quick-photo-btn class="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold border border-slate-700 cursor-pointer inline-flex items-center justify-center" title="${photoItem['Photo'] ? 'Change Photo (auto-resize & upload to Workspace Drive)' : 'Upload Photo (auto-resize & upload to Workspace Drive)'}" aria-label="${photoItem['Photo'] ? 'Change Photo' : 'Upload Photo'}">📷</button>
            <button type="button" data-action="delete" class="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700 inline-flex items-center justify-center" title="Delete" aria-label="Delete">🗑️</button>
            <input type="file" accept="image/*" data-quick-photo class="hidden" />
          </div>
        `;
        const vp = card.querySelector('[data-action="view-photo"]'); if (vp) vp.addEventListener('click', () => openPhotoModal(primary['Item Name'], getFullSrc(photoItem['Photo'])));
        const qp = card.querySelector('[data-quick-photo]');
        const qpBtn = card.querySelector('[data-quick-photo-btn]');
        if (qpBtn && qp) qpBtn.addEventListener('click', () => qp.click());
        if (qp) {
          qp.addEventListener('change', async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            try {
              showToast('Resizing & uploading photo to Workspace Drive...');
              const dataUrl = await compressImageFile(f, 1200);
              photoItem['Photo'] = dataUrl;
              saveState();
              const sy = window.scrollY;
              renderMerch();
              window.scrollTo(0, sy);
              await postSheetAction({ action: 'upsertRow', sheetName: 'Inventory', rowIndex: photoItem._row || null, rowObj: photoItem });
              showToast(`Photo uploaded for ${primary['Item Name'] || 'Merch'}!`);
            } catch (err) {
              showToast('Could not upload photo.', true);
            }
          });
        }
        window.__merchQtyTimers = window.__merchQtyTimers || {};
        const adjustRowQty = (targetRow, delta) => {
          if (!targetRow) return;
          const sy = window.scrollY;
          const curQ = parseInt(targetRow['Quantity in Stock'] || '0', 10) || 0;
          const nextQ = Math.max(0, curQ + delta);
          targetRow['Quantity in Stock'] = String(nextQ);
          targetRow['Stock Status'] = nextQ <= 5 ? 'Low Stock - Reorder' : 'In Stock';
          window.__lastLocalWriteAt = Date.now();
          if (window.__pendingPostSyncTimer) clearTimeout(window.__pendingPostSyncTimer);
          saveState();
          renderMerch();
          window.scrollTo(0, sy);
          requestAnimationFrame(() => window.scrollTo(0, sy));
          showToast(`${targetRow['Item Name'] || 'Merch'} (${targetRow['Storage Location'] || 'Unassigned'}): Qty ${nextQ}`);
          const rowKey = String(targetRow._row || `${targetRow['Item Name']}|${targetRow['Storage Location']}`);
          if (window.__merchQtyTimers[rowKey]) clearTimeout(window.__merchQtyTimers[rowKey]);
          window.__merchQtyTimers[rowKey] = setTimeout(() => {
            delete window.__merchQtyTimers[rowKey];
            postSheetAction({ action: 'upsertRow', sheetName: 'Inventory', rowIndex: targetRow._row || null, rowObj: targetRow });
          }, 700);
        };
        card.querySelector('[data-action="split"]').addEventListener('click', () => openSplitModal('inventory', primaryIdx));
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('inventory', primaryIdx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('inventory', primaryIdx, primary['Item Name'] || 'Merch item'));
        if (isSplit) {
          card.querySelectorAll('[data-loc-dec]').forEach((b) => b.addEventListener('click', () => adjustRowQty(state.inventory[parseInt(b.dataset.locDec, 10)], -1)));
          card.querySelectorAll('[data-loc-inc]').forEach((b) => b.addEventListener('click', () => adjustRowQty(state.inventory[parseInt(b.dataset.locInc, 10)], 1)));
          card.querySelectorAll('[data-loc-split]').forEach((b) => b.addEventListener('click', () => openSplitModal('inventory', parseInt(b.dataset.locSplit, 10))));
          card.querySelectorAll('[data-loc-edit]').forEach((b) => b.addEventListener('click', () => openRecordModal('inventory', parseInt(b.dataset.locEdit, 10))));
          card.querySelectorAll('[data-loc-del]').forEach((b) => b.addEventListener('click', () => { const rIdx = parseInt(b.dataset.locDel, 10); const r = state.inventory[rIdx]; requestDelete('inventory', rIdx, `${r['Item Name']} (${r['Storage Location']})`); }));
        } else {
          card.querySelector('[data-action="qty-dec"]').addEventListener('click', () => adjustRowQty(rows[0], -1));
          card.querySelector('[data-action="qty-inc"]').addEventListener('click', () => adjustRowQty(rows[0], 1));
        }
        container.appendChild(card);
      });
    }

    function renderRaffles() {
      const q = (document.getElementById('raffle-search').value || '').trim().toLowerCase();
      const items = state.raffles.filter((r) =>
        !q || (r['Item Name'] || '').toLowerCase().includes(q) || (r['Storage Location'] || '').toLowerCase().includes(q) || (r['Notes'] || '').toLowerCase().includes(q)
      );
      const container = document.getElementById('raffles-list');
      container.innerHTML = '';
      const rafGroups = [];
      const rafMap = new Map();
      items.forEach((item) => {
        const key = (item['Item Name'] || 'Unnamed Raffle').trim().toLowerCase();
        if (!rafMap.has(key)) {
          const grp = { primary: item, rows: [] };
          rafMap.set(key, grp);
          rafGroups.push(grp);
        }
        rafMap.get(key).rows.push(item);
      });
      paginateItems('raffles', rafGroups, container, renderRaffles).forEach((grp) => {
        const primary = grp.primary;
        const rows = grp.rows;
        const totalQty = rows.reduce((s, r) => s + (parseInt(r['Quantity'] || '1', 10) || 0), 0);
        const primaryIdx = state.raffles.indexOf(rows[0]);
        const photoItem = rows.find((r) => r['Photo']) || primary;
        const isSplit = rows.length > 1;
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        const splitHtml = isSplit
          ? `<div class="mt-2 space-y-1.5 bg-slate-950/70 border border-slate-800 p-2">
              <p class="text-[11px] font-semibold text-slate-400">Storage Breakdown (${rows.length} locations):</p>
              ${rows.map((r) => {
                const rIdx = state.raffles.indexOf(r);
                const rq = parseInt(r['Quantity'] || '1', 10) || 0;
                return `<div class="flex flex-wrap items-center justify-between gap-2 text-xs border-t border-slate-800/70 pt-1 first:border-t-0 first:pt-0">
                  <span class="text-slate-200 font-medium">${escapeHtml(r['Storage Location'] || 'Unassigned')} <span class="text-slate-400">(${rq})</span></span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" data-loc-split="${rIdx}" class="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] border border-slate-700">Split</button>
                    <button type="button" data-loc-edit="${rIdx}" class="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-lime-300 text-[11px] border border-slate-700">Edit</button>
                    <button type="button" data-loc-del="${rIdx}" class="px-1.5 py-0.5 bg-slate-800 hover:bg-red-950 text-red-400 text-[11px] border border-slate-700">Del</button>
                  </div>
                </div>`;
              }).join('')}
            </div>`
          : `<p class="text-xs text-slate-400 mt-1">Storage: <strong class="text-slate-200">${escapeHtml(primary['Storage Location'] || 'Unassigned')}</strong> • Tier: ${escapeHtml(primary['Ticket Tier'] || 'Standard')} • Value: $${escapeHtml(primary['Estimated Value'] || '0')}</p>`;
        card.innerHTML = `
          <div class="flex items-start gap-3">
            ${renderMediaThumb(photoItem['Photo'], primary['Item Name'] || 'Raffle')}
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-bold text-white break-words">${escapeHtml(primary['Item Name'] || 'Unnamed Raffle')}</p>
                <span class="px-2 py-0.5 rounded text-xs font-semibold bg-lime-400/15 text-lime-300 border border-lime-400/30">${isSplit ? 'Total Qty: ' : 'Qty: '}${totalQty}</span>
                <span class="px-2 py-0.5 rounded text-xs font-semibold ${(primary['Status'] || '').toLowerCase().includes('out') ? 'bg-red-500/20 text-red-300 border border-red-500/50' : 'bg-lime-400/15 text-lime-300 border border-lime-400/30'}">${escapeHtml(primary['Status'] || 'Ready')}</span>
              </div>
              ${isSplit ? `<p class="text-xs text-slate-400 mt-0.5">Tier: ${escapeHtml(primary['Ticket Tier'] || 'Standard')} • Value: $${escapeHtml(primary['Estimated Value'] || '0')}</p>` : ''}
              ${splitHtml}
              ${primary['Notes'] ? `<p class="text-xs text-slate-500 mt-1 break-words">${escapeHtml(primary['Notes'])}</p>` : ''}
            </div>
          </div>
          ${isSplit ? '' : `<div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <button type="button" data-action="split" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold border border-slate-700">Split Storage</button>
            <button type="button" data-action="edit" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-action="delete" class="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700 inline-flex items-center justify-center" title="Delete" aria-label="Delete">🗑️</button>
          </div>`}
        `;
        const vp = card.querySelector('[data-action="view-photo"]'); if (vp) vp.addEventListener('click', () => openPhotoModal(primary['Item Name'], getFullSrc(photoItem['Photo'])));
        if (isSplit) {
          card.querySelectorAll('[data-loc-split]').forEach((b) => b.addEventListener('click', () => openSplitModal('raffles', parseInt(b.dataset.locSplit, 10))));
          card.querySelectorAll('[data-loc-edit]').forEach((b) => b.addEventListener('click', () => openRecordModal('raffles', parseInt(b.dataset.locEdit, 10))));
          card.querySelectorAll('[data-loc-del]').forEach((b) => b.addEventListener('click', () => { const rIdx = parseInt(b.dataset.locDel, 10); const r = state.raffles[rIdx]; requestDelete('raffles', rIdx, `${r['Item Name']} (${r['Storage Location']})`); }));
        } else {
          card.querySelector('[data-action="split"]').addEventListener('click', () => openSplitModal('raffles', primaryIdx));
          card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('raffles', primaryIdx));
          card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('raffles', primaryIdx, primary['Item Name'] || 'Raffle item'));
        }
        container.appendChild(card);
      });
      renderBaskets();
      renderAuctions();
    }

    let merchSubTab = 'all';
    function switchMerchSubTab(sub) {
      merchSubTab = sub;
      if (sub === 'lowstock') merchLowOnly = true;
      else merchLowOnly = false;
      document.querySelectorAll('[data-merch-sub]').forEach((b) => {
        const active = b.dataset.merchSub === sub;
        if (b.dataset.merchSub === 'lowstock') {
          b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-pink-500 text-slate-950 rounded' : 'px-3 py-1.5 text-xs font-semibold text-pink-300 hover:text-pink-200 rounded';
        } else {
          b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950 rounded' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300 rounded';
        }
      });
      updateUnifiedInvButtons(sub);
      renderMerch();
    }

    let trSubTab = 'summary';
    function switchTreasurySubTab(sub) {
      trSubTab = sub;
      document.getElementById('subpanel-fin-summary')?.classList.toggle('hidden', sub !== 'summary');
      document.getElementById('finance-rockland-card')?.classList.toggle('hidden', sub !== 'summary');
      document.getElementById('subpanel-tr-deposits').classList.toggle('hidden', sub !== 'summary');
      document.getElementById('subpanel-tr-dues').classList.toggle('hidden', sub !== 'dues');
      document.getElementById('subpanel-tr-invoices').classList.toggle('hidden', sub !== 'invoices');
      document.getElementById('subpanel-tr-donations').classList.toggle('hidden', sub !== 'donations');
      document.getElementById('subpanel-tr-etsy')?.classList.toggle('hidden', sub !== 'etsy');
      document.getElementById('subpanel-tr-disbursements').classList.toggle('hidden', sub !== 'charities');
      document.getElementById('subpanel-tr-charities').classList.toggle('hidden', sub !== 'charities');
      const sortEl = document.getElementById('treasury-sort');
      if (sortEl) sortEl.classList.toggle('hidden', sub === 'charities');
    }

    let memSubTab = 'all';
    function switchMemberSubTab(sub) {
      memSubTab = sub;
      document.querySelectorAll('[data-mem-sub]').forEach((b) => {
        const active = b.dataset.memSub === sub;
        b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300';
      });
      renderMembers();
    }

    let raffleSubTab = 'items';
    function switchRaffleSubTab(sub) {
      raffleSubTab = sub;
      document.querySelectorAll('[data-raffle-sub]').forEach((b) => {
        const active = b.dataset.raffleSub === sub;
        b.className = active ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950 rounded' : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300 rounded';
      });
      document.getElementById('subpanel-raffle-items').classList.toggle('hidden', sub !== 'items');
      document.getElementById('subpanel-raffle-baskets').classList.toggle('hidden', sub !== 'baskets');
      document.getElementById('subpanel-raffle-auctions').classList.toggle('hidden', sub !== 'auctions');
      updateUnifiedInvButtons(sub === 'baskets' ? 'raffle-baskets' : (sub === 'auctions' ? 'auctions' : 'raffle-items'));
      if (sub === 'baskets') renderBaskets();
      else if (sub === 'auctions') renderAuctions();
      else renderRaffles();
    }

    function parseBasketItems(raw) {
      if (!raw) return [];
      return String(raw).split(/[|,\n]/).map((s) => s.trim()).filter(Boolean).map((entry) => {
        const m = entry.match(/^(.*?):(\d+)$/);
        return m ? { name: m[1].trim(), qty: parseInt(m[2], 10) || 1 } : { name: entry, qty: 1 };
      });
    }

    function renderBaskets() {
      const container = document.getElementById('baskets-list');
      if (!container) return;
      container.innerHTML = '';
      const baskets = state.baskets || [];
      if (!baskets.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 italic">No raffle baskets yet. Click + New Basket to create one.</p>';
        return;
      }
      baskets.forEach((b) => {
        const idx = state.baskets.indexOf(b);
        const items = parseBasketItems(b['Included Items']);
        const isSold = String(b['Status'] || '').toLowerCase() === 'sold';
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3';
        card.innerHTML = `
          <div class="flex flex-col gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-bold text-white">${escapeHtml(b['Package Name'] || 'Unnamed Basket')}</p>
                <span class="px-2 py-0.5 rounded text-xs font-semibold ${isSold ? 'bg-red-500/20 text-red-300 border border-red-500/40' : 'bg-lime-400/15 text-lime-300 border border-lime-400/30'}">${escapeHtml(b['Status'] || 'Ready')}</span>
                <span class="px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">Qty: ${escapeHtml(b['Quantity'] || '1')}</span>
              </div>
              <p class="text-xs text-slate-400 mt-1">Storage: <strong class="text-slate-200">${escapeHtml(b['Storage Location'] || 'Unassigned')}</strong> • Tier: ${escapeHtml(b['Ticket Tier'] || 'Standard')} • Value: $${escapeHtml(b['Estimated Value'] || '0')}${b['Target Show'] ? ` • Show: ${escapeHtml(b['Target Show'])}` : ''}</p>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              <button type="button" data-action="build-basket" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold border border-slate-700">Edit Items (${items.length})</button>
              ${!isSold ? `<button type="button" data-action="sell-basket" class="px-2.5 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold">Mark Sold</button>` : ''}
              <button type="button" data-action="edit" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
              <button type="button" data-action="delete" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
            </div>
          </div>
          <div class="pt-2 border-t border-slate-800/80 flex flex-wrap gap-1.5">
            ${items.length ? items.map((it) => `<span class="px-2 py-0.5 text-xs bg-slate-950 border border-slate-700 text-slate-200">${escapeHtml(it.name)}${it.qty > 1 ? ` ×${it.qty}` : ''}</span>`).join('') : '<span class="text-xs text-slate-500 italic">No items assigned — click Edit Items to add from Raffle Inventory</span>'}
          </div>
        `;
        card.querySelector('[data-action="build-basket"]').addEventListener('click', () => openBasketModal(idx));
        const sellBtn = card.querySelector('[data-action="sell-basket"]');
        if (sellBtn) sellBtn.addEventListener('click', () => sellBasket(idx));
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('baskets', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('baskets', idx, b['Package Name'] || 'Raffle Basket'));
        container.appendChild(card);
      });
    }

    let basketCtx = null;
    function openBasketModal(idx) {
      const b = state.baskets[idx];
      if (!b) return;
      basketCtx = idx;
      document.getElementById('basket-modal-subtitle').textContent = b['Package Name'] || 'Raffle Basket';
      const searchEl = document.getElementById('basket-item-search');
      searchEl.value = '';
      const existing = parseBasketItems(b['Included Items']);
      const selectedMap = new Map(existing.map((x) => [x.name.toLowerCase(), x.qty]));

      const drawList = () => {
        const q = searchEl.value.trim().toLowerCase();
        const box = document.getElementById('basket-items-container');
        box.innerHTML = '';
        state.raffles.filter((r) => !q || (r['Item Name'] || '').toLowerCase().includes(q)).forEach((r) => {
          const name = r['Item Name'] || '';
          const stock = parseInt(r['Quantity'] || '0', 10) || 0;
          const isChecked = selectedMap.has(name.toLowerCase());
          const qtyVal = isChecked ? selectedMap.get(name.toLowerCase()) : 1;
          const row = document.createElement('div');
          row.className = 'flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 px-3 py-2 text-xs';
          row.innerHTML = `
            <label class="flex items-center gap-2 flex-1 cursor-pointer min-w-0">
              <input type="checkbox" ${isChecked ? 'checked' : ''} class="w-4 h-4 accent-lime-400 shrink-0" />
              <span class="text-white truncate">${escapeHtml(name)}</span>
              <span class="text-[11px] text-slate-400 shrink-0">(Stock: ${stock})</span>
            </label>
            <input type="number" min="1" value="${qtyVal}" class="w-14 bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white text-center" />
          `;
          const cb = row.querySelector('input[type="checkbox"]');
          const qInp = row.querySelector('input[type="number"]');
          cb.addEventListener('change', () => {
            if (cb.checked) selectedMap.set(name.toLowerCase(), parseInt(qInp.value, 10) || 1);
            else selectedMap.delete(name.toLowerCase());
          });
          qInp.addEventListener('input', () => {
            if (cb.checked) selectedMap.set(name.toLowerCase(), parseInt(qInp.value, 10) || 1);
          });
          box.appendChild(row);
        });
      };
      searchEl.oninput = drawList;
      drawList();
      document.getElementById('basket-modal').classList.remove('hidden');

      document.getElementById('btn-save-basket').onclick = async () => {
        const parts = [];
        state.raffles.forEach((r) => {
          const name = r['Item Name'] || '';
          if (selectedMap.has(name.toLowerCase())) {
            parts.push(`${name}:${selectedMap.get(name.toLowerCase())}`);
          }
        });
        b['Included Items'] = parts.join('|');
        saveState();
        renderBaskets();
        document.getElementById('basket-modal').classList.add('hidden');
        showToast('Saved Raffle Basket items!');
        await postSheetAction({ action: 'upsertRow', sheetName: 'Raffle Packages', rowIndex: b._row || null, rowObj: b });
      };
    }

    async function sellBasket(idx) {
      const b = state.baskets[idx];
      if (!b) return;
      const items = parseBasketItems(b['Included Items']);
      let deducted = 0;
      const updatedRaffles = [];
      items.forEach((it) => {
        const match = state.raffles.find((r) => (r['Item Name'] || '').trim().toLowerCase() === it.name.toLowerCase());
        if (match) {
          const curQ = parseInt(match['Quantity'] || '0', 10) || 0;
          const nextQ = Math.max(0, curQ - it.qty);
          match['Quantity'] = String(nextQ);
          if (nextQ === 0) match['Status'] = 'Out of Stock';
          deducted++;
          updatedRaffles.push(match);
        }
      });
      const curBQty = parseInt(b['Quantity'] || '1', 10) || 1;
      b['Quantity'] = String(Math.max(0, curBQty - 1));
      if (curBQty <= 1) b['Status'] = 'Sold';
      saveState();
      renderRaffles();
      showToast(`Basket marked Sold! Deducted ${deducted} item(s) from Raffle Inventory.`);
      await postSheetAction({ action: 'upsertRow', sheetName: 'Raffle Packages', rowIndex: b._row || null, rowObj: b });
      for (const mr of updatedRaffles) {
        await postSheetAction({ action: 'upsertRow', sheetName: 'Raffle Items', rowIndex: mr._row || null, rowObj: mr });
      }
    }

    function renderAuctions() {
      const container = document.getElementById('auctions-list');
      if (!container) return;
      const q = (document.getElementById('auction-search')?.value || '').trim().toLowerCase();
      const items = (state.auctions || []).filter((a) =>
        !q || (a['Item Name'] || '').toLowerCase().includes(q) || (a['Storage Location'] || '').toLowerCase().includes(q) || (a['Winning Bidder'] || '').toLowerCase().includes(q)
      );
      container.innerHTML = '';
      if (!items.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 italic">No auction items match your search.</p>';
        return;
      }
      items.forEach((item) => {
        const idx = state.auctions.indexOf(item);
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div class="flex items-start gap-3">
            ${renderMediaThumb(item['Photo'], item['Item Name'] || 'Auction')}
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-bold text-white">${escapeHtml(item['Item Name'] || 'Unnamed Auction')}</p>
                <span class="px-2 py-0.5 rounded text-xs font-semibold bg-lime-400/15 text-lime-300 border border-lime-400/30">${escapeHtml(item['Status'] || 'Active')}</span>
                ${item['Target Show'] ? `<span class="px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-sky-300 border border-slate-700">${escapeHtml(item['Target Show'])}</span>` : ''}
              </div>
              <p class="text-xs text-slate-400 mt-1">Storage: <strong class="text-slate-200">${escapeHtml(item['Storage Location'] || 'Unassigned')}</strong> • Start: ${fmtMoney(item['Starting Bid'] || 0)} • Current Bid: <strong class="text-lime-300">${fmtMoney(item['Current / Winning Bid'] || 0)}</strong>${item['Winning Bidder'] ? ` • Bidder: <strong class="text-white">${escapeHtml(item['Winning Bidder'])}</strong>` : ''}</p>
              ${item['Notes'] ? `<p class="text-xs text-slate-500 mt-1">${escapeHtml(item['Notes'])}</p>` : ''}
            </div>
          </div>
          <div class="flex flex-wrap gap-2 shrink-0">
            <button type="button" data-action="edit" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-action="delete" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
          </div>
        `;
        const vp = card.querySelector('[data-action="view-photo"]'); if (vp) vp.addEventListener('click', () => openPhotoModal(item['Item Name'], item['Photo']));
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('auctions', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('auctions', idx, item['Item Name'] || 'Auction item'));
        container.appendChild(card);
      });
    }

    function getFinanceYear() {
      return document.getElementById('finance-year-select')?.value || CURRENT_YEAR;
    }
    function matchesFinanceYear(dateStr, yearFieldVal) {
      const fy = getFinanceYear();
      if (fy === 'ALL') return true;
      const d = String(dateStr || '').trim();
      const yv = String(yearFieldVal || '').trim();
      if (yv && yv === fy) return true;
      return d.startsWith(fy) || (!d && !yv);
    }


    const listPagerState = {
      expenses: { page: 1, size: 25 },
      donations: { page: 1, size: 25 },
      deposits: { page: 1, size: 25 },
      disbursements: { page: 1, size: 25 },
      merch: { page: 1, size: 25 },
      raffles: { page: 1, size: 25 }
    };

    function paginateItems(key, items, listEl, rerenderFn) {
      const st = listPagerState[key] || { page: 1, size: 25 };
      const total = items.length;
      const size = st.size === 'ALL' ? Math.max(1, total) : Number(st.size || 25);
      const totalPages = Math.max(1, Math.ceil(total / size));
      if (st.page > totalPages) st.page = totalPages;
      if (st.page < 1) st.page = 1;
      const start = (st.page - 1) * size;
      const end = Math.min(total, start + size);
      const slice = st.size === 'ALL' ? items : items.slice(start, end);

      const barId = 'pager-bar-' + key;
      let bar = document.getElementById(barId);
      if (!bar && listEl && listEl.parentNode) {
        bar = document.createElement('div');
        bar.id = barId;
        bar.className = 'flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-1.5 text-[11px] mb-2';
        listEl.parentNode.insertBefore(bar, listEl);
      }
      if (bar) {
        if (total === 0) {
          bar.classList.add('hidden');
        } else {
          bar.classList.remove('hidden');
          const sizes = [10, 25, 50, 'ALL'];
          bar.innerHTML = `
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-slate-400">Showing <strong class="text-white">${start + 1}–${end}</strong> of <strong class="text-white">${total}</strong></span>
              <span class="text-slate-600">•</span>
              <span class="text-slate-400">Show:</span>
              ${sizes.map((sz) => `<button type="button" data-pg-size="${sz}" class="px-2 py-0.5 rounded border ${String(st.size) === String(sz) ? 'bg-lime-400 text-slate-950 border-lime-400 font-bold' : 'bg-slate-950 text-slate-300 border-slate-700 hover:text-lime-300'}">${sz === 'ALL' ? 'All' : sz}</button>`).join('')}
            </div>
            ${st.size !== 'ALL' && totalPages > 1 ? `
              <div class="flex items-center gap-1.5">
                <button type="button" data-pg-nav="prev" ${st.page <= 1 ? 'disabled' : ''} class="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-200 disabled:opacity-35">← Prev</button>
                <span class="text-slate-300 font-semibold">Page ${st.page} / ${totalPages}</span>
                <button type="button" data-pg-nav="next" ${st.page >= totalPages ? 'disabled' : ''} class="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-200 disabled:opacity-35">Next →</button>
              </div>
            ` : ''}
          `;
          bar.querySelectorAll('[data-pg-size]').forEach((b) => b.addEventListener('click', () => {
            st.size = b.dataset.pgSize === 'ALL' ? 'ALL' : Number(b.dataset.pgSize);
            st.page = 1;
            rerenderFn();
          }));
          const prevB = bar.querySelector('[data-pg-nav="prev"]');
          const nextB = bar.querySelector('[data-pg-nav="next"]');
          if (prevB) prevB.addEventListener('click', () => { if (st.page > 1) { st.page--; rerenderFn(); } });
          if (nextB) nextB.addEventListener('click', () => { if (st.page < totalPages) { st.page++; rerenderFn(); } });
        }
      }
      return slice;
    }

    let expFilterMode = 'all';
    function setExpenseFilter(mode) {
      expFilterMode = mode || 'all';
      document.querySelectorAll('[data-exp-filter]').forEach((b) => {
        const active = b.dataset.expFilter === expFilterMode;
        b.className = active
          ? 'px-3 py-1.5 text-xs font-bold bg-lime-400 text-slate-950 rounded-lg'
          : 'px-3 py-1.5 text-xs font-semibold bg-slate-900 border border-slate-700 text-slate-200 hover:text-lime-300 rounded-lg';
      });
      renderExpenses();
    }

    function isCharityVendorOrCat(exp) {
      const s = `${exp['Category'] || ''} ${exp['Vendor / Payee'] || ''} ${exp['Purpose / Event Description'] || ''}`.toLowerCase();
      return s.includes('charity') || s.includes('project purple') || s.includes('lustgarten') || s.includes('sweet peas') || s.includes('n-lorem');
    }

    function isRecurringExpense(exp) {
      const s = `${exp['Category'] || ''} ${exp['Vendor / Payee'] || ''} ${exp['Purpose / Event Description'] || ''} ${exp['Notes'] || ''}`.toLowerCase();
      return s.includes('recurring') || s.includes('sqsp') || s.includes('squarespace') || s.includes('ncourt') || s.includes('maoffice of at');
    }

    function renderExpenses() {
      const yearRows = (state.expenses || []).filter((e) => matchesFinanceYear(e['Expense Date']));
      const total = yearRows.reduce((sum, e) => sum + parseFloat(String(e['Amount'] || 0).replace(/[^0-9.-]/g, '') || 0), 0);
      document.getElementById('stat-exp-total').textContent = fmtMoney(total);
      document.getElementById('stat-exp-count').textContent = yearRows.length;

      let expRows = yearRows;
      if (expFilterMode === 'untagged') {
        expRows = yearRows.filter((e) => !String(e['Linked Event / Project'] || '').trim());
      } else if (expFilterMode === 'recurring') {
        expRows = yearRows.filter((e) => isRecurringExpense(e));
      }

      const evTagOpts = (state.events || []).map((ev) => `Event: ${ev['Event Name'] || ''}`).filter((x) => x.length > 7);
      const prTagOpts = (state.projects || []).map((pr) => `Project: ${pr['Task'] || ''}`).filter((x) => x.length > 9);
      const opTagOpts = ['General Operating', 'Recurring / Annual'];
      const tagOptions = [...evTagOpts, ...prTagOpts, ...opTagOpts];

      const container = document.getElementById('expenses-list');
      container.innerHTML = '';
      if (!expRows.length) {
        container.innerHTML = '<div class="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">No matching expenses for this filter.</div>';
        return;
      }
      const expSort = document.getElementById('exp-sort-select')?.value || 'date-desc';
      const expAmt = (r) => parseFloat(String(r['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0;
      const sortedExp = [...expRows].sort((a, b) => {
        if (expSort === 'amt-desc') return expAmt(b) - expAmt(a);
        if (expSort === 'amt-asc') return expAmt(a) - expAmt(b);
        return String(b['Expense Date'] || '').localeCompare(String(a['Expense Date'] || ''));
      });
      paginateItems('expenses', sortedExp, container, renderExpenses).forEach((exp) => {
        const idx = state.expenses.indexOf(exp);
        const curTag = String(exp['Linked Event / Project'] || '').trim();
        const isChar = isCharityVendorOrCat(exp);
        const isRec = isRecurringExpense(exp);
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div class="flex items-start gap-3">
            ${renderMediaThumb(exp['Photo'], exp['Vendor / Payee'] || 'Receipt')}
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="text-sm font-bold text-white">${escapeHtml(exp['Vendor / Payee'] || 'Vendor')} — ${escapeHtml(exp['Category'] || 'Expense')}</p>
                ${isRec ? '<span class="px-1.5 py-0.5 text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-400/40 rounded">🔁 Recurring</span>' : ''}
              </div>
              <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(exp['Expense Date'] || '')} • ${escapeHtml(exp['Purpose / Event Description'] || '')}</p>
              ${exp['Receipt & Reference'] ? `<p class="text-[11px] text-slate-400 mt-0.5">Ref: ${escapeHtml(exp['Receipt & Reference'])}</p>` : ''}
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <select data-exp-tag class="bg-slate-950 border ${curTag ? 'border-lime-400/40 text-lime-300' : 'border-amber-400/40 text-amber-300'} rounded px-2 py-1 text-[11px] font-semibold max-w-full">
                  <option value="">🏷️ Tag Event / Project...</option>
                  ${curTag && !tagOptions.includes(curTag) ? `<option value="${escapeHtml(curTag)}" selected>${escapeHtml(curTag)}</option>` : ''}
                  <optgroup label="Operating">${opTagOpts.map((opt) => `<option value="${escapeHtml(opt)}" ${opt === curTag ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}</optgroup>
                  <optgroup label="Shows / Events">${evTagOpts.map((opt) => `<option value="${escapeHtml(opt)}" ${opt === curTag ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}</optgroup>
                  <optgroup label="Projects">${prTagOpts.map((opt) => `<option value="${escapeHtml(opt)}" ${opt === curTag ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}</optgroup>
                </select>
                ${isChar ? '<button type="button" data-action="move-charity" class="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-bold border border-emerald-400/40">→ Move to Charity Disbursements</button>' : ''}
              </div>
            </div>
          </div>
          <div class="flex items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            <span class="text-base font-bold text-amber-400">${fmtMoney(exp['Amount'])}</span>
            <div class="flex items-center gap-2">
              <button type="button" data-action="edit" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
              <button type="button" data-action="delete" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-300 text-xs font-semibold border border-slate-700">Delete</button>
            </div>
          </div>
        `;
        card.querySelector('[data-exp-tag]').addEventListener('change', (e) => {
          exp['Linked Event / Project'] = e.target.value;
          saveState();
          postSheetAction({ action: 'upsertRow', sheetName: 'Expenses', rowIndex: exp._row || null, rowObj: exp });
          showToast(e.target.value ? `Tagged expense: ${e.target.value}` : 'Cleared expense tag');
        });
        const moveBtn = card.querySelector('[data-action="move-charity"]');
        if (moveBtn) {
          moveBtn.addEventListener('click', () => {
            requestConfirm({
              title: 'Move to Charity Disbursements?',
              message: `Move "${exp['Vendor / Payee'] || 'Charity'}" (${fmtMoney(exp['Amount'])}) out of Expenses and into Charity Disbursements?`,
              confirmLabel: 'Yes, Move',
              tone: 'warning',
              onConfirm: () => {
                const disb = {
                  'Disbursement ID': 'DSB-' + Date.now().toString().slice(-4),
                  'Date': exp['Expense Date'] || '',
                  'Charity Name': exp['Vendor / Payee'] || 'Charity',
                  'Amount': exp['Amount'] || '0',
                  'Payment Method': exp['Payment Method'] || 'Rockland Trust Debit Card',
                  'Notes': 'Moved from Expenses: ' + (exp['Purpose / Event Description'] || '')
                };
                state.disbursements.unshift(disb);
                postSheetAction({ action: 'upsertRow', sheetName: 'Charity Disbursements', rowIndex: null, rowObj: disb });
                if (exp._row) postSheetAction({ action: 'deleteRow', sheetName: 'Expenses', rowIndex: exp._row });
                state.expenses.splice(idx, 1);
                saveState();
                renderExpenses();
                renderTreasury();
                showToast(`Moved ${disb['Charity Name']} (${fmtMoney(disb['Amount'])}) to Charity Disbursements!`);
              }
            });
          });
        }
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('expenses', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('expenses', idx, exp['Vendor / Payee'] || 'Expense'));
        container.appendChild(card);
      });
    }
    function isDuesExempt(m) {
      const s = `${(m && m['Membership']) || ''} ${(m && m['Operational Role']) || ''} ${(m && m.membership) || ''} ${(m && m.role) || ''}`.toLowerCase();
      return s.includes('family') || s.includes('friend');
    }
    function getMemberYear() {
      return document.getElementById('member-year-select')?.value || CURRENT_YEAR;
    }
    function parseAchievements(val, year = getMemberYear()) {
      const str = String(val || '').toLowerCase();
      const y = String(year || CURRENT_YEAR);
      const hasYearChevron = new RegExp('chevron\\s*' + y + '\\b').test(str);
      const hasLegacyChevron = y === '2026' && str.includes('chevron') && !/chevron\s*20\d{2}/.test(str);
      return {
        patch: /\b(yes|patch)\b/i.test(str),
        giveBack: /give\s*back/i.test(str),
        chevron: hasYearChevron || hasLegacyChevron
      };
    }

    function serializeAchievements(hasPatch, hasGiveBack, yearsSet) {
      const parts = [];
      if (hasPatch) parts.push('Yes');
      if (hasGiveBack) parts.push('Give Back');
      Array.from(yearsSet).sort().forEach((y) => parts.push('Chevron ' + y));
      return parts.join(', ');
    }

    function extractChevronYears(str) {
      const years = new Set();
      const matches = String(str || '').match(/chevron\s*(20\d{2})/gi) || [];
      matches.forEach((m) => { const y = m.match(/20\d{2}/); if (y) years.add(y[0]); });
      if (/chevron/i.test(String(str || '')) && !matches.length) years.add('2026');
      return years;
    }

    function setYearChevron(val, year, checked) {
      const p = parseAchievements(val, year);
      const years = extractChevronYears(val);
      if (checked) years.add(String(year));
      else years.delete(String(year));
      return serializeAchievements(p.patch, p.giveBack, years);
    }

    function setYearPatch(val, checked) {
      const p = parseAchievements(val);
      return serializeAchievements(checked, p.giveBack, extractChevronYears(val));
    }

    function setGiveBackPatch(val, checked) {
      const p = parseAchievements(val);
      return serializeAchievements(p.patch, checked, extractChevronYears(val));
    }

    function isMemberDuesPaid(val, year = getMemberYear()) {
      const s = String(val || '').trim().toLowerCase();
      const y = String(year || CURRENT_YEAR);
      if (s.includes(y)) return true;
      return y === '2026' && (s === 'yes' || s === 'true' || s === 'paid');
    }
    function toggleMemberDuesYear(val, year, checked) {
      const s = String(val || '');
      const years = new Set((s.match(/20\d{2}/g) || []));
      if (s.toLowerCase() === 'yes' || s.toLowerCase() === 'true' || s.toLowerCase() === 'paid') years.add('2026');
      if (checked) years.add(String(year));
      else years.delete(String(year));
      return Array.from(years).sort().join(', ');
    }

    function updatePatchStockBar() {
      const memItem = state.inventory.find((i) => i['Item SKU'] === 'MAGB-PAT-MEM');
      const gbItem = state.inventory.find((i) => i['Item SKU'] === 'MAGB-PAT-GIVEBACK' || String(i['Item Name'] || '').toLowerCase().includes('give back'));
      const chevItem = state.inventory.find((i) => i['Item SKU'] === 'MAGB-PAT-CHEV');
      document.getElementById('stock-mem-patch').textContent = memItem ? (memItem['Quantity in Stock'] || '0') : '0';
      if (document.getElementById('stock-giveback-patch')) document.getElementById('stock-giveback-patch').textContent = gbItem ? (gbItem['Quantity in Stock'] || '0') : '0';
      document.getElementById('stock-chev-patch').textContent = chevItem ? (chevItem['Quantity in Stock'] || '0') : '0';
    }

    function renderMembers() {
      updatePatchStockBar();
      const q = (document.getElementById('member-search').value || '').trim().toLowerCase();
      const items = state.members.filter((m) => {
        const memship = (m['Membership'] || '').trim().toLowerCase();
        const opRole = (m['Operational Role'] || '').trim().toLowerCase();
        if (memSubTab === 'executives') return memship === 'executive' || /executive|treasurer|president|cto|coordinator/.test(opRole);
        if (memSubTab === 'crew') return opRole === 'member' || memship === 'member';
        if (memSubTab === 'family') return memship === 'family' || opRole === 'family member';
        if (memSubTab === 'friends') return memship === 'friends' || opRole === 'friend of magb';
        if (memSubTab === 'onboarding') {
          const st = (m['Status'] || '').trim().toLowerCase();
          return ['applicant', 'rookie', 'trial period'].includes(st) || Boolean(String(m['Onboarding'] || '').trim());
        }
        return true;
      }).filter((m) =>
        !q ||
        (m['Full Name'] || '').toLowerCase().includes(q) ||
        (m['Discord Name'] || '').toLowerCase().includes(q) ||
        (m['Town / City'] || '').toLowerCase().includes(q) ||
        (m['Email Address'] || '').toLowerCase().includes(q) || (m['Secondary Email'] || '').toLowerCase().includes(q)
      );
      const sortBy = document.getElementById('member-sort')?.value || 'role-asc';
      const lastWord = (n) => {
        const parts = String(n || '').trim().split(/\s+/);
        return (parts[parts.length - 1] || '').toLowerCase();
      };
      const memberTierRank = (m) => {
        const memship = String(m['Membership'] || '').trim().toLowerCase();
        const opRole = String(m['Operational Role'] || '').trim().toLowerCase();
        const status = String(m['Status'] || '').trim().toLowerCase();
        const inactive = /inactive|retired|alumni|suspended|former/.test(status);
        let rank = 6;
        if (memship === 'executive' || /\b(president|vice president|treasurer|secretary|cto|executive|director|founder|board|officer)\b/.test(opRole)) {
          rank = 1;
        } else if (/coordinator|lead|captain/.test(opRole)) {
          rank = 2;
        } else if (['applicant', 'rookie', 'trial period'].includes(status) || /rookie|applicant|trial|provisional/.test(memship)) {
          rank = 4;
        } else if (memship === 'member' || opRole === 'member' || opRole === 'crew' || memship === 'active') {
          rank = 3;
        } else if (memship === 'family' || opRole.includes('family')) {
          rank = 5;
        } else if (memship === 'friends' || memship === 'friend' || opRole.includes('friend')) {
          rank = 6;
        } else {
          rank = 7;
        }
        return inactive ? rank + 10 : rank;
      };
      items.sort((a, b) => {
        const na = (a['Full Name'] || '').trim();
        const nb = (b['Full Name'] || '').trim();
        if (sortBy === 'last-asc') return lastWord(na).localeCompare(lastWord(nb)) || na.localeCompare(nb);
        if (sortBy === 'last-desc') return lastWord(nb).localeCompare(lastWord(na)) || nb.localeCompare(na);
        if (sortBy === 'first-asc') return na.localeCompare(nb);
        if (sortBy === 'rsvps-desc') return (parseInt(b['Active RSVPs'] || '0', 10) || 0) - (parseInt(a['Active RSVPs'] || '0', 10) || 0) || lastWord(na).localeCompare(lastWord(nb));
        if (sortBy === 'role-asc') {
          const ra = memberTierRank(a);
          const rb = memberTierRank(b);
          if (ra !== rb) return ra - rb;
          return (a['Operational Role'] || a['Membership'] || '').localeCompare(b['Operational Role'] || b['Membership'] || '') || lastWord(na).localeCompare(lastWord(nb)) || na.localeCompare(nb);
        }
        if (sortBy === 'year-asc') return (parseInt(a['Year Joined'] || '9999', 10) || 9999) - (parseInt(b['Year Joined'] || '9999', 10) || 9999) || lastWord(na).localeCompare(lastWord(nb));
        if (sortBy === 'year-desc') return (parseInt(b['Year Joined'] || '0', 10) || 0) - (parseInt(a['Year Joined'] || '0', 10) || 0) || lastWord(na).localeCompare(lastWord(nb));
        return 0;
      });
      const container = document.getElementById('members-list');
      container.innerHTML = '';
      items.forEach((m) => {
        const idx = state.members.indexOf(m);
        const memYear = getMemberYear();
        const ach = parseAchievements(m['Patch Achievement'], memYear);
        const duesPaidYear = isMemberDuesPaid(m['Dues Paid'], memYear);
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-sm font-bold text-white">${escapeHtml(m['Full Name'] || 'Unnamed')}</p>
              <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${m['Status'] === 'Active' ? 'bg-lime-400/15 text-lime-300 border border-lime-400/30' : (['Trial Period', 'Applicant', 'Rookie'].includes(m['Status']) ? 'bg-yellow-400/15 text-yellow-300 border border-yellow-400/40' : 'bg-red-500/20 text-red-300 border border-red-500/50')}">Status: ${escapeHtml(m['Status'] || 'Active')}</span>
              <span class="text-xs text-slate-400">${escapeHtml(m['Operational Role'] || m['Membership'] || '')}</span>
              ${(() => {
                const nmLow = String(m['Full Name'] || '').trim().toLowerCase();
                if (!nmLow || !Array.isArray(state.rsvpRows)) return '';
                const mine = state.rsvpRows.filter((r) => String(r['Member Name'] || '').trim().toLowerCase() === nmLow && String(r['Attendance'] || '').trim());
                if (!mine.length) return '';
                const attC = mine.filter((r) => String(r['Attendance']).toLowerCase() === 'attended').length;
                const nsRows = mine.filter((r) => String(r['Attendance']).toLowerCase() === 'no-show');
                if (nsRows.length > 0) {
                  const detail = nsRows.map((r) => `${r['Event Name'] || 'Event'}${r['Attendance Note'] ? ' (' + r['Attendance Note'] + ')' : ''}`).join(' • ');
                  return `<span class="px-2 py-0.5 text-[10px] font-bold bg-red-500/20 text-red-200 border border-red-400/50" title="${escapeHtml('No-Shows: ' + detail)}">✗ ${nsRows.length} No-Show${nsRows.length === 1 ? '' : 's'} • ${attC} Attended</span>`;
                }
                return `<span class="px-2 py-0.5 text-[10px] font-semibold bg-lime-500/15 text-lime-200 border border-lime-400/40">✓ ${attC} Attended</span>`;
              })()}
              ${(memSubTab === 'onboarding' || ['applicant', 'rookie', 'trial period'].includes((m['Status'] || '').toLowerCase()) || String(m['Onboarding'] || '').trim()) ? (() => { const ob = countPipelineDone(m['Onboarding'], getPipelineDefaults('member')); return `<button type="button" data-action="onboarding" class="px-2 py-0.5 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/40">Onboarding: ${ob.done}/${ob.total}</button>`; })() : ''}
            </div>
            <p class="text-xs text-slate-400">
              ${escapeHtml(m['Email Address'] || 'No email')}${m['Secondary Email'] ? ' / ' + escapeHtml(m['Secondary Email']) : ''} • ${escapeHtml(m['Phone Number'] || 'No phone')} • Discord: ${escapeHtml(m['Discord Name'] || '—')}
            </p>
            <p class="text-xs text-slate-500">${escapeHtml([m['Street Address'], m['Town / City'], m['State'], m['Zip Code']].filter(Boolean).join(', ') || 'No address')}</p>
            ${(m['Equipment & Pack'] || m['Notes & Specialization']) ? `<p class="text-xs text-sky-300">Gear: ${escapeHtml(m['Equipment & Pack'] || '—')} • Specialty: ${escapeHtml(m['Notes & Specialization'] || '—')}</p>` : ''}
            <div class="flex flex-wrap items-center gap-2 pt-1">
              ${ach.patch ? '<span class="px-2 py-0.5 text-[11px] font-semibold bg-lime-400/15 text-lime-300 border border-lime-400/30">✓ Member Patch</span>' : ''}
              ${ach.giveBack ? '<span class="px-2 py-0.5 text-[11px] font-semibold bg-sky-400/15 text-sky-300 border border-sky-400/30">✓ Give Back Patch</span>' : ''}
              ${ach.chevron ? `<span class="px-2 py-0.5 text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30">✓ ${escapeHtml(memYear)} Chevron</span>` : ''}
              ${isDuesExempt(m) ? '' : (duesPaidYear
                ? `<span class="px-2 py-0.5 text-[11px] font-semibold bg-sky-400/15 text-sky-300 border border-sky-400/30">✓ ${escapeHtml(memYear)} Dues Paid</span>`
                : `<span class="px-2 py-0.5 text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/40">${escapeHtml(memYear)} Dues Outstanding</span>`
              )}
            </div>
          </div>
          <div class="flex gap-2 shrink-0 self-start sm:self-center">
            <button type="button" data-action="edit" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-action="delete" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
          </div>
        `;
        const obBtn = card.querySelector('[data-action="onboarding"]');
        if (obBtn) obBtn.addEventListener('click', () => openPipelineModal('member', idx));
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('members', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('members', idx, m['Full Name'] || 'Member'));
        container.appendChild(card);
      });
    }

    let docsSubTab = 'ALL';
    function renderDocsSubnav() {
      const bar = document.getElementById('subnav-docs');
      if (!bar) return;
      const cats = [];
      (state.docs || []).forEach((d) => {
        const c = String(d['Category'] || d.category || 'General').trim() || 'General';
        if (!cats.includes(c)) cats.push(c);
      });
      if (docsSubTab !== 'ALL' && !cats.includes(docsSubTab)) docsSubTab = 'ALL';
      const mkBtn = (val, label) => {
        const active = docsSubTab === val;
        const cls = active
          ? 'px-3 py-1.5 text-xs font-semibold bg-lime-400 text-slate-950'
          : 'px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-lime-300';
        return `<button type="button" data-docs-sub="${escapeHtml(val)}" class="${cls}">${escapeHtml(label)}</button>`;
      };
      bar.innerHTML = mkBtn('ALL', 'All Docs') + cats.map((c) => mkBtn(c, c)).join('');
      bar.querySelectorAll('[data-docs-sub]').forEach((b) => {
        b.addEventListener('click', () => {
          docsSubTab = b.dataset.docsSub;
          renderDocs();
        });
      });
    }

    function renderDocs() {
      renderDocsSubnav();
      const q = (document.getElementById('docs-search').value || '').trim().toLowerCase();
      const items = (state.docs || []).filter((d) => {
        const cat = String(d['Category'] || d.category || 'General').trim() || 'General';
        if (docsSubTab !== 'ALL' && cat !== docsSubTab) return false;
        return !q ||
          (d['Title'] || d.title || '').toLowerCase().includes(q) ||
          cat.toLowerCase().includes(q) ||
          (d['Audience'] || d.audience || '').toLowerCase().includes(q) ||
          (d['Notes'] || d.notes || '').toLowerCase().includes(q);
      });

      const container = document.getElementById('docs-list');
      container.innerHTML = '';

      const grouped = {};
      items.forEach((d) => {
        const cat = d['Category'] || d.category || 'General';
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(d);
      });

      container.className = 'columns-1 md:columns-2 gap-4';

      Object.keys(grouped).forEach((cat, catIdx) => {
        const heading = document.createElement('h3');
        heading.className = `text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 ${catIdx === 0 ? 'mt-0' : 'mt-4'}`;
        heading.style.breakAfter = 'avoid';
        heading.style.pageBreakAfter = 'avoid';
        heading.textContent = cat;
        container.appendChild(heading);

        grouped[cat].forEach((doc) => {
          const idx = state.docs.indexOf(doc);
          const title = doc['Title'] || doc.title || 'Untitled Doc';
          const audience = doc['Audience'] || doc.audience || 'Team';
          const url = doc['URL'] || doc.url || '';
          const notes = doc['Notes'] || doc.notes || '';
          const isShared = ['true', 'yes'].includes(String(doc['Share with Members'] ?? doc.shareWithMembers ?? '').trim().toLowerCase());

          const card = document.createElement('div');
          card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3 mb-3 mr-1';
          card.style.breakInside = 'avoid';
          card.style.pageBreakInside = 'avoid';
          card.innerHTML = `
            <div class="min-w-0">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <h4 class="text-sm font-bold text-white break-words min-w-0 flex-1">${escapeHtml(title)}</h4>
                <span class="px-2 py-0.5 rounded text-[11px] font-medium shrink-0 ${isShared ? 'bg-lime-400/15 text-lime-300 border border-lime-400/30' : 'bg-slate-950 text-slate-400 border border-slate-800'}">${isShared ? 'Visibility: Shared' : 'Visibility: Exec Only'}</span>
              </div>
              ${notes ? `<p class="text-xs text-slate-400 mt-1.5 leading-relaxed break-words">${escapeHtml(notes)}</p>` : ''}
            </div>
            <div class="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
              ${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-lime-300 hover:underline shrink-0">Open Document &rarr;</a>` : '<span class="text-xs text-slate-500">Text note only</span>'}
              <div class="flex flex-wrap gap-1.5 shrink-0">
                <button type="button" data-action="toggle-share" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 ${isShared ? 'text-amber-300' : 'text-sky-300'} text-xs font-semibold border border-slate-700">${isShared ? 'Unshare' : 'Share to Members'}</button>
                <button type="button" data-action="edit" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
                <button type="button" data-action="delete" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-red-950 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
              </div>
            </div>
          `;
          card.querySelector('[data-action="toggle-share"]').addEventListener('click', () => {
            const nextShared = isShared ? 'False' : 'True';
            const updated = {
              _row: doc._row,
              Category: cat,
              Title: title,
              Audience: audience,
              URL: url,
              Notes: notes,
              'Share with Members': nextShared
            };
            state.docs[idx] = updated;
            saveState();
            postSheetAction({
              action: 'upsertRow',
              sheetName: 'Docs',
              rowIndex: doc._row || null,
              rowObj: updated
            });
            showToast(nextShared === 'True' ? `Shared "${title}" with Members!` : `Removed "${title}" from Member Docs.`);
            renderDocs();
          });
          card.querySelector('[data-action="edit"]').addEventListener('click', () => {
            state.docs[idx] = {
              _row: doc._row,
              Category: cat,
              Title: title,
              Audience: audience,
              URL: url,
              Notes: notes,
              'Share with Members': isShared ? 'True' : 'False'
            };
            openRecordModal('docs', idx);
          });
          card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('docs', idx, title));
          container.appendChild(card);
        });
      });
    }


    function renderTreasury() {
      const finYr = getFinanceYear();
      const validCharities = (state.charities || []).filter((c) => (c['Charity Name'] || '').trim() !== '');
      const yrDeposits = (state.deposits || []).filter((d) => matchesFinanceYear(d['Date']));
      const yrDonations = (state.donations || []).filter((d) => matchesFinanceYear(d['Donation Date']));
      const yrDisbursements = (state.disbursements || []).filter((d) => matchesFinanceYear(d['Date']));
      const yrExpenses = (state.expenses || []).filter((e) => matchesFinanceYear(e['Expense Date']));
      const depTotal = yrDeposits.reduce((sum, d) => sum + parseFloat(String(d['Amount'] || 0).replace(/[^0-9.-]/g, '')), 0);
      const donTotal = yrDonations.reduce((sum, d) => sum + parseFloat(String(d['Amount'] || 0).replace(/[^0-9.-]/g, '')), 0);
      const disbTotal = yrDisbursements.reduce((sum, d) => sum + parseFloat(String(d['Amount'] || 0).replace(/[^0-9.-]/g, '')), 0);
      document.getElementById('stat-tr-deposits').textContent = fmtMoney(depTotal);
      document.getElementById('stat-tr-donations').textContent = fmtMoney(donTotal);
      document.getElementById('stat-tr-disbursed').textContent = fmtMoney(disbTotal);
      document.getElementById('stat-tr-charities').textContent = validCharities.length;

      const expCatEl = document.getElementById('fin-exp-by-cat');
      const expTagEl = document.getElementById('fin-exp-by-tag');
      const expBkTotEl = document.getElementById('fin-exp-breakdown-total');
      if (expCatEl && expTagEl) {
        const yrExps = (state.expenses || []).filter((e) => matchesFinanceYear(e['Expense Date']));
        const catMap = new Map();
        const tagMap = new Map();
        let expGrand = 0;
        yrExps.forEach((e) => {
          const amt = parseFloat(String(e['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0;
          expGrand += amt;
          const cat = String(e['Category'] || '').trim() || 'Uncategorized';
          catMap.set(cat, (catMap.get(cat) || 0) + amt);
          const tag = String(e['Linked Event / Project'] || '').trim() || 'Untagged';
          tagMap.set(tag, (tagMap.get(tag) || 0) + amt);
        });
        if (expBkTotEl) expBkTotEl.textContent = fmtMoney(expGrand);
        const renderBars = (mapObj, targetEl, barCls) => {
          const entries = Array.from(mapObj.entries()).sort((a, b) => b[1] - a[1]);
          if (!entries.length) {
            targetEl.innerHTML = '<p class="text-xs text-slate-500">No expenses logged for this year.</p>';
            return;
          }
          targetEl.innerHTML = entries.map(([label, val]) => {
            const pct = expGrand > 0 ? Math.min(100, Math.round((val / expGrand) * 100)) : 0;
            return `<div class="space-y-0.5"><div class="flex items-center justify-between text-xs gap-2"><span class="text-slate-200 truncate">${escapeHtml(label)}</span><span class="font-bold text-amber-300 shrink-0">${fmtMoney(val)} <span class="text-slate-500 font-normal">(${pct}%)</span></span></div><div class="h-1.5 bg-slate-950 rounded overflow-hidden"><div class="h-full ${barCls}" style="width:${pct}%"></div></div></div>`;
          }).join('');
        };
        renderBars(catMap, expCatEl, 'bg-amber-400');
        renderBars(tagMap, expTagEl, 'bg-sky-400');
      }

      const chContainer = document.getElementById('fin-income-channels');
      const chTotEl = document.getElementById('fin-channel-total');
      if (chContainer) {
        const classifyCh = (d) => {
          if (d['Channel'] && String(d['Channel']).trim()) return String(d['Channel']).trim();
          const s = `${d['Source'] || ''} ${d['Notes'] || ''}`.toUpperCase();
          if (s.includes('ZEFFY') || s.includes('MAGHOSTBUSTERS.C')) return 'Zeffy / Website';
          if (s.includes('AMER ONLINE GIV') || s.includes('CYBERGRANTS')) return 'Corporate Matching';
          if (s.includes('MDEPOSIT') || s.includes('DEPOSIT') || s.includes('TELE TRF')) return 'Cash / Check Deposit';
          if (s.includes('DOUBLE GOOD')) return 'Fundraiser';
          if (s.includes('PAYPAL')) return 'PayPal';
          if (s.includes('ETSY')) return 'Etsy';
          if (s.includes('SSC VENDOR')) return 'Appearance / EFT';
          if (s.includes('ZELLE')) return 'Zelle';
          if (s.includes('RETURN')) return 'Merchant Return';
          return 'Other';
        };
        const map = {};
        let grand = 0;
        yrDeposits.forEach((d) => {
          const ch = classifyCh(d);
          const amt = parseFloat(String(d['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0;
          if (!map[ch]) map[ch] = { sum: 0, count: 0 };
          map[ch].sum += amt;
          map[ch].count += 1;
          grand += amt;
        });
        if (chTotEl) chTotEl.textContent = `Total: ${fmtMoney(grand)}`;
        const entries = Object.entries(map).sort((a, b) => b[1].sum - a[1].sum);
        chContainer.innerHTML = entries.length
          ? entries.map(([ch, info]) => {
              const pct = grand > 0 ? Math.round((info.sum / grand) * 100) : 0;
              return `
                <div class="space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold text-white">${escapeHtml(ch)} <span class="text-slate-400">(${info.count})</span></span>
                    <span class="font-bold text-lime-300">${fmtMoney(info.sum)} <span class="text-slate-400 font-normal">(${pct}%)</span></span>
                  </div>
                  <div class="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div class="h-full bg-lime-400" style="width:${pct}%"></div>
                  </div>
                </div>
              `;
            }).join('')
          : '<p class="text-xs text-slate-400">No deposits for this period.</p>';
      }

      const expTotal = yrExpenses.reduce((sum, e) => sum + parseFloat(String(e['Amount'] || 0).replace(/[^0-9.-]/g, '')), 0);
      const projAllocatedTotal = (state.projects || []).reduce((sum, p) => {
        const dec = String(p['Funding Decision'] || '').toLowerCase();
        if (dec.includes('hold') || dec.includes('burner')) return sum;
        return sum + (parseFloat(String(p['Allocated Budget'] || 0).replace(/[^0-9.-]/g, '')) || 0);
      }, 0);
      const netFlow = depTotal + donTotal - expTotal - disbTotal;
      let savedBank = null;
      savedBank = state.verifiedBank || null;
      const verEl = document.getElementById('stat-bank-verified');
      const asOfEl = document.getElementById('stat-bank-asof');
      const allocEl = document.getElementById('stat-bank-allocated');
      const availEl = document.getElementById('stat-bank-available');
      const netEl = document.getElementById('stat-bank-netflow');
      if (allocEl) allocEl.textContent = fmtMoney(projAllocatedTotal);
      if (netEl) netEl.textContent = fmtMoney(netFlow);
      const syncMeta = state.financeSyncMeta || {};
      const syncPill = document.getElementById('finance-sync-status-pill');
      const trigBtn = document.getElementById('btn-install-rockland-trigger');
      if (syncPill) {
        const lastTxt = syncMeta.zeffyLastSync ? `Last: ${syncMeta.zeffyLastSync}` : '';
        if (syncMeta.triggerActive) {
          syncPill.className = 'px-2 py-0.5 text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 rounded';
          syncPill.textContent = '🟢 Zeffy Hourly Sync Active' + (lastTxt ? ' • ' + lastTxt : '');
        } else {
          syncPill.className = 'px-2 py-0.5 text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40 rounded';
          syncPill.textContent = '⚪ Zeffy Hourly Sync Not Enabled' + (lastTxt ? ' • ' + lastTxt : '');
        }
      }
      if (trigBtn) {
        trigBtn.textContent = syncMeta.triggerActive ? '✓ Hourly Zeffy Sync Active' : '⚡ Enable Hourly Zeffy Sync';
      }
      if (savedBank && !isNaN(parseFloat(savedBank.balance))) {
        const bal = parseFloat(savedBank.balance);
        if (verEl) verEl.textContent = fmtMoney(bal);
        if (asOfEl) asOfEl.textContent = savedBank.asOf ? 'As of ' + savedBank.asOf : '';
        if (availEl) availEl.textContent = fmtMoney(bal - projAllocatedTotal);
        const inp = document.getElementById('verified-bank-input');
        if (inp && !inp.value) inp.value = bal.toFixed(2);
      } else {
        if (verEl) verEl.textContent = 'Not set';
        if (asOfEl) asOfEl.textContent = '';
        if (availEl) availEl.textContent = '—';
      }

      const sortMode = document.getElementById('treasury-sort')?.value || 'date-desc';
      const sortEntries = (arr) => [...(arr || [])].sort((a, b) => {
        const da = String(a['Date'] || a['Donation Date'] || '');
        const db = String(b['Date'] || b['Donation Date'] || '');
        const aa = parseFloat(a['Amount'] || 0) || 0;
        const ab = parseFloat(b['Amount'] || 0) || 0;
        if (sortMode === 'date-asc') return da.localeCompare(db) || (ab - aa);
        if (sortMode === 'amount-desc') return (ab - aa) || db.localeCompare(da);
        if (sortMode === 'amount-asc') return (aa - ab) || db.localeCompare(da);
        return db.localeCompare(da) || (ab - aa);
      });

      // Render Membership Dues subpanel
      const duesRows = (state.dues || []).filter((d) => matchesFinanceYear(d['Payment Date'], d['Dues Year']));
      const duesTotal = duesRows.reduce((s, d) => s + (parseFloat(String(d['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0), 0);
      const duesEligible = (state.members || []).filter((m) => String(m['Status'] || '').toLowerCase() === 'active' && !/family|friend/i.test(m['Membership'] || m['Operational Role'] || '')).filter((m) => !isDuesExempt(m));
      const duesYearCheck = finYr === 'ALL' ? CURRENT_YEAR : finYr;
      const duesPaidMembers = duesEligible.filter((m) => isMemberDuesPaid(m['Dues Paid'], duesYearCheck));
      const duesUnpaidMembers = duesEligible.filter((m) => !duesPaidMembers.includes(m));
      const unmatchedDues = duesRows.filter((d) => String(d['Match Status'] || '').toLowerCase() === 'unmatched');
      if (document.getElementById('stat-dues-total')) document.getElementById('stat-dues-total').textContent = fmtMoney(duesTotal);
      if (document.getElementById('stat-dues-paid')) document.getElementById('stat-dues-paid').textContent = duesPaidMembers.length;
      if (document.getElementById('stat-dues-unpaid')) document.getElementById('stat-dues-unpaid').textContent = duesUnpaidMembers.length;
      if (document.getElementById('stat-dues-unmatched')) document.getElementById('stat-dues-unmatched').textContent = unmatchedDues.length;

      const umBox = document.getElementById('dues-unmatched-box');
      const umList = document.getElementById('dues-unmatched-list');
      if (umBox && umList) {
        umList.innerHTML = '';
        umBox.classList.toggle('hidden', unmatchedDues.length === 0);
        const memberOpts = '<option value="">Select Member to Link...</option>' + duesEligible.map((m) => `<option value="${escapeHtml(m['Full Name'])}">${escapeHtml(m['Full Name'])}</option>`).join('');
        unmatchedDues.forEach((d) => {
          const dIdx = state.dues.indexOf(d);
          const row = document.createElement('div');
          row.className = 'flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 p-2.5';
          row.innerHTML = `
            <div class="text-xs">
              <strong class="text-white">${escapeHtml(d['Member Name'] || 'Unknown')}</strong> (${escapeHtml(d['Payer Email'] || 'No email')}) • <span class="text-lime-300 font-bold">${fmtMoney(d['Amount'] || 0)}</span> • ${escapeHtml(d['Payment Date'] || '')}
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select class="bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white">${memberOpts}</select>
              <button type="button" class="px-2.5 py-1 bg-lime-400 text-slate-950 font-bold text-xs">Link &amp; Mark Paid</button>
            </div>
          `;
          row.querySelector('button').addEventListener('click', () => {
            const targetName = row.querySelector('select').value;
            if (!targetName) return;
            d['Member Name'] = targetName;
            d['Match Status'] = 'Matched';
            const mem = state.members.find((m) => m['Full Name'] === targetName);
            if (mem) {
              mem['Dues Paid'] = toggleMemberDuesYear(mem['Dues Paid'], d['Dues Year'] || CURRENT_YEAR, true);
              postSheetAction({ action: 'upsertRow', sheetName: 'Members', rowIndex: mem._row, rowObj: mem });
            }
            saveState();
            postSheetAction({ action: 'upsertRow', sheetName: 'Membership Dues', rowIndex: d._row || null, rowObj: d });
            playProtonPowerUp();
            renderTreasury();
            showToast(`Linked payment to ${targetName}!`);
          });
          umList.appendChild(row);
        });
      }

      renderInvoices();
      const duesEl = document.getElementById('dues-list');
      if (duesEl) {
        duesEl.innerHTML = '';
        if (!duesRows.length) {
          duesEl.innerHTML = '<p class="text-xs text-slate-400 italic">No membership dues logged yet. Click + Log Dues Payment or connect Zeffy.</p>';
        } else {
          sortEntries(duesRows).forEach((d) => {
            const idx = state.dues.indexOf(d);
            const isMatched = String(d['Match Status'] || 'Matched').toLowerCase() !== 'unmatched';
            const card = document.createElement('div');
            card.className = 'bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between h-full gap-3';
            card.innerHTML = `
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-sm font-bold text-white">${escapeHtml(d['Member Name'] || 'Member')} (${escapeHtml(d['Dues Year'] || CURRENT_YEAR)})</p>
                  <span class="px-2 py-0.5 text-[10px] font-semibold border ${isMatched ? 'bg-lime-400/15 text-lime-300 border-lime-400/30' : 'bg-pink-500/20 text-pink-300 border-pink-500/40'}">${escapeHtml(d['Match Status'] || 'Matched')}</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(d['Payment Date'] || '')} • ${escapeHtml(d['Payment Method'] || 'Zeffy')}${d['Payer Email'] ? ' • ' + escapeHtml(d['Payer Email']) : ''}</p>
                ${d['Notes'] ? `<p class="text-xs text-slate-500 mt-0.5">${escapeHtml(d['Notes'])}</p>` : ''}
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="text-base font-bold text-lime-300">${fmtMoney(d['Amount'] || 0)}</span>
                <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
                <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
              </div>
            `;
            card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('dues', idx));
            card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('dues', idx, `${d['Member Name'] || 'Dues'} (${fmtMoney(d['Amount'] || 0)})`));
            duesEl.appendChild(card);
          });
        }
      }

      const outEl = document.getElementById('dues-outstanding-list');
      if (outEl) {
        outEl.innerHTML = '';
        if (!duesUnpaidMembers.length) {
          outEl.innerHTML = '<p class="text-xs text-lime-300">All active members have paid their 2026 dues!</p>';
        } else {
          duesUnpaidMembers.forEach((m) => {
            const row = document.createElement('div');
            row.className = 'flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 px-3 py-2';
            row.innerHTML = `
              <span class="text-xs text-slate-200">${escapeHtml(m['Full Name'])} <span class="text-slate-500">(${escapeHtml(m['Operational Role'] || 'Member')})</span></span>
              <button type="button" class="px-2 py-1 bg-slate-800 hover:bg-lime-400 hover:text-slate-950 text-lime-300 text-[11px] font-bold border border-slate-700 shrink-0">Mark $100 Paid</button>
            `;
            row.querySelector('button').addEventListener('click', () => {
              m['Dues Paid'] = toggleMemberDuesYear(m['Dues Paid'], duesYearCheck, true);
              const newDue = {
                'Dues ID': 'DUE-' + Date.now().toString().slice(-5),
                'Payment Date': new Date().toISOString().slice(0, 10),
                'Member Name': m['Full Name'],
                'Payer Email': m['Email Address'] || '',
                'Amount': '100',
                'Payment Method': 'Zeffy',
                'Dues Year': duesYearCheck,
                'Zeffy Payment ID': '',
                'Match Status': 'Matched',
                'Notes': 'Logged from Executive Portal'
              };
              state.dues.unshift(newDue);
              saveState();
              postSheetAction({ action: 'upsertRow', sheetName: 'Members', rowIndex: m._row, rowObj: m });
              postSheetAction({ action: 'upsertRow', sheetName: 'Membership Dues', rowIndex: null, rowObj: newDue });
              playProtonPowerUp();
              renderTreasury();
              showToast(`Marked ${m['Full Name']} ${duesYearCheck} Dues Paid ($100)`);
            });
            outEl.appendChild(row);
          });
        }
      }

      const depEl = document.getElementById('deposits-list');
      depEl.innerHTML = '';
      paginateItems('deposits', sortEntries(yrDeposits), depEl, renderTreasury).forEach((d) => {
        const idx = state.deposits.indexOf(d);
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div>
            <div class="flex flex-wrap items-center gap-1.5">
              <p class="text-sm font-bold text-white break-words">${escapeHtml(d['Source'] || d['Event Name'] || 'Deposit')}</p>
              ${d['Channel'] ? `<span class="px-1.5 py-0.5 text-[10px] font-bold bg-sky-400/15 text-sky-300 border border-sky-400/35 rounded">${escapeHtml(d['Channel'])}</span>` : ''}
            </div>
            <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(d['Date'] || '')}${d['Bank'] ? ' • ' + escapeHtml(d['Bank']) : ''}${d['Notes'] ? ' • ' + escapeHtml(d['Notes']) : ''}</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="text-base font-bold text-lime-300">${fmtMoney(d['Amount'])}</span>
            <button type="button" data-action="to-donation" class="px-2 py-1 bg-sky-500/15 hover:bg-sky-500/30 text-sky-300 text-xs font-bold border border-sky-400/40" title="Log this deposit as a Donation linked to an Event">→ Donation</button>
            <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
          </div>
        `;
        card.querySelector('[data-action="to-donation"]').addEventListener('click', () => {
          const ch = `${d['Channel'] || ''} ${d['Source'] || ''} ${d['Notes'] || ''}`.toUpperCase();
          let meth = 'Website Donation';
          if (ch.includes('AMER ONLINE GIV') || ch.includes('CYBERGRANTS') || ch.includes('CORPORATE MATCH')) meth = 'Benevity / Corporate Match';
          else if (ch.includes('ZEFFY')) meth = 'Zeffy';
          else if (ch.includes('DOUBLE GOOD') || ch.includes('FUNDRAISER')) meth = 'Fundraiser';
          else if (ch.includes('ETSY')) meth = 'Etsy Merch / Payout';
          else if (ch.includes('PAYPAL') || ch.includes('ZELLE')) meth = 'PayPal / Zelle';
          else if (ch.includes('SSC VENDOR') || ch.includes('APPEARANCE')) meth = 'Appearance Fee';
          else if (ch.includes('MDEPOSIT') || ch.includes('DEPOSIT')) meth = 'Cash';
          openRecordModal('donations', -1);
          const f = document.getElementById('record-fields');
          const setVal = (col, v) => { const el = f.querySelector(`[data-col="${col}"]`); if (el && v !== undefined) el.value = v; };
          setVal('Donation Date', d['Date'] || '');
          setVal('Donor Name', d['Source'] || d['Event Name'] || 'Bank Deposit');
          setVal('Amount', d['Amount'] || '');
          setVal('Donation Method', meth);
          setVal('Designation', meth === 'Appearance Fee' ? 'Event Appearance' : 'General Fund');
          setVal('Notes', `From Bank Deposit ${d['Deposit ID'] || ''}: ${d['Notes'] || ''}`.trim());
        });
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('deposits', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('deposits', idx, `${d['Event Name'] || 'Deposit'} (${fmtMoney(d['Amount'])})`));
        depEl.appendChild(card);
      });

      const donEl = document.getElementById('donations-list');
      if (donEl) {
        donEl.innerHTML = '';
        const dType = document.getElementById('donations-type-filter')?.value || 'ALL';
        const dQuery = (document.getElementById('donations-search')?.value || '').trim().toLowerCase();
        const filteredDons = sortEntries(yrDonations).filter((d) => {
          if (dType !== 'ALL' && String(d['Donation Method'] || '').trim().toLowerCase() !== dType.toLowerCase()) return false;
          if (dQuery && !`${d['Donor Name'] || ''} ${d['Associated Event'] || ''} ${d['Donation Method'] || ''} ${d['Designation'] || ''} ${d['Notes'] || ''}`.toLowerCase().includes(dQuery)) return false;
          return true;
        });
        paginateItems('donations', filteredDons, donEl, renderTreasury).forEach((d) => {
          const idx = state.donations.indexOf(d);
          const card = document.createElement('div');
          card.className = 'bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between h-full gap-3';
          card.innerHTML = `
            <div>
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="text-sm font-bold text-white">${escapeHtml(d['Donor Name'] || 'Donor')}</p>
                ${d['Donation Method'] ? `<span class="px-1.5 py-0.5 text-[10px] font-bold bg-sky-400/15 text-sky-300 border border-sky-400/35 rounded">${escapeHtml(d['Donation Method'])}</span>` : ''}
                ${d['Designation'] ? `<span class="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 rounded">${escapeHtml(d['Designation'])}</span>` : ''}
              </div>
              <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(d['Donation Date'] || '')}${d['Associated Event'] ? ` • ${escapeHtml(d['Associated Event'])}` : ''}${d['Notes'] ? ` • ${escapeHtml(d['Notes'])}` : ''}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-base font-bold text-pink-300">${fmtMoney(d['Amount'])}</span>
              <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
              <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
            </div>
          `;
          card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('donations', idx));
          card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('donations', idx, `${d['Donor Name'] || 'Donation'} (${fmtMoney(d['Amount'])})`));
          donEl.appendChild(card);
        });
      }

      const etsyEl = document.getElementById('etsy-sales-list');
      if (etsyEl) {
        const isEtsyRow = (d) => /etsy/i.test(`${d['Donation Method'] || ''} ${d['Donation Type'] || ''} ${d['Donor Name'] || ''} ${d['Donor / Source'] || ''} ${d['Notes'] || ''}`);
        const etsyRows = sortEntries(yrDonations.filter(isEtsyRow));
        const eQuery = (document.getElementById('etsy-sales-search')?.value || '').trim().toLowerCase();
        const filteredEtsy = etsyRows.filter((d) => !eQuery || `${d['Donor Name'] || d['Donor / Source'] || ''} ${d['Notes'] || ''} ${d['Donation Date'] || d['Date'] || ''}`.toLowerCase().includes(eQuery));
        const totalEtsyRev = filteredEtsy.reduce((s, d) => s + numVal(d['Amount']), 0);
        const avgEtsy = filteredEtsy.length ? (totalEtsyRev / filteredEtsy.length) : 0;
        const revEl = document.getElementById('etsy-stat-rev'); if (revEl) revEl.textContent = fmtMoney(totalEtsyRev);
        const ordEl = document.getElementById('etsy-stat-orders'); if (ordEl) ordEl.textContent = String(filteredEtsy.length);
        const avgEl = document.getElementById('etsy-stat-avg'); if (avgEl) avgEl.textContent = fmtMoney(avgEtsy);

        const itemCounts = new Map();
        filteredEtsy.forEach((d) => {
          const note = String(d['Notes'] || '').replace(/^Etsy\s*#\S+\s*[—-]\s*/i, '').trim();
          if (!note) return;
          note.split(',').forEach((part) => {
            const p = part.trim();
            if (!p) return;
            const m = p.match(/^(\d+)\s*x\s+(.+)$/i);
            const qty = m ? parseInt(m[1], 10) : 1;
            const name = (m ? m[2] : p).trim();
            if (!name) return;
            itemCounts.set(name, (itemCounts.get(name) || 0) + qty);
          });
        });
        const topItemsEl = document.getElementById('etsy-top-items');
        const topCntEl = document.getElementById('etsy-top-items-count');
        const sortedItems = Array.from(itemCounts.entries()).sort((a, b) => b[1] - a[1]);
        if (topCntEl) topCntEl.textContent = `${sortedItems.length} unique item(s)`;
        if (topItemsEl) {
          topItemsEl.innerHTML = sortedItems.length
            ? sortedItems.slice(0, 12).map(([name, qty]) => `<div class="flex items-center justify-between gap-2 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2 text-xs"><span class="text-slate-200 truncate" title="${escapeHtml(name)}">${escapeHtml(name)}</span><span class="px-2 py-0.5 rounded bg-lime-400/15 text-lime-300 font-bold shrink-0">${qty} sold</span></div>`).join('')
            : '<p class="text-xs text-slate-400 col-span-full">No itemized Etsy sales yet. Click 📥 Import Etsy / ✨ AI to import orders.</p>';
        }

        etsyEl.innerHTML = '';
        if (!filteredEtsy.length) {
          etsyEl.innerHTML = '<div class="bg-slate-900 border border-slate-800 p-4 text-xs text-slate-400 col-span-full">No Etsy orders found for this filter.</div>';
        } else {
          filteredEtsy.forEach((d) => {
            const idx = state.donations.indexOf(d);
            const buyer = d['Donor Name'] || d['Donor / Source'] || 'Etsy Order';
            const dt = d['Donation Date'] || d['Date'] || '';
            const card = document.createElement('div');
            card.className = 'bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between h-full gap-3';
            card.innerHTML = `
              <div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <p class="text-sm font-bold text-white">${escapeHtml(buyer)}</p>
                  <span class="px-1.5 py-0.5 text-[10px] font-bold bg-sky-400/15 text-sky-300 border border-sky-400/40 rounded">Etsy</span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(dt)}</p>
                ${d['Notes'] ? `<p class="text-xs text-slate-200 mt-1.5">${escapeHtml(d['Notes'])}</p>` : ''}
              </div>
              <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <span class="text-base font-bold text-lime-300">${fmtMoney(d['Amount'])}</span>
                <div class="flex items-center gap-2">
                  <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
                  <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
                </div>
              </div>
            `;
            card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('donations', idx));
            card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('donations', idx, `${buyer} (${fmtMoney(d['Amount'])})`));
            etsyEl.appendChild(card);
          });
        }
      }

      const disbEl = document.getElementById('disbursements-list');
      disbEl.innerHTML = '';
      paginateItems('disbursements', sortEntries(yrDisbursements), disbEl, renderTreasury).forEach((d) => {
        const idx = state.disbursements.indexOf(d);
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div class="flex items-start gap-3">
            ${renderMediaThumb(d['Photo'], d['Charity Recipient'] || 'Receipt')}
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="text-sm font-bold text-white">${escapeHtml(d['Charity Recipient'] || 'Charity')}</p>
                ${d['Photo'] ? '<span class="px-1.5 py-0.5 text-[10px] font-bold bg-lime-500/15 text-lime-300 border border-lime-400/40 rounded">✓ Receipt</span>' : '<span class="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/40 rounded">No Receipt</span>'}
              </div>
              <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(d['Date'] || '')} • ${escapeHtml(d['Associated Event'] || '')} • ${escapeHtml(d['Disbursement Method'] || '')}</p>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2 shrink-0 pt-2 border-t border-slate-800/80">
            <span class="text-base font-bold text-sky-400">${fmtMoney(d['Amount'])}</span>
            <div class="flex items-center gap-2">
              <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">${d['Photo'] ? 'Edit' : '📄 Upload / Edit'}</button>
              <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
            </div>
          </div>
        `;
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('disbursements', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('disbursements', idx, `${d['Charity Recipient'] || 'Disbursement'} (${fmtMoney(d['Amount'])})`));
        disbEl.appendChild(card);
      });

      const q = (document.getElementById('charities-search').value || '').trim().toLowerCase();
      const chEl = document.getElementById('charities-list');
      chEl.innerHTML = '';
      validCharities.filter((c) => !q || (c['Charity Name'] || '').toLowerCase().includes(q) || (c['Location'] || '').toLowerCase().includes(q)).slice(0, 30).forEach((c) => {
        const idx = state.charities.indexOf(c);
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between h-full gap-3';
        card.innerHTML = `
          <div>
            <div class="flex items-center gap-2">
              <p class="text-sm font-bold text-white">${escapeHtml(c['Charity Name'] || 'Charity')}</p>
              ${(() => {
                const s = String(c['SONY Approved'] || '').trim().toLowerCase();
                if (s === 'true' || s === 'yes') return '<span class="px-2 py-0.5 text-[10px] font-bold bg-lime-400/15 text-lime-300 border border-lime-400/30">SONY: Approved</span>';
                if (s === 'pending') return '<span class="px-2 py-0.5 text-[10px] font-bold bg-yellow-400/15 text-yellow-300 border border-yellow-400/40">SONY: Pending</span>';
                if (s === 'false' || s === 'no') return '<span class="px-2 py-0.5 text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/50">SONY: Not Approved</span>';
                return '';
              })()}
            </div>
            <p class="text-xs text-slate-400 mt-0.5">${escapeHtml(c['Legal Status'] || '')} • ${escapeHtml(c['Location'] || '')} • ${escapeHtml(c['Default Disbursement Method'] || '')}</p>
          </div>
          <div class="flex gap-2 shrink-0">
            <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
            <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
          </div>
        `;
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('charities', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('charities', idx, c['Charity Name'] || 'Charity'));
        chEl.appendChild(card);
      });

      renderRecurringAndBudgets(yrExpenses, savedBank ? parseFloat(savedBank.balance) : null, projAllocatedTotal);
    }

    function renderRecurringAndBudgets(yrExpenses, verifiedBal, projAllocatedTotal) {
      const recEl = document.getElementById('recurring-list');
      const budEl = document.getElementById('budgets-list');
      if (!recEl || !budEl) return;

      const recRows = (yrExpenses || []).filter((e) => isRecurringExpense(e) || String(e['Linked Event / Project'] || '').trim() === 'Recurring / Annual');
      const recTotal = recRows.reduce((s, e) => s + (parseFloat(String(e['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0), 0);

      const groups = {};
      recRows.forEach((e) => {
        const rawV = String(e['Vendor / Payee'] || 'Recurring Service').trim();
        const key = rawV.replace(/\s+#?\d+.*$/, '').toUpperCase().slice(0, 28) || 'RECURRING';
        if (!groups[key]) groups[key] = { name: rawV, cat: e['Category'] || 'Recurring', items: [], total: 0, latestDate: '', latestAmt: 0 };
        const amt = parseFloat(String(e['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0;
        const dt = String(e['Expense Date'] || '');
        groups[key].items.push(e);
        groups[key].total += amt;
        if (!groups[key].latestDate || dt >= groups[key].latestDate) {
          groups[key].latestDate = dt;
          groups[key].latestAmt = amt;
          groups[key].name = rawV;
          groups[key].cat = e['Category'] || groups[key].cat;
        }
      });

      const groupList = Object.values(groups).sort((a, b) => b.total - a.total);

      recEl.innerHTML = '';
      if (!groupList.length) {
        recEl.innerHTML = '<div class="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">No recurring expenses found for this year. Tag an expense as <strong>Recurring / Annual</strong> or click <strong>+ Log Recurring Expense</strong>.</div>';
      } else {
        groupList.forEach((g) => {
          const card = document.createElement('div');
          card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3';
          card.innerHTML = `
            <div>
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="text-sm font-bold text-white">${escapeHtml(g.name)}</p>
                  <p class="text-[11px] text-sky-300 mt-0.5">${escapeHtml(g.cat)} • ${g.items.length} payment${g.items.length === 1 ? '' : 's'}</p>
                </div>
                <span class="px-2 py-0.5 text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-400/40 rounded">🔁 Recurring</span>
              </div>
              <p class="text-xs text-slate-400 mt-2">Last paid: <strong class="text-slate-200">${escapeHtml(g.latestDate || '—')}</strong> (${fmtMoney(g.latestAmt)})</p>
            </div>
            <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
              <span class="text-sm font-bold text-amber-300">YTD: ${fmtMoney(g.total)}</span>
              <button type="button" data-action="log-renewal" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">+ Log Renewal</button>
            </div>
          `;
          card.querySelector('[data-action="log-renewal"]').addEventListener('click', () => {
            openRecordModal('expenses', -1, {
              'Vendor / Payee': g.name,
              'Category': g.cat,
              'Amount': g.latestAmt ? g.latestAmt.toFixed(2) : '',
              'Linked Event / Project': 'Recurring / Annual',
              'Expense Date': TODAY_ISO
            });
          });
          recEl.appendChild(card);
        });
      }

      // Render Project Budget Allocations vs Actual Spend
      const allExpenses = state.expenses || [];
      const projs = state.projects || [];
      budEl.innerHTML = '';
      if (!projs.length) {
        budEl.innerHTML = '<div class="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">No projects found. Click <strong>+ New Project Budget</strong> to add one.</div>';
        return;
      }
      projs.forEach((p, idx) => {
        const title = String(p['Task'] || 'Untitled Project').trim();
        const dec = String(p['Funding Decision'] || 'Pending').trim();
        const alloc = parseFloat(String(p['Allocated Budget'] || 0).replace(/[^0-9.-]/g, '')) || 0;
        const est = parseFloat(String(p['Estimated Cost'] || 0).replace(/[^0-9.-]/g, '')) || 0;
        const tagMatch = ('Project: ' + title).toLowerCase();
        const actual = allExpenses.filter((e) => String(e['Linked Event / Project'] || '').trim().toLowerCase() === tagMatch)
          .reduce((s, e) => s + (parseFloat(String(e['Amount'] || 0).replace(/[^0-9.-]/g, '')) || 0), 0);
        const rem = alloc - actual;
        const pct = alloc > 0 ? Math.min(100, Math.round((actual / alloc) * 100)) : 0;
        const isHold = /hold|burner/i.test(dec);
        const decCls = isHold ? 'bg-slate-800 text-slate-300 border-slate-700' : /approved|pursue/i.test(dec) ? 'bg-lime-500/20 text-lime-300 border-lime-400/40' : 'bg-amber-500/20 text-amber-300 border-amber-400/40';
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3';
        card.innerHTML = `
          <div>
            <div class="flex items-start justify-between gap-2">
              <p class="text-sm font-bold text-white">${escapeHtml(title)}</p>
              <span class="px-2 py-0.5 text-[10px] font-bold border rounded ${decCls}">${escapeHtml(dec)}</span>
            </div>
            <div class="grid grid-cols-3 gap-2 mt-2 text-xs">
              <div><span class="text-[10px] text-slate-400 block">Allocated</span><strong class="text-amber-300">${fmtMoney(alloc)}</strong></div>
              <div><span class="text-[10px] text-slate-400 block">Actual Spent</span><strong class="text-sky-300">${fmtMoney(actual)}</strong></div>
              <div><span class="text-[10px] text-slate-400 block">Remaining</span><strong class="${rem < 0 ? 'text-red-400' : 'text-lime-300'}">${fmtMoney(rem)}</strong></div>
            </div>
            ${alloc > 0 ? `<div class="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 mt-2"><div class="h-full ${rem < 0 ? 'bg-red-400' : 'bg-lime-400'}" style="width:${pct}%"></div></div>` : `<p class="text-[11px] text-slate-500 mt-1.5">Est. Cost: ${fmtMoney(est)} • No allocated budget set</p>`}
          </div>
          <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
            <span class="text-[11px] text-slate-400">${escapeHtml(p['Owner'] || 'Unassigned')} • ${escapeHtml(p['Status'] || '')}</span>
            <button type="button" data-action="edit-bud" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-semibold border border-slate-700">Edit Budget</button>
          </div>
        `;
        card.querySelector('[data-action="edit-bud"]').addEventListener('click', () => openRecordModal('projects', idx));
        budEl.appendChild(card);
      });
    }


    let projFilter = 'all';
    function renderProjectBudgetList() {
      const listEl = document.getElementById('projects-budget-list');
      const totEl = document.getElementById('projects-budget-totals');
      if (!listEl) return;
      listEl.innerHTML = '';
      const items = state.projects || [];
      if (totEl) {
        let totEst = 0, totApprovedEst = 0, totAlloc = 0;
        items.forEach((p) => {
          const e = parseFloat(String(p['Expected Cost'] || 0).replace(/[^0-9.-]/g, '')) || 0;
          const a = parseFloat(String(p['Allocated Budget'] || 0).replace(/[^0-9.-]/g, '')) || 0;
          const d = String(p['Funding Decision'] || '').toLowerCase();
          totEst += e;
          totAlloc += a;
          if (d.includes('approved') || d.includes('funded')) totApprovedEst += e;
        });
        totEl.innerHTML = `
          <span class="px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30">Total Est: ${fmtMoney(totEst)}</span>
          <span class="px-2 py-0.5 rounded bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">Approved Est: ${fmtMoney(totApprovedEst)}</span>
          <span class="px-2 py-0.5 rounded bg-sky-400/15 text-sky-300 border border-sky-400/30">Allocated: ${fmtMoney(totAlloc)}</span>
        `;
      }
      if (!items.length) {
        listEl.innerHTML = '<div class="bg-slate-900 border border-slate-800 p-4 text-xs text-slate-400">No projects yet.</div>';
        return;
      }
      const decisions = (state.dropdowns && state.dropdowns.fundingDecisions) || ['Approved / Pursue', 'Under Review', 'On Hold / Back Burner', 'Funded / Complete'];
      let dragSrcIdx = -1;

      function getDecisionStyles(val) {
        const low = String(val || '').toLowerCase();
        if (low.includes('approved')) {
          return {
            card: 'border-emerald-400/45 border-l-4 border-l-emerald-400',
            select: 'bg-emerald-950/80 border-emerald-400 text-emerald-300 focus:border-emerald-300',
            dot: 'bg-emerald-400'
          };
        }
        if (low.includes('funded') || low.includes('complete')) {
          return {
            card: 'border-sky-400/45 border-l-4 border-l-sky-400',
            select: 'bg-sky-950/80 border-sky-400 text-sky-300 focus:border-sky-300',
            dot: 'bg-sky-400'
          };
        }
        if (low.includes('hold') || low.includes('burner')) {
          return {
            card: 'border-rose-400/35 border-l-4 border-l-rose-400/70 opacity-85',
            select: 'bg-rose-950/70 border-rose-400/70 text-rose-300 focus:border-rose-300',
            dot: 'bg-rose-400'
          };
        }
        return {
          card: 'border-amber-400/45 border-l-4 border-l-amber-400',
          select: 'bg-amber-950/80 border-amber-400 text-amber-300 focus:border-amber-300',
          dot: 'bg-amber-400'
        };
      }

      function getOptionColor(opt) {
        const low = String(opt || '').toLowerCase();
        if (low.includes('approved')) return 'color:#6ee7b7;background:#064e3b;';
        if (low.includes('funded') || low.includes('complete')) return 'color:#7dd3fc;background:#0c4a6e;';
        if (low.includes('hold') || low.includes('burner')) return 'color:#fda4af;background:#4c0519;';
        return 'color:#fcd34d;background:#451a03;';
      }

      items.forEach((p, idx) => {
        const expCost = parseFloat(String(p['Expected Cost'] || 0).replace(/[^0-9.-]/g, '')) || 0;
        const allocCost = parseFloat(String(p['Allocated Budget'] || 0).replace(/[^0-9.-]/g, '')) || 0;
        const dec = String(p['Funding Decision'] || 'Under Review');
        const st = getDecisionStyles(dec);
        const title = p['Task'] || p['Project Name'] || p['Title'] || 'Untitled Project';
        const owner = String(p['Owner'] || p['Lead'] || p['Assigned To'] || '').trim();
        const status = String(p['Status'] || '').trim();
        const notes = String(p['Notes'] || p['Description'] || '').trim();
        const subParts = [owner ? `Lead: ${owner}` : '', status ? `Build: ${status}` : '', notes].filter(Boolean);
        const subLine = subParts.join(' • ');

        const row = document.createElement('div');
        row.draggable = true;
        row.className = `bg-slate-900 border ${st.card} rounded-lg px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 cursor-grab active:cursor-grabbing`;
        row.innerHTML = `
          <div class="flex items-start gap-2.5 min-w-0 flex-1">
            <span class="text-slate-500 text-xs select-none mt-0.5 shrink-0" title="Drag to reorder">☰</span>
            <span class="px-1.5 py-0.5 text-[10px] font-bold bg-slate-950 border border-slate-700 text-slate-300 shrink-0 mt-0.5">#${idx + 1}</span>
            <div class="min-w-0 flex-1 space-y-0.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs sm:text-sm font-bold text-white break-words">${escapeHtml(title)}</span>
                <span class="px-2 py-0.5 text-[11px] font-bold rounded bg-amber-400/15 text-amber-300 border border-amber-400/35 shrink-0">Est: ${fmtMoney(expCost)}</span>
                ${allocCost > 0 ? `<span class="px-2 py-0.5 text-[11px] font-bold rounded bg-sky-400/15 text-sky-300 border border-sky-400/35 shrink-0">Alloc: ${fmtMoney(allocCost)}</span>` : ''}
              </div>
              ${subLine ? `<p class="text-[11px] text-slate-400 line-clamp-1">${escapeHtml(subLine)}</p>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            <span class="w-2 h-2 rounded-full ${st.dot} shrink-0" aria-hidden="true"></span>
            <select data-budget-dec class="border rounded px-2.5 py-1 text-[11px] font-bold focus:outline-none ${st.select}">
              ${decisions.map((d) => `<option value="${escapeHtml(d)}" style="${getOptionColor(d)}" ${d === dec ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
            </select>
            <button type="button" data-move="up" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 text-xs border border-slate-700 rounded" title="Move Up">↑</button>
            <button type="button" data-move="down" ${idx === items.length - 1 ? 'disabled' : ''} class="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 text-xs border border-slate-700 rounded" title="Move Down">↓</button>
          </div>
        `;
        row.addEventListener('dragstart', () => { dragSrcIdx = idx; row.classList.add('opacity-50'); });
        row.addEventListener('dragend', () => { row.classList.remove('opacity-50'); });
        row.addEventListener('dragover', (e) => { e.preventDefault(); });
        row.addEventListener('drop', (e) => {
          e.preventDefault();
          if (dragSrcIdx < 0 || dragSrcIdx === idx) return;
          const [moved] = state.projects.splice(dragSrcIdx, 1);
          state.projects.splice(idx, 0, moved);
          state.projects.forEach((pr, i) => { pr['Priority Rank'] = i + 1; });
          postSheetAction({ action: 'saveProjectOrder', order: state.projects.map((pr) => ({ row: pr._row || null, task: pr['Task'] || '' })) });
          renderProjectBudgetList();
          renderProjects();
          showToast(`Moved "${moved['Task'] || 'Project'}" to #${idx + 1}`);
        });
        row.querySelector('[data-budget-dec]').addEventListener('change', (e) => {
          p['Funding Decision'] = e.target.value;
          saveState();
          postSheetAction({ action: 'upsertRow', sheetName: 'PROJECTS', rowIndex: p._row || null, rowObj: p });
          renderProjectBudgetList();
          renderProjects();
          showToast(`${title}: ${e.target.value}`);
        });
        row.querySelector('[data-move="up"]').addEventListener('click', () => {
          if (idx === 0) return;
          [state.projects[idx - 1], state.projects[idx]] = [state.projects[idx], state.projects[idx - 1]];
          state.projects.forEach((pr, i) => { pr['Priority Rank'] = i + 1; });
          postSheetAction({ action: 'saveProjectOrder', order: state.projects.map((pr) => ({ row: pr._row || null, task: pr['Task'] || '' })) });
          renderProjectBudgetList(); renderProjects();
        });
        row.querySelector('[data-move="down"]').addEventListener('click', () => {
          if (idx >= state.projects.length - 1) return;
          [state.projects[idx + 1], state.projects[idx]] = [state.projects[idx], state.projects[idx + 1]];
          state.projects.forEach((pr, i) => { pr['Priority Rank'] = i + 1; });
          postSheetAction({ action: 'saveProjectOrder', order: state.projects.map((pr) => ({ row: pr._row || null, task: pr['Task'] || '' })) });
          renderProjectBudgetList(); renderProjects();
        });
        listEl.appendChild(row);
      });
    }
    function renderProjects() {
      const allProjs = state.projects || [];
      const numVal = (v) => parseFloat(String(v || 0).replace(/[^0-9.-]/g, '')) || 0;
      const totExp = allProjs.reduce((s, p) => s + numVal(p['Expected Cost']), 0);
      const totAlloc = allProjs.reduce((s, p) => s + numVal(p['Allocated Budget']), 0);
      const cntApproved = allProjs.filter((p) => String(p['Funding Decision'] || '').toLowerCase().includes('approved')).length;
      const cntHold = allProjs.filter((p) => { const d = String(p['Funding Decision'] || '').toLowerCase(); return d.includes('hold') || d.includes('burner'); }).length;
      if (document.getElementById('stat-proj-expected')) document.getElementById('stat-proj-expected').textContent = fmtMoney(totExp);
      if (document.getElementById('stat-proj-allocated')) document.getElementById('stat-proj-allocated').textContent = fmtMoney(totAlloc);
      if (document.getElementById('stat-proj-approved')) document.getElementById('stat-proj-approved').textContent = cntApproved;
      if (document.getElementById('stat-proj-hold')) document.getElementById('stat-proj-hold').textContent = cntHold;

      const q = (document.getElementById('proj-search').value || '').trim().toLowerCase();
      const fundFilter = document.getElementById('proj-funding-filter')?.value || 'ALL';
      let list = allProjs.filter((p) => {
        if (projFilter === 'help' && !(p['Help Wanted'] || '').toLowerCase().includes('yes')) return false;
        if (fundFilter !== 'ALL' && String(p['Funding Decision'] || '').trim() !== fundFilter) return false;
        if (!q) return true;
        return (p['Task'] || '').toLowerCase().includes(q) ||
               (p['Description'] || '').toLowerCase().includes(q) ||
               (p['Owner'] || '').toLowerCase().includes(q) ||
               (p['Volunteers'] || '').toLowerCase().includes(q) ||
               (p['Help Details'] || '').toLowerCase().includes(q);
      });

      const hideDone = document.getElementById('proj-hide-done').checked;
      const sortBy = document.getElementById('proj-sort').value;
      const prioRank = { 'TOP PRIORITY': 1, "I'm working here!": 2, "It's on the list": 3, 'I had a dream...': 4, 'Yay, Complete!': 5 };
      const fundRank = { 'Approved / Pursue': 1, 'Under Review': 2, 'Funded / Complete': 3, 'On Hold / Back Burner': 4 };
      list = list.filter((p) => !hideDone || !['completed', 'yay, complete!'].includes((p['Status'] || '').toLowerCase()) && (p['Priority'] || '').toLowerCase() !== 'yay, complete!');
      list.sort((a, b) => {
        if (sortBy === 'priority') return (prioRank[a['Priority']] || 9) - (prioRank[b['Priority']] || 9);
        if (sortBy === 'funding') return (fundRank[a['Funding Decision']] || 9) - (fundRank[b['Funding Decision']] || 9);
        if (sortBy === 'cost-desc') return numVal(b['Expected Cost']) - numVal(a['Expected Cost']);
        if (sortBy === 'budget-desc') return numVal(b['Allocated Budget']) - numVal(a['Allocated Budget']);
        if (sortBy === 'status') return (a['Status'] || '').localeCompare(b['Status'] || '');
        if (sortBy === 'due') return (a['Due Date'] || '9999-99-99').localeCompare(b['Due Date'] || '9999-99-99');
        return (a['Task'] || '').localeCompare(b['Task'] || '');
      });
      const container = document.getElementById('projects-list');
      container.innerHTML = '';
      list.forEach((p) => {
        const idx = state.projects.indexOf(p);
        const needsHelp = (p['Help Wanted'] || '').toLowerCase().includes('yes');
        const isDone = (p['Status'] || '').toLowerCase() === 'completed';
        const card = document.createElement('div');
        card.className = 'bg-slate-900 border border-slate-800 p-4 space-y-3';
        card.innerHTML = `
          <div class="flex flex-col gap-2">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm sm:text-base font-bold text-white">${escapeHtml(p['Task'])}</h3>
                <span class="px-2 py-0.5 text-[10px] font-semibold border ${isDone ? 'bg-lime-400/20 text-lime-300 border-lime-400/40' : 'bg-slate-800 text-sky-300 border-slate-700'}">Build: ${escapeHtml(p['Status'])}</span>
                ${p['Funding Decision'] ? (() => { const fd = String(p['Funding Decision']); const cls = fd.includes('Approved') || fd.includes('Funded') ? 'bg-lime-400/15 text-lime-300 border-lime-400/30' : (fd.includes('Hold') ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-amber-400/15 text-amber-300 border-amber-400/40'); return `<span class="px-2 py-0.5 text-[10px] font-semibold border ${cls}">Funding: ${escapeHtml(fd)}</span>`; })() : ''}
                ${needsHelp ? '<span class="px-2 py-0.5 text-[10px] font-bold bg-pink-500/20 text-pink-300 border border-pink-500/50">Needs Help!</span>' : ''}
              </div>
              <p class="text-xs text-slate-400 mt-1">Priority: <strong class="text-slate-200">${escapeHtml(p['Priority'] || 'Normal')}</strong> • Owner: <strong class="text-slate-200">${escapeHtml(p['Owner'] || 'Unassigned')}</strong>${p['Location'] ? ' • Location: ' + escapeHtml(p['Location']) : ''}${p['Due Date'] ? ' • Due: ' + escapeHtml(p['Due Date']) : ''}${(numVal(p['Expected Cost']) > 0 || numVal(p['Allocated Budget']) > 0) ? ` • <span class="text-amber-300">Est: ${fmtMoney(numVal(p['Expected Cost']))} / Budget: ${fmtMoney(numVal(p['Allocated Budget']))}</span>` : ''}</p>
            </div>
            <div class="flex gap-1.5 shrink-0">
              <button type="button" data-action="edit" class="px-2.5 py-1 bg-slate-800 text-lime-300 text-xs font-semibold border border-slate-700">Edit</button>
              <button type="button" data-action="delete" class="px-2.5 py-1 bg-slate-800 text-red-400 text-xs font-medium border border-slate-700">Delete</button>
            </div>
          </div>
          ${p['Description'] ? `<p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(p['Description'])}</p>` : ''}
          ${p['Help Details'] ? `<p class="text-xs text-pink-300 bg-pink-950/30 border border-pink-500/30 px-3 py-2"><strong>Help needed:</strong> ${escapeHtml(p['Help Details'])}</p>` : ''}
          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <p class="text-xs text-slate-400">Volunteers: <span class="text-lime-300">${escapeHtml(p['Volunteers'] || 'None yet')}</span></p>
            <form class="flex flex-wrap gap-2">
              <input type="text" list="core-member-roster-list" placeholder="Your name to help..." class="w-44 bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white" />
              <button type="submit" class="px-3 py-1.5 bg-pink-500 hover:bg-pink-400 text-slate-950 font-bold text-xs">Offer Help</button>
            </form>
          </div>
        `;
        card.querySelector('[data-action="edit"]').addEventListener('click', () => openRecordModal('projects', idx));
        card.querySelector('[data-action="delete"]').addEventListener('click', () => requestDelete('projects', idx, p['Task'] || 'Project'));
        card.querySelector('form').addEventListener('submit', (e) => {
          e.preventDefault();
          const inp = card.querySelector('form input');
          const name = inp.value.trim();
          if (!name) { showToast('Enter your name to offer help.', true); return; }
          const cur = (p['Volunteers'] || '').split(',').map((x) => x.trim()).filter(Boolean);
          if (!cur.some((v) => v.toLowerCase() === name.toLowerCase())) {
            cur.push(name);
            p['Volunteers'] = cur.join(', ');
            saveState();
            postSheetAction({ action: 'upsertRow', sheetName: 'PROJECTS', rowIndex: p._row, rowObj: p });
            showToast(`Added ${name} as volunteer on "${p['Task']}"!`);
            renderProjects();
          } else {
            showToast(`${name} is already volunteering here.`, true);
          }
        });
        container.appendChild(card);
      });
    }

    const SHEET_MAP = {
      events: 'Events',
      intake: 'Event Intake',
      dues: 'Membership Dues',
      invoices: 'Invoices',
      inventory: 'Inventory',
      raffles: 'Raffle Items',
      expenses: 'Expenses',
      members: 'Members',
      docs: 'Docs',
      deposits: 'Bank Deposits',
      donations: 'Donations',
      polls: 'Polls',
      disbursements: 'Charity Disbursements',
      charities: 'Charities',
      projects: 'PROJECTS',
      props: 'Set Inventory',
      baskets: 'Raffle Packages',
      auctions: 'Auctions',
      vendors: 'Vendors',
      storageLocations: 'Storage Locations'
    };

    const DATE_FIELDS = new Set(['Start Date', 'End Date', 'Event Date Start', 'Event Date End', 'Expense Date', 'Date', 'Donation Date', 'Due Date', 'Proposed Date', 'Payment Date']);

