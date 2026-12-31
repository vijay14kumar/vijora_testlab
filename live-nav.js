/**
 * Vijora Wealth - 100% Final Local Cloud History Graph (./history/{code}.json)
 * Super-Fast Regular Plans NAV, Real Badges, 52W High/Low, CAGR Returns & Hover Tooltip
 */
(function () {
    const NAV_MASTER_URLS = [
        "./nav_data.json",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijorawealth/main/nav_data.json",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijora_testlab/main/nav_data.json"
    ];

    const HISTORY_BASES = [
        "./history/",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijorawealth/main/history/",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijora_testlab/main/history/"
    ];

    const MFAPI_BASE = "https://api." + "mfapi.in" + "/mf/";

    const MONTHS_MAP = {
        jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
        jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12"
    };

    function normalizeDate(dStr) {
        if (!dStr) return "";
        const parts = String(dStr).trim().split("-");
        if (parts.length !== 3) return String(dStr).trim();
        const dd = parts[0].padStart(2, "0");
        const mRaw = parts[1].toLowerCase();
        const mm = MONTHS_MAP[mRaw] || parts[1].padStart(2, "0");
        const yyyy = parts[2];
        return `${dd}-${mm}-${yyyy}`;
    }


    let vijoraNavCache = [];
    let currentHistoryData = [];
    let activePeriod = "1Y";
    let currentScheme = null;
    const historyMemoryCache = {};

    // 1. Apni site ke nav_data.json se Regular Plans load karein
    async function loadVijoraMasterNav() {
        updateStatusBadge("⏳ Loading Regular Mutual Fund schemes...");

        for (const baseUrl of NAV_MASTER_URLS) {
            try {
                const sep = baseUrl.includes("?") ? "&" : "?";
                const response = await fetch(`${baseUrl}${sep}t=${Date.now()}`, { cache: "no-store" });
                if (!response.ok) continue;

                const data = await response.json();
                if (Array.isArray(data) && data.length > 0) {
                    vijoraNavCache = data.filter(item => !item.n.toLowerCase().includes("direct plan"));
                    const countFormatted = vijoraNavCache.length.toLocaleString("en-IN");
                    updateStatusBadge(`✓ Live Search Ready! (${countFormatted} Regular Schemes) Type the fund name.`);

                    // Default: Parag Parikh Flexi Cap Fund - Regular Plan - Growth (122640)
                    const defaultFund = vijoraNavCache.find(item => String(item.c) === "122640") || vijoraNavCache[0];
                    if (defaultFund) updateLiveNavDisplay(defaultFund);
                    return;
                }
            } catch (err) {}
        }
        updateStatusBadge("⚠️ Unable to load NAV master file.");
    }

    // 2. Seedha `./history/{code}.json` se real graph load karein (+ Smart MFapi Fallback)
    async function fetchAndRenderLocalChart(schemeCode) {
        const codeStr = String(schemeCode);
        ensureChartContainer();
        resetMetricsLoading();

        const box = document.getElementById("vw-nav-chart-box");

        if (historyMemoryCache[codeStr] && historyMemoryCache[codeStr].length > 5) {
            currentHistoryData = historyMemoryCache[codeStr];
            updateMetricsFromHistory(currentHistoryData);
            drawNavChart(activePeriod);
            return;
        }

        if (box) {
            box.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#0f766e;font-weight:600;font-size:13px;">⚡ Loading chart from Vijora Cloud...</div>`;
        }

               for (const baseDir of HISTORY_BASES) {
            try {
                const res = await fetch(`${baseDir}${codeStr}.json?t=${Date.now()}`, { cache: "no-store" });
                if (!res.ok) continue;

                const compactArr = await res.json();
                if (Array.isArray(compactArr) && compactArr.length > 5) {
                    const cleaned = compactArr.map(pair => ({
                        date: normalizeDate(pair[0]),
                        nav: parseFloat(pair[1])
                    })).filter(d => !isNaN(d.nav) && d.nav > 0);

                    if (currentScheme && cleaned.length > 0 && currentScheme.d) {
                        const schemeNormDate = normalizeDate(currentScheme.d);
                        const lastPt = cleaned[cleaned.length - 1];
                        if (lastPt.date === schemeNormDate) {
                            lastPt.nav = Number(currentScheme.v);
                        } else if (!cleaned.some(pt => pt.date === schemeNormDate)) {
                            cleaned.push({ date: schemeNormDate, nav: Number(currentScheme.v) });
                        }
                    }

                    if (cleaned.length > 5) {
                        historyMemoryCache[codeStr] = cleaned;
                        currentHistoryData = cleaned;
                        updateMetricsFromHistory(currentHistoryData);
                        drawNavChart(activePeriod);
                        return;
                    }
                }
            } catch (e) {}
        }

        // Fallback: Agar kisi fund ki local file < 5 din ki ho toh live MFapi se fetch karein
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 9000);
                const res = await fetch(`${MFAPI_BASE}${codeStr}`, { signal: controller.signal });
                clearTimeout(timer);

                if (res.ok) {
                    const parsed = await res.json();
                    if (parsed && Array.isArray(parsed.data) && parsed.data.length > 1) {
                        const cleaned = parsed.data.map(d => ({
                            date: d.date,
                            nav: parseFloat(d.nav)
                        })).filter(d => !isNaN(d.nav) && d.nav > 0).reverse();

                        if (currentScheme && cleaned.length > 0) {
                            const lastPt = cleaned[cleaned.length - 1];
                            if (currentScheme.d && lastPt.date !== currentScheme.d) {
                                cleaned.push({ date: currentScheme.d, nav: Number(currentScheme.v) });
                            }
                        }

                        historyMemoryCache[codeStr] = cleaned;
                        currentHistoryData = cleaned;
                        updateMetricsFromHistory(currentHistoryData);
                        drawNavChart(activePeriod);
                        return;
                    }
                }
            } catch (e) {
                await new Promise(r => setTimeout(r, 600 * attempt));
            }
        }

        currentHistoryData = [];
        setMetricsUnavailable();
        if (box) {
            box.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#64748b;font-size:12.5px;">Historical NAV data not found for Scheme Code ${codeStr}.</div>`;
        }
    }

    function resetMetricsLoading() {
        const allEls = Array.from(document.querySelectorAll("*"));
        const highLabel = allEls.find(el => el.children.length === 0 && el.textContent.trim() === "52-Week High");
        if (highLabel && highLabel.nextElementSibling) highLabel.nextElementSibling.textContent = "...";

        const lowLabel = allEls.find(el => el.children.length === 0 && el.textContent.trim() === "52-Week Low");
        if (lowLabel && lowLabel.nextElementSibling) lowLabel.nextElementSibling.textContent = "...";
    }

    function setMetricsUnavailable() {
        const allEls = Array.from(document.querySelectorAll("*"));
        const highLabel = allEls.find(el => el.children.length === 0 && el.textContent.trim() === "52-Week High");
        if (highLabel && highLabel.nextElementSibling) highLabel.nextElementSibling.textContent = "—";

        const lowLabel = allEls.find(el => el.children.length === 0 && el.textContent.trim() === "52-Week Low");
        if (lowLabel && lowLabel.nextElementSibling) lowLabel.nextElementSibling.textContent = "—";
    }

    function ensureChartContainer() {
        if (document.getElementById("vw-nav-chart-box")) return;

        const allEls = Array.from(document.querySelectorAll("*"));
        const chartHeading = allEls.find(el =>
            el.children.length === 0 && el.textContent.trim().includes("NAV Growth Chart")
        );

        if (!chartHeading) return;

        const headerRow = chartHeading.parentElement;
        if (headerRow) {
            headerRow.style.flexWrap = "wrap";
        }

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

    function updateMetricsFromHistory(history) {
        if (history.length < 1) return;
        const latest = history[history.length - 1].nav;
        const prev = history.length > 1 ? history[history.length - 2].nav : latest;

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
        const pct = prev ? (diff / prev) * 100 : 0;
        const sign = diff >= 0 ? "+" : "";
        const changeEl = allEls.find(el => el.children.length === 0 && /\(\s*[+-]?\d+\.\d+%\s*\)/.test(el.textContent));
        if (changeEl) {
            changeEl.textContent = `${sign}₹${diff.toFixed(2)} (${sign}${pct.toFixed(2)}%)`;
            changeEl.style.color = diff >= 0 ? "#059669" : "#dc2626";
        }

        const calcReturn = (days, years) => {
            if (history.length <= days) return null;
            const pastNav = history[history.length - 1 - days].nav;
            if (!pastNav || pastNav <= 0) return null;
            if (years === 1) return ((latest - pastNav) / pastNav) * 100;
            return (Math.pow(latest / pastNav, 1 / years) - 1) * 100;
        };

        const r1y = calcReturn(252, 1);
        const r3y = calcReturn(756, 3);
        const r5y = calcReturn(1260, 5);
        const inceptionYears = Math.max(0.5, history.length / 252);
        const rMax = history.length > 10 ? (Math.pow(latest / history[0].nav, 1 / inceptionYears) - 1) * 100 : null;

        const setReturnText = (labelStr, val) => {
            const container = allEls.find(el => el.textContent.includes(labelStr) && el.children.length <= 2);
            if (container) {
                const target = container.querySelector("strong, span, b") || container.lastElementChild;
                if (target) {
                    if (val === null || isNaN(val)) {
                        target.textContent = "N/A";
                        target.style.color = "#64748b";
                    } else {
                        target.textContent = `${val >= 0 ? "+" : ""}${val.toFixed(1)}%`;
                        target.style.color = val >= 0 ? "#059669" : "#dc2626";
                    }
                }
            }
        };

        setReturnText("1-Year Return", r1y);
        setReturnText("3-Year CAGR", r3y);
        setReturnText("5-Year CAGR", r5y);
        setReturnText("Since Inception", rMax);

        if (currentScheme) {
            updateRealSchemeBadges(currentScheme, history);
        }
    }

    function drawNavChart(period) {
        activePeriod = period;
        ensureChartContainer();
        const chartContainer = document.getElementById("vw-nav-chart-box");
        if (!chartContainer || currentHistoryData.length === 0) return;

        const daysMap = { "1M": 22, "3M": 66, "6M": 130, "1Y": 252, "3Y": 756, "5Y": 1260, "MAX": currentHistoryData.length };
        const count = daysMap[period] || 252;
        let slice = currentHistoryData.slice(-count);

        if (slice.length === 1) {
            slice = [slice[0], slice[0]];
        }

        if (slice.length > 180) {
            const step = Math.ceil(slice.length / 180);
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

        searchInput.placeholder = "Type Regular fund name (e.g., HDFC Flexi Cap, Parag Parikh)...";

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
                ? `<div style="padding:12px; color:#64748b; font-size:13px;">Koi Regular scheme nahi mili...</div>`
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

    function setupQuickChips() {
        const chipMap = {
            "parag parikh": "122640",
            "hdfc flexi": "101762",
            "axis midcap": "114564",
            "sbi small": "125494",
            "icici prudential balanced": "104685",
            "mirae asset elss": "135784"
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

    function detectCategoryFromName(name) {
        const n = name.toLowerCase();
        if (n.includes("flexi cap") || n.includes("flexicap")) return "Equity: Flexi Cap";
        if (n.includes("large & mid") || n.includes("large and mid")) return "Equity: Large & Mid Cap";
        if (n.includes("large cap") || n.includes("largecap") || n.includes("bluechip")) return "Equity: Large Cap";
        if (n.includes("mid cap") || n.includes("midcap")) return "Equity: Mid Cap";
        if (n.includes("small cap") || n.includes("smallcap")) return "Equity: Small Cap";
        if (n.includes("multi cap") || n.includes("multicap")) return "Equity: Multi Cap";
        if (n.includes("elss") || n.includes("tax saver")) return "Equity: ELSS Tax Saver";
        if (n.includes("value") || n.includes("contra")) return "Equity: Value / Contra";
        if (n.includes("focused")) return "Equity: Focused";
        if (n.includes("balanced advantage") || n.includes("dynamic asset")) return "Hybrid: Balanced Advantage";
        if (n.includes("aggressive hybrid")) return "Hybrid: Aggressive Hybrid";
        if (n.includes("multi asset")) return "Hybrid: Multi Asset";
        if (n.includes("arbitrage")) return "Hybrid: Arbitrage";
        if (n.includes("liquid")) return "Debt: Liquid Fund";
        if (n.includes("overnight")) return "Debt: Overnight Fund";
        if (n.includes("short term") || n.includes("short duration")) return "Debt: Short Duration";
        if (n.includes("corporate bond")) return "Debt: Corporate Bond";
        if (n.includes("gilt")) return "Debt: Gilt Fund";
        if (n.includes("index") || n.includes("nifty") || n.includes("sensex")) return "Index Fund / Passive";
        return "AMFI Regular Scheme";
    }

    function updateRealSchemeBadges(scheme, history = []) {
        const allEls = Array.from(document.querySelectorAll("span, div, small, p"));

        const catEl = allEls.find(el =>
            el.children.length === 0 && (
                el.textContent.includes("Equity:") ||
                el.dataset.vwBadge === "category"
            )
        );
        if (catEl) {
            catEl.dataset.vwBadge = "category";
            catEl.textContent = detectCategoryFromName(scheme.n);
        }

        const amcEl = allEls.find(el =>
            el.children.length === 0 && (
                el.textContent.includes("5-Star") ||
                el.dataset.vwBadge === "amc"
            )
        );
        if (amcEl) {
            amcEl.dataset.vwBadge = "amc";
            const amcName = scheme.n.split(" ")[0] + " Mutual Fund";
            amcEl.textContent = `🏛 ${amcName}`;
        }

        const incEl = allEls.find(el =>
            el.children.length === 0 && (
                el.textContent.includes("AUM:") ||
                el.dataset.vwBadge === "inception"
            )
        );
        if (incEl) {
            incEl.dataset.vwBadge = "inception";
            const startDate = history.length > 0 ? history[0].date : "AMFI Verified";
            incEl.textContent = `📅 Since: ${startDate}`;
        }

        const codeEl = allEls.find(el =>
            el.children.length === 0 && (
                el.textContent.includes("Min SIP:") ||
                el.dataset.vwBadge === "code"
            )
        );
        if (codeEl) {
            codeEl.dataset.vwBadge = "code";
            codeEl.textContent = `✓ AMFI Code: ${scheme.c} • Regular`;
        }
    }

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

        updateRealSchemeBadges(scheme, currentHistoryData);
        fetchAndRenderLocalChart(scheme.c);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            ensureChartContainer();
            setupLiveSearch();
            setupQuickChips();
            setupChartButtons();
            loadVijoraMasterNav();
        });
    } else {
        ensureChartContainer();
        setupLiveSearch();
        setupQuickChips();
        setupChartButtons();
        loadVijoraMasterNav();
    }
})();
