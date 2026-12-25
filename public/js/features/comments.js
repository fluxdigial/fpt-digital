    function renderCommentsHub() {
      const grid = document.getElementById('commentsHubGrid');
      if (!grid) return;
      const q = document.getElementById('searchInput').value.trim().toLowerCase();
      const list = state.ads.filter(a => a.name.toLowerCase().includes(q));
      grid.innerHTML = paginate('comments', list, 'commentsPager', q).map(ad => {
        const last = ad.comments[ad.comments.length - 1];
        return `
          <div class="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
            <div>
              <div class="flex items-center justify-between text-[10px] font-bold mb-1">
                <span class="text-fpt-blue">${escapeHtml(ad.channel)}</span>
                <span class="px-2 py-0.5 rounded-full border ${approvalStyle(ad.approval)}">${escapeHtml(ad.approval)}</span>
              </div>
              <h3 class="text-sm font-bold text-slate-900">${escapeHtml(ad.name)}</h3>
              <p class="text-xs text-slate-500 mt-2 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                ${last ? `<strong>${escapeHtml(last.author)}:</strong> ${escapeHtml(last.text)}` : 'Chưa có nhận xét.'}
              </p>
            </div>
            <button type="button" onclick="openCommentDrawer('${escapeHtml(ad.id)}')" class="w-full py-1.5 rounded-lg bg-blue-50 text-fpt-blue text-xs font-semibold hover:bg-blue-100">
              Mở hội thoại (${ad.comments.length})
            </button>
          </div>
        `;
      }).join('');
    }

    function openCommentDrawer(adId) {
      state.activeCommentAdId = adId;
      const ad = state.ads.find(x => x.id === adId);
      if (!ad) return;
      document.getElementById('commentAdTitle').textContent = ad.name;
      renderCommentList();
      document.getElementById('commentDrawer').classList.remove('hidden');
    }

    function closeCommentDrawer() {
      state.activeCommentAdId = null;
      document.getElementById('commentDrawer').classList.add('hidden');
    }

    function renderCommentList() {
      const ad = state.ads.find(x => x.id === state.activeCommentAdId);
      const wrap = document.getElementById('commentList');
      if (!ad || !ad.comments.length) {
        wrap.innerHTML = '<div class="text-center text-slate-400 py-8">Chưa có nhận xét nào.</div>';
        return;
      }
      wrap.innerHTML = ad.comments.map(c => `
        <div class="bg-white rounded-xl border border-slate-200 p-3">
          <div class="flex items-center justify-between text-[10px] mb-1">
            <span class="font-bold text-slate-800">${escapeHtml(c.author)} <span class="text-fpt-orange">(${escapeHtml(c.role)})</span></span>
            <span class="text-slate-400">${escapeHtml(c.time)}</span>
          </div>
          <p class="text-xs text-slate-700">${escapeHtml(c.text)}</p>
        </div>
      `).join('');
      wrap.scrollTop = wrap.scrollHeight;
    }

    function submitComment(e) {
      e.preventDefault();
      const input = document.getElementById('commentInput');
      const text = input.value.trim();
      const ad = state.ads.find(x => x.id === state.activeCommentAdId);
      if (!text || !ad) return;
      const now = new Date();
      ad.comments.push({
        author: getRoleActorLabel().split(' (')[0],
        role: ROLE_NAMES[state.role],
        text,
        time: now.toTimeString().slice(0, 5)
      });
      input.value = '';
      persistState();
      renderCommentList();
      renderActiveView();
      showToast('Đã gửi nhận xét');
    }
