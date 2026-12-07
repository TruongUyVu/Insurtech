// ===== Cấu hình hiển thị 4 cụm và hàm dự đoán K-Means / DBSCAN cho hồ sơ mới =====
// Dùng đúng mô hình trong notebook đáp án Bài toán 1 (tham số xuất sẵn trong KMEANS_MODEL của clustered_data.js)
const CLUSTER_UI = [
    { name: 'Rủi ro Thấp',      icon: '🟢', cssClass: 'cluster-low',   badge: 'badge-low' },
    { name: 'Rủi ro Trung bình thấp', icon: '🔵', cssClass: 'cluster-med',   badge: 'badge-med' },
    { name: 'Rủi ro Trung bình cao',        icon: '🟠', cssClass: 'cluster-high',  badge: 'badge-high' },
    { name: 'Rủi ro Rất cao',    icon: '🔴', cssClass: 'cluster-vhigh', badge: 'badge-vhigh' }
];


/* ==========================================================================
   AutoInsure — Minimalist Light Theme Logic & Chart Configurations
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavigation();
    initCalculatorForm();
    initLightCharts();
    renderSampleDataset();
    initChatbot();
    initTicketSystem();
});

window.toggleTheme = function() {
    const isDark = document.body.classList.contains("dark-theme");
    if (isDark) {
        document.body.classList.remove("dark-theme");
        document.body.classList.add("light-theme");
        localStorage.setItem("theme", "light");
    } else {
        document.body.classList.remove("light-theme");
        document.body.classList.add("dark-theme");
        localStorage.setItem("theme", "dark");
    }
    updateThemeIcon();
};

function updateThemeIcon() {
    const themeBtn = document.getElementById("theme-btn");
    if (!themeBtn) return;
    const isDark = document.body.classList.contains("dark-theme");
    themeBtn.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    themeBtn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
}

window.toggleMobileMenu = function() {
    const navLinks = document.querySelector(".nav-links");
    const menuBtn = document.getElementById("mobile-menu-btn");
    if (!navLinks) return;
    const isOpen = navLinks.classList.contains("mobile-open");
    if (isOpen) {
        navLinks.classList.remove("mobile-open");
        if (menuBtn) menuBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
    } else {
        navLinks.classList.add("mobile-open");
        if (menuBtn) menuBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    }
};

function initTheme() {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
        document.body.classList.remove("light-theme");
        document.body.classList.add("dark-theme");
    } else {
        document.body.classList.remove("dark-theme");
        document.body.classList.add("light-theme");
    }
    updateThemeIcon();
}

// 1. NAVIGATION TAB SYSTEM
function initNavigation() {
    const navButtons = document.querySelectorAll(".nav-btn");
    const tabPanels = document.querySelectorAll(".tab-panel");

    navButtons.forEach(btn => {
        btn.addEventListener("click", (e) => {
            let targetTab = btn.getAttribute("data-tab");
            if (!targetTab) {
                const href = btn.getAttribute("href") || "";
                targetTab = href.replace("#", "");
            }
            if (targetTab) {
                switchTab(targetTab, btn);
            }
        });
    });

    // Hash check on initial page load or back/forward browser navigation
    const applyHashTab = () => {
        const hash = window.location.hash.replace("#", "");
        if (hash) {
            const targetBtn = document.querySelector(`.nav-btn[data-tab="${hash}"]`) || document.querySelector(`.nav-btn[href="#${hash}"]`);
            if (targetBtn) {
                switchTab(hash, targetBtn);
            }
        }
    };

    applyHashTab();
    window.addEventListener("hashchange", applyHashTab);
}

// Global fallback switchTab so clicks still work even if some script errors prevent JS-initialization
function switchTab(tabId, btnEl) {
    try {
        const navButtons = document.querySelectorAll('.nav-btn');
        const tabPanels = document.querySelectorAll('.tab-panel');

        // Strictly deactivate all tabs and panels first
        navButtons.forEach(b => b.classList.remove('active'));
        tabPanels.forEach(p => {
            p.classList.remove('active');
            p.style.display = 'none';
        });

        // Close mobile nav drawer if open
        const navLinks = document.querySelector(".nav-links");
        if (navLinks) navLinks.classList.remove("mobile-open");
        const menuBtn = document.getElementById("mobile-menu-btn");
        if (menuBtn) menuBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';

        // Determine target button if not passed
        if (!btnEl) {
            btnEl = document.querySelector(`.nav-btn[data-tab="${tabId}"]`) || document.querySelector(`.nav-btn[href="#${tabId}"]`);
        }
        if (btnEl && btnEl.classList) {
            btnEl.classList.add('active');
        }

        // Activate strictly the target panel
        const panel = document.getElementById(tabId);
        if (panel) {
            panel.classList.add('active');
            panel.style.display = 'block';
        }

        // Re-render dataset table, ticket system, or analytics insights dynamically when tab is selected
        if (tabId === 'tab-dataset' || (tabId && tabId.includes('dataset'))) {
            renderSampleDataset();
        } else if (tabId === 'tab-ticket' || (tabId && tabId.includes('ticket'))) {
            if (typeof initTicketSystem === 'function') {
                initTicketSystem();
            }
        } else if (tabId === 'tab-analytics' || (tabId && tabId.includes('analytics'))) {
            if (typeof updateModule2Insights === 'function') {
                updateModule2Insights();
            }
        }
    } catch (e) {
        console.error('switchTab error', e);
    }
}

let latestPremiumResult = null;

function formatVnVehicleValue(val) {
    const v = parseFloat(val) || 0;
    if (v >= 1000) {
        const ty = v / 1000;
        return `${Number.isInteger(ty) ? ty : ty.toFixed(2)} Tỷ VNĐ`;
    }
    return `${v.toLocaleString('vi-VN')} Triệu VNĐ`;
}

// 2. REAL-TIME CALCULATOR ENGINE
function initCalculatorForm() {
    const inputs = [
        "input-vtype", "input-brand", "input-value", "input-engine",
        "input-vage", "input-dage", "input-exp", "input-usage",
        "input-km", "input-region", "input-claims", "input-claim-amt",
        "input-dashcam", "input-history"
    ];

    const valueRange = document.getElementById("input-value");
    const valueNumber = document.getElementById("input-value-number");
    const valBadge = document.getElementById("val-badge");

    const syncValueInput = (newVal) => {
        const val = Math.max(10, Math.min(50000, parseFloat(newVal) || 0));
        if (valueRange && parseFloat(valueRange.value) !== val) {
            valueRange.value = Math.min(10000, val);
        }
        if (valueNumber && parseFloat(valueNumber.value) !== val) {
            valueNumber.value = val;
        }
        if (valBadge) {
            valBadge.textContent = formatVnVehicleValue(val);
        }
        calculatePremium();
    };

    if (valueRange) {
        valueRange.addEventListener("input", (e) => syncValueInput(e.target.value));
    }
    if (valueNumber) {
        valueNumber.addEventListener("input", (e) => syncValueInput(e.target.value));
        valueNumber.addEventListener("change", (e) => syncValueInput(e.target.value));
    }

    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("input", calculatePremium);
            el.addEventListener("change", calculatePremium);
        }
    });

    // Initial calculation
    calculatePremium();
}

let currentLoadedCustomerId = null;

function calculatePremium() {
    const vtype = document.getElementById("input-vtype") ? document.getElementById("input-vtype").value : "Sedan";
    const brand = document.getElementById("input-brand") ? document.getElementById("input-brand").value : "";
    const value = parseFloat(document.getElementById("input-value") ? document.getElementById("input-value").value : 500) || 0; // Triệu VNĐ
    const engine = parseFloat(document.getElementById("input-engine") ? document.getElementById("input-engine").value : 1800) || 0;
    const vage = parseFloat(document.getElementById("input-vage") ? document.getElementById("input-vage").value : 3) || 0;
    const dage = parseFloat(document.getElementById("input-dage") ? document.getElementById("input-dage").value : 35) || 0;
    const exp = parseFloat(document.getElementById("input-exp") ? document.getElementById("input-exp").value : 12) || 0;
    const usage = document.getElementById("input-usage") ? document.getElementById("input-usage").value : "Cá nhân";
    const km = parseFloat(document.getElementById("input-km") ? document.getElementById("input-km").value : 15000) || 0;
    const region = document.getElementById("input-region") ? document.getElementById("input-region").value : "Đô thị";
    const claims = parseFloat(document.getElementById("input-claims") ? document.getElementById("input-claims").value : 0) || 0;
    const claimAmt = parseFloat(document.getElementById("input-claim-amt") ? document.getElementById("input-claim-amt").value : 0) || 0; // Triệu VNĐ
    const hasDashcam = document.getElementById("input-dashcam") ? document.getElementById("input-dashcam").checked : true;
    const hasHistory = document.getElementById("input-history") ? document.getElementById("input-history").checked : true;

    // 1. Phí cơ sở theo Loại phương tiện (Base Tariff by Vehicle Category)
    let baseByType = 0.85; // Mặc định Sedan
    let vtypeLabel = "Ô tô Sedan";
    let minFloorM = 3.50;

    if (vtype === "Motorbike") {
        baseByType = 0.00;
        vtypeLabel = "Xe máy";
        minFloorM = 0.50;
    } else if (vtype === "SUV") {
        baseByType = 2.77;
        vtypeLabel = "Ô tô SUV / Crossover";
        minFloorM = 5.50;
    } else if (vtype === "Xe tải nhỏ") {
        baseByType = 3.70;
        vtypeLabel = "Xe tải nhỏ (< 3.5 tấn)";
        minFloorM = 4.50;
    } else if (vtype === "Xe tải") {
        baseByType = 5.73;
        vtypeLabel = "Xe tải nặng (≥ 3.5 tấn)";
        minFloorM = 7.50;
    }

    // 2. Yếu tố Giá trị định giá xe (Vehicle Value Component ~1.986%)
    const valImpact = value * 0.01986;

    // 3. Yếu tố Dung tích động cơ (Engine Displacement cc)
    const engineImpact = engine * 0.000528;

    // 4. Yếu tố Tuổi xe (Khấu hao hao mòn kỹ thuật)
    const vageImpact = vage * 0.1374;

    // 5. Cường độ vận hành & Số Km/năm
    const kmImpact = km * 0.000101;

    // 6. Mục đích sử dụng phương tiện
    let usageImpact = -0.1381; // Cá nhân
    if (usage === "Kinh doanh") usageImpact = 0.10;
    else if (usage === "Chở hàng") usageImpact = 0.20;

    // 7. Lịch sử bồi thường & Tổn thất 3 năm
    const claimsImpact = (claims * 0.4955) + (claimAmt * 0.02116);

    // 8. Nhân khẩu học & Kinh nghiệm người lái
    const driverImpact = (dage * 0.0102) - (exp * 0.0098);

    // 9. Ưu đãi thiết bị an toàn InsurTech & Lịch sử
    const dashcamDiscount = hasDashcam ? -0.3177 : 0.0;
    const historyDiscount = hasHistory ? -0.2090 : 0.0;

    // 10. Khu vực địa lý
    let regionImpact = 0.0;
    if (region === "Nội thành") regionImpact = -0.0392;
    else if (region === "Đô thị") regionImpact = -0.0716;

    // Tổng bảo phí định giá AI (InsurTech Actuarial Rating)
    let calculatedPremiumM = -0.8589 + baseByType + valImpact + engineImpact + vageImpact + 
                             kmImpact + usageImpact + claimsImpact + driverImpact + 
                             dashcamDiscount + historyDiscount + regionImpact;

    calculatedPremiumM = Math.max(minFloorM, Math.round(calculatedPremiumM * 100) / 100);

    // Xử lý đối chiếu hồ sơ khách hàng đang nạp từ danh mục 1.200 xe
    let isLoadedCustomerMatch = false;
    let loadedCust = null;
    let originalBasePrem = null;
    let premDelta = 0;

    if (currentLoadedCustomerId) {
        const list = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
            ? clusteredDataset
            : (typeof sampleRecords !== 'undefined' ? sampleRecords : []);
        loadedCust = list.find(c => String(c.id) === String(currentLoadedCustomerId));
        if (loadedCust && typeof loadedCust.prem === 'number') {
            originalBasePrem = loadedCust.prem;
            const custType = loadedCust.type || loadedCust.vtype || 'Sedan';
            const custVal = loadedCust.val || 500;
            const custClaims = (typeof loadedCust.claims !== 'undefined') ? loadedCust.claims : (loadedCust.claimCount || 0);
            const custKm = loadedCust.km || 15000;
            const custUsage = loadedCust.usage || 'Cá nhân';

            // Nếu các thông số cốt lõi vẫn giữ nguyên bản, gán bằng mức phí gốc của hồ sơ
            if (custType === vtype && Math.abs(custVal - value) < 0.5 && custClaims === claims && Math.abs(custKm - km) < 50 && custUsage === usage) {
                calculatedPremiumM = loadedCust.prem;
                isLoadedCustomerMatch = true;
            }
            premDelta = calculatedPremiumM - originalBasePrem;
        }
    }

    // Hiển thị Banner Đối Chiếu Phí Gốc vs Phí Đề Xuất AI
    const bannerContainer = document.getElementById("loaded-customer-banner-container");
    if (bannerContainer) {
        if (loadedCust && originalBasePrem !== null) {
            const isMatch = Math.abs(premDelta) < 0.01;
            const deltaBadgeClass = isMatch ? 'text-success' : (premDelta > 0 ? 'text-danger' : 'text-success');
            const deltaSign = premDelta > 0 ? '+' : '';
            const deltaText = isMatch ? '0.00M VNĐ (Khớp 100% phí gốc)' : `${deltaSign}${premDelta.toFixed(2)}M VNĐ (${deltaSign}${(premDelta / originalBasePrem * 100).toFixed(1)}%)`;
            const tierBadge = getClusterBadgeHTML(loadedCust.cluster, loadedCust);

            bannerContainer.innerHTML = `
                <div class="loaded-customer-card">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <span class="loaded-cust-badge"><i class="fa-solid fa-address-card"></i> Hồ Sơ Đang Nạp</span>
                            <strong style="font-size:13.5px; color:var(--text-primary);">#${loadedCust.id} – ${loadedCust.name || 'Khách hàng #' + loadedCust.id}</strong>
                            ${tierBadge}
                        </div>
                        <button type="button" class="btn-clear-loaded" onclick="clearLoadedCustomer()" title="Hủy liên kết để định phí tự do">
                            <i class="fa-solid fa-xmark"></i> Hủy Liên Kết Hồ Sơ
                        </button>
                    </div>
                    <div class="loaded-cust-grid">
                        <div class="loaded-cust-stat">
                            <span class="stat-label">Phí Gốc Hồ Sơ (Phí Ban Đầu)</span>
                            <strong class="stat-val" style="color:var(--text-primary); font-size:14px;">${originalBasePrem.toFixed(2)} Triệu VNĐ</strong>
                        </div>
                        <div class="loaded-cust-stat">
                            <span class="stat-label">Phí Đề Xuất AI Sau Tối Ưu</span>
                            <strong class="stat-val" style="color:var(--primary-blue); font-size:14px;">${calculatedPremiumM.toFixed(2)} Triệu VNĐ</strong>
                        </div>
                        <div class="loaded-cust-stat">
                            <span class="stat-label">Chênh Lệch Điều Chỉnh (Δ)</span>
                            <strong class="stat-val ${deltaBadgeClass}" style="font-size:13.5px;">${deltaText}</strong>
                        </div>
                    </div>
                </div>
            `;
        } else {
            bannerContainer.innerHTML = "";
        }
    }

    const baseCommercialPremiumM = Math.max(0.5, Math.round((baseByType + valImpact) * 100) / 100);
    const finalCommercialPremiumM = calculatedPremiumM;
    const totalGrossPremiumM = calculatedPremiumM;
    const monthlyPremium = (totalGrossPremiumM * 1000000) / 12;

    const purePremiumM = claimAmt / 3.0; // Phí thuần kỳ vọng hàng năm
    const lossRatio = finalCommercialPremiumM > 0 ? (purePremiumM / finalCommercialPremiumM) * 100 : 0.0;

    // 7. Phân cụm K-Means thật (mô hình đáp án Bài toán 1: 12 đặc trưng, K=4, cụm 0 = Thấp → 3 = Rất cao)
    const kmPred = (typeof predictKMeansCluster === 'function')
        ? predictKMeansCluster({ vtype, value, engine, vage, dage, exp, claims, claimAmt, usage, km, hasDashcam, hasHistory })
        : null;
    let cluster;
    if (kmPred) {
        cluster = kmPred.cluster;
    } else if (vtype === "Motorbike") {
        cluster = 0;
    } else if (claims >= 3 || claimAmt >= 30) {
        cluster = 3;
    } else if (dage >= 38) {
        cluster = 2;
    } else {
        cluster = 1;
    }
    const meta = CLUSTER_UI[cluster];
    const clusterName = meta.name;
    const clusterIcon = meta.icon;
    const clusterClass = meta.cssClass;
    const dbscanOutlier = kmPred ? kmPred.outlier : (claims >= 4 || claimAmt >= 60);

    const finalPremium = totalGrossPremiumM;

    // 8. Tạo Mô tả Đánh giá Rủi ro Dynamic cá thể hóa theo đúng Loại xe, Hãng xe, Giá trị & Lịch sử
    const brandStr = brand ? ` ${brand}` : "";
    const valFormatted = formatVnVehicleValue ? formatVnVehicleValue(value) : `${value} Triệu VNĐ`;
    const claimAmtStr = claimAmt > 0 ? `${claimAmt.toFixed(2)} Triệu VNĐ` : "chưa từng bồi thường";
    const claimsStr = claims > 0 ? `lịch sử ${claims} lần bồi thường (${claimAmtStr})` : "lịch sử chưa từng bồi thường";
    const clusterDesc = `Phương tiện ${vtypeLabel}${brandStr} (định giá ${valFormatted}), mục đích ${usage.toLowerCase()}, ${claimsStr}, phân nhóm rủi ro Actuarial: ${clusterName.toLowerCase()}.`;

    // 9. Build Detailed Customized Underwriting & Strategy Recommendations
    const recs = [];

    // 1. Phân nhóm rủi ro & Tỷ lệ phí
    if (cluster === 3) {
        recs.push({
            type: "policy",
            badge: "Tỷ lệ phí",
            icon: "fa-triangle-exclamation",
            text: `Phương tiện ${vtypeLabel}${brandStr} thuộc Cụm 3 – Rủi ro Rất cao (Loss Ratio cụm 78,0%): tăng phí 25–35%, bắt buộc camera hành trình và áp mức khấu trừ khoảng 5 triệu/vụ.`
        });
    } else if (cluster === 2) {
        recs.push({
            type: "policy",
            badge: "Tỷ lệ phí",
            icon: "fa-check",
            text: `Phương tiện ${vtypeLabel}${brandStr} thuộc Cụm 2 – Rủi ro Trung bình cao (Loss Ratio cụm 24,8%): giữ biểu phí chuẩn.`
        });
    } else if (cluster === 1) {
        recs.push({
            type: "policy",
            badge: "Tỷ lệ phí",
            icon: "fa-percent",
            text: `Phương tiện ${vtypeLabel}${brandStr} thuộc Cụm 1 – Rủi ro Trung bình thấp (Loss Ratio cụm 13,4%, đang thu phí cao so với tổn thất): có thể giảm 15–20% để giữ khách.`
        });
    } else {
        recs.push({
            type: "policy",
            badge: "Tỷ lệ phí",
            icon: "fa-percent",
            text: `Phương tiện ${vtypeLabel}${brandStr} thuộc Cụm 0 – Rủi ro Thấp (xe máy, Loss Ratio cụm 23,8%): duy trì biểu phí thấp, ưu đãi gia hạn hoặc gói combo để giữ chân.`
        });
    }

    // 2. Camera hành trình & Thiết bị giám sát
    if (hasDashcam) {
        recs.push({
            type: "device",
            badge: "Thiết bị",
            icon: "fa-video",
            text: "Đã ghi nhận phương tiện trang bị Camera hành trình (áp dụng ưu đãi giảm -0.3M VNĐ trong phân rã phí)."
        });
    } else {
        recs.push({
            type: "device",
            badge: "Thiết bị",
            icon: "fa-video-slash",
            text: "Khuyến khích/Yêu cầu lắp bổ sung Camera hành trình để nhận ưu đãi giảm 0.3M VNĐ phí bảo hiểm và tăng tính minh bạch khi xảy ra tổn thất."
        });
    }

    if (usage === "Kinh doanh" || usage === "Chở hàng" || vtype === "Xe tải" || vtype === "Xe tải nhỏ" || km > 25000) {
        recs.push({
            type: "device",
            badge: "Giám sát GPS",
            icon: "fa-location-dot",
            text: "Yêu cầu phương tiện vận tải/chạy dịch vụ duy trì kết nối Thiết bị Giám sát hành trình (GPS) hợp chuẩn."
        });
    }

    // 3. Thẩm định lịch sử bồi thường & Yếu tố tài xế/phương tiện
    if (claims >= 2 || claimAmt > 20) {
        recs.push({
            type: "underwrite",
            badge: "Thẩm định",
            icon: "fa-clipboard-check",
            text: `Cảnh báo lịch sử bồi thường (${claims} lần - ${claimAmt.toFixed(2)} Triệu VNĐ): Yêu cầu thẩm định thực tế hiện trạng vỏ gầm xe trước khi cấp đơn.`
        });
    }

    if (dage < 25 || exp < 3) {
        recs.push({
            type: "underwrite",
            badge: "Tài xế trẻ",
            icon: "fa-user-gear",
            text: `Tài xế ${dage} tuổi (${exp} năm kinh nghiệm): Quy định mức miễn thường tự nguyện tối thiểu 1.5M VNĐ/vụ.`
        });
    }

    const regionEl = document.getElementById("input-region");
    const regionVal = regionEl ? regionEl.value : "";
    if (regionVal === "Nội thành" || regionVal === "Đô thị") {
        recs.push({
            type: "policy",
            badge: "Thủy kích",
            icon: "fa-cloud-showers-heavy",
            text: `Di chuyển khu vực ${regionVal}: Đề xuất tham gia thêm Điều khoản Bảo hiểm Ngập nước / Thủy kích mùa mưa.`
        });
    }

    if (value >= 1000) {
        recs.push({
            type: "service",
            badge: "Gói Cao Cấp",
            icon: "fa-gem",
            text: `Xe sang phân khúc ${valFormatted}: Tư vấn Gói Bảo Hiểm Vàng (Tùy chọn Gara chính hãng, thay phụ tùng mới không khấu hao).`
        });
    } else if (vage > 8) {
        recs.push({
            type: "underwrite",
            badge: "Tuổi xe cao",
            icon: "fa-car-burst",
            text: `Xe sử dụng ${vage} năm tuổi: Kiểm tra kỹ lịch sử bảo dưỡng và áp dụng tỷ lệ khấu hao phụ tùng vật chất khi bồi thường.`
        });
    }

    // 4. Ưu đãi giữ chân & Dịch vụ gia tăng
    if (hasHistory) {
        recs.push({
            type: "service",
            badge: "Giữ chân KH",
            icon: "fa-award",
            text: "Ghi nhận Lịch sử BH tốt liên tục (-0.2M VNĐ ưu đãi): Tặng kèm Gói Cứu hộ Khẩn cấp 24/7 toàn quốc để tăng tỷ lệ tái tục."
        });
    } else {
        recs.push({
            type: "service",
            badge: "Cứu hộ 24/7",
            icon: "fa-truck-pickup",
            text: "Khuyên dùng tặng kèm Gói Dịch vụ Cứu hộ Pan ô tô 24/7 toàn quốc để gia tăng trải nghiệm khách hàng."
        });
    }

    const strategyHTML = `
        <ul class="strategy-list">
            ${recs.map(r => `
                <li class="strategy-item">
                    <i class="fa-solid ${r.icon}"></i>
                    <div>
                        <span class="strategy-badge badge-${r.type}">${r.badge}</span>
                        ${r.text}
                    </div>
                </li>
            `).join("")}
        </ul>
    `;

    // 7. Update UI Elements
    const clusterCard = document.getElementById("cluster-result-card");
    if (clusterCard) clusterCard.className = `minimal-cluster-box ${clusterClass}`;

    const resIcon = document.getElementById("res-icon");
    if (resIcon) resIcon.textContent = clusterIcon;

    const resName = document.getElementById("res-cluster-name");
    if (resName) resName.textContent = `${clusterIcon} ${clusterName}`;

    const resDesc = document.getElementById("res-cluster-desc");
    if (resDesc) resDesc.textContent = clusterDesc;

    const resBase = document.getElementById("res-base-premium");
    if (resBase) resBase.innerHTML = `${baseCommercialPremiumM.toFixed(2)} <small>Triệu VNĐ/năm (Phí cơ sở theo định giá xe)</small>`;

    const resFinal = document.getElementById("res-final-premium");
    if (resFinal) resFinal.innerHTML = `${totalGrossPremiumM.toFixed(2)} <small>Triệu VNĐ / năm</small>`;

    const resMonthly = document.getElementById("res-monthly-premium");
    if (resMonthly) resMonthly.textContent = `≈ ${Math.round(monthlyPremium).toLocaleString("vi-VN")} VNĐ / tháng`;

    // Calculate visual Risk Score (0 - 100) for UX display
    let riskScore = Math.min(98, Math.max(15, Math.round((totalGrossPremiumM / 30.0) * 100)));
    if (cluster === 0) riskScore = Math.min(32, riskScore);
    else if (cluster === 1) riskScore = Math.max(33, Math.min(55, riskScore));
    else if (cluster === 2) riskScore = Math.max(56, Math.min(80, riskScore));
    else if (cluster === 3) riskScore = Math.max(81, riskScore);

    const scoreEl = document.getElementById("res-risk-score");
    if (scoreEl) scoreEl.textContent = `${riskScore} / 100`;

    const barEl = document.getElementById("res-risk-bar");
    if (barEl) barEl.style.width = `${riskScore}%`;

    const strategyContainer = document.getElementById("res-strategy-text");
    if (strategyContainer) {
        strategyContainer.innerHTML = strategyHTML;
    }

    // 10. Render Waterfall Breakdown theo đúng từng thành phần chi tiết
    renderWaterfall({
        [`1. Phí cơ sở theo loại xe (${vtypeLabel})`]: Math.max(0.5, baseByType),
        [`2. Giá trị định giá xe (${valFormatted} × 1.99%)`]: valImpact,
        [`3. Dung tích động cơ (${engine} cc)`]: engineImpact,
        [`4. Tuổi xe khấu hao kỹ thuật (${vage} năm)`]: vageImpact,
        [`5. Cường độ di chuyển (${km.toLocaleString()} km/năm)`]: kmImpact,
        [`6. Mục đích sử dụng (${usage})`]: usageImpact,
        [`7. Lịch sử tổn thất (${claims} vụ - ${claimAmt.toFixed(1)}M)`]: claimsImpact,
        [`8. Độ tuổi & kinh nghiệm tài xế`]: driverImpact,
        [`9. Ưu đãi Camera hành trình`]: dashcamDiscount,
        [`10. Ưu đãi lịch sử không bồi thường`]: historyDiscount
    });

    latestPremiumResult = {
        baseCommercialPremiumM,
        finalCommercialPremiumM,
        totalGrossPremiumM,
        finalPremium: totalGrossPremiumM,
        monthlyPremium,
        purePremiumM,
        lossRatio,
        cluster,
        clusterName,
        clusterIcon,
        clusterClass,
        clusterDesc,
        dbscanOutlier,
        strategyText: strategyHTML,
        claims,
        claimAmt,
        value,
        engine,
        vage,
        dage,
        km,
        usage
    };
    updateModule2Insights();
}

function updateModule2Insights() {
    if (!latestPremiumResult) return;

    const premiumEl = document.getElementById('module2-current-premium');
    const clusterEl = document.getElementById('module2-current-cluster');
    const kmeansEl = document.getElementById('module2-current-kmeans');
    const dbscanEl = document.getElementById('module2-current-dbscan');

    if (premiumEl) {
        premiumEl.textContent = `${latestPremiumResult.finalPremium.toFixed(2)} Triệu VNĐ/năm`;
    }
    if (clusterEl) {
        clusterEl.textContent = `${latestPremiumResult.clusterIcon} ${latestPremiumResult.clusterName}`;
    }
    if (kmeansEl) {
        const label = `K-Means: Cụm ${latestPremiumResult.cluster} – ${latestPremiumResult.clusterName}`;
        kmeansEl.textContent = label;
    }
    if (dbscanEl) {
        const isOutlier = !!latestPremiumResult.dbscanOutlier;
        dbscanEl.textContent = isOutlier ? 'DBSCAN (eps 0,5): Ngoại lai, cần giám định thêm' : 'DBSCAN (eps 0,5): Thuộc vùng mật độ cao';
    }
}

function renderWaterfall(factors) {
    const container = document.getElementById("waterfall-container");
    container.innerHTML = "";

    for (const [key, val] of Object.entries(factors)) {
        if (Math.abs(val) < 0.01) continue;

        const isAdd = val > 0;
        const div = document.createElement("div");
        div.className = `wf-item ${isAdd ? 'add' : 'sub'}`;
        div.innerHTML = `
            <span>${key}</span>
            <strong>${isAdd ? '+' : ''}${val.toFixed(2)}M VNĐ</strong>
        `;
        container.appendChild(div);
    }
}

// 3. CHART.JS LIGHT THEME VISUALIZATIONS
function initLightCharts() {
    const cLow = '#059669';
    const cMed = '#2563eb';
    const cHigh = '#d97706';
    const cVHigh = '#dc2626';

    const lightGrid = '#e2e8f0';
    const lightText = '#64748b';
    const darkText = '#0f172a';

    let pieLabels = ['🟢 Cụm 0 – Rủi ro Thấp (23.1%)', '🔵 Cụm 1 – Rủi ro Trung bình thấp (30.3%)', '🟠 Cụm 2 – Rủi ro Trung bình cao (28.0%)', '🔴 Cụm 3 – Rủi ro Rất cao (18.7%)'];
    let pieData = [277, 363, 336, 224];
    let barData = [1.05, 10.88, 13.39, 18.58, 21.18];
    
    let scatterLow = [];
    let scatterMed = [];
    let scatterHigh = [];
    let scatterVHigh = [];

    const hasClusteredData = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset));

    if (hasClusteredData) {
        // Compute Pie Chart Data
        const counts = [0, 0, 0, 0];
        clusteredDataset.forEach(r => {
            if (counts[r.cluster] !== undefined) counts[r.cluster]++;
        });
        const total = clusteredDataset.length;
        pieLabels = counts.map((n, k) => `${CLUSTER_UI[k].icon} Cụm ${k} – ${CLUSTER_UI[k].name} (${(n / total * 100).toFixed(1)}%)`);
        pieData = counts;

        // Compute Bar Chart Data
        const vtypeSum = { 'Motorbike': 0, 'Sedan': 0, 'Xe tải nhỏ': 0, 'SUV': 0, 'Xe tải': 0 };
        const vtypeCount = { 'Motorbike': 0, 'Sedan': 0, 'Xe tải nhỏ': 0, 'SUV': 0, 'Xe tải': 0 };
        clusteredDataset.forEach(r => {
            const type = r.type;
            if (vtypeSum[type] !== undefined) {
                vtypeSum[type] += r.prem;
                vtypeCount[type]++;
            }
        });
        barData = ['Motorbike', 'Sedan', 'Xe tải nhỏ', 'SUV', 'Xe tải'].map(type => 
            vtypeCount[type] ? parseFloat((vtypeSum[type] / vtypeCount[type]).toFixed(2)) : 0
        );

        // Compute Scatter Chart Data
        clusteredDataset.forEach(r => {
            const pt = { x: r.val, y: r.prem };
            if (r.cluster === 0) scatterLow.push(pt);
            else if (r.cluster === 1) scatterMed.push(pt);
            else if (r.cluster === 2) scatterHigh.push(pt);
            else if (r.cluster === 3) scatterVHigh.push(pt);
        });
    } else {
        // Fallback random generation for scatter chart if no data is found
        const generateScatterPoints = (count, valMin, valMax, premMin, premMax) => {
            const points = [];
            for (let i = 0; i < count; i++) {
                const val = valMin + Math.random() * (valMax - valMin);
                const prem = premMin + (val / valMax) * (premMax - premMin) * (0.8 + Math.random() * 0.4);
                points.push({ x: Math.round(val), y: parseFloat(prem.toFixed(2)) });
            }
            return points;
        };
        scatterLow = generateScatterPoints(60, 20, 80, 0.5, 3.5);
        scatterMed = generateScatterPoints(100, 200, 700, 5.0, 16.0);
        scatterHigh = generateScatterPoints(50, 400, 1200, 12.0, 26.0);
        scatterVHigh = generateScatterPoints(45, 500, 1500, 16.0, 32.0);
    }

    // Pie Chart
    const ctxPie = document.getElementById("clusterPieChart")?.getContext("2d");
    if (ctxPie) {
        new Chart(ctxPie, {
            type: 'doughnut',
            data: {
                labels: pieLabels,
                datasets: [{
                    data: pieData,
                    backgroundColor: [cLow, cMed, cHigh, cVHigh],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: darkText, font: { weight: '500' } } }
                }
            }
        });
    }

    // Bar Chart
    const ctxBar = document.getElementById("vtypeBarChart")?.getContext("2d");
    if (ctxBar) {
        new Chart(ctxBar, {
            type: 'bar',
            data: {
                labels: ['Motorbike', 'Sedan', 'Xe tải nhỏ', 'SUV', 'Xe tải'],
                datasets: [{
                    label: 'Phí BH Trung Bình (Triệu VNĐ)',
                    data: barData,
                    backgroundColor: [cLow, cMed, '#7c3aed', cHigh, cVHigh],
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { ticks: { color: lightText }, grid: { display: false } },
                    y: { ticks: { color: lightText }, grid: { color: lightGrid } }
                }
            }
        });
    }

    // Scatter Chart
    const ctxScatter = document.getElementById("scatterChart")?.getContext("2d");
    if (ctxScatter) {
        new Chart(ctxScatter, {
            type: 'scatter',
            data: {
                datasets: [
                    { label: '🟢 Cụm 0 – Rủi ro Thấp', data: scatterLow, backgroundColor: cLow },
                    { label: '🔵 Cụm 1 – Rủi ro Trung bình thấp', data: scatterMed, backgroundColor: cMed },
                    { label: '🟠 Cụm 2 – Rủi ro Trung bình cao', data: scatterHigh, backgroundColor: cHigh },
                    { label: '🔴 Cụm 3 – Rủi ro Rất cao', data: scatterVHigh, backgroundColor: cVHigh }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top', labels: { color: darkText, font: { weight: '600' } } }
                },
                scales: {
                    x: { title: { display: true, text: 'Giá Trị Xe (Triệu VNĐ)', color: lightText }, ticks: { color: lightText }, grid: { color: lightGrid } },
                    y: { title: { display: true, text: 'Phí BH Hàng Năm (Triệu VNĐ)', color: lightText }, ticks: { color: lightText }, grid: { color: lightGrid } }
                }
            }
        });
    }
}

// 4. SAMPLE DATASET EXPLORER (20 RECORDS, dự phòng khi thiếu clustered_data.js – 20 xe đầu của bộ 1.200 xe)
const sampleRecords = [
    {"id": "KH-LAB-0001", "type": "Motorbike", "brand": "Suzuki", "val": 21.6, "cc": 150, "vage": 4, "dage": 41, "exp": 20, "claims": 0, "claimAmt": 0.0, "region": "Ngoại ô", "usage": "Cá nhân", "km": 6349, "dashcam": 1, "history": 1, "prem": 0.5, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0002", "type": "Sedan", "brand": "Mazda", "val": 297.4, "cc": 2000, "vage": 2, "dage": 42, "exp": 22, "claims": 1, "claimAmt": 9.79, "region": "Nội thành", "usage": "Cá nhân", "km": 6073, "dashcam": 0, "history": 0, "prem": 10.12, "cluster": 2, "tier": "Rủi ro Trung bình cao", "class": "badge-high", "outlier": 0},
    {"id": "KH-LAB-0003", "type": "Xe tải", "brand": "Hino", "val": 433.4, "cc": 3500, "vage": 9, "dage": 18, "exp": 0, "claims": 4, "claimAmt": 110.96, "region": "Nội thành", "usage": "Kinh doanh", "km": 29114, "dashcam": 0, "history": 0, "prem": 26.9, "cluster": 3, "tier": "Rủi ro Rất cao", "class": "badge-vhigh", "outlier": 0},
    {"id": "KH-LAB-0004", "type": "Motorbike", "brand": "Yamaha", "val": 28.8, "cc": 110, "vage": 2, "dage": 42, "exp": 24, "claims": 0, "claimAmt": 0.0, "region": "Nội thành", "usage": "Cá nhân", "km": 7040, "dashcam": 1, "history": 1, "prem": 0.5, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0005", "type": "SUV", "brand": "Toyota", "val": 918.8, "cc": 2000, "vage": 4, "dage": 30, "exp": 9, "claims": 1, "claimAmt": 5.87, "region": "Nội thành", "usage": "Cá nhân", "km": 13564, "dashcam": 0, "history": 0, "prem": 20.66, "cluster": 1, "tier": "Rủi ro Trung bình thấp", "class": "badge-med", "outlier": 0},
    {"id": "KH-LAB-0006", "type": "Xe tải", "brand": "Hino", "val": 279.8, "cc": 5500, "vage": 13, "dage": 29, "exp": 8, "claims": 3, "claimAmt": 30.71, "region": "Ngoại ô", "usage": "Chở hàng", "km": 45214, "dashcam": 1, "history": 1, "prem": 26.12, "cluster": 3, "tier": "Rủi ro Rất cao", "class": "badge-vhigh", "outlier": 0},
    {"id": "KH-LAB-0007", "type": "Motorbike", "brand": "Suzuki", "val": 30.4, "cc": 110, "vage": 3, "dage": 49, "exp": 28, "claims": 0, "claimAmt": 0.0, "region": "Ngoại ô", "usage": "Cá nhân", "km": 6366, "dashcam": 1, "history": 1, "prem": 0.68, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0008", "type": "Xe tải nhỏ", "brand": "Isuzu", "val": 97.1, "cc": 2500, "vage": 14, "dage": 29, "exp": 9, "claims": 5, "claimAmt": 64.57, "region": "Đô thị", "usage": "Kinh doanh", "km": 45673, "dashcam": 1, "history": 1, "prem": 23.76, "cluster": 3, "tier": "Rủi ro Rất cao", "class": "badge-vhigh", "outlier": 0},
    {"id": "KH-LAB-0009", "type": "Motorbike", "brand": "Yamaha", "val": 24.9, "cc": 175, "vage": 1, "dage": 52, "exp": 32, "claims": 1, "claimAmt": 6.38, "region": "Ngoại ô", "usage": "Cá nhân", "km": 6348, "dashcam": 0, "history": 1, "prem": 4.04, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0010", "type": "Sedan", "brand": "Mazda", "val": 312.3, "cc": 1500, "vage": 8, "dage": 39, "exp": 20, "claims": 2, "claimAmt": 27.13, "region": "Ngoại ô", "usage": "Kinh doanh", "km": 35188, "dashcam": 1, "history": 1, "prem": 17.04, "cluster": 2, "tier": "Rủi ro Trung bình cao", "class": "badge-high", "outlier": 0},
    {"id": "KH-LAB-0011", "type": "SUV", "brand": "Toyota", "val": 349.7, "cc": 2000, "vage": 4, "dage": 34, "exp": 15, "claims": 0, "claimAmt": 0.0, "region": "Đô thị", "usage": "Cá nhân", "km": 14502, "dashcam": 1, "history": 0, "prem": 8.16, "cluster": 1, "tier": "Rủi ro Trung bình thấp", "class": "badge-med", "outlier": 0},
    {"id": "KH-LAB-0012", "type": "Motorbike", "brand": "Suzuki", "val": 36.7, "cc": 110, "vage": 2, "dage": 46, "exp": 27, "claims": 1, "claimAmt": 3.25, "region": "Miền núi", "usage": "Cá nhân", "km": 14775, "dashcam": 1, "history": 1, "prem": 2.98, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0013", "type": "Motorbike", "brand": "Suzuki", "val": 35.6, "cc": 110, "vage": 1, "dage": 37, "exp": 19, "claims": 0, "claimAmt": 0.0, "region": "Nội thành", "usage": "Cá nhân", "km": 15227, "dashcam": 0, "history": 0, "prem": 2.13, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0014", "type": "Xe tải nhỏ", "brand": "Isuzu", "val": 100.7, "cc": 1500, "vage": 14, "dage": 29, "exp": 11, "claims": 4, "claimAmt": 53.28, "region": "Đô thị", "usage": "Kinh doanh", "km": 36438, "dashcam": 0, "history": 0, "prem": 20.34, "cluster": 3, "tier": "Rủi ro Rất cao", "class": "badge-vhigh", "outlier": 0},
    {"id": "KH-LAB-0015", "type": "Motorbike", "brand": "Honda", "val": 31.0, "cc": 125, "vage": 4, "dage": 44, "exp": 25, "claims": 0, "claimAmt": 0.0, "region": "Nội thành", "usage": "Cá nhân", "km": 4778, "dashcam": 1, "history": 1, "prem": 0.5, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0016", "type": "Motorbike", "brand": "Yamaha", "val": 19.0, "cc": 125, "vage": 2, "dage": 38, "exp": 19, "claims": 0, "claimAmt": 0.0, "region": "Nội thành", "usage": "Cá nhân", "km": 14995, "dashcam": 0, "history": 1, "prem": 1.34, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0017", "type": "SUV", "brand": "Mitsubishi", "val": 862.5, "cc": 2500, "vage": 4, "dage": 45, "exp": 26, "claims": 2, "claimAmt": 5.85, "region": "Nội thành", "usage": "Cá nhân", "km": 11756, "dashcam": 1, "history": 0, "prem": 21.42, "cluster": 2, "tier": "Rủi ro Trung bình cao", "class": "badge-high", "outlier": 0},
    {"id": "KH-LAB-0018", "type": "Motorbike", "brand": "VinFast", "val": 12.0, "cc": 110, "vage": 4, "dage": 41, "exp": 23, "claims": 0, "claimAmt": 0.0, "region": "Ngoại ô", "usage": "Kinh doanh", "km": 14437, "dashcam": 0, "history": 1, "prem": 4.24, "cluster": 0, "tier": "Rủi ro Thấp", "class": "badge-low", "outlier": 0},
    {"id": "KH-LAB-0019", "type": "SUV", "brand": "Hyundai", "val": 306.3, "cc": 3500, "vage": 11, "dage": 36, "exp": 18, "claims": 2, "claimAmt": 17.22, "region": "Nội thành", "usage": "Chở hàng", "km": 24277, "dashcam": 1, "history": 0, "prem": 21.23, "cluster": 3, "tier": "Rủi ro Rất cao", "class": "badge-vhigh", "outlier": 0},
    {"id": "KH-LAB-0020", "type": "Xe tải nhỏ", "brand": "Isuzu", "val": 53.6, "cc": 2000, "vage": 17, "dage": 32, "exp": 13, "claims": 3, "claimAmt": 56.25, "region": "Nội thành", "usage": "Chở hàng", "km": 26311, "dashcam": 0, "history": 1, "prem": 18.03, "cluster": 3, "tier": "Rủi ro Rất cao", "class": "badge-vhigh", "outlier": 0}
];

// 4. MODULE 3: 1.200 CUSTOMER DATASET PAGINATION & SEARCH ENGINE
let currentDatasetPage = 1;
let datasetPageSize = 20;
let currentDatasetQuery = "";
let filteredDatasetList = [];

function renderSampleDataset() {
    const rawData = (typeof clusteredDataset !== "undefined" && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
        ? clusteredDataset
        : sampleRecords;

    filteredDatasetList = [...rawData];
    currentDatasetPage = 1;
    renderClusteredDatasetPage();
}

window.onDatasetSearchInput = function(val) {
    currentDatasetQuery = (val || "").toLowerCase().trim();
    const rawData = (typeof clusteredDataset !== "undefined" && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
        ? clusteredDataset
        : sampleRecords;

    if (!currentDatasetQuery) {
        filteredDatasetList = [...rawData];
    } else {
        filteredDatasetList = rawData.filter(item => {
            const id = (item.id || "").toLowerCase();
            const type = (item.type || "").toLowerCase();
            const brand = (item.brand || "").toLowerCase();
            const tier = (getClusterTierLabel(item.cluster, item) || item.tier || "").toLowerCase();
            return id.includes(currentDatasetQuery) ||
                   type.includes(currentDatasetQuery) ||
                   brand.includes(currentDatasetQuery) ||
                   tier.includes(currentDatasetQuery) ||
                   (`cụm ${item.cluster}`).includes(currentDatasetQuery);
        });
    }
    currentDatasetPage = 1;
    renderClusteredDatasetPage();
};

window.onDatasetPageSizeChange = function(val) {
    datasetPageSize = parseInt(val, 10) || 20;
    currentDatasetPage = 1;
    renderClusteredDatasetPage();
};

window.goToDatasetPage = function(p) {
    currentDatasetPage = p;
    renderClusteredDatasetPage();
};

function getClusterTierLabel(c, item) {
    if (item && item.tier) return item.tier;
    const k = parseInt(c, 10);
    return CLUSTER_UI[k] ? CLUSTER_UI[k].name : "Rủi ro Trung bình thấp";
}

function getClusterBadgeHTML(c, item) {
    const k = parseInt(c, 10);
    const ui = CLUSTER_UI[k] || CLUSTER_UI[1];
    const cls = (item && item.class) ? item.class : ui.badge;
    const label = (item && item.tier) ? item.tier : ui.name;
    const flag = (item && item.outlier) ? ' <span class="badge badge-vhigh" title="DBSCAN gắn cờ ngoại lai">⚠ Ngoại lai</span>' : '';
    return `<span class="badge ${cls}">Cụm ${k} – ${label}</span>${flag}`;
}

function renderClusteredDatasetPage() {
    const tbody = document.getElementById("dataset-table-body") || document.getElementById("dataset-tbody");
    const info = document.getElementById("dataset-pagination-info");
    const controls = document.getElementById("dataset-page-numbers") || document.getElementById("dataset-pagination-controls");
    if (!tbody) return;

    const total = filteredDatasetList.length;
    const totalPages = Math.ceil(total / datasetPageSize) || 1;

    if (currentDatasetPage > totalPages) currentDatasetPage = totalPages;
    if (currentDatasetPage < 1) currentDatasetPage = 1;

    const startIdx = (currentDatasetPage - 1) * datasetPageSize;
    const endIdx = Math.min(startIdx + datasetPageSize, total);
    const pageItems = filteredDatasetList.slice(startIdx, endIdx);

    if (pageItems.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Không tìm thấy hồ sơ khách hàng nào phù hợp với từ khóa "${currentDatasetQuery}".</td></tr>`;
    } else {
        tbody.innerHTML = pageItems.map(item => {
            const premVal = typeof item.prem === 'number' ? item.prem.toFixed(2) : (item.premium || '10.00');
            const valStr = typeof item.val === 'number' ? item.val.toFixed(1) : (item.vehicleValue || '500');
            const claimAmtStr = typeof item.claimAmt === 'number' ? item.claimAmt.toFixed(2) : (item.claimAmount || '0.00');
            const claimsNum = (typeof item.claims === 'number') ? item.claims : ((typeof item.claimCount === 'number') ? item.claimCount : 0);
            const badgeHTML = getClusterBadgeHTML(item.cluster, item);
            const nameStr = item.name || `Khách hàng #${item.id}`;
            const vtypeStr = `${item.type || item.vtype || 'Sedan'} (${item.brand || 'Khác'})`;

            return `<tr>
                <td><strong>#${item.id}</strong></td>
                <td><strong>${nameStr}</strong></td>
                <td>${vtypeStr}</td>
                <td>${valStr}M VNĐ</td>
                <td>${claimsNum} lần (${claimAmtStr}M)</td>
                <td>${badgeHTML}</td>
                <td><strong style="color: var(--primary-blue); font-size:14px;">${premVal}M VNĐ</strong></td>
                <td style="white-space:nowrap;">
                    <div style="display:flex; align-items:center; gap:5px;">
                        <button type="button" class="btn-action-primary" style="padding:5px 10px; font-size:11.5px; border-radius:6px;" onclick="openCustomerModal('${item.id}')" title="Xem hồ sơ chi tiết và phân tích AI">
                            <i class="fa-solid fa-eye"></i> Chi Tiết
                        </button>
                        <button type="button" class="btn-action-secondary" style="padding:5px 8px; font-size:11.5px; border-radius:6px;" onclick="loadCustomerToCalculator('${item.id}')" title="Nạp vào Form định phí">
                            <i class="fa-solid fa-sliders"></i>
                        </button>
                        <button type="button" class="btn-action-secondary" style="padding:5px 8px; font-size:11.5px; border-radius:6px;" onclick="askAIChatbotAboutCustomer('${item.id}')" title="Hỏi trợ lý AI về khách hàng này">
                            <i class="fa-solid fa-robot" style="color:var(--primary-blue);"></i>
                        </button>
                    </div>
                </td>
            </tr>`;
        }).join("");
    }

    if (info) {
        if (total === 0) {
            info.innerHTML = `Không tìm thấy kết quả phù hợp.`;
        } else {
            info.innerHTML = `Hiển thị <strong>${startIdx + 1} - ${endIdx}</strong> trong tổng số <strong>${total.toLocaleString()}</strong> khách hàng`;
        }
    }

    if (controls) {
        if (totalPages <= 1) {
            controls.innerHTML = '';
            return;
        }

        let btnsHTML = ``;

        // First & Prev
        const isFirst = currentDatasetPage === 1;
        btnsHTML += `<button type="button" class="quick-question" style="padding:6px 12px;font-size:12px;border:1px solid var(--border-color);" onclick="goToDatasetPage(1)" ${isFirst ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}><i class="fa-solid fa-angles-left"></i> Đầu</button>`;
        btnsHTML += `<button type="button" class="quick-question" style="padding:6px 12px;font-size:12px;border:1px solid var(--border-color);" onclick="goToDatasetPage(${currentDatasetPage - 1})" ${isFirst ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}><i class="fa-solid fa-chevron-left"></i> Trước</button>`;

        // Number Window
        let startPage = Math.max(1, currentDatasetPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (let p = startPage; p <= endPage; p++) {
            const isActive = p === currentDatasetPage;
            const activeStyle = isActive 
                ? 'background:var(--primary-blue);color:#fff;font-weight:700;border:1px solid var(--primary-blue);' 
                : 'background:#fff;color:var(--text-primary);border:1px solid var(--border-color);';
            btnsHTML += `<button type="button" class="quick-question" style="padding:6px 12px;font-size:12px;${activeStyle}" onclick="goToDatasetPage(${p})">${p}</button>`;
        }

        // Next & Last
        const isLast = currentDatasetPage === totalPages;
        btnsHTML += `<button type="button" class="quick-question" style="padding:6px 12px;font-size:12px;border:1px solid var(--border-color);" onclick="goToDatasetPage(${currentDatasetPage + 1})" ${isLast ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}>Sau <i class="fa-solid fa-chevron-right"></i></button>`;
        btnsHTML += `<button type="button" class="quick-question" style="padding:6px 12px;font-size:12px;border:1px solid var(--border-color);" onclick="goToDatasetPage(${totalPages})" ${isLast ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}>Cuối <i class="fa-solid fa-angles-right"></i></button>`;

        controls.innerHTML = btnsHTML;
    }
}

// Global Customer Modal Detail Functions
// Helper function: Generate Explainable AI (XAI) risk reasoning
function getCustomerRiskExplanation(customer) {
    const drivers = [];
    const cluster = customer.cluster;
    
    // 1. Phân tích Mục đích sử dụng
    if (customer.usage === 'Kinh doanh') {
        drivers.push({
            icon: 'fa-solid fa-briefcase',
            color: '#dc2626',
            bg: 'rgba(220, 38, 38, 0.08)',
            border: 'rgba(220, 38, 38, 0.25)',
            tag: 'Xe chạy Kinh doanh (Dịch vụ / Taxi / Grab)',
            desc: 'Cường độ hoạt động liên tục trong ngày làm tăng xác suất va chạm và hao mòn gấp 2.5 – 3 lần xe gia đình.'
        });
    } else if (customer.usage === 'Chở hàng') {
        drivers.push({
            icon: 'fa-solid fa-truck-ramp-box',
            color: '#dc2626',
            bg: 'rgba(220, 38, 38, 0.08)',
            border: 'rgba(220, 38, 38, 0.25)',
            tag: 'Vận chuyển hàng hóa thương mại',
            desc: 'Tải trọng nặng và cự ly hoạt động rộng làm gia tăng đáng kể nguy cơ sự cố kỹ thuật và va quẹt nặng.'
        });
    }

    // 2. Lịch sử bồi thường & tổn thất
    const claims = customer.claims || 0;
    const claimAmt = customer.claimAmt || 0;
    if (claims >= 2 || claimAmt >= 15) {
        drivers.push({
            icon: 'fa-solid fa-file-invoice-dollar',
            color: '#dc2626',
            bg: 'rgba(220, 38, 38, 0.08)',
            border: 'rgba(220, 38, 38, 0.25)',
            tag: `Tần suất tổn thất cao (${claims} lần, ${claimAmt}M VNĐ)`,
            desc: 'Tần suất và chi phí bồi thường trong 3 năm qua vượt ngưỡng bình quân, tác động mạnh vào điểm phạt rủi ro.'
        });
    } else if (claims === 1 || claimAmt > 4) {
        drivers.push({
            icon: 'fa-solid fa-triangle-exclamation',
            color: '#d97706',
            bg: 'rgba(217, 119, 6, 0.08)',
            border: 'rgba(217, 119, 6, 0.25)',
            tag: `Đã phát sinh bồi thường (${claims} lần, ${claimAmt}M VNĐ)`,
            desc: 'Đã từng có yêu cầu bồi thường trong quá khứ, làm giảm hệ số an toàn (No-Claim Discount).'
        });
    } else if (claims === 0 && (cluster === 0)) {
        drivers.push({
            icon: 'fa-solid fa-shield-halved',
            color: '#059669',
            bg: 'rgba(5, 150, 105, 0.08)',
            border: 'rgba(5, 150, 105, 0.25)',
            tag: 'Lịch sử lái xe sạch (0 vụ bồi thường)',
            desc: 'Không phát sinh bất kỳ yêu cầu bồi thường nào trong 3 năm qua, đủ điều kiện hưởng chiết khấu NCD.'
        });
    }

    // 3. Quãng đường di chuyển hàng năm
    const km = customer.km || 0;
    if (km >= 25000) {
        drivers.push({
            icon: 'fa-solid fa-gauge-high',
            color: '#dc2626',
            bg: 'rgba(220, 38, 38, 0.08)',
            border: 'rgba(220, 38, 38, 0.25)',
            tag: `Quãng đường di chuyển rất lớn (${km.toLocaleString()} km/năm)`,
            desc: 'Mức độ tiếp xúc rủi ro trên đường (Risk Exposure) vượt xa mức bình quân 12,000 km/năm.'
        });
    } else if (km >= 12000 && (cluster === 2 || cluster === 3)) {
        drivers.push({
            icon: 'fa-solid fa-route',
            color: '#d97706',
            bg: 'rgba(217, 119, 6, 0.08)',
            border: 'rgba(217, 119, 6, 0.25)',
            tag: `Cường độ lưu thông cao (${km.toLocaleString()} km/năm)`,
            desc: 'Lưu thông thường xuyên trên đường, gia tăng nguy cơ rủi ro va chạm tích lũy.'
        });
    }

    // 4. Đặc điểm người lái & kinh nghiệm
    const dage = customer.dage || 30;
    const exp = customer.exp || 5;
    if (dage < 26 || exp < 3) {
        drivers.push({
            icon: 'fa-solid fa-user-clock',
            color: '#d97706',
            bg: 'rgba(217, 119, 6, 0.08)',
            border: 'rgba(217, 119, 6, 0.25)',
            tag: `Người lái trẻ / Ít kinh nghiệm (${dage} tuổi, ${exp} năm KN)`,
            desc: 'Thống kê bảo hiểm chỉ ra nhóm tài xế trẻ có xác suất phán đoán sai tình huống khẩn cấp cao hơn.'
        });
    } else if (exp >= 15 && (cluster === 0)) {
        drivers.push({
            icon: 'fa-solid fa-user-check',
            color: '#059669',
            bg: 'rgba(5, 150, 105, 0.08)',
            border: 'rgba(5, 150, 105, 0.25)',
            tag: `Tài xế kỳ cựu (${exp} năm kinh nghiệm)`,
            desc: 'Kỹ năng làm chủ tay lái và phòng ngừa va chạm tốt, giúp duy trì hệ số an toàn cao.'
        });
    }

    // 5. Loại phương tiện & Tuổi xe
    const vage = customer.vage || 0;
    const vtype = customer.type || customer.vtype || '';
    if (vage >= 8) {
        drivers.push({
            icon: 'fa-solid fa-car-burst',
            color: '#d97706',
            bg: 'rgba(217, 119, 6, 0.08)',
            border: 'rgba(217, 119, 6, 0.25)',
            tag: `Tuổi xe cao (${vage} năm tuổi)`,
            desc: 'Lão hóa hệ thống cơ khí và linh kiện, tỷ lệ gặp sự cố hỏng hóc và chi phí phụ tùng thay thế cao.'
        });
    }
    if ((vtype === 'Xe tải' || vtype === 'Xe tải nhỏ') && (cluster === 2 || cluster === 3)) {
        drivers.push({
            icon: 'fa-solid fa-truck',
            color: '#dc2626',
            bg: 'rgba(220, 38, 38, 0.08)',
            border: 'rgba(220, 38, 38, 0.25)',
            tag: `Phương tiện phân khúc ${vtype}`,
            desc: 'Tỷ lệ tổn thất thân vỏ và chi phí cứu hộ trung bình cao hơn đáng kể so với xe du lịch.'
        });
    }

    // 6. Khu vực & Camera hành trình
    if (customer.region === 'Nội thành' && (cluster === 2 || cluster === 3)) {
        drivers.push({
            icon: 'fa-solid fa-city',
            color: '#d97706',
            bg: 'rgba(217, 119, 6, 0.08)',
            border: 'rgba(217, 119, 6, 0.25)',
            tag: 'Khu vực hoạt động Nội thành',
            desc: 'Mật độ giao thông đông đúc, nguy cơ va quẹt và ùn tắc giờ cao điểm rất lớn.'
        });
    }
    if (customer.dashcam === 0 && (cluster === 2 || cluster === 3)) {
        drivers.push({
            icon: 'fa-solid fa-video-slash',
            color: '#64748b',
            bg: 'rgba(100, 116, 139, 0.08)',
            border: 'rgba(100, 116, 139, 0.25)',
            tag: 'Chưa gắn Camera hành trình',
            desc: 'Thiếu dữ liệu Telematics hình ảnh khách quan, không được hưởng ưu đãi giảm phí lái xe an toàn.'
        });
    }

    // Tổng hợp kết luận & Khuyến nghị
    let summaryText = '';
    let recommendation = '';

    const isVeryHigh = (cluster === 3);
    const isHigh = (cluster === 2);
    const isMed = (cluster === 1);
    const isLow = (cluster === 0);

    if (isVeryHigh) {
        summaryText = `Hồ sơ khách hàng có tổng điểm rủi ro thuộc nhóm cao nhất danh mục do kết hợp nhiều yếu tố rủi ro trọng yếu (mục đích kinh doanh/chở hàng, quãng đường lớn hoặc lịch sử tổn thất). Thuật toán K-Means & mô hình Định phí Actuarial xếp khách hàng vào <strong>Cụm 3 – Rủi ro Rất cao (Loss Ratio cụm 78,0%)</strong> để phản ánh đúng tổn thất kỳ vọng và bảo toàn tỷ lệ an toàn vốn của doanh nghiệp.`;
        recommendation = `Theo đáp án Bài toán 1: tăng phí 25–35%, bắt buộc camera hành trình, áp mức miễn thường cao (khoảng 5.000.000 VNĐ/vụ theo giáo án) và cân nhắc định phí theo hành vi (UBI/PAYD).`;
    } else if (isHigh) {
        summaryText = `Khách hàng có các chỉ số rủi ro vượt mức bình quân ngành (cường độ di chuyển đáng kể hoặc xe cũ, người lái mới). Mô hình xếp vào <strong>Cụm 2 – Rủi ro Trung bình cao (Loss Ratio cụm 24,8%)</strong>.`;
        recommendation = `Theo đáp án Bài toán 1: giữ biểu phí chuẩn, khuyến khích lắp camera hành trình và duy trì mức khấu trừ tự nguyện 1.000.000 VNĐ.`;
    } else if (isMed) {
        summaryText = `Hồ sơ rủi ro nằm trong phạm vi chuẩn mực trung bình ngành (xe gia đình/cá nhân, tần suất đi lại và lịch sử bồi thường ở mức vừa phải). Mô hình xếp vào <strong>Cụm 1 – Rủi ro Trung bình thấp (Loss Ratio cụm 13,4%)</strong>.`;
        recommendation = `Theo đáp án Bài toán 1: cụm này đang bị thu phí cao so với tổn thất, có thể giảm 15–20% để giữ khách, kết hợp tư vấn gói mở rộng (ngập nước, mất cắp).`;
    } else {
        summaryText = `Hồ sơ khách hàng đạt điểm an toàn tối ưu (kinh nghiệm lái xe tốt, xe gia đình đi ít km, không có lịch sử bồi thường). Thuật toán xếp vào <strong>Cụm 0 – Rủi ro Thấp (Loss Ratio cụm 23,8%)</strong>.`;
        recommendation = `Theo giáo án Bài toán 1: duy trì biểu phí thấp, ưu đãi gia hạn hoặc gói combo, cấp thẻ thành viên VIP và duy trì quy trình giải quyết bồi thường nhanh (Fast-track Claims 15 phút).`;
    }

    return {
        drivers: drivers.slice(0, 4),
        summaryText: summaryText,
        recommendation: recommendation
    };
}

// Lightweight Toast Notification System
window.showToast = function(msg, type = 'info') {
    let toastContainer = document.getElementById("app-toast-container");
    if (!toastContainer) {
        toastContainer = document.createElement("div");
        toastContainer.id = "app-toast-container";
        toastContainer.style.cssText = "position:fixed; bottom:24px; right:24px; z-index:9999999; display:flex; flex-direction:column; gap:10px; pointer-events:none;";
        document.body.appendChild(toastContainer);
    }
    const item = document.createElement("div");
    const iconClass = type === 'error' ? 'fa-circle-exclamation text-danger' : (type === 'warning' ? 'fa-triangle-exclamation text-warning' : 'fa-circle-check text-primary');
    item.style.cssText = "background:#1e293b; color:#ffffff; padding:12px 18px; border-radius:10px; font-size:13px; font-weight:600; box-shadow:0 10px 25px rgba(0,0,0,0.35); border-left:4px solid #2563eb; display:flex; align-items:center; gap:10px; pointer-events:auto; animation:modalFadeIn 0.2s ease;";
    item.innerHTML = `<i class="fa-solid ${iconClass}" style="font-size:16px;"></i> <span>${msg}</span>`;
    toastContainer.appendChild(item);
    setTimeout(() => {
        item.style.opacity = '0';
        item.style.transition = 'opacity 0.3s ease';
        setTimeout(() => item.remove(), 300);
    }, 3000);
};

// Helper: Clear Loaded Customer mode
window.clearLoadedCustomer = function() {
    currentLoadedCustomerId = null;
    const bannerContainer = document.getElementById("loaded-customer-banner-container");
    if (bannerContainer) bannerContainer.innerHTML = "";
    if (typeof calculatePremium === 'function') {
        calculatePremium();
    }
    showToast("Đã chuyển sang chế độ Định phí Tự do!");
};

// Helper: Load Customer data into Tab 1 Pricing Calculator
window.loadCustomerToCalculator = function(id) {
    const list = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
        ? clusteredDataset
        : (typeof sampleRecords !== 'undefined' ? sampleRecords : []);
    const customer = list.find(c => String(c.id) === String(id));
    if (!customer) return;

    currentLoadedCustomerId = customer.id;

    // Switch to Tab 1 (Calculator)
    if (typeof switchTab === 'function') {
        const calcTabBtn = document.querySelector('a[data-tab="tab-calculator"]') || document.querySelector('.nav-btn[data-tab="tab-calculator"]');
        switchTab('tab-calculator', calcTabBtn);
    }

    // Populate form fields
    const vtypeEl = document.getElementById('input-vtype');
    const brandEl = document.getElementById('input-brand');
    const valEl = document.getElementById('input-value');
    const valNumEl = document.getElementById('input-value-number');
    const valBadgeEl = document.getElementById('val-badge');
    const engineEl = document.getElementById('input-engine');
    const vageEl = document.getElementById('input-vage');
    const dageEl = document.getElementById('input-dage');
    const expEl = document.getElementById('input-exp');
    const usageEl = document.getElementById('input-usage');
    const kmEl = document.getElementById('input-km');
    const regionEl = document.getElementById('input-region');
    const claimsEl = document.getElementById('input-claims');
    const claimAmtEl = document.getElementById('input-claim-amt');
    const dashcamEl = document.getElementById('input-dashcam');
    const historyEl = document.getElementById('input-history');

    if (vtypeEl && (customer.type || customer.vtype)) vtypeEl.value = customer.type || customer.vtype;
    if (brandEl && customer.brand) brandEl.value = customer.brand;
    
    const val = customer.val || 500;
    if (valEl) valEl.value = val;
    if (valNumEl) valNumEl.value = val;
    if (valBadgeEl) valBadgeEl.textContent = formatVnVehicleValue ? formatVnVehicleValue(val) : `${val} Triệu VNĐ`;

    if (engineEl && customer.cc) engineEl.value = customer.cc;
    if (vageEl && typeof customer.vage !== 'undefined') vageEl.value = customer.vage;
    if (dageEl && customer.dage) dageEl.value = customer.dage;
    if (expEl && typeof customer.exp !== 'undefined') expEl.value = customer.exp;
    if (usageEl && customer.usage) usageEl.value = customer.usage;
    if (kmEl && customer.km) kmEl.value = customer.km;
    if (regionEl && customer.region) regionEl.value = customer.region;
    if (claimsEl && typeof customer.claims !== 'undefined') claimsEl.value = customer.claims;
    if (claimAmtEl && typeof customer.claimAmt !== 'undefined') claimAmtEl.value = customer.claimAmt;
    if (dashcamEl) dashcamEl.checked = typeof customer.dashcam !== 'undefined' ? !!customer.dashcam : true;
    if (historyEl) historyEl.checked = typeof customer.history !== 'undefined' ? !!customer.history : ((customer.claims || 0) === 0);

    // Trigger calculation
    if (typeof calculatePremium === 'function') {
        calculatePremium();
    }

    // Close modal
    closeCustomerModal();

    const premStr = typeof customer.prem === 'number' ? `${customer.prem.toFixed(2)}M VNĐ` : '10.00M VNĐ';
    showToast(`Đã nạp hồ sơ KH #${customer.id} (Phí gốc: ${premStr}) vào Form định phí thành công!`);

    // Scroll smoothly to calculator form
    setTimeout(() => {
        const target = document.getElementById('pricing-form') || document.getElementById('tab-calculator');
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, 150);
};

// Helper: Ask AI Chatbot about this customer
window.askAIChatbotAboutCustomer = function(id) {
    const list = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
        ? clusteredDataset
        : (typeof sampleRecords !== 'undefined' ? sampleRecords : []);
    const customer = list.find(c => String(c.id) === String(id));
    if (!customer) return;

    if (typeof switchTab === 'function') {
        const chatTabBtn = document.querySelector('a[data-tab="tab-chatbot"]') || document.querySelector('.nav-btn[data-tab="tab-chatbot"]');
        switchTab('tab-chatbot', chatTabBtn);
    }

    closeCustomerModal();

    const clusterLabel = customer.tier || getClusterTierLabel(customer.cluster, customer);
    const prompt = `Phân tích chuyên sâu hồ sơ #${customer.id} (${customer.name || 'Khách hàng'}): Xe ${customer.type || customer.vtype || 'Sedan'} (${customer.brand || 'Kia'}), giá trị ${customer.val || 400}M, mục đích ${customer.usage || 'Kinh doanh'}, chạy ${(customer.km || 15000).toLocaleString()} km/năm, lịch sử bồi thường ${customer.claims || 0} lần (${customer.claimAmt || 0}M VNĐ). Thuật toán đã xếp vào nhóm "${clusterLabel}". Hãy giải thích nguyên nhân và đề xuất mức phí hoặc điều khoản bảo hiểm phù hợp!`;

    const chatInput = document.getElementById('chat-input');
    if (chatInput) {
        chatInput.value = prompt;
    }

    setTimeout(() => {
        if (typeof sendChatMessage === 'function') {
            sendChatMessage();
        } else if (typeof handleSendMessage === 'function') {
            handleSendMessage();
        }
    }, 250);
};

// Form Helper Functions
window.resetPricingForm = function() {
    const vtype = document.getElementById("input-vtype");
    const brand = document.getElementById("input-brand");
    const valRange = document.getElementById("input-value");
    const valNum = document.getElementById("input-value-number");
    const valBadge = document.getElementById("val-badge");
    const engine = document.getElementById("input-engine");
    const vage = document.getElementById("input-vage");
    const dage = document.getElementById("input-dage");
    const exp = document.getElementById("input-exp");
    const usage = document.getElementById("input-usage");
    const km = document.getElementById("input-km");
    const region = document.getElementById("input-region");
    const claims = document.getElementById("input-claims");
    const claimAmt = document.getElementById("input-claim-amt");
    const dashcam = document.getElementById("input-dashcam");
    const history = document.getElementById("input-history");

    if (vtype) vtype.value = "Sedan";
    if (brand) brand.value = "Toyota";
    if (valRange) valRange.value = 650;
    if (valNum) valNum.value = 650;
    if (valBadge) valBadge.textContent = "650 Triệu VNĐ";
    if (engine) engine.value = 1800;
    if (vage) vage.value = 3;
    if (dage) dage.value = 35;
    if (exp) exp.value = 12;
    if (usage) usage.value = "Cá nhân";
    if (km) km.value = 15000;
    if (region) region.value = "Đô thị";
    if (claims) claims.value = 1;
    if (claimAmt) claimAmt.value = 8.5;
    if (dashcam) dashcam.checked = true;
    if (history) history.checked = true;

    if (typeof calculatePremium === 'function') {
        calculatePremium();
    }
    showToast("Đã đặt lại thông số form định phí về giá trị chuẩn!");
};

window.exportQuotation = function() {
    window.print();
};

window.askAIAboutCurrentCalculation = function() {
    const vtype = document.getElementById("input-vtype")?.value || "Sedan";
    const val = document.getElementById("input-value")?.value || "650";
    const usage = document.getElementById("input-usage")?.value || "Cá nhân";
    const km = document.getElementById("input-km")?.value || "15000";
    const claims = document.getElementById("input-claims")?.value || "1";
    const finalPrem = document.getElementById("res-final-premium")?.textContent?.trim() || "10.85M";
    const clusterName = (document.getElementById("res-cluster-name")?.textContent?.trim() || "Rủi ro Trung bình thấp").replace(/^\S+\s/, "");

    const prompt = `Đánh giá mức định phí và rủi ro cho xe ${vtype}, định giá ${val} Triệu VNĐ, mục đích ${usage}, di chuyển ${km} km/năm, có ${claims} lần bồi thường. Kết quả tính phí AI là ${finalPrem} (${clusterName}). Mức phí này đã tối ưu chưa và cần áp dụng thêm điều khoản nào?`;

    if (typeof switchTab === 'function') {
        const chatTabBtn = document.querySelector('a[data-tab="tab-chatbot"]');
        switchTab('tab-chatbot', chatTabBtn);
    }
    const input = document.getElementById("chat-input");
    if (input) {
        input.value = prompt;
    }
    setTimeout(() => {
        if (typeof sendChatMessage === 'function') {
            sendChatMessage();
        }
    }, 250);
};

// Printable Profile Viewer
window.printCustomerProfile = function(id) {
    const list = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
        ? clusteredDataset
        : (typeof sampleRecords !== 'undefined' ? sampleRecords : []);
    const c = list.find(item => String(item.id) === String(id));
    if (!c) {
        window.print();
        return;
    }
    const clusterName = c.tier || getClusterTierLabel(c.cluster, c);
    const xai = getCustomerRiskExplanation(c);
    
    const printWin = window.open('', '_blank', 'width=850,height=900');
    if (!printWin) {
        window.print();
        return;
    }
    printWin.document.write(`
        <!DOCTYPE html>
        <html lang="vi">
        <head>
            <meta charset="UTF-8">
            <title>Hồ Sơ Định Phí Bảo Hiểm #${c.id} - ${c.name || 'Khách hàng'}</title>
            <style>
                body { font-family: 'Segoe UI', Arial, sans-serif; padding: 28px; color: #1e293b; line-height: 1.6; max-width: 800px; margin: 0 auto; }
                .header { border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
                .title { font-size: 20px; font-weight: 800; color: #1e293b; margin: 0; }
                .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; }
                .item { background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 8px; font-size: 13px; }
                .badge { display: inline-block; padding: 4px 12px; border-radius: 12px; font-weight: 700; font-size: 12px; background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; }
                .box { border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px; margin-bottom: 16px; background: #f8fafc; }
                .rec { border-left: 4px solid #2563eb; background: #eff6ff; padding: 10px 14px; font-size: 12.5px; border-radius: 0 8px 8px 0; margin-top: 10px; }
                .btn-print { padding: 10px 24px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 14px; }
                @media print { .no-print { display: none; } }
            </style>
        </head>
        <body>
            <div class="header">
                <div>
                    <h1 class="title">AUTOINSURE — HỒ SƠ ĐỊNH PHÍ RỦI RO XE CƠ GIỚI</h1>
                    <p style="margin:4px 0 0 0; font-size:12px; color:#64748b;">Mã Hợp Đồng: POL-2026-${String(c.id).padStart(4, '0')} | Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}</p>
                </div>
                <div>
                    <span class="badge">${clusterName}</span>
                </div>
            </div>
            
            <div class="grid">
                <div class="item"><strong>Khách hàng:</strong> ${c.name || 'Khách hàng #' + c.id}</div>
                <div class="item"><strong>Phương tiện:</strong> ${c.type || c.vtype || 'Sedan'} (${c.brand || 'Khác'})</div>
                <div class="item"><strong>Giá trị định giá:</strong> ${c.val || 500} Triệu VNĐ</div>
                <div class="item"><strong>Động cơ & Tuổi xe:</strong> ${c.cc || 1800} cc | ${c.vage || 3} năm</div>
                <div class="item"><strong>Mục đích sử dụng:</strong> ${c.usage || 'Cá nhân'}</div>
                <div class="item"><strong>Số Km/năm:</strong> ${(c.km || 10000).toLocaleString()} km</div>
                <div class="item"><strong>Lịch sử bồi thường:</strong> ${c.claims || 0} lần (${c.claimAmt || 0}M VNĐ)</div>
                <div class="item"><strong>Bảo phí dự phóng AI:</strong> <strong style="color:#2563eb;">${typeof c.prem === 'number' ? c.prem.toFixed(2) : (c.premium || '10.00')} Triệu VNĐ/năm</strong></div>
            </div>

            <div class="box">
                <h3 style="margin-top:0; font-size:14px; color:#1e293b;">Giải Thích Phân Cụm Rủi Ro (Explainable AI)</h3>
                <p style="font-size:13px; color:#334155; margin-bottom: 10px;">${xai.summaryText}</p>
                <div class="rec">
                    <strong>Khuyến nghị chính sách InsurTech:</strong> ${xai.recommendation}
                </div>
            </div>

            <div class="no-print" style="margin-top: 24px; text-align: center;">
                <button class="btn-print" onclick="window.print()">In Hồ Sơ Ngay</button>
            </div>
        </body>
        </html>
    `);
    printWin.document.close();
};

// Global Customer Modal Detail Functions
window.openCustomerModal = function(id) {
    const list = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
        ? clusteredDataset
        : (typeof sampleRecords !== 'undefined' ? sampleRecords : []);
    const customer = list.find(c => String(c.id) === String(id));
    if (!customer) return;

    let modal = document.getElementById("customer-detail-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "customer-detail-modal";
        modal.className = "customer-modal-overlay";
        modal.onclick = function(e) {
            if (e.target === modal) closeCustomerModal();
        };
        document.body.appendChild(modal);
    } else {
        modal.className = "customer-modal-overlay";
    }

    const riskBadge = customer.class || (CLUSTER_UI[customer.cluster] || CLUSTER_UI[1]).badge;
    const clusterName = customer.tier || getClusterTierLabel(customer.cluster, customer);
    const riskScore = [25, 45, 68, 91][customer.cluster] ?? 45;
    const premVal = typeof customer.prem === 'number' ? customer.prem.toFixed(2) : (customer.premium || '10.00');

    // Generate AI explanation
    const xai = getCustomerRiskExplanation(customer);
    const driversHtml = xai.drivers.map(d => `
        <div style="display:flex; align-items:flex-start; gap:10px; background:${d.bg}; border:1px solid ${d.border}; padding:10px 13px; border-radius:8px;">
            <i class="${d.icon}" style="color:${d.color}; font-size:14px; margin-top:3px; flex-shrink:0;"></i>
            <div>
                <strong style="color:${d.color}; font-size:12.5px; display:block; margin-bottom:2px;">${d.tag}</strong>
                <span style="font-size:12px; color:var(--text-secondary); line-height:1.45;">${d.desc}</span>
            </div>
        </div>
    `).join('');

    modal.innerHTML = `
        <div class="customer-modal-dialog" onclick="event.stopPropagation()">
            
            <!-- Fixed Header -->
            <div class="customer-modal-header">
                <div>
                    <h3 style="margin:0; font-size:17px; font-weight:800; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
                        <i class="fa-solid fa-address-card text-primary"></i> Hồ Sơ KH #${customer.id} – ${customer.name || 'Khách hàng'}
                    </h3>
                    <span style="font-size:12px; color:var(--text-muted);">Mã HĐ: POL-2026-${String(customer.id).padStart(4, '0')}</span>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                    <span class="badge ${riskBadge}" style="font-size:12px; font-weight:700; padding:5px 12px; border-radius:14px;">${clusterName}</span>
                    <button type="button" class="customer-modal-close-btn" aria-label="Đóng" onclick="closeCustomerModal()" title="Đóng cửa sổ (ESC)">&times;</button>
                </div>
            </div>

            <!-- Scrollable Body (Guaranteed to shrink and scroll nicely) -->
            <div class="customer-modal-body">
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; font-size:12.5px;">
                    <div style="background:var(--bg-card-subtle); padding:9px 12px; border-radius:8px; border:1px solid var(--border-color);">
                        <strong style="color:var(--text-muted); font-size:11px; display:block;">LOẠI PHƯƠNG TIỆN:</strong>
                        <span style="font-weight:700;">${customer.type || customer.vtype || 'Sedan'} (${customer.brand || 'Khác'})</span>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:9px 12px; border-radius:8px; border:1px solid var(--border-color);">
                        <strong style="color:var(--text-muted); font-size:11px; display:block;">GIÁ TRỊ ĐỊNH GIÁ:</strong>
                        <span style="font-weight:700; color:var(--primary-blue);">${customer.val || 500}M VNĐ</span>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:9px 12px; border-radius:8px; border:1px solid var(--border-color);">
                        <strong style="color:var(--text-muted); font-size:11px; display:block;">ĐỘNG CƠ & TUỔI XE:</strong>
                        <span style="font-weight:600;">${customer.cc || 1800} cc | ${customer.vage || 3} năm tuổi</span>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:9px 12px; border-radius:8px; border:1px solid var(--border-color);">
                        <strong style="color:var(--text-muted); font-size:11px; display:block;">TẦN SUẤT DI CHUYỂN:</strong>
                        <span style="font-weight:600;">${(customer.km || 10000).toLocaleString()} km/năm</span>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:9px 12px; border-radius:8px; border:1px solid var(--border-color);">
                        <strong style="color:var(--text-muted); font-size:11px; display:block;">MỤC ĐÍCH SỬ DỤNG:</strong>
                        <span style="font-weight:700; color:${customer.usage === 'Kinh doanh' || customer.usage === 'Chở hàng' ? 'var(--risk-vhigh)' : 'var(--text-primary)'};">${customer.usage || 'Cá nhân'}</span>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:9px 12px; border-radius:8px; border:1px solid var(--border-color);">
                        <strong style="color:var(--text-muted); font-size:11px; display:block;">LỊCH SỬ BỒI THƯỜNG:</strong>
                        <span style="font-weight:700; color:${(customer.claims || 0) > 1 ? 'var(--risk-high)' : 'var(--text-primary)'};">${customer.claims || 0} lần (${customer.claimAmt || 0}M VNĐ)</span>
                    </div>
                </div>

                <div style="background:var(--bg-card-subtle); padding:12px 14px; border-radius:10px; border:1px solid var(--border-color);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                        <span style="font-size:12px; font-weight:700; color:var(--text-muted);"><i class="fa-solid fa-shield-halved text-primary"></i> InsurTech Risk Rating (Dự phóng Phí AI)</span>
                        <strong style="color:var(--primary-blue); font-size:15px;">${premVal} Triệu VNĐ/năm</strong>
                    </div>
                    <div class="risk-score-track" style="height:8px;">
                        <div class="risk-score-fill" style="width:${riskScore}%;"></div>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:11px; margin-top:4px; color:var(--text-muted);">
                        <span>Low Risk</span>
                        <span>Medium</span>
                        <span>High Risk</span>
                        <span>Critical</span>
                    </div>
                </div>

                <!-- Khung Giải Thích Thuật Toán AI (Explainable AI - XAI) -->
                <div style="background:var(--bg-card-subtle); padding:14px; border-radius:12px; border:1px solid var(--border-color);">
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px; font-weight:800; font-size:13px; color:var(--text-primary);">
                        <i class="fa-solid fa-brain" style="color:var(--primary-blue);"></i> 
                        <span>Vì Sao Khách Hàng Được Xếp Vào Cụm Này? (Explainable AI)</span>
                    </div>
                    <p style="font-size:12.5px; line-height:1.55; color:var(--text-secondary); margin:0 0 10px 0;">
                        ${xai.summaryText}
                    </p>
                    <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:10px;">
                        ${driversHtml}
                    </div>
                    <div style="padding:9px 12px; border-radius:8px; background:rgba(37, 99, 235, 0.08); border:1px dashed rgba(37, 99, 235, 0.35); font-size:12px; color:var(--text-secondary); line-height:1.45;">
                        <strong style="color:var(--primary-blue);"><i class="fa-solid fa-lightbulb"></i> Khuyến nghị chính sách InsurTech:</strong> ${xai.recommendation}
                    </div>
                </div>
            </div>

            <!-- Fixed Footer Toolbar with 4 Complete Action Buttons (Always Visible!) -->
            <div class="customer-modal-footer">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn-action-primary" onclick="loadCustomerToCalculator('${customer.id}')" title="Nạp toàn bộ thông số vào Tab 1 để tính phí trực tiếp">
                        <i class="fa-solid fa-sliders"></i> Nạp Vào Form Định Phí
                    </button>
                    <button type="button" class="btn-action-secondary" onclick="askAIChatbotAboutCustomer('${customer.id}')" title="Hỏi trợ lý AI phân tích hồ sơ này">
                        <i class="fa-solid fa-comment-dots" style="color:var(--primary-blue);"></i> Hỏi AI Phân Tích
                    </button>
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn-action-secondary" onclick="printCustomerProfile('${customer.id}')" title="In hoặc lưu hồ sơ dạng PDF">
                        <i class="fa-solid fa-print"></i> In Hồ Sơ
                    </button>
                    <button type="button" class="btn-action-outline" onclick="closeCustomerModal()" title="Đóng cửa sổ">
                        <i class="fa-solid fa-xmark"></i> Đóng
                    </button>
                </div>
            </div>

        </div>
    `;

    modal.classList.add("active");
    document.body.style.overflow = "hidden";
};

window.closeCustomerModal = function() {
    const modal = document.getElementById("customer-detail-modal");
    if (modal) {
        modal.classList.remove("active");
        document.body.style.overflow = "";
    }
};

// Top-level Global Chatbot Engine Functions
window.appendChatMessage = function(text, sender) {
    const chatWindow = document.getElementById("chat-window");
    if (!chatWindow) return;

    const message = document.createElement("div");
    message.className = `chat-message ${sender}`;

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.innerHTML = text;

    message.appendChild(bubble);
    chatWindow.appendChild(message);
    
    // Auto-scroll to latest message
    chatWindow.scrollTop = chatWindow.scrollHeight;
    setTimeout(function() {
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }, 100);
};

// Helper: Auto pre-fill claim ticket from customer profile
window.fillClaimTicketForCustomer = function(id) {
    const list = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
        ? clusteredDataset
        : (typeof sampleRecords !== 'undefined' ? sampleRecords : []);
    const customer = list.find(c => String(c.id) === String(id)) || {};

    if (typeof switchTab === 'function') {
        const ticketTabBtn = document.querySelector('a[data-tab="tab-ticket"]') || document.querySelector('.nav-btn[data-tab="tab-ticket"]');
        switchTab('tab-ticket', ticketTabBtn);
    }

    const nameEl = document.getElementById('ticket-name');
    const policyEl = document.getElementById('ticket-policy');
    const phoneEl = document.getElementById('ticket-phone');
    const emailEl = document.getElementById('ticket-email');
    const descEl = document.getElementById('ticket-desc');

    const customerName = customer.name || `Khách hàng #${customer.id || id}`;
    const policyCode = `HD-2026-${String(customer.id || id).replace(/\D/g, '').padStart(4, '0')}`;
    const phoneNum = customer.phone || `0988${String(customer.id || id).replace(/\D/g, '').padStart(6, '1')}`;
    const emailAddr = customer.email || `khachhang.${String(customer.id || id).toLowerCase().replace(/[^a-z0-9]/g, '')}@autoinsure.vn`;
    const vtype = customer.type || customer.vtype || 'Sedan';
    const brand = customer.brand || 'Kia';
    const val = customer.val || 400;
    const usage = customer.usage || 'Kinh doanh';

    if (nameEl) nameEl.value = customerName;
    if (policyEl) policyEl.value = policyCode;
    if (phoneEl) phoneEl.value = phoneNum;
    if (emailEl) emailEl.value = emailAddr;
    if (descEl) {
        descEl.value = `Yêu cầu bồi thường sự cố va chạm xe ${vtype} (${brand} - Định giá ${val}M VNĐ), mục đích ${usage}. Xe bị móp cản và trầy xước thân vỏ do va quẹt khi lưu thông. Đề nghị kích hoạt Smart Contract bảo lãnh thanh toán tại Gara chính hãng đối tác.`;
    }

    setTimeout(() => {
        const target = document.getElementById('ticket-form') || document.getElementById('tab-ticket');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);

    if (typeof showToast === 'function') {
        showToast(`Đã tự động nạp thông tin KH #${customer.id || id} (${customerName}) vào Form bồi thường!`);
    }
};

// Core Generator: Comprehensive Customer Chatbot Report with Rich Claim Details
window.generateCustomerChatbotReport = function(customer, rawPrompt) {
    if (!customer) return "";

    const cId = customer.id || "KH-XXXXX";
    const cName = customer.name || `Khách hàng #${cId}`;
    const cType = customer.type || customer.vtype || "Sedan";
    const cBrand = customer.brand || "Kia";
    const cVal = typeof customer.val === "number" ? customer.val : (parseFloat(customer.vehicleValue) || 450);
    const cUsage = customer.usage || "Kinh doanh";
    const cKm = typeof customer.km === "number" ? customer.km : (parseInt(customer.mileage) || 15000);
    const cRegion = customer.region || "Đô thị";
    const cClaims = typeof customer.claims === "number" ? customer.claims : (customer.claimCount || 0);
    const cClaimAmt = typeof customer.claimAmt === "number" ? customer.claimAmt : (customer.claimAmount || 0);
    const cDage = customer.dage || 32;
    const cExp = customer.exp || 8;
    const cVage = customer.vage || 3;
    const cCluster = customer.cluster;
    const cTier = customer.tier || getClusterTierLabel(cCluster, customer);
    const cPrem = typeof customer.prem === "number" ? customer.prem : (parseFloat(customer.premium) || 10.5);
    const premStr = cPrem.toFixed(2);
    const monthlyPrem = (cPrem / 12 * 1000).toLocaleString('vi-VN', { maximumFractionDigits: 0 });

    const riskBadgeClass = customer.class || (CLUSTER_UI[cCluster] || CLUSTER_UI[1]).badge;
    const riskScore = [25, 45, 70, 92][cCluster] ?? 45;
    const lossRatio = ((cClaimAmt / (cPrem * 3 || 30)) * 100).toFixed(1);

    // XAI Reasoning
    const xai = getCustomerRiskExplanation(customer);
    const driversHtml = (xai.drivers || []).map(d => `
        <div style="display:flex; align-items:flex-start; gap:8px; background:${d.bg}; border:1px solid ${d.border}; padding:7px 10px; border-radius:6px; font-size:12px;">
            <i class="${d.icon}" style="color:${d.color}; font-size:13px; margin-top:2px; flex-shrink:0;"></i>
            <div style="line-height:1.4;">
                <strong style="color:${d.color};">${d.tag}:</strong> <span style="color:var(--text-secondary);">${d.desc}</span>
            </div>
        </div>
    `).join('');

    // Specific Claims Configuration Tailored for this Customer
    const isCommercial = (cUsage === 'Kinh doanh' || cUsage === 'Chở hàng' || cType === 'Xe tải' || cType === 'Xe tải nhỏ');
    const isLuxury = (cVal >= 700 || cBrand === 'Mercedes' || cBrand === 'BMW' || cBrand === 'Audi' || cBrand === 'Lexus');
    const isCleanHistory = (cClaims === 0);

    const deductibleText = isCommercial 
        ? "1,000,000 – 2,000,000 VNĐ / vụ (Khuyến nghị mức khấu trừ tự nguyện giúp giảm 15% - 25% bảo phí năm và tối ưu chi phí vận hành đội xe)."
        : (isLuxury 
            ? "1,000,000 VNĐ / vụ (Mức khấu trừ tiêu chuẩn cho xe phân khúc cao cấp kèm điều khoản Gara chính hãng)."
            : "500,000 VNĐ / vụ (Mức khấu trừ tiêu chuẩn phổ thông, bảo vệ quyền lợi tối đa khi va quẹt nhẹ/sơn dặm thân vỏ).");

    const claimDocChecklist = `
        <div style="margin-top:6px; display:flex; flex-direction:column; gap:6px; font-size:12.5px;">
            <div style="background:var(--bg-card-subtle); border-left:3px solid var(--primary-blue); padding:7px 10px; border-radius:0 6px 6px 0;">
                <strong style="color:var(--primary-blue);"><i class="fa-solid fa-id-card"></i> 1. Giấy tờ xe & Pháp lý (Bắt buộc):</strong>
                <div style="color:var(--text-secondary); margin-top:2px;">Giấy đăng ký xe (Cà vẹt), Giấy phép lái xe hợp lệ của người lái tại thời điểm sự cố, Giấy chứng nhận Đăng kiểm, CCCD/CMND.</div>
            </div>
            <div style="background:var(--bg-card-subtle); border-left:3px solid #059669; padding:7px 10px; border-radius:0 6px 6px 0;">
                <strong style="color:#059669;"><i class="fa-solid fa-camera"></i> 2. Chứng từ hiện trường & Dữ liệu sự cố:</strong>
                <div style="color:var(--text-secondary); margin-top:2px;">
                    ${isCommercial 
                        ? '• <strong>Xe kinh doanh/vận tải:</strong> Trích xuất video Camera hành trình + Lịch trình cuốc xe/Dispatch App (hoặc Lệnh điều xe) + Biên bản bàn giao ca tài xế.'
                        : '• <strong>Xe cá nhân:</strong> Ảnh chụp hiện trường 4 góc toàn cảnh (rõ biển số, làn đường, biển báo) + Ảnh cận cảnh các điểm móp vỡ/trầy xước.'
                    }
                    ${cType === 'Xe tải' || cType === 'Xe tải nhỏ' ? '<br>• <strong>Vận tải hàng hóa:</strong> Vận đơn hàng hóa (Bill of Lading) + Phiếu cân tải trọng (đảm bảo không chở quá tải loại trừ bồi thường).' : ''}
                    <br>• <strong>Va chạm bên thứ ba:</strong> Biên bản hòa giải tự thỏa thuận 2 bên hoặc Biên bản khám nghiệm hiện trường CSGT.
                </div>
            </div>
            <div style="background:var(--bg-card-subtle); border-left:3px solid #d97706; padding:7px 10px; border-radius:0 6px 6px 0;">
                <strong style="color:#d97706;"><i class="fa-solid fa-receipt"></i> 3. Chứng từ tài chính & Quyết toán Gara:</strong>
                <div style="color:var(--text-secondary); margin-top:2px;">Báo giá dự toán phụ tùng chính hãng từ Gara ủy quyền, Biên bản nghiệm thu xuất xưởng và Hóa đơn tài chính VAT (AutoInsure bảo lãnh thanh toán trực tiếp cho Gara).</div>
            </div>
        </div>
    `;

    return `
        <div style="line-height:1.6; font-size:13px;">
            <!-- Header Bar -->
            <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1.5px solid var(--border-color); padding-bottom:8px; margin-bottom:10px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <div style="width:28px; height:28px; border-radius:6px; background:linear-gradient(135deg, #2563eb, #1d4ed8); display:flex; align-items:center; justify-content:center; color:#fff; font-size:13px;">
                        <i class="fa-solid fa-robot"></i>
                    </div>
                    <div>
                        <strong style="font-size:13.5px; color:var(--text-primary);">Báo Cáo Phân Tích & Hồ Sơ Bồi Thường #${cId}</strong>
                        <div style="font-size:11px; color:var(--text-muted);">${cName} • HĐ: POL-2026-${String(cId).replace(/\D/g, '').padStart(4, '0')}</div>
                    </div>
                </div>
                <div>
                    <span class="badge ${riskBadgeClass}" style="font-size:11.5px; font-weight:700; padding:4px 10px; border-radius:12px;">${cTier}</span>
                </div>
            </div>

            <!-- SECTION 1: Tổng quan hồ sơ -->
            <div style="margin-bottom:10px;">
                <div style="font-weight:700; color:var(--primary-blue); font-size:12.5px; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                    <i class="fa-solid fa-clipboard-list"></i> 1. TỔNG QUAN HỒ SƠ & ĐÁNH GIÁ RỦI RO:
                </div>
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:6px; font-size:12px;">
                    <div style="background:var(--bg-card-subtle); padding:6px 10px; border-radius:6px; border:1px solid var(--border-color);">
                        <span style="color:var(--text-muted);">Phương tiện:</span> <strong>${cType} (${cBrand})</strong> • <strong>${cVal}M VNĐ</strong>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:6px 10px; border-radius:6px; border:1px solid var(--border-color);">
                        <span style="color:var(--text-muted);">Vận hành:</span> <strong>${cUsage}</strong> • <strong>${cKm.toLocaleString()} km/năm</strong>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:6px 10px; border-radius:6px; border:1px solid var(--border-color);">
                        <span style="color:var(--text-muted);">Lịch sử tổn thất:</span> <strong>${cClaims} lần (${cClaimAmt}M VNĐ)</strong>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:6px 10px; border-radius:6px; border:1px solid var(--border-color);">
                        <span style="color:var(--text-muted);">Điểm rủi ro AI:</span> <strong style="color:${riskScore > 70 ? '#dc2626' : riskScore > 40 ? '#2563eb' : '#059669'};">${riskScore}/100</strong> (Tỷ lệ bồi thường: ${lossRatio}%)
                    </div>
                </div>
            </div>

            <!-- SECTION 2: Giải thích nguyên nhân phân cụm (Explainable AI) -->
            <div style="margin-bottom:10px;">
                <div style="font-weight:700; color:var(--primary-blue); font-size:12.5px; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                    <i class="fa-solid fa-brain"></i> 2. NGUYÊN NHÂN XẾP CỤM RỦI RO (EXPLAINABLE AI):
                </div>
                <div style="font-size:12.5px; color:var(--text-secondary); margin-bottom:6px; line-height:1.5;">
                    ${xai.summaryText}
                </div>
                <div style="display:flex; flex-direction:column; gap:5px;">
                    ${driversHtml}
                </div>
            </div>

            <!-- SECTION 3: Mục hồ sơ & Quy trình bồi thường chi tiết -->
            <div style="margin-bottom:10px; background:rgba(37, 99, 235, 0.03); border:1px solid rgba(37, 99, 235, 0.2); border-radius:8px; padding:10px 12px;">
                <div style="font-weight:700; color:#1e3a8a; font-size:13px; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                    <i class="fa-solid fa-file-shield" style="color:var(--primary-blue);"></i> 3. HƯỚNG DẪN HỒ SƠ & QUY TRÌNH BỒI THƯỜNG CÁ THỂ HÓA:
                </div>
                
                <!-- Mức miễn thường -->
                <div style="margin-bottom:8px; font-size:12.5px;">
                    <strong style="color:var(--text-primary);"><i class="fa-solid fa-scale-balanced text-primary"></i> Mức miễn thường (Deductible) áp dụng:</strong>
                    <div style="color:var(--text-secondary); margin-top:2px;">${deductibleText}</div>
                </div>

                <!-- Bộ chứng từ -->
                <div style="margin-bottom:8px;">
                    <strong style="color:var(--text-primary); font-size:12.5px;"><i class="fa-solid fa-folder-tree text-primary"></i> Danh mục giấy tờ bồi thường cần thiết:</strong>
                    ${claimDocChecklist}
                </div>

                <!-- Quy trình Smart Contract Fast-track -->
                <div style="background:linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(37, 99, 235, 0.08) 100%); border:1px solid rgba(16, 185, 129, 0.3); border-radius:6px; padding:8px 10px; margin-top:6px; font-size:12px;">
                    <strong style="color:#047857; display:flex; align-items:center; gap:6px;">
                        <i class="fa-solid fa-bolt"></i> Quy Trình Bồi Thường Tự Động Smart Contract Insurtech:
                    </strong>
                    <div style="color:var(--text-secondary); margin-top:3px; line-height:1.45;">
                        • <strong>Bước 1:</strong> Chụp ảnh/video hiện trường gửi lên Mobile App hoặc Ticket System (1 phút).<br>
                        • <strong>Bước 2:</strong> AI Computer Vision tự động bóc tách tổn thất và tính toán chi phí theo barem phụ tùng (30 giây).<br>
                        • <strong>Bước 3:</strong> Smart Contract tự động phê duyệt và phát hành <strong>Lệnh bảo lãnh Gara chính hãng trong 30 GIÂY - 3 PHÚT</strong> (đối với vụ tổn thất dưới 20 triệu VNĐ)!
                    </div>
                </div>
            </div>

            <!-- SECTION 4: Điều khoản bổ sung khuyến nghị -->
            <div style="margin-bottom:10px;">
                <div style="font-weight:700; color:var(--primary-blue); font-size:12.5px; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                    <i class="fa-solid fa-shield-halved"></i> 4. ĐIỀU KHOẢN BẢO HIỂM MỞ RỘNG NÊN THAM GIA:
                </div>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:6px; font-size:12px;">
                    <div style="background:var(--bg-card-subtle); padding:6px 9px; border-radius:6px; border:1px solid var(--border-color);">
                        <strong style="color:#0284c7;"><i class="fa-solid fa-water"></i> Thủy kích & Ngập nước (BS06):</strong>
                        <div style="color:var(--text-muted); font-size:11.5px; margin-top:2px;">Bảo vệ động cơ chết máy do ngập lụt đô thị, khấu trừ 20%.</div>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:6px 9px; border-radius:6px; border:1px solid var(--border-color);">
                        <strong style="color:#2563eb;"><i class="fa-solid fa-wrench"></i> Gara Chính Hãng (BS01, BS04):</strong>
                        <div style="color:var(--text-muted); font-size:11.5px; margin-top:2px;">Thay mới phụ tùng 100% chính hãng không tính khấu hao cũ.</div>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:6px 9px; border-radius:6px; border:1px solid var(--border-color);">
                        <strong style="color:#7c3aed;"><i class="fa-solid fa-shield-cat"></i> Mất Cắp Bộ Phận (BS02):</strong>
                        <div style="color:var(--text-muted); font-size:11.5px; margin-top:2px;">Bồi thường gương, logo, nẹp cửa (tối đa 2 vụ/năm).</div>
                    </div>
                    <div style="background:var(--bg-card-subtle); padding:6px 9px; border-radius:6px; border:1px solid var(--border-color);">
                        <strong style="color:#059669;"><i class="fa-solid fa-users"></i> Tai Nạn Người Ngồi (TN01):</strong>
                        <div style="color:var(--text-muted); font-size:11.5px; margin-top:2px;">Hạn mức 50 - 100 triệu VNĐ/người/vụ cho lái phụ xe & khách.</div>
                    </div>
                </div>
            </div>

            <!-- SECTION 5: Đề xuất định phí & Nút hành động trực tiếp -->
            <div style="background:linear-gradient(135deg, rgba(37, 99, 235, 0.06) 0%, rgba(16, 185, 129, 0.06) 100%); border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; margin-top:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <div>
                        <span style="font-size:12px; color:var(--text-muted);">Bảo phí dự phóng AI:</span>
                        <strong style="font-size:16px; color:var(--primary-blue); margin-left:6px;">${premStr} Triệu VNĐ/năm</strong>
                        <span style="font-size:11.5px; color:var(--text-secondary); margin-left:4px;">(~${monthlyPrem} VNĐ/tháng)</span>
                    </div>
                    <div style="font-size:11.5px; color:#059669; font-weight:600;">
                        <i class="fa-solid fa-circle-check"></i> ${isCleanHistory ? 'Đã kích hoạt chiết khấu NCD Lái xe an toàn' : 'Đã tối ưu theo rủi ro thực tế'}
                    </div>
                </div>

                <!-- Interactive Toolbar Buttons -->
                <div style="display:flex; gap:6px; flex-wrap:wrap; border-top:1px dashed var(--border-color); padding-top:8px; margin-top:4px;">
                    <button type="button" class="btn-action-primary" style="padding:6px 12px; font-size:11.5px; border-radius:6px; cursor:pointer;" onclick="loadCustomerToCalculator('${cId}')" title="Nạp thông số vào Tab 1 để tính phí trực tiếp">
                        <i class="fa-solid fa-sliders"></i> Nạp Vào Form Định Phí
                    </button>
                    <button type="button" class="btn-action-secondary" style="padding:6px 12px; font-size:11.5px; border-radius:6px; cursor:pointer;" onclick="fillClaimTicketForCustomer('${cId}')" title="Tạo ngay yêu cầu bồi thường cho xe này tại Tab 4">
                        <i class="fa-solid fa-clipboard-check" style="color:var(--primary-blue);"></i> Tạo Ticket Bồi Thường
                    </button>
                    <button type="button" class="btn-action-secondary" style="padding:6px 12px; font-size:11.5px; border-radius:6px; cursor:pointer;" onclick="openCustomerModal('${cId}')" title="Mở xem đầy đủ hồ sơ khách hàng">
                        <i class="fa-solid fa-eye"></i> Xem Hồ Sơ Gốc
                    </button>
                </div>
            </div>
        </div>
    `;
};

// Helper: Parse calculation text and render detailed response
window.generateCalculationChatbotReportFromText = function(rawText) {
    const vtypeMatch = rawText.match(/xe\s+([A-Za-z0-9À-ỹ\s]+?),\s*định/i);
    const valMatch = rawText.match(/định giá\s+([\d.]+)\s*Triệu/i);
    const usageMatch = rawText.match(/mục đích\s+([A-Za-z0-9À-ỹ\s]+?),\s*di chuyển/i);
    const kmMatch = rawText.match(/di chuyển\s+([\d,.]+)\s*km/i);
    const claimsMatch = rawText.match(/có\s+(\d+)\s*lần/i);
    const premMatch = rawText.match(/AI là\s+([\d.]+M?)/i);
    const clusterMatch = rawText.match(/\((Rủi ro [A-Za-z0-9À-ỹ\s]+)\)/i);

    const vtype = vtypeMatch ? vtypeMatch[1].trim() : (document.getElementById("input-vtype")?.value || "Sedan");
    const brand = document.getElementById("input-brand")?.value || "Kia";
    const val = valMatch ? parseFloat(valMatch[1]) : (parseFloat(document.getElementById("input-value")?.value) || 650);
    const usage = usageMatch ? usageMatch[1].trim() : (document.getElementById("input-usage")?.value || "Cá nhân");
    const km = kmMatch ? parseInt(kmMatch[1].replace(/[^\d]/g, ''), 10) : (parseInt(document.getElementById("input-km")?.value, 10) || 15000);
    const claims = claimsMatch ? parseInt(claimsMatch[1], 10) : (parseInt(document.getElementById("input-claims")?.value, 10) || 1);
    const premRaw = premMatch ? parseFloat(premMatch[1]) : (parseFloat(document.getElementById("res-final-premium")?.textContent) || 10.85);
    const tierName = clusterMatch ? clusterMatch[1].trim() : (document.getElementById("res-cluster-name")?.textContent?.trim() || "Rủi ro Trung bình thấp");

    const customerObj = {
        id: currentLoadedCustomerId || "CALC-ONLINE",
        name: currentLoadedCustomerId ? `Khách hàng #${currentLoadedCustomerId}` : "Hồ sơ Tính Phí Trực Tuyến",
        type: vtype,
        brand: brand,
        val: val,
        usage: usage,
        km: km,
        claims: claims,
        claimAmt: claims > 0 ? (claims * 4.2) : 0,
        prem: premRaw,
        tier: tierName,
        cluster: Math.max(0, CLUSTER_UI.findIndex(u => tierName.includes(u.name)))
    };

    return window.generateCustomerChatbotReport(customerObj, rawText);
};

window.getChatbotAnswer = function(question) {
    const raw = (question || "").trim();
    const lower = raw.toLowerCase();

    // 0. PRIORITY #1: Customer Profile Analysis or Customer ID query
    const idMatch = raw.match(/#?(KH-LAB-\d{1,4}|KH-\d{1,6}|\b\d{1,4}\b(?=\s*$)|#\d{1,4}\b)/i);
    const isCustomerAnalysisPrompt = lower.includes("phân tích chuyên sâu hồ sơ") || 
                                     lower.includes("phân tích hồ sơ") ||
                                     lower.includes("đánh giá hồ sơ") ||
                                     lower.includes("hồ sơ #kh-") ||
                                     lower.includes("hồ sơ kh-") ||
                                     lower.includes("khách hàng #kh-") ||
                                     lower.includes("khách hàng kh-");
    
    const isCalcAnalysisPrompt = lower.includes("đánh giá mức định phí và rủi ro cho xe") || 
                                 lower.includes("kết quả tính phí ai là");

    if (idMatch || isCustomerAnalysisPrompt) {
        const list = (typeof clusteredDataset !== 'undefined' && Array.isArray(clusteredDataset) && clusteredDataset.length > 0)
            ? clusteredDataset
            : (typeof sampleRecords !== 'undefined' ? sampleRecords : []);
        
        let foundCustomer = null;
        if (idMatch) {
            const rawId = idMatch[1].toUpperCase().replace(/^#/, '');
            const num = (rawId.match(/(\d+)$/) || [])[1] || '';
            const normalizedId = num ? `KH-LAB-${String(parseInt(num, 10)).padStart(4, '0')}` : rawId;
            foundCustomer = list.find(c => String(c.id).toUpperCase() === normalizedId || String(c.id).toUpperCase() === rawId);
        }

        if (!foundCustomer && list.length > 0) {
            const idInText = raw.match(/KH-LAB-\d{4}/i);
            if (idInText) {
                foundCustomer = list.find(c => String(c.id).toUpperCase() === idInText[0].toUpperCase());
            }
        }

        if (foundCustomer) {
            return window.generateCustomerChatbotReport(foundCustomer, raw);
        }
    }

    if (isCalcAnalysisPrompt) {
        return window.generateCalculationChatbotReportFromText(raw);
    }

    // 1. Thủy kích & Ngập nước
    if (lower.includes("thủy kích") || lower.includes("thuy kich") || lower.includes("ngập nước") || lower.includes("ngap nuoc") || lower.includes("chết máy") || lower.includes("chet may") || lower.includes("ngập")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#0284c7;margin:0 0 8px 0;"><i class="fa-solid fa-water"></i> Quyền Lợi Bảo Hiểm Thủy Kích & Ngập Nước:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Quyền lợi bồi thường:</strong> Chi trả toàn bộ chi phí cứu hộ và sửa chữa, thay thế động cơ hư hỏng do ngập nước (lên tới 70-80% giá trị tổn thất).</li>
  <li><strong>Khấu trừ thủy kích:</strong> Mức miễn thường điều khoản thủy kích thông thường là 20% giá trị tổn thất (tối thiểu 3,000,000 VNĐ/vụ).</li>
</ul>
<p style="margin:0;color:#b91c1c;font-weight:600;"><i class="fa-solid fa-triangle-exclamation"></i> QUY TẮC VÀNG: Khi xe bị chết máy trong vùng ngập nước, TUYỆT ĐỐI KHÔNG KHỞI ĐỘNG LẠI XE! Hãy gọi ngay Hotline cứu hộ cứu nạn để tránh bị từ chối bồi thường do lỗi cố ý khởi động lại.</p>
</div>`;
    }

    // 2. Trách nhiệm dân sự (TNDS) Bắt buộc
    if (lower.includes("tnds") || lower.includes("trách nhiệm dân sự") || lower.includes("trach nhiem dan su") || lower.includes("bắt buộc") || lower.includes("bat buoc")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-id-card"></i> Bảo Hiểm Trách Nhiệm Dân Sự (TNDS) Bắt Buộc:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Bắt buộc theo luật:</strong> Mọi xe ô tô, xe máy tham gia giao thông đều bắt buộc phải có Giấy chứng nhận BH TNDS còn hiệu lực.</li>
  <li><strong>Hạn mức bồi thường sức khỏe:</strong> Tối đa <strong>150 triệu VNĐ / 1 người / 1 vụ</strong> đối với thiệt hại về người gây ra cho bên thứ ba.</li>
  <li><strong>Hạn mức bồi thường tài sản:</strong> Tối đa <strong>100 triệu VNĐ / 1 vụ</strong> đối với thiệt hại về tài sản bên thứ ba.</li>
</ul>
<p style="margin:0;color:#2563eb;font-weight:600;">👉 Phí quy định nhà nước: Xe ô tô dưới 6 chỗ chỉ khoảng 437,000 - 480,000 VNĐ/năm.</p>
</div>`;
    }

    // 3. Mức miễn thường (Deductible / Excess)
    if (lower.includes("miễn thường") || lower.includes("mien thuong") || lower.includes("khấu trừ") || lower.includes("khau tru")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-calculator"></i> Mức Miễn Thường (Deductible / Excess) Là Gì?</h4>
<p style="margin-bottom:6px;">Mức miễn thường là số tiền tổn thất mà khách hàng tự chi trả cho mỗi vụ tai nạn trước khi bảo hiểm chi trả phần còn lại.</p>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Miễn thường 500,000 VNĐ/vụ:</strong> Nếu sửa tổn thất 5 triệu ➔ Bạn trả 500k, bảo hiểm trả 4.5 triệu.</li>
  <li><strong>Lợi ích chọn mức miễn thường cao:</strong> Khi chọn mức miễn thường 1-2 triệu/vụ, bạn sẽ được <strong>GIẢM từ 10% đến 25% Phí bảo hiểm hàng năm</strong>!</li>
</ul>
</div>`;
    }

    // 4. Mất cắp bộ phận
    if (lower.includes("mất cắp") || lower.includes("mat cap") || lower.includes("vặt gương") || lower.includes("vat guong") || lower.includes("mất gương") || lower.includes("logo") || lower.includes("gạt nước")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-shield-cat"></i> Điều Khoản Bảo Hiểm Mất Cắp Bộ Phận:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Quyền lợi bảo vệ:</strong> Bồi thường khi xe bị trộm cắp vặt các bộ phận ngoại thất như gương chiếu hậu, gạt nước, logo, bánh xe, nẹp cửa,...</li>
  <li><strong>Giới hạn bồi thường:</strong> Tối đa 2 lần/năm hợp đồng với mức miễn thường 20% (tối thiểu 2,000,000 VNĐ/vụ).</li>
</ul>
<p style="margin:0;color:#059669;font-weight:600;">👉 Thủ tục: Cần có xác nhận báo án của Công an địa phương về vụ việc mất cắp.</p>
</div>`;
    }

    // 5. Xe điện & Pin xe điện (EV)
    if (lower.includes("xe điện") || lower.includes("xe dien") || lower.includes("pin") || lower.includes("vinfast") || lower.includes("trạm sạc") || lower.includes("tram sac")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#059669;margin:0 0 8px 0;"><i class="fa-solid fa-bolt"></i> Bảo Hiểm Xe Điện & Bộ Pin Xe Điện (EV Insurance):</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Bảo vệ trọn gói bộ Pin:</strong> Chi trả sự cố hư hỏng pin do va chạm, ngập nước hoặc chập cháy nổ hệ thống pin High-Voltage.</li>
  <li><strong>Xe điện VinFast / EV:</strong> Áp dụng chính sách đền bù thay Pin mới chính hãng không tính khấu hao trong 3 năm đầu.</li>
  <li><strong>Bảo vệ thiết bị sạc di động:</strong> Hỗ trợ thiệt hại bộ sạc theo xe khi xảy ra sự cố cháy nổ điện nguồn.</li>
</ul>
</div>`;
    }

    // 6. Gara chính hãng & Khấu hao phụ tùng
    if (lower.includes("gara") || lower.includes("chính hãng") || lower.includes("chinh hang") || lower.includes("hãng") || lower.includes("khấu hao") || lower.includes("khau hao") || lower.includes("phụ tùng")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-wrench"></i> Điều Khoản Sửa Chữa Gara Chính Hãng:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Tự do chọn Gara:</strong> Được quyền yêu cầu đưa xe vào sửa chữa tại các Đại lý Ủy quyền Chính hãng (Toyota, Hyundai, Mercedes, VinFast...).</li>
  <li><strong>Thay mới không tính khấu hao:</strong> Các linh kiện, phụ tùng hư hỏng do tai nạn được thay mới 100% chính hãng mà không bị trừ tiền khấu hao xe cũ (áp dụng cho xe dưới 3-5 năm).</li>
</ul>
</div>`;
    }

    // 7. Giảm phí NCD & Thưởng tài xế an toàn
    if (lower.includes("ncd") || lower.includes("giảm phí") || lower.includes("giam phi") || lower.includes("khuyến mãi") || lower.includes("khuyen mai") || lower.includes("chiết khấu") || lower.includes("thưởng")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#059669;margin:0 0 8px 0;"><i class="fa-solid fa-gift"></i> Chính Sách Giảm Phí Lái Xe An Toàn (Bonus-Malus NCD):</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li>🟢 <strong>Hợp đồng 1 năm không bồi thường:</strong> Giảm ngay <strong>10% - 20% Phí</strong> cho năm tiếp theo.</li>
  <li>🟢 <strong>Lắp Camera hành trình:</strong> Giảm thêm <strong>5% Phí</strong> bảo hiểm vật chất.</li>
  <li>🟢 <strong>Tài xế trên 30 tuổi & chạy cá nhân:</strong> Nhận chiết khấu rủi ro an toàn hàng năm.</li>
</ul>
</div>`;
    }

    // 8. Tai nạn người ngồi trên xe
    if (lower.includes("người ngồi") || lower.includes("nguoi ngoi") || lower.includes("hành khách") || lower.includes("hanh khach") || lower.includes("tai nạn người") || lower.includes("tài xế")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-users"></i> BH Tai Nạn Lái Xe & Người Ngồi Trên Xe:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Đối tượng bảo vệ:</strong> Lái xe, phụ xe và tất cả hành khách ngồi trên xe khi xảy ra tai nạn giao thông.</li>
  <li><strong>Hạn mức bảo vệ:</strong> Lựa chọn từ <strong>20 triệu đến 100 triệu VNĐ / 1 người / 1 vụ</strong>.</li>
  <li><strong>Quyền lợi chi trả:</strong> Chi trả chi phí y tế cấp cứu, điều trị thương tật và quyền lợi tử tuất theo Bảng tỷ lệ thương tật chuẩn.</li>
</ul>
</div>`;
    }

    // 9. Hồ sơ bồi thường chung (General claim documentation query)
    if (lower.includes("hồ sơ") || lower.includes("ho so") || lower.includes("danh sách") || lower.includes("giấy tờ") || lower.includes("giay to")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-file-contract"></i> Hồ Sơ Bồi Thường Bảo Hiểm Ô Tô Standard:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>1. Đơn yêu cầu bồi thường:</strong> Theo mẫu chính thức của công ty bảo hiểm.</li>
  <li><strong>2. Bộ giấy tờ xe & tài xế:</strong> Giấy đăng ký xe (Cà vẹt), Giấy phép lái xe, Đăng kiểm, CCCD/CMND.</li>
  <li><strong>3. Chứng từ hiện trường:</strong> Biên bản CSGT (nếu va chạm nghiêm trọng) hoặc ảnh chụp hiện trường chi tiết.</li>
  <li><strong>4. Hóa đơn sửa chữa:</strong> Báo giá từ gara ủy quyền, hóa đơn tài chính VAT và biên lai thu tiền.</li>
</ul>
<p style="margin:0;color:#059669;font-weight:600;">👉 Mẹo: Bạn hãy chụp ảnh hiện trường đầy đủ các góc trước khi di chuyển phương tiện!</p>
</div>`;
    }

    // 10. Quy trình & Thời gian bồi thường Smart Contract Insurtech
    if (lower.includes("quy trình") || lower.includes("quy trinh") || lower.includes("bước") || lower.includes("buoc") || lower.includes("thời hạn") || lower.includes("thời gian") || lower.includes("thoi gian") || lower.includes("smart contract") || lower.includes("hợp đồng thông minh")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1d4ed8;margin:0 0 8px 0;"><i class="fa-solid fa-file-code" style="color:#2563eb;"></i> Quy Trình & Thời Gian Bồi Thường Tự Động Qua Smart Contract (Insurtech):</h4>
<p style="margin:0 0 8px 0; color:#334155; font-size:13px;">Hệ thống ứng dụng <strong>Công nghệ Hợp Đồng Thông Minh (Smart Contract) & AI Computer Vision</strong> giúp tự động hóa 100% quy trình bồi thường và rút ngắn thời gian chi trả:</p>
<ol style="padding-left:18px;margin:0 0 10px 0; font-size:13px;">
  <li><strong>1. Tự động phát hiện & Ghi nhận hiện trường (Sensors & AI Cam):</strong> Cảm biến va chạm và Camera hành trình AI tự động truyền dữ liệu hình ảnh tổn thất về hệ thống ngay khi xảy ra sự cố.</li>
  <li><strong>2. AI Giám định & Đánh giá mức độ thiệt hại:</strong> Mô hình Computer Vision bóc tách vết móp/vỡ, tra cứu barem phụ tùng niêm yết và tự động tính toán tổng số tiền bồi thường.</li>
  <li><strong>3. Kích hoạt Smart Contract (Blockchain Execution):</strong> Ngay khi đủ điều kiện điều khoản hợp đồng, Hợp đồng thông minh (Smart Contract) tự động xác thực và kích hoạt lệnh chi trả (Trigger Payout) mà không cần can thiệp thủ công.</li>
  <li><strong>4. Giải ngân bồi thường siêu tốc:</strong> Bảo phí/tiền bồi thường được chuyển thẳng vào Tài khoản/Ví điện tử của khách hàng hoặc lệnh bảo lãnh thanh toán cho Gara chính hãng.</li>
</ol>
<div style="background:linear-gradient(135deg, rgba(37, 99, 235, 0.08) 0%, rgba(16, 185, 129, 0.1) 100%); border:1px solid rgba(16, 185, 129, 0.3); padding:10px 14px; border-radius:10px; margin-top:8px;">
  <p style="margin:0; color:#047857; font-weight:700; font-size:13px;">⚡ <strong>Thời gian chi trả tối ưu:</strong> Đã cắt giảm từ 24h - 48h truyền thống xuống còn <strong>TỰ ĐỘNG CHI TRẢ TRONG 30 GIÂY - 3 PHÚT</strong>!</p>
</div>
</div>`;
    }

    // 11. Y tế / bệnh viện
    if (lower.includes("y tế") || lower.includes("y te") || lower.includes("viện phí") || lower.includes("vien phi") || lower.includes("bệnh viện") || lower.includes("benh vien")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-hospital"></i> Quyền Lợi & Bồi Thường Bảo Hiểm Y Tế:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Bảo lãnh viện phí:</strong> Xuất trình thẻ BH + CCCD tại Bệnh viện liên kết để trừ trực tiếp chi phí.</li>
  <li><strong>Thanh toán hoàn trả:</strong> Tạm ứng chi phí và nộp Giấy ra viện, Hóa đơn VAT, Bảng kê chi tiết chi phí.</li>
</ul>
<p style="margin:0;color:#059669;font-weight:600;">👉 Thời gian chi trả: Từ 5 đến 7 ngày làm việc sau khi nhận đủ hồ sơ hợp lệ.</p>
</div>`;
    }

    // 12. Nhân thọ
    if (lower.includes("nhân thọ") || lower.includes("nhan tho") || lower.includes("tử vong") || lower.includes("tu vong") || lower.includes("quyền lợi") || lower.includes("quyen loi")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-heart-pulse"></i> Thủ Tục Nhận Quyền Lợi Bảo Hiểm Nhân Thọ:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li>Đơn yêu cầu giải quyết quyền lợi bảo hiểm (theo mẫu).</li>
  <li>Hợp đồng bảo hiểm bản gốc & Giấy tờ tùy thân người thụ hưởng.</li>
  <li>Trích lục Giấy chứng tử hoặc Hồ sơ bệnh án y tế hợp lệ.</li>
</ul>
<p style="margin:0;color:#2563eb;font-weight:600;">👉 Chi trả chuyển khoản trực tiếp cho người thụ hưởng hợp pháp trong 15-30 ngày.</p>
</div>`;
    }

    // 13. Loại trừ
    if (lower.includes("loại trừ") || lower.includes("loai tru") || lower.includes("không bồi thường") || lower.includes("khong boi thuong")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#b91c1c;margin:0 0 8px 0;"><i class="fa-solid fa-triangle-exclamation"></i> Các Trường Hợp Loại Trừ Bồi Thường Phổ Biến:</h4>
<ul style="padding-left:18px;margin:0 0 10px 0;">
  <li>⚠️ Lái xe khi có nồng độ cồn, ma túy hoặc chất kích thích bị cấm.</li>
  <li>⚠️ Tài xế không có Giấy phép lái xe hợp lệ hoặc bằng lái hết hạn.</li>
  <li>⚠️ Hành vi cố ý gây tai nạn của chủ xe hoặc người thụ hưởng.</li>
  <li>⚠️ Xe không có Giấy chứng nhận kiểm định (đăng kiểm) còn hiệu lực.</li>
</ul>
</div>`;
    }

    // 14. Mẹo đẩy nhanh
    if (lower.includes("mẹo") || lower.includes("meo") || lower.includes("đẩy nhanh") || lower.includes("day nhanh") || lower.includes("tốc độ") || lower.includes("toc do") || lower.includes("nhanh")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#059669;margin:0 0 8px 0;"><i class="fa-solid fa-bolt"></i> 4 Mẹo Đẩy Nhanh Tốc Độ Xử Lý Bồi Thường:</h4>
<ol style="padding-left:18px;margin:0 0 10px 0;">
  <li><strong>Chụp ảnh hiện trường rõ nét:</strong> Toàn cảnh va chạm, vạch đường, biển số các xe.</li>
  <li><strong>Giữ nguyên trạng tổn thất:</strong> Không tự ý sửa chữa trước khi có giám định viên.</li>
  <li><strong>Gom file PDF sắc nét:</strong> Gửi chứng từ hóa đơn rõ chữ để duyệt nhanh.</li>
  <li><strong>Gọi Hotline ưu tiên:</strong> Cung cấp mã hợp đồng để được đưa vào luồng ưu tiên.</li>
</ol>
</div>`;
    }

    // 15. Machine Learning & Phân cụm
    if (lower.includes("k-means") || lower.includes("kmeans") || lower.includes("dbscan") || lower.includes("phân cụm") || lower.includes("phan cum") || lower.includes("rủi ro") || lower.includes("rui ro") || lower.includes("phí")) {
        return `<div style="line-height:1.7;">
<h4 style="color:#1e3a8a;margin:0 0 8px 0;"><i class="fa-solid fa-chart-pie"></i> Phân Cụm & Định Phí Rủi Ro AutoInsure:</h4>
<p style="margin-bottom:6px;">Mô hình K-Means (K = 4, Silhouette 0,205) phân chia 1.200 xe thành 4 cụm rủi ro, đánh số theo bồi thường trung bình tăng dần (khớp đáp án Bài toán 1):</p>
<ul style="padding-left:18px;margin:0;">
  <li>🟢 <strong>Cụm 0 – Rủi ro Thấp (277 xe):</strong> toàn bộ là xe máy, giá trị ≈ 32 triệu, ≈ 9.500 km/năm, phí ≈ 1,55 triệu, Loss Ratio 23,8% -> duy trì biểu phí thấp, ưu đãi gia hạn hoặc gói combo.</li>
  <li>🔵 <strong>Cụm 1 – Rủi ro Trung bình thấp (363 xe):</strong> ô tô cá nhân (Sedan, SUV), tài xế ≈ 32,5 tuổi, phí ≈ 14,3 triệu, Loss Ratio 13,4% -> đang thu quá cao, giảm 15–20% để giữ khách.</li>
  <li>🟠 <strong>Cụm 2 – Rủi ro Trung bình cao (336 xe):</strong> Sedan, SUV, xe tải nhỏ, tài xế ≈ 44 tuổi, 25 năm kinh nghiệm, Loss Ratio 24,8% -> giữ biểu phí chuẩn.</li>
  <li>🔴 <strong>Cụm 3 – Rủi ro Rất cao (224 xe):</strong> xe tải và SUV chở hàng, xe ≈ 10,4 năm tuổi, tài xế ≈ 27 tuổi, 3,24 lần bồi thường, Loss Ratio 78,0% -> tăng phí 25–35%, bắt buộc camera, khấu trừ khoảng 5 triệu/vụ.</li>
  <li>⚠️ <strong>DBSCAN (PCA 2D, eps 0,5, min_samples 10):</strong> 35 hồ sơ ngoại lai (2,9%), 26 hồ sơ thuộc Cụm 3. Đây là cờ đỏ để giám định, không phải kết luận gian lận.</li>
</ul>
</div>`;
    }

    // Default Fallback
    return `<div style="line-height:1.7;">
<p style="margin:0 0 8px 0;"><strong>AutoInsure Bot:</strong> Trợ lý đã nhận thắc mắc của bạn về: <em>"${question}"</em></p>
<p style="margin:0;">Bạn hãy chọn bấm trực tiếp vào các <strong>nút câu hỏi gợi ý</strong> màu xám phía dưới hoặc thử các từ khóa sản phẩm như: <em>"thủy kích"</em>, <em>"TNDS bắt buộc"</em>, <em>"mức miễn thường"</em>, <em>"mất cắp bộ phận"</em>, <em>"xe điện"</em>, <em>"gara chính hãng"</em>, <em>"giảm phí NCD"</em>, <em>"hồ sơ"</em>, <em>"loại trừ"</em>, hoặc nhập mã hồ sơ (ví dụ <em>"#KH-LAB-0001"</em>) để được AI phân tích chi tiết bồi thường!</p>
</div>`;
};

window.askQuickQuestion = function(btnEl) {
    const prompt = btnEl ? (btnEl.textContent || btnEl.innerText || "").trim() : "";
    if (!prompt) return;

    window.appendChatMessage(prompt, 'user');
    const answer = window.getChatbotAnswer(prompt);
    setTimeout(() => {
        window.appendChatMessage(answer, 'bot');
    }, 150);
};

window.sendChatMessage = function() {
    const chatInput = document.getElementById("chat-input");
    if (!chatInput) return;
    const question = chatInput.value.trim();
    if (!question) return;

    window.appendChatMessage(question, 'user');
    chatInput.value = "";

    const answer = window.getChatbotAnswer(question);
    setTimeout(() => {
        window.appendChatMessage(answer, 'bot');
    }, 150);
};

function initChatbot() {
    const chatInput = document.getElementById("chat-input");
    const sendBtn = document.getElementById("chat-send-btn");

    if (sendBtn && chatInput) {
        sendBtn.onclick = window.sendChatMessage;
    }
}

// ------------------- Ticket System (local, browser-side) -------------------
// Global Ticket System Functions
window.submitNewTicket = async function() {
    const submitBtn = document.getElementById('ticket-submit-btn');
    const resultDiv = document.getElementById('ticket-result');
    const name = (document.getElementById('ticket-name')?.value || '').trim();
    const policy = (document.getElementById('ticket-policy')?.value || '').trim();
    const phone = (document.getElementById('ticket-phone')?.value || '').trim();
    const desc = (document.getElementById('ticket-desc')?.value || '').trim();

    if (!name || !policy || !phone || !desc) {
        if (resultDiv) {
            resultDiv.style.color = '#dc2626';
            resultDiv.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Vui lòng điền đầy đủ các thông tin có dấu (*)';
        }
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xử lý...';
    }

    try {
        const ticket = await createTicketFromForm();
        saveTicket(ticket);
        if (resultDiv) {
            resultDiv.style.color = '#059669';
            resultDiv.innerHTML = `<i class="fa-solid fa-circle-check"></i> Đã tạo Ticket thành công: <strong>${ticket.id}</strong>`;
        }
        if (typeof window.appendChatMessage === 'function') {
            window.appendChatMessage(`Hệ thống đã nhận yêu cầu bồi thường và khởi tạo Ticket <strong>#${ticket.id}</strong> cho khách hàng <strong>${ticket.name}</strong> (Mã HĐ: ${ticket.policy}).`, 'bot');
        }
        const form = document.getElementById('ticket-form');
        if (form) form.reset();
        loadTicketList();
    } catch (err) {
        console.error("Lỗi tạo ticket:", err);
        if (resultDiv) {
            resultDiv.style.color = '#dc2626';
            resultDiv.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Lỗi khi tạo ticket!';
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Gửi Yêu Cầu Bồi Thường';
        }
    }
};

// Pipeline Filtering Global State & Helper Functions
window.currentPipelineFilter = 'all';

function normalizePipelineStage(status) {
    if (!status) return '1. Tiếp nhận hồ sơ';
    const s = String(status).toLowerCase();
    if (s.includes('5.') || s.includes('chi trả') || s.includes('paid')) return '5. Chi trả bồi thường';
    if (s.includes('4.') || s.includes('bảo lãnh') || s.includes('approved')) return '4. Phê duyệt bảo lãnh';
    if (s.includes('3.') || s.includes('giám định') || s.includes('thẩm định') || s.includes('reviewing')) return '3. Giám định kỹ thuật';
    if (s.includes('2.') || s.includes('chứng từ') || s.includes('doc')) return '2. Kiểm tra chứng từ';
    return '1. Tiếp nhận hồ sơ';
}

window.filterTicketsByPipelineStep = function(step) {
    window.currentPipelineFilter = step;
    
    // Update active classes on filter buttons
    const filterButtons = document.querySelectorAll('#claims-pipeline-filter .pipeline-step');
    filterButtons.forEach(btn => btn.classList.remove('active'));
    
    if (step === 'all') {
        document.getElementById('pipe-filter-all')?.classList.add('active');
    } else if (step.includes('1.')) {
        document.getElementById('pipe-filter-1')?.classList.add('active');
    } else if (step.includes('2.')) {
        document.getElementById('pipe-filter-2')?.classList.add('active');
    } else if (step.includes('3.')) {
        document.getElementById('pipe-filter-3')?.classList.add('active');
    } else if (step.includes('4.')) {
        document.getElementById('pipe-filter-4')?.classList.add('active');
    } else if (step.includes('5.')) {
        document.getElementById('pipe-filter-5')?.classList.add('active');
    }
    
    const searchVal = document.getElementById('ticket-search-input')?.value || '';
    loadTicketList(searchVal);
};

function updatePipelineCounts(allTickets) {
    const counts = {
        all: allTickets.length,
        '1. Tiếp nhận hồ sơ': 0,
        '2. Kiểm tra chứng từ': 0,
        '3. Giám định kỹ thuật': 0,
        '4. Phê duyệt bảo lãnh': 0,
        '5. Chi trả bồi thường': 0
    };

    allTickets.forEach(t => {
        const stage = normalizePipelineStage(t.status);
        if (counts[stage] !== undefined) {
            counts[stage]++;
        }
    });

    const setElText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    setElText('pipe-count-all', counts.all);
    setElText('pipe-count-1', counts['1. Tiếp nhận hồ sơ']);
    setElText('pipe-count-2', counts['2. Kiểm tra chứng từ']);
    setElText('pipe-count-3', counts['3. Giám định kỹ thuật']);
    setElText('pipe-count-4', counts['4. Phê duyệt bảo lãnh']);
    setElText('pipe-count-5', counts['5. Chi trả bồi thường']);
}

window.onTicketSearchInput = function(query) {
    loadTicketList(query);
};

window.lookupTicket = function() {
    const input = document.getElementById('ticket-lookup-input');
    if (!input) return;
    const query = input.value.trim();
    if (!query) return;
    const found = findTickets(query);
    renderLookupResults(found);
};

function initTicketSystem() {
    const key = 'ai_claims_tickets_v1';
    const raw = localStorage.getItem(key);
    if (!raw || JSON.parse(raw).length < 8) {
        window.addSampleTickets();
    } else {
        loadTicketList();
    }
}

window.addSampleTickets = function() {
    const samples = [
        {
            id: 'TCK-2026-0001',
            name: 'Nguyễn Văn Anh',
            policy: 'HD-2026-0012',
            phone: '0900000001',
            email: 'khachhang01@example.com',
            desc: 'Xe Sedan Kia Cerato va chạm nhẹ cản trước tại Q1 TP.HCM, đã có biên bản xác nhận CSGT & báo giá gara đối tác.',
            status: '4. Phê duyệt bảo lãnh',
            attachments: [{ name: 'anh_hien_truong.jpg' }, { name: 'giam_dinh_gara.pdf' }],
            createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
        },
        {
            id: 'TCK-2026-0002',
            name: 'Trần Thị Bình',
            policy: 'HD-2026-0045',
            phone: '0900000002',
            email: 'khachhang02@example.com',
            desc: 'Xe SUV VinFast VF8 va chạm vỡ kính chiếu hậu khi lùi bãi đỗ xe chung cư, chuyên viên giám định đang đo đạc kích thước.',
            status: '3. Giám định kỹ thuật',
            attachments: [{ name: 'anh_kinh_hau_vo.jpg' }],
            createdAt: new Date(Date.now() - 86400000 * 4).toISOString()
        },
        {
            id: 'TCK-2026-0003',
            name: 'Lê Hoàng Cường',
            policy: 'HD-2026-0089',
            phone: '0900000003',
            email: 'khachhang03@example.com',
            desc: 'Chi trả y tế tai nạn lái xe nằm viện 3 ngày tại Bệnh viện FV, đã hoàn tất ủy nhiệm chi ngân hàng.',
            status: '5. Chi trả bồi thường',
            attachments: [{ name: 'hoa_don_vien_phi_fv.pdf' }],
            createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
        },
        {
            id: 'TCK-2026-0004',
            name: 'Phạm Quốc Dung',
            policy: 'HD-2026-0112',
            phone: '0900000004',
            email: 'khachhang04@example.com',
            desc: 'Xe tải Hyundai HD72 móp cabin do va quệt cổng kho bãi Quốc lộ 1A, đã duyệt phương án bảo lãnh sửa chữa chính hãng.',
            status: '4. Phê duyệt bảo lãnh',
            attachments: [{ name: 'bao_gia_gara_hyundai.pdf' }],
            createdAt: new Date(Date.now() - 86400000 * 2.5).toISOString()
        },
        {
            id: 'TCK-2026-0005',
            name: 'Hoàng Thị Thu Thảo',
            policy: 'HD-2026-0205',
            phone: '0900000005',
            email: 'khachhang05@example.com',
            desc: 'Xe Sedan Mazda 3 ngập nước chết máy đường Nguyễn Hữu Cảnh mùa mưa, đang giám định đo đạc thủy kích động cơ.',
            status: '3. Giám định kỹ thuật',
            attachments: [{ name: 'bien_ban_cuu_ho.pdf' }, { name: 'anh_xe_ngap.jpg' }],
            createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
        },
        {
            id: 'TCK-2026-0006',
            name: 'Vũ Minh Đức',
            policy: 'HD-2026-0318',
            phone: '0900000006',
            email: 'khachhang06@example.com',
            desc: 'Xe SUV Ford Everest bị mất cắp gương chiếu hậu ngoài bãi xe đêm, đã chi trả bồi thường chuyển khoản thành công.',
            status: '5. Chi trả bồi thường',
            attachments: [{ name: 'xac_nhan_cong_an.pdf' }],
            createdAt: new Date(Date.now() - 86400000 * 1.5).toISOString()
        },
        {
            id: 'TCK-2026-0007',
            name: 'Đặng Thanh Tùng',
            policy: 'HD-2026-0420',
            phone: '0900000007',
            email: 'khachhang07@example.com',
            desc: 'Xe điện VinFast VF5 vỡ cụm đèn LED gầm trước do đá văng trên cao tốc, khách hàng vừa nộp phiếu báo sự cố online.',
            status: '1. Tiếp nhận hồ sơ',
            attachments: [{ name: 'phieu_bao_su_co.pdf' }],
            createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
        },
        {
            id: 'TCK-2026-0008',
            name: 'Bùi Mỹ Linh',
            policy: 'HD-2026-0512',
            phone: '0900000008',
            email: 'khachhang08@example.com',
            desc: 'Xe Hyundai Accent trầy xước rào chắn bãi xe, hệ thống đang kiểm tra tính hợp lệ của bằng lái và giấy tờ đăng kiểm.',
            status: '2. Kiểm tra chứng từ',
            attachments: [{ name: 'anh_dang_kiem.jpg' }, { name: 'giay_phep_lai_xe.jpg' }],
            createdAt: new Date(Date.now() - 86400000 * 0.5).toISOString()
        }
    ];
    const key = 'ai_claims_tickets_v1';
    localStorage.setItem(key, JSON.stringify(samples));
    loadTicketList();
};

function createTicketFromForm() {
    return new Promise((resolve) => {
        const name = (document.getElementById('ticket-name')?.value || '').trim();
        const policy = (document.getElementById('ticket-policy')?.value || '').trim();
        const phone = (document.getElementById('ticket-phone')?.value || '').trim();
        const email = (document.getElementById('ticket-email')?.value || '').trim();
        const desc = (document.getElementById('ticket-desc')?.value || '').trim();
        const filesInput = document.getElementById('ticket-files');
        const files = filesInput && filesInput.files ? Array.from(filesInput.files) : [];

        if (files.length > 0) {
            readFilesAsDataUrls(files, 5).then(att => {
                const ticket = {
                    id: generateTicketId(),
                    name, policy, phone, email, desc,
                    status: '1. Tiếp nhận hồ sơ',
                    attachments: att,
                    createdAt: new Date().toISOString()
                };
                resolve(ticket);
            }).catch(() => {
                const ticket = {
                    id: generateTicketId(),
                    name, policy, phone, email, desc,
                    status: '1. Tiếp nhận hồ sơ',
                    attachments: [],
                    createdAt: new Date().toISOString()
                };
                resolve(ticket);
            });
        } else {
            const ticket = {
                id: generateTicketId(),
                name, policy, phone, email, desc,
                status: '1. Tiếp nhận hồ sơ',
                attachments: [],
                createdAt: new Date().toISOString()
            };
            resolve(ticket);
        }
    });
}

function readFilesAsDataUrls(files, maxFiles=5) {
    const take = files.slice(0, maxFiles);
    const readers = take.map(f => new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res({ name: f.name, type: f.type, dataUrl: reader.result });
        reader.onerror = rej;
        reader.readAsDataURL(f);
    }));
    return Promise.all(readers);
}

function generateTicketId() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `TCK-2026-${num}`;
}

function saveTicket(ticket) {
    const key = 'ai_claims_tickets_v1';
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    arr.unshift(ticket);
    localStorage.setItem(key, JSON.stringify(arr.slice(0, 200)));
}

function findTickets(query) {
    const key = 'ai_claims_tickets_v1';
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    const q = (query || '').toLowerCase().trim();
    if (!q) return arr;
    return arr.filter(t => 
        (t.id && t.id.toLowerCase().includes(q)) || 
        (t.name && t.name.toLowerCase().includes(q)) || 
        (t.policy && t.policy.toLowerCase().includes(q)) || 
        (t.phone && t.phone.includes(q)) ||
        (t.desc && t.desc.toLowerCase().includes(q)) ||
        (t.status && t.status.toLowerCase().includes(q))
    );
}

function getStatusBadgeHtml(status) {
    const stage = normalizePipelineStage(status);
    if (stage === '5. Chi trả bồi thường') {
        return '<span class="ticket-status-badge ticket-status-paid"><i class="fa-solid fa-circle-check"></i> 5. Chi trả bồi thường</span>';
    } else if (stage === '4. Phê duyệt bảo lãnh') {
        return '<span class="ticket-status-badge ticket-status-approved"><i class="fa-solid fa-thumbs-up"></i> 4. Phê duyệt bảo lãnh</span>';
    } else if (stage === '3. Giám định kỹ thuật') {
        return '<span class="ticket-status-badge ticket-status-reviewing"><i class="fa-solid fa-magnifying-glass"></i> 3. Giám định kỹ thuật</span>';
    } else if (stage === '2. Kiểm tra chứng từ') {
        return '<span class="ticket-status-badge ticket-status-doc"><i class="fa-solid fa-file-circle-check"></i> 2. Kiểm tra chứng từ</span>';
    } else {
        return '<span class="ticket-status-badge ticket-status-new"><i class="fa-solid fa-inbox"></i> 1. Tiếp nhận hồ sơ</span>';
    }
}

window.changeTicketStatus = function(ticketId) {
    const key = 'ai_claims_tickets_v1';
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const arr = JSON.parse(raw);
    const t = arr.find(x => x.id === ticketId);
    if (!t) return;

    const pipelineStages = [
        '1. Tiếp nhận hồ sơ',
        '2. Kiểm tra chứng từ',
        '3. Giám định kỹ thuật',
        '4. Phê duyệt bảo lãnh',
        '5. Chi trả bồi thường'
    ];
    const currentNormalized = normalizePipelineStage(t.status);
    const currIdx = pipelineStages.indexOf(currentNormalized);
    const nextIdx = (currIdx + 1) % pipelineStages.length;
    t.status = pipelineStages[nextIdx];
    localStorage.setItem(key, JSON.stringify(arr));
    loadTicketList(document.getElementById('ticket-search-input')?.value || '');
};

window.deleteTicket = function(ticketId) {
    if (confirm(`Bạn có chắc muốn xóa Ticket #${ticketId}?`)) {
        const key = 'ai_claims_tickets_v1';
        const raw = localStorage.getItem(key);
        if (!raw) return;
        let arr = JSON.parse(raw);
        arr = arr.filter(x => x.id !== ticketId);
        localStorage.setItem(key, JSON.stringify(arr));
        loadTicketList();
    }
};

function loadTicketList(filterQuery = '') {
    const key = 'ai_claims_tickets_v1';
    const raw = localStorage.getItem(key);
    const allTickets = raw ? JSON.parse(raw) : [];

    // Always update the counter badges on the pipeline bar based on total items
    updatePipelineCounts(allTickets);

    let arr = allTickets;

    // Filter by interactive pipeline stage if selected
    if (window.currentPipelineFilter && window.currentPipelineFilter !== 'all') {
        arr = arr.filter(t => normalizePipelineStage(t.status) === normalizePipelineStage(window.currentPipelineFilter));
    }

    // Filter if search query exists
    if (filterQuery && filterQuery.trim()) {
        const q = filterQuery.toLowerCase().trim();
        arr = arr.filter(t => 
            (t.id && t.id.toLowerCase().includes(q)) || 
            (t.name && t.name.toLowerCase().includes(q)) || 
            (t.policy && t.policy.toLowerCase().includes(q)) || 
            (t.phone && t.phone.includes(q)) ||
            (t.desc && t.desc.toLowerCase().includes(q)) ||
            (t.status && t.status.toLowerCase().includes(q))
        );
    }

    const container = document.getElementById('ticket-list-container') || document.getElementById('ticket-list');
    if (!container) return;

    if (arr.length === 0) {
        container.innerHTML = `
            <div style="padding:32px 16px; text-align:center; background:var(--bg-card-subtle); border-radius:12px; border:1px dashed var(--border-color); margin-top:14px;">
                <i class="fa-solid fa-folder-open" style="font-size:32px; color:var(--text-muted); margin-bottom:8px;"></i>
                <p style="font-size:14px; font-weight:600; color:var(--text-secondary); margin:0;">Không tìm thấy hồ sơ bồi thường nào phù hợp với bộ lọc hiện tại.</p>
                <div style="margin-top:12px; display:flex; gap:8px; justify-content:center;">
                    <button type="button" onclick="filterTicketsByPipelineStep('all')" class="btn-send" style="padding:6px 16px; font-size:12px;">
                        <i class="fa-solid fa-list-check"></i> Xem Tất Cả Hồ Sơ
                    </button>
                    <button type="button" onclick="addSampleTickets()" class="btn-outline-primary" style="padding:6px 16px; font-size:12px;">
                        <i class="fa-solid fa-rotate-left"></i> Nạp Lại 8 Hồ Sơ Mẫu
                    </button>
                </div>
            </div>
        `;
        return;
    }

    let gridHtml = '<div class="ticket-grid">';
    arr.forEach(t => {
        const statusBadge = getStatusBadgeHtml(t.status);
        const dateStr = t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Vừa xong';
        
        gridHtml += `
            <div class="ticket-card">
                <div>
                    <div class="ticket-header">
                        <div>
                            <div class="ticket-id"><i class="fa-solid fa-receipt"></i> ${t.id}</div>
                            <div class="ticket-policy"><i class="fa-solid fa-shield-halved"></i> ${t.policy || 'Chưa gắn HĐ'}</div>
                        </div>
                        <div>${statusBadge}</div>
                    </div>
                    <div style="font-size:14px; font-weight:700; color:var(--text-primary); margin-bottom:4px;">
                        <i class="fa-solid fa-user text-primary" style="font-size:12px; margin-right:4px;"></i> ${t.name}
                    </div>
                    <div style="font-size:12.5px; color:var(--text-muted); margin-bottom:8px;">
                        <i class="fa-solid fa-phone" style="font-size:11px; margin-right:4px;"></i> ${t.phone || '-'}
                        ${t.email ? ` • <i class="fa-solid fa-envelope" style="font-size:11px; margin-right:4px;"></i> ${t.email}` : ''}
                    </div>
                    <div class="ticket-desc-box">
                        <strong><i class="fa-solid fa-car-burst text-primary"></i> Sự cố:</strong> ${t.desc || 'Không có mô tả chi tiết'}
                    </div>
                </div>
                <div>
                    <div class="ticket-meta">
                        <span><i class="fa-regular fa-clock"></i> ${dateStr}</span>
                        <div style="display:flex; gap:6px;">
                            <button type="button" title="Chuyển sang bước tiếp theo trong quy trình bồi thường" onclick="changeTicketStatus('${t.id}')" style="background:var(--bg-card-subtle); border:1px solid var(--border-color); border-radius:6px; padding:4px 9px; font-size:11px; font-weight:600; cursor:pointer; color:var(--text-secondary); display:inline-flex; align-items:center; gap:4px;">
                                <i class="fa-solid fa-forward-step" style="color:var(--primary-blue);"></i> Tiến độ
                            </button>
                            <button type="button" title="Xóa ticket này" onclick="deleteTicket('${t.id}')" style="background:#fee2e2; border:1px solid #fca5a5; border-radius:6px; padding:4px 8px; font-size:11px; font-weight:600; cursor:pointer; color:#b91c1c;">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    gridHtml += '</div>';

    container.innerHTML = gridHtml;
}

window.exportTicketsCSV = function() {
    const key = 'ai_claims_tickets_v1';
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    if (!arr.length) {
        alert('Chưa có ticket nào để xuất CSV');
        return;
    }

    const rows = [['Mã Ticket','Họ và tên','Mã Hợp Đồng','Số Điện Thoại','Email','Mô tả sự cố','Ngày Tạo','Trạng thái']];
    arr.forEach(t => rows.push([t.id, csvSafe(t.name), csvSafe(t.policy), csvSafe(t.phone), csvSafe(t.email), csvSafe(t.desc), t.createdAt, t.status || 'Đang thẩm định']));

    const csvContent = rows.map(r => r.map(cell => `"${(cell||'').toString().replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'danh_sach_ticket_boi_thuong.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

function csvSafe(v) { return v === undefined || v === null ? '' : v; }

window.clearAllTickets = function() {
    if (confirm('Bạn có chắc chắn muốn xoá toàn bộ danh sách Ticket đã lưu?')) {
        const key = 'ai_claims_tickets_v1';
        localStorage.removeItem(key);
        loadTicketList();
    }
};

// 7. LIGHTBOX IMAGE ZOOM MODAL WITH INTERACTIVE ZOOM, PAN & FULLSCREEN
let modalZoom = 1.0;
let modalPanX = 0;
let modalPanY = 0;
let isDraggingModalImg = false;
let startDragX = 0;
let startDragY = 0;

function applyImageTransform() {
    const modalImg = document.getElementById("image-modal-img");
    const zoomBadge = document.getElementById("modal-zoom-val");
    if (modalImg) {
        modalImg.style.transform = `translate(${modalPanX}px, ${modalPanY}px) scale(${modalZoom})`;
    }
    if (zoomBadge) {
        zoomBadge.textContent = `${Math.round(modalZoom * 100)}%`;
    }
}

window.zoomImage = function(delta) {
    modalZoom = Math.min(Math.max(parseFloat((modalZoom + delta).toFixed(2)), 0.4), 4.0);
    if (modalZoom <= 1.0) {
        modalPanX = 0;
        modalPanY = 0;
    }
    applyImageTransform();
};

window.resetImageZoom = function() {
    modalZoom = 1.0;
    modalPanX = 0;
    modalPanY = 0;
    applyImageTransform();
};

window.toggleModalFullscreen = function() {
    const modal = document.getElementById("image-modal");
    const icon = document.getElementById("modal-fullscreen-icon");
    if (!document.fullscreenElement) {
        if (modal.requestFullscreen) {
            modal.requestFullscreen().catch(err => console.log(err));
        } else if (modal.webkitRequestFullscreen) {
            modal.webkitRequestFullscreen();
        }
        if (icon) icon.className = "fa-solid fa-compress";
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen().catch(err => console.log(err));
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        }
        if (icon) icon.className = "fa-solid fa-expand";
    }
};

window.handleModalWheel = function(e) {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    window.zoomImage(delta);
};

window.startImageDrag = function(e) {
    if (e.button !== 0) return; // only left click
    isDraggingModalImg = true;
    startDragX = e.clientX - modalPanX;
    startDragY = e.clientY - modalPanY;
    const viewport = document.getElementById("image-viewport");
    if (viewport) viewport.classList.add("dragging");
};

window.addEventListener("mousemove", (e) => {
    if (!isDraggingModalImg) return;
    modalPanX = e.clientX - startDragX;
    modalPanY = e.clientY - startDragY;
    applyImageTransform();
});

window.addEventListener("mouseup", () => {
    if (isDraggingModalImg) {
        isDraggingModalImg = false;
        const viewport = document.getElementById("image-viewport");
        if (viewport) viewport.classList.remove("dragging");
    }
});

document.addEventListener("fullscreenchange", () => {
    const icon = document.getElementById("modal-fullscreen-icon");
    if (icon) {
        icon.className = document.fullscreenElement ? "fa-solid fa-compress" : "fa-solid fa-expand";
    }
});

window.openImageModal = function(imgEl) {
    if (!imgEl) return;
    const modal = document.getElementById("image-modal");
    const modalImg = document.getElementById("image-modal-img");
    const caption = document.getElementById("image-modal-caption");
    const title = document.getElementById("image-modal-title");
    const downloadBtn = document.getElementById("modal-download-btn");
    if (!modal || !modalImg) return;
    
    // Reset Zoom & Pan
    modalZoom = 1.0;
    modalPanX = 0;
    modalPanY = 0;
    modalImg.src = imgEl.src;
    applyImageTransform();

    const imgTitle = imgEl.alt || 'Sơ đồ phân tích định phí & phân cụm InsurTech';
    if (title) {
        title.textContent = imgTitle;
    }
    if (downloadBtn) {
        downloadBtn.href = imgEl.src;
        downloadBtn.setAttribute("download", imgEl.src.split("/").pop() || "chart_hd.png");
    }
    if (caption) {
        caption.innerHTML = `<span style="display:inline-flex; align-items:center; gap:8px;"><i class="fa-solid fa-info-circle text-primary"></i> Lăn chuột hoặc bấm [+] [-] để zoom &bull; Nhấp và kéo chuột để di chuyển ảnh &bull; Phím [F] toàn màn hình &bull; [ESC] đóng</span>`;
    }
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
};

window.closeImageModal = function(e) {
    if (e && e.target && e.target.id !== "image-modal" && !e.target.classList.contains("close-modal-btn") && !e.target.closest(".close-modal-btn")) {
        return;
    }
    const modal = document.getElementById("image-modal");
    if (modal) {
        modal.classList.remove("active");
        document.body.style.overflow = "";
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }
    }
};

document.addEventListener("keydown", (e) => {
    const modal = document.getElementById("image-modal");
    const isModalOpen = modal && modal.classList.contains("active");

    if (e.key === "Escape") {
        if (typeof window.closeImageModal === "function") {
            window.closeImageModal();
        }
        if (typeof window.closeCustomerModal === "function") {
            window.closeCustomerModal();
        }
    } else if (isModalOpen) {
        if (e.key === "+" || e.key === "=") {
            e.preventDefault();
            window.zoomImage(0.25);
        } else if (e.key === "-" || e.key === "_") {
            e.preventDefault();
            window.zoomImage(-0.25);
        } else if (e.key === "0" || e.key.toLowerCase() === "r") {
            e.preventDefault();
            window.resetImageZoom();
        } else if (e.key.toLowerCase() === "f") {
            e.preventDefault();
            window.toggleModalFullscreen();
        }
    }
});

// 8. CROSS-MODULE INTERACTIVE LINKING FUNCTIONS
window.linkToClusterVisualization = function() {
    switchTab('tab-analytics');
    const targetEl = document.getElementById('tab-analytics');
    if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

window.linkToCustomerDataset = function() {
    let clusterFilterName = "Rủi ro Trung bình thấp";
    if (latestPremiumResult && latestPremiumResult.clusterName) {
        clusterFilterName = latestPremiumResult.clusterName;
    }

    switchTab('tab-dataset');
    
    // Auto-fill dataset search input with calculated cluster name to filter dataset immediately
    const searchInput = document.getElementById('dataset-search-input');
    if (searchInput) {
        searchInput.value = clusterFilterName;
        if (typeof window.onDatasetSearchInput === 'function') {
            window.onDatasetSearchInput(clusterFilterName);
        }
    }

    const targetEl = document.getElementById('tab-dataset');
    if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};



// ===== Đồng bộ các chỉ số tổng quan với bộ dữ liệu 1.200 xe (đáp án Bài toán 1) =====
// Quy ước cụm K-Means (theo giáo án): 0 = Rủi ro Thấp, 1 = Trung bình thấp, 2 = Trung bình cao, 3 = Rất cao (theo bồi thường TB tăng dần)
function syncPortfolioKPIs() {
    if (typeof clusteredDataset === 'undefined' || !Array.isArray(clusteredDataset) || !clusteredDataset.length) return;
    const data = clusteredDataset, n = data.length;
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    const cnt = {0: 0, 1: 0, 2: 0, 3: 0};
    let sumPrem = 0, sumPP = 0;
    data.forEach(c => {
        if (cnt[c.cluster] !== undefined) cnt[c.cluster]++;
        sumPrem += Number(c.prem) || 0;
        sumPP += (Number(c.claimAmt) || 0) / 3.0;          // phí thuần kỳ vọng/năm = bồi thường 3 năm / 3
    });
    [0, 1, 2, 3].forEach(k => {
        set(`kpi-c${k}-n`, cnt[k].toLocaleString('vi-VN'));
        set(`kpi-c${k}-p`, `${(cnt[k] / n * 100).toFixed(1)}% Tỷ Trọng Danh Mục`);
    });
    set('kpi-highrisk', (cnt[2] + cnt[3]).toLocaleString('en-US'));
    set('kpi-total-n', n.toLocaleString('vi-VN'));
    set('kpi-total-n2', n.toLocaleString('vi-VN'));
    set('kpi-outliers', data.filter(c => c.outlier).length.toLocaleString('vi-VN'));
    set('kpi-avgprem', `${(sumPrem / n).toFixed(2)}M`);
    set('kpi-pp', `${(sumPP / 1000).toFixed(3)} Tỷ VNĐ`);
    set('kpi-cp', `${(sumPrem / 1000).toFixed(3)} Tỷ VNĐ`);
    set('kpi-cp-sub', `∑ CP_final (${n.toLocaleString('vi-VN')} xe)`);
    set('kpi-lr', `${(sumPP / sumPrem * 100).toFixed(2)}%`);
    set('kpi-gross', `${(sumPrem * 1.1 / 1000).toFixed(3)} Tỷ VNĐ`);
}
document.addEventListener('DOMContentLoaded', syncPortfolioKPIs);


function predictKMeansCluster(x) {
    if (typeof KMEANS_MODEL === 'undefined') return null;
    const M = KMEANS_MODEL;
    const enc = (col, v) => { const i = M.encoders[col].indexOf(v); return i >= 0 ? i : 0; };
    const raw = {
        vehicle_type: enc('vehicle_type', x.vtype),
        vehicle_age_yr: x.vage, engine_capacity_cc: x.engine, vehicle_value_m: x.value,
        driver_age: x.dage, driving_exp_yr: x.exp, n_claims_3yr: x.claims, claim_amount_m: x.claimAmt,
        usage_type: enc('usage_type', x.usage), annual_km: x.km,
        has_dashcam: x.hasDashcam ? 1 : 0, has_insurance_history: x.hasHistory ? 1 : 0
    };
    const z = M.features.map((f, i) => ((Number(raw[f]) || 0) - M.mean[i]) / M.scale[i]);
    let best = 0, bestD = Infinity;
    M.centroids.forEach((c, k) => {
        const d = c.reduce((s, v, i) => s + (z[i] - v) ** 2, 0);
        if (d < bestD) { bestD = d; best = k; }
    });
    // DBSCAN: chiếu PCA 2D, là điểm thuộc cụm nếu nằm trong bán kính eps của ít nhất một điểm lõi
    const zc = z.map((v, i) => v - M.pcaMean[i]);
    const p = M.pcaComponents.map(comp => comp.reduce((s, w, i) => s + w * zc[i], 0));
    const eps2 = M.dbscanEps ** 2;
    const inDense = M.dbscanCore.some(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 <= eps2);
    return { cluster: best, outlier: !inDense, pca: p };
}
