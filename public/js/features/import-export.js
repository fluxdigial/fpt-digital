    function downloadFile(filename, content, mime) {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

    function exportArticlesJSON() {
      downloadFile('fpt-website-articles.json', JSON.stringify({ articles: state.articles }, null, 2), 'application/json;charset=utf-8');
      showToast('Đã xuất JSON bài viết Website');
    }

    function exportArticlesCSV() {
      const headers = ['id', 'title', 'keyword', 'slug', 'url', 'category', 'status', 'outbound', 'inbound', 'links', 'note', 'author', 'createdAt', 'deadline', 'manualAdsTag'];
      const lines = [
        headers.join(','),
        ...state.articles.map(a => {
          const pair = getArticleLinkPair(a);
          const row = { ...a, outbound: pair.outbound, inbound: pair.inbound, links: a.links || formatOutboundInbound(pair.outbound, pair.inbound) };
          return headers.map(h => csvCell(row[h])).join(',');
        })
      ];
      downloadFile('fpt-website-articles.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8;');
      showToast('Đã xuất CSV bài viết Website');
    }

    function exportAdsJSON() {
      downloadFile('fpt-ads-data.json', JSON.stringify({ campaigns: state.campaigns, adsets: state.adsets, ads: state.ads }, null, 2), 'application/json;charset=utf-8');
      showToast('Đã xuất JSON dữ liệu Ads');
    }

    function exportAdsCSV() {
      const headers = ['level', 'id', 'campaignId', 'adsetId', 'name', 'channel', 'status', 'approval', 'createdAt', 'startDate', 'endDate', 'budgetDaily', 'objective', 'budgetType', 'location', 'ageMin', 'ageMax', 'optimizationGoal', 'customAudience', 'excludedAudience', 'placements', 'format', 'postId', 'cta', 'linkedArticleId', 'utm', 'copy', 'budget', 'note'];
      const rows = [
        ...state.campaigns.map(x => ({ level: 'campaigns', ...x })),
        ...state.adsets.map(x => ({ level: 'adsets', ...x })),
        ...state.ads.map(x => ({ level: 'ads', ...x }))
      ];
      const lines = [
        headers.join(','),
        ...rows.map(r => headers.map(h => csvCell(r[h])).join(','))
      ];
      downloadFile('fpt-ads-data.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8;');
      showToast('Đã xuất CSV dữ liệu Ads (3 cấp)');
    }

    // Backwards-compatible aliases
    function exportJSON() {
      downloadFile('fpt-digital-data.json', JSON.stringify({ articles: state.articles, campaigns: state.campaigns, adsets: state.adsets, ads: state.ads }, null, 2), 'application/json;charset=utf-8');
      showToast('Đã xuất JSON');
    }
    function exportCSV() { exportArticlesCSV(); }

    function triggerImport(mode) {
      if (!allow('data.manage')) return;
      state.importMode = mode;
      const input = document.getElementById('importFileInput');
      if (!input) return;
      input.accept = mode.endsWith('json') ? '.json,application/json' : '.csv,text/csv';
      input.value = '';
      input.click();
    }

    function parseCsvLine(line) {
      const out = [];
      let cur = '', inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQuotes = !inQuotes;
        else if (ch === ',' && !inQuotes) { out.push(cur); cur = ''; }
        else cur += ch;
      }
      out.push(cur);
      return out;
    }

    function validateImportedArticles(list) {
      const missing = list.filter(a => a.status === 'Hoàn thành' && !isValidUrl(a.url));
      if (missing.length) {
        showToast(`Lỗi nhập: ${missing.length} bài "Hoàn thành" thiếu URL hợp lệ`);
        return false;
      }
      return true;
    }

    function normalizeImportedArticles(list) {
      return list.map(a => ({ ...a, deadlineHistory: Array.isArray(a.deadlineHistory) ? a.deadlineHistory : [] }));
    }

    function handleImportFile(e) {
      if (!allow('data.manage')) return;
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const raw = String(reader.result || '').replace(/^\uFEFF/, '');
          const mode = state.importMode || 'json';

          if (mode === 'articles-json' || mode === 'json') {
            const parsed = JSON.parse(raw);
            const articles = Array.isArray(parsed) ? parsed : parsed.articles;
            if (Array.isArray(articles)) {
              if (!validateImportedArticles(articles)) return;
              state.articles = normalizeImportedArticles(articles);
            } else if (mode === 'articles-json') {
              return showToast('File JSON không có danh sách articles hợp lệ');
            }
            if (mode === 'json' && !Array.isArray(parsed)) {
              if (Array.isArray(parsed.campaigns)) state.campaigns = parsed.campaigns;
              if (Array.isArray(parsed.adsets)) state.adsets = parsed.adsets;
              if (Array.isArray(parsed.ads)) state.ads = parsed.ads;
            }
            if (typeof refreshCategoryFilter === 'function') refreshCategoryFilter();
            persistState();
            renderActiveView();
            return showToast(`Đã nhập ${state.articles.length} bài viết Website`);
          }

          if (mode === 'articles-csv' || mode === 'csv') {
            const lines = raw.split(/\r?\n/).filter(Boolean);
            if (lines.length < 2) return showToast('File CSV trống');
            const headers = parseCsvLine(lines[0]);
            const articles = lines.slice(1).map((line, i) => {
              const vals = parseCsvLine(line);
              const obj = {};
              headers.forEach((h, idx) => { obj[h] = vals[idx] ?? ''; });
              const pair = parseOutboundInbound(obj.links, obj.outbound, obj.inbound);
              return {
                id: obj.id || `art-imp-${Date.now()}-${i}`,
                title: obj.title || 'Bài viết nhập',
                keyword: obj.keyword || '',
                slug: obj.slug || slugify(obj.title),
                url: obj.url || '',
                category: obj.category || 'Tuyển sinh',
                status: STATUS_LIST.includes(obj.status) ? obj.status : 'Đang lên kế hoạch',
                outbound: pair.outbound,
                inbound: pair.inbound,
                links: obj.links || formatOutboundInbound(pair.outbound, pair.inbound),
                note: obj.note || '',
                author: obj.author || 'Import CSV',
                createdAt: obj.createdAt || new Date().toISOString().slice(0, 10),
                deadline: obj.deadline || '',
                deadlineBy: '',
                deadlineUpdatedAt: '',
                deadlineHistory: [],
                manualAdsTag: String(obj.manualAdsTag).toLowerCase() === 'true'
              };
            });
            if (!validateImportedArticles(articles)) return;
            state.articles = articles;
            if (typeof refreshCategoryFilter === 'function') refreshCategoryFilter();
            persistState();
            renderActiveView();
            return showToast(`Đã nhập ${state.articles.length} bài viết Website`);
          }

          if (mode === 'ads-json') {
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return showToast('File JSON Ads không hợp lệ');
            const hasAny = Array.isArray(parsed.campaigns) || Array.isArray(parsed.adsets) || Array.isArray(parsed.ads);
            if (!hasAny) return showToast('File JSON thiếu campaigns/adsets/ads');
            if (Array.isArray(parsed.campaigns)) state.campaigns = parsed.campaigns;
            if (Array.isArray(parsed.adsets)) state.adsets = parsed.adsets;
            if (Array.isArray(parsed.ads)) state.ads = parsed.ads;
            if (typeof pruneAdsSelections === 'function') pruneAdsSelections();
            persistState();
            renderActiveView();
            return showToast(`Đã nhập ${state.campaigns.length} CD, ${state.adsets.length} nhóm, ${state.ads.length} ads`);
          }

          if (mode === 'ads-csv') {
            const lines = raw.split(/\r?\n/).filter(Boolean);
            if (lines.length < 2) return showToast('File CSV trống');
            const headers = parseCsvLine(lines[0]);
            const campaigns = [], adsets = [], ads = [];
            const today = new Date().toISOString().slice(0, 10);
            lines.slice(1).forEach((line, i) => {
              const vals = parseCsvLine(line);
              const obj = {};
              headers.forEach((h, idx) => { obj[h] = vals[idx] ?? ''; });
              const lvl = String(obj.level || '').trim().toLowerCase();
              const base = {
                id: obj.id || `imp-${Date.now()}-${i}`,
                name: obj.name || 'Mục nhập CSV',
                status: obj.status || 'Lên ý tưởng',
                approval: obj.approval || 'Lên ý tưởng',
                createdAt: obj.createdAt || today
              };
              if (lvl === 'campaigns') {
                campaigns.push({
                  ...base,
                  channel: obj.channel || 'Facebook Ads',
                  objective: obj.objective || 'Tin nhắn (Messages / Leads)',
                  budgetType: obj.budgetType || 'Ngân sách chiến dịch (CBO)',
                  budgetDaily: Number(obj.budgetDaily || 0),
                  startDate: obj.startDate || today,
                  endDate: obj.endDate || today,
                  spend: 0, reach: 0, results: 0,
                  note: obj.note || ''
                });
              } else if (lvl === 'adsets') {
                adsets.push({
                  ...base,
                  campaignId: obj.campaignId || '',
                  budgetDaily: Number(obj.budgetDaily || 0),
                  optimizationGoal: obj.optimizationGoal || 'Cuộc trò chuyện qua tin nhắn',
                  billingEvent: 'IMPRESSIONS',
                  location: obj.location || 'Tỉnh Hà Tĩnh',
                  ageMin: Number(obj.ageMin || 25),
                  ageMax: Number(obj.ageMax || 55),
                  customAudience: obj.customAudience || '',
                  excludedAudience: obj.excludedAudience || '',
                  placements: obj.placements || '',
                  spend: 0, reach: 0, results: 0
                });
              } else if (lvl === 'ads') {
                ads.push({
                  ...base,
                  campaignId: obj.campaignId || '',
                  adsetId: obj.adsetId || '',
                  channel: obj.channel || 'Facebook Ads',
                  format: obj.format || 'Ảnh đơn',
                  postId: obj.postId || '',
                  cta: obj.cta || 'Gửi tin nhắn',
                  linkedArticleId: obj.linkedArticleId || null,
                  utm: obj.utm || '',
                  copy: obj.copy || '',
                  budget: obj.budget || '200.000đ/ngày',
                  comments: []
                });
              }
            });
            if (!campaigns.length && !adsets.length && !ads.length) {
              return showToast('File CSV Ads không có dữ liệu hợp lệ (cần cột level)');
            }
            if (campaigns.length) state.campaigns = campaigns;
            if (adsets.length) state.adsets = adsets;
            if (ads.length) state.ads = ads;
            if (typeof pruneAdsSelections === 'function') pruneAdsSelections();
            persistState();
            renderActiveView();
            return showToast(`Đã nhập ${campaigns.length} CD, ${adsets.length} nhóm, ${ads.length} ads`);
          }
        } catch (_) {
          showToast('File nhập không hợp lệ');
        }
      };
      reader.readAsText(file, 'UTF-8');
    }

    function resetSeedData() {
      if (!allow('data.manage')) return;
      if (!confirm('Khôi phục toàn bộ dữ liệu mẫu (Website & 3 cấp Ads)? Dữ liệu hiện tại sẽ bị ghi đè.')) return;
      state.articles = JSON.parse(JSON.stringify(SEED_ARTICLES));
      state.campaigns = JSON.parse(JSON.stringify(SEED_CAMPAIGNS));
      state.adsets = JSON.parse(JSON.stringify(SEED_ADSETS));
      state.ads = JSON.parse(JSON.stringify(SEED_ADS));
      if (typeof pruneAdsSelections === 'function') pruneAdsSelections();
      if (typeof refreshCategoryFilter === 'function') refreshCategoryFilter();
      persistState();
      renderActiveView();
      showToast('Đã khôi phục dữ liệu mẫu (Website & 3 cấp Ads)');
    }
