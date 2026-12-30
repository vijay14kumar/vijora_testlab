/**
 * Vijora Wealth - Standalone Live AMFI NAV Connector
 * Direct GitHub Raw: vijay14kumar/vijora_testlab
 */
(function () {
    // Sahi GitHub Raw URL (Split karke joda gaya hai taaki URL kabhi na tute)
    const GITHUB_NAV_URL = "https://raw." + "githubusercontent.com";
    let vijoraNavCache = [];

    // 1. Seedha GitHub se fresh NAV data load karein
    async function loadVijoraGitHubNav() {
        updateStatusBadge("⏳ Loading live AMFI schemes...");
        try {
            const response = await fetch(`${GITHUB_NAV_URL}?v=${Date.now()}`);
            if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
            
            vijoraNavCache = await response.json();
            const countFormatted = vijoraNavCache.length.toLocaleString('en-IN');

            // Status Badge par exact message dikhayein
            updateStatusBadge(`✓ Live Search Ready! (${countFormatted} Schemes) Type the fund name.`);
            console.log(`Vijora Wealth: ${countFormatted} schemes loaded successfully!`);

            // Default fund (Parag Parikh Flexi Cap Direct Growth - 122639) update karein
            const defaultFund = vijoraNavCache.find(item => item.c === "122639") || vijoraNavCache[0];
            if (defaultFund) {
                updateLiveNavDisplay(defaultFund);
            }
        } catch (err) {
            console.error("Live NAV Load Error:", err);
            updateStatusBadge("⚠️ Live data sync retry needed. Refresh page.");
        }
    }

    // Status message dikhane wala helper function
    function updateStatusBadge(messageText) {
        // Agar page par pehle se koi status element hai toh usse dhoondhein
        const existingStatus = Array.from(document.querySelectorAll("div, span, p, small")).find(el =>
            el.children.length === 0 && (
                el.textContent.includes("Live Search Ready") ||
                el.textContent.includes("Loading") ||
                el.textContent.includes("Click to search live AMFI") ||
                el.id.toLowerCase().includes("status") ||
                el.id.toLowerCase().includes("count")
            )
        );

        if (existingStatus && existingStatus.tagName !== "INPUT") {
            existingStatus.textContent = messageText;
            existingStatus.style.color = messageText.startsWith("✓") ? "#059669" : "#d97706";
            existingStatus.style.fontWeight = "600";
            return;
        }

        // Agar alag se badge nahi hai, toh search box ke theek niche ek clean status line bana dein
        const searchInput = findSearchInput();
        if (searchInput) {
            let badge = document.getElementById("vw-live-status-text");
            if (!badge) {
                badge = document.createElement("div");
                badge.id = "vw-live-status-text";
                badge.style.cssText = "font-size: 13px; margin-top: 6px; font-weight: 600; color: #059669;";
                searchInput.parentNode.insertAdjacentElement("afterend", badge);
            }
            badge.textContent = messageText;
            badge.style.color = messageText.startsWith("✓") ? "#059669" : "#d97706";
        }
    }

    function findSearchInput() {
        return Array.from(document.querySelectorAll("input")).find(inp =>
            (inp.placeholder && inp.placeholder.toLowerCase().includes("amfi")) ||
            (inp.placeholder && inp.placeholder.toLowerCase().includes("fund")) ||
            (inp.id && inp.id.toLowerCase().includes("search"))
        );
    }

    // 2. Search Bar aur Dropdown Setup
    function setupLiveSearch() {
        const searchInput = findSearchInput();
        if (!searchInput) return;

        searchInput.placeholder = "Type the fund name (e.g., HDFC Flexi Cap, Parag Parikh)...";

        let dropdown = document.getElementById("vw-live-nav-dropdown");
        if (!dropdown) {
            dropdown = document.createElement("div");
            dropdown.id = "vw-live-nav-dropdown";
            dropdown.style.cssText = `
                position: absolute;
                z-index: 99999;
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-radius: 10px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.15);
                max-height: 320px;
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

            const words = query.split(/\s+/);
            const matches = vijoraNavCache.filter(item => {
                const name = item.n.toLowerCase();
                return words.every(w => name.includes(w)) || item.c === query;
            }).slice(0, 20);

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

    // 3. Quick Chip Buttons Setup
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

    // 4. Screen par Scheme Name, Latest NAV aur Date update karein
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
