window.addEventListener('DOMContentLoaded', async () => {
      await loadUser();
      await loadState();
      initFilters();
      applyPermissions();
      switchView(getDefaultView());
      updateBadges();
    });

// Đóng panel bên khi bấm vào vùng nền đen (hoặc nhấn Esc).
(() => {
  const drawers = { briefDrawer: closeBriefDrawer, adsConfigDrawer: closeAdsConfigDrawer, commentDrawer: closeCommentDrawer, userModal: closeUserModal };
  for (const [id, close] of Object.entries(drawers)) {
    const overlay = document.getElementById(id);
    let pressedOutside = false; // tránh đóng nhầm khi bôi chữ rồi thả chuột ra ngoài
    overlay.addEventListener('mousedown', e => { pressedOutside = e.target === overlay; });
    overlay.addEventListener('click', e => { if (pressedOutside && e.target === overlay) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close(); });
  }
})();