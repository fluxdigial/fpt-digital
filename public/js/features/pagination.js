const PAGE_SIZES = [15, 30, 50, 100];
const pager = { size: Number(safeStorage.get('fpt_page_size')) || 15, page: {}, filter: {} };

function paginate(key, rows, elementId, filter) {
  if (pager.filter[key] !== filter) { pager.filter[key] = filter; pager.page[key] = 1; }
  const pages = Math.max(1, Math.ceil(rows.length / pager.size));
  const page = pager.page[key] = Math.min(pager.page[key] || 1, pages);
  const start = (page - 1) * pager.size;
  const button = (label, to, off) => `<button type="button" ${off ? 'disabled' : ''} onclick="goToPage('${key}', ${to})" class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40">${label}</button>`;
  document.getElementById(elementId).innerHTML = `
    <label>Hiển thị <select onchange="setPageSize(this.value)" class="border border-slate-200 rounded-lg px-2 py-1 bg-white font-semibold">
      ${PAGE_SIZES.map(n => `<option ${n === pager.size ? 'selected' : ''}>${n}</option>`).join('')}</select> dòng</label>
    <span>${rows.length ? start + 1 : 0}–${Math.min(start + pager.size, rows.length)} / ${rows.length}</span>
    <span class="flex items-center gap-2">${button('Trước', page - 1, page === 1)} Trang ${page}/${pages} ${button('Sau', page + 1, page === pages)}</span>`;
  return rows.slice(start, start + pager.size);
}

function goToPage(key, page) { pager.page[key] = page; renderActiveView(); }

function setPageSize(size) {
  pager.size = Number(size);
  pager.page = {};
  safeStorage.set('fpt_page_size', size);
  renderActiveView();
}