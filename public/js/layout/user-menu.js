(() => {
  const modal = document.getElementById('changePasswordModal');
  const form = document.getElementById('changePasswordForm');
  const message = document.getElementById('changePasswordMessage');
  const close = () => { modal.classList.add('hidden'); form.reset(); message.className = 'hidden rounded-lg px-3 py-2 text-xs'; message.textContent = ''; };
  const open = () => { modal.classList.remove('hidden'); document.getElementById('currentPassword').focus(); };
  ['openChangePassword'].forEach(id => document.getElementById(id)?.addEventListener('click', open));
  ['closeChangePassword','cancelChangePassword'].forEach(id => document.getElementById(id)?.addEventListener('click', close));
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.classList.contains('hidden')) close(); });

  async function logout() {
    if (!confirm('Bạn có chắc chắn muốn đăng xuất?')) return;
    try { await fetch('/api/logout', { method: 'POST' }); } finally { window.location.replace('/login'); }
  }
  ['logoutButton'].forEach(id => document.getElementById(id)?.addEventListener('click', logout));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const button = document.getElementById('saveNewPassword');
    button.disabled = true; button.textContent = 'Đang cập nhật...';
    message.className = 'hidden rounded-lg px-3 py-2 text-xs';
    try {
      const response = await fetch('/api/change-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: document.getElementById('currentPassword').value,
          newPassword: document.getElementById('newPassword').value,
          confirmPassword: document.getElementById('confirmNewPassword').value
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Không thể đổi mật khẩu.');
      message.textContent = 'Đổi mật khẩu thành công. Lần đăng nhập sau hãy dùng mật khẩu mới.';
      message.className = 'rounded-lg px-3 py-2 text-xs border border-emerald-200 bg-emerald-50 text-emerald-700';
      form.reset();
      setTimeout(close, 1800);
    } catch (error) {
      message.textContent = error.message || 'Có lỗi xảy ra.';
      message.className = 'rounded-lg px-3 py-2 text-xs border border-rose-200 bg-rose-50 text-rose-700';
    } finally { button.disabled = false; button.textContent = 'Lưu mật khẩu mới'; }
  });

})();

async function loadUser() {
  const res = await fetch('/api/me');
  if (res.status === 401) return location.replace('/login');
  if (!res.ok) return showToast('Không tải được tài khoản, hãy tải lại trang');
  state.user = await res.json();
  state.role = state.user.role;
  document.getElementById('signedInUser').textContent = state.user.fullName;
  document.getElementById('menuRole').textContent = `${state.user.username} (${ROLE_NAMES[state.role]})`;
}

function refreshCategoryFilter() {
  const select = document.getElementById('categoryFilter');
  if (!select) return;
  const current = select.value;
  const cats = [...new Set(state.articles.map(a => a.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  select.innerHTML = '<option value="">Tất cả chủ đề</option>' +
    cats.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
  if (cats.includes(current)) select.value = current;
}

function initFilters() {
  const statusSel = document.getElementById('statusFilter');
  if (statusSel) {
    statusSel.innerHTML = '<option value="">Tất cả trạng thái</option>' +
      STATUS_LIST.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
  }
  refreshCategoryFilter();
}

(() => {
  const $ = id => document.getElementById(id);
  const menu = $('userMenu'), modal = $('profileModal'), form = $('profileForm'), error = $('profileError');
  const toggle = open => { menu.classList.toggle('hidden', !open); $('userMenuButton').setAttribute('aria-expanded', open); };
  $('userMenuButton').addEventListener('click', e => { e.stopPropagation(); toggle(menu.classList.contains('hidden')); });
  document.addEventListener('click', () => toggle(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); modal.classList.add('hidden'); } });
  $('openProfile').addEventListener('click', () => {
    for (const k of ['fullName', 'email', 'phone']) form.elements[k].value = state.user[k];
    error.textContent = '';
    modal.classList.remove('hidden');
  });
  $('closeProfile').addEventListener('click', () => modal.classList.add('hidden'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    try {
      const res = await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error((await res.json()).error);
      await loadUser();
      modal.classList.add('hidden');
      showToast('Đã lưu thông tin');
    } catch (err) { error.textContent = err.message || 'Không lưu được, hãy thử lại'; }
  });
})();
