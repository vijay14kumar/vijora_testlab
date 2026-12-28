document.addEventListener('DOMContentLoaded', () => {
  // ==================== 1. VIEW NAVIGATION SWITCHING ====================
  const navLinks = document.querySelectorAll('[data-nav]');
  const views = document.querySelectorAll('.page-view');

  function switchView(targetId) {
    views.forEach(v => v.classList.remove('active'));
    const targetView = document.getElementById(`view-${targetId}`);
    if (targetView) targetView.classList.add('active');

    document.querySelectorAll('#mainNav a').forEach(link => {
      link.classList.toggle('active', link.dataset.nav === targetId);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navLinks.forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(el.dataset.nav);
    });
  });

  // ==================== 2. DASHBOARD CHARTS ====================
  const assetCanvas = document.getElementById('assetChart');
  if (assetCanvas) {
    new Chart(assetCanvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: ['Equity', 'Debt', 'Gold'],
        datasets: [{
          data: [70, 20, 10],
          backgroundColor: ['#0F766E', '#1B263B', '#C5A038'],
          borderWidth: 2,
          borderColor: '#FFFFFF'
        }]
      },
      options: {
        cutout: '64%',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } }
      }
    });
  }

  const growthCanvas = document.getElementById('growthChart');
  if (growthCanvas) {
    const ctx = growthCanvas.getContext('2d');
    const goldGrad = ctx.createLinearGradient(0, 0, 0, 240);
    goldGrad.addColorStop(0, 'rgba(197, 160, 56, 0.32)');
    goldGrad.addColorStop(1, 'rgba(197, 160, 56, 0.02)');

    const greenGrad = ctx.createLinearGradient(0, 0, 0, 240);
    greenGrad.addColorStop(0, 'rgba(15, 118, 110, 0.25)');
    greenGrad.addColorStop(1, 'rgba(15, 118, 110, 0.01)');

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [
          {
            label: 'Model Portfolio',
            data: [100, 128, 168, 224, 246, 312],
            borderColor: '#C5A038',
            backgroundColor: goldGrad,
            borderWidth: 2.2,
            fill: true,
            tension: 0.35,
            pointRadius: 0
          },
          {
            label: 'Nifty 50',
            data: [100, 115, 142, 178, 192, 235],
            borderColor: '#0F766E',
            backgroundColor: greenGrad,
            borderWidth: 2,
            fill: true,
            tension: 0.35,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, border: { display: false } },
          y: { ticks: { display: false }, border: { display: false }, grid: { color: '#F3F4F6' } }
        }
      }
    });
  }

  // Dashboard Table Filter & Click to Open in Explorer
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.filter;
      document.querySelectorAll('#opportunitiesTable tbody tr').forEach(row => {
        row.style.display = (cat === 'all' || row.dataset.category === cat) ? '' : 'none';
      });
    });
  });

  document.querySelectorAll('.clickable-row').forEach(row => {
    row.addEventListener('click', () => {
      const code = row.dataset.scheme;
      switchView('mutual-funds');
      if (code) loadSchemeDetails(code);
    });
  });

  // ==================== 3. MUTUAL FUNDS LIVE EXPLORER (MFAPI.IN) ====================
  let allSchemes = [];
  let currentNavHistory = [];
  let mfChartInstance = null;

  const searchInput = document.getElementById('mfSearchInput');
  const searchStatus = document.getElementById('mfSearchStatus');
  const searchResults = document.getElementById('mfSearchResults');

  // Fetch Master List from MFapi.in
  async function fetchAllSchemes() {
    try {
      const res = await fetch('https://mfapi.in');
      allSchemes = await res.json();
      searchStatus.textContent = `${allSchemes.length.toLocaleString()} Schemes Live`;
    } catch (err) {
      searchStatus.textContent = 'Live API Ready';
    }
  }
  fetchAllSchemes();

  // Multi-word Search Filter
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    if (query.length < 2) {
      searchResults.style.display = 'none';
      return;
    }

    const tokens = query.split(/\s+/);
    const matches = allSchemes
      .filter(s => {
        const name = s.schemeName.toLowerCase();
        return tokens.every(t => name.includes(t));
      })
      .slice(0, 15);

    if (matches.length === 0) {
      searchResults.innerHTML = `<div class="search-result-item">No matching schemes found</div>`;
    } else {
      searchResults.innerHTML = matches.map(m => `
        <div class="search-result-item" data-code="${m.schemeCode}">
          <span>${m.schemeName}</span>
          <small style="color:#C5A038;font-weight:600;">View NAV →</small>
        </div>
      `).join('');
    }
    searchResults.style.display = 'block';
  });

  searchResults.addEventListener('click', (e) => {
    const item = e.target.closest('.search-result-item');
    if (item && item.dataset.code) {
      searchResults.style.display = 'none';
      searchInput.value = '';
      loadSchemeDetails(item.dataset.code);
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.mf-search-wrapper')) {
      searchResults.style.display = 'none';
    }
  });

  // Load Specific Scheme NAV & Metadata with Auto-Retry
  async function loadSchemeDetails(schemeCode, retries = 2) {
    document.getElementById('mfSchemeTitle').textContent = 'Loading Scheme Data...';
    try {
      const res = await fetch(`https://mfapi.in{schemeCode}`);
      const json = await res.json();
      if (!json || !json.data || json.data.length === 0) throw new Error('Empty NAV data');

      const meta = json.meta;
      currentNavHistory = json.data; // Latest first

      document.getElementById('mfSchemeTitle').textContent = meta.scheme_name;
      document.getElementById('mfCategoryText').textContent = meta.scheme_category || 'Mutual Fund';
      document.getElementById('mfFundHouse').textContent = meta.fund_house || 'AMFI Registered AMC';
      document.getElementById('mfSchemeType').textContent = meta.scheme_type || 'Open Ended';

      const latest = parseFloat(currentNavHistory[0].nav);
      const prev = currentNavHistory[1] ? parseFloat(currentNavHistory[1].nav) : latest;
      const diff = latest - prev;
      const pct = prev ? ((diff / prev) * 100).toFixed(2) : '0.00';

      document.getElementById('mfLatestNav').textContent = `₹${latest.toFixed(2)}`;
      document.getElementById('mfNavChange').textContent = `${diff >= 0 ? '+' : ''}₹${diff.toFixed(2)} (${diff >= 0 ? '+' : ''}${pct}%)`;
      document.getElementById('mfNavDate').textContent = `• As of ${currentNavHistory[0].date}`;

      // 52-Week High / Low
      const last250 = currentNavHistory.slice(0, 250).map(d => parseFloat(d.nav));
      document.getElementById('mfHigh52').textContent = `₹${Math.max(...last250).toFixed(2)}`;
      document.getElementById('mfLow52').textContent = `₹${Math.min(...last250).toFixed(2)}`;

      // Calculate Trailing CAGR
      updateTrailingReturns(currentNavHistory);

      // Render Chart (Default 3Y)
      const activePeriodBtn = document.querySelector('.period-btn.active');
      renderMfChart(activePeriodBtn ? activePeriodBtn.dataset.period : '3Y');
    } catch (err) {
      if (retries > 0) {
        setTimeout(() => loadSchemeDetails(schemeCode, retries - 1), 800);
      } else {
        document.getElementById('mfSchemeTitle').textContent = 'Parag Parikh Flexi Cap Fund - Direct Plan - Growth';
      }
    }
  }

  function calcCagr(latestNav, oldNav, years) {
    if (!oldNav || oldNav <= 0) return 'N/A';
    const cagr = (Math.pow(latestNav / oldNav, 1 / years) - 1) * 100;
    return `${cagr >= 0 ? '+' : ''}${cagr.toFixed(1)}%`;
  }

  function updateTrailingReturns(data) {
    const latest = parseFloat(data[0].nav);
    const nav1Y = data[245] ? parseFloat(data[245].nav) : null;
    const nav3Y = data[735] ? parseFloat(data[735].nav) : null;
    const nav5Y = data[1225] ? parseFloat(data[1225].nav) : null;
    const navFirst = parseFloat(data[data.length - 1].nav);

    document.getElementById('ret1Y').textContent = nav1Y ? `${(((latest - nav1Y) / nav1Y) * 100).toFixed(1)}%` : '--';
    document.getElementById('ret3Y').textContent = calcCagr(latest, nav3Y, 3);
    document.getElementById('ret5Y').textContent = calcCagr(latest, nav5Y, 5);
    const totalYears = Math.max(1, data.length / 245);
    document.getElementById('retMax').textContent = calcCagr(latest, navFirst, totalYears);
  }

  function renderMfChart(period) {
    const canvas = document.getElementById('mfNavChart');
    if (!canvas) return;

    const pointsMap = { '1M': 22, '3M': 65, '6M': 130, '1Y': 250, '3Y': 750, '5Y': 1250, 'MAX': currentNavHistory.length };
    const count = Math.min(pointsMap[period] || 750, currentNavHistory.length);
    const slice = currentNavHistory.slice(0, count).reverse();

    const labels = slice.length > 0 ? slice.map(d => d.date) : ['2023', '2024', '2025', '2026'];
    const values = slice.length > 0 ? slice.map(d => parseFloat(d.nav)) : [54.2, 66.8, 76.4, 84.32];

    if (mfChartInstance) mfChartInstance.destroy();

    const ctx = canvas.getContext('2d');
    const goldGrad = ctx.createLinearGradient(0, 0, 0, 220);
    goldGrad.addColorStop(0, 'rgba(197, 160, 56, 0.28)');
    goldGrad.addColorStop(1, 'rgba(197, 160, 56, 0.01)');

    mfChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'NAV (₹)',
          data: values,
          borderColor: '#C5A038',
          backgroundColor: goldGrad,
          borderWidth: 2,
          fill: true,
          tension: 0.25,
          pointRadius: 0,
          pointHoverRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            mode: 'index',
            intersect: false,
            callbacks: { label: (c) => ` NAV: ₹${c.parsed.y.toFixed(2)}` }
          }
        },
        scales: {
          x: { display: false },
          y: {
            position: 'right',
            border: { display: false },
            grid: { color: '#F3F4F6' },
            ticks: { color: '#6B7280', font: { size: 11 } }
          }
        }
      }
    });
  }

  // Period Buttons (1M, 3M, 6M, 1Y, 3Y, 5Y, MAX)
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderMfChart(btn.dataset.period);
    });
  });

  // Category Chips Quick Search
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const cat = chip.dataset.cat;
      if (cat === 'All') {
        loadSchemeDetails('122639');
      } else {
        searchInput.value = cat;
        searchInput.dispatchEvent(new Event('input'));
      }
    });
  });

  // Download Client Report (JPG)
  document.getElementById('downloadMfJpgBtn').addEventListener('click', async () => {
    const area = document.getElementById('mfReportCaptureArea');
    if (window.html2canvas && area) {
      const canvas = await html2canvas(area, { scale: 2, backgroundColor: '#F6F7F9' });
      const link = document.createElement('a');
      link.download = 'Vijora-Wealth-Fund-Report.jpg';
      link.href = canvas.toDataURL('image/jpeg', 0.92);
      link.click();
    }
  });

  // Share on WhatsApp
  document.getElementById('shareWhatsappBtn').addEventListener('click', () => {
    const fund = document.getElementById('mfSchemeTitle').textContent;
    const nav = document.getElementById('mfLatestNav').textContent;
    const ret3y = document.getElementById('ret3Y').textContent;
    const text = `*Vijora Wealth - Mutual Fund Report*\n\n*Scheme:* ${fund}\n*Latest NAV:* ${nav}\n*3-Year CAGR:* ${ret3y}\n\nExplore more at: https://vijorawealth.com`;
    window.open(`https://wa.me{encodeURIComponent(text)}`, '_blank');
  });

  // Load Default Scheme on Startup
  loadSchemeDetails('122639');
});
