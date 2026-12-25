    function copyArticle(id, field, el) {
      const art = state.articles.find(x => x.id === id);
      if (!art) return;
      if (field === 'title') return copyText(art.title, 'Tiêu đề', el);
      if (field === 'keyword') return copyText(art.keyword, 'Từ khóa', el);
      if (field === 'slug') return copyText(art.slug, 'Slug', el);
      if (field === 'outbound') {
        const { outbound } = getArticleLinkPair(art);
        return copyText(outbound, 'Outbound', el);
      }
      if (field === 'inbound') {
        const { inbound } = getArticleLinkPair(art);
        return copyText(inbound, 'Inbound', el);
      }
      if (field === 'brief') {
        const { outbound, inbound } = getArticleLinkPair(art);
        const pack = `Tiêu đề: ${art.title}\nTừ khóa: ${art.keyword}\nSlug: ${art.slug}\nURL: ${art.url}\nOutbound: ${outbound}\nInbound: ${inbound}\nGhi chú: ${art.note}`;
        copyText(pack, 'Brief SEO', el);
        openBriefDrawer(id);
      }
    }

    function previewArticleUrl(id) {
      const art = state.articles.find(x => x.id === id);
      if (!art) return;
      if (!isValidUrl(art.url)) {
        showToast('Bài viết chưa có URL hợp lệ — vui lòng nhập URL');
        openArticleModal(id);
        return;
      }
      const href = art.url.startsWith('/') ? `https://fptschool.edu.vn${art.url}` : art.url;
      window.open(href, '_blank', 'noopener,noreferrer');
    }

    function getLinkedAds(articleId) {
      return state.ads.filter(ad => ad.linkedArticleId === articleId);
    }

    function parseOutboundInbound(linksText, explicitOut = '', explicitIn = '') {
      let outbound = String(explicitOut || '').trim();
      let inbound = String(explicitIn || '').trim();

      if (!outbound && !inbound && linksText) {
        const raw = String(linksText).trim();
        const parts = raw.split(/\s*\|\s*|\s*;\s*|\r?\n/).filter(Boolean);
        for (const p of parts) {
          if (/^out(bound)?\s*:/i.test(p)) {
            outbound = p.replace(/^out(bound)?\s*:/i, '').trim();
          } else if (/^in(bound)?\s*:/i.test(p)) {
            inbound = p.replace(/^in(bound)?\s*:/i, '').trim();
          } else if (!outbound) {
            outbound = p.trim();
          } else if (!inbound) {
            inbound = p.trim();
          }
        }
      }

      return { outbound, inbound };
    }

    function formatOutboundInbound(outbound, inbound) {
      const chunks = [];
      if (outbound) chunks.push(`Out: ${outbound}`);
      if (inbound) chunks.push(`In: ${inbound}`);
      return chunks.join(' | ');
    }

    function getArticleLinkPair(art) {
      return parseOutboundInbound(art.links, art.outbound, art.inbound);
    }

    function renderWebsiteTable() {
      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const rows = state.articles.filter(a => {
        const linked = getLinkedAds(a.id);
        const hasAds = a.manualAdsTag || linked.length > 0;
        if (state.onlyAdsTag && !hasAds) return false;
        const st = document.getElementById('statusFilter').value, cat = document.getElementById('categoryFilter').value;
        if (st && a.status !== st) return false;
        if (cat && a.category !== cat) return false;
        if (!q) return true;
        return [a.title, a.keyword, a.slug, a.category, a.url, a.note].some(v => String(v || '').toLowerCase().includes(q));
      });

      const tbody = document.getElementById('websiteTableBody');
      document.getElementById('websiteEmpty').classList.toggle('hidden', rows.length > 0);

      const sig = [q, state.onlyAdsTag, document.getElementById('statusFilter').value, document.getElementById('categoryFilter').value].join('|');
      tbody.innerHTML = paginate('website', rows, 'websitePager', sig).map(a => {
        const idx = state.articles.findIndex(x => x.id === a.id) + 1;
        const linked = getLinkedAds(a.id);
        const hasAds = a.manualAdsTag || linked.length > 0;
        const validUrl = isValidUrl(a.url);
        const dl = getDeadlineMeta(a);

        const infoPayload = encodeURIComponent(JSON.stringify({
          title: a.title,
          createdAt: a.createdAt,
          author: a.author,
          deadline: a.deadline || 'Chưa đặt',
          deadlineBy: a.deadlineBy || '—',
          url: a.url || 'Chưa có URL'
        })).replace(/'/g, '%27');

        const dlClass = dl.state === 'overdue'
          ? 'bg-rose-50 text-rose-700 border-rose-200'
          : dl.state === 'soon'
            ? 'bg-amber-50 text-amber-800 border-amber-200'
            : 'bg-slate-100 text-slate-700 border-slate-200';

        return `
          <tr draggable="true"
              data-id="${escapeHtml(a.id)}"
              ondragstart="onDragStart(event, '${escapeHtml(a.id)}')"
              ondragover="onDragOver(event)"
              ondragleave="onDragLeave(event)"
              ondrop="onDropRow(event, '${escapeHtml(a.id)}')"
              ondragend="onDragEnd(event)"
              class="hover:bg-slate-50/90 transition-colors">
            <td class="py-2 pl-3 pr-1 align-top whitespace-nowrap">
              <span class="cursor-grab text-slate-300 hover:text-slate-600 mr-1" title="Kéo thả sắp xếp">⋮⋮</span>
              <span class="font-bold text-slate-500 tabular-nums">${idx}</span>
            </td>

            <td class="py-2 px-2.5 align-top">
              <div class="flex items-start justify-between gap-1.5">
                <div class="flex items-center gap-1.5 min-w-0">
                  <button type="button"
                          onclick="previewArticleUrl('${escapeHtml(a.id)}')"
                          title="${validUrl ? `Mở tab mới: ${escapeHtml(a.url)}` : 'Chưa có URL — bấm để cập nhật'}"
                          class="w-5 h-5 rounded inline-flex items-center justify-center shrink-0 border ${validUrl ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-100 text-slate-400 border-slate-200 hover:text-slate-700'}">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-4.5-4.5h6m0 0v6m0-6L10.5 13.5" />
                    </svg>
                  </button>
                  <span class="font-semibold text-slate-900 truncate" title="${escapeHtml(a.title)}">${escapeHtml(a.title)}</span>
                  <span tabindex="0"
                        onmouseenter="showHoverInfo(event, '${infoPayload}')"
                        onfocus="showHoverInfo(event, '${infoPayload}')"
                        onmouseleave="hideHoverInfo()"
                        onblur="hideHoverInfo()"
                        class="w-4 h-4 rounded-full bg-blue-100 text-fpt-blue text-[10px] font-extrabold inline-flex items-center justify-center cursor-help shrink-0">i</span>
                </div>
                <button type="button" onclick="copyArticle('${escapeHtml(a.id)}', 'title', this)" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-fpt-blue shrink-0">Copy</button>
              </div>

              <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                <select onchange="handleInlineStatusChange('${escapeHtml(a.id)}', this.value, this)" class="text-[10px] font-bold px-1.5 py-0.5 rounded border cursor-pointer ${statusClass(a.status)}">
                  ${STATUS_LIST.map(st => `<option value="${st}" ${a.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>

                ${dl.state !== 'none' ? `
                  <button type="button"
                          onclick="openDeadlineModal('${escapeHtml(a.id)}')"
                          onmouseenter="showHoverInfo(event, '${infoPayload}')"
                          onmouseleave="hideHoverInfo()"
                          class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold ${dlClass}">
                    <span>⏰</span><span>${escapeHtml(dl.label)}</span>
                  </button>
                ` : ''}

                ${hasAds ? `<button type="button" onclick="switchView('ads')" class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">⚡ Ads${linked.length ? ` (${linked.length})` : ''}</button>` : ''}

                <span class="inline-flex items-center gap-1 ml-auto">
                  ${canManageDeadline() ? `<button type="button" onclick="openDeadlineModal('${escapeHtml(a.id)}')" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-fpt-orange">DL</button>` : ''}
                  <button type="button" onclick="copyArticle('${escapeHtml(a.id)}', 'brief', this)" class="px-1.5 py-0.5 rounded bg-orange-50 text-fpt-orange border border-orange-200 text-[10px] font-bold">Brief</button>
                  ${can('article.edit') ? `<button type="button" onclick="openArticleModal('${escapeHtml(a.id)}')" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-fpt-blue">Sửa</button>` : ''}
                  ${can('article.delete') ? `<button type="button" onclick="deleteArticle('${escapeHtml(a.id)}')" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-500 hover:text-rose-600">Xóa</button>` : ''}
                </span>
              </div>
            </td>

            <td class="py-2 px-2 align-top">
              <div class="flex items-center justify-between gap-1">
                <span class="text-[11px] text-slate-700 truncate" title="${escapeHtml(a.keyword)}">${escapeHtml(a.keyword || '—')}</span>
                <button type="button" onclick="copyArticle('${escapeHtml(a.id)}', 'keyword', this)" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-500 hover:text-fpt-blue shrink-0">KW</button>
              </div>
              <div class="flex items-center justify-between gap-1 mt-1">
                <span class="text-[10px] font-mono text-slate-500 truncate" title="${escapeHtml(a.slug)}">${escapeHtml(a.slug || '—')}</span>
                <button type="button" onclick="copyArticle('${escapeHtml(a.id)}', 'slug', this)" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-500 hover:text-fpt-blue shrink-0">Slug</button>
              </div>
            </td>

            <td class="py-2 px-2 align-top whitespace-nowrap">
              <span class="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold whitespace-nowrap">${escapeHtml(a.category)}</span>
            </td>

            <td class="py-2 px-2 align-top">
              ${(() => {
                const { outbound, inbound } = getArticleLinkPair(a);
                return `
                  <div class="space-y-1 min-w-0">
                    <div class="flex items-center gap-1 min-w-0">
                      <span class="px-1 py-0.5 rounded bg-blue-50 text-fpt-blue border border-blue-200 text-[9px] font-extrabold shrink-0">OUT</span>
                      <span class="text-[11px] text-slate-700 truncate" title="${escapeHtml(outbound || '—')}">${escapeHtml(outbound || '—')}</span>
                    </div>
                    <div class="flex items-center gap-1 min-w-0">
                      <span class="px-1 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-extrabold shrink-0">IN</span>
                      <span class="text-[11px] text-slate-600 truncate" title="${escapeHtml(inbound || '—')}">${escapeHtml(inbound || '—')}</span>
                    </div>
                  </div>
                `;
              })()}
            </td>
          </tr>
        `;
      }).join('');
    }

    function showHoverInfo(e, encoded) {
      try {
        const info = JSON.parse(decodeURIComponent(encoded));
        const box = document.getElementById('hoverInfoBox');
        box.innerHTML = `
          <div class="font-bold text-orange-300 mb-1">${escapeHtml(info.title)}</div>
          <div><span class="text-slate-400">Ngày tạo:</span> ${escapeHtml(info.createdAt)}</div>
          <div><span class="text-slate-400">Người tạo:</span> ${escapeHtml(info.author)}</div>
          <div><span class="text-amber-300">Deadline:</span> ${escapeHtml(String(info.deadline).replace('T', ' '))} (${escapeHtml(info.deadlineBy)})</div>
          <div class="mt-1 pt-1 border-t border-slate-700 text-slate-300 truncate">URL: ${escapeHtml(info.url)}</div>
        `;
        const rect = e.currentTarget.getBoundingClientRect();
        box.style.left = `${Math.min(window.innerWidth - 316, Math.max(8, rect.left))}px`;
        box.style.top = `${Math.min(window.innerHeight - 145, rect.bottom + 6)}px`;
        box.classList.add('visible');
      } catch (_) {}
    }

    function hideHoverInfo() {
      document.getElementById('hoverInfoBox').classList.remove('visible');
    }

    function onDragStart(e, id) {
      state.draggedId = id;
      e.currentTarget.classList.add('dragging');
    }
    function onDragOver(e) {
      e.preventDefault();
      e.currentTarget.classList.add('drag-over');
    }
    function onDragLeave(e) {
      e.currentTarget.classList.remove('drag-over');
    }
    function onDropRow(e, targetId) {
      if (!allow('article.reorder')) return;
      e.preventDefault();
      e.currentTarget.classList.remove('drag-over');
      const fromId = state.draggedId;
      if (!fromId || fromId === targetId) return;
      const fromIdx = state.articles.findIndex(x => x.id === fromId);
      const toIdx = state.articles.findIndex(x => x.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = state.articles.splice(fromIdx, 1);
      state.articles.splice(toIdx, 0, moved);
      persistState();
      renderWebsiteTable();
      showToast('Đã lưu thứ tự bài viết');
    }
    function onDragEnd(e) {
      e.currentTarget.classList.remove('dragging');
      state.draggedId = null;
    }

    function handleInlineStatusChange(id, newStatus, selectEl) {
      const art = state.articles.find(x => x.id === id);
      if (!art) return;
      const prevStatus = art.status;
      if (newStatus === 'Hoàn thành' && !isValidUrl(art.url)) {
        selectEl.value = prevStatus;
        state.pendingRequireUrl = { mode: 'inline', id, newStatus };
        document.getElementById('requireUrlArticleTitle').textContent = art.title;
        document.getElementById('requireUrlInput').value = art.url || '';
        document.getElementById('requireUrlError').classList.add('hidden');
        document.getElementById('requireUrlModal').classList.remove('hidden');
        return;
      }
      art.status = newStatus;
      persistState();
      renderWebsiteTable();
      updateBadges();
      showToast(`Trạng thái: ${newStatus}`);
    }

    function cancelRequireUrl() {
      state.pendingRequireUrl = null;
      document.getElementById('requireUrlModal').classList.add('hidden');
    }

    function confirmRequireUrl(e) {
      e.preventDefault();
      const urlVal = document.getElementById('requireUrlInput').value.trim();
      if (!isValidUrl(urlVal)) {
        document.getElementById('requireUrlError').classList.remove('hidden');
        return;
      }
      const pending = state.pendingRequireUrl;
      document.getElementById('requireUrlModal').classList.add('hidden');
      state.pendingRequireUrl = null;

      if (!pending) return;
      if (pending.mode === 'inline') {
        const art = state.articles.find(x => x.id === pending.id);
        if (art) {
          art.url = urlVal;
          art.status = 'Hoàn thành';
          persistState();
          renderWebsiteTable();
          updateBadges();
          showToast('Đã lưu URL và chuyển sang Hoàn thành');
        }
      } else if (pending.mode === 'modal') {
        document.getElementById('artUrl').value = urlVal;
        commitArticleModalSave();
      } else if (pending.mode === 'brief') {
        document.getElementById('briefUrl').value = urlVal;
        if (document.getElementById('briefArticleId').value) saveBriefToExistingArticle();
        else commitBriefArticleCreate();
      }
    }

    function openArticleModal(id = null) {
      if (!allow(id ? 'article.edit' : 'article.create')) return;
      const art = id ? state.articles.find(x => x.id === id) : null;
      const pair = art ? getArticleLinkPair(art) : { outbound: '', inbound: '' };
      document.getElementById('articleModalTitle').textContent = art ? 'Sửa bài viết Website' : 'Thêm bài viết Website';
      document.getElementById('artId').value = art ? art.id : '';
      document.getElementById('artTitle').value = art ? art.title : '';
      document.getElementById('artKeyword').value = art ? art.keyword : '';
      document.getElementById('artSlug').value = art ? art.slug : '';
      document.getElementById('artUrl').value = art ? art.url : '';
      document.getElementById('artCategory').value = art ? art.category : 'Tuyển sinh';
      document.getElementById('artStatus').value = art ? art.status : 'Đang lên kế hoạch';
      document.getElementById('artLinks').value = art ? art.links : '';
      document.getElementById('artOutbound').value = pair.outbound;
      document.getElementById('artInbound').value = pair.inbound;
      document.getElementById('artAuthor').value = art ? art.author : 'Nguyễn Văn Quyền';
      document.getElementById('artDeadline').value = art ? (art.deadline || '') : '';
      document.getElementById('artNote').value = art ? art.note : '';
      document.getElementById('artManualAdsTag').checked = art ? Boolean(art.manualAdsTag) : false;
      toggleModalUrlRequired();
      document.getElementById('articleModal').classList.remove('hidden');
    }

    function toggleModalUrlRequired() {
      const isDone = document.getElementById('artStatus').value === 'Hoàn thành';
      document.getElementById('artUrlRequiredStar').classList.toggle('hidden', !isDone);
    }

    function closeArticleModal() {
      document.getElementById('articleModal').classList.add('hidden');
    }

    function autoFillSlug() {
      if (document.getElementById('artId').value) return;
      document.getElementById('artSlug').value = slugify(document.getElementById('artTitle').value);
    }

    function saveArticleModal(e) {
      e.preventDefault();
      const status = document.getElementById('artStatus').value;
      const urlVal = document.getElementById('artUrl').value.trim();
      if (status === 'Hoàn thành' && !isValidUrl(urlVal)) {
        state.pendingRequireUrl = { mode: 'modal' };
        document.getElementById('requireUrlArticleTitle').textContent = document.getElementById('artTitle').value.trim() || 'Bài viết mới';
        document.getElementById('requireUrlInput').value = urlVal;
        document.getElementById('requireUrlError').classList.add('hidden');
        document.getElementById('requireUrlModal').classList.remove('hidden');
        return;
      }
      commitArticleModalSave();
    }

    function commitArticleModalSave() {
      const id = document.getElementById('artId').value;
      const existing = id ? state.articles.find(x => x.id === id) : null;
      const newDeadline = document.getElementById('artDeadline').value;
      const prevDeadline = existing ? (existing.deadline || '') : '';
      const deadlineChanged = prevDeadline !== newDeadline;
      const nowStr = nowTimestamp();
      const actor = getRoleActorLabel();
      const rawLinks = document.getElementById('artLinks').value.trim();
      const inputOut = document.getElementById('artOutbound').value.trim();
      const inputIn = document.getElementById('artInbound').value.trim();
      const parsedPair = parseOutboundInbound(rawLinks, inputOut, inputIn);

      const history = existing && Array.isArray(existing.deadlineHistory) ? [...existing.deadlineHistory] : [];
      const payload = {
        title: document.getElementById('artTitle').value.trim(),
        keyword: document.getElementById('artKeyword').value.trim(),
        slug: document.getElementById('artSlug').value.trim() || slugify(document.getElementById('artTitle').value),
        url: document.getElementById('artUrl').value.trim(),
        category: document.getElementById('artCategory').value.trim() || 'Tuyển sinh',
        status: document.getElementById('artStatus').value,
        outbound: parsedPair.outbound,
        inbound: parsedPair.inbound,
        links: formatOutboundInbound(parsedPair.outbound, parsedPair.inbound) || rawLinks,
        author: document.getElementById('artAuthor').value.trim() || 'Nguyễn Văn Quyền',
        deadline: canManageDeadline() ? newDeadline : prevDeadline,
        deadlineBy: deadlineChanged && canManageDeadline() ? actor : (existing ? existing.deadlineBy || '' : ''),
        deadlineUpdatedAt: deadlineChanged && canManageDeadline() ? nowStr : (existing ? existing.deadlineUpdatedAt || '' : ''),
        deadlineHistory: history,
        note: document.getElementById('artNote').value.trim(),
        manualAdsTag: document.getElementById('artManualAdsTag').checked
      };

      if (existing) {
        Object.assign(existing, payload);
        if (deadlineChanged && canManageDeadline()) {
          recordDeadlineHistory(existing, prevDeadline, newDeadline, actor, nowStr);
        }
        showToast('Đã cập nhật bài viết');
      } else {
        const created = { id: 'art-' + Date.now(), createdAt: new Date().toISOString().slice(0, 10), ...payload };
        if (newDeadline && canManageDeadline()) {
          recordDeadlineHistory(created, '', newDeadline, actor, nowStr);
        }
        state.articles.unshift(created);
        showToast('Đã thêm bài viết mới');
      }
      if (typeof refreshCategoryFilter === 'function') refreshCategoryFilter();
      persistState();
      closeArticleModal();
      renderActiveView();
    }

    function deleteArticle(id) {
      if (!allow('article.delete')) return;
      if (!confirm('Bạn có chắc muốn xóa bài viết này?')) return;
      state.articles = state.articles.filter(x => x.id !== id);
      persistState();
      renderActiveView();
      showToast('Đã xóa bài viết');
    }

    function openDeadlineModal(articleId) {
      if (!allow('article.deadline')) return;
      if (!canManageDeadline()) {
        return showToast('Chỉ Quản lý hoặc Người viết bài mới đặt/sửa được deadline');
      }
      const art = state.articles.find(x => x.id === articleId);
      if (!art) return;
      document.getElementById('deadlineArtId').value = art.id;
      document.getElementById('deadlineModalTitle').textContent = art.title;
      document.getElementById('deadlineInput').value = art.deadline || '';
      document.getElementById('deadlineMetaInfo').innerHTML = `
        <div><strong>Người đặt/sửa gần nhất:</strong> ${escapeHtml(art.deadlineBy || '—')}</div>
        <div><strong>Cập nhật lúc:</strong> ${escapeHtml(art.deadlineUpdatedAt || '—')}</div>
      `;
      const hist = Array.isArray(art.deadlineHistory) ? art.deadlineHistory : [];
      document.getElementById('deadlineHistoryBox').innerHTML =
        `<div class="font-bold text-slate-700 mb-1">Lịch sử thay đổi (${hist.length})</div>` +
        (hist.length
          ? hist.map(h => `<div class="text-[10px] leading-snug border-t border-slate-200/80 pt-1"><span class="text-slate-400">${escapeHtml(h.at)}</span> · <strong>${escapeHtml(h.by)}</strong>: ${escapeHtml(String(h.from).replace('T', ' '))} → ${escapeHtml(String(h.to).replace('T', ' '))}</div>`).join('')
          : `<div class="text-[10px] text-slate-400">Chưa có lịch sử thay đổi.</div>`);
      document.getElementById('deadlineModal').classList.remove('hidden');
    }

    function closeDeadlineModal() {
      document.getElementById('deadlineModal').classList.add('hidden');
    }

    function saveQuickDeadline(e) {
      if (!allow('article.deadline')) return;
      e.preventDefault();
      if (!canManageDeadline()) return;
      const id = document.getElementById('deadlineArtId').value;
      const art = state.articles.find(x => x.id === id);
      if (!art) return;
      const prev = art.deadline || '';
      const val = document.getElementById('deadlineInput').value;
      const ts = nowTimestamp();
      const actor = getRoleActorLabel();
      art.deadline = val;
      art.deadlineBy = actor;
      art.deadlineUpdatedAt = ts;
      if (prev !== val) {
        recordDeadlineHistory(art, prev, val, actor, ts);
      }
      persistState();
      closeDeadlineModal();
      renderActiveView();
      showToast(val ? 'Đã cập nhật deadline' : 'Đã xóa deadline');
    }

    function clearQuickDeadline() {
      if (!allow('article.deadline')) return;
      document.getElementById('deadlineInput').value = '';
      saveQuickDeadline(new Event('submit'));
    }
