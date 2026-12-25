    const memoryStorage = new Map();
    const safeStorage = {
      get(key) {
        try { return window.localStorage.getItem(key); }
        catch (_) { return memoryStorage.get(key) ?? null; }
      },
      set(key, val) {
        try { window.localStorage.setItem(key, val); }
        catch (_) { memoryStorage.set(key, val); }
      }
    };

    const STORAGE_KEYS = {
      articles: 'fpt_digital_articles_v4',
      campaigns: 'fpt_digital_campaigns_v4',
      adsets: 'fpt_digital_adsets_v4',
      ads: 'fpt_digital_ads_v4',
      role: 'fpt_digital_role_v3',
      density: 'fpt_digital_density_v3'
    };
