
    // Safe storage wrapper with in-memory fallback for sandboxed iframes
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

    const STATUS_LIST = ['Hoàn thành', 'Đang lên kế hoạch', 'Đang viết', 'Chờ duyệt', 'Cần sửa'];

    const SEED_ARTICLES = [
      { id: 'art-1', title: 'Quy chế tuyển sinh Tiểu học, THCS, THPT FPT School Hà Tĩnh', keyword: 'quy chế tuyển sinh fpt school hà tĩnh', slug: 'quy-che-tuyen-sinh-tieu-hoc-thcs-thpt', url: 'https://fptschool.edu.vn/ha-tinh/quy-che-tuyen-sinh', category: 'Tuyển sinh', status: 'Hoàn thành', links: 'Out: /hoc-bong | In: 4 bài', note: 'Trang trụ cột tuyển sinh 2026', author: 'Nguyễn Văn Quyền', createdAt: '2026-01-12', deadline: '2026-12-28T17:00', deadlineBy: 'Nguyễn Văn Quyền (Quản lý)', deadlineUpdatedAt: '2026-12-20 09:00', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-2', title: 'Học bổng học thuật FPT School Hà Tĩnh 2026', keyword: 'học bổng học thuật fpt school', slug: 'hoc-bong-hoc-thuat-fpt-school', url: 'https://fptschool.edu.vn/ha-tinh/hoc-bong-hoc-thuat', category: 'Học bổng', status: 'Hoàn thành', links: 'Out: /quy-che | In: 3 bài', note: 'Cập nhật điều kiện xét điểm', author: 'Trần Minh Anh', createdAt: '2026-01-18', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-3', title: 'Học bổng Hành trình Tỏa sáng FPT School Hà Tĩnh', keyword: 'học bổng hành trình tỏa sáng', slug: 'hoc-bong-hanh-trinh-toa-sang', url: '', category: 'Học bổng', status: 'Đang viết', links: 'Out: /hoc-bong/hoc-thuat | In: 2 bài', note: 'Chờ duyệt bảng tiêu chí', author: 'Lê Thu Hà', createdAt: '2026-02-04', deadline: '2026-12-25T18:00', deadlineBy: 'Lê Thu Hà (Người viết bài)', deadlineUpdatedAt: '2026-12-19 14:20', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-4', title: 'Chương trình SMART tại FPT School Hà Tĩnh', keyword: 'chương trình smart fpt school', slug: 'chuong-trinh-smart-fpt-school', url: 'https://fptschool.edu.vn/ha-tinh/smart', category: 'Đào tạo', status: 'Hoàn thành', links: 'Out: /dao-tao/pdp | In: 3 bài', note: 'Ưu tiên traffic mùa nhập học', author: 'Nguyễn Văn Quyền', createdAt: '2026-02-10', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-5', title: 'Chương trình PDP - Phát triển cá nhân toàn diện', keyword: 'chương trình pdp fpt school', slug: 'chuong-trinh-pdp-phat-trien-ca-nhan', url: 'https://fptschool.edu.vn/ha-tinh/pdp', category: 'Đào tạo', status: 'Hoàn thành', links: 'Out: /dao-tao/smart | In: 2 bài', note: 'Bổ sung infographic kỹ năng', author: 'Trần Minh Anh', createdAt: '2026-02-15', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-6', title: 'Chương trình EN-GLOBAL tiếng Anh chuẩn quốc tế', keyword: 'en-global fpt school hà tĩnh', slug: 'chuong-trinh-en-global-tieng-anh', url: '', category: 'Ngoại ngữ', status: 'Cần sửa', links: 'Out: /hoc-bong | In: 2 bài', note: 'Kiểm tra chứng chỉ đầu ra', author: 'Phạm Đức Nam', createdAt: '2026-02-22', deadline: '2026-12-26T12:00', deadlineBy: 'Nguyễn Văn Quyền (Quản lý)', deadlineUpdatedAt: '2026-12-21 08:15', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-7', title: 'Y tế nhà trường FPT School Hà Tĩnh', keyword: 'y tế nhà trường fpt school', slug: 'y-te-nha-truong-fpt-school', url: 'https://fptschool.edu.vn/ha-tinh/y-te-hoc-duong', category: 'Đời sống', status: 'Hoàn thành', links: 'Out: /doi-song/ban-tru | In: 1 bài', note: 'Đã gắn FAQ phụ huynh', author: 'Lê Thu Hà', createdAt: '2026-03-01', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-8', title: 'Bếp ăn bán trú đạt chuẩn an toàn thực phẩm', keyword: 'bếp ăn bán trú fpt school hà tĩnh', slug: 'bep-an-ban-tru-fpt-school', url: 'https://fptschool.edu.vn/ha-tinh/bep-an-ban-tru', category: 'Bán trú', status: 'Hoàn thành', links: 'Out: /doi-song/ban-tru | In: 3 bài', note: 'Có thực đơn mẫu theo tuần', author: 'Nguyễn Văn Quyền', createdAt: '2026-03-05', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-9', title: 'Xe tuyến đưa đón học sinh FPT School Hà Tĩnh', keyword: 'xe tuyến đưa đón fpt school hà tĩnh', slug: 'xe-tuyen-dua-don-hoc-sinh', url: '', category: 'Đời sống', status: 'Chờ duyệt', links: 'Out: /tuyen-sinh/quy-che | In: 1 bài', note: 'Bổ sung lộ trình Cẩm Xuyên - Thạch Hà', author: 'Phạm Đức Nam', createdAt: '2026-03-11', deadline: '2026-12-30T17:30', deadlineBy: 'Phạm Đức Nam (Người viết bài)', deadlineUpdatedAt: '2026-12-22 10:00', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-10', title: 'Mô hình bán trú FPT School Hà Tĩnh', keyword: 'mô hình bán trú fpt school', slug: 'mo-hinh-ban-tru-fpt-school', url: 'https://fptschool.edu.vn/ha-tinh/ban-tru', category: 'Bán trú', status: 'Hoàn thành', links: 'Out: /doi-song/bep-an-ban-tru | In: 4 bài', note: 'Landing chính cho Ads bán trú', author: 'Trần Minh Anh', createdAt: '2026-03-16', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-11', title: 'Tổ hợp Giáo dục FPT Hà Tĩnh cất nóc', keyword: 'tổ hợp giáo dục fpt hà tĩnh cất nóc', slug: 'to-hop-giao-duc-fpt-ha-tinh-cat-noc', url: 'https://fptschool.edu.vn/ha-tinh/cat-noc', category: 'Sự kiện', status: 'Hoàn thành', links: 'Out: /tin-tuc/light-up-ha-tinh | In: 2 bài', note: 'PR thương hiệu địa phương', author: 'Nguyễn Văn Quyền', createdAt: '2026-03-25', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-12', title: 'Light Up Hà Tĩnh - Dấu ấn truyền thông FPT School', keyword: 'light up hà tĩnh fpt school', slug: 'light-up-ha-tinh-fpt-school', url: '', category: 'Sự kiện', status: 'Đang lên kế hoạch', links: 'Out: /tin-tuc/cat-noc-to-hop-giao-duc | In: 1 bài', note: 'Chuẩn bị album ảnh sự kiện', author: 'Lê Thu Hà', createdAt: '2026-04-02', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-13', title: 'Tuyển sinh lớp 10 FPT School Hà Tĩnh năm học 2026-2027', keyword: 'tuyển sinh lớp 10 fpt school hà tĩnh', slug: 'tuyen-sinh-lop-10-fpt-school-ha-tinh', url: 'https://fptschool.edu.vn/ha-tinh/tuyen-sinh-lop-10', category: 'Tuyển sinh', status: 'Hoàn thành', links: 'Out: /tuyen-sinh/quy-che | In: 5 bài', note: 'Chiến dịch trọng tâm Q2-Q3', author: 'Nguyễn Văn Quyền', createdAt: '2026-04-09', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-14', title: 'Cẩm nang nhập học và chuẩn bị hồ sơ cho phụ huynh', keyword: 'hồ sơ nhập học fpt school', slug: 'cam-nang-nhap-hoc-fpt-school', url: '', category: 'Tuyển sinh', status: 'Đang lên kế hoạch', links: 'Out: /doi-song/xe-tuyen | In: 1 bài', note: 'Checklist PDF sắp xuất bản', author: 'Phạm Đức Nam', createdAt: '2026-04-15', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false },
      { id: 'art-15', title: 'Câu lạc bộ trải nghiệm và ngoại khóa FPT School Hà Tĩnh', keyword: 'câu lạc bộ ngoại khóa fpt school', slug: 'cau-lac-bo-ngoai-khoa-fpt-school', url: '', category: 'Đời sống', status: 'Cần sửa', links: 'Out: /dao-tao/pdp | In: 1 bài', note: 'Cập nhật lịch CLB học kỳ mới', author: 'Trần Minh Anh', createdAt: '2026-04-20', deadline: '', deadlineBy: '', deadlineUpdatedAt: '', deadlineHistory: [], manualAdsTag: false }
    ];

    const SEED_CAMPAIGNS = [
      {
        id: 'cmp-1',
        name: '[FHT 2027-2028] Nhận diện thương hiệu & Messenger',
        channel: 'Facebook Ads',
        objective: 'Nhận diện (Awareness -> Messenger)',
        buyingType: 'Đấu giá (Auction)',
        budgetType: 'Ngân sách chiến dịch (CBO)',
        budgetDaily: 450000,
        status: 'Đang chạy',
        approval: 'Đã duyệt',
        startDate: '2026-12-10',
        endDate: '2027-03-31',
        spend: 6350000,
        reach: 61800,
        results: 412,
        note: 'Phủ sóng phụ huynh Hà Tĩnh, kéo tin nhắn tư vấn sớm.'
      },
      {
        id: 'cmp-2',
        name: '[FHT 2027-2028] Tuyển sinh Tiểu học - THCS - THPT',
        channel: 'Facebook Ads',
        objective: 'Tin nhắn (Messages / Leads)',
        buyingType: 'Đấu giá (Auction)',
        budgetType: 'Ngân sách nhóm (ABO)',
        budgetDaily: 650000,
        status: 'Chờ duyệt',
        approval: 'Chờ duyệt',
        startDate: '2026-12-26',
        endDate: '2027-05-15',
        spend: 1820000,
        reach: 15400,
        results: 89,
        note: 'Tập trung các khối 1, 2, 3, 6, 7, 10 (30 HS/lớp).'
      },
      {
        id: 'cmp-3',
        name: '[FHT Search] Học bổng & Quy chế tuyển sinh',
        channel: 'Google Ads',
        objective: 'Lưu lượng truy cập (Traffic)',
        buyingType: 'Tối đa hóa lượt nhấp',
        budgetType: 'Ngân sách chiến dịch',
        budgetDaily: 300000,
        status: 'Cần sửa',
        approval: 'Yêu cầu sửa',
        startDate: '2026-12-15',
        endDate: '2027-04-30',
        spend: 2950000,
        reach: 9800,
        results: 215,
        note: 'Bổ sung tiện ích mở rộng học bổng học thuật.'
      }
    ];

    const SEED_ADSETS = [
      {
        id: 'as-1',
        campaignId: 'cmp-1',
        name: 'Phụ huynh 28-48 · Hà Tĩnh · Quan tâm Giáo dục',
        budgetDaily: 250000,
        optimizationGoal: 'Lượt tiếp cận / Tương tác',
        billingEvent: 'IMPRESSIONS',
        location: 'Tỉnh Hà Tĩnh (TP Hà Tĩnh, Kỳ Anh, Cẩm Xuyên, Thạch Hà)',
        ageMin: 28,
        ageMax: 48,
        customAudience: 'FHT_Tương tác page + FHT_Truy cập page',
        excludedAudience: 'FHT_Đã nhắn tin page (14 ngày)',
        placements: 'Advantage+ (Bỏ In-stream)',
        status: 'Đang chạy',
        approval: 'Đã duyệt',
        spend: 3900000,
        reach: 39200,
        results: 268
      },
      {
        id: 'as-2',
        campaignId: 'cmp-1',
        name: 'Remarketing · Đã tương tác & CTA Page (9/12)',
        budgetDaily: 200000,
        optimizationGoal: 'Cuộc trò chuyện qua tin nhắn',
        billingEvent: 'IMPRESSIONS',
        location: 'Tỉnh Hà Tĩnh',
        ageMin: 25,
        ageMax: 55,
        customAudience: 'FHT_CTA + FHT_Đã nhắn tin page',
        excludedAudience: 'Đã đăng ký nhập học',
        placements: 'Feeds, Reels, Messenger (Bỏ In-stream)',
        status: 'Đang chạy',
        approval: 'Đã duyệt',
        spend: 2450000,
        reach: 22600,
        results: 144
      },
      {
        id: 'as-3',
        campaignId: 'cmp-2',
        name: 'Khối 1-2-3 & 6-7 · Phụ huynh trẻ Hà Tĩnh',
        budgetDaily: 350000,
        optimizationGoal: 'Tin nhắn mới',
        billingEvent: 'IMPRESSIONS',
        location: 'Hà Tĩnh (+25km bán kính)',
        ageMin: 27,
        ageMax: 45,
        customAudience: 'Broad + Lookalike Phụ huynh',
        excludedAudience: 'FHT_Đã nhắn tin page',
        placements: 'Manual: Feed, Story, Messenger',
        status: 'Chờ duyệt',
        approval: 'Chờ duyệt',
        spend: 1120000,
        reach: 9600,
        results: 54
      },
      {
        id: 'as-4',
        campaignId: 'cmp-2',
        name: 'Khối 10 · Học bổng & Định hướng công nghệ',
        budgetDaily: 300000,
        optimizationGoal: 'Tin nhắn mới',
        billingEvent: 'IMPRESSIONS',
        location: 'Hà Tĩnh & Bắc Nghệ An',
        ageMin: 35,
        ageMax: 55,
        customAudience: 'Quan tâm THPT / Học bổng',
        excludedAudience: '—',
        placements: 'Advantage+ (Bỏ In-stream)',
        status: 'Chờ duyệt',
        approval: 'Chờ duyệt',
        spend: 700000,
        reach: 5800,
        results: 35
      },
      {
        id: 'as-5',
        campaignId: 'cmp-3',
        name: 'Từ khóa Học bổng học thuật & Quy chế',
        budgetDaily: 300000,
        optimizationGoal: 'Lượt nhấp vào trang đích',
        billingEvent: 'CLICKS',
        location: 'Hà Tĩnh',
        ageMin: 18,
        ageMax: 65,
        customAudience: 'Search Intent: fpt school hà tĩnh',
        excludedAudience: '—',
        placements: 'Google Search & Partners',
        status: 'Cần sửa',
        approval: 'Yêu cầu sửa',
        spend: 2950000,
        reach: 9800,
        results: 215
      }
    ];

    const SEED_ADS = [
      {
        id: 'ad-1',
        adsetId: 'as-1',
        campaignId: 'cmp-1',
        name: 'Dark Post · Tổ hợp FPT Hà Tĩnh & Chương trình 2027',
        channel: 'Facebook Ads',
        format: 'Bài viết ẩn (Dark Post)',
        postId: '1221094857210041',
        cta: 'Gửi tin nhắn',
        linkedArticleId: 'art-1',
        utm: 'utm_source=fb&utm_medium=paid&utm_campaign=fht_brand_27',
        status: 'Đang chạy',
        approval: 'Đã duyệt',
        budget: '450.000đ/ngày',
        copy: 'Khám phá lộ trình học tập chuẩn FPT tại Hà Tĩnh — nhắn tin nhận tài liệu & lịch tham quan.',
        comments: [{ author: 'Nguyễn Văn Quyền', role: 'Quản lý', text: 'Nội dung chuẩn, duyệt chạy ngay.', time: 'Hôm qua' }]
      },
      {
        id: 'ad-2',
        adsetId: 'as-2',
        campaignId: 'cmp-1',
        name: 'Carousel · Mô hình & Bếp ăn bán trú FPT',
        channel: 'Facebook Ads',
        format: 'Carousel (3 thẻ)',
        postId: '1221094857210882',
        cta: 'Gửi tin nhắn',
        linkedArticleId: 'art-10',
        utm: 'utm_source=fb&utm_medium=remarketing&utm_campaign=bantru',
        status: 'Đang chạy',
        approval: 'Đã duyệt',
        budget: '200.000đ/ngày',
        copy: 'An tâm gửi con bán trú tại FPT School Hà Tĩnh với thực đơn dinh dưỡng kiểm định.',
        comments: [{ author: 'Trần Minh Anh', role: 'Nhân viên', text: 'Đã gắn UTM trỏ về /ban-tru.', time: '09:15' }]
      },
      {
        id: 'ad-3',
        adsetId: 'as-3',
        campaignId: 'cmp-2',
        name: 'Video 30s · Tuyển sinh Khối 1, 2, 3, 6, 7 (30 HS/lớp)',
        channel: 'Facebook Ads',
        format: 'Video ngắn',
        postId: '1221094857211204',
        cta: 'Gửi tin nhắn',
        linkedArticleId: 'art-13',
        utm: 'utm_source=fb&utm_medium=leads&utm_campaign=ts_khoi_nho',
        status: 'Chờ duyệt',
        approval: 'Chờ duyệt',
        budget: '350.000đ/ngày',
        copy: 'Đăng ký giữ chỗ sớm cho con tại FPT School Hà Tĩnh — sĩ số chuẩn 30 học sinh/lớp.',
        comments: [{ author: 'Lê Thu Hà', role: 'Người viết bài', text: 'Nhờ sếp duyệt kịch bản tin nhắn tự động.', time: '10:05' }]
      },
      {
        id: 'ad-4',
        adsetId: 'as-4',
        campaignId: 'cmp-2',
        name: 'Single Image · Học bổng học thuật Lớp 10',
        channel: 'Facebook Ads',
        format: 'Ảnh đơn',
        postId: '1221094857211999',
        cta: 'Tìm hiểu thêm',
        linkedArticleId: 'art-2',
        utm: 'utm_source=fb&utm_medium=leads&utm_campaign=hb_lop10',
        status: 'Chờ duyệt',
        approval: 'Chờ duyệt',
        budget: '300.000đ/ngày',
        copy: 'Săn học bổng học thuật FPT School Hà Tĩnh — cơ hội phát triển song ngữ & công nghệ.',
        comments: []
      },
      {
        id: 'ad-5',
        adsetId: 'as-5',
        campaignId: 'cmp-3',
        name: 'RSA · Học bổng & Quy chế tuyển sinh 2027',
        channel: 'Google Ads',
        format: 'Responsive Search Ad',
        postId: 'RSA-FHT-01',
        cta: 'Đăng ký ngay',
        linkedArticleId: 'art-2',
        utm: 'utm_source=google&utm_medium=cpc&utm_campaign=hb_search',
        status: 'Cần sửa',
        approval: 'Yêu cầu sửa',
        budget: '300.000đ/ngày',
        copy: 'Thông tin chính thức học bổng & quy chế tuyển sinh FPT School Hà Tĩnh.',
        comments: [{ author: 'Nguyễn Văn Quyền', role: 'Quản lý', text: 'Bổ sung thêm số liệu khẩu phần & dẫn link học bổng.', time: '10:05' }]
      }
    ];

    let state = {
      articles: [],
      campaigns: [],
      adsets: [],
      ads: [],
      adsLevel: 'campaigns',
      selectedCampaignId: null,
      selectedAdsetId: null,
      role: 'manager',
      density: 'compact',
      view: 'website',
      onlyAdsTag: false,
      draggedId: null,
      activeCommentAdId: null,
      pendingRequireUrl: null,
      importMode: 'json'
    };

    function isValidUrl(url) {
      const v = String(url || '').trim();
      if (!v) return false;
      if (v.startsWith('/')) return v.length > 1;
      try {
        const u = new URL(v);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch (_) {
        return false;
      }
    }

    function canManageDeadline() {
      return state.role === 'manager' || state.role === 'writer';
    }

    function getRoleActorLabel() {
      if (state.role === 'manager') return 'Nguyễn Văn Quyền (Quản lý)';
      if (state.role === 'writer') return 'Lê Thu Hà (Người viết bài)';
      return 'Trần Minh Anh (Nhân viên)';
    }

    function nowTimestamp() {
      return new Date().toISOString().replace('T', ' ').slice(0, 16);
    }

    function recordDeadlineHistory(art, oldDeadline, newDeadline, actor, ts) {
      if (!Array.isArray(art.deadlineHistory)) art.deadlineHistory = [];
      art.deadlineHistory.unshift({
        from: oldDeadline || 'Chưa đặt',
        to: newDeadline || 'Đã xóa',
        by: actor,
        at: ts
      });
      if (art.deadlineHistory.length > 30) art.deadlineHistory.length = 30;
    }

    function statusClass(status) {
      if (status === 'Hoàn thành') return 'status-done';
      if (status === 'Đang lên kế hoạch') return 'status-plan';
      if (status === 'Đang viết') return 'status-writing';
      if (status === 'Chờ duyệt') return 'status-review';
      return 'status-fix';
    }

    function getDeadlineMeta(art) {
      if (!art.deadline) return { state: 'none', label: '' };
      const target = new Date(art.deadline).getTime();
      if (Number.isNaN(target)) return { state: 'none', label: '' };
      const diffHours = (target - Date.now()) / (1000 * 60 * 60);
      const formatted = art.deadline.replace('T', ' ');
      if (diffHours < 0) return { state: 'overdue', label: `Quá hạn · ${formatted}` };
      if (diffHours <= 48) return { state: 'soon', label: `Sắp hạn · ${formatted}` };
      return { state: 'ok', label: `DL · ${formatted}` };
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function showToast(msg) {
      const box = document.getElementById('toastBox');
      box.textContent = msg;
      box.classList.remove('hidden');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => box.classList.add('hidden'), 2400);
    }

    function copyText(text, label, el = null) {
      if (!text) return showToast(`Không có ${label} để copy`);
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(`Đã copy ${label}`);
        if (el) {
          el.classList.remove('copy-flash');
          void el.offsetWidth;
          el.classList.add('copy-flash');
        }
      } catch (_) {
        showToast('Không thể copy trên trình duyệt này');
      } finally {
        document.body.removeChild(ta);
      }
    }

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
        : 'px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-orange-50 hover:text-fpt-orange text-[11px] font-semibold text-slate-600 shrink-0';
      renderWebsiteTable();
    }

    function changeRole(role) {
      state.role = role;
      persistState();
      renderActiveView();
      const map = { manager: 'Quản lý (Admin)', writer: 'Người viết bài (Writer)', staff: 'Nhân viên' };
      showToast(`Đang dùng quyền ${map[role] || role}`);
    }

    function switchView(view) {
      state.view = view;
      setMobileSidebar(false);
      document.getElementById('viewWebsite').classList.toggle('hidden', view !== 'website');
      document.getElementById('viewAds').classList.toggle('hidden', view !== 'ads');
      document.getElementById('viewComments').classList.toggle('hidden', view !== 'comments');

      const activeCls = 'sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold bg-blue-50 text-fpt-blue';
      const idleCls = 'sidebar-nav-btn w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900';
      document.getElementById('nav-website').className = view === 'website' ? activeCls : idleCls;
      document.getElementById('nav-ads').className = view === 'ads' ? activeCls : idleCls;
      document.getElementById('nav-comments').className = view === 'comments' ? activeCls : idleCls;

      const titleEl = document.getElementById('pageTitle');
      const pillEl = document.getElementById('pageCountPill');
      const actionBtn = document.getElementById('primaryActionBtn');

      if (view === 'website') {
        titleEl.textContent = 'Danh sách bài viết Website';
        pillEl.textContent = `${state.articles.length} bài`;
        actionBtn.textContent = '+ Thêm bài viết';
        actionBtn.onclick = () => openArticleModal();
        renderWebsiteTable();
      } else if (view === 'ads') {
        titleEl.textContent = 'Danh sách Ads & Xét duyệt';
        const pending = state.ads.filter(x => x.status === 'Chờ duyệt').length;
        pillEl.textContent = `${pending} chờ duyệt`;
        actionBtn.textContent = '+ Thêm Ads';
        actionBtn.onclick = () => addQuickAd();
        renderAdsView();
      } else {
        titleEl.textContent = 'Nhận xét nội dung Quảng cáo';
        const totalC = state.ads.reduce((s, x) => s + x.comments.length, 0);
        pillEl.textContent = `${totalC} nhận xét`;
        actionBtn.textContent = '+ Thêm bài viết';
        actionBtn.onclick = () => openArticleModal();
        renderCommentsHub();
      }
    }

    function renderActiveView() {
      updateBadges();
      if (state.view === 'website') renderWebsiteTable();
      else if (state.view === 'ads') renderAdsView();
      else renderCommentsHub();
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

    function updateBadges() {
      const total = state.articles.length;
      const done = state.articles.filter(a => a.status === 'Hoàn thành').length;
      const adsTagged = state.articles.filter(a => a.manualAdsTag || getLinkedAds(a.id).length > 0).length;
      const pendingAds =
        state.campaigns.filter(a => a.approval === 'Chờ duyệt').length +
        state.adsets.filter(a => a.approval === 'Chờ duyệt').length +
        state.ads.filter(a => a.approval === 'Chờ duyệt').length;
      const totalComments = state.ads.reduce((s, a) => s + a.comments.length, 0);

      document.getElementById('badgeWebsiteCount').textContent = total;
      document.getElementById('badgePendingAds').textContent = pendingAds;
      document.getElementById('badgeCommentsCount').textContent = totalComments;
      document.getElementById('seoProgressText').textContent = `${done}/${total}`;
      document.getElementById('seoProgressBar').style.width = total ? `${Math.round((done / total) * 100)}%` : '0%';
      document.getElementById('adsTrafficCountText').textContent = `${adsTagged} bài`;
    }

    function renderWebsiteTable() {
      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const rows = state.articles.filter(a => {
        const linked = getLinkedAds(a.id);
        const hasAds = a.manualAdsTag || linked.length > 0;
        if (state.onlyAdsTag && !hasAds) return false;
        if (!q) return true;
        return [a.title, a.keyword, a.slug, a.category, a.url, a.note].some(v => String(v || '').toLowerCase().includes(q));
      });

      const tbody = document.getElementById('websiteTableBody');
      document.getElementById('websiteEmpty').classList.toggle('hidden', rows.length > 0);

      tbody.innerHTML = rows.map(a => {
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
                  <button type="button" onclick="openArticleModal('${escapeHtml(a.id)}')" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-fpt-blue">Sửa</button>
                  <button type="button" onclick="deleteArticle('${escapeHtml(a.id)}')" class="px-1.5 py-0.5 rounded border border-slate-200 text-[10px] font-semibold text-slate-500 hover:text-rose-600">Xóa</button>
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

    function slugify(str) {
      return String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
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
      persistState();
      closeArticleModal();
      renderActiveView();
    }

    function deleteArticle(id) {
      if (!confirm('Bạn có chắc muốn xóa bài viết này?')) return;
      state.articles = state.articles.filter(x => x.id !== id);
      persistState();
      renderActiveView();
      showToast('Đã xóa bài viết');
    }

    function openDeadlineModal(articleId) {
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
      renderWebsiteTable();
      showToast(val ? 'Đã cập nhật deadline' : 'Đã xóa deadline');
    }

    function clearQuickDeadline() {
      document.getElementById('deadlineInput').value = '';
      saveQuickDeadline(new Event('submit'));
    }

    function openBriefDrawer(articleId = null) {
      const metaCard = document.getElementById('briefMetaCard');
      const linksBox = document.getElementById('briefLinksBox');
      const adsBox = document.getElementById('briefLinkedAdsBox');
      const saveBtn = document.getElementById('briefSaveExistingBtn');
      const headerTitle = document.getElementById('briefDrawerHeaderTitle');

      if (articleId) {
        const art = state.articles.find(x => x.id === articleId);
        if (art) {
          const { outbound, inbound } = getArticleLinkPair(art);
          const linkedAds = getLinkedAds(art.id);
          document.getElementById('briefArticleId').value = art.id;
          document.getElementById('briefTitle').value = art.title;
          document.getElementById('briefKeyword').value = art.keyword;
          document.getElementById('briefSlug').value = art.slug;
          document.getElementById('briefStatus').value = STATUS_LIST.includes(art.status) ? art.status : 'Đang lên kế hoạch';
          document.getElementById('briefUrl').value = art.url || '';
          document.getElementById('briefOutline').value = art.note || '';
          headerTitle.textContent = 'Brief chi tiết bài viết';

          metaCard.innerHTML = `
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded border text-[10px] font-bold ${statusClass(art.status)}">${escapeHtml(art.status)}</span>
              <span class="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-700">${escapeHtml(art.category)}</span>
              ${(art.manualAdsTag || linkedAds.length) ? `<span class="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">⚡ Ads Traffic</span>` : ''}
            </div>
            <div class="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600">
              <div><strong class="text-slate-800">Người tạo:</strong> ${escapeHtml(art.author || '—')}</div>
              <div><strong class="text-slate-800">Ngày tạo:</strong> ${escapeHtml(art.createdAt || '—')}</div>
              <div class="col-span-2"><strong class="text-slate-800">Deadline:</strong> ${escapeHtml(art.deadline ? art.deadline.replace('T', ' ') : 'Chưa đặt')}</div>
            </div>
          `;
          metaCard.classList.remove('hidden');

          document.getElementById('briefOutboundVal').textContent = outbound || '—';
          document.getElementById('briefInboundVal').textContent = inbound || '—';
          linksBox.classList.remove('hidden');

          adsBox.innerHTML = `<div class="text-[10px] font-bold uppercase text-fpt-orange">Chiến dịch Ads liên kết (${linkedAds.length})</div>` +
            (linkedAds.length
              ? linkedAds.map(ad => `<div class="text-[11px] text-slate-700">• <strong>${escapeHtml(ad.name)}</strong> — ${escapeHtml(ad.status)} (${escapeHtml(ad.budget)})</div>`).join('')
              : `<div class="text-[11px] text-slate-500">Chưa gắn chiến dịch quảng cáo nào.</div>`);
          adsBox.classList.remove('hidden');

          saveBtn.classList.remove('hidden');
        }
      } else {
        document.getElementById('briefArticleId').value = '';
        headerTitle.textContent = 'Lên nội dung / Brief SEO mới';
        metaCard.classList.add('hidden');
        linksBox.classList.add('hidden');
        adsBox.classList.add('hidden');
        saveBtn.classList.add('hidden');
      }

      toggleBriefUrlRequired();
      evaluateCannibalization();
      document.getElementById('briefDrawer').classList.remove('hidden');
    }

    function saveBriefToExistingArticle() {
      const id = document.getElementById('briefArticleId').value;
      const art = state.articles.find(x => x.id === id);
      if (!art) return;
      const status = document.getElementById('briefStatus').value;
      const urlVal = document.getElementById('briefUrl').value.trim();
      if (status === 'Hoàn thành' && !isValidUrl(urlVal)) {
        state.pendingRequireUrl = { mode: 'brief' };
        document.getElementById('requireUrlArticleTitle').textContent = document.getElementById('briefTitle').value.trim() || art.title;
        document.getElementById('requireUrlInput').value = urlVal;
        document.getElementById('requireUrlError').classList.add('hidden');
        document.getElementById('requireUrlModal').classList.remove('hidden');
        return;
      }
      art.title = document.getElementById('briefTitle').value.trim() || art.title;
      art.keyword = document.getElementById('briefKeyword').value.trim();
      art.slug = document.getElementById('briefSlug').value.trim() || art.slug;
      art.status = status;
      art.url = urlVal;
      art.note = document.getElementById('briefOutline').value.trim();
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
      document.getElementById('briefUrl').placeholder = isDone ? 'Bắt buộc nhập URL hợp lệ...' : 'https://fptschool.edu.vn/...';
    }

    function evaluateCannibalization() {
      const kw = (document.getElementById('briefKeyword').value || '').trim().toLowerCase();
      const title = (document.getElementById('briefTitle').value || '').trim().toLowerCase();
      const box = document.getElementById('cannibalResult');
      if (!kw && !title) {
        box.className = 'p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600';
        box.textContent = 'Nhập từ khóa hoặc tiêu đề để kiểm tra trùng intent với 15 bài hiện tại.';
        return;
      }
      const matches = state.articles.filter(a =>
        (kw && a.keyword.toLowerCase().includes(kw)) ||
        (title && a.title.toLowerCase().includes(title.slice(0, 18)))
      );
      if (matches.length) {
        box.className = 'p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900';
        box.innerHTML = `<strong>Cảnh báo trùng Intent (${matches.length}):</strong> ${matches.slice(0, 2).map(m => escapeHtml(m.title)).join(' | ')}`;
      } else {
        box.className = 'p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900';
        box.textContent = 'Chưa phát hiện trùng intent với danh sách bài hiện tại.';
      }
    }

    function copyBriefPack() {
      const txt = `H1: ${document.getElementById('briefTitle').value}\nKeyword: ${document.getElementById('briefKeyword').value}\nSlug: ${document.getElementById('briefSlug').value}\nURL: ${document.getElementById('briefUrl').value}\nOutline:\n${document.getElementById('briefOutline').value}`;
      copyText(txt, 'Brief hoàn chỉnh');
    }

    function createArticleFromBrief() {
      const title = document.getElementById('briefTitle').value.trim();
      if (!title) return showToast('Vui lòng nhập tiêu đề H1');
      const status = document.getElementById('briefStatus').value;
      const urlVal = document.getElementById('briefUrl').value.trim();
      if (status === 'Hoàn thành' && !isValidUrl(urlVal)) {
        state.pendingRequireUrl = { mode: 'brief' };
        document.getElementById('requireUrlArticleTitle').textContent = title;
        document.getElementById('requireUrlInput').value = urlVal;
        document.getElementById('requireUrlError').classList.add('hidden');
        document.getElementById('requireUrlModal').classList.remove('hidden');
        return;
      }
      commitBriefArticleCreate();
    }

    function commitBriefArticleCreate() {
      const title = document.getElementById('briefTitle').value.trim();
      const slug = document.getElementById('briefSlug').value.trim() || slugify(title);
      const status = document.getElementById('briefStatus').value;
      const urlVal = document.getElementById('briefUrl').value.trim();
      state.articles.unshift({
        id: 'art-' + Date.now(),
        title,
        keyword: document.getElementById('briefKeyword').value.trim(),
        slug,
        url: urlVal,
        category: 'Tuyển sinh',
        status,
        links: '',
        note: document.getElementById('briefOutline').value.trim(),
        author: getRoleActorLabel(),
        createdAt: new Date().toISOString().slice(0, 10),
        deadline: '',
        deadlineBy: '',
        deadlineUpdatedAt: '',
        deadlineHistory: [],
        manualAdsTag: false
      });
      persistState();
      closeBriefDrawer();
      switchView('website');
      showToast('Đã tạo bài viết từ Brief SEO');
    }

    function approvalStyle(status) {
      if (status === 'Đã duyệt') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      if (status === 'Yêu cầu sửa') return 'bg-rose-50 text-rose-700 border-rose-200';
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }

    function fmtVnd(n) {
      return Number(n || 0).toLocaleString('vi-VN') + 'đ';
    }

    function setAdsLevel(level, campaignId = null, adsetId = null) {
      state.adsLevel = level;
      if (level === 'campaigns') {
        state.selectedCampaignId = null;
        state.selectedAdsetId = null;
      } else if (level === 'adsets') {
        if (campaignId !== null) state.selectedCampaignId = campaignId;
        state.selectedAdsetId = null;
      } else if (level === 'ads') {
        if (campaignId !== null) state.selectedCampaignId = campaignId;
        if (adsetId !== null) state.selectedAdsetId = adsetId;
      }
      renderAdsView();
    }

    function renderAdsView() {
      const notice = document.getElementById('roleNotice');
      const isMgr = state.role === 'manager';
      notice.className = isMgr
        ? 'rounded-xl px-3.5 py-2 border text-xs flex flex-wrap items-center justify-between gap-2 bg-blue-50 border-blue-200 text-blue-900'
        : 'rounded-xl px-3.5 py-2 border text-xs flex flex-wrap items-center justify-between gap-2 bg-slate-100 border-slate-200 text-slate-700';
      notice.innerHTML = isMgr
        ? '<span><strong>Chế độ Quản lý:</strong> Có quyền Duyệt, Yêu cầu sửa, Hoàn tác và chỉnh Cấu hình ở cả 3 cấp (Chiến dịch · Nhóm · Quảng cáo).</span>'
        : '<span><strong>Chế độ Nhân viên / Writer:</strong> Xem cấu hình, gửi nhận xét; chuyển sang Quản lý để xét duyệt.</span>';

      const totalSpend = state.campaigns.reduce((s, c) => s + Number(c.spend || 0), 0);
      const totalReach = state.campaigns.reduce((s, c) => s + Number(c.reach || 0), 0);
      const totalResults = state.campaigns.reduce((s, c) => s + Number(c.results || 0), 0);
      const pendingCount =
        state.campaigns.filter(x => x.approval === 'Chờ duyệt').length +
        state.adsets.filter(x => x.approval === 'Chờ duyệt').length +
        state.ads.filter(x => x.approval === 'Chờ duyệt').length;

      document.getElementById('adsKpiStrip').innerHTML = `
        <div class="bg-white rounded-xl border border-slate-200 p-3">
          <div class="text-[10px] font-bold uppercase text-slate-400">Tổng chi tiêu</div>
          <div class="text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">${fmtVnd(totalSpend)}</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-3">
          <div class="text-[10px] font-bold uppercase text-slate-400">Tổng tiếp cận</div>
          <div class="text-base font-extrabold text-fpt-blue mt-0.5 tabular-nums">${totalReach.toLocaleString('vi-VN')}</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-3">
          <div class="text-[10px] font-bold uppercase text-slate-400">Kết quả / Tin nhắn</div>
          <div class="text-base font-extrabold text-emerald-600 mt-0.5 tabular-nums">${totalResults.toLocaleString('vi-VN')}</div>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-3">
          <div class="text-[10px] font-bold uppercase text-slate-400">Mục chờ duyệt</div>
          <div class="text-base font-extrabold text-fpt-orange mt-0.5 tabular-nums">${pendingCount} mục</div>
        </div>
      `;

      const levels = ['campaigns', 'adsets', 'ads'];
      levels.forEach(lvl => {
        const el = document.getElementById('adsTab-' + lvl);
        el.className = state.adsLevel === lvl
          ? 'px-3 py-1 rounded-md text-xs font-bold bg-white text-fpt-blue shadow-sm'
          : 'px-3 py-1 rounded-md text-xs font-semibold text-slate-600 hover:text-slate-900';
      });
      document.getElementById('cntCampaigns').textContent = state.campaigns.length;
      document.getElementById('cntAdsets').textContent = state.adsets.length;
      document.getElementById('cntAds').textContent = state.ads.length;

      const cmp = state.campaigns.find(c => c.id === state.selectedCampaignId);
      const as = state.adsets.find(s => s.id === state.selectedAdsetId);
      const bc = [`<button type="button" onclick="setAdsLevel('campaigns')" class="hover:text-fpt-blue font-semibold">Tất cả Chiến dịch</button>`];
      if (cmp) bc.push(`<span>/</span><button type="button" onclick="setAdsLevel('adsets', '${cmp.id}')" class="hover:text-fpt-blue font-semibold text-slate-700 truncate max-w-[180px]">${escapeHtml(cmp.name)}</button>`);
      if (as) bc.push(`<span>/</span><span class="font-semibold text-fpt-orange truncate max-w-[180px]">${escapeHtml(as.name)}</span>`);
      document.getElementById('adsBreadcrumb').innerHTML = bc.join(' ');

      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const apprFilter = document.getElementById('adsApprovalFilter').value;
      const thead = document.getElementById('adsTableHead');
      const tbody = document.getElementById('adsTableBody');
      const empty = document.getElementById('adsEmpty');

      if (state.adsLevel === 'campaigns') {
        thead.innerHTML = `
          <tr>
            <th class="py-2 px-3">Chiến dịch & Kênh</th>
            <th class="py-2 px-2">Mục tiêu / Ngân sách</th>
            <th class="py-2 px-2">Nhóm / Ads</th>
            <th class="py-2 px-2">Chi tiêu / Kết quả</th>
            <th class="py-2 px-2">Duyệt</th>
            <th class="py-2 px-3 text-right">Cấu hình & Thao tác</th>
          </tr>
        `;
        const rows = state.campaigns.filter(c =>
          (apprFilter === 'all' || c.approval === apprFilter) &&
          (!q || c.name.toLowerCase().includes(q) || c.channel.toLowerCase().includes(q))
        );
        empty.classList.toggle('hidden', rows.length > 0);
        tbody.innerHTML = rows.map(c => {
          const asCount = state.adsets.filter(s => s.campaignId === c.id).length;
          const adCount = state.ads.filter(a => a.campaignId === c.id).length;
          return `
            <tr class="hover:bg-slate-50/90">
              <td class="py-2.5 px-3">
                <button type="button" onclick="setAdsLevel('adsets', '${c.id}')" class="font-bold text-slate-900 hover:text-fpt-blue text-left block">${escapeHtml(c.name)}</button>
                <div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(c.channel)} · ${escapeHtml(c.startDate)} → ${escapeHtml(c.endDate)}</div>
              </td>
              <td class="py-2.5 px-2">
                <div class="font-semibold text-slate-700">${escapeHtml(c.objective)}</div>
                <div class="text-[10px] text-slate-500">${escapeHtml(c.budgetType)} · <strong>${fmtVnd(c.budgetDaily)}/ngày</strong></div>
              </td>
              <td class="py-2.5 px-2 whitespace-nowrap">
                <button type="button" onclick="setAdsLevel('adsets', '${c.id}')" class="px-2 py-0.5 rounded bg-blue-50 text-fpt-blue font-bold text-[10px] mr-1">${asCount} nhóm</button>
                <span class="text-[10px] text-slate-500">${adCount} ads</span>
              </td>
              <td class="py-2.5 px-2 tabular-nums">
                <div class="font-bold text-slate-800">${fmtVnd(c.spend)}</div>
                <div class="text-[10px] text-emerald-700">${Number(c.results || 0).toLocaleString('vi-VN')} kết quả</div>
              </td>
              <td class="py-2.5 px-2 whitespace-nowrap">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${approvalStyle(c.approval)}">${escapeHtml(c.approval)}</span>
              </td>
              <td class="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                <button type="button" onclick="openAdsConfigDrawer('campaigns', '${c.id}')" class="px-2 py-1 rounded border border-slate-200 text-[10px] font-semibold hover:text-fpt-blue">Cấu hình</button>
                ${isMgr ? `
                  <button type="button" onclick="setLevelApproval('campaigns', '${c.id}', 'Đã duyệt')" class="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold">Duyệt</button>
                  <button type="button" onclick="setLevelApproval('campaigns', '${c.id}', 'Yêu cầu sửa')" class="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold">Sửa</button>
                ` : ''}
              </td>
            </tr>
          `;
        }).join('');
      } else if (state.adsLevel === 'adsets') {
        thead.innerHTML = `
          <tr>
            <th class="py-2 px-3">Nhóm chiến dịch</th>
            <th class="py-2 px-2">Tệp & Vị trí</th>
            <th class="py-2 px-2">Tối ưu & Placements</th>
            <th class="py-2 px-2">Ngân sách / KQ</th>
            <th class="py-2 px-2">Duyệt</th>
            <th class="py-2 px-3 text-right">Cấu hình & Thao tác</th>
          </tr>
        `;
        const rows = state.adsets.filter(s =>
          (!state.selectedCampaignId || s.campaignId === state.selectedCampaignId) &&
          (apprFilter === 'all' || s.approval === apprFilter) &&
          (!q || s.name.toLowerCase().includes(q) || s.location.toLowerCase().includes(q))
        );
        empty.classList.toggle('hidden', rows.length > 0);
        tbody.innerHTML = rows.map(s => {
          const cmpName = (state.campaigns.find(c => c.id === s.campaignId) || {}).name || '—';
          const adCount = state.ads.filter(a => a.adsetId === s.id).length;
          return `
            <tr class="hover:bg-slate-50/90">
              <td class="py-2.5 px-3">
                <button type="button" onclick="setAdsLevel('ads', '${s.campaignId}', '${s.id}')" class="font-bold text-slate-900 hover:text-fpt-blue text-left block">${escapeHtml(s.name)}</button>
                <div class="text-[10px] text-slate-400 truncate max-w-[260px]">Camp: ${escapeHtml(cmpName)}</div>
              </td>
              <td class="py-2.5 px-2">
                <div class="font-semibold text-slate-700">${escapeHtml(s.location)} · ${s.ageMin}-${s.ageMax}t</div>
                <div class="text-[10px] text-slate-500 truncate max-w-[220px]">Audience: ${escapeHtml(s.customAudience)}</div>
              </td>
              <td class="py-2.5 px-2">
                <div class="font-semibold text-slate-700">${escapeHtml(s.optimizationGoal)}</div>
                <div class="text-[10px] text-slate-500">${escapeHtml(s.placements)}</div>
              </td>
              <td class="py-2.5 px-2 tabular-nums">
                <div class="font-bold text-slate-800">${fmtVnd(s.budgetDaily)}/ngày</div>
                <div class="text-[10px] text-emerald-700">${Number(s.results || 0).toLocaleString('vi-VN')} KQ · <button type="button" onclick="setAdsLevel('ads', '${s.campaignId}', '${s.id}')" class="underline text-fpt-blue font-semibold">${adCount} ads</button></div>
              </td>
              <td class="py-2.5 px-2 whitespace-nowrap">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${approvalStyle(s.approval)}">${escapeHtml(s.approval)}</span>
              </td>
              <td class="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                <button type="button" onclick="openAdsConfigDrawer('adsets', '${s.id}')" class="px-2 py-1 rounded border border-slate-200 text-[10px] font-semibold hover:text-fpt-blue">Cấu hình</button>
                ${isMgr ? `
                  <button type="button" onclick="setLevelApproval('adsets', '${s.id}', 'Đã duyệt')" class="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold">Duyệt</button>
                  <button type="button" onclick="setLevelApproval('adsets', '${s.id}', 'Yêu cầu sửa')" class="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold">Sửa</button>
                ` : ''}
              </td>
            </tr>
          `;
        }).join('');
      } else {
        thead.innerHTML = `
          <tr>
            <th class="py-2 px-3">Quảng cáo & Định dạng</th>
            <th class="py-2 px-2">Post ID / CTA / UTM</th>
            <th class="py-2 px-2">Landing SEO</th>
            <th class="py-2 px-2">Duyệt</th>
            <th class="py-2 px-3 text-right">Cấu hình & Nhận xét</th>
          </tr>
        `;
        const rows = state.ads.filter(ad =>
          (!state.selectedAdsetId || ad.adsetId === state.selectedAdsetId) &&
          (!state.selectedCampaignId || ad.campaignId === state.selectedCampaignId) &&
          (apprFilter === 'all' || ad.approval === apprFilter) &&
          (!q || ad.name.toLowerCase().includes(q) || ad.copy.toLowerCase().includes(q))
        );
        empty.classList.toggle('hidden', rows.length > 0);
        tbody.innerHTML = rows.map(ad => {
          const art = state.articles.find(x => x.id === ad.linkedArticleId);
          return `
            <tr class="hover:bg-slate-50/90">
              <td class="py-2.5 px-3">
                <div class="font-bold text-slate-900">${escapeHtml(ad.name)}</div>
                <div class="text-[10px] text-fpt-blue font-semibold">${escapeHtml(ad.channel)} · ${escapeHtml(ad.format)}</div>
                <div class="text-[11px] text-slate-600 mt-1 line-clamp-1">${escapeHtml(ad.copy)}</div>
              </td>
              <td class="py-2.5 px-2">
                <div class="text-[10px] font-mono text-slate-700">ID: ${escapeHtml(ad.postId || '—')}</div>
                <div class="text-[10px] text-slate-500">CTA: <strong>${escapeHtml(ad.cta)}</strong></div>
                <div class="text-[10px] font-mono text-slate-400 truncate max-w-[210px]">${escapeHtml(ad.utm || '—')}</div>
              </td>
              <td class="py-2.5 px-2">
                <div class="text-[11px] text-slate-700 truncate max-w-[200px]">${escapeHtml(art ? art.title : 'Chưa liên kết')}</div>
              </td>
              <td class="py-2.5 px-2 whitespace-nowrap">
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${approvalStyle(ad.approval)}">${escapeHtml(ad.approval)}</span>
              </td>
              <td class="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                <button type="button" onclick="openAdsConfigDrawer('ads', '${ad.id}')" class="px-2 py-1 rounded border border-slate-200 text-[10px] font-semibold hover:text-fpt-blue">Cấu hình</button>
                <button type="button" onclick="openCommentDrawer('${ad.id}')" class="px-2 py-1 rounded bg-blue-50 text-fpt-blue text-[10px] font-semibold">Chat (${ad.comments.length})</button>
                ${isMgr ? `
                  <button type="button" onclick="setLevelApproval('ads', '${ad.id}', 'Đã duyệt')" class="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold">Duyệt</button>
                  <button type="button" onclick="setLevelApproval('ads', '${ad.id}', 'Yêu cầu sửa')" class="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold">Sửa</button>
                ` : ''}
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    function setLevelApproval(level, id, approval) {
      if (state.role !== 'manager') return;
      const list = state[level];
      const item = list.find(x => x.id === id);
      if (!item) return;
      item.approval = approval;
      if (approval === 'Đã duyệt') item.status = 'Đang chạy';
      if (approval === 'Yêu cầu sửa') item.status = 'Cần sửa';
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

      const labelMap = { campaigns: 'Chiến dịch', adsets: 'Nhóm chiến dịch', ads: 'Quảng cáo' };
      document.getElementById('adsConfigEyebrow').textContent = id ? `Chỉnh sửa ${labelMap[level]}` : `Tạo mới ${labelMap[level]}`;
      document.getElementById('adsConfigTitle').textContent = `Cấu hình cơ bản — ${labelMap[level]}`;

      const cmpSel = document.getElementById('cfgAsCampaignId');
      cmpSel.innerHTML = state.campaigns.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

      const asSel = document.getElementById('cfgAdAdsetId');
      asSel.innerHTML = state.adsets.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');

      const artSel = document.getElementById('cfgLinkedArticleId');
      artSel.innerHTML = `<option value="">-- Không liên kết --</option>` +
        state.articles.map(a => `<option value="${a.id}">${escapeHtml(a.title)}</option>`).join('');

      if (level === 'campaigns') {
        const c = state.campaigns.find(x => x.id === id);
        document.getElementById('cfgName').value = c ? c.name : '';
        document.getElementById('cfgChannel').value = c ? c.channel : 'Facebook Ads';
        document.getElementById('cfgObjective').value = c ? c.objective : 'Tin nhắn (Messages / Leads)';
        document.getElementById('cfgBudgetType').value = c ? c.budgetType : 'Ngân sách chiến dịch (CBO)';
        document.getElementById('cfgCmpBudget').value = c ? c.budgetDaily : 300000;
        document.getElementById('cfgStartDate').value = c ? c.startDate : '2026-12-25';
        document.getElementById('cfgEndDate').value = c ? c.endDate : '2027-05-30';
        document.getElementById('cfgCmpNote').value = c ? c.note : '';
        document.getElementById('cfgRunStatus').value = c ? c.status : 'Chờ duyệt';
        document.getElementById('cfgApproval').value = c ? c.approval : 'Chờ duyệt';
      } else if (level === 'adsets') {
        const s = state.adsets.find(x => x.id === id);
        document.getElementById('cfgName').value = s ? s.name : '';
        cmpSel.value = s ? s.campaignId : (state.selectedCampaignId || (state.campaigns[0] && state.campaigns[0].id) || '');
        document.getElementById('cfgAsBudget').value = s ? s.budgetDaily : 200000;
        document.getElementById('cfgOptGoal').value = s ? s.optimizationGoal : 'Cuộc trò chuyện qua tin nhắn';
        document.getElementById('cfgLocation').value = s ? s.location : 'Tỉnh Hà Tĩnh';
        document.getElementById('cfgAgeMin').value = s ? s.ageMin : 25;
        document.getElementById('cfgAgeMax').value = s ? s.ageMax : 50;
        document.getElementById('cfgCustomAudience').value = s ? s.customAudience : 'FHT_Tương tác page';
        document.getElementById('cfgExcludedAudience').value = s ? s.excludedAudience : 'FHT_Đã nhắn tin page';
        document.getElementById('cfgPlacements').value = s ? s.placements : 'Advantage+ (Bỏ In-stream)';
        document.getElementById('cfgRunStatus').value = s ? s.status : 'Chờ duyệt';
        document.getElementById('cfgApproval').value = s ? s.approval : 'Chờ duyệt';
      } else {
        const ad = state.ads.find(x => x.id === id);
        document.getElementById('cfgName').value = ad ? ad.name : '';
        asSel.value = ad ? ad.adsetId : (state.selectedAdsetId || (state.adsets[0] && state.adsets[0].id) || '');
        document.getElementById('cfgFormat').value = ad ? ad.format : 'Bài viết ẩn (Dark Post)';
        document.getElementById('cfgPostId').value = ad ? ad.postId : '';
        document.getElementById('cfgCta').value = ad ? ad.cta : 'Gửi tin nhắn';
        artSel.value = ad ? (ad.linkedArticleId || '') : '';
        document.getElementById('cfgUtm').value = ad ? ad.utm : 'utm_source=fb&utm_medium=paid&utm_campaign=fht_27';
        document.getElementById('cfgCopy').value = ad ? ad.copy : '';
        document.getElementById('cfgRunStatus').value = ad ? ad.status : 'Chờ duyệt';
        document.getElementById('cfgApproval').value = ad ? ad.approval : 'Chờ duyệt';
        syncAdCampaignFromAdset();
      }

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
      const level = document.getElementById('cfgLevel').value;
      const id = document.getElementById('cfgId').value;
      const name = document.getElementById('cfgName').value.trim();
      const status = document.getElementById('cfgRunStatus').value;
      const approval = document.getElementById('cfgApproval').value;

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
          approval
        };
        const existing = state.campaigns.find(x => x.id === id);
        if (existing) Object.assign(existing, payload);
        else state.campaigns.unshift({ id: 'cmp-' + Date.now(), spend: 0, reach: 0, results: 0, ...payload });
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
          approval
        };
        const existing = state.adsets.find(x => x.id === id);
        if (existing) Object.assign(existing, payload);
        else state.adsets.unshift({ id: 'as-' + Date.now(), billingEvent: 'IMPRESSIONS', spend: 0, reach: 0, results: 0, ...payload });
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
          approval
        };
        const existing = state.ads.find(x => x.id === id);
        if (existing) Object.assign(existing, payload);
        else state.ads.unshift({ id: 'ad-' + Date.now(), comments: [], ...payload });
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

    function renderCommentsHub() {
      document.getElementById('commentsHubGrid').innerHTML = state.ads.map(ad => {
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
        role: state.role === 'manager' ? 'Quản lý' : state.role === 'writer' ? 'Người viết bài' : 'Nhân viên',
        text,
        time: now.toTimeString().slice(0, 5)
      });
      input.value = '';
      persistState();
      renderCommentList();
      renderActiveView();
      showToast('Đã gửi nhận xét');
    }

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

    function exportJSON() {
      downloadFile('fpt-digital-data.json', JSON.stringify({ articles: state.articles, campaigns: state.campaigns, adsets: state.adsets, ads: state.ads }, null, 2), 'application/json;charset=utf-8');
      showToast('Đã xuất JSON');
    }

    function exportCSV() {
      const headers = ['id', 'title', 'keyword', 'slug', 'url', 'category', 'status', 'outbound', 'inbound', 'links', 'note', 'author', 'createdAt', 'deadline', 'manualAdsTag'];
      const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [
        headers.join(','),
        ...state.articles.map(a => {
          const pair = getArticleLinkPair(a);
          const row = { ...a, outbound: pair.outbound, inbound: pair.inbound, links: a.links || formatOutboundInbound(pair.outbound, pair.inbound) };
          return headers.map(h => esc(row[h])).join(',');
        })
      ];
      downloadFile('fpt-digital-articles.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8;');
      showToast('Đã xuất CSV');
    }

    function triggerImport(mode) {
      state.importMode = mode;
      const input = document.getElementById('importFileInput');
      input.accept = mode === 'json' ? '.json,application/json' : '.csv,text/csv';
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

    function handleImportFile(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const raw = String(reader.result || '').replace(/^\uFEFF/, '');
          if (state.importMode === 'json') {
            const parsed = JSON.parse(raw);
            const articles = Array.isArray(parsed) ? parsed : parsed.articles;
            if (!Array.isArray(articles) || !validateImportedArticles(articles)) return;
            state.articles = articles.map(a => ({ ...a, deadlineHistory: Array.isArray(a.deadlineHistory) ? a.deadlineHistory : [] }));
            if (!Array.isArray(parsed)) {
              if (Array.isArray(parsed.campaigns)) state.campaigns = parsed.campaigns;
              if (Array.isArray(parsed.adsets)) state.adsets = parsed.adsets;
              if (Array.isArray(parsed.ads)) state.ads = parsed.ads;
            }
          } else {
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
          }
          persistState();
          renderActiveView();
          showToast(`Đã nhập ${state.articles.length} bài viết`);
        } catch (_) {
          showToast('File nhập không hợp lệ');
        }
      };
      reader.readAsText(file, 'UTF-8');
    }

    function resetSeedData() {
      if (!confirm('Khôi phục toàn bộ dữ liệu mẫu (Website & 3 cấp Ads)? Dữ liệu hiện tại sẽ bị ghi đè.')) return;
      state.articles = JSON.parse(JSON.stringify(SEED_ARTICLES));
      state.campaigns = JSON.parse(JSON.stringify(SEED_CAMPAIGNS));
      state.adsets = JSON.parse(JSON.stringify(SEED_ADSETS));
      state.ads = JSON.parse(JSON.stringify(SEED_ADS));
      persistState();
      renderActiveView();
      showToast('Đã khôi phục dữ liệu mẫu (Website & 3 cấp Ads)');
    }

    window.addEventListener('DOMContentLoaded', async () => {
      await loadState();
      switchView('website');
      updateBadges();
    });
  