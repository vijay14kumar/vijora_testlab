if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cloudflare.com";
}

let allSchemesCache = [];
let allocationChartInstance = null;
let mfNavChartInstance = null;
let currentPortfolioData = null;

function formatINR(num) {
  return "₹" + Math.round(num).toLocaleString("en-IN");
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-section").forEach((sec) => sec.classList.add("hidden"));
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));

  const target = document.getElementById("tab-" + tabId);
  if (target) target.classList.remove("hidden");

  const activeLink = document.querySelector(`.nav-item[data-tab="${tabId}"]`);
  if (activeLink) activeLink.classList.add("active");

  if (tabId === "mf-explorer" && !mfNavChartInstance) {
    loadSchemeDetails(122639);
  }
  if (tabId === "nfo-ncd") {
    loadLiveNfoAndNcd();
  }
}

function openCasModal() {
  document.getElementById("casModal").classList.remove("hidden");
  document.getElementById("casStatusMsg").classList.add("hidden");
}

function closeCasModal() {
  document.getElementById("casModal").classList.add("hidden");
}

function handleFileSelect(input) {
  const badge = document.getElementById("selectedFileBadge");
  if (input.files && input.files.length > 0) {
    const file = input.files[0];
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    document.getElementById("selectedFileName").textContent = "📄 " + file.name;
    document.getElementById("selectedFileSize").textContent = `✓ Selected • ${sizeMB} MB`;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

function togglePasswordVisibility() {
  const pwdInput = document.getElementById("casPdfPassword");
  pwdInput.type = pwdInput.type === "password" ? "text" : "password";
}

function showCasStatus(msg, isError = false) {
  const box = document.getElementById("casStatusMsg");
  box.textContent = msg;
  box.classList.remove("hidden", "error");
  if (isError) box.classList.add("error");
}

async function fetchSchemeNavByCode(schemeCode) {
  try {
    const res = await fetch(`https://mfapi.in{schemeCode}`);
    const data = await res.json();
    if (data && data.data && data.data.length > 0) {
      return {
        nav: parseFloat(data.data[0].nav),
        date: data.data[0].date,
        name: data.meta.scheme_name,
      };
    }
  } catch (e) {
    console.error("NAV fetch failed for", schemeCode);
  }
  return null;
}

async function processCasPdf() {
  const fileInput = document.getElementById("casPdfFile");
  const password = document.getElementById("casPdfPassword").value.trim();
  const investorName = document.getElementById("investorNameInput").value.trim() || "Valued Investor";
  const investorPhone = document.getElementById("investorPhoneInput").value.trim();

  if (!fileInput.files || fileInput.files.length === 0) {
    showCasStatus("Please select your MFCentral / CAMS CAS PDF file.", true);
    return;
  }

  const file = fileInput.files[0];
  const btn = document.getElementById("parseCasBtn");
  btn.disabled = true;
  showCasStatus("Reading CAS PDF in your browser...");

  try {
    const arrayBuffer = await file.arrayBuffer();
    const docOptions = { data: arrayBuffer };
    if (password) {
      docOptions.password = password;
    }

    const loadingTask = pdfjsLib.getDocument(docOptions);
    const pdf = await loadingTask.promise;
    let fullText = "";

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageStrings = textContent.items.map((item) => item.str);
      fullText += pageStrings.join(" ") + "\n";
    }

    showCasStatus("Extracting mutual fund schemes & units...");
    const parsedHoldings = await extractHoldingsFromCasText(fullText);

    if (parsedHoldings.length === 0) {
      showCasStatus(
        "PDF opened, but no active mutual fund units were detected. Make sure you uploaded a Detailed CAS statement.",
        true
      );
      btn.disabled = false;
      return;
    }

    const portfolioPayload = {
      investorName,
      investorPhone,
      asOfDate: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      holdings: parsedHoldings,
    };

    localStorage.setItem("vijora_client_portfolio", JSON.stringify(portfolioPayload));
    renderPortfolioDashboard(portfolioPayload);
    closeCasModal();
  } catch (err) {
    console.error(err);
    if (err.name === "PasswordException") {
      showCasStatus("This PDF is password-protected or the password is incorrect. Please enter the right password.", true);
    } else {
      showCasStatus("Could not read this PDF file. Please upload a valid MFCentral/CAMS CAS PDF.", true);
    }
  } finally {
    btn.disabled = false;
  }
}

async function extractHoldingsFromCasText(text) {
  if (allSchemesCache.length === 0) {
    try {
      const res = await fetch("https://mfapi.in");
      allSchemesCache = await res.json();
    } catch (e) {
      console.warn("Could not preload MFAPI scheme directory");
    }
  }

  const holdings = [];
  const isinRegex = /([A-Z0-9\s\-\(\)&\.]+?)\s*-\s*ISIN\s*:\s*(INF[A-Z0-9]{9})/gi;
  let match;

  while ((match = isinRegex.exec(text)) !== null) {
    const rawSchemeName = match[1].replace(/\s+/g, " ").trim();
    const isin = match[2].trim();
    const snippet = text.substring(match.index, match.index + 900);

    const folioMatch = snippet.match(/Folio\s*No\s*:\s*([0-9\/A-Z]+)/i);
    const folio = folioMatch ? folioMatch[1] : "N/A";

    const unitsMatch = snippet.match(/Closing\s*Unit\s*Balance\s*:\s*([\d,]+\.\d+)/i);
    const units = unitsMatch ? parseFloat(unitsMatch[1].replace(/,/g, "")) : 0;

    const costMatch = snippet.match(/Total\s*Cost\s*Value\s*:\s*([\d,]+\.\d+)/i);
    const invested = costMatch ? parseFloat(costMatch[1].replace(/,/g, "")) : 0;

    const valMatch = snippet.match(/Market\s*Value\s*on[\s\S]*?:\s*INR\s*([\d,]+\.\d+)/i);
    const pdfMarketValue = valMatch ? parseFloat(valMatch[1].replace(/,/g, "")) : 0;

    if (units > 0) {
      let liveNav = pdfMarketValue > 0 ? pdfMarketValue / units : 0;
      const cleanSearch = rawSchemeName.split("-")[0].trim().toLowerCase();
      const matchedScheme = allSchemesCache.find((s) =>
        s.schemeName.toLowerCase().includes(cleanSearch.slice(0, 22))
      );

      if (matchedScheme) {
        const liveData = await fetchSchemeNavByCode(matchedScheme.schemeCode);
        if (liveData && liveData.nav) {
          liveNav = liveData.nav;
        }
      }

      const currentValue = liveNav > 0 ? units * liveNav : pdfMarketValue;

      holdings.push({
        schemeName: rawSchemeName,
        isin,
        folio,
        units,
        invested: invested > 0 ? invested : currentValue,
        nav: liveNav,
        currentValue,
      });
    }
  }

  return holdings;
}

function renderPortfolioDashboard(data) {
  currentPortfolioData = data;
  document.getElementById("emptyPortfolioCard").classList.add("hidden");
  document.getElementById("activePortfolioView").classList.remove("hidden");
  document.getElementById("sendToAdvisorBtn").classList.remove("hidden");

  document.getElementById("clientBadge").classList.remove("hidden");
  document.getElementById("clientNameDisplay").textContent = data.investorName;
  document.getElementById("welcomeTitle").textContent = `Welcome back, ${data.investorName}`;
  document.getElementById("welcomeSubtitle").textContent =
    `Consolidated Mutual Fund Portfolio • Verified via CAS Statement`;

  let totalInvested = 0;
  let totalCurrent = 0;
  const tbody = document.getElementById("holdingsTableBody");
  tbody.innerHTML = "";

  data.holdings.forEach((item) => {
    totalInvested += item.invested;
    totalCurrent += item.currentValue;
    const gain = item.currentValue - item.invested;
    const gainPct = item.invested > 0 ? ((gain / item.invested) * 100).toFixed(2) : "0.00";
    const isPositive = gain >= 0;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>
        <span class="scheme-cell-title">${item.schemeName}</span>
        <span class="scheme-cell-folio">Folio: ${item.folio} • ISIN: ${item.isin}</span>
      </td>
      <td>${item.units.toFixed(3)}</td>
      <td>${formatINR(item.invested)}</td>
      <td>₹${item.nav.toFixed(2)}</td>
      <td><strong>${formatINR(item.currentValue)}</strong></td>
      <td class="${isPositive ? "profit" : "loss"}">
        ${isPositive ? "+" : ""}${formatINR(gain)} (${gainPct}%)
      </td>
    `;
    tbody.appendChild(tr);
  });

  const overallProfit = totalCurrent - totalInvested;
  const overallPct = totalInvested > 0 ? ((overallProfit / totalInvested) * 100).toFixed(2) : "0.00";

  document.getElementById("kpiInvested").textContent = formatINR(totalInvested);
  document.getElementById("kpiCurrent").textContent = formatINR(totalCurrent);
  document.getElementById("kpiSchemesCount").textContent = `${data.holdings.length} Active Schemes`;
  document.getElementById("kpiAsOfDate").textContent = data.asOfDate;

  const profitEl = document.getElementById("kpiProfit");
  profitEl.textContent = `${overallProfit >= 0 ? "+" : ""}${formatINR(overallProfit)}`;
  profitEl.className = `kpi-value ${overallProfit >= 0 ? "profit" : "loss"}`;
  document.getElementById("kpiReturnPct").textContent = `${overallProfit >= 0 ? "+" : ""}${overallPct}%`;

  renderAllocationChart(data.holdings);
}

function renderAllocationChart(holdings) {
  const ctx = document.getElementById("allocationChart").getContext("2d");
  if (allocationChartInstance) allocationChartInstance.destroy();

  const labels = holdings.slice(0, 6).map((h) => h.schemeName.slice(0, 24) + "...");
  const values = holdings.slice(0, 6).map((h) => Math.round(h.currentValue));

  allocationChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: ["#0F172A", "#C59B27", "#059669", "#3B82F6", "#6366F1", "#D97706"],
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "bottom" } },
    },
  });
}

function sharePortfolioWithAdvisor() {
  if (!currentPortfolioData) return;
  let totalInv = 0;
  let totalCur = 0;

  let lines = currentPortfolioData.holdings.map((h, i) => {
    totalInv += h.invested;
    totalCur += h.currentValue;
    return `${i + 1}. ${h.schemeName} (Folio: ${h.folio}) - Units: ${h.units.toFixed(2)}, Value: ${formatINR(h.currentValue)}`;
  });

  const msg =
    `*VIJORA WEALTH - CLIENT CAS PORTFOLIO SYNC*\n` +
    `Client: ${currentPortfolioData.investorName}\n` +
    `Phone: ${currentPortfolioData.investorPhone || "N/A"}\n` +
    `Total Invested: ${formatINR(totalInv)}\n` +
    `Current Value: ${formatINR(totalCur)}\n\n` +
    `*Holdings:*\n` +
    lines.join("\n");

  const waUrl = `https://wa.me{encodeURIComponent(msg)}`;
  window.open(waUrl, "_blank");
}

async function loadLiveNfoAndNcd() {
  const nfoGrid = document.getElementById("liveNfoGrid");
  const ncdGrid = document.getElementById("liveNcdGrid");

  try {
    const nfoRes = await fetch("nfos.json?t=" + Date.now());
    const nfos = await nfoRes.json();
    if (Array.isArray(nfos) && nfos.length > 0) {
      nfoGrid.innerHTML = nfos
        .map(
          (n) => `
          <div class="card strategy-card">
            <span class="badge-green">${n.category || "OPEN NFO • ₹10 NAV"}</span>
            <h3>${n.scheme_name || n.name}</h3>
            <p class="subtitle">${n.amc || ""} • Closes: <strong>${n.close_date || "Open"}</strong></p>
            <a href="https://wa.me{encodeURIComponent("Hello Vijora Wealth, I want to invest in NFO: " + (n.scheme_name || n.name))}" target="_blank" class="btn-gold full-width">Invest / Request Form</a>
          </div>`
        )
        .join("");
    } else {
      nfoGrid.innerHTML = `<div class="card"><p class="subtitle">No active NFOs at the moment. Contact us for upcoming launches.</p></div>`;
    }
  } catch (e) {
    nfoGrid.innerHTML = `<div class="card"><p class="subtitle">Connect with Vijora Wealth on WhatsApp for the latest NFO list.</p></div>`;
  }

  try {
    const ncdRes = await fetch("ncds.json?t=" + Date.now());
    const ncds = await ncdRes.json();
    if (Array.isArray(ncds) && ncds.length > 0) {
      ncdGrid.innerHTML = ncds
        .map(
          (b) => `
          <div class="card strategy-card">
            <span class="badge-gold">${b.rating || "RATED NCD"} • ${b.coupon || b.yield || "High Yield"}</span>
            <h3>${b.issuer || b.name}</h3>
            <p class="subtitle">Tenure: <strong>${b.tenure || "Flexible"}</strong> • Min: ${b.min_investment || "₹10,000"}</p>
            <a href="https://wa.me{encodeURIComponent("Hello Vijora Wealth, share details for NCD: " + (b.issuer || b.name))}" target="_blank" class="btn-navy full-width">Apply / Request Brochure</a>
          </div>`
        )
        .join("");
    } else {
      ncdGrid.innerHTML = `<div class="card"><p class="subtitle">No active NCD issues right now.</p></div>`;
    }
  } catch (e) {
    ncdGrid.innerHTML = `<div class="card"><p class="subtitle">Connect with Vijora Wealth on WhatsApp for active Corporate NCDs.</p></div>`;
  }
}

function loadDemoPortfolio() {
  const demo = {
    investorName: "Rahul Sharma (Demo)",
    investorPhone: "9876543210",
    asOfDate: "Today (Demo)",
    holdings: [
      {
        schemeName: "Parag Parikh Flexi Cap Fund - Direct Growth",
        isin: "INF879O01027",
        folio: "10293847",
        units: 7025.61,
        invested: 400000,
        nav: 84.32,
        currentValue: 592400,
      },
      {
        schemeName: "HDFC Mid-Cap Opportunities Fund - Growth",
        isin: "INF179K01CR2",
        folio: "55482910",
        units: 2845.12,
        invested: 350000,
        nav: 163.61,
        currentValue: 465500,
      },
      {
        schemeName: "SBI Small Cap Fund - Regular Growth",
        isin: "INF200K01T28",
        folio: "88291034",
        units: 2189.2,
        invested: 250000,
        nav: 156.45,
        currentValue: 342500,
      },
    ],
  };
  renderPortfolioDashboard(demo);
}

function clearSavedPortfolio() {
  localStorage.removeItem("vijora_client_portfolio");
  location.reload();
}

async function searchMutualFunds(query) {
  const dropdown = document.getElementById("mfSearchResults");
  if (!query || query.length < 3) {
    dropdown.classList.add("hidden");
    return;
  }

  if (allSchemesCache.length === 0) {
    const res = await fetch("https://mfapi.in");
    allSchemesCache = await res.json();
  }

  const words = query.toLowerCase().split(" ").filter(Boolean);
  const matches = allSchemesCache
    .filter((s) => words.every((w) => s.schemeName.toLowerCase().includes(w)))
    .slice(0, 12);

  dropdown.innerHTML = matches
    .map(
      (m) =>
        `<div class="search-item" onclick="loadSchemeDetails(${m.schemeCode}); document.getElementById('mfSearchResults').classList.add('hidden');">
          ${m.schemeName}
        </div>`
    )
    .join("");
  dropdown.classList.remove("hidden");
}

async function loadSchemeDetails(schemeCode) {
  try {
    const res = await fetch(`https://mfapi.in{schemeCode}`);
    const data = await res.json();
    if (!data || !data.data) return;

    document.getElementById("schemeName").textContent = data.meta.scheme_name;
    document.getElementById("schemeCategory").textContent = data.meta.scheme_category || "Mutual Fund";
    document.getElementById("schemeHouse").textContent = `${data.meta.fund_house} • Scheme Code: ${schemeCode}`;
    document.getElementById("schemeNav").textContent = `₹${parseFloat(data.data[0].nav).toFixed(2)}`;
    document.getElementById("schemeNavDate").textContent = `As of ${data.data[0].date}`;

    const recent = data.data.slice(0, 250).reverse();
    const labels = recent.map((d) => d.date);
    const navs = recent.map((d) => parseFloat(d.nav));

    const ctx = document.getElementById("mfNavChart").getContext("2d");
    if (mfNavChartInstance) mfNavChartInstance.destroy();

    mfNavChartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "NAV (₹)",
            data: navs,
            borderColor: "#C59B27",
            backgroundColor: "rgba(197, 155, 39, 0.12)",
            fill: true,
            tension: 0.25,
            pointRadius: 0,
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  } catch (e) {
    console.error("Failed to load scheme details", e);
  }
}

function calculateSIP() {
  const p = parseFloat(document.getElementById("sipAmount").value);
  const r = parseFloat(document.getElementById("sipRate").value) / 100 / 12;
  const n = parseFloat(document.getElementById("sipYears").value) * 12;

  document.getElementById("sipAmtLabel").textContent = formatINR(p);
  document.getElementById("sipRateLabel").textContent = `${document.getElementById("sipRate").value}%`;
  document.getElementById("sipYearsLabel").textContent = `${document.getElementById("sipYears").value} Years`;

  const futureValue = p * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
  const invested = p * n;
  const gain = futureValue - invested;

  document.getElementById("calcInvested").textContent = formatINR(invested);
  document.getElementById("calcGain").textContent = formatINR(gain);
  document.getElementById("calcTotal").textContent = formatINR(futureValue);
}

window.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem("vijora_client_portfolio");
  if (saved) {
    try {
      renderPortfolioDashboard(JSON.parse(saved));
    } catch (e) {}
  }
});
