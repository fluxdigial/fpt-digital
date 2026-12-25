    function approvalStyle(status) {
      if (status === 'Đã duyệt') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      if (status === 'Yêu cầu sửa') return 'bg-rose-50 text-rose-700 border-rose-200';
      if (status === 'Lên ý tưởng') return 'bg-sky-50 text-sky-700 border-sky-200';
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }

    function fmtVnd(n) {
      return Number(n || 0).toLocaleString('vi-VN') + 'đ';
    }

    function isAdsIdea(item) {
      return item && (item.approval === 'Lên ý tưởng' || item.status === 'Lên ý tưởng');
    }

    function getAdsSelectionKey(level = state.adsLevel) {
      if (level === 'campaigns') return 'selectedCampaignIds';
      if (level === 'adsets') return 'selectedAdsetIds';
      return 'selectedAdIds';
    }

    function getSelectedIds(level = state.adsLevel) {
      const key = getAdsSelectionKey(level);
      if (!Array.isArray(state[key])) state[key] = [];
      return state[key];
    }

    function pruneAdsSelections() {
      const cmpIds = new Set(state.campaigns.map(c => c.id));
      state.selectedCampaignIds = getSelectedIds('campaigns').filter(id => cmpIds.has(id));

      const validAsIds = new Set(
        state.adsets
          .filter(s => !state.selectedCampaignIds.length || state.selectedCampaignIds.includes(s.campaignId))
          .map(s => s.id)
      );
      state.selectedAdsetIds = getSelectedIds('adsets').filter(id => validAsIds.has(id));

      const validAdIds = new Set(
        state.ads
          .filter(ad => {
            if (state.selectedAdsetIds.length) return state.selectedAdsetIds.includes(ad.adsetId);
            if (state.selectedCampaignIds.length) return state.selectedCampaignIds.includes(ad.campaignId);
            return true;
          })
          .map(ad => ad.id)
      );
      state.selectedAdIds = getSelectedIds('ads').filter(id => validAdIds.has(id));
    }

    function getCascadeAdsets() {
      const selCmp = getSelectedIds('campaigns');
      return selCmp.length ? state.adsets.filter(s => selCmp.includes(s.campaignId)) : state.adsets;
    }

    function getCascadeAds() {
      const selAs = getSelectedIds('adsets');
      const selCmp = getSelectedIds('campaigns');
      if (selAs.length) return state.ads.filter(ad => selAs.includes(ad.adsetId));
      if (selCmp.length) return state.ads.filter(ad => selCmp.includes(ad.campaignId));
      return state.ads;
    }

    function getCurrentAdsRows() {
      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const apprFilter = document.getElementById('adsApprovalFilter').value;
      const matchAppr = item => {
        if (apprFilter === 'all') return true;
        if (apprFilter === 'Lên ý tưởng') return isAdsIdea(item);
        return item.approval === apprFilter;
      };

      if (state.adsLevel === 'campaigns') {
        return state.campaigns.filter(c =>
          matchAppr(c) &&
          (!q || c.name.toLowerCase().includes(q) || (c.channel || '').toLowerCase().includes(q))
        );
      }
      if (state.adsLevel === 'adsets') {
        return getCascadeAdsets().filter(s =>
          matchAppr(s) &&
          (!q || s.name.toLowerCase().includes(q) || (s.location || '').toLowerCase().includes(q))
        );
      }
      return getCascadeAds().filter(ad =>
        matchAppr(ad) &&
        (!q || ad.name.toLowerCase().includes(q) || (ad.copy || '').toLowerCase().includes(q))
      );
    }

    function makeUniqueAdsId(prefix) {
      return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    }

    function getAdsItemReportDate(level, item) {
      if (item?.createdAt) return String(item.createdAt).slice(0, 10);
      if (item?.startDate) return String(item.startDate).slice(0, 10);
      if (level === 'adsets' && item?.campaignId) {
        const cmp = state.campaigns.find(c => c.id === item.campaignId);
        if (cmp) return String(cmp.createdAt || cmp.startDate || '').slice(0, 10);
      }
      if (level === 'ads') {
        const as = item?.adsetId ? state.adsets.find(s => s.id === item.adsetId) : null;
        if (as?.createdAt) return String(as.createdAt).slice(0, 10);
        const cmpId = item?.campaignId || as?.campaignId;
        const cmp = cmpId ? state.campaigns.find(c => c.id === cmpId) : null;
        if (cmp) return String(cmp.createdAt || cmp.startDate || '').slice(0, 10);
      }
      return '';
    }

    function setAdsLevel(level, campaignId = null, adsetId = null) {
      state.adsLevel = level;
      if (campaignId !== null) {
        state.selectedCampaignIds = [campaignId];
        state.selectedCampaignId = campaignId;
        if (adsetId === null) {
          state.selectedAdsetIds = [];
          state.selectedAdsetId = null;
        }
      }
      if (adsetId !== null) {
        state.selectedAdsetIds = [adsetId];
        state.selectedAdsetId = adsetId;
      }
      pruneAdsSelections();
      renderAdsView();
    }

    function toggleSelectAdsItem(level, id, checked) {
      const key = getAdsSelectionKey(level);
      const set = new Set(getSelectedIds(level));
      if (checked) set.add(id);
      else set.delete(id);
      state[key] = [...set];
      pruneAdsSelections();
      renderAdsView();
    }

    function toggleSelectAllAdsVisible(checked) {
      const rows = getCurrentAdsRows();
      const key = getAdsSelectionKey(state.adsLevel);
      const set = new Set(getSelectedIds(state.adsLevel));
      rows.forEach(r => {
        if (checked) set.add(r.id);
        else set.delete(r.id);
      });
      state[key] = [...set];
      pruneAdsSelections();
      renderAdsView();
    }

    function clearAdsSelection(level = 'all') {
      if (level === 'all' || level === 'campaigns') {
        state.selectedCampaignIds = [];
        state.selectedCampaignId = null;
      }
      if (level === 'all' || level === 'adsets' || level === 'campaigns') {
        state.selectedAdsetIds = [];
        state.selectedAdsetId = null;
      }
      if (level === 'all' || level === 'ads' || level === 'adsets' || level === 'campaigns') {
        state.selectedAdIds = [];
      }
      renderAdsView();
    }

    function removeAdsSelectionId(level, id) {
      toggleSelectAdsItem(level, id, false);
    }

    function drillIntoCampaign(id) {
      state.selectedCampaignIds = [id];
      state.selectedCampaignId = id;
      state.selectedAdsetIds = [];
      state.selectedAdsetId = null;
      state.selectedAdIds = [];
      state.adsLevel = 'adsets';
      renderAdsView();
    }

    function drillIntoAdset(campaignId, adsetId) {
      if (campaignId && !state.selectedCampaignIds.includes(campaignId)) {
        state.selectedCampaignIds = [campaignId];
        state.selectedCampaignId = campaignId;
      }
      state.selectedAdsetIds = [adsetId];
      state.selectedAdsetId = adsetId;
      state.selectedAdIds = [];
      state.adsLevel = 'ads';
      renderAdsView();
    }

    function toggleAdsRunStatus(level, id) {
      if (!allow('ads.edit')) return;
      const item = state[level].find(x => x.id === id);
      if (!item) return;
      item.status = item.status === 'Đang chạy' ? 'Tạm dừng' : 'Đang chạy';
      persistState();
      renderAdsView();
      updateBadges();
      showToast(`${item.status}: ${item.name}`);
    }

    function duplicateSingleRecord(level, id, options = { render: true }) {
      if (!allow('ads.edit')) return null;
      const today = new Date().toISOString().slice(0, 10);
      const cloneBase = src => ({
        ...JSON.parse(JSON.stringify(src)),
        name: `${src.name} (Bản sao)`,
        status: 'Lên ý tưởng',
        approval: 'Lên ý tưởng',
        createdAt: today
      });

      let newId = null;
      if (level === 'campaigns') {
        const src = state.campaigns.find(x => x.id === id);
        if (!src) return null;
        newId = makeUniqueAdsId('cmp');
        const newCmp = { ...cloneBase(src), id: newId, spend: 0, reach: 0, results: 0 };
        state.campaigns.unshift(newCmp);

        const childAs = state.adsets.filter(s => s.campaignId === src.id);
        const asIdMap = new Map();
        childAs.forEach(s => {
          const newAsId = makeUniqueAdsId('as');
          asIdMap.set(s.id, newAsId);
          state.adsets.unshift({
            ...cloneBase(s),
            id: newAsId,
            campaignId: newId,
            name: s.name,
            spend: 0,
            reach: 0,
            results: 0
          });
        });

        const childAds = state.ads.filter(ad => ad.campaignId === src.id || asIdMap.has(ad.adsetId));
        childAds.forEach(ad => {
          state.ads.unshift({
            ...cloneBase(ad),
            id: makeUniqueAdsId('ad'),
            campaignId: newId,
            adsetId: asIdMap.get(ad.adsetId) || ad.adsetId,
            name: ad.name,
            comments: []
          });
        });
      } else if (level === 'adsets') {
        const src = state.adsets.find(x => x.id === id);
        if (!src) return null;
        newId = makeUniqueAdsId('as');
        state.adsets.unshift({ ...cloneBase(src), id: newId, spend: 0, reach: 0, results: 0 });

        const childAds = state.ads.filter(ad => ad.adsetId === src.id);
        childAds.forEach(ad => {
          state.ads.unshift({
            ...cloneBase(ad),
            id: makeUniqueAdsId('ad'),
            adsetId: newId,
            campaignId: src.campaignId,
            name: ad.name,
            comments: []
          });
        });
      } else {
        const src = state.ads.find(x => x.id === id);
        if (!src) return null;
        newId = makeUniqueAdsId('ad');
        state.ads.unshift({ ...cloneBase(src), id: newId, comments: [] });
      }

      if (options.render) {
        state[getAdsSelectionKey(level)] = [newId];
        pruneAdsSelections();
        persistState();
        renderAdsView();
        updateBadges();
        showToast('Đã nhân bản (trạng thái: Lên ý tưởng)');
      }
      return newId;
    }

    function duplicateSelectedAdsItems() {
      if (!allow('ads.edit')) return;
      const level = state.adsLevel;
      const ids = [...getSelectedIds(level)];
      if (!ids.length) return showToast('Vui lòng tick chọn ít nhất 1 mục để nhân bản');
      const created = [];
      for (const id of ids) {
        const nid = duplicateSingleRecord(level, id, { render: false });
        if (nid) created.push(nid);
      }
      if (!created.length) return;
      state[getAdsSelectionKey(level)] = created;
      pruneAdsSelections();
      persistState();
      renderAdsView();
      updateBadges();
      showToast(`Đã nhân bản ${created.length} mục (kèm cấp con nếu có)`);
    }

    function editSelectedAdsItem() {
      const ids = getSelectedIds(state.adsLevel);
      if (ids.length !== 1) return showToast('Chọn đúng 1 mục để chỉnh sửa');
      openAdsConfigDrawer(state.adsLevel, ids[0]);
    }

    function bulkSetApproval(approval) {
      if (!allow('ads.approve')) return;
      const level = state.adsLevel;
      const ids = getSelectedIds(level);
      if (!ids.length) return;
      const set = new Set(ids);
      let count = 0;
      state[level].forEach(item => {
        if (!set.has(item.id)) return;
        item.approval = approval;
        if (approval === 'Đã duyệt') item.status = 'Đang chạy';
        else if (approval === 'Yêu cầu sửa') item.status = 'Cần sửa';
        else if (approval === 'Chờ duyệt') item.status = 'Chờ duyệt';
        else if (approval === 'Lên ý tưởng') item.status = 'Lên ý tưởng';
        count++;
      });
      if (!count) return;
      persistState();
      renderAdsView();
      updateBadges();
      showToast(`Đã cập nhật ${count} mục: ${approval}`);
    }

    function deleteSelectedAdsItems() {
      if (!allow('ads.delete')) return;
      const level = state.adsLevel;
      const ids = [...getSelectedIds(level)];
      if (!ids.length) return;
      const labelMap = { campaigns: 'chiến dịch', adsets: 'nhóm quảng cáo', ads: 'quảng cáo' };
      const extra = level === 'campaigns' ? ' (và toàn bộ nhóm / quảng cáo thuộc các chiến dịch này)' : level === 'adsets' ? ' (và toàn bộ quảng cáo thuộc các nhóm này)' : '';
      if (!confirm(`Xóa ${ids.length} ${labelMap[level]}${extra}?`)) return;
      const set = new Set(ids);
      if (level === 'campaigns') {
        state.campaigns = state.campaigns.filter(c => !set.has(c.id));
        const removedAs = new Set(state.adsets.filter(s => set.has(s.campaignId)).map(s => s.id));
        state.adsets = state.adsets.filter(s => !set.has(s.campaignId));
        state.ads = state.ads.filter(ad => !set.has(ad.campaignId) && !removedAs.has(ad.adsetId));
      } else if (level === 'adsets') {
        state.adsets = state.adsets.filter(s => !set.has(s.id));
        state.ads = state.ads.filter(ad => !set.has(ad.adsetId));
      } else {
        state.ads = state.ads.filter(ad => !set.has(ad.id));
      }
      pruneAdsSelections();
      persistState();
      renderAdsView();
      updateBadges();
      showToast(`Đã xóa ${ids.length} ${labelMap[level]}`);
    }

    function renderAdsView() {
      pruneAdsSelections();

      const notice = document.getElementById('roleNotice');
      const isMgr = can('ads.approve');
      notice.className = isMgr
        ? 'rounded-xl px-3.5 py-2 border text-xs flex flex-wrap items-center justify-between gap-2 bg-blue-50 border-blue-200 text-blue-900'
        : 'rounded-xl px-3.5 py-2 border text-xs flex flex-wrap items-center justify-between gap-2 bg-slate-100 border-slate-200 text-slate-700';
      notice.innerHTML = `<span><strong>${ROLE_NAMES[state.role]}:</strong> ${isMgr ? 'tick chọn để lọc cấp con, nhân bản, duyệt hoặc chỉnh sửa hàng loạt.' : can('ads.edit') ? 'tick chọn để lọc cấp con, nhân bản, tạo ý tưởng và gửi duyệt.' : 'được xem và nhận xét.'}</span><span class="text-[11px] opacity-80">Mẹo: Tick Chiến dịch → tab Nhóm tự lọc theo chiến dịch đó.</span>`;

      const allItems = [...state.campaigns, ...state.adsets, ...state.ads];
      const ideaCount = allItems.filter(isAdsIdea).length;
      const pendingCount = allItems.filter(x => x.approval === 'Chờ duyệt').length;
      const approvedCount = allItems.filter(x => x.approval === 'Đã duyệt').length;

      document.getElementById('adsKpiStrip').innerHTML = `
        <div class="bg-white rounded-xl border border-slate-200 px-3 py-2.5">
          <div class="text-[10px] font-bold uppercase text-slate-400">Chiến dịch</div>
          <div class="text-lg font-extrabold text-slate-900 tabular-nums">${state.campaigns.length}</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 px-3 py-2.5">
          <div class="text-[10px] font-bold uppercase text-slate-400">Nhóm quảng cáo</div>
          <div class="text-lg font-extrabold text-slate-900 tabular-nums">${state.adsets.length}</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 px-3 py-2.5">
          <div class="text-[10px] font-bold uppercase text-slate-400">Quảng cáo</div>
          <div class="text-lg font-extrabold text-slate-900 tabular-nums">${state.ads.length}</div>
        </div>
        <div class="bg-white rounded-xl border border-sky-200 bg-sky-50/40 px-3 py-2.5">
          <div class="text-[10px] font-bold uppercase text-sky-700">Lên ý tưởng</div>
          <div class="text-lg font-extrabold text-sky-700 tabular-nums">${ideaCount}</div>
        </div>
        <div class="bg-white rounded-xl border border-amber-200 bg-amber-50/40 px-3 py-2.5">
          <div class="text-[10px] font-bold uppercase text-amber-700">Chờ duyệt</div>
          <div class="text-lg font-extrabold text-amber-700 tabular-nums">${pendingCount}</div>
        </div>
        <div class="bg-white rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2.5">
          <div class="text-[10px] font-bold uppercase text-emerald-700">Đã duyệt</div>
          <div class="text-lg font-extrabold text-emerald-700 tabular-nums">${approvedCount}</div>
        </div>
      `;

      const cascadeAdsets = getCascadeAdsets();
      const cascadeAds = getCascadeAds();
      const selCmp = getSelectedIds('campaigns');
      const selAs = getSelectedIds('adsets');
      const selAds = getSelectedIds('ads');

      const tabConfigs = [
        { lvl: 'campaigns', count: state.campaigns.length, sel: selCmp.length, badgeId: 'selBadgeCampaigns' },
        { lvl: 'adsets', count: cascadeAdsets.length, sel: selAs.length, badgeId: 'selBadgeAdsets' },
        { lvl: 'ads', count: cascadeAds.length, sel: selAds.length, badgeId: 'selBadgeAds' }
      ];
      tabConfigs.forEach(t => {
        const el = document.getElementById('adsTab-' + t.lvl);
        const active = state.adsLevel === t.lvl;
        el.className = active
          ? 'px-3.5 py-2.5 rounded-t-lg text-xs font-bold border-b-2 border-fpt-blue bg-white text-fpt-blue flex items-center gap-2 transition-colors'
          : 'px-3.5 py-2.5 rounded-t-lg text-xs font-semibold border-b-2 border-transparent text-slate-600 hover:text-slate-900 flex items-center gap-2 transition-colors';
        el.setAttribute('aria-selected', String(active));
        const badge = document.getElementById(t.badgeId);
        if (badge) {
          badge.textContent = t.sel ? `${t.sel} chọn` : '';
          badge.classList.toggle('hidden', !t.sel);
        }
      });

      document.getElementById('cntCampaigns').textContent = state.campaigns.length;
      document.getElementById('cntAdsets').textContent = selCmp.length ? `${cascadeAdsets.length}/${state.adsets.length}` : state.adsets.length;
      document.getElementById('cntAds').textContent = (selCmp.length || selAs.length) ? `${cascadeAds.length}/${state.ads.length}` : state.ads.length;

      // Breadcrumb summary
      const bc = [];
      if (selCmp.length) bc.push(`Lọc <strong>${selCmp.length}</strong> chiến dịch`);
      if (selAs.length) bc.push(`<strong>${selAs.length}</strong> nhóm`);
      document.getElementById('adsBreadcrumb').innerHTML = bc.length
        ? `<span class="text-fpt-blue">${bc.join(' → ')}</span><button type="button" onclick="clearAdsSelection('all')" class="ml-1 px-1.5 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-[10px]">Bỏ lọc</button>`
        : `<span>Chưa áp dụng lọc chọn</span>`;

      // Active filter chips bar
      const chipsWrap = document.getElementById('adsFilterChips');
      const chips = [];
      selCmp.forEach(id => {
        const c = state.campaigns.find(x => x.id === id);
        if (c) chips.push(`<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-blue-200 text-fpt-blue font-semibold">CD: <span class="max-w-[180px] truncate">${escapeHtml(c.name)}</span><button type="button" onclick="removeAdsSelectionId('campaigns', '${escapeHtml(id)}')" class="ml-0.5 text-slate-400 hover:text-rose-600 font-bold" title="Bỏ chọn">&times;</button></span>`);
      });
      selAs.forEach(id => {
        const s = state.adsets.find(x => x.id === id);
        if (s) chips.push(`<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-700 font-semibold">Nhóm: <span class="max-w-[180px] truncate">${escapeHtml(s.name)}</span><button type="button" onclick="removeAdsSelectionId('adsets', '${escapeHtml(id)}')" class="ml-0.5 text-slate-400 hover:text-rose-600 font-bold" title="Bỏ chọn">&times;</button></span>`);
      });
      if (chips.length) {
        chipsWrap.innerHTML = `<span class="font-bold text-slate-500 mr-1">Đang lọc:</span>${chips.join('')}<button type="button" onclick="clearAdsSelection('all')" class="ml-auto text-fpt-blue font-bold hover:underline">Xóa tất cả</button>`;
        chipsWrap.classList.remove('hidden');
      } else {
        chipsWrap.classList.add('hidden');
      }

      // Action bar states
      const activeSelIds = getSelectedIds(state.adsLevel);
      const hasSel = activeSelIds.length > 0;
      const setDis = (id, off) => { const el = document.getElementById(id); if (el) el.disabled = off; };
      setDis('adsBulkDuplicateBtn', !hasSel);
      setDis('adsBulkEditBtn', activeSelIds.length !== 1);
      setDis('adsBulkApproveBtn', !hasSel);
      setDis('adsBulkReviewBtn', !hasSel);
      setDis('adsBulkFixBtn', !hasSel);
      setDis('adsBulkDeleteBtn', !hasSel);

      const levelLabels = { campaigns: 'chiến dịch', adsets: 'nhóm', ads: 'quảng cáo' };
      document.getElementById('adsSelectionStatus').innerHTML = hasSel
        ? `<span class="font-bold text-fpt-blue">Đã chọn ${activeSelIds.length} ${levelLabels[state.adsLevel]}</span><button type="button" onclick="clearAdsSelection('${state.adsLevel}')" class="text-slate-500 hover:text-slate-800 underline">Bỏ chọn</button>`
        : `<span>Tick checkbox để chọn &amp; lọc cấp con</span>`;

      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const apprFilter = document.getElementById('adsApprovalFilter').value;
      const rows = getCurrentAdsRows();
      const allVisibleSelected = rows.length > 0 && rows.every(r => activeSelIds.includes(r.id));
      const masterCb = `<input type="checkbox" ${allVisibleSelected ? 'checked' : ''} onchange="toggleSelectAllAdsVisible(this.checked)" aria-label="Chọn tất cả" class="w-4 h-4 rounded border-slate-300 text-fpt-blue cursor-pointer" />`;

      const renderSwitch = (level, item) => {
        const on = item.status === 'Đang chạy';
        const dis = !can('ads.edit');
        return `
          <button type="button" ${dis ? 'disabled' : ''} onclick="toggleAdsRunStatus('${level}', '${escapeHtml(item.id)}')" title="${on ? 'Đang chạy — bấm để tạm dừng' : escapeHtml(item.status) + ' — bấm để bật chạy'}" class="relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors ${on ? 'bg-fpt-blue' : 'bg-slate-300'} ${dis ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}">
            <span class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${on ? 'translate-x-4' : 'translate-x-0'}"></span>
          </button>
        `;
      };

      const thead = document.getElementById('adsTableHead');
      const tbody = document.getElementById('adsTableBody');
      const empty = document.getElementById('adsEmpty');
      empty.classList.toggle('hidden', rows.length > 0);
      const sig = [state.adsLevel, q, apprFilter, selCmp.join(','), selAs.join(',')].join('|');

      if (state.adsLevel === 'campaigns') {
        thead.innerHTML = `
          <tr>
            <th class="py-2.5 pl-3 pr-1 w-9">${masterCb}</th>
            <th class="py-2.5 px-2 w-14 text-center">Bật/Tắt</th>
            <th class="py-2.5 px-2.5">Chiến dịch &amp; Kênh</th>
            <th class="py-2.5 px-2">Trạng thái duyệt</th>
            <th class="py-2.5 px-2">Ngân sách / Mục tiêu</th>
            <th class="py-2.5 px-2">Cấu trúc con</th>
            <th class="py-2.5 px-2">Ngày tạo / Lịch</th>
            <th class="py-2.5 px-3 text-right">Thao tác</th>
          </tr>
        `;
        tbody.innerHTML = paginate('ads', rows, 'adsPager', sig).map(c => {
          const checked = selCmp.includes(c.id);
          const asCount = state.adsets.filter(s => s.campaignId === c.id).length;
          const adCount = state.ads.filter(a => a.campaignId === c.id).length;
          const rDate = getAdsItemReportDate('campaigns', c);
          return `
            <tr class="${checked ? 'bg-blue-50/70' : 'hover:bg-slate-50/90'} transition-colors">
              <td class="py-2.5 pl-3 pr-1 align-top">
                <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleSelectAdsItem('campaigns', '${escapeHtml(c.id)}', this.checked)" aria-label="Chọn chiến dịch ${escapeHtml(c.name)}" class="w-4 h-4 rounded border-slate-300 text-fpt-blue cursor-pointer mt-0.5" />
              </td>
              <td class="py-2.5 px-2 align-top text-center">${renderSwitch('campaigns', c)}</td>
              <td class="py-2.5 px-2.5 align-top">
                <button type="button" onclick="drillIntoCampaign('${escapeHtml(c.id)}')" class="font-bold text-slate-900 hover:text-fpt-blue text-left block">${escapeHtml(c.name)}</button>
                <div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(c.channel)} · <span class="text-slate-600">${escapeHtml(c.status)}</span></div>
              </td>
              <td class="py-2.5 px-2 align-top whitespace-nowrap">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${approvalStyle(c.approval)}">${escapeHtml(c.approval)}</span>
              </td>
              <td class="py-2.5 px-2 align-top">
                <div class="font-semibold text-slate-800">${fmtVnd(c.budgetDaily)}/ngày</div>
                <div class="text-[10px] text-slate-500 truncate max-w-[180px]">${escapeHtml(c.objective)}</div>
              </td>
              <td class="py-2.5 px-2 align-top whitespace-nowrap">
                <button type="button" onclick="drillIntoCampaign('${escapeHtml(c.id)}')" class="px-2 py-0.5 rounded bg-blue-50 text-fpt-blue font-bold text-[10px] hover:bg-blue-100">${asCount} nhóm</button>
                <span class="text-[10px] text-slate-500 ml-1">${adCount} ads</span>
              </td>
              <td class="py-2.5 px-2 align-top text-[10px] text-slate-600 whitespace-nowrap tabular-nums">
                <div>Tạo: <strong>${escapeHtml(rDate || '—')}</strong></div>
                <div class="text-slate-400">${escapeHtml(c.startDate || '—')} → ${escapeHtml(c.endDate || '—')}</div>
              </td>
              <td class="py-2.5 px-3 align-top text-right whitespace-nowrap space-x-1">
                ${can('ads.edit') ? `<button type="button" onclick="duplicateSingleRecord('campaigns', '${escapeHtml(c.id)}')" class="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700 hover:border-fpt-blue hover:text-fpt-blue" title="Nhân bản kèm nhóm &amp; quảng cáo">Nhân bản</button>` : ''}
                <button type="button" onclick="openAdsConfigDrawer('campaigns', '${escapeHtml(c.id)}')" class="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold hover:text-fpt-blue">Sửa</button>
                ${isMgr ? `<button type="button" onclick="setLevelApproval('campaigns', '${escapeHtml(c.id)}', 'Đã duyệt')" class="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold">Duyệt</button>` : ''}
              </td>
            </tr>
          `;
        }).join('');
      } else if (state.adsLevel === 'adsets') {
        thead.innerHTML = `
          <tr>
            <th class="py-2.5 pl-3 pr-1 w-9">${masterCb}</th>
            <th class="py-2.5 px-2 w-14 text-center">Bật/Tắt</th>
            <th class="py-2.5 px-2.5">Nhóm quảng cáo</th>
            <th class="py-2.5 px-2">Trạng thái duyệt</th>
            <th class="py-2.5 px-2">Tệp &amp; Vị trí</th>
            <th class="py-2.5 px-2">Ngân sách / Ads</th>
            <th class="py-2.5 px-2">Ngày tạo</th>
            <th class="py-2.5 px-3 text-right">Thao tác</th>
          </tr>
        `;
        tbody.innerHTML = paginate('ads', rows, 'adsPager', sig).map(s => {
          const checked = selAs.includes(s.id);
          const cmpName = (state.campaigns.find(c => c.id === s.campaignId) || {}).name || '—';
          const adCount = state.ads.filter(a => a.adsetId === s.id).length;
          const rDate = getAdsItemReportDate('adsets', s);
          return `
            <tr class="${checked ? 'bg-blue-50/70' : 'hover:bg-slate-50/90'} transition-colors">
              <td class="py-2.5 pl-3 pr-1 align-top">
                <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleSelectAdsItem('adsets', '${escapeHtml(s.id)}', this.checked)" aria-label="Chọn nhóm ${escapeHtml(s.name)}" class="w-4 h-4 rounded border-slate-300 text-fpt-blue cursor-pointer mt-0.5" />
              </td>
              <td class="py-2.5 px-2 align-top text-center">${renderSwitch('adsets', s)}</td>
              <td class="py-2.5 px-2.5 align-top">
                <button type="button" onclick="drillIntoAdset('${escapeHtml(s.campaignId)}', '${escapeHtml(s.id)}')" class="font-bold text-slate-900 hover:text-fpt-blue text-left block">${escapeHtml(s.name)}</button>
                <div class="text-[10px] text-slate-400 truncate max-w-[260px]">CD: ${escapeHtml(cmpName)}</div>
              </td>
              <td class="py-2.5 px-2 align-top whitespace-nowrap">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${approvalStyle(s.approval)}">${escapeHtml(s.approval)}</span>
              </td>
              <td class="py-2.5 px-2 align-top">
                <div class="font-semibold text-slate-700">${escapeHtml(s.location)} · ${s.ageMin}-${s.ageMax}t</div>
                <div class="text-[10px] text-slate-500 truncate max-w-[200px]">${escapeHtml(s.placements)}</div>
              </td>
              <td class="py-2.5 px-2 align-top whitespace-nowrap">
                <div class="font-semibold text-slate-800">${fmtVnd(s.budgetDaily)}/ngày</div>
                <button type="button" onclick="drillIntoAdset('${escapeHtml(s.campaignId)}', '${escapeHtml(s.id)}')" class="px-1.5 py-0.5 rounded bg-blue-50 text-fpt-blue font-bold text-[10px] hover:bg-blue-100 mt-0.5">${adCount} quảng cáo</button>
              </td>
              <td class="py-2.5 px-2 align-top text-[10px] text-slate-600 whitespace-nowrap tabular-nums">${escapeHtml(rDate || '—')}</td>
              <td class="py-2.5 px-3 align-top text-right whitespace-nowrap space-x-1">
                ${can('ads.edit') ? `<button type="button" onclick="duplicateSingleRecord('adsets', '${escapeHtml(s.id)}')" class="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700 hover:border-fpt-blue hover:text-fpt-blue" title="Nhân bản kèm quảng cáo">Nhân bản</button>` : ''}
                <button type="button" onclick="openAdsConfigDrawer('adsets', '${escapeHtml(s.id)}')" class="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold hover:text-fpt-blue">Sửa</button>
                ${isMgr ? `<button type="button" onclick="setLevelApproval('adsets', '${escapeHtml(s.id)}', 'Đã duyệt')" class="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold">Duyệt</button>` : ''}
              </td>
            </tr>
          `;
        }).join('');
      } else {
        thead.innerHTML = `
          <tr>
            <th class="py-2.5 pl-3 pr-1 w-9">${masterCb}</th>
            <th class="py-2.5 px-2 w-14 text-center">Bật/Tắt</th>
            <th class="py-2.5 px-2.5">Quảng cáo &amp; Định dạng</th>
            <th class="py-2.5 px-2">Trạng thái duyệt</th>
            <th class="py-2.5 px-2">Post ID / CTA</th>
            <th class="py-2.5 px-2">Thuộc nhóm</th>
            <th class="py-2.5 px-2">Ngày tạo</th>
            <th class="py-2.5 px-3 text-right">Thao tác</th>
          </tr>
        `;
        tbody.innerHTML = paginate('ads', rows, 'adsPager', sig).map(ad => {
          const checked = selAds.includes(ad.id);
          const asObj = state.adsets.find(s => s.id === ad.adsetId);
          const rDate = getAdsItemReportDate('ads', ad);
          return `
            <tr class="${checked ? 'bg-blue-50/70' : 'hover:bg-slate-50/90'} transition-colors">
              <td class="py-2.5 pl-3 pr-1 align-top">
                <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleSelectAdsItem('ads', '${escapeHtml(ad.id)}', this.checked)" aria-label="Chọn quảng cáo ${escapeHtml(ad.name)}" class="w-4 h-4 rounded border-slate-300 text-fpt-blue cursor-pointer mt-0.5" />
              </td>
              <td class="py-2.5 px-2 align-top text-center">${renderSwitch('ads', ad)}</td>
              <td class="py-2.5 px-2.5 align-top">
                <div class="font-bold text-slate-900">${escapeHtml(ad.name)}</div>
                <div class="text-[10px] text-fpt-blue font-semibold">${escapeHtml(ad.channel)} · ${escapeHtml(ad.format)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5 line-clamp-1">${escapeHtml(ad.copy)}</div>
              </td>
              <td class="py-2.5 px-2 align-top whitespace-nowrap">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${approvalStyle(ad.approval)}">${escapeHtml(ad.approval)}</span>
              </td>
              <td class="py-2.5 px-2 align-top">
                <div class="text-[10px] font-mono text-slate-700">ID: ${escapeHtml(ad.postId || '—')}</div>
                <div class="text-[10px] text-slate-500">CTA: <strong>${escapeHtml(ad.cta)}</strong></div>
              </td>
              <td class="py-2.5 px-2 align-top">
                <div class="text-[10px] text-slate-600 truncate max-w-[180px]" title="${escapeHtml(asObj ? asObj.name : '')}">${escapeHtml(asObj ? asObj.name : '—')}</div>
              </td>
              <td class="py-2.5 px-2 align-top text-[10px] text-slate-600 whitespace-nowrap tabular-nums">${escapeHtml(rDate || '—')}</td>
              <td class="py-2.5 px-3 align-top text-right whitespace-nowrap space-x-1">
                ${can('ads.edit') ? `<button type="button" onclick="duplicateSingleRecord('ads', '${escapeHtml(ad.id)}')" class="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700 hover:border-fpt-blue hover:text-fpt-blue">Nhân bản</button>` : ''}
                <button type="button" onclick="openAdsConfigDrawer('ads', '${escapeHtml(ad.id)}')" class="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold hover:text-fpt-blue">Sửa</button>
                <button type="button" onclick="openCommentDrawer('${escapeHtml(ad.id)}')" class="px-2 py-1 rounded bg-blue-50 text-fpt-blue text-[10px] font-semibold">Chat (${(ad.comments || []).length})</button>
                ${isMgr ? `<button type="button" onclick="setLevelApproval('ads', '${escapeHtml(ad.id)}', 'Đã duyệt')" class="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold">Duyệt</button>` : ''}
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    function setLevelApproval(level, id, approval) {
      if (!allow('ads.approve')) return;
      const item = state[level].find(x => x.id === id);
      if (!item) return;
      item.approval = approval;
      if (approval === 'Đã duyệt') item.status = 'Đang chạy';
      if (approval === 'Yêu cầu sửa') item.status = 'Cần sửa';
      if (approval === 'Chờ duyệt') item.status = 'Chờ duyệt';
      if (approval === 'Lên ý tưởng') item.status = 'Lên ý tưởng';
      persistState();
      renderAdsView();
      updateBadges();
      showToast(`Đã cập nhật duyệt: ${approval}`);
    }

    function openAdsConfigDrawer(level, id = null) {
      document.getElementById('cfgLevel').value = level;
      document.getElementById('cfgId').value = id || '';

      document.getElementById('cfgCampaignFields').classList.toggle('hidden', level !== 'campaigns');
      document.getElementById('cfgAdsetFields').classList.toggle('hidden', level !== 'adsets');
      document.getElementById('cfgAdFields').classList.toggle('hidden', level !== 'ads');

      const labelMap = { campaigns: 'Chiến dịch', adsets: 'Nhóm quảng cáo', ads: 'Quảng cáo' };
      document.getElementById('adsConfigEyebrow').textContent = id ? `Chỉnh sửa ${labelMap[level]}` : `Tạo mới ${labelMap[level]}`;
      document.getElementById('adsConfigTitle').textContent = `Cấu hình — ${labelMap[level]}`;

      const cmpSel = document.getElementById('cfgAsCampaignId');
      cmpSel.innerHTML = state.campaigns.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

      const asSel = document.getElementById('cfgAdAdsetId');
      const availAs = getSelectedIds('campaigns').length ? getCascadeAdsets() : state.adsets;
      asSel.innerHTML = (availAs.length ? availAs : state.adsets).map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');

      const artSel = document.getElementById('cfgLinkedArticleId');
      artSel.innerHTML = `<option value="">-- Không liên kết --</option>` +
        state.articles.map(a => `<option value="${a.id}">${escapeHtml(a.title)}</option>`).join('');

      const today = new Date().toISOString().slice(0, 10);
      const createdAtInput = document.getElementById('cfgCreatedAt');

      if (level === 'campaigns') {
        const c = state.campaigns.find(x => x.id === id);
        document.getElementById('cfgName').value = c ? c.name : '';
        document.getElementById('cfgChannel').value = c ? c.channel : 'Facebook Ads';
        document.getElementById('cfgObjective').value = c ? c.objective : 'Tin nhắn (Messages / Leads)';
        document.getElementById('cfgBudgetType').value = c ? c.budgetType : 'Ngân sách chiến dịch (CBO)';
        document.getElementById('cfgCmpBudget').value = c ? c.budgetDaily : 300000;
        document.getElementById('cfgStartDate').value = c ? c.startDate : today;
        document.getElementById('cfgEndDate').value = c ? c.endDate : '2027-05-30';
        document.getElementById('cfgCmpNote').value = c ? c.note : '';
        document.getElementById('cfgRunStatus').value = c ? c.status : 'Lên ý tưởng';
        document.getElementById('cfgApproval').value = c ? c.approval : 'Lên ý tưởng';
        if (createdAtInput) createdAtInput.value = c ? (c.createdAt || c.startDate || today) : today;
      } else if (level === 'adsets') {
        const s = state.adsets.find(x => x.id === id);
        document.getElementById('cfgName').value = s ? s.name : '';
        const defaultCmp = getSelectedIds('campaigns')[0] || (state.campaigns[0] && state.campaigns[0].id) || '';
        cmpSel.value = s ? s.campaignId : defaultCmp;
        document.getElementById('cfgAsBudget').value = s ? s.budgetDaily : 200000;
        document.getElementById('cfgOptGoal').value = s ? s.optimizationGoal : 'Cuộc trò chuyện qua tin nhắn';
        document.getElementById('cfgLocation').value = s ? s.location : 'Tỉnh Hà Tĩnh';
        document.getElementById('cfgAgeMin').value = s ? s.ageMin : 25;
        document.getElementById('cfgAgeMax').value = s ? s.ageMax : 50;
        document.getElementById('cfgCustomAudience').value = s ? s.customAudience : 'FHT_Tương tác page';
        document.getElementById('cfgExcludedAudience').value = s ? s.excludedAudience : 'FHT_Đã nhắn tin page';
        document.getElementById('cfgPlacements').value = s ? s.placements : 'Advantage+ (Bỏ In-stream)';
        document.getElementById('cfgRunStatus').value = s ? s.status : 'Lên ý tưởng';
        document.getElementById('cfgApproval').value = s ? s.approval : 'Lên ý tưởng';
        if (createdAtInput) createdAtInput.value = s ? (s.createdAt || getAdsItemReportDate('adsets', s) || today) : today;
      } else {
        const ad = state.ads.find(x => x.id === id);
        document.getElementById('cfgName').value = ad ? ad.name : '';
        const defaultAs = getSelectedIds('adsets')[0] || (availAs[0] && availAs[0].id) || (state.adsets[0] && state.adsets[0].id) || '';
        asSel.value = ad ? ad.adsetId : defaultAs;
        document.getElementById('cfgFormat').value = ad ? ad.format : 'Bài viết ẩn (Dark Post)';
        document.getElementById('cfgPostId').value = ad ? ad.postId : '';
        document.getElementById('cfgCta').value = ad ? ad.cta : 'Gửi tin nhắn';
        artSel.value = ad ? (ad.linkedArticleId || '') : '';
        document.getElementById('cfgUtm').value = ad ? ad.utm : 'utm_source=fb&utm_medium=paid&utm_campaign=fht_27';
        document.getElementById('cfgCopy').value = ad ? ad.copy : '';
        document.getElementById('cfgRunStatus').value = ad ? ad.status : 'Lên ý tưởng';
        document.getElementById('cfgApproval').value = ad ? ad.approval : 'Lên ý tưởng';
        if (createdAtInput) createdAtInput.value = ad ? (ad.createdAt || getAdsItemReportDate('ads', ad) || today) : today;
        syncAdCampaignFromAdset();
      }

      // Gate restricted approval options for non-approvers
      const apprSel = document.getElementById('cfgApproval');
      const currentAppr = apprSel.value;
      const canApprove = can('ads.approve');
      [...apprSel.options].forEach(opt => {
        const restricted = opt.value === 'Đã duyệt' || opt.value === 'Yêu cầu sửa';
        opt.disabled = !canApprove && restricted && opt.value !== currentAppr;
      });
      apprSel.disabled = !canApprove && (currentAppr === 'Đã duyệt' || currentAppr === 'Yêu cầu sửa');

      document.getElementById('adsConfigDrawer').classList.remove('hidden');
    }

    function closeAdsConfigDrawer() {
      document.getElementById('adsConfigDrawer').classList.add('hidden');
    }

    function syncAdCampaignFromAdset() {
      const adsetId = document.getElementById('cfgAdAdsetId').value;
      const asObj = state.adsets.find(s => s.id === adsetId);
      const cmpObj = asObj ? state.campaigns.find(c => c.id === asObj.campaignId) : null;
      const hint = document.getElementById('cfgAdCampaignHint');
      if (hint) {
        hint.textContent = cmpObj ? `Chiến dịch: ${cmpObj.name} (${cmpObj.channel})` : 'Chiến dịch: —';
      }
    }

    function saveAdsConfig(e) {
      e.preventDefault();
      if (!allow('ads.edit')) return;
      const level = document.getElementById('cfgLevel').value;
      const id = document.getElementById('cfgId').value;
      const name = document.getElementById('cfgName').value.trim();
      const status = document.getElementById('cfgRunStatus').value;
      const approval = document.getElementById('cfgApproval').value;
      const createdAt = (document.getElementById('cfgCreatedAt')?.value || '').trim() || new Date().toISOString().slice(0, 10);

      if (level === 'campaigns') {
        const payload = {
          name,
          channel: document.getElementById('cfgChannel').value,
          objective: document.getElementById('cfgObjective').value,
          budgetType: document.getElementById('cfgBudgetType').value,
          budgetDaily: Number(document.getElementById('cfgCmpBudget').value || 0),
          startDate: document.getElementById('cfgStartDate').value,
          endDate: document.getElementById('cfgEndDate').value,
          note: document.getElementById('cfgCmpNote').value.trim(),
          status,
          approval,
          createdAt
        };
        const existing = state.campaigns.find(x => x.id === id);
        if (existing) Object.assign(existing, payload);
        else state.campaigns.unshift({ id: makeUniqueAdsId('cmp'), spend: 0, reach: 0, results: 0, ...payload });
      } else if (level === 'adsets') {
        const campaignId = document.getElementById('cfgAsCampaignId').value;
        const payload = {
          campaignId,
          name,
          budgetDaily: Number(document.getElementById('cfgAsBudget').value || 0),
          optimizationGoal: document.getElementById('cfgOptGoal').value,
          location: document.getElementById('cfgLocation').value.trim(),
          ageMin: Number(document.getElementById('cfgAgeMin').value || 25),
          ageMax: Number(document.getElementById('cfgAgeMax').value || 55),
          customAudience: document.getElementById('cfgCustomAudience').value.trim(),
          excludedAudience: document.getElementById('cfgExcludedAudience').value.trim(),
          placements: document.getElementById('cfgPlacements').value.trim(),
          status,
          approval,
          createdAt
        };
        const existing = state.adsets.find(x => x.id === id);
        if (existing) Object.assign(existing, payload);
        else state.adsets.unshift({ id: makeUniqueAdsId('as'), billingEvent: 'IMPRESSIONS', spend: 0, reach: 0, results: 0, ...payload });
      } else {
        const adsetId = document.getElementById('cfgAdAdsetId').value;
        const asObj = state.adsets.find(s => s.id === adsetId);
        const cmpObj = asObj ? state.campaigns.find(c => c.id === asObj.campaignId) : null;
        const payload = {
          adsetId,
          campaignId: asObj ? asObj.campaignId : (state.campaigns[0] && state.campaigns[0].id) || '',
          channel: cmpObj ? cmpObj.channel : 'Facebook Ads',
          name,
          format: document.getElementById('cfgFormat').value,
          postId: document.getElementById('cfgPostId').value.trim(),
          cta: document.getElementById('cfgCta').value,
          linkedArticleId: document.getElementById('cfgLinkedArticleId').value || null,
          utm: document.getElementById('cfgUtm').value.trim(),
          copy: document.getElementById('cfgCopy').value.trim(),
          budget: asObj ? fmtVnd(asObj.budgetDaily) + '/ngày' : '200.000đ/ngày',
          status,
          approval,
          createdAt
        };
        const existing = state.ads.find(x => x.id === id);
        if (existing) Object.assign(existing, payload);
        else state.ads.unshift({ id: makeUniqueAdsId('ad'), comments: [], ...payload });
      }

      persistState();
      closeAdsConfigDrawer();
      renderAdsView();
      updateBadges();
      showToast('Đã lưu cấu hình');
    }

    function addQuickAd() {
      openAdsConfigDrawer(state.adsLevel, null);
    }
