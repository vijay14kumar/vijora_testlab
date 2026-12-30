/**
 * Vijora Wealth - Standalone Live AMFI NAV Connector
 * Direct GitHub Raw: vijay14kumar/vijora_testlab
 */
(function () {
    // Poora sahi GitHub Raw URL
    const RAW_HOST = "https://githubusercontent.com";
    const REPO_PATH = "/vijay14kumar/vijora_testlab/main/nav_data.json";
    const GITHUB_NAV_URL = RAW_HOST + REPO_PATH;

    let vijoraNavCache = [];

    // 1. Seedha GitHub se fresh NAV data load karein
    async function loadVijoraGitHubNav() {
        updateStatusBadge("⏳ Loading live AMFI schemes...");
        try {
            const response = await fetch(`${GITHUB_NAV_URL}?v=${Date.now()}`);
            if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

            vijoraNavCache = await response.json();
            const countFormatted = vijoraNavCache.length.toLocaleString("en-IN");

            updateStatusBadge(`✓ Live Search Ready! (${countFormatted} Schemes) Type the fund name.`);
            console.log(`Vijora Wealth: ${countFormatted} schemes loaded from GitHub!`);

            // Default fund (Parag Parikh Flexi Cap Direct Growth - 122639) ka live NAV dikhayein
            const defaultFund = vijoraNavCache.find(item => item.c === "122639") || vijoraNavCache[0];
            if (defaultFund) {
                updateLiveNavDisplay(defaultFund);
            }
        } catch (err) {
            console.error("Live NAV Load Error:", err);
            updateStatusBadge("⚠️ Data load error. Please refresh page.");
        }
    }

    // 2. Search Box dhoondhna ya create karna
    function getOrCreateSearchInput() {
        // Pehle existing input dhoondhein
        let input = Array.from(document.querySelectorAll("input")).find(inp =>
            (inp.placeholder && (inp.placeholder.toLowerCase().includes("amfi") || inp.placeholder.toLowerCase().includes("fund") || inp.placeholder.toLowerCase().includes("search"))) ||
            (inp.id && inp.id.toLowerCase().includes("search"))
        );

        // Agar "Click to search live AMFI" koi button ya div hai, toh uske andar input box banayein
        if (!input) {
            const triggerEl = Array.from(document.querySelectorAll("button, div, span")).find(el =>
                el.children.length === 0 && el.textContent.includes("Click to search live AMFI")
            );
            if (triggerEl) {
                input = document.createElement("input");
                input.type = "text";
                input.id = "vw-live-search-input";
                input.style.cssText = `
                    width: 100%;
                    padding: 12px 16px;
                    font-size: 14px;
                    border: 2px solid #0f766e;
                    border-radius: 10px;
                    outline: none;
                    background: #ffffff;
                    color: #0f172a;
                `;
                triggerEl.replaceWith(input);
            }
        }
        return input;
    }

    // 3. Status Badge update karein
    function updateStatusBadge(messageText) {
        const searchInput = getOrCreateSearchInput();
        if (!searchInput) return;

        let badge = document.getElementById("vw-live-status-text");
        if (!badge) {
            badge = document.createElement("div");
            badge.id = "vw-live-status-text";
            badge.style.cssText = "font-size: 13px; margin-top: 8px; margin-bottom: 8px; font-weight: 600;";
            searchInput.parentNode.insertAdjacentElement("afterend", badge);
        }
        badge.textContent = messageText;
        badge.style.color = messageText.startsWith("✓") ? "#059669" : "#d97706";
    }

    // 4. Live Search Dropdown Setup
    function setupLiveSearch() {
        const searchInput = getOrCreateSearchInput();
        if (!searchInput) return;

        searchInput.placeholder = "Type the fund name (e.g., HDFC Flexi Cap, Parag Parikh)...";

        let dropdown = document.getElementById("vw-live-nav-dropdown");
        if (!dropdown) {
            dropdown = document.createElement("div");
            dropdown.id = "vw-live-nav-dropdown";
            dropdown.style.cssText = `
                position: absolute;
                left: 0;
                top: 100%;
                z-index: 99999;
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-radius: 10px;
                box-shadow: 0 12px 28px rgba(0,0,0,0.18);
                max-height: 340px;
                overflow-y: auto;
                width: 100%;
                display: none;
                margin-top: 4px;
            `;
            searchInput.parentNode.style.position = "relative";
            searchInput.parentNode.appendChild(dropdown);
        }

        searchInput.addEventListener("input", function () {
            const query = this.value.toLowerCase().trim();
            if (query.length < 2) {
                dropdown.style.display = "none";
                return;
            }

            if (vijoraNavCache.length === 0) {
                dropdown.innerHTML = `<div style="padding:12px; color:#d97706; font-size:13px;">Data load ho raha hai, 2 second rukhein...</div>`;
                dropdown.style.display = "block";
                return;
            }

            const words = query.split(/\s+/);
            const matches = vijoraNavCache.filter(item => {
                const name = item.n.toLowerCase();
                return words.every(w => name.includes(w)) || item.c === query;
            }).slice(0, 25);

            if (matches.length === 0) {
                dropdown.innerHTML = `<div style="padding:12px; color:#64748b; font-size:13px;">Koi scheme nahi mili...</div>`;
            } else {
                dropdown.innerHTML = matches.map(item => `
                    <div class="vw-nav-option" data-code="${item.c}" style="
                        padding: 10px 14px;
                        border-bottom: 1px solid #f1f5f9;
                        cursor: pointer;
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        font-size: 13px;
                        color: #1e293b;
                    ">
                        <span style="font-weight:500; padding-right:10px;">${item.n}</span>
                        <span style="font-weight:700; color:#0f766e; white-space:nowrap;">₹${Number(item.v).toFixed(2)}</span>
                    </div>
                `).join("");
            }

            dropdown.style.display = "block";

            dropdown.querySelectorAll(".vw-nav-option").forEach(el => {
                el.addEventListener("mouseenter", () => el.style.background = "#f1f5f9");
                el.addEventListener("mouseleave", () => el.style.background = "#ffffff");
                el.addEventListener("click", () => {
                    const code = el.getAttribute("data-code");
                    const selected = vijoraNavCache.find(x => x.c === code);
                    if (selected) {
                        searchInput.value = selected.n;
                        updateLiveNavDisplay(selected);
                    }
                    dropdown.style.display = "none";
                });
            });
        });

        document.addEventListener("click", (e) => {
            if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
                dropdown.style.display = "none";
            }
        });
    }

    // 5. Quick Chip Buttons Setup
    function setupQuickChips() {
        const chipMap = {
            "parag parikh": "122639",
            "hdfc flexi": "118955",
            "axis midcap": "120505",
            "sbi small": "125497",
            "icici prudential balanced": "120377",
            "mirae asset elss": "135781"
        };

        document.querySelectorAll("button, span, a, div").forEach(el => {
            if (el.children.length === 0 && el.textContent) {
                const txt = el.textContent.toLowerCase().trim();
                for (const [key, code] of Object.entries(chipMap)) {
                    if (txt.startsWith(key)) {
                        el.style.cursor = "pointer";
                        el.addEventListener("click", (e) => {
                            e.stopPropagation();
                            const found = vijoraNavCache.find(item => item.c === code);
                            if (found) updateLiveNavDisplay(found);
                        });
                    }
                }
            }
        });
    }

    // 6. Screen par Scheme Name, Latest NAV aur Date update karein
    function updateLiveNavDisplay(scheme) {
        const formattedNav = `₹${Number(scheme.v).toFixed(2)}`;

        const headings = Array.from(document.querySelectorAll("h3"));
        const fundTitle = headings.find(h =>
            h.textContent.includes("Fund") || h.textContent.includes("Plan") || h.id.toLowerCase().includes("fund")
        );
        if (fundTitle) {
            fundTitle.textContent = scheme.n;
        }

        const allElements = Array.from(document.querySelectorAll("*"));
        const navPriceEl = allElements.find(el =>
            el.children.length === 0 &&
            /^₹\s*\d+(\.\d+)?/.test(el.textContent.trim()) &&
            !el.textContent.includes("Cr") &&
            !el.textContent.includes(",")
        );
        if (navPriceEl) {
            navPriceEl.textContent = formattedNav;
        }

        const feedBadge = allElements.find(el =>
            el.children.length === 0 && el.textContent.includes("Live AMFI Feed")
        );
        if (feedBadge && scheme.d) {
            feedBadge.textContent = `• Live AMFI Feed (${scheme.d})`;
        }

        if (typeof window.loadSchemeDetails === "function") {
            try { window.loadSchemeDetails(scheme.c, scheme.n); } catch (e) {}
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            setupLiveSearch();
            setupQuickChips();
            loadVijoraGitHubNav();
        });
    } else {
        setupLiveSearch();
        setupQuickChips();
        loadVijoraGitHubNav();
    }
})();
