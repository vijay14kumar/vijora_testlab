/**
 * Vijora Wealth - Live NFO & High-Yield NCD Auto-Loader (live-offerings.js)
 * Exact mapping for nfos.json (amc, name, category, openDate, closeDate, allotmentDate, minInvest, status, updatedAt)
 */
(function () {
    const NFO_URLS = [
        "./nfos.json",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijorawealth/main/nfos.json",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijora_testlab/main/nfos.json"
    ];

    const NCD_URLS = [
        "./ncds.json",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijorawealth/main/ncds.json",
        "https://raw." + "githubusercontent.com" + "/vijay14kumar/vijora_testlab/main/ncds.json"
    ];

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    async function fetchJsonData(urlList) {
        for (const url of urlList) {
            try {
                const sep = url.includes("?") ? "&" : "?";
                const res = await fetch(`${url}${sep}t=${Date.now()}`);
                if (!res.ok) continue;
                const data = await res.json();
                if (data) return data;
            } catch (e) {}
        }
        return null;
    }

    function renderLiveNfos(rawData) {
        const nfoList = Array.isArray(rawData)
            ? rawData
            : (rawData.nfos || rawData.items || rawData.data || []);

        if (!Array.isArray(nfoList) || nfoList.length === 0) return;

        const nfoSection = document.getElementById("view-nfo");
        if (!nfoSection) return;

        // UpdatedAt timestamp header me show karein
        if (rawData.updatedAt) {
            const subPara = nfoSection.querySelector(".section-head-row p");
            if (subPara) {
                subPara.textContent = `Active & Upcoming Mutual Fund NFOs • ARN-148293 • Updated: ${rawData.updatedAt}`;
            }
        }

        const grid = nfoSection.querySelector(".offer-grid");
        if (!grid) return;

        grid.innerHTML = nfoList.map((item, idx) => {
            const name = item.name || item.scheme_name || "Mutual Fund NFO";
            const amc = item.amc || item.fund_house || "AMFI Registered AMC";
            const category = item.category || item.type || "Open-Ended Scheme";
            const openDate = item.openDate || item.open_date || "—";
            const closeDate = item.closeDate || item.close_date || item.closing_date || "—";
            const allotmentDate = item.allotmentDate || item.allotment_date || "—";
            const minInvest = item.minInvest || item.min_investment || "₹500 / ₹5,000";
            const status = item.status || "● Live NFO";

            const isLive = status.toLowerCase().includes("live");
            const badgeBg = isLive ? "#E6F4F1" : "#FEF3C7";
            const badgeColor = isLive ? "#0F766E" : "#B45309";

            const safeName = escapeHtml(name);
            const safeAmc = escapeHtml(amc);
            const safeCat = escapeHtml(category);
            const safeOpen = escapeHtml(openDate);
            const safeClose = escapeHtml(closeDate);
            const safeAllot = escapeHtml(allotmentDate);
            const safeMin = escapeHtml(minInvest);
            const safeStatus = escapeHtml(status);
            const fileSlug = name.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 28) || `NFO-${idx + 1}`;

            return `
                <div class="offer-card">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:4px;">
                    <h4 style="margin:0;">${safeName}</h4>
                    <span style="background:${badgeBg}; color:${badgeColor}; font-size:10.5px; font-weight:700; padding:3px 8px; border-radius:999px; white-space:nowrap; flex-shrink:0;">
                      ${safeStatus}
                    </span>
                  </div>
                  <span class="offer-sub">${safeAmc} • ${safeCat}</span>
                  <div class="offer-meta">
                    <div><span>Open Date:</span><strong>${safeOpen}</strong></div>
                    <div><span>Closing Date:</span><strong class="${isLive ? 'green' : ''}">${safeClose}</strong></div>
                    <div><span>Allotment Date:</span><strong>${safeAllot}</strong></div>
                    <div><span>Min Investment:</span><strong>${safeMin}</strong></div>
                  </div>
                  <div class="offer-btns">
                    <button type="button" class="btn-gold-cta" onclick="openWhatsApp('I want to invest in ${safeName} (${safeAmc}) NFO.')">Invest Now</button>
                    <button type="button" class="btn-white-outline" onclick="generateBrandPoster('${safeName} (NFO)', '${safeAmc} • ${safeStatus}', [{label:'Open Date', value:'${safeOpen}'}, {label:'Closing Date', value:'${safeClose}'}, {label:'Allotment Date', value:'${safeAllot}'}, {label:'Min Investment', value:'${safeMin}'}], '${fileSlug}.jpg')">Poster</button>
                  </div>
                </div>
            `;
        }).join("");
    }

    function renderLiveNcds(rawData) {
        const ncdList = Array.isArray(rawData)
            ? rawData
            : (rawData.ncds || rawData.items || rawData.data || []);

        if (!Array.isArray(ncdList) || ncdList.length === 0) return;

        const ncdSection = document.getElementById("view-ncd");
        if (!ncdSection) return;
        const grid = ncdSection.querySelector(".offer-grid");
        if (!grid) return;

        grid.innerHTML = ncdList.map((item, idx) => {
            const name = item.name || item.issuer || item.title || "Secured Corporate NCD";
            const coupon = item.coupon || item.yield || item.rate || item.interest || "9.50% p.a. Fixed Coupon";
            const rating = item.rating || item.credit_rating || "CRISIL AA+";
            const tenure = item.tenure || item.maturity || "24, 36 & 60 Months";
            const freq = item.frequency || item.payout || "Monthly / Annual";
            const minInv = item.minInvest || item.min_investment || item.min_amount || "₹10,000";
            const safeName = escapeHtml(name);
            const safeCoupon = escapeHtml(coupon);
            const safeRating = escapeHtml(rating);
            const safeTenure = escapeHtml(tenure);
            const safeFreq = escapeHtml(freq);
            const safeMin = escapeHtml(minInv);
            const fileSlug = name.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 28) || `NCD-${idx + 1}`;

            return `
                <div class="offer-card">
                  <h4>${safeName}</h4>
                  <span class="offer-sub green"><strong>${safeCoupon}</strong></span>
                  <div class="offer-meta">
                    <div><span>Rating:</span><strong>${safeRating}</strong></div>
                    <div><span>Tenure:</span><strong>${safeTenure}</strong></div>
                    <div><span>Frequency:</span><strong>${safeFreq}</strong></div>
                    <div><span>Min Investment:</span><strong>${safeMin}</strong></div>
                  </div>
                  <div class="offer-btns">
                    <button type="button" class="btn-navy-solid" onclick="openWhatsApp('I want to apply for ${safeName} (${safeCoupon}).')">Apply Online</button>
                    <button type="button" class="btn-white-outline" onclick="generateBrandPoster('${safeName}', '${safeCoupon} • ${safeRating}', [{label:'Tenure', value:'${safeTenure}'}, {label:'Min Investment', value:'${safeMin}'}, {label:'Distributor', value:'Vijora Wealth (ARN-148293)'}], '${fileSlug}.jpg')">Poster</button>
                  </div>
                </div>
            `;
        }).join("");
    }

    async function initLiveOfferings() {
        const [nfoRaw, ncdRaw] = await Promise.all([
            fetchJsonData(NFO_URLS),
            fetchJsonData(NCD_URLS)
        ]);
        if (nfoRaw) renderLiveNfos(nfoRaw);
        if (ncdRaw) renderLiveNcds(ncdRaw);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initLiveOfferings);
    } else {
        initLiveOfferings();
    }
})();
