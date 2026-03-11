/* ════════════════════════════════════════════════════════
   NexRate — app.js
   ASP.NET MVC ile kullanım için tam hazır frontend JS
   API: ExchangeRate-API (https://www.exchangerate-api.com)
   ════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────
//  CONFIG — BU HİSSƏNİ DƏYİŞ
// ─────────────────────────────────────────────
const CONFIG = {
    // ExchangeRate-API KEY buraya (https://www.exchangerate-api.com qeydiyyat → FREE plan)
    API_KEY: "be540835b23ca999b679b484",

    // ASP.NET MVC ilə server tərəfdən çağırmaq üçün:
    // USE_MVC_PROXY: true edin, API_KEY gizli qalar
    USE_MVC_PROXY: false,
    MVC_PROXY_URL: "/Currency/Latest",   // CurrencyController -> Latest(string base)
    MVC_PRODUCTS_URL: "/Product",        // ProductController -> Index, Create, Delete

    BASE_URL: "https://v6.exchangerate-api.com/v6",
};

// ─────────────────────────────────────────────
//  VALYUTA METADATASİ (ad + bayraq emoji)
// ─────────────────────────────────────────────
const CURRENCY_META = {
    USD: { name: "ABŞ Dolları", flag: "🇺🇸" },
    EUR: { name: "Avro", flag: "🇪🇺" },
    GBP: { name: "Britaniya Funtu", flag: "🇬🇧" },
    AZN: { name: "Azərbaycan Manatı", flag: "🇦🇿" },
    RUB: { name: "Rus Rublu", flag: "🇷🇺" },
    TRY: { name: "Türk Lirəsi", flag: "🇹🇷" },
    JPY: { name: "Yapon Yeni", flag: "🇯🇵" },
    CNY: { name: "Çin Yuanı", flag: "🇨🇳" },
    CHF: { name: "İsveçrə Frankı", flag: "🇨🇭" },
    CAD: { name: "Kanada Dolları", flag: "🇨🇦" },
    AUD: { name: "Avstraliya Dolları", flag: "🇦🇺" },
    SAR: { name: "Səudiyyə Riyalı", flag: "🇸🇦" },
    AED: { name: "BƏƏ Dirhəmi", flag: "🇦🇪" },
    KZT: { name: "Qazaxıstan Tengesi", flag: "🇰🇿" },
    GEL: { name: "Gürcüstan Larisi", flag: "🇬🇪" },
    UAH: { name: "Ukrayna Qrivnası", flag: "🇺🇦" },
    PLN: { name: "Polşa Zlotısı", flag: "🇵🇱" },
    SEK: { name: "İsveç Kronası", flag: "🇸🇪" },
    NOK: { name: "Norveç Kronası", flag: "🇳🇴" },
    DKK: { name: "Danimarka Kronası", flag: "🇩🇰" },
};

const POPULAR_PAIRS = [
    { from: "USD", to: "AZN" },
    { from: "EUR", to: "AZN" },
    { from: "GBP", to: "AZN" },
    { from: "USD", to: "EUR" },
    { from: "TRY", to: "AZN" },
    { from: "RUB", to: "AZN" },
];

const CRYPTO_CURRENCIES = ["BTC", "ETH", "BNB", "XRP", "USDT", "SOL"];

// ─────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────
let state = {
    rates: {},     // { USD: { AZN: 1.7, EUR: 0.93, ... } }
    baseLoaded: null,   // son yüklənmiş base
    products: [],     // məhsullar (mock / DB-dən gəlir)
    prodPage: 1,
    prodPerPage: 6,
    prodFilter: "",
    displayCurrency: "AZN",
    miniChartInstance: null,
};

// ─────────────────────────────────────────────
//  DOM REFS
// ─────────────────────────────────────────────
const $ = id => document.getElementById(id);
const amountEl = $("amount");
const fromEl = $("fromCurrency");
const toEl = $("toCurrency");
const resultEl = $("result");
const convertBtn = $("convertBtn");
const swapBtn = $("swapBtn");
const rateChip = $("rateChip");
const rateBadge = $("rateBadge") || {};
const fromFlag = $("fromFlag");
const toFlag = $("toFlag");
const copyBtn = $("copyBtn");
const apiStatus = $("apiStatus");
const apiStatusText = $("apiStatusText");
const lastUpdate = $("lastUpdate");
const popularList = $("popularList");
const ratesBody = $("ratesBody");
const rateSearch = $("rateSearch");
const productsGrid = $("productsGrid");
const productSearch = $("productSearch");
const productCurSel = $("productCurrency");
const prodPagination = $("prodPagination");
const ticker = $("ticker");
const footerRate = $("footerRateDisplay");
const aocCurrency = $("aocCurrency");
const aocResult = $("aocResult");
const openAddModal = $("openAddModal");
const closeModal = $("closeModal");
const cancelModal = $("cancelModal");
const addModal = $("addModal");
const saveProduct = $("saveProduct");
const toastEl = $("toast");
const themeToggle = $("themeToggle");
const hamburger = $("hamburger");
const navMobile = $("navMobile");
const navbar = $("navbar");

// ═════════════════════════════════════════════
//  1. INIT
// ═════════════════════════════════════════════
async function init() {
    animateCounters();
    drawBgCanvas();
    updateYear();
    loadMockProducts();

    try {
        await loadRates("USD");
        populateSelects();
        fromEl.value = "USD";
        toEl.value = "AZN";
        await convert();
        renderPopularList();
        buildRatesTable("all");
        buildTicker();
        renderMiniChart();
        setInterval(buildTicker, 60000);
        setInterval(() => loadRates(fromEl.value), 300000); // 5 dəqiqə
    } catch (e) {
        setApiStatus(false, "Xəta: " + e.message);
        console.error(e);
    }
}

// ═════════════════════════════════════════════
//  2. API
// ═════════════════════════════════════════════
async function loadRates(base) {
    let url;
    if (CONFIG.USE_MVC_PROXY) {
        url = `${CONFIG.MVC_PROXY_URL}?base=${base}`;
    } else {
        url = `${CONFIG.BASE_URL}/${CONFIG.API_KEY}/latest/${base}`;
    }

    setApiStatus(null, "Yüklənir...");
    const res = await fetch(url);
    const data = await res.json();
    if (data.result !== "success") throw new Error(data["error-type"] || "API xətası");
    if (!state.rates[base]) state.rates[base] = {};
    state.rates[base] = data.conversion_rates;
    state.baseLoaded = base;
    setApiStatus(true, "Aktiv");
    return state.rates[base];
}

function getRate(from, to) {
    if (state.rates[from] && state.rates[from][to]) {
        return state.rates[from][to];
    }
    if (state.rates["USD"] && state.rates["USD"][from] && state.rates["USD"][to]) {
        return state.rates["USD"][to] / state.rates["USD"][from];
    }
    return null;
}

// ═════════════════════════════════════════════
//  3. SELECTS
// ═════════════════════════════════════════════
const POPULAR_LIST = ["USD", "EUR", "GBP", "AZN", "RUB", "TRY", "JPY", "CNY", "CHF", "CAD", "AUD", "AED", "SAR"];

function populateSelects() {
    const all = Object.keys(state.rates["USD"] || {}).sort();
    const popular = POPULAR_LIST.filter(c => all.includes(c));
    const rest = all.filter(c => !POPULAR_LIST.includes(c));

    [fromEl, toEl].forEach(sel => {
        sel.innerHTML = "";
        const grp1 = document.createElement("optgroup");
        grp1.label = "── Populyar ──";
        popular.forEach(c => {
            const o = document.createElement("option");
            o.value = c;
            o.textContent = `${CURRENCY_META[c]?.flag || ""} ${c} — ${CURRENCY_META[c]?.name || c}`;
            grp1.appendChild(o);
        });
        const grp2 = document.createElement("optgroup");
        grp2.label = "── Digər ──";
        rest.forEach(c => {
            const o = document.createElement("option");
            o.value = c;
            o.textContent = `${c}`;
            grp2.appendChild(o);
        });
        sel.appendChild(grp1);
        sel.appendChild(grp2);
    });
}

// ═════════════════════════════════════════════
//  4. CONVERT
// ═════════════════════════════════════════════
async function convert() {
    const amount = parseFloat(amountEl.value);
    const from = fromEl.value;
    const to = toEl.value;

    if (!from || !to) return;

    convertBtn.classList.add("loading");
    $("btnLoader").style.display = "block";

    try {
        if (!state.rates[from]) await loadRates(from);
        const rate = getRate(from, to);
        if (rate === null) throw new Error("Məzənnə tapılmadı");

        const output = !isNaN(amount) ? (amount * rate) : 0;
        resultEl.value = output.toFixed(4);
        rateChip.textContent = `1 ${from} = ${rate.toFixed(6)} ${to}`;
        lastUpdate.textContent = `⟳ ${new Date().toLocaleTimeString("az-AZ")}`;

        // Flags
        fromFlag.textContent = CURRENCY_META[from]?.flag || "🏳";
        toFlag.textContent = CURRENCY_META[to]?.flag || "🏳";

        // About section live card
        if (aocCurrency) {
            aocCurrency.textContent = `1 ${from}`;
            aocResult.textContent = `${rate.toFixed(4)} ${to}`;
        }

        // Footer rate
        const usdAzn = getRate("USD", "AZN");
        if (footerRate && usdAzn) footerRate.textContent = `USD/AZN: ${usdAzn.toFixed(4)}`;

    } catch (e) {
        resultEl.value = "Xəta";
        showToast("❌ " + e.message, "error");
    } finally {
        convertBtn.classList.remove("loading");
        $("btnLoader").style.display = "none";
    }
}

// ═════════════════════════════════════════════
//  5. POPULAR LIST (sidebar)
// ═════════════════════════════════════════════
function renderPopularList() {
    if (!popularList) return;
    popularList.innerHTML = "";
    POPULAR_PAIRS.forEach(pair => {
        const rate = getRate(pair.from, pair.to);
        if (!rate) return;
        const change = (Math.random() * 2 - 1).toFixed(2); // Mock change; real app → historical API
        const dir = change >= 0 ? "up" : "down";
        const div = document.createElement("div");
        div.className = "pop-item";
        div.innerHTML = `
      <span class="pop-pair">
        ${CURRENCY_META[pair.from]?.flag || ""} ${pair.from} / ${pair.to}
      </span>
      <div style="text-align:right">
        <div class="pop-rate">${rate.toFixed(4)}</div>
        <div class="pop-change ${dir}">${change >= 0 ? "+" : ""}${change}%</div>
      </div>`;
        div.addEventListener("click", () => {
            fromEl.value = pair.from;
            toEl.value = pair.to;
            convert();
            document.getElementById("converter").scrollIntoView({ behavior: "smooth" });
        });
        popularList.appendChild(div);
    });
}

// ═════════════════════════════════════════════
//  6. RATES TABLE
// ═════════════════════════════════════════════
const RATE_TABLE_CURRENCIES = [
    "USD", "EUR", "GBP", "RUB", "TRY", "JPY", "CNY", "CHF", "CAD", "AUD", "AED", "SAR", "KZT", "GEL", "UAH", "PLN", "SEK", "NOK", "DKK"
];

function buildRatesTable(filter) {
    if (!ratesBody) return;
    const aznRates = state.rates["USD"];
    if (!aznRates) return;

    let currencies = RATE_TABLE_CURRENCIES;
    if (filter === "popular") currencies = POPULAR_LIST.filter(c => c !== "AZN");
    if (filter === "crypto") currencies = CRYPTO_CURRENCIES;

    const query = rateSearch ? rateSearch.value.toLowerCase() : "";
    const list = currencies.filter(c =>
        c.toLowerCase().includes(query) ||
        (CURRENCY_META[c]?.name || "").toLowerCase().includes(query)
    );

    ratesBody.innerHTML = "";
    const aznBase = aznRates["AZN"] || 1;

    list.forEach((c, i) => {
        if (!aznRates[c]) return;
        const rateInAzn = aznBase / aznRates[c];
        const change = (Math.random() * 4 - 2).toFixed(2); // mock; real: history endpoint
        const dir = parseFloat(change) > 0 ? "up" : parseFloat(change) < 0 ? "down" : "flat";
        const tr = document.createElement("tr");
        tr.style.animationDelay = `${i * 0.04}s`;
        tr.innerHTML = `
      <td><span class="cur-code">${CURRENCY_META[c]?.flag || ""} ${c}</span></td>
      <td><span class="cur-name">${CURRENCY_META[c]?.name || c}</span></td>
      <td><span class="cur-rate">${rateInAzn.toFixed(4)}</span></td>
      <td><span class="change-badge ${dir}">${dir === "up" ? "+" : ""}${change}%</span></td>
      <td>
        <button class="use-rate-btn" data-from="${c}" data-to="AZN">İstifadə et</button>
      </td>`;
        ratesBody.appendChild(tr);
    });

    if (list.length === 0) {
        ratesBody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--muted2)">Nəticə tapılmadı</td></tr>`;
    }

    // Use buttons
    ratesBody.querySelectorAll(".use-rate-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            fromEl.value = btn.dataset.from;
            toEl.value = btn.dataset.to;
            convert();
            document.getElementById("converter").scrollIntoView({ behavior: "smooth" });
        });
    });
}

// ═════════════════════════════════════════════
//  7. TICKER
// ═════════════════════════════════════════════
function buildTicker() {
    if (!ticker) return;
    const pairs = [
        ["USD", "AZN"], ["EUR", "AZN"], ["GBP", "AZN"], ["RUB", "AZN"],
        ["TRY", "AZN"], ["USD", "EUR"], ["USD", "GBP"], ["JPY", "USD"],
        ["CHF", "USD"], ["CAD", "USD"], ["AED", "AZN"], ["SAR", "AZN"],
    ];
    let html = "";
    pairs.forEach(([f, t]) => {
        const r = getRate(f, t);
        if (!r) return;
        const chg = (Math.random() * 2 - 1).toFixed(3);
        const dir = parseFloat(chg) >= 0 ? "up" : "down";
        html += `
      <span class="tick-item">
        <span class="tick-pair">${f}/${t}</span>
        <span class="tick-sep">·</span>
        <span>${r.toFixed(4)}</span>
        <span class="tick-${dir}">${parseFloat(chg) >= 0 ? "▲" : "▼"} ${Math.abs(chg)}%</span>
      </span>`;
    });
    // Duplicate for seamless loop
    ticker.innerHTML = html + html;
}

// ═════════════════════════════════════════════
//  8. MINI CHART (Chart.js)
// ═════════════════════════════════════════════
function renderMiniChart() {
    const canvas = $("miniChart");
    if (!canvas || typeof Chart === "undefined") return;

    // Mock 7-day data (real app: call historical API endpoint)
    const labels = ["Bz", "B.", "Ç.", "Ca", "C.", "Şb", "B"];
    const base = getRate(fromEl.value, toEl.value) || 1.7;
    const data = labels.map((_, i) => +(base + (Math.random() - 0.5) * 0.05).toFixed(4));

    if (state.miniChartInstance) state.miniChartInstance.destroy();

    state.miniChartInstance = new Chart(canvas, {
        type: "line",
        data: {
            labels,
            datasets: [{
                data,
                borderColor: "#00d4ff",
                borderWidth: 2,
                pointRadius: 3,
                pointBackgroundColor: "#00d4ff",
                fill: true,
                backgroundColor: (ctx) => {
                    const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 110);
                    g.addColorStop(0, "rgba(0,212,255,0.2)");
                    g.addColorStop(1, "rgba(0,212,255,0)");
                    return g;
                },
                tension: 0.4,
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }, tooltip: {
                    backgroundColor: "#0d1220",
                    borderColor: "rgba(0,212,255,0.3)",
                    borderWidth: 1,
                    titleColor: "#8892a4",
                    bodyColor: "#00d4ff",
                }
            },
            scales: {
                x: { grid: { color: "rgba(255,255,255,0.04)" }, ticks: { color: "#4a5568", font: { size: 10 } } },
                y: { grid: { color: "rgba(255,255,255,0.04)" }, ticks: { color: "#4a5568", font: { size: 10 } } },
            }
        }
    });

    // Trend info
    const trendEl = $("trendInfo");
    if (trendEl) {
        const first = data[0], last = data[data.length - 1];
        const diff = ((last - first) / first * 100).toFixed(2);
        trendEl.innerHTML = `${fromEl.value}/${toEl.value} · <span style="color:${diff >= 0 ? 'var(--accent3)' : 'var(--red)'}">${diff >= 0 ? '+' : ''}${diff}%</span> 7 gün`;
    }
}

// ═════════════════════════════════════════════
//  9. PRODUCTS (Mock DB — MVC ile değiştir)
//  ASP.NET MVC: bu veriyi @Model ile Razor'dan inject et
//  ya da fetch('/Product/GetAll') ile al
// ═════════════════════════════════════════════
function loadMockProducts() {
    // Bu hissə ASP.NET MVC-də belə işləyəcək:
    // 1. ProductController -> GetAll() -> return Json(products)
    // 2. burада: fetch('/Product/GetAll').then(r=>r.json()).then(renderProducts)
    // Şimdilik mock data ilə başlayırıq:
    state.products = [
        { id: 1, name: "iPhone 15 Pro", category: "Elektronika", price: 1299, currency: "USD", desc: "Apple A17 Pro çip, titanium çərçivə", stock: 12 },
        { id: 2, name: "MacBook Air M3", category: "Elektronika", price: 1099, currency: "USD", desc: "24 saat batareya, 8GB RAM, 256GB SSD", stock: 5 },
        { id: 3, name: "Nike Air Max 270", category: "Geyim", price: 149, currency: "USD", desc: "Yüngül, rahat krosovka, 5 rəng seçimi", stock: 38 },
        { id: 4, name: "Samsung QLED 55\"", category: "Elektronika", price: 799, currency: "USD", desc: "4K, 120Hz, Quantum HDR 12x", stock: 7 },
        { id: 5, name: "Levi's 501 Jeans", category: "Geyim", price: 89, currency: "USD", desc: "Klassik düz kəsilmiş, 100% pambıq", stock: 54 },
        { id: 6, name: "Sony WH-1000XM5", category: "Elektronika", price: 349, currency: "USD", desc: "Industry-leading ANC, 30 saat batareya", stock: 20 },
        { id: 7, name: "Adidas Ultraboost", category: "Geyim", price: 179, currency: "USD", desc: "Boost texnologiyası, bütün gün komfort", stock: 0 },
        { id: 8, name: "iPad Pro 12.9", category: "Elektronika", price: 999, currency: "USD", desc: "M2 çip, mini-LED, ProMotion 120Hz", stock: 3 },
        { id: 9, name: "Organic Coffee 500g", category: "Qida", price: 18, currency: "USD", desc: "Efiopiya mənşəli, soyuq basılmış", stock: 99 },
        { id: 10, name: "Dyson V15 Detect", category: "Elektronika", price: 699, currency: "USD", desc: "Laser tozqaldıran, HEPA filtr", stock: 8 },
        { id: 11, name: "Ray-Ban Aviator", category: "Geyim", price: 165, currency: "USD", desc: "Klassik pilot forması, polaroid şüşə", stock: 30 },
        { id: 12, name: "Protein Shake 2kg", category: "Qida", price: 45, currency: "USD", desc: "Whey izolat, 25g protein/servinq", stock: 60 },
    ];

    renderProducts();
}

function renderProducts() {
    if (!productsGrid) return;
    const query = state.prodFilter.toLowerCase();
    const curr = state.displayCurrency;
    const filtered = state.products.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );

    const total = filtered.length;
    const start = (state.prodPage - 1) * state.prodPerPage;
    const pageData = filtered.slice(start, start + state.prodPerPage);

    productsGrid.innerHTML = "";
    pageData.forEach((prod, i) => {
        const convertedPrice = convertPrice(prod.price, prod.currency, curr);
        const stockClass = prod.stock === 0 ? "low" : prod.stock < 10 ? "low" : "good";
        const stockText = prod.stock === 0 ? "Stokda yoxdur" : `Stok: ${prod.stock}`;
        const card = document.createElement("div");
        card.className = "prod-card";
        card.style.animationDelay = `${i * 0.06}s`;
        card.innerHTML = `
      <div>
        <span class="prod-cat-badge">${prod.category}</span>
      </div>
      <div class="prod-name">${prod.name}</div>
      <div class="prod-desc">${prod.desc}</div>
      <div class="prod-price-row">
        <div>
          <div class="prod-price">${curr} ${convertedPrice}</div>
          ${curr !== prod.currency ? `<div class="prod-price-orig">${prod.currency} ${prod.price.toFixed(2)}</div>` : ""}
        </div>
        <div class="prod-stock ${stockClass}">${stockText}</div>
      </div>
      <div class="prod-actions">
        <button class="prod-btn prod-btn-primary" data-id="${prod.id}">Seçkiyə əlavə et</button>
        <button class="prod-btn prod-btn-secondary" data-del="${prod.id}">Sil</button>
      </div>`;
        productsGrid.appendChild(card);
    });

    // Buttons
    productsGrid.querySelectorAll("[data-del]").forEach(btn => {
        btn.addEventListener("click", () => deleteProduct(+btn.dataset.del));
    });
    productsGrid.querySelectorAll("[data-id]").forEach(btn => {
        btn.addEventListener("click", () => showToast("✅ Seçkiyə əlavə edildi!", "success"));
    });

    renderPagination(Math.ceil(total / state.prodPerPage));
}

function convertPrice(price, from, to) {
    if (from === to) return price.toFixed(2);
    const rate = getRate(from, to);
    return rate ? (price * rate).toFixed(2) : price.toFixed(2);
}

function renderPagination(pages) {
    if (!prodPagination) return;
    prodPagination.innerHTML = "";
    for (let i = 1; i <= pages; i++) {
        const btn = document.createElement("button");
        btn.className = `page-btn ${i === state.prodPage ? "active" : ""}`;
        btn.textContent = i;
        btn.addEventListener("click", () => {
            state.prodPage = i;
            renderProducts();
            document.getElementById("products").scrollIntoView({ behavior: "smooth" });
        });
        prodPagination.appendChild(btn);
    }
}

function deleteProduct(id) {
    // ASP.NET MVC: fetch(`/Product/Delete/${id}`, {method:'POST'}).then(...)
    state.products = state.products.filter(p => p.id !== id);
    renderProducts();
    showToast("🗑 Məhsul silindi", "success");
}

function addProductFromModal() {
    const name = $("prodName").value.trim();
    const price = parseFloat($("prodPrice").value);
    const currency = $("prodPriceCurrency").value;
    const category = $("prodCategory").options[$("prodCategory").selectedIndex].text;
    const desc = $("prodDesc").value.trim();
    const stock = parseInt($("prodStock").value) || 0;

    if (!name || isNaN(price)) { showToast("❌ Ad və qiymət tələb olunur", "error"); return; }

    const newProd = {
        id: Date.now(), name, price, currency, category, desc, stock
    };

    // ASP.NET MVC ilə:
    // fetch('/Product/Create', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': getAntiForgeryToken() },
    //   body: JSON.stringify(newProd)
    // }).then(r=>r.json()).then(p => { state.products.unshift(p); renderProducts(); });

    state.products.unshift(newProd);
    renderProducts();
    closeAddModal();
    showToast("✅ Məhsul əlavə edildi!", "success");
}

// ═════════════════════════════════════════════
//  10. HELPERS
// ═════════════════════════════════════════════
function setApiStatus(ok, text) {
    if (!apiStatus || !apiStatusText) return;
    if (ok === true) { apiStatus.classList.remove("error"); apiStatus.style.setProperty("--dot", "var(--accent3)"); }
    if (ok === false) { apiStatus.classList.add("error"); }
    apiStatusText.textContent = text;
}

function showToast(msg, type = "") {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = `toast show ${type}`;
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

function animateCounters() {
    document.querySelectorAll(".stat-num").forEach(el => {
        const target = +el.dataset.target;
        let cur = 0; const step = target / 60;
        const t = setInterval(() => {
            cur = Math.min(cur + step, target);
            el.textContent = Math.floor(cur);
            if (cur >= target) clearInterval(t);
        }, 16);
    });
}

function updateYear() {
    const el = $("currentYear");
    if (el) el.textContent = new Date().getFullYear();
}

function openAddModalFn() {
    if (addModal) addModal.classList.add("open");
}
function closeAddModal() {
    if (addModal) addModal.classList.remove("open");
    ["prodName", "prodPrice", "prodDesc", "prodStock"].forEach(id => {
        const el = $(id); if (el) el.value = "";
    });
}

// ═════════════════════════════════════════════
//  11. BACKGROUND CANVAS
// ═════════════════════════════════════════════
function drawBgCanvas() {
    const canvas = $("bgCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let particles = [];

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 60; i++) {
        particles.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            r: Math.random() * 1.5 + 0.3,
            dx: (Math.random() - 0.5) * 0.3,
            dy: (Math.random() - 0.5) * 0.3,
            a: Math.random(),
        });
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0,212,255,${p.a * 0.5})`;
            ctx.fill();
            p.x += p.dx; p.y += p.dy;
            if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
            if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
        });
        requestAnimationFrame(draw);
    }
    draw();
}

// ═════════════════════════════════════════════
//  12. EVENT LISTENERS
// ═════════════════════════════════════════════
convertBtn?.addEventListener("click", convert);
amountEl?.addEventListener("keydown", e => e.key === "Enter" && convert());
fromEl?.addEventListener("change", () => { convert(); renderMiniChart(); });
toEl?.addEventListener("change", () => { convert(); renderMiniChart(); });

swapBtn?.addEventListener("click", () => {
    [fromEl.value, toEl.value] = [toEl.value, fromEl.value];
    delete state.rates[fromEl.value];
    convert();
    renderMiniChart();
});

copyBtn?.addEventListener("click", () => {
    if (!resultEl.value) return;
    navigator.clipboard.writeText(resultEl.value)
        .then(() => showToast("📋 Kopyalandı!", "success"))
        .catch(() => showToast("Kopyalama alınmadı", "error"));
});

rateSearch?.addEventListener("input", () => {
    const activeFilter = document.querySelector(".filter-btn.active")?.dataset.filter || "all";
    buildRatesTable(activeFilter);
});

document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        buildRatesTable(btn.dataset.filter);
    });
});

productSearch?.addEventListener("input", e => {
    state.prodFilter = e.target.value;
    state.prodPage = 1;
    renderProducts();
});

productCurSel?.addEventListener("change", e => {
    state.displayCurrency = e.target.value;
    renderProducts();
});

openAddModal?.addEventListener("click", openAddModalFn);
closeModal?.addEventListener("click", closeAddModal);
cancelModal?.addEventListener("click", closeAddModal);
addModal?.addEventListener("click", e => { if (e.target === addModal) closeAddModal(); });
saveProduct?.addEventListener("click", addProductFromModal);

themeToggle?.addEventListener("click", () => {
    document.body.classList.toggle("light");
    themeToggle.textContent = document.body.classList.contains("light") ? "🌙" : "☀";
});

hamburger?.addEventListener("click", () => {
    navMobile?.classList.toggle("open");
});

navMobile?.querySelectorAll("a").forEach(a => {
    a.addEventListener("click", () => navMobile.classList.remove("open"));
});

window.addEventListener("scroll", () => {
    if (window.scrollY > 20) navbar?.classList.add("scrolled");
    else navbar?.classList.remove("scrolled");

    // Active nav link
    const sections = ["converter", "rates", "products", "about"];
    let current = "";
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el && window.scrollY >= el.offsetTop - 120) current = id;
    });
    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.getAttribute("href") === `#${current}`);
    });
});

// ═════════════════════════════════════════════
//  START
// ═════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", init);

/* ══════════════════════════════════════════════════════════════
   ASP.NET MVC — CurrencyController.cs nümunəsi:
   ══════════════════════════════════════════════════════════════

using Microsoft.AspNetCore.Mvc;

public class CurrencyController : Controller
{
    private const string Key = "YOUR_API_KEY";
    private readonly HttpClient _http;
    public CurrencyController(IHttpClientFactory f) => _http = f.CreateClient();

    public IActionResult Index() => View();

    // GET /Currency/Latest?base=USD
    public async Task<IActionResult> Latest(string base_currency = "USD")
    {
        var url  = $"https://v6.exchangerate-api.com/v6/{Key}/latest/{base_currency}";
        var json = await _http.GetStringAsync(url);
        return Content(json, "application/json");
    }
}

// ProductController.cs:
public class ProductController : Controller
{
    private readonly AppDbContext _db;
    public ProductController(AppDbContext db) => _db = db;

    public IActionResult Index() => View(_db.Products.Include(p => p.Category).ToList());

    public IActionResult GetAll() => Json(_db.Products.Include(p => p.Category).ToList());

    [HttpPost] [ValidateAntiForgeryToken]
    public IActionResult Create([FromBody] Product p)
    {
        _db.Products.Add(p); _db.SaveChanges();
        return Json(p);
    }

    [HttpPost] [ValidateAntiForgeryToken]
    public IActionResult Delete(int id)
    {
        var p = _db.Products.Find(id);
        if (p != null) { _db.Products.Remove(p); _db.SaveChanges(); }
        return Ok();
    }
}

// Product.cs (Model):
public class Product
{
    public int    Id         { get; set; }
    public string Name       { get; set; }
    public string Category   { get; set; }
    public decimal Price     { get; set; }
    public string Currency   { get; set; } = "AZN";
    public string Description{ get; set; }
    public int    Stock      { get; set; }
    public DateTime CreatedAt{ get; set; } = DateTime.Now;
}

══════════════════════════════════════════════════════════════ */