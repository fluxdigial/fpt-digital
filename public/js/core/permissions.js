const ROLE_NAMES = { manager: 'Quản lý', writer: 'Người viết bài', staff: 'Nhân viên' };
const WEBSITE_PERMS = ['article.create', 'article.edit', 'article.delete', 'article.deadline', 'article.reorder'];
const ADS_PERMS = ['ads.edit', 'ads.delete', 'ads.approve', 'comment'];

const can = permission => state.user.permissions.includes(permission);
const hasWebsiteAccess = () => can('dashboard.view') || WEBSITE_PERMS.some(can);
const hasAdsAccess = () => can('dashboard.view') || ADS_PERMS.some(can);

function getDefaultView() {
  if (can('dashboard.view')) return 'dashboard';
  if (hasWebsiteAccess()) return 'website';
  if (hasAdsAccess()) return 'ads';
  return 'website';
}

function allow(permission) {
  if (can(permission)) return true;
  showToast('Bạn không có quyền thực hiện thao tác này');
  return false;
}

// Ẩn các phần tử có data-perm mà người dùng không có quyền, và ẩn nhóm menu theo module.
function applyPermissions() {
  document.querySelectorAll('[data-perm]').forEach(el => el.classList.toggle('hidden', !can(el.dataset.perm)));
  document.getElementById('navGroupWebsite')?.classList.toggle('hidden', !hasWebsiteAccess());
  document.getElementById('navGroupAds')?.classList.toggle('hidden', !hasAdsAccess());
}
