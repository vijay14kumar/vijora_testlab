/**
 * Vijora Wealth - Standalone Live AMFI NAV Connector
 * Source: Direct GitHub Raw (vijay14kumar/vijora_testlab) - Zero Proxy
 */
(function () {
    const GITHUB_NAV_URL = "https://githubusercontent.com" + "vijay14kumar/vijora_testlab/main/nav_data.json";
    let vijoraNavCache = [];

    // 1. Seedha GitHub se fresh NAV data load karein
    async function loadVijoraGitHubNav() {
        try {
            const response = await fetch(`${GITHUB_NAV_URL}?v=${Date.now()}`);
            if (!response.ok) throw new Error("GitHub NAV file fetch failed");
            vijoraNavCache = await response.json();
            console.log(`Vijora Wealth: ${vijoraNavCache.length} fresh AMFI schemes loaded from vijora_testlab.`);

            // Default fund (Parag Parikh Flexi Cap Direct Growth - 122639) ka live NAV update karein
            const defaultFund = vijoraNavCache.find(item => item.c === "122639") || vijoraNavCache[0];
            if (defaultFund) {
                updateLiveNavDisplay(defaultFund);
            }
        } catch (err) {
            console.error("Live NAV Load Error:", err);
        }
    }

    // 2. Search Bar aur Dropdown Setup
    function setupLiveSearch() {
        // "Click to search live AMFI" wala input box dhoondhein
        const inputs = Array.from(document.querySelectorAll("input"));
        const searchInput = inputs.find(inp =>
            (inp.placeholder && inp.placeholder.toLowerCase().includes("amfi")) ||
            (inp.id && inp.id.toLowerCase().includes("search"))
        );

        if (!searchInput) return;

        // Dropdown container banayein
        let dropdown = document.getElementById("vw-live-nav-dropdown");
        if (!dropdown) {
            dropdown = document.createElement("div");
            dropdown.id = "vw-live-nav-dropdown";
            dropdown.style.cssText = `
                position: absolute;
                z-index: 9999;
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-radius: 10px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.12);
                max-height: 320px;
                overflow-y: auto;
                width: ${searchInput.offsetWidth || 350}px;
                display: none;
                margin-top: 4px;
            `;
            searchInput.parentNode.style.position = "relative";
            searchInput.parentNode.appendChild(dropdown);
        }

        // Type karne par live filter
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

            dropdown.style.width = `${searchInput.offsetWidth}px`;
            dropdown.style.display = "block";

            // Option click event
            dropdown.querySelectorAll(".vw-nav-option").forEach(el => {
                el.addEventListener("mouseenter", () => el.style.background = "#f8fafc");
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

        // Bahar click karne par dropdown band karein
        document.addEventListener("click", (e) => {
            if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
                dropdown.style.display = "none";
            }
        });
    }

    // 3. Quick Chip Buttons (Parag Parikh, HDFC Flexi Cap, Axis Midcap, etc.) ko connect karein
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

        // Explorer heading update karein
        const headings = Array.from(document.querySelectorAll("h3"));
        const fundTitle = headings.find(h =>
            h.textContent.includes("Fund") || h.textContent.includes("Plan") || h.id.toLowerCase().includes("fund")
        );
        if (fundTitle) {
            fundTitle.textContent = scheme.n;
        }

        // Latest NAV value update karein (₹84.32 wali jagah)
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

        // "Live AMFI Feed" badge ke saath NAV Date dikhayein
        const feedBadge = allElements.find(el =>
            el.children.length === 0 && el.textContent.includes("Live AMFI Feed")
        );
        if (feedBadge && scheme.d) {
            feedBadge.textContent = `• Live AMFI Feed (${scheme.d})`;
        }

        // Agar MFapi.in se chart/history load karne wala purana function maujood hai, toh usse bhi trigger karein
        if (typeof window.loadSchemeDetails === "function") {
            try { window.loadSchemeDetails(scheme.c, scheme.n); } catch (e) {}
        }
    }

    // Page load hote hi start karein
    window.addEventListener("DOMContentLoaded", () => {
        loadVijoraGitHubNav();
        setupLiveSearch();
        setupQuickChips();
    });
})();
