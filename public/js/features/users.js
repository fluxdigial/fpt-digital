let usersCache = [];
let usersMigrationMissing = false;

const ROLE_BADGE_MAP = {
  manager: 'bg-blue-50 text-fpt-blue border-blue-200',
  writer: 'bg-amber-50 text-amber-800 border-amber-200',
  staff: 'bg-slate-100 text-slate-700 border-slate-200'
};

const ROLE_DEFAULT_PERMS = {
  writer: ['article.create', 'article.edit', 'article.deadline', 'article.reorder'],
  staff: ['article.edit', 'ads.edit', 'comment']
};

const WEB_PERM_KEYS = ['article.create', 'article.edit', 'article.delete', 'article.deadline', 'article.reorder'];
const ADS_PERM_KEYS = ['ads.edit', 'ads.delete', 'ads.approve', 'comment'];

function toggleUserModuleSection() {
  const role = document.getElementById('umRole')?.value || 'staff';
  const wrap = document.getElementById('umScopeWrap');
  const mgrNote = document.getElementById('umManagerNote');
  const modWeb = document.getElementById('umModWebsite');
  const modAds = document.getElementById('umModAds');
  const webBox = document.getElementById('umWebPermsBox');
  const adsBox = document.getElementById('umAdsPermsBox');

  const isMgr = role === 'manager';
  wrap?.classList.toggle('hidden', isMgr);
  mgrNote?.classList.toggle('hidden', !isMgr);
  webBox?.classList.toggle('hidden', !modWeb?.checked);
  adsBox?.classList.toggle('hidden', !modAds?.checked);
}

function applyRoleDefaultPermissions(role) {
  const defaults = ROLE_DEFAULT_PERMS[role] || [];
  const hasWeb = defaults.some(p => WEB_PERM_KEYS.includes(p));
  const hasAds = defaults.some(p => ADS_PERM_KEYS.includes(p));
  const modWeb = document.getElementById('umModWebsite');
  const modAds = document.getElementById('umModAds');
  if (modWeb) modWeb.checked = hasWeb;
  if (modAds) modAds.checked = hasAds;
  document.querySelectorAll('input[name="umPerm"]').forEach(cb => {
    cb.checked = defaults.includes(cb.value);
  });
  toggleUserModuleSection();
}

function onUserRoleChange() {
  const role = document.getElementById('umRole').value;
  if (role !== 'manager') applyRoleDefaultPermissions(role);
  else toggleUserModuleSection();
}

function onUserModuleToggle(moduleKey) {
  const checked = document.getElementById(moduleKey === 'website' ? 'umModWebsite' : 'umModAds').checked;
  const keys = moduleKey === 'website' ? WEB_PERM_KEYS : ADS_PERM_KEYS;
  const role = document.getElementById('umRole').value;
  const defaults = ROLE_DEFAULT_PERMS[role] || [];
  document.querySelectorAll('input[name="umPerm"]').forEach(cb => {
    if (!keys.includes(cb.value)) return;
    if (!checked) cb.checked = false;
    else if (!document.querySelector(`input[name="umPerm"][value="${cb.value}"]`)?.dataset.keep) {
      cb.checked = defaults.includes(cb.value) || (moduleKey === 'website' ? cb.value === 'article.edit' : cb.value === 'ads.edit' || cb.value === 'comment');
    }
  });
  toggleUserModuleSection();
}

function collectSelectedUserPermissions() {
  const modWeb = Boolean(document.getElementById('umModWebsite')?.checked);
  const modAds = Boolean(document.getElementById('umModAds')?.checked);
  const perms = [];
  document.querySelectorAll('input[name="umPerm"]:checked').forEach(cb => {
    if (WEB_PERM_KEYS.includes(cb.value) && !modWeb) return;
    if (ADS_PERM_KEYS.includes(cb.value) && !modAds) return;
    perms.push(cb.value);
  });
  return perms;
}

function renderScopeBadges(u) {
  if (u.role === 'manager') {
    return `<span class="px-2 py-0.5 rounded-full bg-blue-50 text-fpt-blue border border-blue-200 text-[10px] font-bold">Toàn quyền</span>`;
  }
  const perms = Array.isArray(u.permissions) ? u.permissions : [];
  const webCount = perms.filter(p => WEB_PERM_KEYS.includes(p)).length;
  const adsCount = perms.filter(p => ADS_PERM_KEYS.includes(p)).length;
  const badges = [];
  if (webCount) badges.push(`<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">Website (${webCount})</span>`);
  if (adsCount) badges.push(`<span class="px-2 py-0.5 rounded-full bg-orange-50 text-fpt-orange border border-orange-200 text-[10px] font-bold">Ads (${adsCount})</span>`);
  return badges.length ? badges.join(' ') : `<span class="text-[10px] text-slate-400">Chưa cấp quyền</span>`;
}

async function loadUsersList() {
  if (!can('users.manage')) return;
  try {
    const res = await fetch('/api/users');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Không tải được danh sách tài khoản');
    usersCache = Array.isArray(data.users) ? data.users : [];
    usersMigrationMissing = Boolean(data.migrationMissing);
    renderUsersView();
  } catch (err) {
    showToast(err.message || 'Không tải được tài khoản');
  }
}

function renderUsersView() {
  if (!can('users.manage')) return;
  const kpiEl = document.getElementById('usersKpiStrip');
  const tbody = document.getElementById('usersTableBody');
  const empty = document.getElementById('usersEmpty');
  const notice = document.getElementById('usersMigrationNotice');
  if (!tbody) return;

  if (notice) notice.classList.toggle('hidden', !usersMigrationMissing);

  const total = usersCache.length;
  const mgrCount = usersCache.filter(u => u.role === 'manager').length;
  const writerCount = usersCache.filter(u => u.role === 'writer').length;
  const staffCount = usersCache.filter(u => u.role === 'staff').length;

  if (kpiEl) {
    kpiEl.innerHTML = `
      <div class="bg-white rounded-xl border border-slate-200 px-3.5 py-2.5">
        <div class="text-[10px] font-bold uppercase text-slate-400">Tổng tài khoản</div>
        <div class="text-xl font-extrabold text-slate-900 tabular-nums">${total}</div>
      </div>
      <div class="bg-white rounded-xl border border-blue-200 bg-blue-50/30 px-3.5 py-2.5">
        <div class="text-[10px] font-bold uppercase text-fpt-blue">Quản lý (Admin)</div>
        <div class="text-xl font-extrabold text-fpt-blue tabular-nums">${mgrCount}</div>
      </div>
      <div class="bg-white rounded-xl border border-amber-200 bg-amber-50/30 px-3.5 py-2.5">
        <div class="text-[10px] font-bold uppercase text-amber-700">Người viết bài</div>
        <div class="text-xl font-extrabold text-amber-700 tabular-nums">${writerCount}</div>
      </div>
      <div class="bg-white rounded-xl border border-slate-200 px-3.5 py-2.5">
        <div class="text-[10px] font-bold uppercase text-slate-500">Nhân viên</div>
        <div class="text-xl font-extrabold text-slate-700 tabular-nums">${staffCount}</div>
      </div>
    `;
  }

  const q = (document.getElementById('usersSearchInput')?.value || '').trim().toLowerCase();
  const roleFilter = document.getElementById('usersRoleFilter')?.value || '';
  const rows = usersCache.filter(u => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (!q) return true;
    return [u.username, u.fullName, u.email, u.phone].some(v => String(v || '').toLowerCase().includes(q));
  });

  if (empty) empty.classList.toggle('hidden', rows.length > 0);
  tbody.innerHTML = rows.map(u => {
    const isSelf = u.username === state.user.username;
    const roleCls = ROLE_BADGE_MAP[u.role] || ROLE_BADGE_MAP.staff;
    return `
      <tr class="hover:bg-slate-50/90">
        <td class="py-2.5 px-4">
          <div class="flex items-center gap-1.5">
            <span class="font-mono font-bold text-slate-900">${escapeHtml(u.username)}</span>
            ${u.builtin ? `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 text-[9px] font-bold uppercase">Mặc định</span>` : ''}
            ${isSelf ? `<span class="px-1.5 py-0.5 rounded bg-orange-50 text-fpt-orange border border-orange-200 text-[9px] font-bold uppercase">Bạn</span>` : ''}
          </div>
        </td>
        <td class="py-2.5 px-2.5 font-semibold text-slate-800">${escapeHtml(u.fullName || '—')}</td>
        <td class="py-2.5 px-2.5 whitespace-nowrap">
          <span class="px-2 py-0.5 rounded-full border text-[10px] font-bold ${roleCls}">${escapeHtml(ROLE_NAMES[u.role] || u.role)}</span>
        </td>
        <td class="py-2.5 px-2.5 whitespace-nowrap space-x-1">${renderScopeBadges(u)}</td>
        <td class="py-2.5 px-2.5 text-[11px] text-slate-600">
          <div>${escapeHtml(u.email || '—')}</div>
          <div class="text-slate-400">${escapeHtml(u.phone || '')}</div>
        </td>
        <td class="py-2.5 px-2.5 whitespace-nowrap">
          ${u.active
            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">Hoạt động</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">Đã khóa</span>`}
        </td>
        <td class="py-2.5 px-4 text-right whitespace-nowrap space-x-1">
          <button type="button" onclick="openUserModal('${escapeHtml(u.username)}')" class="px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700 hover:text-fpt-blue">Sửa / MK</button>
          ${!u.builtin && !isSelf ? `
            <button type="button" onclick="toggleUserActive('${escapeHtml(u.username)}')" class="px-2 py-1 rounded border ${u.active ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-700'} text-[10px] font-semibold">${u.active ? 'Khóa' : 'Mở'}</button>
            <button type="button" onclick="deleteUserAccount('${escapeHtml(u.username)}')" class="px-2 py-1 rounded border border-rose-200 bg-white text-rose-600 text-[10px] font-semibold hover:bg-rose-50">Xóa</button>
          ` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

function openUserModal(username = null) {
  if (!allow('users.manage')) return;
  const modal = document.getElementById('userModal');
  const errEl = document.getElementById('userModalError');
  errEl.classList.add('hidden');
  errEl.textContent = '';

  const u = username ? usersCache.find(x => x.username === username) : null;
  document.getElementById('userModalMode').value = u ? 'edit' : 'create';
  document.getElementById('userModalTitle').textContent = u ? `Chỉnh sửa tài khoản: ${u.username}` : 'Tạo tài khoản mới';

  const unameInput = document.getElementById('umUsername');
  unameInput.value = u ? u.username : '';
  unameInput.readOnly = Boolean(u);
  unameInput.classList.toggle('bg-slate-100', Boolean(u));

  document.getElementById('umFullName').value = u ? (u.fullName || '') : '';
  const roleSel = document.getElementById('umRole');
  roleSel.value = u ? u.role : 'writer';
  roleSel.disabled = Boolean(u && u.builtin);

  document.getElementById('umEmail').value = u ? (u.email || '') : '';
  document.getElementById('umPhone').value = u ? (u.phone || '') : '';
  document.getElementById('umPassword').value = '';
  document.getElementById('umPasswordConfirm').value = '';
  document.getElementById('umPassword').required = !u;
  document.getElementById('umPasswordConfirm').required = !u;
  document.getElementById('umPasswordLabel').textContent = u ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu * (tối thiểu 8 ký tự)';

  const activeWrap = document.getElementById('umActiveWrap');
  const activeInput = document.getElementById('umActive');
  activeWrap.classList.toggle('hidden', !u || Boolean(u.builtin) || u.username === state.user.username);
  activeInput.checked = u ? Boolean(u.active) : true;

  // Populate module & permission checkboxes
  const permsToLoad = u && Array.isArray(u.permissions)
    ? u.permissions
    : (ROLE_DEFAULT_PERMS[roleSel.value] || []);
  const modWeb = document.getElementById('umModWebsite');
  const modAds = document.getElementById('umModAds');
  if (modWeb) modWeb.checked = permsToLoad.some(p => WEB_PERM_KEYS.includes(p));
  if (modAds) modAds.checked = permsToLoad.some(p => ADS_PERM_KEYS.includes(p));
  document.querySelectorAll('input[name="umPerm"]').forEach(cb => {
    cb.checked = permsToLoad.includes(cb.value);
    cb.disabled = Boolean(u && u.builtin);
  });
  if (modWeb) modWeb.disabled = Boolean(u && u.builtin);
  if (modAds) modAds.disabled = Boolean(u && u.builtin);
  toggleUserModuleSection();

  document.getElementById('umSubmitBtn').textContent = u ? 'Lưu thay đổi' : 'Tạo tài khoản';
  modal.classList.remove('hidden');
  (u ? document.getElementById('umFullName') : unameInput).focus();
}

function closeUserModal() {
  document.getElementById('userModal')?.classList.add('hidden');
}

async function submitUserModal(e) {
  e.preventDefault();
  if (!allow('users.manage')) return;
  const mode = document.getElementById('userModalMode').value;
  const errEl = document.getElementById('userModalError');
  const btn = document.getElementById('umSubmitBtn');
  errEl.classList.add('hidden');

  const username = document.getElementById('umUsername').value.trim().toLowerCase();
  const fullName = document.getElementById('umFullName').value.trim();
  const role = document.getElementById('umRole').value;
  const email = document.getElementById('umEmail').value.trim();
  const phone = document.getElementById('umPhone').value.trim();
  const password = document.getElementById('umPassword').value;
  const confirmPassword = document.getElementById('umPasswordConfirm').value;
  const active = document.getElementById('umActive').checked;

  const existing = usersCache.find(x => x.username === username);
  const isBuiltin = Boolean(existing && existing.builtin);

  let permissions = undefined;
  if (role !== 'manager' && !isBuiltin) {
    permissions = collectSelectedUserPermissions();
    if (!permissions.length) {
      errEl.textContent = 'Vui lòng chọn ít nhất 1 nhóm chức năng (Website hoặc Ads) và quyền thao tác.';
      errEl.classList.remove('hidden');
      return;
    }
  }

  if (password || mode === 'create') {
    if (password.length < 8) {
      errEl.textContent = 'Mật khẩu phải có ít nhất 8 ký tự.';
      errEl.classList.remove('hidden');
      return;
    }
    if (password !== confirmPassword) {
      errEl.textContent = 'Mật khẩu xác nhận không khớp.';
      errEl.classList.remove('hidden');
      return;
    }
  }

  btn.disabled = true;
  try {
    const endpoint = mode === 'edit' ? '/api/users/update' : '/api/users';
    const payload = mode === 'edit'
      ? { username, fullName, role, email, phone, active, ...(permissions ? { permissions } : {}), ...(password ? { newPassword: password } : {}) }
      : { username, fullName, role, email, phone, password, confirmPassword, ...(permissions ? { permissions } : {}) };
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Không thể lưu tài khoản.');
    closeUserModal();
    await loadUsersList();
    if (username === state.user.username) await loadUser();
    showToast(mode === 'edit' ? 'Đã cập nhật tài khoản' : `Đã tạo tài khoản ${username}`);
  } catch (err) {
    errEl.textContent = err.message || 'Có lỗi xảy ra.';
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
  }
}

async function toggleUserActive(username) {
  if (!allow('users.manage')) return;
  const u = usersCache.find(x => x.username === username);
  if (!u || u.builtin) return;
  const nextActive = !u.active;
  try {
    const res = await fetch('/api/users/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: u.username,
        fullName: u.fullName,
        role: u.role,
        email: u.email,
        phone: u.phone,
        active: nextActive,
        permissions: u.permissions
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Không cập nhật được trạng thái');
    await loadUsersList();
    showToast(nextActive ? `Đã mở khóa ${username}` : `Đã khóa ${username}`);
  } catch (err) {
    showToast(err.message || 'Có lỗi xảy ra');
  }
}

async function deleteUserAccount(username) {
  if (!allow('users.manage')) return;
  if (!confirm(`Xóa tài khoản "${username}"? Hành động này không thể hoàn tác.`)) return;
  try {
    const res = await fetch('/api/users/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Không thể xóa tài khoản');
    await loadUsersList();
    showToast(`Đã xóa tài khoản ${username}`);
  } catch (err) {
    showToast(err.message || 'Có lỗi xảy ra');
  }
}
