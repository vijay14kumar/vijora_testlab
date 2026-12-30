/**
 * Vijora Wealth - Live NFO & High-Yield NCD Auto-Loader (live-offerings.js)
 * Automatically syncs ./nfos.json and ./ncds.json into #view-nfo and #view-ncd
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

    async function fetchFirstValidJson(urlList) {
        for (const url of urlList) {
            try {
                const sep = url.includes("?") ? "&" : "?";
                const res = await fetch(`${url}${sep}t=${Date.now()}`);
                if (!res.ok) continue;
                const data = await res.json();
                // Support both direct array [...] and wrapped object { items: [...] } / { nfos: [...] }
                const list = Array.isArray(data)
                    ? data
                    : (data.nfos || data.ncds || data.items || data.data || []);
                if (Array.isArray(list) && list.length > 0) {
                    return list;
                }
            } catch (e) {}
        }
        return null;
    }

    function renderLiveNfos(nfoList) {
        const nfoSection = document.getElementById("view-nfo");
        if (!nfoSection) return;
        const grid = nfoSection.querySelector(".offer-grid");
        if (!grid) return;

        grid.innerHTML = nfoList.map((item, idx) => {
            const name = item.name || item.scheme_name || item.title || "Active Mutual Fund NFO";
            const category = item.category || item.type || item.amc || "Equity / Hybrid NFO";
            const navPrice = item.offer_price || item.nav || item.price || "₹10 NAV";
            const closeDate = item.close_date || item.closing_date || item.endDate || item.date || "Open Now";
            const minInv = item.min_investment || item.min_amount || item.minInv || "₹5,000";
            const safeName = escapeHtml(name);
            const safeCat = escapeHtml(category);
            const safeNav = escapeHtml(navPrice);
            const safeClose = escapeHtml(closeDate);
            const safeMin = escapeHtml(minInv);
            const fileSlug = name.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 28) || `NFO-${idx + 1}`;

            return `
                <div class="offer-card">
                  <h4>${safeName}</h4>
                  <span class="offer-sub">${safeCat}</span>
                  <div class="offer-meta">
                    <div><span>Offer Price:</span><strong class="green">${safeNav}</strong></div>
                    <div><span>Closing Date:</span><strong>${safeClose}</strong></div>
                    <div><span>Plan Type:</span><strong>Regular Plan</strong></div>
                    <div><span>Min Investment:</span><strong>${safeMin}</strong></div>
                  </div>
                  <div class="offer-btns">
                    <button type="button" class="btn-gold-cta" onclick="openWhatsApp('I want to invest in ${safeName} NFO (Regular Plan).')">Invest Now</button>
                    <button type="button" class="btn-white-outline" onclick="generateBrandPoster('${safeName} (NFO)', 'Offer Price: ${safeNav}', [{label:'Closing Date', value:'${safeClose}'}, {label:'Min Investment', value:'${safeMin}'}, {label:'Distributor', value:'Vijora Wealth (ARN-148293)'}], '${fileSlug}.jpg')">Poster</button>
                  </div>
                </div>
            `;
        }).join("");
    }

    function renderLiveNcds(ncdList) {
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
            const minInv = item.min_investment || item.min_amount || "₹10,000";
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
        const [nfos, ncds] = await Promise.all([
            fetchFirstValidJson(NFO_URLS),
            fetchFirstValidJson(NCD_URLS)
        ]);
        if (nfos) renderLiveNfos(nfos);
        if (ncds) renderLiveNcds(ncds);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initLiveOfferings);
    } else {
        initLiveOfferings();
    }
})();
