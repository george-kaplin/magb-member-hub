    // === ALERTS & ANNOUNCEMENTS CENTER (Bell Badge + Android App Badge) ===
    const EXEC_READ_ALERTS_KEY = 'magb_exec_read_alerts_v1';
    function getExecReadAlerts() {
      try { return new Set(JSON.parse(localStorage.getItem(EXEC_READ_ALERTS_KEY) || '[]')); } catch (e) { return new Set(); }
    }
    function setExecReadAlerts(setObj) {
      try { localStorage.setItem(EXEC_READ_ALERTS_KEY, JSON.stringify(Array.from(setObj).slice(-200))); } catch (e) {}
    }
    function isExecAlertActive(a) {
      const st = String(a['Status'] || 'Active').trim().toLowerCase();
      if (['archived', 'expired', 'closed', 'inactive'].includes(st)) return false;
      const exp = String(a['Expires'] || '').trim();
      const today = new Date().toISOString().slice(0, 10);
      if (exp && /^\d{4}-\d{2}-\d{2}$/.test(exp) && exp < today) return false;
      return true;
    }
    function updateExecAlertsBadge() {
      const alerts = Array.isArray(state.alerts) ? state.alerts : [];
      const readSet = getExecReadAlerts();
      const active = alerts.filter(isExecAlertActive);
      const unread = active.filter((a) => !readSet.has(String(a['Alert ID'] || a._row || ''))).length;
      const badge = document.getElementById('alerts-unread-badge');
      if (badge) {
        badge.textContent = unread > 99 ? '99+' : String(unread);
        badge.classList.toggle('hidden', unread === 0);
      }
      if ('setAppBadge' in navigator) {
        if (unread > 0) navigator.setAppBadge(unread).catch(() => {});
        else if ('clearAppBadge' in navigator) navigator.clearAppBadge().catch(() => {});
      }
      if (typeof updateCommsCombinedBadge === 'function') updateCommsCombinedBadge();
    }
    function renderExecAlertsModal() {
      const wrap = document.getElementById('alerts-list-wrap');
      if (!wrap) return;
      const alerts = (Array.isArray(state.alerts) ? state.alerts : []).slice().sort((a, b) =>
        String(b['Timestamp'] || '').localeCompare(String(a['Timestamp'] || ''))
      );
      if (!alerts.length) {
        wrap.innerHTML = '<p class="text-xs text-slate-400 text-center py-6">No alerts posted yet. Click <strong>+ Post Alert</strong> to send one.</p>';
        return;
      }
      wrap.innerHTML = '';
      alerts.forEach((a) => {
        const active = isExecAlertActive(a);
        const urgent = String(a['Priority'] || '').trim().toLowerCase() === 'urgent';
        const aud = String(a['Audience'] || 'All Crew').trim();
        const card = document.createElement('div');
        card.className = `p-3.5 rounded-xl border ${!active ? 'bg-slate-950/40 border-slate-800 opacity-60' : urgent ? 'bg-red-950/30 border-red-500/50' : 'bg-slate-950 border-slate-800'} space-y-1.5`;
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              ${urgent ? '<span class="px-2 py-0.5 text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40">URGENT</span>' : '<span class="px-2 py-0.5 text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">ALERT</span>'}
              <span class="px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-300">${escapeHtml(aud)}</span>
              ${!active ? '<span class="px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-400">Expired / Archived</span>' : ''}
            </div>
            <span class="text-[11px] text-slate-500">${escapeHtml(String(a['Timestamp'] || '').slice(0, 16))}</span>
          </div>
          <h4 class="text-sm font-bold text-white">${escapeHtml(a['Title'] || 'Alert')}</h4>
          <p class="text-xs text-slate-300 whitespace-pre-wrap">${escapeHtml(a['Message'] || '')}</p>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
            <span>Posted by ${escapeHtml(a['Posted By'] || 'Exec Board')}${a['Expires'] ? ' • Expires ' + escapeHtml(a['Expires']) : ''}</span>
            <div class="flex items-center gap-1.5">
              <button type="button" data-action="edit-alert" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-lime-300 font-semibold">Edit</button>
              <button type="button" data-action="toggle-alert" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold">${active ? 'Archive' : 'Reactivate'}</button>
              <button type="button" data-action="delete-alert" class="px-2 py-1 rounded bg-red-500/20 hover:bg-red-500/35 text-red-300 font-semibold">Delete</button>
            </div>
          </div>
        `;
        card.querySelector('[data-action="edit-alert"]').addEventListener('click', () => {
          document.getElementById('alert-edit-id').value = String(a['Alert ID'] || '');
          document.getElementById('alert-form-heading').textContent = 'Edit Alert';
          document.getElementById('alert-title-input').value = a['Title'] || '';
          document.getElementById('alert-msg-input').value = a['Message'] || '';
          document.getElementById('alert-priority-input').value = urgent ? 'Urgent' : 'Normal';
          document.getElementById('alert-audience-input').value = aud.toLowerCase().includes('exec') ? 'Execs Only' : 'All Crew';
          document.getElementById('alert-expires-input').value = a['Expires'] || '';
          document.getElementById('alert-compose-form')?.classList.remove('hidden');
        });
        card.querySelector('[data-action="toggle-alert"]').addEventListener('click', () => {
          a['Status'] = active ? 'Archived' : 'Active';
          postSheetAction({ action: 'upsertRow', sheetName: 'Alerts', rowIndex: a._row || null, rowObj: a }).then((res) => { if (res && res.row) a._row = res.row; });
          renderExecAlertsModal();
          updateExecAlertsBadge();
          showToast(active ? 'Alert archived.' : 'Alert reactivated.');
        });
        card.querySelector('[data-action="delete-alert"]').addEventListener('click', () => {
          requestConfirm('Delete Alert', `Permanently delete "${a['Title'] || 'this alert'}"?`, 'Delete Alert', () => {
            state.alerts = (state.alerts || []).filter((x) => x !== a);
            if (a._row) postSheetAction({ action: 'deleteRow', sheetName: 'Alerts', rowIndex: a._row });
            renderExecAlertsModal();
            updateExecAlertsBadge();
            showToast('Alert deleted.');
          });
        });
        wrap.appendChild(card);
      });
    }
    function sanitizeAnnouncementHtml(raw) {
      const str = String(raw || '').trim();
      if (!str) return '';
      if (!/<[a-z][\s\S]*>/i.test(str)) {
        return escapeHtml(str).replace(/\n/g, '<br>');
      }
      const allowed = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'H3', 'P', 'BR', 'UL', 'OL', 'LI', 'A', 'DIV', 'SPAN']);
      const doc = new DOMParser().parseFromString('<div>' + str + '</div>', 'text/html');
      const walk = (node) => {
        if (node.nodeType === 3) return escapeHtml(node.nodeValue || '');
        if (node.nodeType !== 1) return '';
        const tag = node.tagName.toUpperCase();
        const inner = Array.from(node.childNodes).map(walk).join('');
        if (!allowed.has(tag)) return inner;
        if (tag === 'BR') return '<br>';
        if (tag === 'A') {
          let href = String(node.getAttribute('href') || '').trim();
          if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) href = '';
          return href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${inner || escapeHtml(href)}</a>` : inner;
        }
        const low = tag.toLowerCase();
        return `<${low}>${inner}</${low}>`;
      };
      return Array.from(doc.body.firstChild ? doc.body.firstChild.childNodes : []).map(walk).join('');
    }

    function getUnreadExecAnnouncements() {
      const alerts = Array.isArray(state.alerts) ? state.alerts : [];
      const readSet = getExecReadAlerts();
      return alerts.filter(isExecAlertActive).filter((a) => !readSet.has(String(a['Alert ID'] || a._row || '')));
    }

    function markExecAnnouncementsRead() {
      const readSet = getExecReadAlerts();
      (state.alerts || []).filter(isExecAlertActive).forEach((a) => {
        const k = String(a['Alert ID'] || a._row || '');
        if (k) readSet.add(k);
      });
      setExecReadAlerts(readSet);
      updateExecAlertsBadge();
      if (typeof syncProtonTaskAlert === 'function') syncProtonTaskAlert();
    }

    function updateCommsCombinedBadge() {
      const annUnread = getUnreadExecAnnouncements().length;
      const subAnnBadge = document.getElementById('sub-announcements-badge');
      if (subAnnBadge) {
        subAnnBadge.textContent = annUnread > 99 ? '99+' : String(annUnread);
        subAnnBadge.classList.toggle('hidden', annUnread === 0);
      }
      const getNum = (id) => {
        const el = document.getElementById(id);
        if (!el || el.classList.contains('hidden')) return 0;
        return parseInt(el.textContent || '0', 10) || 0;
      };
      const total = annUnread + getNum('nav-polls-badge') + getNum('nav-tasks-badge') + getNum('nav-approvals-badge');
      const commsBadge = document.getElementById('nav-comms-badge');
      if (commsBadge) {
        commsBadge.textContent = total > 99 ? '99+' : String(total);
        commsBadge.classList.toggle('hidden', total === 0);
      }
    }

    let annFilterMode = 'active';
    function renderExecAnnouncements() {
      const listEl = document.getElementById('announcements-list');
      if (!listEl) return;
      const all = (Array.isArray(state.alerts) ? state.alerts : []).slice();
      const filtered = annFilterMode === 'active' ? all.filter(isExecAlertActive) : all;
      filtered.sort((a, b) => {
        const pinA = String(a['Pinned'] || '').toLowerCase() === 'yes' ? 1 : 0;
        const pinB = String(b['Pinned'] || '').toLowerCase() === 'yes' ? 1 : 0;
        if (pinB !== pinA) return pinB - pinA;
        const urgA = String(a['Priority'] || '').toLowerCase() === 'urgent' ? 1 : 0;
        const urgB = String(b['Priority'] || '').toLowerCase() === 'urgent' ? 1 : 0;
        if (urgB !== urgA) return urgB - urgA;
        return String(b['Timestamp'] || '').localeCompare(String(a['Timestamp'] || ''));
      });
      if (!filtered.length) {
        listEl.innerHTML = '<div class="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">All quiet at the Firehouse. Click <strong>+ New Bulletin</strong> to post a formatted dispatch.</div>';
        updateCommsCombinedBadge();
        return;
      }
      listEl.innerHTML = '';
      filtered.forEach((a) => {
        const active = isExecAlertActive(a);
        const urgent = String(a['Priority'] || '').trim().toLowerCase() === 'urgent';
        const pinned = String(a['Pinned'] || '').trim().toLowerCase() === 'yes';
        const aud = String(a['Audience'] || 'All Crew').trim();
        const card = document.createElement('div');
        card.className = `p-4 rounded-xl border ${!active ? 'bg-slate-900/50 border-slate-800 opacity-65' : urgent ? 'bg-red-950/25 border-red-500/50' : pinned ? 'bg-slate-900 border-lime-400/50' : 'bg-slate-900 border-slate-700'} space-y-2`;
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              ${pinned ? '<span class="px-2 py-0.5 text-[10px] font-extrabold bg-lime-400 text-slate-950">📌 PINNED</span>' : ''}
              ${urgent ? '<span class="px-2 py-0.5 text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40">🚨 CODE RED</span>' : '<span class="px-2 py-0.5 text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">📋 BULLETIN</span>'}
              <span class="px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-300">${escapeHtml(aud.toLowerCase().includes('exec') ? 'Command Staff' : aud)}</span>
              ${!active ? '<span class="px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-400">Archived / Expired</span>' : ''}
            </div>
            <span class="text-[11px] text-slate-500">${escapeHtml(String(a['Timestamp'] || '').slice(0, 16))}</span>
          </div>
          <h3 class="text-sm font-bold text-white">${escapeHtml(a['Title'] || 'Announcement')}</h3>
          <div class="ann-rich-body text-xs text-slate-200 leading-relaxed">${sanitizeAnnouncementHtml(a['Message'] || '')}</div>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
            <span>Posted by ${escapeHtml(a['Posted By'] || 'Exec Board')}${a['Expires'] ? ' • Expires ' + escapeHtml(a['Expires']) : ''}</span>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-ann-act="pin" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold cursor-pointer">${pinned ? 'Unpin' : '📌 Pin'}</button>
              <button type="button" data-ann-act="edit" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-lime-300 font-semibold cursor-pointer">✏️ Edit</button>
              <button type="button" data-ann-act="archive" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold cursor-pointer">${active ? 'Archive' : 'Reactivate'}</button>
              <button type="button" data-ann-act="delete" class="px-2 py-1 rounded bg-red-500/20 hover:bg-red-500/35 text-red-300 font-semibold cursor-pointer">🗑️</button>
            </div>
          </div>
        `;
        card.querySelector('[data-ann-act="pin"]').addEventListener('click', () => {
          a['Pinned'] = pinned ? 'No' : 'Yes';
          saveState();
          postSheetAction({ action: 'upsertRow', sheetName: 'Alerts', rowIndex: a._row || null, rowObj: a }).then((res) => { if (res && res.row) a._row = res.row; });
          renderExecAnnouncements();
          showToast(pinned ? 'Announcement unpinned.' : 'Announcement pinned to top!');
        });
        card.querySelector('[data-ann-act="edit"]').addEventListener('click', () => {
          document.getElementById('ann-edit-id').value = String(a['Alert ID'] || '');
          document.getElementById('ann-form-heading').textContent = '✏️ Edit Bulletin';
          document.getElementById('ann-title-input').value = a['Title'] || '';
          document.getElementById('ann-audience-input').value = aud.toLowerCase().includes('exec') ? 'Execs Only' : 'All Crew';
          document.getElementById('ann-priority-input').value = urgent ? 'Urgent' : 'Normal';
          document.getElementById('ann-pinned-input').checked = pinned;
          document.getElementById('ann-expires-input').value = a['Expires'] || '';
          const ed = document.getElementById('ann-rich-editor');
          if (ed) ed.innerHTML = sanitizeAnnouncementHtml(a['Message'] || '');
          document.getElementById('ann-compose-form')?.classList.remove('hidden');
          document.getElementById('ann-title-input')?.focus();
        });
        card.querySelector('[data-ann-act="archive"]').addEventListener('click', () => {
          a['Status'] = active ? 'Archived' : 'Active';
          saveState();
          postSheetAction({ action: 'upsertRow', sheetName: 'Alerts', rowIndex: a._row || null, rowObj: a }).then((res) => { if (res && res.row) a._row = res.row; });
          renderExecAnnouncements();
          updateExecAlertsBadge();
          if (typeof syncProtonTaskAlert === 'function') syncProtonTaskAlert();
          showToast(active ? 'Announcement archived.' : 'Announcement reactivated.');
        });
        card.querySelector('[data-ann-act="delete"]').addEventListener('click', () => {
          requestConfirm({
            title: 'Delete Announcement',
            message: `Permanently delete "${a['Title'] || 'this announcement'}"?`,
            confirmLabel: 'Delete Announcement',
            onConfirm: () => {
              state.alerts = (state.alerts || []).filter((x) => x !== a);
              saveState();
              if (window.magbDb && typeof window.magbFbIsLive === 'function' && window.magbFbIsLive() && typeof fbSafeDocId === 'function') {
                const delId = fbSafeDocId(a, 'alerts', a._row || 0);
                if (delId) window.magbDb.collection('alerts').doc(delId).delete().catch(() => {});
              }
              if (a._row) postSheetAction({ action: 'deleteRow', sheetName: 'Alerts', rowIndex: a._row });
              renderExecAnnouncements();
              updateExecAlertsBadge();
              if (typeof syncProtonTaskAlert === 'function') syncProtonTaskAlert();
              showToast('Announcement deleted.');
            }
          });
        });
        listEl.appendChild(card);
      });
      updateCommsCombinedBadge();
    }

    // Wire Comms sub-nav buttons, Announcement filter pills, Rich-Text Toolbar, and Composer
    document.querySelectorAll('[data-comms-sub]').forEach((b) => {
      b.addEventListener('click', () => switchCommsSubTab(b.dataset.commsSub));
    });
    document.querySelectorAll('[data-ann-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        annFilterMode = b.dataset.annFilter || 'active';
        document.querySelectorAll('[data-ann-filter]').forEach((x) => {
          const act = x.dataset.annFilter === annFilterMode;
          x.className = act ? 'px-2.5 py-1 font-semibold bg-lime-400 text-slate-950 cursor-pointer' : 'px-2.5 py-1 font-semibold text-slate-300 hover:text-white cursor-pointer';
        });
        renderExecAnnouncements();
      });
    });
    document.getElementById('btn-new-announcement')?.addEventListener('click', () => {
      const form = document.getElementById('ann-compose-form');
      if (!form) return;
      const opening = form.classList.contains('hidden');
      if (opening) {
        form.reset();
        document.getElementById('ann-edit-id').value = '';
        document.getElementById('ann-form-heading').textContent = '✍️ Compose Bulletin';
        const ed = document.getElementById('ann-rich-editor');
        if (ed) ed.innerHTML = '';
        form.classList.remove('hidden');
        document.getElementById('ann-title-input')?.focus();
      } else {
        form.classList.add('hidden');
      }
    });
    document.getElementById('btn-cancel-announcement')?.addEventListener('click', () => {
      document.getElementById('ann-compose-form')?.classList.add('hidden');
    });
    document.getElementById('ann-rte-toolbar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rte-cmd]');
      if (!btn) return;
      const cmd = btn.dataset.rteCmd;
      const ed = document.getElementById('ann-rich-editor');
      if (!ed) return;
      ed.focus();
      if (cmd === 'heading') {
        document.execCommand('formatBlock', false, 'h3');
      } else if (cmd === 'link') {
        const url = prompt('Enter URL (https://...):', 'https://');
        if (url && /^https?:\/\//i.test(url.trim())) {
          document.execCommand('createLink', false, url.trim());
        }
      } else {
        document.execCommand(cmd, false, null);
      }
    });
    document.getElementById('ann-compose-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = (document.getElementById('ann-title-input')?.value || '').trim();
      const ed = document.getElementById('ann-rich-editor');
      const rawHtml = ed ? ed.innerHTML.trim() : '';
      const plainCheck = ed ? (ed.textContent || '').trim() : '';
      if (!title || !plainCheck) { showToast('Title and message are required.', true); return; }
      const cleanHtml = sanitizeAnnouncementHtml(rawHtml);
      const editId = (document.getElementById('ann-edit-id')?.value || '').trim();
      const aud = document.getElementById('ann-audience-input')?.value || 'All Crew';
      const pri = document.getElementById('ann-priority-input')?.value || 'Normal';
      const pinned = document.getElementById('ann-pinned-input')?.checked ? 'Yes' : 'No';
      const exp = (document.getElementById('ann-expires-input')?.value || '').trim();
      if (!Array.isArray(state.alerts)) state.alerts = [];
      let rec = editId ? state.alerts.find((x) => String(x['Alert ID'] || '') === editId) : null;
      const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const posterName = (typeof getSignedInExecName === 'function' ? getSignedInExecName() : '') || 'Exec Board';
      if (rec) {
        rec['Title'] = title;
        rec['Message'] = cleanHtml;
        rec['Audience'] = aud;
        rec['Priority'] = pri;
        rec['Pinned'] = pinned;
        rec['Expires'] = exp;
      } else {
        rec = {
          'Alert ID': 'ALT-' + Date.now().toString(36).toUpperCase(),
          'Timestamp': nowStamp,
          'Title': title,
          'Message': cleanHtml,
          'Audience': aud,
          'Priority': pri,
          'Pinned': pinned,
          'Status': 'Active',
          'Expires': exp,
          'Posted By': posterName
        };
        state.alerts.unshift(rec);
        const readSet = getExecReadAlerts();
        readSet.add(rec['Alert ID']);
        setExecReadAlerts(readSet);
      }
      saveState();
      postSheetAction({ action: 'upsertRow', sheetName: 'Alerts', rowIndex: rec._row || null, rowObj: rec }).then((res) => { if (res && res.row) { rec._row = res.row; saveState(); } });
      document.getElementById('ann-compose-form')?.classList.add('hidden');
      renderExecAnnouncements();
      updateExecAlertsBadge();
      if (typeof syncProtonTaskAlert === 'function') syncProtonTaskAlert();
      showToast(editId ? 'Announcement updated!' : 'Announcement published!');
    });

    // Bell shortcut jumps straight to Comms -> Announcements
    document.getElementById('btn-open-alerts')?.addEventListener('click', () => {
      switchTab('comms');
      switchCommsSubTab('announcements');
    });
    document.getElementById('btn-close-alerts')?.addEventListener('click', () => document.getElementById('alerts-modal')?.classList.add('hidden'));
    document.getElementById('btn-toggle-alert-form')?.addEventListener('click', () => {
      const form = document.getElementById('alert-compose-form');
      if (!form) return;
      document.getElementById('alert-edit-id').value = '';
      document.getElementById('alert-form-heading').textContent = 'New Alert';
      form.reset();
      form.classList.toggle('hidden');
    });
    document.getElementById('btn-cancel-alert-form')?.addEventListener('click', () => {
      document.getElementById('alert-compose-form')?.classList.add('hidden');
    });
    document.getElementById('alert-compose-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = (document.getElementById('alert-edit-id')?.value || '').trim();
      const title = (document.getElementById('alert-title-input')?.value || '').trim();
      const msg = (document.getElementById('alert-msg-input')?.value || '').trim();
      const priority = document.getElementById('alert-priority-input')?.value || 'Normal';
      const audience = document.getElementById('alert-audience-input')?.value || 'All Crew';
      const expires = (document.getElementById('alert-expires-input')?.value || '').trim();
      if (!title || !msg) return;
      let target = editId ? (state.alerts || []).find((x) => String(x['Alert ID'] || '') === editId) : null;
      const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const poster = (document.getElementById('exec-auth-badge')?.textContent || '').replace(/^[^a-zA-Z0-9]+/, '').trim() || 'Exec Board';
      if (target) {
        target['Title'] = title;
        target['Message'] = msg;
        target['Priority'] = priority;
        target['Audience'] = audience;
        target['Expires'] = expires;
        target['Status'] = 'Active';
      } else {
        target = {
          'Alert ID': 'ALT-' + Date.now().toString(36).toUpperCase().slice(-6),
          'Timestamp': nowStamp,
          'Title': title,
          'Message': msg,
          'Priority': priority,
          'Audience': audience,
          'Expires': expires,
          'Posted By': poster,
          'Status': 'Active'
        };
        state.alerts = state.alerts || [];
        state.alerts.unshift(target);
      }
      const readSet = getExecReadAlerts();
      readSet.add(String(target['Alert ID']));
      setExecReadAlerts(readSet);
      postSheetAction({ action: 'upsertRow', sheetName: 'Alerts', rowIndex: target._row || null, rowObj: target }).then((res) => { if (res && res.row) target._row = res.row; });
      document.getElementById('alert-compose-form')?.classList.add('hidden');
      renderExecAlertsModal();
      updateExecAlertsBadge();
      showToast(editId ? 'Alert updated!' : 'Alert published!');
    });

    function renderApprovals() {
      const items = Array.isArray(state.pendingUpdates) ? state.pendingUpdates : [];
      const pendingCount = items.filter((x) => String(x['Status'] || 'Pending').trim().toLowerCase() === 'pending').length;
      const badge = document.getElementById('nav-approvals-badge');
      if (badge) {
        badge.textContent = String(pendingCount);
        badge.classList.toggle('hidden', pendingCount === 0);
      }
      const listEl = document.getElementById('approvals-list');
      if (!listEl) return;
      const mode = document.getElementById('approvals-status-filter')?.value || 'pending';
      const filtered = mode === 'pending'
        ? items.filter((x) => String(x['Status'] || 'Pending').trim().toLowerCase() === 'pending')
        : items;

      if (!filtered.length) {
        listEl.innerHTML = `<div class="col-span-full bg-slate-900 border-2 border-slate-800 p-8 text-center text-slate-400 text-sm">
          ${mode === 'pending' ? 'No pending member updates! All caught up.' : 'No member update submissions yet.'}
        </div>`;
        return;
      }

      listEl.innerHTML = filtered.map((item) => {
        const subId = item['Submission ID'] || '';
        const status = String(item['Status'] || 'Pending').trim();
        const isPending = status.toLowerCase() === 'pending';
        const statusCls = isPending
          ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
          : (status.toLowerCase() === 'approved' ? 'bg-lime-400/20 text-lime-300 border-lime-400/40' : 'bg-red-500/20 text-red-300 border-red-500/40');
        return `<article class="bg-slate-900 border-2 ${isPending ? 'border-amber-400/50' : 'border-slate-800'} p-4 flex flex-col justify-between gap-3">
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-800 text-cyan-300 border border-cyan-500/40">${escapeHtml(item['Type'] || 'Update')}</span>
                <h3 class="text-sm font-bold text-white mt-1.5">${escapeHtml(item['Target'] || 'Submission')}</h3>
              </div>
              <span class="text-[10px] font-bold uppercase px-2 py-0.5 border ${statusCls}">${escapeHtml(status)}</span>
            </div>
            <p class="text-[11px] text-slate-400">By <strong class="text-slate-200">${escapeHtml(item['Submitted By'] || 'Member')}</strong> • ${escapeHtml(item['Submitted At'] || '')}</p>
            <pre class="text-xs text-slate-200 bg-slate-950 border border-slate-800 p-3 whitespace-pre-wrap font-mono leading-relaxed">${escapeHtml(item['Summary'] || '')}</pre>
          </div>
          <div class="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            ${isPending ? `
              <button type="button" data-approval-id="${escapeHtml(subId)}" data-approval-decision="approve" class="btn-review-approval flex-1 px-3 py-2 bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-xs">✓ Approve &amp; Apply</button>
              <button type="button" data-approval-id="${escapeHtml(subId)}" data-approval-decision="reject" class="btn-review-approval px-3 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs">✕ Reject</button>
            ` : `
              <p class="text-[11px] text-slate-500">${escapeHtml(status)} by ${escapeHtml(item['Reviewed By'] || 'officer')} ${item['Reviewed At'] ? ('on ' + escapeHtml(item['Reviewed At'])) : ''}</p>
            `}
          </div>
        </article>`;
      }).join('');

      listEl.querySelectorAll('.btn-review-approval').forEach((btn) => {
        btn.addEventListener('click', () => {
          const subId = btn.dataset.approvalId;
          const decision = btn.dataset.approvalDecision;
          const runDecision = async () => {
            btn.disabled = true;
            btn.textContent = decision === 'approve' ? 'Applying...' : 'Rejecting...';
            try {
              const res = await postSheetAction({ action: 'reviewPending', submissionId: subId, decision });
              if (res && res.ok === false) {
                showToast(res.message || 'Could not process submission.', true);
                btn.disabled = false;
              } else {
                showToast(decision === 'approve' ? 'Approved and applied to live sheet!' : 'Submission rejected.');
                setTimeout(() => syncFromSheet(false), 600);
              }
            } catch (err) {
              showToast('Failed to process submission.', true);
              btn.disabled = false;
            }
          };
          if (decision === 'reject') {
            requestConfirm({
              title: 'Reject Submission?',
              message: 'Are you sure you want to reject and discard this member submission?',
              confirmLabel: 'Yes, Reject',
              tone: 'danger',
              onConfirm: runDecision
            });
          } else {
            runDecision();
          }
        });
      });
    }

    document.getElementById('approvals-status-filter')?.addEventListener('change', renderApprovals);
    document.getElementById('btn-refresh-approvals')?.addEventListener('click', () => syncFromSheet(true));


    // === BUILT-IN REPORTS & EMAIL EXPORTS ===
    function csvEscapeCell(v) {
      const s = String(v == null ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    function downloadCsvFile(filename, headers, rows) {
      const lines = [headers.map(csvEscapeCell).join(',')];
      rows.forEach((r) => lines.push(r.map(csvEscapeCell).join(',')));
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Downloaded ' + filename);
    }
    function buildReportTableHtml(title, subtitle, kpis, headers, rows) {
      const kpiHtml = (kpis || []).map((k) =>
        `<div style="display:inline-block;margin:0 12px 10px 0;padding:8px 12px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;"><div style="font-size:11px;color:#64748b;text-transform:uppercase;">${escapeHtml(k.label)}</div><div style="font-size:16px;font-weight:700;color:#0f172a;">${escapeHtml(k.value)}</div></div>`
      ).join('');
      const thHtml = headers.map((h) => `<th style="text-align:left;padding:6px 8px;border-bottom:2px solid #334155;font-size:12px;background:#f1f5f9;">${escapeHtml(h)}</th>`).join('');
      const trHtml = rows.map((r) => `<tr>${r.map((c) => {
        const s = String(c == null ? '' : c);
        const cell = /^https?:\/\//i.test(s) ? `<a href="${escapeHtml(s)}" target="_blank">View File</a>` : escapeHtml(s);
        return `<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-size:12px;vertical-align:top;">${cell}</td>`;
      }).join('')}</tr>`).join('');
      return `
        <div style="font-family:system-ui,-apple-system,sans-serif;color:#0f172a;max-width:960px;margin:0 auto;">
          <h2 style="margin:0 0 4px;">${escapeHtml(title)}</h2>
          <p style="margin:0 0 14px;font-size:12px;color:#475569;">${escapeHtml(subtitle)} • Generated ${escapeHtml(TODAY_ISO)}</p>
          <div style="margin-bottom:12px;">${kpiHtml}</div>
          <table style="width:100%;border-collapse:collapse;"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table>
        </div>`;
    }
    function openPrintableReport(title, subtitle, kpis, headers, rows) {
      const win = window.open('', '_blank');
      if (!win) { showToast('Allow pop-ups to print/save PDF.', true); return; }
      const body = buildReportTableHtml(title, subtitle, kpis, headers, rows);
      win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body style="padding:24px;">${body}<script>window.onload=function(){window.print();};<\/script></body></html>`);
      win.document.close();
    }
    async function emailReportViaBackend({ reportType, year, title, subtitle, kpis, headers, rows, bundleReceipts = false, receiptUrls = [], defaultTo = '' }) {
      if (!syncUrl) { showToast('Sync URL not configured.', true); return; }
      const to = prompt('Send report to email address:', defaultTo || 'josh@maghostbusters.com');
      if (!to || !to.trim()) return;
      const htmlBody = buildReportTableHtml(title, subtitle, kpis, headers, rows);
      const textBody = [title, subtitle, '', ...(kpis || []).map((k) => `${k.label}: ${k.value}`), '', headers.join(' | '), ...rows.map((r) => r.join(' | '))].join('\n');
      showToast(bundleReceipts ? 'Bundling receipts & sending email...' : 'Sending report email...');
      try {
        const res = await fetch(syncUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            idToken: execIdToken || '',
            action: 'emailReport',
            reportType,
            year,
            to: to.trim(),
            subject: title + ' (' + year + ')',
            textBody,
            htmlBody,
            bundleReceipts,
            receiptUrls
          })
        });
        const j = await res.json();
        if (!j || !j.ok) throw new Error(j && j.error ? j.error : 'Email failed');
        showToast('Report emailed to ' + to.trim() + (j.folderUrl ? ' (with bundled receipts folder!)' : '!'));
      } catch (err) {
        showToast('Could not send report: ' + (err && err.message ? err.message : 'Error'), true);
      }
    }

    function getMerchReportData() {
      const items = state.inventory || [];
      let totalUnits = 0, totalCost = 0, totalRetail = 0, lowCount = 0;
      const headers = ['SKU', 'Item Name', 'Category', 'Storage Location', 'Qty', 'Unit Cost', 'Retail Price', 'Stock Value (Cost)', 'Retail Value', 'Status'];
      const rows = items.map((m) => {
        const qty = parseFloat(m['Quantity in Stock']) || 0;
        const cost = parseMoney(m['Unit Cost']);
        const ret = parseMoney(m['Retail Price']);
        totalUnits += qty;
        totalCost += qty * cost;
        totalRetail += qty * ret;
        if (qty <= 5) lowCount++;
        return [m['Item SKU'] || '', m['Item Name'] || '', m['Category'] || '', m['Storage Location'] || '', String(qty), fmtMoney(cost), fmtMoney(ret), fmtMoney(qty * cost), fmtMoney(qty * ret), m['Stock Status'] || (qty <= 5 ? 'Low Stock' : 'In Stock')];
      });
      return {
        title: 'MAGB Merchandise & Inventory Valuation Report',
        subtitle: `${items.length} catalog items across all storage locations`,
        year: CURRENT_YEAR,
        kpis: [
          { label: 'Catalog SKUs', value: String(items.length) },
          { label: 'Total Units', value: String(totalUnits) },
          { label: 'Inventory Cost Value', value: fmtMoney(totalCost) },
          { label: 'Retail Value', value: fmtMoney(totalRetail) },
          { label: 'Low Stock (<=5)', value: String(lowCount) }
        ],
        headers,
        rows
      };
    }

    function getExpensesReportData() {
      const fy = getFinanceYear();
      const rowsData = (state.expenses || []).filter((e) => matchesFinanceYear(e['Expense Date']));
      const total = rowsData.reduce((s, e) => s + parseMoney(e['Amount']), 0);
      const receiptUrls = rowsData.map((e) => e['Photo'] || '').filter((u) => /^https?:\/\//i.test(String(u || '').trim()));
      const headers = ['ID', 'Date', 'Category', 'Vendor / Payee', 'Purpose', 'Payment Method', 'Amount', 'Receipt Link'];
      const rows = rowsData.map((e) => [
        e['Expense ID'] || '', e['Expense Date'] || '', e['Category'] || '', e['Vendor / Payee'] || '',
        e['Purpose / Event Description'] || '', e['Payment Method'] || '', fmtMoney(parseMoney(e['Amount'])), e['Photo'] || ''
      ]);
      return {
        title: `MAGB Expenses & Receipts Report — ${fy}`,
        subtitle: `${rowsData.length} expense entries (${receiptUrls.length} attached receipts)`,
        year: fy,
        kpis: [
          { label: 'Finance Year', value: String(fy) },
          { label: 'Total Expenses', value: fmtMoney(total) },
          { label: 'Expense Count', value: String(rowsData.length) },
          { label: 'Attached Receipts', value: String(receiptUrls.length) }
        ],
        headers,
        rows,
        receiptUrls
      };
    }

    function getYearEndReportData() {
      const fy = getFinanceYear();
      const yrDeposits = (state.deposits || []).filter((d) => matchesFinanceYear(d['Date']));
      const yrDonations = (state.donations || []).filter((d) => matchesFinanceYear(d['Donation Date']));
      const yrDisbursements = (state.disbursements || []).filter((d) => matchesFinanceYear(d['Date']));
      const yrExpenses = (state.expenses || []).filter((e) => matchesFinanceYear(e['Expense Date']));
      const duesRows = (state.dues || []).filter((d) => matchesFinanceYear(d['Payment Date'], d['Dues Year']));
      const depSum = yrDeposits.reduce((s, d) => s + parseMoney(d['Amount']), 0);
      const donSum = yrDonations.reduce((s, d) => s + parseMoney(d['Amount']), 0);
      const disbSum = yrDisbursements.reduce((s, d) => s + parseMoney(d['Amount']), 0);
      const expSum = yrExpenses.reduce((s, e) => s + parseMoney(e['Amount']), 0);
      const duesSum = duesRows.reduce((s, d) => s + parseMoney(d['Amount']), 0);
      const headers = ['Section', 'Item / Category', 'Count', 'Total Amount'];
      const rows = [
        ['Income', 'Bank Deposits', String(yrDeposits.length), fmtMoney(depSum)],
        ['Income', 'Direct Donations Logged', String(yrDonations.length), fmtMoney(donSum)],
        ['Income', 'Membership Dues Logged', String(duesRows.length), fmtMoney(duesSum)],
        ['Outflow', 'Operating Expenses', String(yrExpenses.length), fmtMoney(expSum)],
        ['Outflow', 'Charity Disbursements', String(yrDisbursements.length), fmtMoney(disbSum)]
      ];
      return {
        title: `MAGB Year-End 501(c)(3) Financial Summary — ${fy}`,
        subtitle: `Consolidated income, expenses, dues, and charity disbursements`,
        year: fy,
        kpis: [
          { label: 'Bank Deposits', value: fmtMoney(depSum) },
          { label: 'Direct Donations', value: fmtMoney(donSum) },
          { label: 'Operating Expenses', value: fmtMoney(expSum) },
          { label: 'Charity Disbursed', value: fmtMoney(disbSum) },
          { label: 'Dues Collected', value: fmtMoney(duesSum) }
        ],
        headers,
        rows
      };
    }

    document.getElementById('btn-vendors-toggle')?.addEventListener('click', () => {
      const drawer = document.getElementById('vendors-drawer');
      if (!drawer) return;
      const opening = drawer.classList.contains('hidden');
      drawer.classList.toggle('hidden');
      if (opening) renderVendors();
      document.getElementById('btn-vendors-toggle')?.classList.toggle('border-sky-400', opening);
    });
    document.getElementById('btn-merch-report')?.addEventListener('click', () => {
      document.getElementById('merch-report-bar')?.classList.toggle('hidden');
    });
    document.getElementById('btn-merch-csv')?.addEventListener('click', () => {
      const r = getMerchReportData();
      downloadCsvFile(`MAGB_Merch_Inventory_${TODAY_ISO}.csv`, r.headers, r.rows);
    });
    document.getElementById('btn-merch-pdf')?.addEventListener('click', () => {
      const r = getMerchReportData();
      openPrintableReport(r.title, r.subtitle, r.kpis, r.headers, r.rows);
    });
    document.getElementById('btn-merch-email')?.addEventListener('click', () => {
      const r = getMerchReportData();
      emailReportViaBackend({ reportType: 'merch', ...r, defaultTo: 'david@maghostbusters.com' });
    });

    document.getElementById('btn-exp-csv')?.addEventListener('click', () => {
      const r = getExpensesReportData();
      downloadCsvFile(`MAGB_Expenses_${r.year}_${TODAY_ISO}.csv`, r.headers, r.rows);
    });
    document.getElementById('btn-exp-pdf')?.addEventListener('click', () => {
      const r = getExpensesReportData();
      openPrintableReport(r.title, r.subtitle, r.kpis, r.headers, r.rows);
    });
    document.getElementById('btn-exp-email')?.addEventListener('click', () => {
      const r = getExpensesReportData();
      emailReportViaBackend({ reportType: 'expenses', ...r, bundleReceipts: true, defaultTo: 'josh@maghostbusters.com' });
    });

    document.getElementById('btn-yearend-csv')?.addEventListener('click', () => {
      const r = getYearEndReportData();
      downloadCsvFile(`MAGB_YearEnd_Summary_${r.year}_${TODAY_ISO}.csv`, r.headers, r.rows);
    });
    document.getElementById('btn-yearend-pdf')?.addEventListener('click', () => {
      const r = getYearEndReportData();
      openPrintableReport(r.title, r.subtitle, r.kpis, r.headers, r.rows);
    });
    document.getElementById('btn-yearend-email')?.addEventListener('click', () => {
      const r = getYearEndReportData();
      emailReportViaBackend({ reportType: 'yearEnd', ...r, defaultTo: 'josh@maghostbusters.com' });
    });

    // === SILENT USAGE TELEMETRY (No UI — logs to Usage Log tab for weekly email digest) ===
    const execUsageSessionId = 'exec-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    const usageVisitedTabs = new Set(['events']);
    let execUsageStartedAt = 0;
    let execUsageActiveSec = 0;
    let execUsageLastTick = 0;
    let execUsageTimer = null;

    function sendExecUsagePing(useBeacon = false) {
      if (!navigator.onLine) return;
      if (!isAppsScriptHost() && (!syncUrl || !execIdToken || isExecTokenExpired(execIdToken))) return;
      if (execUsageLastTick && document.visibilityState === 'visible') {
        execUsageActiveSec += Math.min(300, Math.max(0, Math.round((Date.now() - execUsageLastTick) / 1000)));
      }
      execUsageLastTick = Date.now();
      const payloadObj = {
        action: 'logUsage',
        sessionId: execUsageSessionId,
        durationSec: execUsageActiveSec,
        tabs: Array.from(usageVisitedTabs).join(', '),
        version: APP_VERSION,
        idToken: execIdToken || ''
      };
      try {
        if (isAppsScriptHost()) {
          google.script.run.handleExecMutation(payloadObj);
        } else if (useBeacon && navigator.sendBeacon) {
          navigator.sendBeacon(syncUrl, new Blob([JSON.stringify(payloadObj)], { type: 'text/plain;charset=utf-8' }));
        } else {
          fetch(syncUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payloadObj),
            keepalive: true
          }).catch(() => {});
        }
      } catch (e) {}
    }

    function startExecUsageTracking() {
      if (execUsageStartedAt) return;
      execUsageStartedAt = Date.now();
      execUsageLastTick = Date.now();
      sendExecUsagePing(false);
      execUsageTimer = setInterval(() => {
        if (document.visibilityState === 'visible') sendExecUsagePing(false);
      }, 180000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') sendExecUsagePing(true);
        else execUsageLastTick = Date.now();
      });
      window.addEventListener('pagehide', () => sendExecUsagePing(true));
    }
  
    // --- Notification Alerts & Feature Toggles (Settings Tab Sync) ---
    const MAGB_ALERT_DEFS = [
      { id: 'intake_new', num: 1, group: 'Events & Intake', label: 'New Event Intake / Hire Us submission', defOn: true, defTo: 'events@maghostbusters.com' },
      { id: 'intake_approved', num: 2, group: 'Events & Intake', label: 'Intake moved to Approved / Official Event', defOn: false, defTo: 'events@maghostbusters.com' },
      { id: 'event_changed', num: 3, group: 'Events & Intake', label: 'Event date, venue, or status changed', defOn: false, defTo: 'events@maghostbusters.com' },
      { id: 'event_low_crew', num: 4, group: 'Events & Intake', label: 'Upcoming event low crew (< 5 RSVPs, 7d out)', defOn: true, defTo: 'events@maghostbusters.com' },
      { id: 'rsvp_change', num: 5, group: 'Events & Intake', label: 'Member RSVP change (last-minute < 48h)', defOn: false, defTo: 'events@maghostbusters.com' },
      { id: 'event_feedback', num: 6, group: 'Events & Intake', label: 'New event comment / feedback posted', defOn: false, defTo: 'events@maghostbusters.com' },
      { id: 'poll_new_exec', num: 7, group: 'Polls & Decisions', label: 'New Executive Poll created', defOn: true, defTo: 'executives@maghostbusters.com' },
      { id: 'poll_new_member', num: 8, group: 'Polls & Decisions', label: 'New Member-Shared Poll created', defOn: false, defTo: 'executives@maghostbusters.com' },
      { id: 'poll_closed', num: 9, group: 'Polls & Decisions', label: 'Poll closed with final results summary', defOn: true, defTo: 'executives@maghostbusters.com' },
      { id: 'poll_reminder', num: 10, group: 'Polls & Decisions', label: 'Reminder for open polls missing votes', defOn: false, defTo: 'executives@maghostbusters.com' },
      { id: 'expense_new', num: 11, group: 'Treasury & Finance', label: 'New Exec expense / scanned receipt submitted', defOn: true, defTo: 'treasury@maghostbusters.com' },
      { id: 'invoice_status', num: 12, group: 'Treasury & Finance', label: 'Invoice created or marked overdue', defOn: true, defTo: 'treasury@maghostbusters.com' },
      { id: 'invoice_paid', num: 13, group: 'Treasury & Finance', label: 'Appearance fee / invoice marked Paid', defOn: true, defTo: 'treasury@maghostbusters.com' },
      { id: 'expense_large', num: 14, group: 'Treasury & Finance', label: 'Large expense over threshold (> $250)', defOn: true, defTo: 'treasury@maghostbusters.com, executives@maghostbusters.com' },
      { id: 'charity_disb', num: 15, group: 'Treasury & Finance', label: 'Charity disbursement logged', defOn: true, defTo: 'treasury@maghostbusters.com' },
      { id: 'etsy_import', num: 16, group: 'Treasury & Finance', label: 'New Etsy orders imported (batch summary)', defOn: true, defTo: 'treasury@maghostbusters.com' },
      { id: 'dues_paid', num: 17, group: 'Treasury & Finance', label: 'Membership dues payment logged', defOn: false, defTo: 'treasury@maghostbusters.com' },
      { id: 'approval_profile', num: 18, group: 'Crew, Approvals & Ops', label: 'Member profile update waiting approval', defOn: true, defTo: 'executives@maghostbusters.com' },
      { id: 'approval_project', num: 19, group: 'Crew, Approvals & Ops', label: 'New project / volunteer request waiting approval', defOn: true, defTo: 'executives@maghostbusters.com' },
      { id: 'alert_posted', num: 20, group: 'Crew, Approvals & Ops', label: 'New crew-wide Alert posted (Bell icon)', defOn: false, defTo: 'executives@maghostbusters.com' },
      { id: 'inv_low_repair', num: 21, group: 'Crew, Approvals & Ops', label: 'Low merch stock or prop Needs Repair', defOn: true, defTo: 'events@maghostbusters.com' },
      { id: 'weekly_digest', num: 22, group: 'Crew, Approvals & Ops', label: 'Monday Morning Weekly Digest (8:00 AM)', defOn: true, defTo: 'executives@maghostbusters.com' }
    ];
    const MAGB_FEATURE_DEFS = [
      { id: 'season_end_banner', label: 'End-of-Year Empty Events Note', desc: 'Show Ghostbusters "See you next year" card when no upcoming events remain', defOn: true },
      { id: 'member_email_auth', label: 'Member 6-Digit Email Login', desc: 'Use per-member email codes instead of shared passcode', defOn: true },
      { id: 'ai_receipt_scanner', label: 'AI Receipt Scanner', desc: 'Show ✨ Scan Receipt button for all Execs', defOn: true },
      { id: 'weekly_digest_job', label: 'Weekly Monday Digest', desc: 'Send automated Monday 8:00 AM status summary', defOn: true },
      { id: 'etsy_auto_sync', label: 'Etsy Hourly Gmail Auto-Sync', desc: 'Automatically scan Gmail for Etsy order emails', defOn: false },
      { id: 'intake_gmail_watcher', label: 'Add-to-Intake Gmail Watcher', desc: 'Watch labeled Contact Us emails to draft Event Intake rows', defOn: false }
    ];

    function getAppConfig() {
      const cfg = (state && state.appConfig && typeof state.appConfig === 'object') ? state.appConfig : {};
      const alerts = {};
      MAGB_ALERT_DEFS.forEach((d) => {
        const cur = (cfg.alerts && cfg.alerts[d.id]) || {};
        alerts[d.id] = {
          enabled: typeof cur.enabled === 'boolean' ? cur.enabled : d.defOn,
          to: typeof cur.to === 'string' ? cur.to : d.defTo
        };
      });
      const features = {};
      MAGB_FEATURE_DEFS.forEach((f) => {
        features[f.id] = (cfg.features && typeof cfg.features[f.id] === 'boolean') ? cfg.features[f.id] : f.defOn;
      });
      return { alerts, features };
    }

    function renderNotificationSettings() {
      const alertsBox = document.getElementById('settings-alerts-list');
      const featBox = document.getElementById('settings-features-list');
      if (!alertsBox || !featBox) return;
      const cfg = getAppConfig();
      const groups = [];
      MAGB_ALERT_DEFS.forEach((d) => { if (!groups.includes(d.group)) groups.push(d.group); });

      alertsBox.innerHTML = groups.map((g) => {
        const items = MAGB_ALERT_DEFS.filter((d) => d.group === g);
        return `
          <div class="space-y-1.5">
            <p class="text-[10px] font-bold uppercase tracking-wider text-amber-300">${escapeHtml(g)}</p>
            ${items.map((d) => {
              const st = cfg.alerts[d.id];
              return `
                <div class="bg-slate-900 border border-slate-800 rounded-lg p-2 space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-semibold text-white"><span class="text-slate-400 mr-1">${d.num}.</span>${escapeHtml(d.label)}</span>
                    <button type="button" data-alert-toggle="${d.id}" class="px-2 py-0.5 text-[10px] font-bold rounded border shrink-0 cursor-pointer ${st.enabled ? 'bg-lime-400 text-slate-950 border-lime-300' : 'bg-slate-800 text-slate-400 border-slate-700'}">${st.enabled ? 'ON' : 'OFF'}</button>
                  </div>
                  <input type="text" data-alert-to="${d.id}" value="${escapeHtml(st.to)}" placeholder="recipient@maghostbusters.com" class="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-lime-400" />
                </div>`;
            }).join('')}
          </div>`;
      }).join('');

      alertsBox.querySelectorAll('[data-alert-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const on = btn.textContent.trim() === 'ON';
          const next = !on;
          btn.textContent = next ? 'ON' : 'OFF';
          btn.className = 'px-2 py-0.5 text-[10px] font-bold rounded border shrink-0 cursor-pointer ' + (next ? 'bg-lime-400 text-slate-950 border-lime-300' : 'bg-slate-800 text-slate-400 border-slate-700');
        });
      });

      featBox.innerHTML = MAGB_FEATURE_DEFS.map((f) => {
        const on = cfg.features[f.id];
        return `
          <div class="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2">
            <div>
              <p class="text-[11px] font-bold text-white">${escapeHtml(f.label)}</p>
              <p class="text-[10px] text-slate-400">${escapeHtml(f.desc)}</p>
            </div>
            <button type="button" data-feat-toggle="${f.id}" class="px-2.5 py-1 text-[10px] font-bold rounded border shrink-0 cursor-pointer ${on ? 'bg-lime-400 text-slate-950 border-lime-300' : 'bg-slate-800 text-slate-400 border-slate-700'}">${on ? 'ON' : 'OFF'}</button>
          </div>`;
      }).join('');

      featBox.querySelectorAll('[data-feat-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const on = btn.textContent.trim() === 'ON';
          const next = !on;
          btn.textContent = next ? 'ON' : 'OFF';
          btn.className = 'px-2.5 py-1 text-[10px] font-bold rounded border shrink-0 cursor-pointer ' + (next ? 'bg-lime-400 text-slate-950 border-lime-300' : 'bg-slate-800 text-slate-400 border-slate-700');
        });
      });
    }

    document.getElementById('btn-open-settings')?.addEventListener('click', () => {
      renderNotificationSettings();
    });
    document.getElementById('btn-save-app-config')?.addEventListener('click', async () => {
      const alerts = {};
      MAGB_ALERT_DEFS.forEach((d) => {
        const tBtn = document.querySelector(`[data-alert-toggle="${d.id}"]`);
        const toInp = document.querySelector(`[data-alert-to="${d.id}"]`);
        alerts[d.id] = {
          enabled: tBtn ? tBtn.textContent.trim() === 'ON' : d.defOn,
          to: toInp ? String(toInp.value || '').trim() : d.defTo
        };
      });
      const features = {};
      MAGB_FEATURE_DEFS.forEach((f) => {
        const fBtn = document.querySelector(`[data-feat-toggle="${f.id}"]`);
        features[f.id] = fBtn ? fBtn.textContent.trim() === 'ON' : f.defOn;
      });
      const nextCfg = { alerts, features, updatedAt: new Date().toISOString() };
      state.appConfig = nextCfg;
      saveState();
      const statusEl = document.getElementById('settings-config-status');
      if (statusEl) statusEl.textContent = 'Saving to Google Sheet...';
      const res = await postSheetAction({ action: 'saveAppConfig', config: nextCfg });
      if (statusEl) statusEl.textContent = (res && res.ok === false) ? 'Save failed — check connection.' : 'Saved to Sheet Settings tab!';
      showToast('Notification & feature settings saved!');
    });
    renderNotificationSettings();

    document.getElementById('btn-theme-gb1984')?.addEventListener('click', () => { if (typeof play8BitBeep === 'function') play8BitBeep(520, 0.05); applyTheme('gb1984'); });
    document.getElementById('btn-theme-gb1989')?.addEventListener('click', () => { if (typeof play8BitBeep === 'function') play8BitBeep(580, 0.05); applyTheme('gb1989'); });
    document.getElementById('btn-theme-gb2016')?.addEventListener('click', () => { if (typeof play8BitBeep === 'function') play8BitBeep(740, 0.05); applyTheme('gb2016'); });

    document.getElementById('btn-theme-rgb')?.addEventListener('click', () => { if (typeof play8BitBeep === 'function') play8BitBeep(690, 0.05); applyTheme('rgb'); });

    // === v1.7.69 TASKS MODULE (EXEC) ===
    var execTaskFilter = 'open';
    var pendingTaskFiles = [];
    function parseTaskReplies(raw) {
      if (Array.isArray(raw)) return raw;
      try { const arr = JSON.parse(String(raw || '[]')); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
    }
    function parseTaskAttachments(raw) {
      if (Array.isArray(raw)) return raw;
      try { const arr = JSON.parse(String(raw || '[]')); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
    }
    function renderTaskAttachmentLinks(raw) {
      const list = parseTaskAttachments(raw).filter((a) => a && a.url);
      if (!list.length) return '';
      return `<div class="flex flex-wrap items-center gap-1.5 pt-1">${list.map((a) => `<a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 underline-offset-2 hover:underline">📎 ${escapeHtml(a.name || 'Attachment')} ↗</a>`).join('')}</div>`;
    }
    function renderPendingTaskFiles() {
      const wrap = document.getElementById('task-files-preview');
      if (!wrap) return;
      if (!Array.isArray(pendingTaskFiles)) pendingTaskFiles = [];
      wrap.innerHTML = pendingTaskFiles.map((f, idx) =>
        `<button type="button" data-task-remove-file="${idx}" class="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-slate-900 border border-sky-400/40 text-sky-200 hover:bg-red-900/40 cursor-pointer" title="Remove file">📎 ${escapeHtml(f.name)} <span class="opacity-70">×</span></button>`
      ).join('');
    }
    var selectedTaskAssignees = [];
    function getCoreTaskRoster() {
      return (state.members || []).filter((m) => {
        const st = String(m['Status'] || 'Active').toLowerCase();
        const memType = String(m['Membership'] || '').trim().toLowerCase();
        const isExecOrMember = memType === 'executive' || memType === 'member';
        return isExecOrMember && st !== 'inactive' && st !== 'former' && st !== 'removed' && st !== 'disgraced' && (m['Full Name'] || '').trim();
      }).sort((a, b) => String(a['Full Name']).localeCompare(String(b['Full Name'])));
    }
    function renderTaskAssigneeChips() {
      if (!Array.isArray(selectedTaskAssignees)) selectedTaskAssignees = [];
      const cntEl = document.getElementById('task-assignee-count');
      if (cntEl) cntEl.textContent = `(${selectedTaskAssignees.length})`;
      const chipsWrap = document.getElementById('task-assignee-chips');
      if (!chipsWrap) return;
      if (!selectedTaskAssignees.length) {
        chipsWrap.innerHTML = '<span class="text-[11px] text-slate-500 italic">No assignees selected — add one above or use a quick-select button.</span>';
        return;
      }
      const roster = getCoreTaskRoster();
      const roleByName = {};
      roster.forEach((m) => { roleByName[String(m['Full Name'] || '').trim()] = String(m['Membership'] || '').trim().toLowerCase(); });
      chipsWrap.innerHTML = selectedTaskAssignees.map((nm) => {
        const isExec = roleByName[nm] === 'executive';
        const cls = isExec
          ? 'bg-sky-500/20 border-sky-400/50 text-sky-200 hover:bg-sky-500/35'
          : 'bg-lime-500/15 border-lime-400/40 text-lime-200 hover:bg-lime-500/30';
        return `<button type="button" data-task-remove-assignee="${escapeHtml(nm)}" class="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border ${cls} cursor-pointer" title="Remove ${escapeHtml(nm)}">${escapeHtml(nm)}<span class="opacity-70 ml-0.5">×</span></button>`;
      }).join('');
    }
    function populateTaskDropdowns() {
      if (!Array.isArray(selectedTaskAssignees)) selectedTaskAssignees = [];
      const aSel = document.getElementById('task-assignee-select');
      if (aSel) {
        const activeMembers = getCoreTaskRoster();
        aSel.innerHTML = '<option value="">+ Add assignee...</option>' + activeMembers.map((m) => {
          const nm = String(m['Full Name'] || '').trim();
          const role = String(m['Membership'] || '').trim();
          const added = selectedTaskAssignees.includes(nm) ? ' (added)' : '';
          return `<option value="${escapeHtml(nm)}">${escapeHtml(nm)}${role === 'Executive' ? ' (Exec)' : ''}${added}</option>`;
        }).join('');
      }
      renderTaskAssigneeChips();
      const eSel = document.getElementById('task-event-select');
      if (eSel) {
        const curE = eSel.value;
        const evs = (state.events || []).filter((ev) => (ev['Event Name'] || '').trim()).slice(-40).reverse();
        eSel.innerHTML = '<option value="">No event link</option>' + evs.map((ev) => {
          const en = String(ev['Event Name'] || '').trim();
          return `<option value="${escapeHtml(en)}">${escapeHtml(en)}</option>`;
        }).join('');
        if (curE) eSel.value = curE;
      }
    }
    function getSignedInExecEmail() {
      try {
        if (typeof execIdToken !== 'undefined' && execIdToken && String(execIdToken).includes('.')) {
          const b64 = String(execIdToken).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
          const payload = JSON.parse(atob(b64));
          const em = String(payload.email || '').trim().toLowerCase();
          if (em) return em;
        }
      } catch (e) {}
      try {
        const badgeText = String(document.getElementById('exec-auth-badge')?.textContent || '');
        const m = badgeText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
        if (m) return m[0].trim().toLowerCase();
      } catch (e) {}
      return '';
    }
    function getMyOpenExecTasks() {
      const tasks = Array.isArray(state.tasks) ? state.tasks : [];
      const myEmail = getSignedInExecEmail();
      if (!myEmail) return [];
      const me = (state.members || []).find((m) =>
        String(m['Email Address'] || '').trim().toLowerCase() === myEmail ||
        String(m['Secondary Email'] || '').trim().toLowerCase() === myEmail
      );
      const myName = me ? String(me['Full Name'] || '').trim().toLowerCase() : '';
      return tasks.filter((t) => {
        if (String(t['Status'] || 'Open').trim().toLowerCase() === 'done') return false;
        const tEmail = String(t['Assigned To Email'] || '').trim().toLowerCase();
        const tSec = String(t['Assigned To Secondary Email'] || '').trim().toLowerCase();
        const tName = String(t['Assigned To Name'] || '').trim().toLowerCase();
        return (tEmail && tEmail === myEmail) || (tSec && tSec === myEmail) || (myName && tName && tName === myName);
      });
    }
    function syncProtonTaskAlert() {
      const myOpen = getMyOpenExecTasks();
      const unreadAnns = typeof getUnreadExecAnnouncements === 'function' ? getUnreadExecAnnouncements() : [];
      const today = new Date().toISOString().slice(0, 10);
      const overdueCnt = myOpen.filter((t) => {
        const d = String(t['Due Date'] || '').trim();
        return d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d < today;
      }).length;
      const hasUrgentAnn = unreadAnns.some((a) => String(a['Priority'] || '').toLowerCase() === 'urgent');
      const banner = document.getElementById('my-tasks-proton-banner');
      const textEl = document.getElementById('my-tasks-proton-text');
      const ctaEl = document.getElementById('my-tasks-proton-cta');
      const navBtn = document.querySelector('.nav-tab[data-tab="comms"]');
      const hasAny = myOpen.length > 0 || unreadAnns.length > 0;
      if (navBtn) navBtn.classList.toggle('has-proton-tasks', hasAny);
      const onTargetAlready = (currentTab === 'comms') && (
        (unreadAnns.length > 0 && commsSubTab === 'announcements' && myOpen.length === 0) ||
        (myOpen.length > 0 && commsSubTab === 'tasks' && unreadAnns.length === 0)
      );
      if (banner) {
        banner.classList.toggle('hidden', !hasAny || onTargetAlready);
        banner.classList.toggle('is-overdue', overdueCnt > 0 || hasUrgentAnn);
        banner.dataset.dispatchTarget = unreadAnns.length > 0 ? 'announcements' : 'tasks';
      }
      if (textEl && hasAny) {
        const dispatchPrefix = hasUrgentAnn ? '🚨 CODE RED DISPATCH' : 'FIREHOUSE DISPATCH';
        if (unreadAnns.length > 0 && myOpen.length > 0) {
          textEl.textContent = `${dispatchPrefix}: ${unreadAnns.length} new bulletin${unreadAnns.length === 1 ? '' : 's'} & ${myOpen.length} work order${myOpen.length === 1 ? '' : 's'} waiting${overdueCnt ? ` (${overdueCnt} overdue!)` : ''}!`;
          if (ctaEl) ctaEl.textContent = 'Read Bulletin →';
        } else if (unreadAnns.length > 0) {
          const topTitle = String(unreadAnns[0]['Title'] || 'New Bulletin').trim();
          textEl.textContent = unreadAnns.length === 1
            ? `${dispatchPrefix}: "${topTitle}"`
            : `${dispatchPrefix}: ${unreadAnns.length} new bulletins on the board!`;
          if (ctaEl) ctaEl.textContent = 'Read Bulletin →';
        } else {
          const n = myOpen.length;
          textEl.textContent = `FIREHOUSE DISPATCH: You have ${n} work order${n === 1 ? '' : 's'} waiting${overdueCnt ? ` (${overdueCnt} overdue!)` : ''}!`;
          if (ctaEl) ctaEl.textContent = 'Open Work Orders →';
        }
      }
      if (typeof updateCommsCombinedBadge === 'function') updateCommsCombinedBadge();
    }

    function renderExecTasks() {
      populateTaskDropdowns();
      syncProtonTaskAlert();
      const tasks = Array.isArray(state.tasks) ? state.tasks : [];
      const today = new Date().toISOString().slice(0, 10);
      const myEmail = getSignedInExecEmail();
      const openTasks = tasks.filter((t) => String(t['Status'] || 'Open').trim().toLowerCase() !== 'done');
      const doneTasks = tasks.filter((t) => String(t['Status'] || '').trim().toLowerCase() === 'done');

      const buildTaskItems = (list) => {
        const items = [];
        const groupMap = new Map();
        list.forEach((t) => {
          const gid = String(t['Group ID'] || '').trim();
          if (gid) {
            if (!groupMap.has(gid)) {
              const gObj = { isGroup: true, groupId: gid, rows: [], lead: t };
              groupMap.set(gid, gObj);
              items.push(gObj);
            }
            groupMap.get(gid).rows.push(t);
          } else {
            items.push({ isGroup: false, row: t });
          }
        });
        return items;
      };
      const allItems = buildTaskItems(tasks.slice().reverse());
      const openItemsAll = allItems.filter((it) => it.isGroup ? it.rows.some((r) => String(r['Status'] || 'Open').trim().toLowerCase() !== 'done') : String(it.row['Status'] || 'Open').trim().toLowerCase() !== 'done');
      const doneItemsAll = allItems.filter((it) => it.isGroup ? it.rows.every((r) => String(r['Status'] || '').trim().toLowerCase() === 'done') : String(it.row['Status'] || '').trim().toLowerCase() === 'done');

      const badge = document.getElementById('nav-tasks-badge');
      if (badge) {
        badge.textContent = String(openItemsAll.length);
        badge.classList.toggle('hidden', openItemsAll.length === 0);
      }
      const doneCount = document.getElementById('exec-tasks-done-count');
      if (doneCount) doneCount.textContent = String(doneItemsAll.length);

      let filteredItems = openItemsAll;
      if (execTaskFilter === 'mine') {
        filteredItems = filteredItems.filter((it) => String((it.isGroup ? it.lead : it.row)['Assigned By Email'] || '').toLowerCase() === myEmail);
      } else if (execTaskFilter === 'overdue') {
        filteredItems = filteredItems.filter((it) => {
          const d = String((it.isGroup ? it.lead : it.row)['Due Date'] || '').trim();
          return d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d < today;
        });
      }
      const isMyEmailMatch = (val) => !!myEmail && String(val || '').trim().toLowerCase() === myEmail;
      const isTaskRowMine = (row) => isMyEmailMatch(row['Assigned To Email']) || isMyEmailMatch(row['Assigned To Secondary Email']);
      const canToggleTaskRow = (row) => isTaskRowMine(row) || isMyEmailMatch(row['Assigned By Email']);
      const myOpenTaskIds = new Set(getMyOpenExecTasks().map((t) => String(t['Task ID'] || '').trim()).filter(Boolean));
      const isItemForMe = (it) => it.isGroup
        ? it.rows.some((r) => myOpenTaskIds.has(String(r['Task ID'] || '').trim()))
        : myOpenTaskIds.has(String(it.row['Task ID'] || '').trim());
      filteredItems = filteredItems.slice().sort((a, b) => {
        const am = isItemForMe(a) ? 0 : 1;
        const bm = isItemForMe(b) ? 0 : 1;
        return am - bm;
      });

      document.getElementById('my-tasks-proton-banner')?.addEventListener('click', () => {
        const tgt = document.getElementById('my-tasks-proton-banner')?.dataset.dispatchTarget || 'tasks';
        switchTab('comms');
        switchCommsSubTab(tgt);
      });
    document.querySelectorAll('.task-filter-btn').forEach((b) => {
        const active = b.dataset.taskFilter === execTaskFilter;
        b.className = active
          ? 'task-filter-btn px-2.5 py-1 bg-sky-400 text-slate-950 font-bold cursor-pointer'
          : 'task-filter-btn px-2.5 py-1 bg-slate-800 text-slate-200 font-semibold cursor-pointer';
      });

      const renderCard = (t, isDone) => {
        const tid = String(t['Task ID'] || '').trim();
        const isMine = !isDone && myOpenTaskIds.has(tid);
        const due = String(t['Due Date'] || '').trim();
        const isOverdue = !isDone && due && /^\d{4}-\d{2}-\d{2}$/.test(due) && due < today;
        const borderCls = isDone
          ? 'border-slate-800 opacity-80'
          : (isOverdue
            ? 'border-red-500 bg-red-950/20' + (isMine ? ' border-l-4 border-l-lime-400 shadow-[0_0_16px_rgba(163,230,53,0.16)]' : '')
            : (isMine ? 'border-lime-400/70 border-l-4 border-l-lime-400 bg-lime-950/15 shadow-[0_0_16px_rgba(163,230,53,0.14)]' : 'border-slate-700'));
        const evName = String(t['Event Name'] || '').trim();
        const replies = parseTaskReplies(t['Replies JSON']);
        const reminded = String(t['Last Reminded'] || '').trim();
        return `
          <div class="bg-slate-900 border ${borderCls} p-4 space-y-2.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-sm font-bold ${isDone ? 'line-through text-slate-400' : 'text-white'}">${escapeHtml(t['Title'] || 'Untitled Task')}</span>
                  ${isMine ? '<span class="px-1.5 py-0.5 text-[10px] font-extrabold bg-lime-400 text-slate-950 tracking-wide">⚡ ASSIGNED TO YOU</span>' : ''}
                  ${isOverdue ? '<span class="px-1.5 py-0.5 text-[10px] font-bold bg-red-500 text-white">OVERDUE</span>' : ''}
                  ${evName ? `<span class="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-400/20 border border-amber-400/40 text-amber-200">📅 ${escapeHtml(evName)}</span>` : ''}
                </div>
                <p class="text-xs text-slate-300">
                  Assigned to <strong class="text-lime-300">${escapeHtml(t['Assigned To Name'] || t['Assigned To Email'] || 'Unassigned')}</strong>
                  ${t['Assigned By Name'] ? ` • By ${escapeHtml(t['Assigned By Name'])}` : ''}
                  ${due ? ` • Due <strong class="${isOverdue ? 'text-red-300' : 'text-slate-100'}">${escapeHtml(due)}</strong>` : ''}
                </p>
                ${t['Details'] ? `<p class="text-xs text-slate-400 whitespace-pre-wrap">${escapeHtml(t['Details'])}</p>` : ''}
                ${renderTaskAttachmentLinks(t['Attachments JSON'])}
                ${reminded ? `<p class="text-[11px] text-sky-300/80">Last emailed/reminded: ${escapeHtml(reminded)}</p>` : ''}
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                ${canToggleTaskRow(t)
                  ? `<button type="button" data-task-toggle="${escapeHtml(tid)}" data-next-status="${isDone ? 'Open' : 'Done'}" class="px-2.5 py-1 text-xs font-bold ${isDone ? 'bg-amber-400 text-slate-950' : 'bg-lime-400 hover:bg-lime-300 text-slate-950'} cursor-pointer">${isDone ? '↺ Reopen' : '✓ Mark Done'}</button>`
                  : `<span class="px-2.5 py-1 text-[11px] font-semibold bg-slate-800/80 border border-slate-700 text-slate-400 cursor-default" title="Only the assigned person or the task creator can change completion status">🔒 Assignee Only</span>`}
                ${!isDone ? `<button type="button" data-task-remind="${escapeHtml(tid)}" class="px-2.5 py-1 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer">📧 Remind</button>` : ''}
                <button type="button" data-task-edit="${escapeHtml(tid)}" class="px-2 py-1 text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-lime-300 cursor-pointer" title="Edit Task">✏️ Edit</button>
                <button type="button" data-task-delete="${escapeHtml(tid)}" class="px-2 py-1 text-xs font-bold bg-slate-800 hover:bg-red-900 text-red-300 cursor-pointer" title="Delete Task">🗑️</button>
              </div>
            </div>
            <div class="pt-2 border-t border-slate-800 space-y-2">
              ${replies.length ? replies.map((r) => `<div class="text-xs bg-slate-950/70 border border-slate-800 px-2.5 py-1.5"><strong class="${r.role === 'member' ? 'text-pink-300' : 'text-sky-300'}">${escapeHtml(r.author || 'User')}</strong> <span class="text-slate-500 text-[10px]">${escapeHtml(String(r.timestamp || '').slice(0, 16).replace('T', ' '))}</span><div class="text-slate-200 mt-0.5">${escapeHtml(r.text || '')}</div></div>`).join('') : '<div class="text-[11px] text-slate-500">No replies yet.</div>'}
              <form class="flex gap-1.5" data-task-reply-form="${escapeHtml(tid)}">
                <input type="text" placeholder="Reply to assignee..." class="flex-1 bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white" required />
                <button type="submit" class="px-3 py-1.5 bg-slate-800 hover:bg-sky-500 hover:text-slate-950 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer">Reply</button>
              </form>
            </div>
          </div>`;
      };

      const renderGroupCard = (g, allDone) => {
        const t = g.lead;
        const gid = g.groupId;
        const isMine = !allDone && g.rows.some((r) => myOpenTaskIds.has(String(r['Task ID'] || '').trim()));
        const due = String(t['Due Date'] || '').trim();
        const isOverdue = !allDone && due && /^\d{4}-\d{2}-\d{2}$/.test(due) && due < today;
        const borderCls = allDone
          ? 'border-slate-800 opacity-85'
          : (isOverdue
            ? 'border-red-500 bg-red-950/20' + (isMine ? ' border-l-4 border-l-lime-400 shadow-[0_0_16px_rgba(163,230,53,0.16)]' : '')
            : (isMine ? 'border-lime-400/70 border-l-4 border-l-lime-400 bg-lime-950/15 shadow-[0_0_16px_rgba(163,230,53,0.14)]' : 'border-sky-500/60'));
        const evName = String(t['Event Name'] || '').trim();
        const doneRows = g.rows.filter((r) => String(r['Status'] || '').trim().toLowerCase() === 'done');
        const openRows = g.rows.filter((r) => String(r['Status'] || 'Open').trim().toLowerCase() !== 'done');
        const pct = g.rows.length ? Math.round((doneRows.length / g.rows.length) * 100) : 0;
        const reminded = g.rows.map((r) => String(r['Last Reminded'] || '').trim()).filter(Boolean).sort().pop() || '';
        return `
          <div class="bg-slate-900 border ${borderCls} p-4 space-y-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-sm font-bold ${allDone ? 'line-through text-slate-400' : 'text-white'}">${escapeHtml(t['Title'] || 'Untitled Group Task')}</span>
                  ${isMine ? '<span class="px-1.5 py-0.5 text-[10px] font-extrabold bg-lime-400 text-slate-950 tracking-wide">⚡ ASSIGNED TO YOU</span>' : ''}
                  <span class="px-1.5 py-0.5 text-[10px] font-bold bg-sky-500/20 border border-sky-400/40 text-sky-200">👥 ${doneRows.length}/${g.rows.length} DONE</span>
                  ${isOverdue ? '<span class="px-1.5 py-0.5 text-[10px] font-bold bg-red-500 text-white">OVERDUE</span>' : ''}
                  ${evName ? `<span class="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-400/20 border border-amber-400/40 text-amber-200">📅 ${escapeHtml(evName)}</span>` : ''}
                </div>
                <p class="text-xs text-slate-300">
                  Group task (${g.rows.length} crew)${t['Assigned By Name'] ? ` • By ${escapeHtml(t['Assigned By Name'])}` : ''}${due ? ` • Due <strong class="${isOverdue ? 'text-red-300' : 'text-slate-100'}">${escapeHtml(due)}</strong>` : ''}
                </p>
                ${t['Details'] ? `<p class="text-xs text-slate-400 whitespace-pre-wrap">${escapeHtml(t['Details'])}</p>` : ''}
                ${renderTaskAttachmentLinks(t['Attachments JSON'])}
                ${reminded ? `<p class="text-[11px] text-sky-300/80">Last emailed/reminded: ${escapeHtml(reminded)}</p>` : ''}
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                ${openRows.length ? `<button type="button" data-task-remind-group="${escapeHtml(gid)}" class="px-2.5 py-1 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer">📧 Remind Pending (${openRows.length})</button>` : ''}
                <button type="button" data-task-edit-group="${escapeHtml(gid)}" class="px-2 py-1 text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-lime-300 cursor-pointer" title="Edit Group Task for All Crew">✏️ Edit</button>
                <button type="button" data-task-delete-group="${escapeHtml(gid)}" class="px-2 py-1 text-xs font-bold bg-slate-800 hover:bg-red-900 text-red-300 cursor-pointer" title="Delete Entire Group Task">🗑️</button>
              </div>
            </div>
            <div class="w-full h-2 bg-slate-800 overflow-hidden"><div class="h-full transition-all ${allDone ? 'bg-lime-400' : 'bg-amber-400'}" style="width:${pct}%"></div></div>
            <p class="text-[11px] ${isMine ? 'text-lime-300 font-semibold' : 'text-slate-400'}">${isMine
              ? '👉 Click your name below to mark yourself complete.'
              : (isMyEmailMatch(t['Assigned By Email'])
                ? 'Click your name to mark complete (as task creator, you can also toggle anyone\'s status).'
                : 'Each crew member marks their own name complete — only you or the task creator can toggle your status.')}</p>
            <div class="space-y-1.5">
              ${doneRows.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-bold uppercase tracking-wider text-lime-300 mr-1">Done:</span>${doneRows.map((r) => {
                const nm = escapeHtml(r['Assigned To Name'] || r['Assigned To Email'] || 'Crew');
                const dt = r['Completed Date'] ? ` (${escapeHtml(String(r['Completed Date']).slice(5))})` : '';
                const mine = isTaskRowMine(r);
                return canToggleTaskRow(r)
                  ? `<button type="button" data-task-toggle="${escapeHtml(r['Task ID'] || '')}" data-next-status="Open" class="px-2 py-0.5 text-[11px] font-semibold ${mine ? 'bg-lime-500/30 border-lime-300 ring-1 ring-lime-400/60' : 'bg-lime-500/20 border-lime-400/40'} hover:bg-lime-500/35 border text-lime-200 cursor-pointer" title="${mine ? 'Click your name to reopen' : 'Task creator: click to reopen'}">✓ ${nm}${dt}${mine ? ' (You)' : ''}</button>`
                  : `<span class="px-2 py-0.5 text-[11px] font-semibold bg-lime-500/10 border border-lime-400/25 text-lime-300/80 cursor-default" title="Only ${nm} or the task creator can change this">✓ ${nm}${dt}</span>`;
              }).join('')}</div>` : ''}
              ${openRows.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-bold uppercase tracking-wider text-red-300 mr-1">Still Waiting:</span>${openRows.map((r) => {
                const nm = escapeHtml(r['Assigned To Name'] || r['Assigned To Email'] || 'Crew');
                const mine = isTaskRowMine(r);
                return canToggleTaskRow(r)
                  ? `<button type="button" data-task-toggle="${escapeHtml(r['Task ID'] || '')}" data-next-status="Done" class="px-2 py-0.5 text-[11px] font-semibold ${mine ? 'bg-lime-400/20 hover:bg-lime-400/35 border-lime-400 text-lime-200 ring-1 ring-lime-400/60' : 'bg-red-500/20 hover:bg-red-500/35 border-red-400/50 text-red-200'} border cursor-pointer" title="${mine ? 'Click your name to mark yourself Done' : 'Task creator: click to mark Done'}">${mine ? '👉 ' : '⏳ '}${nm}${mine ? ' (Click to complete)' : ''}</button>`
                  : `<span class="px-2 py-0.5 text-[11px] font-semibold bg-red-500/10 border border-red-400/25 text-red-200/65 cursor-default" title="Only ${nm} or the task creator can mark this Done">⏳ ${nm}</span>`;
              }).join('')}</div>` : ''}
            </div>
          </div>`;
      };

      const renderItem = (it, isDone) => it.isGroup ? renderGroupCard(it, isDone) : renderCard(it.row, isDone);

      const openWrap = document.getElementById('exec-tasks-open-list');
      if (openWrap) {
        openWrap.innerHTML = filteredItems.length
          ? filteredItems.map((it) => renderItem(it, false)).join('')
          : '<div class="bg-slate-900/60 border border-slate-800 p-6 text-center text-xs text-slate-400">All quiet at the Firehouse — no matching open work orders right now.</div>';
      }
      const doneWrap = document.getElementById('exec-tasks-done-list');
      if (doneWrap) {
        doneWrap.innerHTML = doneItemsAll.length
          ? doneItemsAll.map((it) => renderItem(it, true)).join('')
          : '<div class="text-xs text-slate-500">No completed tasks yet.</div>';
      }
    }

    document.querySelectorAll('.task-filter-btn').forEach((b) => {
      b.addEventListener('click', () => { execTaskFilter = b.dataset.taskFilter || 'open'; renderExecTasks(); });
    });

    document.getElementById('task-files-input')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      if (!Array.isArray(pendingTaskFiles)) pendingTaskFiles = [];
      for (const file of files) {
        if (file.size > 8 * 1024 * 1024) {
          showToast(`${file.name} is over 8 MB — skipped.`, true);
          continue;
        }
        const dataUrl = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.onerror = () => reject(new Error('read failed'));
          r.readAsDataURL(file);
        }).catch(() => '');
        if (dataUrl) pendingTaskFiles.push({ name: file.name, mime: file.type || 'application/octet-stream', dataUrl });
      }
      e.target.value = '';
      renderPendingTaskFiles();
    });
    document.getElementById('task-assignee-select')?.addEventListener('change', (e) => {
      const nm = String(e.target.value || '').trim();
      if (!nm) return;
      if (!selectedTaskAssignees.includes(nm)) {
        selectedTaskAssignees.push(nm);
        selectedTaskAssignees.sort((a, b) => a.localeCompare(b));
      }
      e.target.value = '';
      populateTaskDropdowns();
    });
    document.getElementById('exec-task-form')?.addEventListener('click', (e) => {
      const remFile = e.target.closest('[data-task-remove-file]');
      if (remFile) {
        const idx = parseInt(remFile.dataset.taskRemoveFile, 10);
        if (!isNaN(idx)) pendingTaskFiles.splice(idx, 1);
        renderPendingTaskFiles();
        return;
      }
      const remChip = e.target.closest('[data-task-remove-assignee]');
      if (remChip) {
        const nm = remChip.dataset.taskRemoveAssignee;
        selectedTaskAssignees = selectedTaskAssignees.filter((x) => x !== nm);
        populateTaskDropdowns();
        return;
      }
      const pick = e.target.closest('[data-task-pick]');
      if (!pick) return;
      const mode = pick.dataset.taskPick;
      const roster = getCoreTaskRoster();
      if (mode === 'clear') {
        selectedTaskAssignees = [];
      } else if (mode === 'all') {
        selectedTaskAssignees = roster.map((m) => String(m['Full Name'] || '').trim());
      } else if (mode === 'exec') {
        selectedTaskAssignees = roster
          .filter((m) => String(m['Membership'] || '').trim().toLowerCase() === 'executive')
          .map((m) => String(m['Full Name'] || '').trim());
      } else if (mode === 'member') {
        selectedTaskAssignees = roster
          .filter((m) => String(m['Membership'] || '').trim().toLowerCase() === 'member')
          .map((m) => String(m['Full Name'] || '').trim());
      }
      populateTaskDropdowns();
    });

    document.getElementById('exec-task-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('task-title-input').value.trim();
      const pickedNames = selectedTaskAssignees.slice();
      if (!title || !pickedNames.length) { showToast('Enter a title and add at least one assignee.', true); return; }
      const assignees = pickedNames.map((nm) => {
        const m = (state.members || []).find((row) => String(row['Full Name'] || '').trim() === nm) || {};
        return {
          name: nm,
          email: String(m['Email Address'] || '').trim(),
          secondaryEmail: String(m['Secondary Email'] || '').trim()
        };
      });
      const payload = {
        action: 'upsertTask',
        sendEmailNow: !!document.getElementById('task-send-email-chk')?.checked,
        task: {
          title,
          details: document.getElementById('task-details-input').value.trim(),
          assignedToName: assignees[0].name,
          assignedToEmail: assignees[0].email,
          assignedToSecondaryEmail: assignees[0].secondaryEmail,
          assignees,
          attachments: Array.isArray(pendingTaskFiles) ? pendingTaskFiles : [],
          dueDate: document.getElementById('task-due-input').value.trim(),
          eventName: document.getElementById('task-event-select').value.trim()
        }
      };
      const btn = document.getElementById('btn-exec-add-task');
      if (btn) btn.disabled = true;
      try {
        const res = await postSheetAction(payload);
        if (res && res.status === 'ok') {
          const n = assignees.length;
          showToast(payload.sendEmailNow ? `Task assigned to ${n} & emailed!` : `Task assigned to ${n}!`);
          e.target.reset();
          selectedTaskAssignees = [];
          pendingTaskFiles = [];
          renderPendingTaskFiles();
          populateTaskDropdowns();
          const chk = document.getElementById('task-send-email-chk');
          if (chk) chk.checked = true;
          await syncFromSheet(true);
        } else {
          showToast((res && res.message) || 'Could not assign task.', true);
        }
      } catch (err) {
        showToast('Error assigning task.', true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    document.getElementById('panel-tasks')?.addEventListener('click', async (e) => {
      const tog = e.target.closest('[data-task-toggle]');
      if (tog) {
        const taskId = tog.dataset.taskToggle;
        const status = tog.dataset.nextStatus;
        const prevStatusMap = new Map();
        (state.tasks || []).forEach((r) => {
          if (String(r['Task ID'] || '').trim() === String(taskId).trim()) {
            prevStatusMap.set(r, r['Status']);
            r['Status'] = status;
          }
        });
        saveState();
        renderExecTasks();
        showToast(status === 'Done' ? 'Task marked complete!' : 'Task reopened.');
        const res = await postSheetAction({ action: 'toggleTaskStatus', taskId, status });
        if (res && res.status !== 'ok' && res.ok === false) {
          prevStatusMap.forEach((oldSt, r) => { r['Status'] = oldSt; });
          saveState();
          renderExecTasks();
          showToast((res && res.message) ? res.message : 'Could not update task.', true);
        }
        return;
      }
      const rem = e.target.closest('[data-task-remind]');
      if (rem) {
        const taskId = rem.dataset.taskRemind;
        rem.disabled = true;
        const res = await postSheetAction({ action: 'remindTask', taskId });
        rem.disabled = false;
        if (res && res.status === 'ok') {
          showToast('Reminder emailed!');
        } else showToast('Could not send reminder.', true);
        return;
      }
      const remG = e.target.closest('[data-task-remind-group]');
      if (remG) {
        const groupId = remG.dataset.taskRemindGroup;
        remG.disabled = true;
        const res = await postSheetAction({ action: 'remindTaskGroup', groupId });
        remG.disabled = false;
        if (res && res.status === 'ok') {
          showToast(`Reminded ${res.remindedCount || 0} pending crew member(s)!`);
        } else showToast('Could not send group reminders.', true);
        return;
      }
      const editG = e.target.closest('[data-task-edit-group]');
      if (editG) {
        const groupId = editG.dataset.taskEditGroup;
        const rows = (state.tasks || []).filter((r) => String(r['Group ID'] || '').trim() === groupId);
        if (rows.length) openEditTaskModal({ groupId, rows, lead: rows[0] });
        return;
      }
      const editS = e.target.closest('[data-task-edit]');
      if (editS) {
        const taskId = editS.dataset.taskEdit;
        const row = (state.tasks || []).find((r) => String(r['Task ID'] || '').trim() === taskId);
        if (row) openEditTaskModal({ taskId, lead: row, rows: [row] });
        return;
      }
      const delG = e.target.closest('[data-task-delete-group]');
      if (delG) {
        const groupId = delG.dataset.taskDeleteGroup;
        if (!confirm('Delete this entire group task for all assignees? This cannot be undone.')) return;
        const prevTasks = (state.tasks || []).slice();
        const removed = prevTasks.filter((t) => String(t['Group ID'] || '') === String(groupId));
        state.tasks = prevTasks.filter((t) => String(t['Group ID'] || '') !== String(groupId));
        saveState();
        renderExecTasks();
        showToast('Deleted group task.');
        if (window.magbDb && window.magbFbIsLive && window.magbFbIsLive()) {
          removed.forEach((t) => {
            const tid = String(t['Task ID'] || '').trim();
            if (tid) window.magbDb.collection('tasks').doc(tid).delete().catch(() => {});
          });
        }
        const res = await postSheetAction({ action: 'deleteTaskGroup', groupId });
        if (!res || res.status !== 'ok') {
          state.tasks = prevTasks;
          saveState();
          renderExecTasks();
          showToast('Could not delete group task on Sheet — restored.', true);
        }
        return;
      }
      const del = e.target.closest('[data-task-delete]');
      if (del) {
        const taskId = del.dataset.taskDelete;
        const target = (state.tasks || []).find((t) => String(t['Task ID'] || '') === String(taskId));
        const tLabel = target ? (target['Task'] || target['Title'] || 'this task') : 'this task';
        if (!confirm(`Delete "${tLabel}"? This cannot be undone.`)) return;
        const prevTasks = (state.tasks || []).slice();
        state.tasks = prevTasks.filter((t) => String(t['Task ID'] || '') !== String(taskId));
        saveState();
        renderExecTasks();
        showToast('Task deleted.');
        if (window.magbDb && window.magbFbIsLive && window.magbFbIsLive()) {
          window.magbDb.collection('tasks').doc(String(taskId)).delete().catch(() => {});
        }
        const res = await postSheetAction({ action: 'deleteTask', taskId });
        if (!res || res.status !== 'ok') {
          state.tasks = prevTasks;
          saveState();
          renderExecTasks();
          showToast('Could not delete task on Sheet — restored.', true);
        }
      }
    });

    document.getElementById('panel-tasks')?.addEventListener('submit', async (e) => {
      const form = e.target.closest('[data-task-reply-form]');
      if (!form) return;
      e.preventDefault();
      const inp = form.querySelector('input');
      const text = (inp?.value || '').trim();
      if (!text) return;
      const taskId = form.dataset.taskReplyForm;
      const replyEntry = {
        author: (() => {
          const em = (typeof getSignedInExecEmail === 'function' ? getSignedInExecEmail() : '') || '';
          const m = em ? (state.members || []).find((x) => String(x['Email Address'] || '').trim().toLowerCase() === em || String(x['Secondary Email'] || '').trim().toLowerCase() === em) : null;
          return (m && m['Full Name']) || em || 'Executive';
        })(),
        role: 'exec',
        text,
        timestamp: new Date().toISOString()
      };
      const tRow = (state.tasks || []).find((r) => String(r['Task ID'] || '').trim() === String(taskId).trim());
      if (tRow) {
        let arr = [];
        try { arr = JSON.parse(tRow['Replies JSON'] || '[]'); } catch (_e) { arr = []; }
        arr.push(replyEntry);
        tRow['Replies JSON'] = JSON.stringify(arr);
        saveState();
        renderExecTasks();
        if (window.magbDb && typeof window.magbFbIsLive === 'function' && window.magbFbIsLive()) {
          const safeTid = String(taskId).trim().replace(/[\/\s]+/g, '_');
          if (safeTid) {
            window.magbDb.collection('tasks').doc(safeTid).set({
              'Replies JSON': tRow['Replies JSON'],
              _updatedAt: new Date().toISOString()
            }, { merge: true }).catch((_e) => console.warn('FB reply mirror:', _e));
          }
        }
      }
      inp.value = '';
      const res = await postSheetAction({ action: 'replyTask', taskId, text, notifyAssignee: true });
      if (res && res.status === 'ok') {
        showToast('Reply sent & emailed!');
      } else showToast('Could not send reply.', true);
    });

    // === v1.7.69 POST-SHOW ATTENDANCE RECONCILIATION ===
    var reconcileCtx = { eventName: '', entries: [] };
    function ensureReconcileModal() {
      if (document.getElementById('reconcile-attendance-modal')) return;
      const div = document.createElement('div');
      div.id = 'reconcile-attendance-modal';
      div.className = 'hidden fixed inset-0 z-[9990] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4';
      div.innerHTML = `
        <div class="bg-slate-900 border border-sky-500/50 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
          <div class="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800">
            <div>
              <h3 class="text-sm font-bold text-white">📋 Reconcile Attendance</h3>
              <p id="rec-modal-event" class="text-xs text-sky-300"></p>
            </div>
            <button type="button" id="rec-modal-close" class="px-2 py-1 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer">✕</button>
          </div>
          <div class="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950/50">
            <button type="button" id="rec-mark-all-btn" class="px-2.5 py-1 text-xs font-bold bg-lime-400 hover:bg-lime-300 text-slate-950 cursor-pointer">✓ Mark All Attended</button>
            <form id="rec-walkon-form" class="flex items-center gap-1.5">
              <input id="rec-walkon-input" type="text" list="member-roster-list" placeholder="+ Add walk-on name..." class="bg-slate-950 border border-slate-700 px-2.5 py-1 text-xs text-white w-48" />
              <button type="submit" class="px-2.5 py-1 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer">Add</button>
            </form>
          </div>
          <div id="rec-modal-list" class="p-4 overflow-y-auto space-y-2 flex-1"></div>
          <div class="px-4 py-3 border-t border-slate-800 flex items-center justify-between gap-2 bg-slate-950/60">
            <span id="rec-modal-summary" class="text-xs text-slate-400"></span>
            <div class="flex items-center gap-2">
              <button type="button" id="rec-modal-cancel" class="px-3 py-1.5 text-xs font-semibold bg-slate-800 text-slate-200 cursor-pointer">Cancel</button>
              <button type="button" id="rec-modal-save" class="px-4 py-1.5 text-xs font-extrabold bg-lime-400 hover:bg-lime-300 text-slate-950 cursor-pointer">Save Attendance</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(div);
      const close = () => div.classList.add('hidden');
      div.querySelector('#rec-modal-close').addEventListener('click', close);
      div.querySelector('#rec-modal-cancel').addEventListener('click', close);
      div.addEventListener('click', (e) => { if (e.target === div) close(); });
      div.querySelector('#rec-mark-all-btn').addEventListener('click', () => {
        reconcileCtx.entries.forEach((ent) => { ent.attendance = 'Attended'; });
        renderReconcileRows();
      });
      div.querySelector('#rec-walkon-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = div.querySelector('#rec-walkon-input');
        const nm = String(inp.value || '').trim();
        if (!nm) return;
        if (!reconcileCtx.entries.some((x) => x.memberName.toLowerCase() === nm.toLowerCase())) {
          reconcileCtx.entries.push({ memberName: nm, status: 'Walk-On', attendance: 'Attended', note: '' });
        }
        inp.value = '';
        renderReconcileRows();
      });
      div.querySelector('#rec-modal-list').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-rec-idx]');
        if (!btn) return;
        const idx = parseInt(btn.dataset.recIdx, 10);
        if (reconcileCtx.entries[idx]) {
          reconcileCtx.entries[idx].attendance = btn.dataset.recVal;
          renderReconcileRows();
        }
      });
      div.querySelector('#rec-modal-list').addEventListener('input', (e) => {
        const inp = e.target.closest('[data-rec-note-idx]');
        if (!inp) return;
        const idx = parseInt(inp.dataset.recNoteIdx, 10);
        if (reconcileCtx.entries[idx]) reconcileCtx.entries[idx].note = inp.value;
      });
      div.querySelector('#rec-modal-save').addEventListener('click', async () => {
        const saveBtn = div.querySelector('#rec-modal-save');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const res = await postSheetAction({
            action: 'saveAttendanceReconciliation',
            eventName: reconcileCtx.eventName,
            entries: reconcileCtx.entries
          });
          if (res && res.ok !== false) {
            showToast(`Attendance saved (${res.updatedCount || reconcileCtx.entries.length} entries)!`);
            close();
            await syncFromSheet(true);
          } else {
            showToast((res && res.message) || 'Could not save attendance.', true);
          }
        } catch (err) {
          showToast('Error saving attendance.', true);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Attendance';
        }
      });
    }
    function renderReconcileRows() {
      const listEl = document.getElementById('rec-modal-list');
      const sumEl = document.getElementById('rec-modal-summary');
      if (!listEl) return;
      const entries = reconcileCtx.entries || [];
      const aCnt = entries.filter((x) => x.attendance === 'Attended').length;
      const nCnt = entries.filter((x) => x.attendance === 'No-Show').length;
      const eCnt = entries.filter((x) => x.attendance === 'Excused').length;
      if (sumEl) sumEl.textContent = `${aCnt} Attended • ${nCnt} No-Show • ${eCnt} Excused`;
      if (!entries.length) {
        listEl.innerHTML = '<div class="text-xs text-slate-400 text-center py-6">No RSVPs yet — add walk-ons above.</div>';
        return;
      }
      listEl.innerHTML = entries.map((ent, idx) => {
        const cur = ent.attendance || '';
        const bStyle = (val, onCls) => cur === val ? onCls : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700';
        return `
          <div class="bg-slate-950 border border-slate-800 p-2.5 flex flex-wrap items-center gap-2">
            <div class="min-w-[140px] flex-1">
              <div class="text-xs font-bold text-white">${escapeHtml(ent.memberName)}</div>
              <div class="text-[10px] text-slate-400">RSVP: ${escapeHtml(ent.status || 'Yes')}</div>
            </div>
            <div class="flex items-center gap-1 text-[11px] font-bold">
              <button type="button" data-rec-idx="${idx}" data-rec-val="Attended" class="px-2 py-1 border ${bStyle('Attended', 'bg-lime-400 text-slate-950 border-lime-300')} cursor-pointer">✓ Attended</button>
              <button type="button" data-rec-idx="${idx}" data-rec-val="No-Show" class="px-2 py-1 border ${bStyle('No-Show', 'bg-red-500 text-white border-red-400')} cursor-pointer">✗ No-Show</button>
              <button type="button" data-rec-idx="${idx}" data-rec-val="Excused" class="px-2 py-1 border ${bStyle('Excused', 'bg-amber-400 text-slate-950 border-amber-300')} cursor-pointer">~ Excused</button>
            </div>
            <input type="text" data-rec-note-idx="${idx}" value="${escapeHtml(ent.note || '')}" placeholder="Optional note..." class="w-full sm:w-44 bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] text-white" />
          </div>`;
      }).join('');
    }
    function openReconcileModal(eventName) {
      ensureReconcileModal();
      const raw = (state.rsvps && state.rsvps[eventName]) ? state.rsvps[eventName] : [];
      reconcileCtx = {
        eventName,
        entries: raw.filter((r) => r.status !== 'No').map((r) => ({
          memberName: r.name,
          status: r.status || 'Yes',
          attendance: r.attendance || '',
          note: r.attendanceNote || ''
        }))
      };
      document.getElementById('rec-modal-event').textContent = eventName;
      renderReconcileRows();
      document.getElementById('reconcile-attendance-modal').classList.remove('hidden');
    }
  
    // === v1.7.69 STORAGE LOCATIONS & FACILITIES ===
    function getStorageLocationRecords() {
      if (!Array.isArray(state.storageLocations)) state.storageLocations = [];
      return state.storageLocations.filter((x) => String(x['Location Name'] || '').trim() && String(x['Location Name'] || '').trim() !== '__ADD_NEW__');
    }
    function renderStorageLocations() {
      const grid = document.getElementById('storage-locations-grid');
      const countPill = document.getElementById('storage-count-pill');
      if (!grid) return;
      const q = (document.getElementById('storage-search')?.value || '').trim().toLowerCase();
      const allRecs = getStorageLocationRecords();
      if (countPill) countPill.textContent = `${allRecs.length} Location${allRecs.length === 1 ? '' : 's'}`;
      const filtered = allRecs
        .map((rec, idx) => ({ rec, idx }))
        .filter(({ rec }) => {
          if (!q) return true;
          const hay = [rec['Location Name'], rec['Address'], rec['Contact / Handler'], rec['Notes'], rec['Location ID']].join(' ').toLowerCase();
          return hay.includes(q);
        })
        .sort((a, b) => String(a.rec['Location Name'] || '').localeCompare(String(b.rec['Location Name'] || '')));

      if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full bg-slate-900 border border-slate-800 p-6 text-center text-xs text-slate-400">No storage locations found. Click <strong class="text-lime-300">+ Add Storage Location</strong> to create your first facility with a mailing address.</div>`;
        return;
      }
      grid.innerHTML = filtered.map(({ rec }) => {
        const realIdx = state.storageLocations.indexOf(rec);
        const name = String(rec['Location Name'] || '').trim();
        const nameLow = name.toLowerCase();
        const locId = String(rec['Location ID'] || '').trim();
        const addr = String(rec['Address'] || '').trim();
        const contact = String(rec['Contact / Handler'] || '').trim();
        const notes = String(rec['Notes'] || '').trim();
        const invCount = (state.inventory || []).filter((i) => String(i['Storage Location'] || '').trim().toLowerCase() === nameLow).length;
        const propCount = (state.props || []).filter((p) => String(p['Storage Location'] || '').trim().toLowerCase() === nameLow).length;
        const mapsUrl = addr ? ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr)) : '';
        return `
          <div class="bg-slate-900 border border-slate-700 p-4 space-y-2.5 flex flex-col justify-between">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 class="text-sm font-bold text-white">📍 ${escapeHtml(name)}</h3>
                  ${locId ? `<span class="text-[10px] font-mono text-slate-400">${escapeHtml(locId)}</span>` : ''}
                </div>
                <div class="flex flex-wrap gap-1">
                  <span class="px-2 py-0.5 text-[10px] font-semibold bg-sky-500/15 border border-sky-400/35 text-sky-200">${invCount} Merch</span>
                  <span class="px-2 py-0.5 text-[10px] font-semibold bg-amber-400/15 border border-amber-400/35 text-amber-200">${propCount} Set/Prop</span>
                </div>
              </div>
              ${addr ? `<p class="text-xs text-slate-200 whitespace-pre-line">📮 ${escapeHtml(addr)} <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="ml-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline">Map ↗</a></p>` : `<p class="text-xs text-slate-500 italic">No mailing address added yet — click Edit to add one.</p>`}
              ${contact ? `<p class="text-xs text-slate-300">👤 <strong class="text-lime-300">${escapeHtml(contact)}</strong></p>` : ''}
              ${notes ? `<p class="text-xs text-slate-400 whitespace-pre-line">${escapeHtml(notes)}</p>` : ''}
            </div>
            <div class="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-slate-800">
              <button type="button" data-loc-edit="${realIdx}" class="px-3 py-1 text-xs font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-lime-300 cursor-pointer">Edit</button>
              <button type="button" data-loc-delete="${realIdx}" class="px-3 py-1 text-xs font-bold bg-slate-800 hover:bg-red-900 border border-slate-700 text-red-300 cursor-pointer">Delete</button>
            </div>
          </div>`;
      }).join('');
    }
    document.getElementById('storage-search')?.addEventListener('input', renderStorageLocations);
    document.getElementById('btn-add-storage-location')?.addEventListener('click', () => {
      if (!Array.isArray(state.storageLocations)) state.storageLocations = [];
      const newId = 'LOC-' + Date.now().toString().slice(-4);
      openRecordModal('storageLocations', -1, { 'Location ID': newId, 'Location Name': '', 'Address': '', 'Contact / Handler': '', 'Notes': '' });
    });
    document.getElementById('storage-locations-grid')?.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-loc-edit]');
      if (editBtn) {
        const idx = parseInt(editBtn.dataset.locEdit, 10);
        if (!isNaN(idx) && state.storageLocations[idx]) openRecordModal('storageLocations', idx);
        return;
      }
      const delBtn = e.target.closest('[data-loc-delete]');
      if (delBtn) {
        const idx = parseInt(delBtn.dataset.locDelete, 10);
        if (!isNaN(idx) && state.storageLocations[idx]) deleteRecord('storageLocations', idx);
      }
    });

  
    // === v1.7.69 EDIT EXISTING TASKS ===
    let editTaskCtx = null;
    function openEditTaskModal(ctx) {
      editTaskCtx = ctx;
      const t = ctx.lead || {};
      const titleInp = document.getElementById('edit-task-title');
      const dueInp = document.getElementById('edit-task-due');
      const evSel = document.getElementById('edit-task-event');
      const detInp = document.getElementById('edit-task-details');
      const sub = document.getElementById('edit-task-modal-subtitle');
      if (titleInp) titleInp.value = String(t['Title'] || '').trim();
      if (dueInp) dueInp.value = String(t['Due Date'] || '').trim().slice(0, 10);
      if (detInp) detInp.value = String(t['Details'] || '');
      if (evSel) {
        const curEv = String(t['Event Name'] || '').trim();
        const evNames = Array.from(new Set((state.events || []).map((ev) => String(ev['Event Name'] || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
        if (curEv && !evNames.includes(curEv)) evNames.unshift(curEv);
        evSel.innerHTML = '<option value="">No event link</option>' + evNames.map((n) => `<option value="${escapeHtml(n)}" ${n === curEv ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('');
      }
      if (sub) {
        sub.textContent = ctx.groupId
          ? `Group task — changes update all ${ctx.rows.length} crew members while keeping everyone's completion status.`
          : `Editing task for ${t['Assigned To Name'] || t['Assigned To Email'] || 'assignee'}.`;
      }
      document.getElementById('edit-task-modal')?.classList.remove('hidden');
      titleInp?.focus();
    }
    function closeEditTaskModal() {
      editTaskCtx = null;
      document.getElementById('edit-task-modal')?.classList.add('hidden');
    }
    // Delegated listeners so Close/Cancel/Backdrop/Save ALWAYS work regardless of DOM order
    document.addEventListener('click', (e) => {
      if (e.target && (e.target.closest('#btn-close-edit-task') || e.target.closest('#btn-cancel-edit-task') || e.target.id === 'edit-task-modal')) {
        closeEditTaskModal();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && editTaskCtx) closeEditTaskModal();
    });
    document.addEventListener('submit', async (e) => {
      if (!e.target || e.target.id !== 'edit-task-form') return;
      e.preventDefault();
      if (!editTaskCtx) return;
      const ctx = editTaskCtx;
      const title = (document.getElementById('edit-task-title')?.value || '').trim();
      if (!title) { showToast('Task title is required.', true); return; }
      const dueDate = (document.getElementById('edit-task-due')?.value || '').trim();
      const eventName = (document.getElementById('edit-task-event')?.value || '').trim();
      const details = (document.getElementById('edit-task-details')?.value || '').trim();
      const targetGrp = String(ctx.groupId || '').trim();
      const targetTid = String(ctx.taskId || '').trim();
      const prevTasks = (state.tasks || []).map((r) => Object.assign({}, r));
      const matchedRows = [];
      let updatedLocal = 0;
      (state.tasks || []).forEach((r, idx) => {
        const rowTid = String(r['Task ID'] || '').trim();
        const rowGrp = String(r['Group ID'] || '').trim();
        const isMatch = targetGrp ? (rowGrp === targetGrp) : (targetTid && rowTid === targetTid);
        if (isMatch) {
          r['Title'] = title;
          r['Due Date'] = dueDate;
          r['Event Name'] = eventName;
          r['Details'] = details;
          matchedRows.push({ row: r, idx });
          updatedLocal++;
        }
      });
      if (!updatedLocal) {
        showToast('Could not locate that task in local list.', true);
        return;
      }
      // Instant optimistic UI update + save
      saveState();
      closeEditTaskModal();
      renderExecTasks();
      // Mirror immediately to Firestore when Live Mode is ON
      const fbLive = Boolean(window.magbDb && typeof window.magbFbIsLive === 'function' && window.magbFbIsLive());
      if (fbLive) {
        const nowIso = new Date().toISOString();
        matchedRows.forEach(({ row, idx }) => {
          const docId = (typeof fbSafeDocId === 'function')
            ? fbSafeDocId(row, 'tasks', idx)
            : String(row['Task ID'] || '').trim().replace(/[\/\s]+/g, '_');
          if (!docId) return;
          window.magbDb.collection('tasks').doc(docId).set({
            Title: title,
            Details: details,
            'Due Date': dueDate,
            'Event Name': eventName,
            _updatedAt: nowIso
          }, { merge: true }).catch((fbErr) => console.warn('FB updateTaskDetails mirror:', fbErr));
        });
      }
      showToast(targetGrp ? `Updated group task (${updatedLocal} rows)!` : 'Task updated!');
      // Persist to Google Sheet backup in background (no blocking 5s re-sync)
      try {
        const res = await postSheetAction({
          action: 'updateTaskDetails',
          taskId: targetTid,
          groupId: targetGrp,
          title,
          dueDate,
          eventName,
          details
        });
        if (res && (res.status === 'error' || res.ok === false)) {
          if (!fbLive) {
            state.tasks = prevTasks;
            saveState();
            renderExecTasks();
          }
          showToast(res.message || res.error || 'Sheet backup could not update task.', true);
        } else if (res && res.status !== 'ok') {
          console.warn('updateTaskDetails Sheet response:', res);
          if (!fbLive) {
            showToast('Updated locally — deploy latest Code_Exec.gs to save edits to the Sheet.', true);
          }
        }
      } catch (err) {
        console.warn('updateTaskDetails error:', err);
        if (!fbLive) {
          state.tasks = prevTasks;
          saveState();
          renderExecTasks();
          showToast('Could not update task on Google Sheet.', true);
        }
      }
    });



    // === EVENT PHOTO GALLERY & SHARED DRIVE UPLOADER ===
    let _epState = { eventName: '', eventDate: '', photos: [], folderUrl: 'https://drive.google.com/drive/folders/0AHUGJKkScZgBUk9PVA', idx: 0 };

    function resizeEventPhotoFile(file, maxDim = 1920, quality = 0.82) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const img = new Image();
          img.onerror = reject;
          img.onload = () => {
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
              else { w = Math.round((w * maxDim) / h); h = maxDim; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function renderEventPhotosGrid() {
      const grid = document.getElementById('event-photos-grid');
      const link = document.getElementById('link-event-photos-drive');
      const sub = document.getElementById('event-photos-subtitle');
      if (link && _epState.folderUrl) link.href = _epState.folderUrl;
      if (sub) {
        sub.textContent = _epState.photos.length
          ? `${_epState.photos.length} photo${_epState.photos.length === 1 ? '' : 's'} in Google Drive • Click any shot to enlarge`
          : 'No photos in this event folder yet — upload shots above or drop DSLR files directly into Drive.';
      }
      if (!grid) return;
      if (!_epState.photos.length) {
        grid.innerHTML = '<div class="col-span-full bg-slate-950 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">📸 All quiet in this album! Click <strong>⬆️ Upload Photos</strong> above to auto-create this show\'s folder in your Event Photos Shared Drive.</div>';
        return;
      }
      grid.innerHTML = _epState.photos.map((p, i) => `
        <button type="button" data-photo-idx="${i}" class="group relative aspect-square bg-slate-950 border border-slate-800 hover:border-lime-400 rounded-xl overflow-hidden text-left cursor-pointer">
          <img src="${escapeHtml(p.thumbUrl)}" alt="${escapeHtml(p.name)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
          <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2 py-1.5">
            <p class="text-[10px] text-slate-200 truncate">${escapeHtml(p.uploader || p.name)}</p>
          </div>
        </button>
      `).join('');
      grid.querySelectorAll('[data-photo-idx]').forEach((btn) => {
        btn.addEventListener('click', () => openEventPhotoLightbox(Number(btn.dataset.photoIdx)));
      });
    }

    function openEventPhotoLightbox(idx) {
      if (!_epState.photos.length) return;
      _epState.idx = ((idx % _epState.photos.length) + _epState.photos.length) % _epState.photos.length;
      const p = _epState.photos[_epState.idx];
      document.getElementById('lightbox-img').src = p.fullUrl || p.thumbUrl;
      document.getElementById('lightbox-photo-name').textContent = p.name || 'Event Photo';
      document.getElementById('lightbox-photo-meta').textContent = `${p.uploader ? p.uploader + ' • ' : ''}${p.created ? p.created.slice(0, 10) : ''} (${_epState.idx + 1} of ${_epState.photos.length})`;
      document.getElementById('lightbox-open-drive').href = p.viewUrl || _epState.folderUrl;
      const delBtn = document.getElementById('btn-lightbox-delete');
      if (delBtn) delBtn.classList.remove('hidden');
      document.getElementById('event-photo-lightbox')?.classList.remove('hidden');
    }

    async function loadEventPhotosList() {
      const grid = document.getElementById('event-photos-grid');
      const status = document.getElementById('event-photos-status');
      if (grid) grid.innerHTML = '<div class="col-span-full py-10 text-center text-xs text-slate-400">Scanning Event Photos Shared Drive...</div>';
      if (status) status.textContent = '';
      try {
        const res = await postSheetAction({ action: 'listEventPhotos', eventName: _epState.eventName, eventDate: _epState.eventDate });
        if (res && res.ok) {
          _epState.photos = Array.isArray(res.photos) ? res.photos : [];
          if (res.folderUrl) _epState.folderUrl = res.folderUrl;
          renderEventPhotosGrid();
        } else {
          if (grid) grid.innerHTML = '<div class="col-span-full py-8 text-center text-xs text-amber-300">Could not scan Drive right now. Make sure the latest Code_Exec.gs is deployed.</div>';
        }
      } catch (err) {
        if (grid) grid.innerHTML = '<div class="col-span-full py-8 text-center text-xs text-red-300">Failed to reach Event Photos folder.</div>';
      }
    }

    function openEventPhotosModal(eventName, eventDate) {
      _epState = { eventName: String(eventName || 'Event'), eventDate: String(eventDate || ''), photos: [], folderUrl: 'https://drive.google.com/drive/folders/0AHUGJKkScZgBUk9PVA', idx: 0 };
      const titleEl = document.getElementById('event-photos-title');
      if (titleEl) titleEl.textContent = `📸 ${_epState.eventName}${_epState.eventDate ? ' (' + _epState.eventDate + ')' : ''}`;
      document.getElementById('event-photos-modal')?.classList.remove('hidden');
      loadEventPhotosList();
    }

    document.getElementById('btn-close-event-photos')?.addEventListener('click', () => document.getElementById('event-photos-modal')?.classList.add('hidden'));
    document.getElementById('event-photos-modal')?.addEventListener('click', (e) => { if (e.target.id === 'event-photos-modal') e.target.classList.add('hidden'); });
    document.getElementById('btn-refresh-event-photos')?.addEventListener('click', loadEventPhotosList);
    document.getElementById('btn-sync-photo-folders')?.addEventListener('click', async () => {
      const btn = document.getElementById('btn-sync-photo-folders');
      const status = document.getElementById('event-photos-status');
      if (btn) btn.disabled = true;
      if (status) status.textContent = 'Creating/verifying all 2026 event folders in Drive...';
      try {
        const res = await postSheetAction({ action: 'syncEventPhotoFolders', year: '2026' });
        if (res && res.ok) {
          if (status) status.textContent = `✅ ${res.count} event folders ready in 2026!`;
          showToast(`Synced ${res.count} event folders in Event Photos / 2026!`, 'success');
          loadEventPhotosList();
        } else {
          if (status) status.textContent = 'Folder sync failed — check Code_Exec.gs deployment.';
        }
      } catch (err) {
        if (status) status.textContent = 'Folder sync failed.';
      } finally {
        if (btn) btn.disabled = false;
      }
    });
    document.getElementById('btn-lightbox-close')?.addEventListener('click', () => document.getElementById('event-photo-lightbox')?.classList.add('hidden'));
    document.getElementById('btn-lightbox-prev')?.addEventListener('click', () => openEventPhotoLightbox(_epState.idx - 1));
    document.getElementById('btn-lightbox-next')?.addEventListener('click', () => openEventPhotoLightbox(_epState.idx + 1));
    document.getElementById('btn-lightbox-delete')?.addEventListener('click', () => {
      const p = _epState.photos[_epState.idx];
      if (!p) return;
      requestConfirm({
        title: 'Remove Event Photo?',
        message: `Move "${p.name}" to the Google Drive trash?`,
        confirmLabel: 'Move to Trash',
        onConfirm: async () => {
          const res = await postSheetAction({ action: 'deleteEventPhoto', fileId: p.id });
          if (res && res.ok) {
            _epState.photos.splice(_epState.idx, 1);
            document.getElementById('event-photo-lightbox')?.classList.add('hidden');
            renderEventPhotosGrid();
            showToast('Photo moved to Drive trash.', 'success');
          } else {
            showToast('Could not delete photo.', 'error');
          }
        }
      });
    });

    document.getElementById('event-photos-file-input')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 10);
      e.target.value = '';
      if (!files.length) return;
      const status = document.getElementById('event-photos-status');
      const uploader = (typeof getSignedInExecDisplayName === 'function' ? getSignedInExecDisplayName() : '') || (typeof authProfile !== 'undefined' && authProfile?.name) || 'Command Staff';
      let uploaded = 0;
      for (let i = 0; i < files.length; i++) {
        if (status) status.textContent = `Uploading ${i + 1} of ${files.length}...`;
        try {
          const dataUrl = await resizeEventPhotoFile(files[i], 1920, 0.82);
          const res = await postSheetAction({
            action: 'uploadEventPhoto',
            eventName: _epState.eventName,
            eventDate: _epState.eventDate,
            dataUrl,
            uploader,
            fileName: files[i].name
          });
          if (res && res.ok && res.photo) {
            uploaded++;
            if (res.folderUrl) _epState.folderUrl = res.folderUrl;
            _epState.photos.unshift(res.photo);
            renderEventPhotosGrid();
          }
        } catch (err) {
          console.warn('Photo upload failed:', err);
        }
      }
      if (status) status.textContent = uploaded ? `✅ Uploaded ${uploaded} photo${uploaded === 1 ? '' : 's'}!` : 'Upload failed — check connection.';
      if (uploaded) showToast(`Uploaded ${uploaded} photo${uploaded === 1 ? '' : 's'} to Event Photos Drive!`, 'success');
    });

