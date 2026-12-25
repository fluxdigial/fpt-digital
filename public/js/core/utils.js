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
      return can('article.deadline');
    }

    function getRoleActorLabel() {
      return `${state.user.fullName} (${ROLE_NAMES[state.role]})`;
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
