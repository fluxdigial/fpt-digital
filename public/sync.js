// Thay localStorage bằng D1: chỉ gửi những bản ghi đã thay đổi.
const COLLECTIONS = ['articles', 'campaigns', 'adsets', 'ads'];
const synced = {};   // "collection/id" -> { json, version }
const orderSynced = {};
let queue = Promise.resolve();
let loaded = false;

async function loadState() {
  const den = safeStorage.get(STORAGE_KEYS.density);
  if (['compact', 'comfortable'].includes(den)) state.density = den;
  applyDensity();
  try {
    const res = await fetch('/api/state');
    if (!res.ok) throw new Error(res.status);
    const { role, records, orders } = await res.json();
    state.role = role;
    for (const key in synced) delete synced[key];
    for (const c of COLLECTIONS) {
      const ids = JSON.parse(orders.find(o => o.collection === c)?.ids ?? '[]');
      const rank = id => ids.indexOf(id); // bản ghi chưa có thứ tự (-1) nằm đầu
      state[c] = records.filter(r => r.collection === c)
        .sort((a, b) => rank(a.id) - rank(b.id))
        .map(r => {
          synced[`${c}/${r.id}`] = { json: r.data, version: r.version };
          return JSON.parse(r.data);
        });
      orderSynced[c] = JSON.stringify(state[c].map(x => x.id));
    }
    loaded = true;
  } catch (_) {
    loaded = false;
    showToast('Không tải được dữ liệu, hãy tải lại trang');
  }
  const select = document.getElementById('roleSelect');
  select.value = state.role;
  select.disabled = true;
}

function persistState() {
  safeStorage.set(STORAGE_KEYS.density, state.density);
  queue = queue.then(push).catch(() => showToast('Chưa lưu được, kiểm tra kết nối'));
}

async function push() {
  if (!loaded) return;
  const ops = [], orders = {};
  for (const c of COLLECTIONS) {
    const alive = new Set();
    for (const item of state[c]) {
      const key = `${c}/${item.id}`, json = JSON.stringify(item);
      alive.add(key);
      if (synced[key]?.json !== json) ops.push({ c, id: item.id, data: JSON.parse(json), version: synced[key]?.version ?? 0 });
    }
    for (const key in synced) {
      if (key.startsWith(c + '/') && !alive.has(key)) ops.push({ c, id: key.slice(c.length + 1), data: null, version: synced[key].version });
    }
    const order = JSON.stringify(state[c].map(x => x.id));
    if (order !== orderSynced[c]) orders[c] = JSON.parse(order);
  }
  if (!ops.length && !Object.keys(orders).length) return;
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ops, orders })
  });
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({}));
    await loadState();
    renderActiveView();
    showToast(error || 'Lưu thất bại');
    return;
  }
  for (const op of ops) {
    const key = `${op.c}/${op.id}`;
    if (op.data) synced[key] = { json: JSON.stringify(op.data), version: op.version + 1 };
    else delete synced[key];
  }
  for (const c in orders) orderSynced[c] = JSON.stringify(orders[c]);
}
