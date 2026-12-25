    function toggleSidebarCollapse() {
      const sb = document.getElementById('sidebar');
      sb.classList.toggle('collapsed');
      document.getElementById('collapseIcon').classList.toggle('rotate-180', sb.classList.contains('collapsed'));
    }

    function setMobileSidebar(open) {
      document.getElementById('sidebar').classList.toggle('-translate-x-full', !open);
      document.getElementById('mobileBackdrop').classList.toggle('hidden', !open);
    }

    function toggleDensity() {
      state.density = state.density === 'compact' ? 'comfortable' : 'compact';
      applyDensity();
      persistState();
    }

    function applyDensity() {
      document.body.classList.toggle('density-compact', state.density === 'compact');
      document.body.classList.toggle('density-comfortable', state.density === 'comfortable');
      document.getElementById('densityText').textContent = state.density === 'compact' ? 'Compact' : 'Comfortable';
    }

    function toggleAdsFilter() {
      state.onlyAdsTag = !state.onlyAdsTag;
      const btn = document.getElementById('adsOnlyBtn');
      btn.className = state.onlyAdsTag
        ? 'px-2 py-1 rounded-lg border border-orange-300 bg-orange-50 text-fpt-orange text-[11px] font-bold shrink-0'
        : 'text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5';
      renderWebsiteTable();
    }

    function switchView(view) {
      if (view === 'dashboard' && !can('dashboard.view')) view = getDefaultView();
      if (view === 'users' && !can('users.manage')) view = getDefaultView();
      if (view === 'website' && !hasWebsiteAccess() && hasAdsAccess()) view = 'ads';
      if (view === 'ads' && !hasAdsAccess() && hasWebsiteAccess()) view = 'website';

      state.view = view;
      setMobileSidebar(false);
      document.getElementById('viewDashboard')?.classList.toggle('hidden', view !== 'dashboard');
      document.getElementById('viewWebsite').classList.toggle('hidden', view !== 'website');
      document.getElementById('viewAds').classList.toggle('hidden', view !== 'ads');
      document.getElementById('viewUsers')?.classList.toggle('hidden', view !== 'users');
      document.getElementById('toolbarRow')?.classList.toggle('hidden', view === 'dashboard' || view === 'users');

      const activeCls = 'sidebar-nav-btn is-active w-full flex items-center justify-between px-3 text-[13px] font-semibold';
      const idleCls = 'sidebar-nav-btn w-full flex items-center justify-between px-3 text-[13px] font-medium';
      const setNav = (id, active) => { const el = document.getElementById(id); if (el) el.className = active ? activeCls : idleCls; };
      setNav('nav-dashboard', view === 'dashboard');
      setNav('nav-website', view === 'website');
      setNav('nav-ads', view === 'ads');
      setNav('nav-users', view === 'users');

      const titleEl = document.getElementById('pageTitle');
      const pillEl = document.getElementById('pageCountPill');
      const actionBtn = document.getElementById('primaryActionBtn');
      document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('hidden', el.dataset.view !== view));
      actionBtn.classList.toggle('hidden', view === 'dashboard' || view === 'users' || !can(view === 'ads' ? 'ads.edit' : 'article.create'));

      if (view === 'dashboard') {
        titleEl.textContent = 'Dashboard báo cáo & tiến độ';
        renderDashboardView();
      } else if (view === 'website') {
        titleEl.textContent = 'Danh sách bài viết Website';
        pillEl.textContent = `${state.articles.length} bài`;
        actionBtn.textContent = '+ Thêm bài viết';
        actionBtn.onclick = () => openArticleModal();
        renderWebsiteTable();
      } else if (view === 'ads') {
        titleEl.textContent = 'Danh sách Ads & Xét duyệt';
        const pending =
          state.campaigns.filter(x => x.approval === 'Chờ duyệt').length +
          state.adsets.filter(x => x.approval === 'Chờ duyệt').length +
          state.ads.filter(x => x.approval === 'Chờ duyệt').length;
        pillEl.textContent = `${pending} chờ duyệt`;
        actionBtn.textContent = '+ Thêm Ads';
        actionBtn.onclick = () => addQuickAd();
        renderAdsView();
      } else if (view === 'users') {
        titleEl.textContent = 'Quản lý tài khoản';
        loadUsersList();
      }
      updateBadges();
    }

    function renderActiveView() {
      updateBadges();
      if (state.view === 'dashboard') renderDashboardView();
      else if (state.view === 'website') renderWebsiteTable();
      else if (state.view === 'ads') renderAdsView();
      else if (state.view === 'users') renderUsersView();
    }

    function updateBadges() {
      const total = state.articles.length;
      const pendingAds =
        state.campaigns.filter(a => a.approval === 'Chờ duyệt').length +
        state.adsets.filter(a => a.approval === 'Chờ duyệt').length +
        state.ads.filter(a => a.approval === 'Chờ duyệt').length;

      const webBadge = document.getElementById('badgeWebsiteCount');
      const adsBadge = document.getElementById('badgePendingAds');
      if (webBadge) webBadge.textContent = total;
      if (adsBadge) adsBadge.textContent = pendingAds;
    }
