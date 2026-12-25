const DASH_STATUS_META = [
  { key: 'Hoàn thành', color: '#10B981', bar: 'bg-emerald-500', badge: 'status-done' },
  { key: 'Đang viết', color: '#F59E0B', bar: 'bg-amber-500', badge: 'status-writing' },
  { key: 'Chờ duyệt', color: '#8B5CF6', bar: 'bg-violet-500', badge: 'status-review' },
  { key: 'Cần sửa', color: '#EF4444', bar: 'bg-rose-500', badge: 'status-fix' },
  { key: 'Đang lên kế hoạch', color: '#3B82F6', bar: 'bg-blue-500', badge: 'status-plan' }
];

function dashJumpWebsite({ status = '', category = '', onlyAds = false } = {}) {
  const statusEl = document.getElementById('statusFilter');
  const catEl = document.getElementById('categoryFilter');
  const searchEl = document.getElementById('searchInput');
  if (searchEl) searchEl.value = '';
  if (statusEl) statusEl.value = status;
  if (catEl) catEl.value = category;
  state.onlyAdsTag = Boolean(onlyAds);
  const btn = document.getElementById('adsOnlyBtn');
  if (btn) {
    btn.className = state.onlyAdsTag
      ? 'px-2 py-1 rounded-lg border border-orange-300 bg-orange-50 text-fpt-orange text-[11px] font-bold shrink-0'
      : 'text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5';
  }
  switchView('website');
}

function dashJumpAds(level = 'campaigns', approval = 'all') {
  const apprEl = document.getElementById('adsApprovalFilter');
  const searchEl = document.getElementById('searchInput');
  if (searchEl) searchEl.value = '';
  if (apprEl) apprEl.value = approval;
  state.adsLevel = level;
  state.selectedCampaignIds = [];
  state.selectedAdsetIds = [];
  state.selectedAdIds = [];
  state.selectedCampaignId = null;
  state.selectedAdsetId = null;
  switchView('ads');
}

function setDashPeriod(period) {
  state.dashPeriod = period;
  if (!state.dashDateRef) state.dashDateRef = new Date().toISOString().slice(0, 10);
  renderDashboardView();
}

function shiftDashPeriod(delta) {
  const ref = parseIsoDate(state.dashDateRef || new Date().toISOString().slice(0, 10));
  if (state.dashPeriod === 'day') ref.setDate(ref.getDate() + delta);
  else if (state.dashPeriod === 'week') ref.setDate(ref.getDate() + delta * 7);
  else {
    ref.setDate(1);
    ref.setMonth(ref.getMonth() + delta);
  }
  state.dashDateRef = toIsoDate(ref);
  renderDashboardView();
}

function setDashDateRef(val) {
  if (!val) return;
  state.dashDateRef = val;
  renderDashboardView();
}

function resetDashToday() {
  state.dashDateRef = new Date().toISOString().slice(0, 10);
  renderDashboardView();
}

function parseIsoDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(str || ''));
  if (!m) return new Date();
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtShortDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return '—';
  return `${m[3]}/${m[2]}`;
}

function fmtFullDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return '—';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function getMonday(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function getIsoWeekNumber(d) {
  const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
}

function getPeriodRange(period, refIso) {
  const d = parseIsoDate(refIso);
  if (period === 'day') {
    const k = toIsoDate(d);
    return { start: k, end: k, label: `Ngày ${fmtFullDate(k)}` };
  }
  if (period === 'week') {
    const mon = getMonday(d);
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
    const wk = getIsoWeekNumber(mon);
    return {
      start: toIsoDate(mon),
      end: toIsoDate(sun),
      label: `Tuần ${wk} (${fmtShortDate(toIsoDate(mon))} – ${fmtFullDate(toIsoDate(sun))})`
    };
  }
  if (period === 'month') {
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return {
      start: toIsoDate(start),
      end: toIsoDate(end),
      label: `Tháng ${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
    };
  }
  return { start: '', end: '', label: 'Toàn bộ thời gian' };
}

function collectAdsItemsWithDate() {
  const list = [];
  state.campaigns.forEach(item => list.push({ level: 'campaigns', item, date: getAdsItemReportDate('campaigns', item) }));
  state.adsets.forEach(item => list.push({ level: 'adsets', item, date: getAdsItemReportDate('adsets', item) }));
  state.ads.forEach(item => list.push({ level: 'ads', item, date: getAdsItemReportDate('ads', item) }));
  return list;
}

function countCampaignMetrics(entries) {
  let campaigns = 0, adsets = 0, ads = 0, idea = 0, pending = 0, approved = 0;
  for (const { level, item } of entries) {
    if (level === 'campaigns') campaigns++;
    else if (level === 'adsets') adsets++;
    else ads++;
    if (isAdsIdea(item)) idea++;
    if (item.approval === 'Chờ duyệt') pending++;
    if (item.approval === 'Đã duyệt') approved++;
  }
  return { campaigns, adsets, ads, idea, pending, approved, total: entries.length };
}

function buildTimeBuckets(period, refIso, allEntries) {
  const ref = parseIsoDate(refIso);
  const buckets = [];
  const mode = period === 'all' ? 'month' : period;

  if (mode === 'day') {
    for (let i = -6; i <= 0; i++) {
      const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + i);
      const iso = toIsoDate(d);
      buckets.push({ key: iso, label: fmtShortDate(iso), start: iso, end: iso, active: iso === refIso });
    }
  } else if (mode === 'week') {
    const mon = getMonday(ref);
    for (let i = -7; i <= 0; i++) {
      const s = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i * 7);
      const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 6);
      const sIso = toIsoDate(s), eIso = toIsoDate(e);
      buckets.push({
        key: sIso,
        label: `T${getIsoWeekNumber(s)}`,
        sub: `${fmtShortDate(sIso)}`,
        start: sIso,
        end: eIso,
        active: i === 0
      });
    }
  } else {
    for (let i = -5; i <= 0; i++) {
      const s = new Date(ref.getFullYear(), ref.getMonth() + i, 1);
      const e = new Date(ref.getFullYear(), ref.getMonth() + i + 1, 0);
      const sIso = toIsoDate(s), eIso = toIsoDate(e);
      buckets.push({
        key: sIso,
        label: `${String(s.getMonth() + 1).padStart(2, '0')}/${String(s.getFullYear()).slice(2)}`,
        start: sIso,
        end: eIso,
        active: period !== 'all' && i === 0
      });
    }
  }

  return buckets.map(b => {
    const matched = allEntries.filter(e => e.date && e.date >= b.start && e.date <= b.end);
    return { ...b, ...countCampaignMetrics(matched) };
  });
}

function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

function buildStatusDonutSvg(items, total) {
  const size = 148;
  const stroke = 20;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const segments = total
    ? items.filter(i => i.count > 0).map(i => {
        const len = (i.count / total) * c;
        const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${i.color}" stroke-width="${stroke}" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})" />`;
        offset += len;
        return seg;
      }).join('')
    : '';

  const doneCount = items.find(i => i.key === 'Hoàn thành')?.count || 0;
  const donePct = pct(doneCount, total);

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="shrink-0" role="img" aria-label="Biểu đồ trạng thái bài viết">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#F1F5F9" stroke-width="${stroke}" />
      ${segments}
      <text x="50%" y="46%" text-anchor="middle" dominant-baseline="middle" fill="#0F172A" font-size="22" font-weight="800">${donePct}%</text>
      <text x="50%" y="61%" text-anchor="middle" dominant-baseline="middle" fill="#64748B" font-size="10" font-weight="600">Hoàn thành</text>
    </svg>
  `;
}

function exportDashboardReportCSV() {
  if (!allow('dashboard.view')) return;
  const lines = [];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const period = state.dashPeriod || 'month';
  const refIso = state.dashDateRef || new Date().toISOString().slice(0, 10);
  const range = getPeriodRange(period, refIso);
  const allEntries = collectAdsItemsWithDate();
  const filteredEntries = period === 'all'
    ? allEntries
    : allEntries.filter(e => e.date && e.date >= range.start && e.date <= range.end);
  const cm = countCampaignMetrics(filteredEntries);
  const buckets = buildTimeBuckets(period, refIso, allEntries);

  lines.push(['BÁO CÁO CAMPAIGN / ADS', range.label, new Date().toISOString().replace('T', ' ').slice(0, 16)].map(esc).join(','));
  lines.push('');
  lines.push(['CHỈ SỐ', 'SỐ LƯỢNG'].map(esc).join(','));
  lines.push(['Số lượng chiến dịch', cm.campaigns].map(esc).join(','));
  lines.push(['Số lượng nhóm', cm.adsets].map(esc).join(','));
  lines.push(['Số lượng quảng cáo', cm.ads].map(esc).join(','));
  lines.push(['Số lượng lên ý tưởng', cm.idea].map(esc).join(','));
  lines.push(['Số lượng chờ duyệt', cm.pending].map(esc).join(','));
  lines.push(['Số lượng đã duyệt', cm.approved].map(esc).join(','));
  lines.push('');
  lines.push(['MỐC THỜI GIAN', 'CHIẾN DỊCH', 'NHÓM', 'QUẢNG CÁO', 'LÊN Ý TƯỞNG', 'CHỜ DUYỆT', 'ĐÃ DUYỆT'].map(esc).join(','));
  for (const b of buckets) {
    lines.push([b.label, b.campaigns, b.adsets, b.ads, b.idea, b.pending, b.approved].map(esc).join(','));
  }

  lines.push('');
  lines.push(['TIẾN ĐỘ BÀI VIẾT THEO CHỦ ĐỀ', 'TỔNG', 'HOÀN THÀNH', 'TỶ LỆ (%)', 'CẦN SỬA', 'QUÁ HẠN'].map(esc).join(','));
  const catMap = new Map();
  for (const a of state.articles) {
    const key = a.category || 'Khác';
    if (!catMap.has(key)) catMap.set(key, { total: 0, done: 0, fix: 0, overdue: 0 });
    const g = catMap.get(key);
    g.total++;
    if (a.status === 'Hoàn thành') g.done++;
    if (a.status === 'Cần sửa') g.fix++;
    if (a.status !== 'Hoàn thành' && getDeadlineMeta(a).state === 'overdue') g.overdue++;
  }
  for (const [k, g] of [...catMap.entries()].sort((a, b) => b[1].total - a[1].total)) {
    lines.push([k, g.total, g.done, pct(g.done, g.total), g.fix, g.overdue].map(esc).join(','));
  }

  downloadFile(`bao-cao-campaign-${new Date().toISOString().slice(0, 10)}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8;');
  showToast('Đã xuất báo cáo CSV');
}

function renderDashboardView() {
  const root = document.getElementById('dashboardContent');
  if (!root || !can('dashboard.view')) return;

  const period = state.dashPeriod || 'month';
  const refIso = state.dashDateRef || new Date().toISOString().slice(0, 10);
  const range = getPeriodRange(period, refIso);

  const allEntries = collectAdsItemsWithDate();
  const filteredEntries = period === 'all'
    ? allEntries
    : allEntries.filter(e => e.date && e.date >= range.start && e.date <= range.end);
  const cm = countCampaignMetrics(filteredEntries);
  const buckets = buildTimeBuckets(period, refIso, allEntries);
  const maxBucket = Math.max(1, ...buckets.map(b => Math.max(b.total, b.idea + b.pending + b.approved)));

  // Website articles metrics
  const articles = state.articles;
  const totalArticles = articles.length;
  const doneArticles = articles.filter(a => a.status === 'Hoàn thành').length;
  const overdueList = [];
  const soonList = [];
  for (const a of articles) {
    if (a.status === 'Hoàn thành') continue;
    const dl = getDeadlineMeta(a);
    if (dl.state === 'overdue') overdueList.push({ a, dl });
    else if (dl.state === 'soon') soonList.push({ a, dl });
  }
  const statusItems = DASH_STATUS_META.map(m => ({
    ...m,
    count: articles.filter(a => a.status === m.key).length
  }));

  const catMap = new Map();
  for (const a of articles) {
    const key = a.category || 'Khác';
    if (!catMap.has(key)) catMap.set(key, { total: 0, done: 0, fix: 0, overdue: 0 });
    const g = catMap.get(key);
    g.total++;
    if (a.status === 'Hoàn thành') g.done++;
    if (a.status === 'Cần sửa') g.fix++;
    if (a.status !== 'Hoàn thành' && getDeadlineMeta(a).state === 'overdue') g.overdue++;
  }
  const catRows = [...catMap.entries()].sort((a, b) => b[1].total - a[1].total);

  const authorMap = new Map();
  for (const a of articles) {
    const key = (a.author || 'Chưa phân công').trim();
    if (!authorMap.has(key)) authorMap.set(key, { total: 0, done: 0, inProgress: 0, fix: 0, overdue: 0 });
    const g = authorMap.get(key);
    g.total++;
    if (a.status === 'Hoàn thành') g.done++;
    else if (a.status === 'Cần sửa') g.fix++;
    else g.inProgress++;
    if (a.status !== 'Hoàn thành' && getDeadlineMeta(a).state === 'overdue') g.overdue++;
  }
  const authorRows = [...authorMap.entries()].sort((a, b) => b[1].total - a[1].total);

  const attentionMap = new Map();
  const pushAttn = (art, badgeText, badgeCls, priority) => {
    if (!attentionMap.has(art.id)) attentionMap.set(art.id, { art, badgeText, badgeCls, priority });
  };
  overdueList.sort((x, y) => new Date(x.a.deadline) - new Date(y.a.deadline))
    .forEach(({ a, dl }) => pushAttn(a, dl.label, 'bg-rose-50 text-rose-700 border-rose-200', 1));
  soonList.sort((x, y) => new Date(x.a.deadline) - new Date(y.a.deadline))
    .forEach(({ a, dl }) => pushAttn(a, dl.label, 'bg-amber-50 text-amber-800 border-amber-200', 2));
  articles.filter(a => a.status === 'Cần sửa').forEach(a => pushAttn(a, 'Cần sửa', 'bg-rose-50 text-rose-700 border-rose-200', 3));
  articles.filter(a => a.status === 'Chờ duyệt').forEach(a => pushAttn(a, 'Chờ duyệt', 'bg-violet-50 text-violet-700 border-violet-200', 4));
  const attentionList = [...attentionMap.values()].sort((a, b) => a.priority - b.priority).slice(0, 6);

  const periodBtn = (key, label) => `
    <button type="button" onclick="setDashPeriod('${key}')" class="px-3 py-1 rounded-md text-xs font-bold transition-colors ${period === key ? 'bg-white text-fpt-blue shadow-sm' : 'text-slate-600 hover:text-slate-900'}">${label}</button>
  `;

  root.innerHTML = `
    <!-- Dashboard Header & Period Controls -->
    <div class="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2.5">
      <div>
        <div class="text-xs font-bold text-slate-900 flex items-center gap-2">
          <span>Dashboard báo cáo Campaign &amp; Tiến độ</span>
          <span class="px-2 py-0.5 rounded-full bg-blue-50 text-fpt-blue border border-blue-200 text-[10px] font-bold">Admin</span>
        </div>
        <div class="text-[11px] text-slate-500 mt-0.5">Kỳ báo cáo: <strong class="text-slate-800">${escapeHtml(range.label)}</strong> · Cập nhật ${escapeHtml(nowTimestamp())}</div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
          ${periodBtn('day', 'Ngày')}
          ${periodBtn('week', 'Tuần')}
          ${periodBtn('month', 'Tháng')}
          ${periodBtn('all', 'Tất cả')}
        </div>
        ${period !== 'all' ? `
          <div class="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
            <button type="button" onclick="shiftDashPeriod(-1)" title="Kỳ trước" class="px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100">‹</button>
            <input type="date" value="${escapeHtml(refIso)}" onchange="setDashDateRef(this.value)" class="px-1.5 py-1 text-[11px] font-semibold text-slate-700 border-x border-slate-200 focus:outline-none" />
            <button type="button" onclick="shiftDashPeriod(1)" title="Kỳ sau" class="px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100">›</button>
          </div>
          <button type="button" onclick="resetDashToday()" class="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100">Hôm nay</button>
        ` : ''}
        <button type="button" onclick="exportDashboardReportCSV()" class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">Xuất CSV</button>
      </div>
    </div>

    <!-- WEBSITE CONTENT PROGRESS SECTION (FIRST) -->
    <div class="space-y-2.5">
      <div class="flex items-center justify-between px-0.5">
        <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Báo cáo nội dung Website SEO (${doneArticles}/${totalArticles} hoàn thành · ${pct(doneArticles, totalArticles)}%)</h2>
        <button type="button" onclick="dashJumpWebsite()" class="text-xs font-semibold text-fpt-blue hover:underline">Mở Danh sách bài viết →</button>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <!-- Status Donut -->
        <div class="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Phân bổ trạng thái bài viết</h3>
              <p class="text-[11px] text-slate-500">Bấm từng trạng thái để lọc danh sách bài viết.</p>
            </div>
            <span class="text-[11px] font-bold text-slate-500 tabular-nums">${totalArticles} bài</span>
          </div>
          <div class="flex flex-col sm:flex-row items-center gap-5 flex-1">
            ${buildStatusDonutSvg(statusItems, totalArticles)}
            <div class="flex-1 w-full space-y-2">
              ${statusItems.map(item => {
                const p = pct(item.count, totalArticles);
                return `
                  <button type="button" onclick="dashJumpWebsite({ status: '${escapeHtml(item.key)}' })" class="w-full text-left group">
                    <div class="flex items-center justify-between text-xs mb-1">
                      <span class="flex items-center gap-2 font-semibold text-slate-700 group-hover:text-fpt-blue">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${item.color}"></span>
                        ${escapeHtml(item.key)}
                      </span>
                      <span class="tabular-nums font-bold text-slate-900">${item.count} <span class="text-[10px] font-medium text-slate-400">(${p}%)</span></span>
                    </div>
                    <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div class="h-full rounded-full transition-all" style="width:${p}%;background:${item.color}"></div>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Category Progress -->
        <div class="xl:col-span-7 bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Tiến độ theo Chủ đề</h3>
              <p class="text-[11px] text-slate-500">Tỷ lệ hoàn thành và cảnh báo cần xử lý theo từng nhóm nội dung.</p>
            </div>
            <span class="text-[11px] font-bold text-slate-500 tabular-nums">${catRows.length} chủ đề</span>
          </div>
          <div class="space-y-2 flex-1">
            ${catRows.length ? catRows.map(([cat, g]) => {
              const p = pct(g.done, g.total);
              return `
                <button type="button" onclick="dashJumpWebsite({ category: '${escapeHtml(cat)}' })" class="w-full text-left p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-1">
                    <div class="flex items-center gap-2">
                      <span class="font-bold text-slate-800">${escapeHtml(cat)}</span>
                      ${g.overdue ? `<span class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">${g.overdue} quá hạn</span>` : ''}
                      ${g.fix ? `<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">${g.fix} cần sửa</span>` : ''}
                    </div>
                    <span class="tabular-nums text-[11px] font-bold text-slate-700">${g.done}/${g.total} <span class="text-emerald-600">(${p}%)</span></span>
                  </div>
                  <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div class="h-full rounded-full ${p === 100 ? 'bg-emerald-500' : p >= 50 ? 'bg-fpt-blue' : 'bg-fpt-orange'} transition-all" style="width:${p}%"></div>
                  </div>
                </button>
              `;
            }).join('') : `<div class="text-xs text-slate-400 py-6 text-center">Chưa có dữ liệu bài viết.</div>`}
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <!-- Attention List -->
        <div class="xl:col-span-6 bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Bài viết cần ưu tiên xử lý</h3>
              <p class="text-[11px] text-slate-500">Quá hạn, sắp đến hạn (≤48h), cần sửa hoặc chờ duyệt.</p>
            </div>
            <span class="text-[11px] font-bold text-rose-600 tabular-nums">${overdueList.length + soonList.length} hạn nóng</span>
          </div>
          <div class="divide-y divide-slate-100 flex-1">
            ${attentionList.length ? attentionList.map(({ art, badgeText, badgeCls }) => `
              <div class="py-2 flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-slate-900 truncate" title="${escapeHtml(art.title)}">${escapeHtml(art.title)}</div>
                  <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span class="px-1.5 py-0.5 rounded border font-bold ${badgeCls}">${escapeHtml(badgeText)}</span>
                    <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">${escapeHtml(art.category || 'Khác')}</span>
                    <span class="text-slate-500">${escapeHtml(art.author || '—')}</span>
                  </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  ${canManageDeadline() ? `<button type="button" onclick="openDeadlineModal('${escapeHtml(art.id)}')" class="px-1.5 py-1 rounded border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-fpt-orange">DL</button>` : ''}
                  <button type="button" onclick="openBriefDrawer('${escapeHtml(art.id)}')" class="px-1.5 py-1 rounded bg-orange-50 text-fpt-orange border border-orange-200 text-[10px] font-bold">Brief</button>
                </div>
              </div>
            `).join('') : `<div class="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center font-semibold">Không có bài viết quá hạn hoặc cần xử lý gấp.</div>`}
          </div>
        </div>

        <!-- Author Workload -->
        <div class="xl:col-span-6 bg-white rounded-xl border border-slate-200 p-4 flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Tiến độ theo Người thực hiện</h3>
              <p class="text-[11px] text-slate-500">Tổng hợp khối lượng và tỷ lệ hoàn thành bài viết.</p>
            </div>
            <span class="text-[11px] font-bold text-slate-500 tabular-nums">${authorRows.length} người</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs min-w-[420px]">
              <thead class="text-[10px] uppercase font-bold text-slate-400 border-b border-slate-200">
                <tr>
                  <th class="py-2 pr-2">Nhân sự</th>
                  <th class="py-2 px-1.5 text-center">Tổng</th>
                  <th class="py-2 px-1.5 text-center">Xong</th>
                  <th class="py-2 px-1.5 text-center">Đang làm</th>
                  <th class="py-2 px-1.5 text-center">Cần sửa</th>
                  <th class="py-2 pl-2 text-right w-28">Tỷ lệ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 tabular-nums">
                ${authorRows.map(([name, g]) => {
                  const p = pct(g.done, g.total);
                  return `
                    <tr>
                      <td class="py-2 pr-2 font-semibold text-slate-800 truncate max-w-[160px]" title="${escapeHtml(name)}">
                        ${escapeHtml(name)}
                        ${g.overdue ? `<span class="ml-1 text-[10px] text-rose-600 font-bold">(${g.overdue} trễ)</span>` : ''}
                      </td>
                      <td class="py-2 px-1.5 text-center font-bold">${g.total}</td>
                      <td class="py-2 px-1.5 text-center text-emerald-700 font-bold">${g.done}</td>
                      <td class="py-2 px-1.5 text-center text-blue-700">${g.inProgress}</td>
                      <td class="py-2 px-1.5 text-center ${g.fix ? 'text-rose-600 font-bold' : 'text-slate-400'}">${g.fix}</td>
                      <td class="py-2 pl-2 text-right">
                        <div class="flex items-center justify-end gap-1.5">
                          <div class="w-14 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div class="h-full bg-emerald-500" style="width:${p}%"></div>
                          </div>
                          <span class="font-bold text-slate-700 w-8 text-right">${p}%</span>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- CAMPAIGN REPORT: STRICTLY 6 COUNTS (SECOND) -->
    <div class="space-y-2 pt-1">
      <div class="flex items-center justify-between px-0.5">
        <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Báo cáo số lượng Campaign / Ads — ${escapeHtml(range.label)}</h2>
        <button type="button" onclick="dashJumpAds('campaigns')" class="text-xs font-semibold text-fpt-blue hover:underline">Mở Danh sách Ads →</button>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button type="button" onclick="dashJumpAds('campaigns')" class="text-left bg-white rounded-xl border border-slate-200 p-3.5 hover:border-blue-300 transition-colors">
          <div class="text-[10px] font-bold uppercase text-slate-400">Số lượng chiến dịch</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">${cm.campaigns}</div>
        </button>
        <button type="button" onclick="dashJumpAds('adsets')" class="text-left bg-white rounded-xl border border-slate-200 p-3.5 hover:border-blue-300 transition-colors">
          <div class="text-[10px] font-bold uppercase text-slate-400">Số lượng nhóm</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">${cm.adsets}</div>
        </button>
        <button type="button" onclick="dashJumpAds('ads')" class="text-left bg-white rounded-xl border border-slate-200 p-3.5 hover:border-blue-300 transition-colors">
          <div class="text-[10px] font-bold uppercase text-slate-400">Số lượng quảng cáo</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">${cm.ads}</div>
        </button>
        <button type="button" onclick="dashJumpAds('campaigns', 'Lên ý tưởng')" class="text-left bg-sky-50/60 rounded-xl border border-sky-200 p-3.5 hover:border-sky-400 transition-colors">
          <div class="text-[10px] font-bold uppercase text-sky-700">Số lượng lên ý tưởng</div>
          <div class="text-2xl font-extrabold text-sky-700 mt-1 tabular-nums">${cm.idea}</div>
        </button>
        <button type="button" onclick="dashJumpAds('campaigns', 'Chờ duyệt')" class="text-left bg-amber-50/60 rounded-xl border border-amber-200 p-3.5 hover:border-amber-400 transition-colors">
          <div class="text-[10px] font-bold uppercase text-amber-700">Số lượng chờ duyệt</div>
          <div class="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">${cm.pending}</div>
        </button>
        <button type="button" onclick="dashJumpAds('campaigns', 'Đã duyệt')" class="text-left bg-emerald-50/60 rounded-xl border border-emerald-200 p-3.5 hover:border-emerald-400 transition-colors">
          <div class="text-[10px] font-bold uppercase text-emerald-700">Số lượng duyệt</div>
          <div class="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">${cm.approved}</div>
        </button>
      </div>
    </div>

    <!-- CAMPAIGN TIME-SERIES REPORT (DAY / WEEK / MONTH) -->
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-bold text-slate-900">Biểu đồ &amp; Bảng thống kê Campaign theo ${period === 'day' ? 'Ngày (7 ngày gần nhất)' : period === 'week' ? 'Tuần (8 tuần gần nhất)' : 'Tháng (6 tháng gần nhất)'}</h2>
          <p class="text-[11px] text-slate-500">Thống kê số lượng chiến dịch, nhóm, quảng cáo, lên ý tưởng, chờ duyệt và đã duyệt.</p>
        </div>
        <div class="flex flex-wrap items-center gap-3 text-[10px] font-bold text-slate-600">
          <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-sky-500"></span>Lên ý tưởng</span>
          <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>Chờ duyệt</span>
          <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>Đã duyệt</span>
        </div>
      </div>

      <!-- Visual Column Chart -->
      <div class="px-4 pt-5 pb-3 border-b border-slate-100">
        <div class="grid gap-2 items-end" style="grid-template-columns: repeat(${buckets.length}, minmax(0, 1fr));">
          ${buckets.map(b => {
            const hIdea = Math.round((b.idea / maxBucket) * 110);
            const hPend = Math.round((b.pending / maxBucket) * 110);
            const hAppr = Math.round((b.approved / maxBucket) * 110);
            return `
              <div class="flex flex-col items-center gap-1.5">
                <div class="text-[10px] font-bold ${b.active ? 'text-fpt-blue' : 'text-slate-500'} tabular-nums">${b.total}</div>
                <div class="w-full h-[116px] flex items-end justify-center gap-0.5 sm:gap-1 px-1 rounded-lg ${b.active ? 'bg-blue-50/70 ring-1 ring-blue-200' : 'bg-slate-50/60'}">
                  <div class="w-2.5 sm:w-3.5 rounded-t bg-sky-500 transition-all" style="height:${b.idea ? Math.max(4, hIdea) : 0}px" title="Lên ý tưởng: ${b.idea}"></div>
                  <div class="w-2.5 sm:w-3.5 rounded-t bg-amber-400 transition-all" style="height:${b.pending ? Math.max(4, hPend) : 0}px" title="Chờ duyệt: ${b.pending}"></div>
                  <div class="w-2.5 sm:w-3.5 rounded-t bg-emerald-500 transition-all" style="height:${b.approved ? Math.max(4, hAppr) : 0}px" title="Đã duyệt: ${b.approved}"></div>
                </div>
                <div class="text-center leading-tight">
                  <div class="text-[10px] font-bold ${b.active ? 'text-fpt-blue' : 'text-slate-700'}">${escapeHtml(b.label)}</div>
                  ${b.sub ? `<div class="text-[9px] text-slate-400">${escapeHtml(b.sub)}</div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Summary Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs min-w-[680px]">
          <thead class="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="py-2 px-4">${period === 'day' ? 'Ngày' : period === 'week' ? 'Tuần' : 'Tháng'}</th>
              <th class="py-2 px-2 text-center">Chiến dịch</th>
              <th class="py-2 px-2 text-center">Nhóm</th>
              <th class="py-2 px-2 text-center">Quảng cáo</th>
              <th class="py-2 px-2 text-center text-sky-700">Lên ý tưởng</th>
              <th class="py-2 px-2 text-center text-amber-700">Chờ duyệt</th>
              <th class="py-2 px-4 text-center text-emerald-700">Đã duyệt</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 tabular-nums">
            ${buckets.map(b => `
              <tr class="${b.active ? 'bg-blue-50/50 font-semibold' : 'hover:bg-slate-50/90'}">
                <td class="py-2 px-4 whitespace-nowrap ${b.active ? 'text-fpt-blue font-bold' : 'text-slate-800'}">
                  ${escapeHtml(b.label)} ${b.sub ? `<span class="text-[10px] text-slate-400 font-normal">(${fmtShortDate(b.start)}–${fmtShortDate(b.end)})</span>` : ''}
                </td>
                <td class="py-2 px-2 text-center font-semibold">${b.campaigns}</td>
                <td class="py-2 px-2 text-center font-semibold">${b.adsets}</td>
                <td class="py-2 px-2 text-center font-semibold">${b.ads}</td>
                <td class="py-2 px-2 text-center font-bold text-sky-700">${b.idea}</td>
                <td class="py-2 px-2 text-center font-bold text-amber-700">${b.pending}</td>
                <td class="py-2 px-4 text-center font-bold text-emerald-700">${b.approved}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
