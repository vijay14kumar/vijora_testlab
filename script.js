document.addEventListener('DOMContentLoaded', () => {
  // ==================== 1. INSTANT VIEW NAVIGATION ====================
  const views = document.querySelectorAll('.page-view');
  function switchView(id) {
    views.forEach((v) => v.classList.remove('active'));
    const el = document.getElementById('view-' + id);
    if (el) el.classList.add('active');

    document.querySelectorAll('#mainNav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.nav === id);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(btn.dataset.nav);
    });
  });

  // ==================== 2. DASHBOARD FILTER & ROW CLICK ====================
  document.querySelectorAll('.tab-btn[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn[data-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.dataset.filter;
      document.querySelectorAll('#opportunitiesTable tbody tr').forEach((r) => {
        r.style.display = f === 'all' || r.dataset.category === f ? '' : 'none';
      });
    });
  });

  document.querySelectorAll('.clickable-row').forEach((row) => {
    row.addEventListener('click', () => {
      switchView('mutual-funds');
      if (row.dataset.scheme) loadSchemeDetails(row.dataset.scheme);
    });
  });

  // ==================== 3. MUTUAL FUNDS EXPLORER (LAZY API) ====================
  let allSchemes = [];
  const searchInput = document.getElementById('mfSearchInput');
  const searchStatus = document.getElementById('mfSearchStatus');
  const searchResults = document.getElementById('mfSearchResults');

  async function loadMasterList() {
    if (allSchemes.length > 0) return;
    searchStatus.textContent = 'Loading list...';
    try {
      const res = await fetch('https://mfapi.in');
      allSchemes = await res.json();
      searchStatus.textContent = `${allSchemes.length.toLocaleString()} Schemes Live`;
    } catch (e) {
      searchStatus.textContent = 'Ready';
    }
  }

  if (searchInput) {
    searchInput.addEventListener('focus', loadMasterList);
    searchInput.add
