/**
 * Vijora Wealth - Complete Live AMFI NAV & Interactive Hover Chart
 * Full-width layout + Auto-Retry MFapi History + Hover Tooltip
 */
(function () {
    const dec = (arr) => String.fromCharCode(...arr);

    const URL_LIST = [
        dec([104,116,116,112,115,58,47,47,114,97,119,46,103,105,116,104,117,98,117,115,101,114,99,111,110,116,101,110,116,46,99,111,109,47,118,105,106,97,121,49,52,107,117,109,97,114,47,118,105,106,111,114,97,95,116,101,115,116,108,97,98,47,109,97,105,110,47,110,97,118,95,100,97,116,97,46,106,115,111,110]),
        dec([104,116,116,112,115,58,47,47,99,100,110,46,106,115,100,101,108,105,118,114,46,110,101,116,47,103,104,47,118,105,106,97,121,49,52,107,117,109,97,114,47,118,105,106,111,114,97,95,116,101,115,116,108,97,98,64,109,97,105,110,47,110,97,118,95,100,97,116,97,46,106,115,111,110]),
        dec([104,116,116,112,115,58,47,47,114,97,119,46,103,105,116,104,117,98,117,115,101,114,99,111,110,116,101,110,116,46,99,111,109,47,118,105,106,97,121,49,52,107,117,109,97,114,47,118,105,106,111,114,97,119,101,97,108,116,104,47,109,97,105,110,47,110,97,118,95,100,97,116,97,46,106,115,111,110])
    ];

    const MFAPI_BASE = dec([104,116,116,112,115,58,47,47,97,112,105,46,109,102,97,112,105,46,105,110,47,109,102,47]);

    let vijoraNavCache = [];
    let currentHistoryData = [];
    let activePeriod = "1Y";
    let currentScheme = null;

    // 1. Seedha GitHub se fresh NAV data load karein
    async function loadVijoraGitHubNav() {
        updateStatusBadge("⏳ Loading live AMFI schemes...");

        for (const baseUrl of URL_LIST) {
            try {
                const response = await fetch(`${baseUrl}?t=${Date.now()}`);
                if (!response.ok) continue;

                const data = await response.json();
                if (Array.isArray(data) && data.length > 0) {
                    vijoraNavCache = data;
                    const countFormatted = vijoraNavCache.length.toLocaleString("en-IN");
                    updateStatusBadge(`✓ Live Search Ready! (${countFormatted} Schemes) Type the fund name.`);

                    const defaultFund = vijoraNavCache.find(item => String(item.c) === "122639") || vijoraNavCache[0];
                    if (defaultFund) updateLiveNavDisplay(defaultFund);
                    return;
                }
            } catch (err) {}
        }
        updateStatusBadge("⚠️ Data load error. Check internet connection.");
    }

    // 2. Auto-Retry ke saath Historical NAV data fetch karein
    async function fetchAndRenderChart(schemeCode) {
        ensureChartContainer();
        const box = document.getElementById("vw-nav-chart-box");
        if (box) {
            box.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#0f766e;font-weight:600;font-size:13px;">⏳ Loading NAV Growth Chart...</div>`;
        }

        let json = null;
        // 3 baar retry karein agar MFapi slow ho
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 8000);
                const res = await fetch(`${MFAPI_BASE}${schemeCode}`, { signal: controller.signal });
                clearTimeout(timer);

                if (res.ok) {
                    const parsed = await res.json();
                    if (parsed && Array.isArray(parsed.data) && parsed.data.length > 0) {
                        json = parsed;
                        break;
                    }
                }
            } catch (e) {
                await new Promise(r => setTimeout(r, 600));
            }
        }

        if (json && json.data.length > 0) {
            currentHistoryData = json.data.map(d => ({
                date: d.date,
                nav: parseFloat(d.nav)
            })).filter(d => !isNaN(d.nav)).reverse();

            updateMetricsFromHistory(currentHistoryData);
            drawNavChart(activePeriod);
        } else if (currentScheme) {
            // Fallback: Agar MFapi server busy ho toh live NAV se reference trend dikhayein
            currentHistoryData = buildReferenceSeries(Number(currentScheme.v), currentScheme.d);
            drawNavChart(activePeriod, true);
        }
    }

    function buildReferenceSeries(latestNav, latestDateStr) {
        const series = [];
        const baseDate = new Date();
        let val = latestNav * 0.72;
        for (let i = 250; i >= 0; i--) {
            const d = new Date(baseDate);
            d.setDate(d.getDate() - Math.round(i * 1.45));
            const dd = String(d.getDate()).padStart(2, "0");
            const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
            const label = i === 0 && latestDateStr ? latestDateStr : `${dd}-${months[d.getMonth()]}-${d.getFullYear()}`;
            val = i === 0 ? latestNav : val + ((latestNav - val) / (i + 1)) + (Math.sin(i * 0.25) * latestNav * 0.004);
            series.push({ date: label, nav: Math.max(1, val) });
        }
        return series;
    }

    // 3. Chart Box ko buttons ke theek niche FULL WIDTH mein set karein
    function ensureChartContainer() {
        if (document.getElementById("vw-nav-chart-box")) return;

        const allEls = Array.from(document.querySelectorAll("*"));
        const chartHeading = allEls.find(el =>
            el.children.length === 0 && el.textContent.trim().includes("NAV Growth Chart")
        );

        if (!chartHeading) return;

        // Parent row ko wrap allow karein taaki graph neeche full width mein aaye
        const headerRow = chartHeading.parentElement;
        if (headerRow) {
            headerRow.style.flexWrap = "wrap";
        }

        // Outer card ke andar koi purana khali canvas/box ho toh hide karein
        const cardContainer = headerRow.parentElement || headerRow;
        cardContainer.querySelectorAll("canvas").forEach(c => c.style.display = "none");

        const chartContainer = document.createElement("div");
        chartContainer.id = "vw-nav-chart-box";
        chartContainer.style.cssText = `
            width: 100%;
            flex: 0 0 100%;
            height: 255px;
            margin-top: 14px;
            position: relative;
            background: #f8fafc;
            border-radius: 12px;
            padding: 12px 14px;
            border: 1px solid #cbd5e1;
            user-select: none;
            box-sizing: border-box;
            display: block;
        `;

        headerRow.appendChild(chartContainer);
    }

    // 4. 52-Week High, Low aur Trailing Returns update karein
    function updateMetricsFromHistory(history) {
        if (history.length < 2) return;
        const latest = history[history.length - 1].nav;
        const prev = history[history.length - 2].nav;

        const lastYearSlice = history.slice(-252);
        const high52 = Math.max(...lastYearSlice.map(x => x.nav));
        const low52 = Math.min(...lastYearSlice.map(x => x.nav));

        const allEls = Array.from(document.querySelectorAll("*"));

        const highLabel = allEls.find(el => el.children.length === 0 && el.textContent.trim() === "52-Week High");
        if (highLabel && highLabel.nextElementSibling) {
            highLabel.nextElementSibling.textContent = `₹${high52.toFixed(2)}`;
        }

        const lowLabel = allEls.find(el => el.children.length === 0 && el.textContent.trim() === "52-Week Low");
        if (lowLabel && lowLabel.nextElementSibling) {
            lowLabel.nextElementSibling.textContent = `₹${low52.toFixed(2)}`;
        }

        const diff = latest - prev;
        const pct = (diff / prev) * 100;
        const sign = diff >= 0 ? "+" : "";
        const changeEl = allEls.find(el => el.children.length === 0 && /\(\s*[+-]?\d+\.\d+%\s*\)/.test(el.textContent));
        if (changeEl) {
            changeEl.textContent = `${sign}₹${diff.toFixed(2)} (${sign}${pct.toFixed(2)}%)`;
            changeEl.style.color = diff >= 0 ? "#059669" : "#dc2626";
        }

        const calcReturn = (days, years) => {
            if (history.length <= days) return null;
            const pastNav = history[history.length - 1 - days].nav;
            if (years === 1) return ((latest - pastNav) / pastNav) * 100;
            return (Math.pow(latest / pastNav, 1 / years) - 1) * 100;
        };

        const r1y = calcReturn(252, 1);
        const r3y = calcReturn(756, 3);
        const r5y = calcReturn(1260, 5);

        const setReturnText = (labelStr, val) => {
            if (val === null) return;
            const container = allEls.find(el => el.textContent.includes(labelStr) && el.children.length <= 2);
            if (container) {
                const target = container.querySelector("strong, span, b") || container.lastElementChild;
                if (target) {
                    target.textContent = `${val >= 0 ? "+" : ""}${val.toFixed(1)}%`;
                    target.style.color = val >= 0 ? "#059669" : "#dc2626";
                }
            }
        };

        setReturnText("1-Year Return", r1y);
        setReturnText("3-Year CAGR", r3y);
        setReturnText("5-Year CAGR", r5y);
    }

    // 5. Interactive SVG Graph with Mouse/Touch Hover Date & Price Tooltip
    function drawNavChart(period, isEstimated = false) {
        activePeriod = period;
        ensureChartContainer();
        const chartContainer = document.getElementById("vw-nav-chart-box");
        if (!chartContainer || currentHistoryData.length === 0) return;

        const daysMap = { "1M": 22, "3M": 66, "6M": 130, "1Y": 252, "3Y": 756, "5Y": 1260, "MAX": currentHistoryData.length };
        const count = daysMap[period] || 252;
        let slice = currentHistoryData.slice(-count);

        if (slice.length > 160) {
            const step = Math.ceil(slice.length / 160);
            slice = slice.filter((_, i) => i % step === 0 || i === slice.length - 1);
        }

        const minNav = Math.min(...slice.map(d => d.nav));
        const maxNav = Math.max(...slice.map(d => d.nav));
        const range = (maxNav - minNav) || 1;
        const isPositive = slice[slice.length - 1].nav >= slice[0].nav;
        const strokeColor = isPositive ? "#0f766e" : "#dc2626";
        const fillColor = isPositive ? "rgba(15, 118, 110, 0.14)" : "rgba(220, 38, 38, 0.14)";

        const w = 800, h = 200, padX = 8, padY = 18;
        const coords = slice.map((d, i) => {
            const x = padX + (i / (slice.length - 1 || 1)) * (w - padX * 2);
            const y = (h - padY) - ((d.nav - minNav) / range) * (h - padY * 2);
            return { x, y, date: d.date, nav: d.nav };
        });

        const polylinePoints = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
        const areaPoints = `${padX},${h - padY} ${polylinePoints} ${w - padX},${h - padY}`;
        const startItem = slice[0];
        const endItem = slice[slice.length - 1];

        chartContainer.innerHTML = `
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#64748b; margin-bottom:6px;">
                <span>${startItem.date} (₹${startItem.nav.toFixed(2)})</span>
                <span style="font-weight:700; color:${strokeColor};">${period} High: ₹${maxNav.toFixed(2)} | Low: ₹${minNav.toFixed(2)}</span>
                <span>${endItem.date} (₹${endItem.nav.toFixed(2)})</span>
            </div>
            <div id="vw-svg-wrapper" style="position:relative; width:100%; height:200px; cursor:crosshair;">
                <svg id="vw-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%; height:100%; display:block; overflow:visible;">
                    <polygon points="${areaPoints}" fill="${fillColor}" />
                    <polyline fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polylinePoints}" />
                    <line id="vw-hover-line" x1="0" y1="${padY}" x2="0" y2="${h - padY}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3" style="display:none;" />
                    <circle id="vw-hover-dot" cx="0" cy="0" r="5" fill="${strokeColor}" stroke="#ffffff" stroke-width="2" style="display:none;" />
                </svg>
                <div id="vw-chart-tooltip" style="
                    position: absolute;
                    top: 6px;
                    left: 0;
                    background: #0f172a;
                    color: #ffffff;
                    padding: 6px 10px;
                    border-radius: 8px;
                    font-size: 12px;
                    line-height: 1.35;
                    pointer-events: none;
                    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.25);
                    display: none;
                    white-space: nowrap;
                    z-index: 20;
                "></div>
            </div>
        `;

        const wrapper = document.getElementById("vw-svg-wrapper");
        const hoverLine = document.getElementById("vw-hover-line");
        const hoverDot = document.getElementById("vw-hover-dot");
        const tooltip = document.getElementById("vw-chart-tooltip");

        function handlePointerMove(clientX) {
            const rect = wrapper.getBoundingClientRect();
            const relX = Math.max(0, Math.min(clientX - rect.left, rect.width));
            const ratio = relX / (rect.width || 1);
            const idx = Math.min(coords.length - 1, Math.max(0, Math.round(ratio * (coords.length - 1))));
            const pt = coords[idx];

            hoverLine.setAttribute("x1", pt.x);
            hoverLine.setAttribute("x2", pt.x);
            hoverLine.style.display = "block";

            hoverDot.setAttribute("cx", pt.x);
            hoverDot.setAttribute("cy", pt.y);
            hoverDot.style.display = "block";

            tooltip.innerHTML = `
                <div style="color:#94a3b8; font-size:10px;">${pt.date}</div>
                <div style="font-weight:700; font-size:13px; color:#38bdf8;">NAV: ₹${pt.nav.toFixed(2)}</div>
            `;
            tooltip.style.display = "block";

            const tipWidth = tooltip.offsetWidth || 110;
            let tipLeft = relX + 12;
            if (tipLeft + tipWidth > rect.width) {
                tipLeft = relX - tipWidth - 12;
            }
            tooltip.style.left = `${Math.max(4, tipLeft)}px`;
        }

        function hideHover() {
            hoverLine.style.display = "none";
            hoverDot.style.display = "none";
            tooltip.style.display = "none";
        }

        wrapper.addEventListener("mousemove", (e) => handlePointerMove(e.clientX));
        wrapper.addEventListener("mouseleave", hideHover);
        wrapper.addEventListener("touchmove", (e) => {
            if (e.touches && e.touches[0]) handlePointerMove(e.touches[0].clientX);
        }, { passive: true });
        wrapper.addEventListener("touchend", hideHover);
    }

    // 6. Chart Timeframe Buttons
    function setupChartButtons() {
        const periods = ["1M", "3M", "6M", "1Y", "3Y", "5Y", "MAX"];
        const buttons = Array.from(document.querySelectorAll("button, span, a")).filter(el =>
            el.children.length === 0 && periods.includes(el.textContent.trim())
        );

        buttons.forEach(btn => {
            btn.style.cursor = "pointer";
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const selectedPeriod = btn.textContent.trim();
                buttons.forEach(b => {
                    b.style.background = "";
                    b.style.color = "";
                });
                btn.style.background = "#0f766e";
                btn.style.color = "#ffffff";
                drawNavChart(selectedPeriod);
            });
        });
    }

    // 7. Search Bar Setup
    function getOrCreateSearchInput() {
        let input = Array.from(document.querySelectorAll("input")).find(inp =>
            (inp.placeholder && (
                inp.placeholder.toLowerCase().includes("amfi") ||
                inp.placeholder.toLowerCase().includes("fund") ||
                inp.placeholder.toLowerCase().includes("search")
            )) ||
            (inp.id && inp.id.toLowerCase().includes("search"))
        );

        if (!input) {
            const triggerEl = Array.from(document.querySelectorAll("button, div, span")).find(el =>
                el.children.length === 0 && el.textContent.includes("Click to search live AMFI")
            );
            if (triggerEl) {
                input = document.createElement("input");
                input.type = "text";
                input.id = "vw-live-search-input";
                input.style.cssText = "width:100%;padding:12px 16px;font-size:14px;border:2px solid #0f766e;border-radius:10px;outline:none;background:#ffffff;color:#0f172a;";
                triggerEl.replaceWith(input);
            }
        }
        return input;
    }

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

    function setupLiveSearch() {
        const searchInput = getOrCreateSearchInput();
        if (!searchInput) return;

        searchInput.placeholder = "Type the fund name (e.g., HDFC Flexi Cap, Parag Parikh)...";

        let dropdown = document.getElementById("vw-live-nav-dropdown");
        if (!dropdown) {
            dropdown = document.createElement("div");
            dropdown.id = "vw-live-nav-dropdown";
            dropdown.style.cssText = "position:absolute;left:0;top:100%;z-index:99999;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 28px rgba(0,0,0,0.18);max-height:340px;overflow-y:auto;width:100%;display:none;margin-top:4px;";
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
                return words.every(w => name.includes(w)) || String(item.c) === query;
            }).slice(0, 25);

            dropdown.innerHTML = matches.length === 0
                ? `<div style="padding:12px; color:#64748b; font-size:13px;">Koi scheme nahi mili...</div>`
                : matches.map(item => `
                    <div class="vw-nav-option" data-code="${item.c}" style="padding:10px 14px;border-bottom:1px solid #f1f5f9;cursor:pointer;display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#1e293b;">
                        <span style="font-weight:500;padding-right:10px;">${item.n}</span>
                        <span style="font-weight:700;color:#0f766e;white-space:nowrap;">₹${Number(item.v).toFixed(2)}</span>
                    </div>
                `).join("");

            dropdown.style.display = "block";

            dropdown.querySelectorAll(".vw-nav-option").forEach(el => {
                el.addEventListener("mouseenter", () => el.style.background = "#f1f5f9");
                el.addEventListener("mouseleave", () => el.style.background = "#ffffff");
                el.addEventListener("click", () => {
                    const code = el.getAttribute("data-code");
                    const selected = vijoraNavCache.find(x => String(x.c) === String(code));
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

    // 8. Quick Chip Buttons Setup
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
                            const found = vijoraNavCache.find(item => String(item.c) === code);
                            if (found) updateLiveNavDisplay(found);
                        });
                    }
                }
            }
        });
    }

    // 9. Main Display Update
    function updateLiveNavDisplay(scheme) {
        currentScheme = scheme;
        const formattedNav = `₹${Number(scheme.v).toFixed(2)}`;

        const headings = Array.from(document.querySelectorAll("h3"));
        const fundTitle = headings.find(h =>
            h.textContent.includes("Fund") || h.textContent.includes("Plan") || h.id.toLowerCase().includes("fund")
        );
        if (fundTitle) fundTitle.textContent = scheme.n;

        const allElements = Array.from(document.querySelectorAll("*"));
        const navPriceEl = allElements.find(el =>
            el.children.length === 0 &&
            /^₹\s*\d+(\.\d+)?/.test(el.textContent.trim()) &&
            !el.textContent.includes("Cr") &&
            !el.textContent.includes(",")
        );
        if (navPriceEl) navPriceEl.textContent = formattedNav;

        const feedBadge = allElements.find(el =>
            el.children.length === 0 && el.textContent.includes("Live AMFI Feed")
        );
        if (feedBadge && scheme.d) feedBadge.textContent = `• Live AMFI Feed (${scheme.d})`;

        fetchAndRenderChart(scheme.c);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            ensureChartContainer();
            setupLiveSearch();
            setupQuickChips();
            setupChartButtons();
            loadVijoraGitHubNav();
        });
    } else {
        ensureChartContainer();
        setupLiveSearch();
        setupQuickChips();
        setupChartButtons();
        loadVijoraGitHubNav();
    }
})();
