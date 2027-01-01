/* ==================== VIJORA WEALTH: CLIENT PORTAL & FIXED LOGO LOGIC (client-portal.js) ==================== */
(function () {
  const sidebarMenuHTML = `
    <div id="vwClientSidebarGroup">
      <div class="vw-sb-section-tag">Client Wealth Menu</div>

      <!-- 1. My Portfolio -->
      <div class="vw-sb-item open">
        <button type="button" class="vw-sb-parent active" onclick="toggleVwMenu(this)">
          <span>💼 My Portfolio</span><span>▾</span>
        </button>
        <div class="vw-sb-sublist">
          <button type="button" class="vw-sb-sublink active" onclick="openVwClientTab('tab-summary', this)">• Portfolio Summary</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-holdings', this)">• My Holdings</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-allocation', this)">• Asset Allocation</button>
        </div>
      </div>

      <!-- 2. My SIP & SWP -->
      <div class="vw-sb-item">
        <button type="button" class="vw-sb-parent" onclick="toggleVwMenu(this)">
          <span>📅 My SIP &amp; SWP</span><span>▾</span>
        </button>
        <div class="vw-sb-sublist">
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-sips', this)">• Active SIPs</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-new-sip', this)">• Start New SIP / Top-Up</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-swp', this)">• SWP Plans</button>
        </div>
      </div>

      <!-- 3. Quick Transactions -->
      <div class="vw-sb-item">
        <button type="button" class="vw-sb-parent" onclick="toggleVwMenu(this)">
          <span>⚡ Quick Transactions</span><span>▾</span>
        </button>
        <div class="vw-sb-sublist">
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-lumpsum', this)">• Purchase / Lumpsum</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-redeem', this)">• Redeem / Switch</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-orders', this)">• Order Book</button>
        </div>
      </div>

      <!-- 4. Statements & Tax Reports -->
      <div class="vw-sb-item">
        <button type="button" class="vw-sb-parent" onclick="toggleVwMenu(this)">
          <span>📄 Statements &amp; Tax</span><span>▾</span>
        </button>
        <div class="vw-sb-sublist">
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-tax', this)">• Capital Gains (Tax P&amp;L)</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-soa', this)">• Folio Statement (SOA)</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-cas', this)">• Upload CAS PDF</button>
        </div>
      </div>

      <!-- 5. KYC & Bank Mandate -->
      <div class="vw-sb-item">
        <button type="button" class="vw-sb-parent" onclick="toggleVwMenu(this)">
          <span>🏦 KYC &amp; Mandate</span><span>▾</span>
        </button>
        <div class="vw-sb-sublist">
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-mandate', this)">• e-Mandate / Autopay</button>
          <button type="button" class="vw-sb-sublink" onclick="openVwClientTab('tab-kyc', this)">• KYC &amp; Nominee Status</button>
        </div>
      </div>
    </div>
  `;

  const clientDashboardHTML = `
    <div id="vwClientPortalView">
      <div class="vw-cp-banner">
        <div>
          <span style="font-size: 10px; font-weight: 700; color: #8A6D1B;">CLIENT WEALTH PORTAL • ARN-148293</span>
          <h2 id="vwClientHeading">Welcome back, Investor</h2>
          <div class="vw-cp-sub">Consolidated Mutual Fund, SIP &amp; BSE StAR MF Portfolio</div>
        </div>
        <div class="vw-cp-actions">
          <button type="button" class="vw-btn-white" onclick="openVwClientTab('tab-cas')">📤 Upload CAS PDF</button>
          <button type="button" class="vw-btn-white" onclick="openVwClientTab('tab-tax')">📄 Tax P&amp;L Report</button>
          <button type="button" class="btn-gold-cta" onclick="openVwClientTab('tab-new-sip')">+ Start New SIP</button>
        </div>
      </div>

      <div class="vw-kpi-grid">
        <div class="vw-kpi-card" style="border-left: 3px solid #0B1F3A;">
          <span>Current Portfolio Value</span>
          <strong id="vwKpiCurr">₹0.00</strong>
          <span class="vw-pill-green">Live AMFI Valuation</span>
        </div>
        <div class="vw-kpi-card">
          <span>Total Invested Amount</span>
          <strong id="vwKpiInv">₹0.00</strong>
          <span style="font-size: 10px; color: #6B7280;">Across Mapped Folios</span>
        </div>
        <div class="vw-kpi-card">
          <span>Total Gain &amp; XIRR</span>
          <strong id="vwKpiGain" style="color: #0F766E;">+₹0.00</strong>
          <span style="font-size: 10px; color: #0F766E;">XIRR: 0.0% p.a.</span>
        </div>
        <div class="vw-kpi-card" style="border-left: 3px solid #C89B3C;">
          <span>Active Monthly SIPs</span>
          <strong id="vwKpiSip">₹0 / mo</strong>
          <span style="font-size: 10px; color: #6B7280;">e-NACH Autopay Active</span>
        </div>
      </div>

      <div id="tab-summary" class="vw-subpanel active">
        <div class="vw-two-col">
          <div class="vw-card">
            <div class="vw-card-head">
              <h3>💼 My Mutual Fund Holdings</h3>
              <button type="button" class="vw-btn-white" onclick="openVwClientTab('tab-cas')">🔄 Sync CAS PDF</button>
            </div>
            <div style="overflow-x: auto;">
              <table class="vw-table">
                <thead>
                  <tr>
                    <th>Scheme Name</th>
                    <th>Folio No.</th>
                    <th>Invested</th>
                    <th>Current Value</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colspan="5" style="text-align: center; color: #6B7280; padding: 18px;">
                      No holdings synced yet. Click <strong>"📤 Upload CAS PDF"</strong> or <strong>"+ Start New SIP"</strong> to activate your live portfolio.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="vw-card">
            <div class="vw-card-head">
              <h3>📅 Active Monthly SIPs</h3>
              <button type="button" class="vw-btn-white" onclick="openVwClientTab('tab-new-sip')">+ Add SIP</button>
            </div>
            <div class="vw-sip-row">
              <div>
                <strong style="display: block; font-size: 11.5px; color: #0B1F3A;">No Active SIP Schedule</strong>
                <span style="font-size: 10px; color: #6B7280;">Start disciplined monthly investing from ₹500/mo</span>
              </div>
              <span class="vw-pill-green">Ready</span>
            </div>
          </div>
        </div>
      </div>

      <div id="tab-allocation" class="vw-subpanel">
        <div class="vw-card">
          <div class="vw-card-head"><h3>📊 Asset Allocation Breakdown (Equity / Debt / Gold)</h3></div>
          <div class="vw-quick-grid">
            <div class="vw-action-tile"><h4>Equity Funds</h4><p>Long-term wealth creation &amp; Flexi/Mid/Small cap exposure.</p><strong>0% Allocated</strong></div>
            <div class="vw-action-tile"><h4>Debt &amp; Liquid</h4><p>Capital stability, emergency corpus &amp; fixed-income NCDs.</p><strong>0% Allocated</strong></div>
            <div class="vw-action-tile"><h4>Gold &amp; Hybrid</h4><p>Inflation hedge &amp; balanced multi-asset allocation.</p><strong>0% Allocated</strong></div>
          </div>
        </div>
      </div>

      <div id="tab-transactions" class="vw-subpanel">
        <div class="vw-card">
          <div class="vw-card-head"><h3>⚡ Quick Investment &amp; Service Desk</h3></div>
          <div class="vw-quick-grid">
            <div class="vw-action-tile">
              <h4>Start New SIP / Top-Up</h4>
              <p>Start a new monthly SIP or increase your existing SIP installment.</p>
              <button type="button" class="btn-navy-solid" onclick="openWhatsApp('Hello Vijora Wealth, I want to start a New SIP / SIP Top-Up.')">Proceed on WhatsApp →</button>
            </div>
            <div class="vw-action-tile">
              <h4>Purchase / Lumpsum</h4>
              <p>Invest one-time surplus funds into top-rated mutual fund schemes.</p>
              <button type="button" class="btn-navy-solid" onclick="openWhatsApp('Hello Vijora Wealth, I want to make a Lumpsum / Additional Purchase.')">Invest Lumpsum →</button>
            </div>
            <div class="vw-action-tile">
              <h4>Redeem / Switch / SWP</h4>
              <p>Withdraw funds to bank, switch schemes, or start monthly SWP income.</p>
              <button type="button" class="vw-btn-white" onclick="openWhatsApp('Hello Vijora Wealth, I want to place a Redeem / Switch / SWP request.')">Place Request →</button>
            </div>
          </div>
        </div>
      </div>

      <div id="tab-statements" class="vw-subpanel">
        <div class="vw-card">
          <div class="vw-card-head"><h3>📄 Statements, Tax P&amp;L &amp; CAS PDF Import</h3></div>
          <div class="vw-quick-grid">
            <div class="vw-action-tile">
              <h4>Upload CAMS / KFintech CAS PDF</h4>
              <p>Consolidate all your external mutual fund folios into Vijora Wealth.</p>
              <input type="file" accept=".pdf" style="font-size: 10px; margin-bottom: 8px;" onchange="alert('CAS PDF selected! Click Sync Portfolio Now to share with advisor.');" />
              <button type="button" class="btn-gold-cta" onclick="openWhatsApp('Hello Vijora Wealth, I am sharing my CAMS/KFintech CAS PDF for portfolio sync.')">Sync Portfolio Now</button>
            </div>
            <div class="vw-action-tile">
              <h4>Capital Gains (Tax P&amp;L)</h4>
              <p>Download FY STCG &amp; LTCG realized gains statement for ITR filing.</p>
              <button type="button" class="vw-btn-white" onclick="openWhatsApp('Hello Vijora Wealth, please send my FY Capital Gains Tax P&L report.')">Request Tax Report</button>
            </div>
            <div class="vw-action-tile">
              <h4>Folio Statement (SOA)</h4>
              <p>Get official AMC Statement of Account directly on your email.</p>
              <button type="button" class="vw-btn-white" onclick="openWhatsApp('Hello Vijora Wealth, please send my latest Folio SOA statement.')">Request SOA</button>
            </div>
          </div>
        </div>
      </div>

      <div id="tab-kyc" class="vw-subpanel">
        <div class="vw-card">
          <div class="vw-card-head"><h3>🏦 BSE StAR MF KYC &amp; Bank e-Mandate Status</h3></div>
          <div class="vw-two-col">
            <div class="vw-action-tile">
              <h4>e-Mandate / UPI Autopay</h4>
              <p>Register or upgrade your bank NACH mandate limit for seamless SIPs.</p>
              <button type="button" class="btn-navy-solid" onclick="openWhatsApp('Hello Vijora Wealth, I want to register/upgrade my Bank e-Mandate.')">Register e-Mandate →</button>
            </div>
            <div class="vw-action-tile">
              <h4>KYC &amp; Nominee Verification</h4>
              <p>Ensure your CKYC, PAN-Aadhaar link, and 100% Nominee details are updated.</p>
              <button type="button" class="vw-btn-white" onclick="openWhatsApp('Hello Vijora Wealth, please verify my KYC and Nominee status.')">Verify KYC / Nominee</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  window.toggleVwMenu = function (btn) {
    const parent = btn.closest(".vw-sb-item");
    if (parent) parent.classList.toggle("open");
  };

  window.toggleVwSidebarSize = function () {
    const sb = document.querySelector(".left-sidebar");
    const btn = document.getElementById("vwSidebarToggleBtn");
    if (!sb || !btn) return;
    sb.classList.toggle("vw-collapsed");
    btn.innerHTML = sb.classList.contains("vw-collapsed") ? "☰" : "◀ Compact Menu";
  };

  window.openVwClientTab = function (tabKey, clickedBtn) {
    const dashNav = document.querySelector('.sidebar-nav a[data-view="dashboard"], .sidebar-nav a');
    if (dashNav && !document.getElementById("view-dashboard").classList.contains("active")) {
      dashNav.click();
    }

    document.querySelectorAll(".vw-sb-sublink").forEach((b) => b.classList.remove("active"));
    if (clickedBtn) clickedBtn.classList.add("active");

    document.querySelectorAll(".vw-subpanel").forEach((p) => p.classList.remove("active"));

    if (tabKey === "tab-summary" || tabKey === "tab-holdings" || tabKey === "tab-sips") {
      document.getElementById("tab-summary").classList.add("active");
    } else if (tabKey === "tab-allocation") {
      document.getElementById("tab-allocation").classList.add("active");
    } else if (["tab-new-sip", "tab-swp", "tab-lumpsum", "tab-redeem", "tab-orders"].includes(tabKey)) {
      document.getElementById("tab-transactions").classList.add("active");
    } else if (["tab-tax", "tab-soa", "tab-cas"].includes(tabKey)) {
      document.getElementById("tab-statements").classList.add("active");
    } else if (["tab-mandate", "tab-kyc"].includes(tabKey)) {
      document.getElementById("tab-kyc").classList.add("active");
    }
  };

     setInterval(function () {
    const sidebarTop = document.querySelector(".sidebar-top");
    const sidebarNav = document.querySelector(".sidebar-nav");
    const dashboardWrap = document.querySelector("#view-dashboard .content-wrap") || document.getElementById("view-dashboard");
    if (!sidebarNav || !dashboardWrap) return;

    // 1. सबसे ऊपर फिक्स्ड vwlogo.jpg + उसके ठीक नीचे Compact Menu बटन लगाएं
    if (sidebarTop && !document.getElementById("vwFixedBrandArea")) {
      const oldBrand = sidebarTop.querySelector(".brand-centered");
      if (oldBrand) oldBrand.style.display = "none";

      const fixedHeader = document.createElement("div");
      fixedHeader.id = "vwFixedBrandArea";
      fixedHeader.className = "vw-fixed-brand-area";
      fixedHeader.innerHTML = `
        <img src="vwlogo.jpg" alt="Vijora Wealth" class="vw-main-logo-img" />
        <button type="button" id="vwSidebarToggleBtn" class="vw-sb-toggle-btn" onclick="toggleVwSidebarSize()">◀ Compact Menu</button>
      `;
      sidebarTop.insertBefore(fixedHeader, sidebarTop.firstChild);
    }

    // 2. क्लाइंट मेनू और डैशबोर्ड HTML जोड़ें
    if (!document.getElementById("vwClientSidebarGroup")) {
      sidebarNav.insertAdjacentHTML("afterbegin", sidebarMenuHTML);
    }
    if (!document.getElementById("vwClientPortalView")) {
      dashboardWrap.insertAdjacentHTML("afterbegin", clientDashboardHTML);
    }

    // 3. सीधा और पक्का लॉगिन चेक:
    // ऊपर के हेडर में जब क्लाइंट लॉगिन होता है, तो नाम वाला ड्रॉपडाउन (▾) दिखता है
    const headerButtons = Array.from(document.querySelectorAll(".top-header button, header button"));
    const clientProfileBtn = headerButtons.find((btn) => {
      const txt = (btn.textContent || "").trim();
      const style = window.getComputedStyle(btn);
      return (
        style.display !== "none" &&
        btn.offsetHeight > 0 &&
        txt.includes("▾") &&
        !txt.includes("Client Login") &&
        !txt.includes("Dashboard")
      );
    });

    const isLoggedIn = Boolean(clientProfileBtn);

    const sbGroup = document.getElementById("vwClientSidebarGroup");
    const cpView = document.getElementById("vwClientPortalView");
    const publicHero = dashboardWrap.querySelector(".about-hero-card");
    const publicCards = dashboardWrap.querySelector(".three-cards-grid");
    const publicProcess = dashboardWrap.querySelector(".process-container-card");
    const bottomCta = dashboardWrap.querySelector(".bottom-navy-cta");

    if (isLoggedIn) {
      sbGroup.style.setProperty("display", "block", "important");
      cpView.style.setProperty("display", "block", "important");
      if (publicHero) publicHero.style.display = "none";
      if (publicCards) publicCards.style.display = "none";
      if (publicProcess) publicProcess.style.display = "none";
      if (bottomCta) bottomCta.style.display = "none";

      const cleanName = clientProfileBtn.textContent.replace("▾", "").replace("👤", "").trim();
      if (cleanName && cleanName.length > 1) {
        document.getElementById("vwClientHeading").textContent = "Welcome back, " + cleanName;
      }
    } else {
      sbGroup.style.setProperty("display", "none", "important");
      cpView.style.setProperty("display", "none", "important");
      if (publicHero) publicHero.style.display = "";
      if (publicCards) publicCards.style.display = "";
      if (publicProcess) publicProcess.style.display = "";
      if (bottomCta) bottomCta.style.display = "";
    }
  }, 350);
})();

    // 3. सटीक लॉगिन/लॉगआउट जाँच:
    // सबसे पहले देखें कि क्या 'Client Login' बटन दिख रहा है
    const loginBtn = Array.from(document.querySelectorAll(".top-header button")).find(
      (btn) => (btn.textContent || "").includes("Client Login")
    );
    const isLoginBtnVisible = loginBtn && window.getComputedStyle(loginBtn).display !== "none" && loginBtn.offsetHeight > 0;

    const clientMenuWrap = document.querySelector(".client-menu-wrapper");
    const nameBtn = clientMenuWrap ? clientMenuWrap.querySelector("button") : null;
    const rawName = nameBtn ? nameBtn.textContent.replace("▾", "").replace("👤", "").trim() : "";

    // यदि Client Login बटन दिख रहा है, तो यूज़र निश्चित रूप से Logged Out है
    const isLoggedIn = !isLoginBtnVisible && Boolean(
      clientMenuWrap &&
      window.getComputedStyle(clientMenuWrap).display !== "none" &&
      clientMenuWrap.offsetHeight > 0 &&
      rawName.length > 1 &&
      !rawName.includes("Client Login")
    );

    const sbGroup = document.getElementById("vwClientSidebarGroup");
    const cpView = document.getElementById("vwClientPortalView");
    const publicHero = dashboardWrap.querySelector(".about-hero-card");
    const publicCards = dashboardWrap.querySelector(".three-cards-grid");
    const publicProcess = dashboardWrap.querySelector(".process-container-card");
    const bottomCta = dashboardWrap.querySelector(".bottom-navy-cta");

    if (isLoggedIn) {
      sbGroup.style.setProperty("display", "block", "important");
      cpView.style.setProperty("display", "block", "important");
      if (publicHero) publicHero.style.display = "none";
      if (publicCards) publicCards.style.display = "none";
      if (publicProcess) publicProcess.style.display = "none";
      if (bottomCta) bottomCta.style.display = "none";

      document.getElementById("vwClientHeading").textContent = "Welcome back, " + rawName;
    } else {
      // लॉगआउट होते ही क्लाइंट मेनू व डैशबोर्ड छिपाएं और सामान्य होमपेज वापस दिखाएं
      sbGroup.style.setProperty("display", "none", "important");
      cpView.style.setProperty("display", "none", "important");
      if (publicHero) publicHero.style.display = "";
      if (publicCards) publicCards.style.display = "";
      if (publicProcess) publicProcess.style.display = "";
      if (bottomCta) bottomCta.style.display = "";
    }
  }, 350);
})();

    // 2. क्लाइंट मेनू और डैशबोर्ड HTML जोड़ें
    if (!document.getElementById("vwClientSidebarGroup")) {
      sidebarNav.insertAdjacentHTML("afterbegin", sidebarMenuHTML);
    }
    if (!document.getElementById("vwClientPortalView")) {
      dashboardWrap.insertAdjacentHTML("afterbegin", clientDashboardHTML);
    }

    // 3. लॉगिन स्टेटस चेक करें
    const clientMenuWrap = document.querySelector(".client-menu-wrapper");
    const loginBtn = document.querySelector(".btn-client-login-dark");
    const isLoggedIn =
      (clientMenuWrap && window.getComputedStyle(clientMenuWrap).display !== "none" && clientMenuWrap.offsetHeight > 0) ||
      (loginBtn && window.getComputedStyle(loginBtn).display === "none");

    const sbGroup = document.getElementById("vwClientSidebarGroup");
    const cpView = document.getElementById("vwClientPortalView");
    const publicHero = dashboardWrap.querySelector(".about-hero-card");
    const publicCards = dashboardWrap.querySelector(".three-cards-grid");
    const publicProcess = dashboardWrap.querySelector(".process-container-card");
    const bottomCta = dashboardWrap.querySelector(".bottom-navy-cta");

    if (isLoggedIn) {
      sbGroup.style.setProperty("display", "block", "important");
      cpView.style.setProperty("display", "block", "important");
      if (publicHero) publicHero.style.display = "none";
      if (publicCards) publicCards.style.display = "none";
      if (publicProcess) publicProcess.style.display = "none";
      if (bottomCta) bottomCta.style.display = "none";

      if (clientMenuWrap) {
        const nameBtn = clientMenuWrap.querySelector("button");
        if (nameBtn) {
          const cleanName = nameBtn.textContent.replace("▾", "").replace("👤", "").trim();
          if (cleanName && cleanName.length > 1) {
            document.getElementById("vwClientHeading").textContent = "Welcome back, " + cleanName;
          }
        }
      }
    } else {
      sbGroup.style.display = "none";
      cpView.style.display = "none";
      if (publicHero) publicHero.style.display = "";
      if (publicCards) publicCards.style.display = "";
      if (publicProcess) publicProcess.style.display = "";
      if (bottomCta) bottomCta.style.display = "";
    }
  }, 400);
})();
