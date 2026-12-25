    let briefSlugTouched = false;

    function onBriefTitleInput() {
      const id = document.getElementById('briefArticleId').value;
      if (!id && !briefSlugTouched) {
        document.getElementById('briefSlug').value = slugify(document.getElementById('briefTitle').value);
      }
      evaluateCannibalization();
    }

    function onBriefSlugInput() {
      briefSlugTouched = true;
      evaluateCannibalization();
    }

    function normalizeForIntent(str) {
      return String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    const INTENT_STOPWORDS = new Set([
      'fpt', 'school', 'ha', 'tinh', 'tai', 'va', 'cho', 'cua', 'cac', 'la',
      'voi', 'nhung', 'nguoi', 'mot', 'trong', 'theo', 've', 'den', 'tu', 'nam', 'hoc'
    ]);

    function getSignificantTokens(str) {
      return [...new Set(normalizeForIntent(str).split(' ').filter(t => t.length >= 2 && !INTENT_STOPWORDS.has(t)))];
    }

    function populateBriefCategoryOptions(selected = 'Tuyển sinh') {
      const datalist = document.getElementById('briefCategoryList');
      if (!datalist) return;
      const cats = [...new Set(['Tuyển sinh', 'Học bổng', 'Đào tạo', 'Ngoại ngữ', 'Đời sống', 'Bán trú', 'Sự kiện', ...state.articles.map(a => a.category).filter(Boolean)])];
      datalist.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}"></option>`).join('');
      const input = document.getElementById('briefCategory');
      if (input) input.value = selected || 'Tuyển sinh';
    }

    function openBriefDrawer(articleId = null) {
      const metaCard = document.getElementById('briefMetaCard');
      const adsBox = document.getElementById('briefLinkedAdsBox');
      const saveBtn = document.getElementById('briefSaveExistingBtn');
      const createBtn = document.getElementById('briefCreateNewBtn');
      const permNotice = document.getElementById('briefPermNotice');
      const headerTitle = document.getElementById('briefDrawerHeaderTitle');
      const deadlineInput = document.getElementById('briefDeadline');
      const clearDeadlineBtn = document.getElementById('briefClearDeadlineBtn');

      const canEdit = can('article.edit');
      const canCreate = can('article.create');
      const canDl = canManageDeadline();

      const art = articleId ? state.articles.find(x => x.id === articleId) : null;

      if (art) {
        const { outbound, inbound } = getArticleLinkPair(art);
        const linkedAds = getLinkedAds(art.id);
        briefSlugTouched = true;
        document.getElementById('briefArticleId').value = art.id;
        document.getElementById('briefTitle').value = art.title || '';
        document.getElementById('briefKeyword').value = art.keyword || '';
        document.getElementById('briefSlug').value = art.slug || '';
        populateBriefCategoryOptions(art.category || 'Tuyển sinh');
        document.getElementById('briefStatus').value = STATUS_LIST.includes(art.status) ? art.status : 'Đang lên kế hoạch';
        document.getElementById('briefUrl').value = art.url || '';
        document.getElementById('briefOutbound').value = outbound || '';
        document.getElementById('briefInbound').value = inbound || '';
        deadlineInput.value = art.deadline || '';
        document.getElementById('briefOutline').value = art.note || '';
        headerTitle.textContent = 'Brief chi tiết bài viết';

        metaCard.innerHTML = `
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="px-2 py-0.5 rounded border text-[10px] font-bold ${statusClass(art.status)}">${escapeHtml(art.status)}</span>
            <span class="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-700">${escapeHtml(art.category || 'Chưa phân loại')}</span>
            ${(art.manualAdsTag || linkedAds.length) ? `<span class="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">⚡ Ads Traffic</span>` : ''}
          </div>
          <div class="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600">
            <div><strong class="text-slate-800">Người tạo:</strong> ${escapeHtml(art.author || '—')}</div>
            <div><strong class="text-slate-800">Ngày tạo:</strong> ${escapeHtml(art.createdAt || '—')}</div>
            <div class="col-span-2"><strong class="text-slate-800">Deadline:</strong> ${escapeHtml(art.deadline ? art.deadline.replace('T', ' ') : 'Chưa đặt')}${art.deadlineBy ? ` <span class="text-slate-400">(${escapeHtml(art.deadlineBy)})</span>` : ''}</div>
          </div>
        `;
        metaCard.classList.remove('hidden');

        adsBox.innerHTML = `<div class="text-[10px] font-bold uppercase text-fpt-orange">Chiến dịch Ads liên kết (${linkedAds.length})</div>` +
          (linkedAds.length
            ? linkedAds.map(ad => `<div class="text-[11px] text-slate-700">• <strong>${escapeHtml(ad.name)}</strong> — ${escapeHtml(ad.approval || ad.status)} (${escapeHtml(ad.budget)})</div>`).join('')
            : `<div class="text-[11px] text-slate-500">Chưa gắn chiến dịch quảng cáo nào.</div>`);
        adsBox.classList.remove('hidden');

        saveBtn.classList.toggle('hidden', !canEdit);
        createBtn.classList.add('hidden');
        if (!canEdit) {
          permNotice.textContent = 'Bạn chỉ có quyền xem Brief của bài viết này.';
          permNotice.classList.remove('hidden');
        } else {
          permNotice.classList.add('hidden');
        }
      } else {
        briefSlugTouched = false;
        document.getElementById('briefArticleId').value = '';
        document.getElementById('briefTitle').value = '';
        document.getElementById('briefKeyword').value = '';
        document.getElementById('briefSlug').value = '';
        populateBriefCategoryOptions('Tuyển sinh');
        document.getElementById('briefStatus').value = 'Đang lên kế hoạch';
        document.getElementById('briefUrl').value = '';
        document.getElementById('briefOutbound').value = '';
        document.getElementById('briefInbound').value = '';
        deadlineInput.value = '';
        document.getElementById('briefOutline').value = '';
        headerTitle.textContent = 'Lên nội dung / Brief SEO mới';
        metaCard.classList.add('hidden');
        adsBox.classList.add('hidden');
        saveBtn.classList.add('hidden');
        createBtn.classList.toggle('hidden', !canCreate);
        if (!canCreate) {
          permNotice.textContent = 'Bạn có thể kiểm tra trùng Intent và soạn nháp/Copy Brief. Tài khoản của bạn không có quyền tạo bài viết mới.';
          permNotice.classList.remove('hidden');
        } else {
          permNotice.classList.add('hidden');
        }
      }

      deadlineInput.disabled = !canDl;
      if (clearDeadlineBtn) clearDeadlineBtn.classList.toggle('hidden', !canDl);

      toggleBriefUrlRequired();
      evaluateCannibalization();
      document.getElementById('briefDrawer').classList.remove('hidden');
    }

    function readBriefFormValues() {
      const title = document.getElementById('briefTitle').value.trim();
      const keyword = document.getElementById('briefKeyword').value.trim();
      const slug = document.getElementById('briefSlug').value.trim() || slugify(title);
      const category = document.getElementById('briefCategory').value.trim() || 'Tuyển sinh';
      const status = document.getElementById('briefStatus').value;
      const url = document.getElementById('briefUrl').value.trim();
      const outbound = document.getElementById('briefOutbound').value.trim();
      const inbound = document.getElementById('briefInbound').value.trim();
      const deadline = document.getElementById('briefDeadline').value;
      const note = document.getElementById('briefOutline').value.trim();
      return {
        title,
        keyword,
        slug,
        category,
        status: STATUS_LIST.includes(status) ? status : 'Đang lên kế hoạch',
        url,
        outbound,
        inbound,
        links: formatOutboundInbound(outbound, inbound),
        deadline,
        note
      };
    }

    function saveBriefToExistingArticle() {
      if (!allow('article.edit')) return;
      const id = document.getElementById('briefArticleId').value;
      const art = state.articles.find(x => x.id === id);
      if (!art) return showToast('Không tìm thấy bài viết cần lưu');
      const v = readBriefFormValues();
      if (!v.title) {
        document.getElementById('briefTitle').focus();
        return showToast('Vui lòng nhập tiêu đề H1');
      }
      if (v.status === 'Hoàn thành' && !isValidUrl(v.url)) {
        state.pendingRequireUrl = { mode: 'brief' };
        document.getElementById('requireUrlArticleTitle').textContent = v.title;
        document.getElementById('requireUrlInput').value = v.url;
        document.getElementById('requireUrlError').classList.add('hidden');
        document.getElementById('requireUrlModal').classList.remove('hidden');
        return;
      }

      const prevDeadline = art.deadline || '';
      const nextDeadline = canManageDeadline() ? v.deadline : prevDeadline;
      const deadlineChanged = prevDeadline !== nextDeadline;
      const nowStr = nowTimestamp();
      const actor = getRoleActorLabel();

      art.title = v.title;
      art.keyword = v.keyword;
      art.slug = v.slug;
      art.category = v.category;
      art.status = v.status;
      art.url = v.url;
      art.outbound = v.outbound;
      art.inbound = v.inbound;
      art.links = v.links;
      art.note = v.note;
      if (canManageDeadline()) {
        art.deadline = nextDeadline;
        if (deadlineChanged) {
          art.deadlineBy = actor;
          art.deadlineUpdatedAt = nowStr;
          recordDeadlineHistory(art, prevDeadline, nextDeadline, actor, nowStr);
        }
      }

      if (typeof refreshCategoryFilter === 'function') refreshCategoryFilter();
      persistState();
      renderActiveView();
      showToast('Đã lưu Brief vào bài viết');
      closeBriefDrawer();
    }

    function closeBriefDrawer() {
      document.getElementById('briefDrawer').classList.add('hidden');
    }

    function toggleBriefUrlRequired() {
      const isDone = document.getElementById('briefStatus').value === 'Hoàn thành';
      const star = document.getElementById('briefUrlRequiredStar');
      if (star) star.classList.toggle('hidden', !isDone);
      document.getElementById('briefUrl').placeholder = isDone ? 'Bắt buộc nhập URL hợp lệ...' : 'https://fptschool.edu.vn/...';
    }

    function evaluateCannibalization() {
      const currentId = document.getElementById('briefArticleId').value;
      const rawKw = (document.getElementById('briefKeyword').value || '').trim();
      const rawTitle = (document.getElementById('briefTitle').value || '').trim();
      const rawSlug = (document.getElementById('briefSlug').value || '').trim();
      const box = document.getElementById('cannibalResult');

      const candidates = state.articles.filter(a => a.id !== currentId);
      const totalCheck = candidates.length;

      if (!rawKw && !rawTitle && !rawSlug) {
        box.className = 'p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600';
        box.textContent = `Nhập từ khóa hoặc tiêu đề để kiểm tra trùng intent với ${totalCheck} bài hiện tại.`;
        return;
      }

      const normKw = normalizeForIntent(rawKw);
      const normSlug = slugify(rawSlug || rawTitle);
      const titleTokens = getSignificantTokens(rawTitle);
      const kwTokens = getSignificantTokens(rawKw);

      const matches = [];
      for (const a of candidates) {
        const aKw = normalizeForIntent(a.keyword);
        const aSlug = slugify(a.slug || '');
        const aTitleTokens = getSignificantTokens(a.title);
        const reasons = [];

        if (normKw && aKw && (aKw.includes(normKw) || normKw.includes(aKw))) {
          reasons.push('Trùng từ khóa');
        } else if (kwTokens.length >= 2) {
          const aKwTokens = new Set(getSignificantTokens(a.keyword));
          const overlap = kwTokens.filter(t => aKwTokens.has(t));
          if (overlap.length >= Math.max(2, Math.ceil(kwTokens.length * 0.6))) {
            reasons.push(`Khớp từ khóa (${overlap.length}/${kwTokens.length})`);
          }
        }

        if (normSlug && aSlug && normSlug === aSlug) {
          reasons.push('Trùng slug');
        }

        if (titleTokens.length >= 2 && aTitleTokens.length >= 2) {
          const aSet = new Set(aTitleTokens);
          const overlap = titleTokens.filter(t => aSet.has(t));
          const ratio = overlap.length / Math.min(titleTokens.length, aTitleTokens.length);
          if (overlap.length >= 3 || (overlap.length >= 2 && ratio >= 0.65)) {
            reasons.push(`Tương đồng tiêu đề (${Math.round(ratio * 100)}%)`);
          }
        }

        if (reasons.length) {
          matches.push({ article: a, reasons, score: reasons.length });
        }
      }

      matches.sort((x, y) => y.score - x.score);

      if (matches.length) {
        box.className = 'p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1.5';
        const itemsHtml = matches.slice(0, 5).map(({ article: m, reasons }) => `
          <div class="flex items-start justify-between gap-2 pt-1.5 border-t border-amber-200/70 text-[11px]">
            <div class="min-w-0">
              <div class="font-semibold truncate" title="${escapeHtml(m.title)}">${escapeHtml(m.title)}</div>
              <div class="text-[10px] text-amber-800/90">${escapeHtml(reasons.join(' · '))} · <span class="font-semibold">${escapeHtml(m.status)}</span></div>
            </div>
            <button type="button" onclick="openBriefDrawer('${escapeHtml(m.id)}')" class="shrink-0 px-2 py-0.5 rounded bg-white border border-amber-300 text-[10px] font-bold text-amber-900 hover:bg-amber-100">Xem</button>
          </div>
        `).join('');
        const extra = matches.length > 5 ? `<div class="text-[10px] text-amber-800 font-semibold pt-1">Và ${matches.length - 5} bài viết khác có thể liên quan.</div>` : '';
        box.innerHTML = `<div class="font-bold text-[11px]">⚠ Cảnh báo trùng Intent (${matches.length}/${totalCheck} bài):</div>${itemsHtml}${extra}`;
      } else {
        box.className = 'p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900';
        box.textContent = `✓ Chưa phát hiện trùng intent trong ${totalCheck} bài viết hiện tại.`;
      }
    }

    function copyBriefPack() {
      const v = readBriefFormValues();
      const lines = [
        `H1: ${v.title}`,
        `Keyword: ${v.keyword}`,
        `Slug: ${v.slug}`,
        `Chủ đề: ${v.category}`,
        `Trạng thái: ${v.status}`,
        `URL: ${v.url || '—'}`,
        `Outbound: ${v.outbound || '—'}`,
        `Inbound: ${v.inbound || '—'}`,
        `Deadline: ${v.deadline ? v.deadline.replace('T', ' ') : '—'}`,
        `Dàn ý / Ghi chú:\n${v.note}`
      ];
      copyText(lines.join('\n'), 'Brief hoàn chỉnh');
    }

    function createArticleFromBrief() {
      if (!allow('article.create')) return;
      const v = readBriefFormValues();
      if (!v.title) {
        document.getElementById('briefTitle').focus();
        return showToast('Vui lòng nhập tiêu đề H1');
      }
      if (v.status === 'Hoàn thành' && !isValidUrl(v.url)) {
        state.pendingRequireUrl = { mode: 'brief' };
        document.getElementById('requireUrlArticleTitle').textContent = v.title;
        document.getElementById('requireUrlInput').value = v.url;
        document.getElementById('requireUrlError').classList.add('hidden');
        document.getElementById('requireUrlModal').classList.remove('hidden');
        return;
      }
      commitBriefArticleCreate();
    }

    function commitBriefArticleCreate() {
      if (!allow('article.create')) return;
      const v = readBriefFormValues();
      if (!v.title) return showToast('Vui lòng nhập tiêu đề H1');
      const nowStr = nowTimestamp();
      const actor = getRoleActorLabel();
      const hasDl = canManageDeadline() && Boolean(v.deadline);
      const created = {
        id: 'art-' + Date.now(),
        title: v.title,
        keyword: v.keyword,
        slug: v.slug,
        url: v.url,
        category: v.category,
        status: v.status,
        outbound: v.outbound,
        inbound: v.inbound,
        links: v.links,
        note: v.note,
        author: state.user.fullName || actor,
        createdAt: new Date().toISOString().slice(0, 10),
        deadline: hasDl ? v.deadline : '',
        deadlineBy: hasDl ? actor : '',
        deadlineUpdatedAt: hasDl ? nowStr : '',
        deadlineHistory: [],
        manualAdsTag: false
      };
      if (hasDl) {
        recordDeadlineHistory(created, '', v.deadline, actor, nowStr);
      }
      state.articles.unshift(created);
      if (typeof refreshCategoryFilter === 'function') refreshCategoryFilter();
      persistState();
      closeBriefDrawer();
      switchView('website');
      updateBadges();
      showToast('Đã tạo bài viết từ Brief SEO');
    }
