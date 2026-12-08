/* =====================================================================
 * AutoInsure – Kết nối Trợ lý AI với Google Gemini API
 * - Người dùng tự nhập API key của mình (tạo tại Google AI Studio).
 * - Key chỉ lưu trên trình duyệt của người dùng và gửi thẳng tới Google,
 *   không đi qua máy chủ nào khác.
 * - Khi chưa có key hoặc khi gọi API lỗi: tự động quay về bộ trả lời
 *   theo từ khóa có sẵn trong app.js (window.getChatbotAnswer).
 * - Nạp file này SAU app.js.
 * ===================================================================== */
(function () {
    "use strict";

    const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
    const DEFAULT_MODEL = "gemini-flash-latest";
    const KEY_STORE = "autoinsure_gemini_key";
    const MODEL_STORE = "autoinsure_gemini_model";
    const MAX_TURNS = 8;              // số lượt hội thoại gần nhất gửi kèm
    const history = [];               // [{role:'user'|'model', text}]
    let busy = false;

    // ---------------- Lưu trữ key (an toàn khi trình duyệt chặn storage) ----------------
    function storeGet(k) {
        try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ""; } catch (e) { return ""; }
    }
    function storeSet(k, v, remember) {
        try {
            localStorage.removeItem(k); sessionStorage.removeItem(k);
            if (v) (remember ? localStorage : sessionStorage).setItem(k, v);
        } catch (e) { /* bỏ qua: key chỉ tồn tại trong bộ nhớ trang */ }
    }
    function isRemembered() {
        try { return !!localStorage.getItem(KEY_STORE); } catch (e) { return false; }
    }
    let memKey = storeGet(KEY_STORE);
    let memModel = storeGet(MODEL_STORE) || DEFAULT_MODEL;

    // ---------------- Tiện ích hiển thị ----------------
    function esc(s) {
        return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }
    // Chuyển Markdown đơn giản của Gemini sang HTML (đã escape trước để chống chèn mã)
    function mdToHtml(md) {
        const lines = esc(md).split(/\r?\n/);
        let html = "", inUl = false, inOl = false;
        const inline = t => t
            .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
            .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>")
            .replace(/`([^`]+)`/g, "<code>$1</code>");
        const close = () => { if (inUl) { html += "</ul>"; inUl = false; } if (inOl) { html += "</ol>"; inOl = false; } };
        for (const raw of lines) {
            const line = raw.trimEnd();
            let m;
            if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) {
                if (!inUl) { close(); html += '<ul style="padding-left:18px;margin:4px 0;">'; inUl = true; }
                html += `<li>${inline(m[1])}</li>`;
            } else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
                if (!inOl) { close(); html += '<ol style="padding-left:20px;margin:4px 0;">'; inOl = true; }
                html += `<li>${inline(m[1])}</li>`;
            } else if ((m = line.match(/^#{1,6}\s+(.*)$/))) {
                close(); html += `<p style="margin:6px 0 4px;font-weight:700;color:#1e3a8a;">${inline(m[1])}</p>`;
            } else if (line.trim() === "") {
                close();
            } else {
                close(); html += `<p style="margin:0 0 6px 0;">${inline(line)}</p>`;
            }
        }
        close();
        return `<div style="line-height:1.65;">${html}</div>`;
    }
    function htmlToText(h) {
        const div = document.createElement("div");
        div.innerHTML = h;
        return (div.innerText || div.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
    }
    function aiBadge(model) {
        return `<div style="font-size:11px;color:#64748b;margin-top:6px;"><i class="fa-solid fa-wand-magic-sparkles"></i> Trả lời bởi Google Gemini (${esc(model)}) – nội dung AI tạo ra có thể sai, cần đối chiếu điều khoản chính thức.</div>`;
    }
    function fallbackNote(reason) {
        return `<div style="font-size:11.5px;color:#b45309;background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:6px 8px;margin-bottom:8px;">
<i class="fa-solid fa-triangle-exclamation"></i> ${esc(reason)} – đang trả lời bằng chế độ từ khóa có sẵn.</div>`;
    }

    // ---------------- Dữ liệu ngữ cảnh gửi cho Gemini ----------------
    function dataset() {
        return (typeof clusteredDataset !== "undefined" && Array.isArray(clusteredDataset)) ? clusteredDataset : [];
    }
    function portfolioSummary() {
        const d = dataset(); if (!d.length) return "";
        const tiers = ["Rủi ro Thấp", "Rủi ro Trung bình thấp", "Rủi ro Trung bình cao", "Rủi ro Rất cao"];
        const lines = tiers.map(t => {
            const g = d.filter(c => c.tier === t); if (!g.length) return "";
            const avg = k => g.reduce((s, c) => s + (Number(c[k]) || 0), 0) / g.length;
            const types = {}; g.forEach(c => { types[c.type] = (types[c.type] || 0) + 1; });
            const mix = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(", ");
            return `- Cụm ${g[0].cluster} – ${t}: ${g.length} hồ sơ; loại xe chính: ${mix}; giá trị xe TB ${avg("val").toFixed(0)} triệu; ` +
                   `số lần bồi thường 3 năm TB ${avg("claims").toFixed(1)}; km/năm TB ${avg("km").toFixed(0)}; phí TB ${avg("prem").toFixed(2)} triệu/năm.`;
        }).filter(Boolean);
        const sumPrem = d.reduce((s, c) => s + (Number(c.prem) || 0), 0);
        const sumPP = d.reduce((s, c) => s + (Number(c.claimAmt) || 0) / 3, 0);
        return `DANH MỤC (bộ dữ liệu thực hành Bài toán 1, ${d.length} xe; K-Means K=4, Silhouette 0,205; cụm đánh số theo bồi thường TB tăng dần):\n${lines.join("\n")}\n` +
               `- Tổng phí ${(sumPrem / 1000).toFixed(3)} tỷ đồng/năm; phí thuần kỳ vọng ${(sumPP / 1000).toFixed(3)} tỷ; tỷ lệ tổn thất ${(sumPP / sumPrem * 100).toFixed(2)}%.\n` +
               `- Loss Ratio theo cụm: Cụm 0 23,8%; Cụm 1 13,4%; Cụm 2 24,8%; Cụm 3 78,0% (gần ngưỡng báo động 80%).\n` +
               `- Đề xuất giải pháp theo cụm: Cụm 0 duy trì biểu phí thấp, ưu đãi gia hạn hoặc combo; Cụm 1 đang thu quá cao, giảm 15–20%; Cụm 2 giữ biểu phí chuẩn; Cụm 3 tăng 25–35%, bắt buộc camera, khấu trừ khoảng 5 triệu/vụ.\n` +
               `- DBSCAN trên PCA 2D (eps 0,5, min_samples 10) gắn cờ ${d.filter(c => c.outlier).length} hồ sơ ngoại lai (2,9%), phần lớn thuộc Cụm 3; đây là cờ đỏ để giám định, không phải kết luận gian lận.`;
    }
    let kbCache = null;
    function knowledgeBase() {
        if (kbCache !== null) return kbCache;
        const topics = [["Bảo hiểm thủy kích, ngập nước", "thủy kích"], ["Bảo hiểm TNDS bắt buộc", "trách nhiệm dân sự"],
            ["Mức miễn thường", "miễn thường"], ["Mất cắp bộ phận", "mất cắp"], ["Bảo hiểm xe điện và pin", "xe điện"],
            ["Gara chính hãng, khấu hao phụ tùng", "gara"], ["Giảm phí, NCD", "giảm phí"], ["Bảo hiểm người ngồi trên xe", "người ngồi"],
            ["Hồ sơ, giấy tờ bồi thường", "giấy tờ"], ["Quy trình và thời gian bồi thường", "quy trình"],
            ["Điều khoản loại trừ", "loại trừ"], ["Mẹo đẩy nhanh bồi thường", "mẹo"]];
        const parts = [];
        if (typeof window.getChatbotAnswer === "function") {
            for (const [name, kw] of topics) {
                try {
                    const t = htmlToText(window.getChatbotAnswer(kw));
                    if (t && !/đã nhận thắc mắc/i.test(t)) parts.push(`### ${name}\n${t}`);
                } catch (e) { /* bỏ qua chủ đề lỗi */ }
            }
        }
        kbCache = parts.join("\n\n");
        return kbCache;
    }
    function customerContext(q) {
        const m = q.match(/KH-?(?:LAB-?)?\s?(\d{1,6})/i) || q.match(/#\s?(\d{1,6})\b/);
        if (!m) return "";
        const id = "KH-LAB-" + String(parseInt(m[1], 10)).padStart(4, "0");
        const c = dataset().find(x => String(x.id).toUpperCase() === id);
        if (!c) return `Người dùng hỏi mã ${id} nhưng không có trong danh mục.`;
        return `HỒ SƠ KHÁCH HÀNG ${c.id} (giả lập): loại xe ${c.type}, hãng ${c.brand}, giá trị ${c.val} triệu, dung tích ${c.cc} cc, ` +
               `tuổi xe ${c.vage} năm, tuổi người lái ${c.dage}, kinh nghiệm ${c.exp} năm, mục đích ${c.usage}, khu vực ${c.region}, ` +
               `${c.km} km/năm, bồi thường 3 năm: ${c.claims} lần – ${c.claimAmt} triệu, camera hành trình: ${c.dashcam ? "có" : "không"}, ` +
               `lịch sử không bồi thường: ${c.history ? "có" : "không"}, phí hiện tại ${c.prem} triệu/năm, thuộc Cụm ${c.cluster} – ${c.tier}${c.outlier ? ", bị DBSCAN gắn cờ ngoại lai" : ""}.`;
    }
    function pricingContext() {
        const g = id => { const el = document.getElementById(id); return el ? el.textContent.replace(/\s+/g, " ").trim() : ""; };
        const fin = g("res-final-premium"); if (!fin) return "";
        return `KẾT QUẢ TÍNH PHÍ GẦN NHẤT Ở TAB ĐỊNH PHÍ: phí đề xuất ${fin} triệu/năm (${g("res-monthly-premium")}); ` +
               `nhóm ${g("res-cluster-name")}; điểm rủi ro ${g("res-risk-score")}; mô tả: ${g("res-cluster-desc")}.`;
    }
    function systemPrompt() {
        return [
            "Bạn là Trợ lý ảo AutoInsure – nền tảng giảng dạy về bảo hiểm xe cơ giới của Viện Công nghệ Tài chính, Trường Đại học Đại Nam.",
            "Quy tắc trả lời:",
            "1. Luôn trả lời bằng tiếng Việt, ngắn gọn, rõ ràng, dùng gạch đầu dòng khi liệt kê.",
            "2. Chỉ trả lời các chủ đề bảo hiểm (ưu tiên bảo hiểm xe cơ giới), định phí, rủi ro, bồi thường và các chức năng của nền tảng. Câu hỏi ngoài phạm vi: lịch sự từ chối.",
            "3. Ưu tiên dựa trên TÀI LIỆU THAM KHẢO và DỮ LIỆU được cung cấp bên dưới. Không tự bịa số liệu, điều khoản, mức phí hay văn bản pháp luật cụ thể; nếu không chắc, nói rõ cần đối chiếu quy tắc bảo hiểm của doanh nghiệp và quy định hiện hành.",
            "4. Toàn bộ khách hàng, số liệu trên nền tảng là DỮ LIỆU GIẢ LẬP phục vụ học tập; khi phân tích hồ sơ hãy nhắc điều này ngắn gọn.",
            "5. Khi được cung cấp hồ sơ khách hàng hoặc kết quả tính phí, hãy giải thích vì sao khách thuộc nhóm rủi ro đó và các yếu tố làm tăng/giảm phí, kèm khuyến nghị nghiệp vụ.",
            "6. Không yêu cầu người dùng cung cấp thông tin cá nhân thật (số CCCD, số điện thoại, biển số thật...).",
            "", portfolioSummary(), "", "TÀI LIỆU THAM KHẢO (kịch bản tư vấn của nền tảng):", knowledgeBase()
        ].join("\n");
    }

    // ---------------- Gọi Gemini API ----------------
    async function callGemini(question) {
        const extra = [customerContext(question),
                       /phí|rủi ro|định giá|tính|kết quả/i.test(question) ? pricingContext() : ""].filter(Boolean).join("\n");
        const userText = extra ? `${question}\n\n[DỮ LIỆU KÈM THEO]\n${extra}` : question;
        const contents = history.slice(-MAX_TURNS * 2).map(h => ({ role: h.role, parts: [{ text: h.text }] }));
        contents.push({ role: "user", parts: [{ text: userText }] });
        const res = await fetch(`${API_BASE}/models/${encodeURIComponent(memModel)}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": memKey },
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt() }] },
                contents,
                generationConfig: { temperature: 0.4, maxOutputTokens: 1500 }
            })
        });
        let data = {};
        try { data = await res.json(); } catch (e) { /* phản hồi rỗng */ }
        if (!res.ok) {
            const msg = (data.error && data.error.message) || "";
            const st = (data.error && data.error.status) || "";
            if (res.status === 400 && /API key/i.test(msg)) throw new Error("API key không hợp lệ");
            if (res.status === 403) throw new Error("API key không có quyền dùng Gemini API hoặc khu vực chưa được hỗ trợ");
            if (res.status === 404) throw new Error(`Không tìm thấy model “${memModel}” – hãy bấm Kiểm tra để chọn model khác`);
            if (res.status === 429 || st === "RESOURCE_EXHAUSTED") throw new Error("Đã vượt hạn mức gọi API (quota) – thử lại sau ít phút");
            throw new Error(`Lỗi Gemini API (${res.status}${msg ? ": " + msg.slice(0, 120) : ""})`);
        }
        const cand = data.candidates && data.candidates[0];
        const text = cand && cand.content && Array.isArray(cand.content.parts)
            ? cand.content.parts.filter(p => p.text && !p.thought).map(p => p.text).join("").trim() : "";
        if (!text) {
            const why = (data.promptFeedback && data.promptFeedback.blockReason) || (cand && cand.finishReason) || "không có nội dung";
            throw new Error(`Gemini không trả lời (${why})`);
        }
        history.push({ role: "user", text: question }, { role: "model", text });
        if (history.length > MAX_TURNS * 2) history.splice(0, history.length - MAX_TURNS * 2);
        return text;
    }

    // ---------------- Gửi câu hỏi (thay thế hàm cũ trong app.js) ----------------
    function showTyping() {
        const win = document.getElementById("chat-window"); if (!win) return null;
        const el = document.createElement("div");
        el.className = "chat-message bot"; el.id = "gemini-typing";
        el.innerHTML = '<div class="message-bubble"><i class="fa-solid fa-spinner fa-spin"></i> Gemini đang soạn câu trả lời...</div>';
        win.appendChild(el); win.scrollTop = win.scrollHeight;
        return el;
    }
    async function handleQuestion(question) {
        if (!question || busy) return;
        window.appendChatMessage(esc(question), "user");
        const ruleAnswer = () => (typeof window.getChatbotAnswer === "function" ? window.getChatbotAnswer(question) : "");
        if (!memKey) {
            setTimeout(() => window.appendChatMessage(ruleAnswer(), "bot"), 150);
            return;
        }
        busy = true; setSendEnabled(false);
        const typing = showTyping();
        try {
            const text = await callGemini(question);
            if (typing) typing.remove();
            window.appendChatMessage(mdToHtml(text) + aiBadge(memModel), "bot");
            setStatus("ok", `Đang dùng Gemini (${memModel})`);
        } catch (err) {
            if (typing) typing.remove();
            const reason = err && err.message ? err.message : "Không kết nối được Gemini";
            window.appendChatMessage(fallbackNote(reason) + ruleAnswer(), "bot");
            setStatus("err", reason);
        } finally {
            busy = false; setSendEnabled(true);
        }
    }
    window.sendChatMessage = function () {
        const input = document.getElementById("chat-input"); if (!input) return;
        const q = input.value.trim(); if (!q) return;
        input.value = "";
        handleQuestion(q);
    };
    window.askQuickQuestion = function (btn) {
        const q = btn ? (btn.textContent || btn.innerText || "").trim() : "";
        handleQuestion(q);
    };

    // ---------------- Bảng cài đặt API key ----------------
    function setSendEnabled(on) {
        const b = document.getElementById("chat-send-btn"); if (b) b.disabled = !on;
    }
    function setStatus(kind, text) {
        const el = document.getElementById("gemini-status"); if (!el) return;
        const color = kind === "ok" ? "#059669" : kind === "err" ? "#dc2626" : "#64748b";
        el.innerHTML = `<i class="fa-solid fa-circle" style="font-size:8px;color:${color};"></i> ${esc(text)}`;
        const ind = document.querySelector("#tab-chatbot .status-indicator");
        if (ind) ind.innerHTML = memKey
            ? '<i class="fa-solid fa-circle text-success" style="font-size:8px;"></i> Chế độ AI Gemini'
            : '<i class="fa-solid fa-circle" style="font-size:8px;color:#94a3b8;"></i> Chế độ từ khóa';
    }
    async function testKey() {
        const keyEl = document.getElementById("gemini-key");
        const key = (keyEl && keyEl.value.trim()) || memKey;
        if (!key) { setStatus("err", "Chưa nhập API key"); return; }
        setStatus("idle", "Đang kiểm tra kết nối...");
        try {
            const res = await fetch(`${API_BASE}/models?pageSize=200`, { headers: { "x-goog-api-key": key } });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
            const names = (data.models || [])
                .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
                .map(m => m.name.replace(/^models\//, ""))
                .filter(n => /gemini/i.test(n));
            const dl = document.getElementById("gemini-model-list");
            if (dl) dl.innerHTML = names.map(n => `<option value="${esc(n)}">`).join("");
            const sel = document.getElementById("gemini-model");
            if (sel && names.length && !names.includes(sel.value)) {
                sel.value = names.find(n => n === DEFAULT_MODEL) || names.find(n => /flash/i.test(n) && !/lite|image|tts|live|audio/i.test(n)) || names[0];
            }
            setStatus("ok", `Kết nối thành công – ${names.length} model khả dụng`);
        } catch (e) {
            setStatus("err", "Kiểm tra thất bại: " + (/API key/i.test(e.message) ? "API key không hợp lệ" : e.message.slice(0, 120)));
        }
    }
    function saveKey() {
        const key = document.getElementById("gemini-key").value.trim();
        const model = document.getElementById("gemini-model").value.trim() || DEFAULT_MODEL;
        const remember = document.getElementById("gemini-remember").checked;
        memKey = key; memModel = model;
        storeSet(KEY_STORE, key, remember); storeSet(MODEL_STORE, model, true);
        history.length = 0;
        setStatus(key ? "ok" : "idle", key ? `Đã lưu – đang dùng Gemini (${model})` : "Chưa có API key – đang dùng chế độ từ khóa");
    }
    function clearKey() {
        memKey = ""; storeSet(KEY_STORE, "", false);
        const k = document.getElementById("gemini-key"); if (k) k.value = "";
        history.length = 0;
        setStatus("idle", "Đã xóa API key – đang dùng chế độ từ khóa");
    }

    function buildPanel() {
        const card = document.querySelector("#tab-chatbot .chat-module");
        if (!card || document.getElementById("gemini-panel")) return;
        const panel = document.createElement("details");
        panel.id = "gemini-panel"; panel.className = "gemini-panel";
        if (!memKey) panel.open = true;
        panel.innerHTML = `
<summary><i class="fa-solid fa-key"></i> Kết nối Google Gemini AI <span id="gemini-status" class="gemini-status"></span></summary>
<div class="gemini-body">
  <div class="gemini-row">
    <label for="gemini-key">Gemini API key của bạn</label>
    <input type="password" id="gemini-key" placeholder="Dán API key tạo tại Google AI Studio (aistudio.google.com)" autocomplete="off" spellcheck="false" />
    <button type="button" class="gemini-btn ghost" id="gemini-toggle" title="Hiện/ẩn key"><i class="fa-solid fa-eye"></i></button>
  </div>
  <div class="gemini-row">
    <label for="gemini-model">Model</label>
    <input type="text" id="gemini-model" list="gemini-model-list" value="${esc(memModel)}" spellcheck="false" />
    <datalist id="gemini-model-list"><option value="gemini-flash-latest"><option value="gemini-flash-lite-latest"><option value="gemini-pro-latest"></datalist>
  </div>
  <div class="gemini-row gemini-actions">
    <label class="gemini-check"><input type="checkbox" id="gemini-remember" ${isRemembered() ? "checked" : ""}/> Ghi nhớ key trên trình duyệt này</label>
    <button type="button" class="gemini-btn" id="gemini-test"><i class="fa-solid fa-plug-circle-check"></i> Kiểm tra</button>
    <button type="button" class="gemini-btn primary" id="gemini-save"><i class="fa-solid fa-floppy-disk"></i> Lưu & dùng</button>
    <button type="button" class="gemini-btn danger" id="gemini-clear"><i class="fa-solid fa-trash"></i> Xóa key</button>
  </div>
  <p class="gemini-note"><i class="fa-solid fa-shield-halved"></i> Key chỉ lưu trên trình duyệt của bạn và được gửi thẳng tới Google, không gửi về máy chủ nào khác.
  Không tick “Ghi nhớ” thì key tự xóa khi đóng trình duyệt. Không dùng chức năng ghi nhớ trên máy tính dùng chung (phòng máy).
  Gói miễn phí: Google có thể dùng nội dung hỏi đáp để cải tiến sản phẩm – <strong>không nhập thông tin cá nhân thật</strong>.
  Dữ liệu khách hàng trên nền tảng là dữ liệu giả lập.</p>
</div>`;
        const header = card.querySelector(".card-header");
        header ? header.insertAdjacentElement("afterend", panel) : card.prepend(panel);
        document.getElementById("gemini-key").value = memKey;
        document.getElementById("gemini-save").onclick = saveKey;
        document.getElementById("gemini-clear").onclick = clearKey;
        document.getElementById("gemini-test").onclick = testKey;
        document.getElementById("gemini-toggle").onclick = function () {
            const k = document.getElementById("gemini-key");
            k.type = k.type === "password" ? "text" : "password";
            this.innerHTML = k.type === "password" ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
        };
        const send = document.getElementById("chat-send-btn"); if (send) send.onclick = window.sendChatMessage;
        setStatus(memKey ? "ok" : "idle", memKey ? `Đang dùng Gemini (${memModel})` : "Chưa có API key – đang dùng chế độ từ khóa");
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", buildPanel);
    else buildPanel();
})();
