document.addEventListener('DOMContentLoaded', () => {
  // 1. Model Asset Allocation Donut Chart
  const assetCanvas = document.getElementById('assetChart');
  if (assetCanvas) {
    const assetCtx = assetCanvas.getContext('2d');
    new Chart(assetCtx, {
      type: 'doughnut',
      data: {
        labels: ['Equity', 'Debt', 'Gold'],
        datasets: [{
          data: [70, 20, 10],
          backgroundColor: ['#0F766E', '#1B263B', '#C5A038'],
          borderWidth: 2,
          borderColor: '#FFFFFF',
          hoverOffset: 4
        }]
      },
      options: {
        cutout: '64%',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${ctx.parsed}%`
            }
          }
        }
      }
    });
  }

  // 2. Wealth Creation Index Area Chart
  const growthCanvas = document.getElementById('growthChart');
  if (growthCanvas) {
    const growthCtx = growthCanvas.getContext('2d');

    const goldGradient = growthCtx.createLinearGradient(0, 0, 0, 240);
    goldGradient.addColorStop(0, 'rgba(197, 160, 56, 0.32)');
    goldGradient.addColorStop(1, 'rgba(197, 160, 56, 0.02)');

    const greenGradient = growthCtx.createLinearGradient(0, 0, 0, 240);
    greenGradient.addColorStop(0, 'rgba(15, 118, 110, 0.25)');
    greenGradient.addColorStop(1, 'rgba(15, 118, 110, 0.01)');

    new Chart(growthCtx, {
      type: 'line',
      data: {
        labels: ['2021', '2022', '2023', '2024', '2025', '2026'],
        datasets: [
          {
            label: 'Model Portfolio',
            data: [100, 128, 168, 224, 246, 312],
            borderColor: '#C5A038',
            backgroundColor: goldGradient,
            borderWidth: 2.2,
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 4
          },
          {
            label: 'Nifty 50',
            data: [100, 115, 142, 178, 192, 235],
            borderColor: '#0F766E',
            backgroundColor: greenGradient,
            borderWidth: 2,
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            pointHoverRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            mode: 'index',
            intersect: false,
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y} pts`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: '#6B7280', font: { size: 11 } }
          },
          y: {
            display: true,
            ticks: { display: false },
            border: { display: false },
            grid: { color: '#F3F4F6' }
          }
        }
      }
    });
  }

  // 3. Featured Investment Opportunities Tab Filter
  const filterButtons = document.querySelectorAll('.tab-btn');
  const tableRows = document.querySelectorAll('#opportunitiesTable tbody tr');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const category = btn.dataset.filter;
      tableRows.forEach((row) => {
        if (category === 'all' || row.dataset.category === category) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    });
  });

  // 4. Button Actions
  const portalBtn = document.getElementById('clientPortalBtn');
  if (portalBtn) {
    portalBtn.addEventListener('click', () => {
      alert('Opening Vijora Wealth Client Portal (CAS Upload & Login)...');
    });
  }

  const compareBtn = document.getElementById('compareBtn');
  if (compareBtn) {
    compareBtn.addEventListener('click', () => {
      alert('Opening Mutual Fund & NCD Comparison Tool...');
    });
  }
});
