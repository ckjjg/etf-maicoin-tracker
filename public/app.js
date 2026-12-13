/**
 * ETF 30天最低價 & MaiCoin (MAX) BTC/TWD ETH/TWD Tracker
 * Client application logic — Zero dependencies, localStorage persistence, Mac & iPhone UX.
 */

const STORAGE_KEYS = {
  WATCHLIST: 'etf_tracker_watchlist_v1',
  THEME: 'etf_tracker_theme_v1',
  COLOR_MODE: 'etf_tracker_color_mode_v1',
  DAYS: 'etf_tracker_days_v1'
};

const DEFAULT_WATCHLIST = [
  { symbol: '0055.TW', name: '元大MSCI金融', market: 'TW' },
  { symbol: '00692.TW', name: '富邦公司治理', market: 'TW' },
  { symbol: '00736.TW', name: '國泰新興市場', market: 'TW' },
  { symbol: '00751B.TWO', name: '元大AAA至A公司債', market: 'TW' },
  { symbol: '00771.TW', name: '元大標普美國高息特別股ETF', market: 'TW' },
  { symbol: 'BND', name: 'BND', market: 'US' },
  { symbol: 'FLJP', name: 'Franklin FTSE Japan ETF', market: 'US' },
  { symbol: 'IXJ', name: 'iShares Global Healthcare ETF', market: 'US' },
  { symbol: 'REET', name: 'iShares Global REIT ETF', market: 'US' },
  { symbol: 'VTI', name: 'VTI', market: 'US' },
  { symbol: 'VXUS', name: 'VXUS', market: 'US' }
];

const state = {
  watchlist: [],
  quotesBySymbol: new Map(),
  cryptoPairs: [],
  cryptoError: null,
  cryptoFetchedAt: null,
  periodDays: 30,
  marketFilter: 'ALL',
  sortBy: 'symbol-asc',
  loadingQuotes: false,
  loadingCrypto: false,
  searchResults: [],
  searchHighlightIdx: -1,
  undoPayload: null,
  toastTimer: null,
  cryptoPollTimer: null
};

// DOM References
const dom = {
  dateRangeLabel: document.getElementById('date-range-label'),
  headingDays: document.getElementById('heading-days'),
  thPeriodLow: document.getElementById('th-period-low'),
  cryptoUpdatedLabel: document.getElementById('crypto-updated-label'),
  cryptoGrid: document.getElementById('crypto-grid'),
  etfSummaryLabel: document.getElementById('etf-summary-label'),
  searchInput: document.getElementById('stock-search-input'),
  searchClearBtn: document.getElementById('search-clear-btn'),
  searchDropdown: document.getElementById('search-dropdown'),
  searchWrapper: document.getElementById('search-wrapper'),
  sortSelect: document.getElementById('sort-select'),
  tableBody: document.getElementById('stock-table-body'),
  mobileCards: document.getElementById('mobile-cards-list'),
  desktopTableWrap: document.getElementById('desktop-table-wrap'),
  emptyState: document.getElementById('empty-state'),
  countAll: document.getElementById('count-all'),
  countTw: document.getElementById('count-tw'),
  countUs: document.getElementById('count-us'),
  refreshAllBtn: document.getElementById('refresh-all-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  colorModeBtn: document.getElementById('color-mode-btn'),
  colorModeLabel: document.getElementById('color-mode-label'),
  exportCsvBtn: document.getElementById('export-csv-btn'),
  resetDefaultBtn: document.getElementById('reset-default-btn'),
  emptyResetBtn: document.getElementById('empty-reset-btn'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message'),
  toastAction: document.getElementById('toast-action')
};

/* ==========================================================================
   Persistence & Preferences
   ========================================================================== */
function loadWatchlist() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WATCHLIST);
    if (!raw) return DEFAULT_WATCHLIST.map((x) => ({ ...x }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_WATCHLIST.map((x) => ({ ...x }));
    return parsed
      .filter((item) => item && typeof item.symbol === 'string' && item.symbol.trim())
      .map((item) => ({
        symbol: item.symbol.trim().toUpperCase(),
        name: String(item.name || item.symbol).trim(),
        market: item.market || inferMarket(item.symbol)
      }));
  } catch {
    return DEFAULT_WATCHLIST.map((x) => ({ ...x }));
  }
}

function saveWatchlist() {
  try {
    localStorage.setItem(STORAGE_KEYS.WATCHLIST, JSON.stringify(state.watchlist));
  } catch {
    // Ignore private browsing quota errors
  }
}

function inferMarket(symbol) {
  const s = String(symbol || '').toUpperCase();
  if (s.endsWith('.TW') || s.endsWith('.TWO')) return 'TW';
  return 'US';
}

function initPreferences() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = savedTheme || (prefersDark ? 'dark' : 'light');
  applyTheme(theme);

  const savedColorMode = localStorage.getItem(STORAGE_KEYS.COLOR_MODE) || 'tw';
  applyColorMode(savedColorMode);

  const savedDays = Number(localStorage.getItem(STORAGE_KEYS.DAYS));
  if ([14, 30, 60, 90].includes(savedDays)) {
    state.periodDays = savedDays;
  }
  syncPeriodButtons();
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // ignore
  }
}

function applyColorMode(mode) {
  const normalized = mode === 'us' ? 'us' : 'tw';
  document.documentElement.setAttribute('data-color-mode', normalized);
  dom.colorModeLabel.textContent = normalized === 'tw' ? '紅漲' : '綠漲';
  try {
    localStorage.setItem(STORAGE_KEYS.COLOR_MODE, normalized);
  } catch {
    // ignore
  }
}

function syncPeriodButtons() {
  document.querySelectorAll('.seg-btn[data-days]').forEach((btn) => {
    const active = Number(btn.dataset.days) === state.periodDays;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  dom.headingDays.textContent = String(state.periodDays);
  dom.thPeriodLow.textContent = `${state.periodDays}天最低價`;
  updateDateRangeLabel();
}

function updateDateRangeLabel(startStr, endStr) {
  if (startStr && endStr) {
    dom.dateRangeLabel.textContent = `查詢期間：${startStr} ~ ${endStr}`;
    return;
  }
  const end = new Date();
  const start = new Date(end.getTime() - state.periodDays * 86400 * 1000);
  const fmt = (d) => d.toISOString().slice(0, 10);
  dom.dateRangeLabel.textContent = `查詢期間：${fmt(start)} ~ ${fmt(end)}`;
}

/* ==========================================================================
   Formatting & Visualization Helpers
   ========================================================================== */
function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatPrice(val, currency = 'TWD') {
  if (val == null || !Number.isFinite(Number(val))) return '—';
  const num = Number(val);
  if (currency === 'TWD' && num >= 1000) {
    return num.toLocaleString('zh-TW', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  }
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatTwdCompact(val) {
  if (val == null || !Number.isFinite(Number(val))) return '—';
  const num = Number(val);
  if (num >= 1e8) return `${(num / 1e8).toFixed(2)} 億`;
  if (num >= 1e4) return `${(num / 1e4).toFixed(1)} 萬`;
  return num.toLocaleString('zh-TW');
}

function formatShortDate(ymd) {
  if (!ymd || typeof ymd !== 'string') return '';
  return ymd.slice(5).replace('-', '/');
}

function formatTimeHMS(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('zh-TW', { hour12: false });
}

function getHeatTier(distancePct) {
  if (distancePct == null || !Number.isFinite(distancePct)) return 'is-far';
  if (distancePct <= 2.5) return 'is-near';
  if (distancePct <= 6.5) return 'is-mid';
  return 'is-far';
}

function renderChangePill(pct, extraText = '') {
  if (pct == null || !Number.isFinite(Number(pct))) {
    return `<span class="change-pill is-flat">—</span>`;
  }
  const n = Number(pct);
  const cls = n > 0 ? 'is-up' : n < 0 ? 'is-down' : 'is-flat';
  const sign = n > 0 ? '+' : '';
  const suffix = extraText ? ` ${escapeHtml(extraText)}` : '';
  return `<span class="change-pill ${cls}">${sign}${n.toFixed(2)}%${suffix}</span>`;
}

/**
 * Render a clean SVG sparkline with a marker dot on the lowest point.
 */
function renderSparklineSvg(points, strokeColor = 'var(--accent)') {
  if (!Array.isArray(points) || points.length < 2) {
    return `<svg class="sparkline-svg" viewBox="0 0 100 32" aria-hidden="true">
      <line x1="2" y1="16" x2="98" y2="16" stroke="var(--border-strong)" stroke-width="1.5" stroke-dasharray="3 3" />
    </svg>`;
  }

  const closes = points.map((p) => Number(p.close));
  const lows = points.map((p) => Number(p.low ?? p.close));
  const minVal = Math.min(...closes, ...lows);
  const maxVal = Math.max(...closes);
  const span = maxVal - minVal || 1;

  const w = 100;
  const h = 32;
  const padY = 4;

  let minIdx = 0;
  for (let i = 1; i < lows.length; i += 1) {
    if (lows[i] < lows[minIdx]) minIdx = i;
  }

  const coords = closes.map((val, idx) => {
    const x = (idx / (closes.length - 1)) * (w - 4) + 2;
    const y = h - padY - ((val - minVal) / span) * (h - padY * 2);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });

  const polyline = coords.map(([x, y]) => `${x},${y}`).join(' ');
  const lowPoint = coords[minIdx];

  return `<svg class="sparkline-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <polyline fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${polyline}" />
    <circle cx="${lowPoint[0]}" cy="${lowPoint[1]}" r="2.8" fill="var(--bg-surface)" stroke="${strokeColor}" stroke-width="1.8" />
  </svg>`;
}

/* ==========================================================================
   Data Fetching (MaiCoin MAX & Yahoo Finance APIs)
   ========================================================================== */
async function fetchCryptoData() {
  state.loadingCrypto = true;
  try {
    const res = await fetch(`/api/crypto?days=${state.periodDays}`);
    const data = await res.json();
    if (!res.ok || !Array.isArray(data.pairs)) {
      throw new Error(data.error || '無法取得 MaiCoin 報價');
    }
    state.cryptoPairs = data.pairs;
    state.cryptoFetchedAt = data.fetchedAt;
    state.cryptoError = null;
  } catch (err) {
    state.cryptoError = err?.message || 'MaiCoin API 連線失敗';
  } finally {
    state.loadingCrypto = false;
    renderCryptoSection();
  }
}

async function fetchQuotesData(specificSymbols = null) {
  const symbols = specificSymbols || state.watchlist.map((item) => item.symbol);
  if (symbols.length === 0) {
    renderWatchlist();
    return;
  }

  state.loadingQuotes = true;
  dom.refreshAllBtn.classList.add('is-loading');

  try {
    const query = encodeURIComponent(symbols.join(','));
    const res = await fetch(`/api/quotes?symbols=${query}&days=${state.periodDays}`);
    const data = await res.json();

    if (!res.ok || !Array.isArray(data.items)) {
      throw new Error(data.error || '無法取得股票報價');
    }

    updateDateRangeLabel(data.startDate, data.endDate);

    for (const item of data.items) {
      state.quotesBySymbol.set(item.symbol.toUpperCase(), item);
      // Enrich watchlist item name if it was just the symbol
      const target = state.watchlist.find((w) => w.symbol === item.symbol.toUpperCase());
      if (target && target.name === target.symbol && item.name && item.name !== item.symbol) {
        target.name = item.name;
        saveWatchlist();
      }
    }
  } catch (err) {
    showToast(`報價更新失敗：${err?.message || '請稍後再試'}`);
  } finally {
    state.loadingQuotes = false;
    dom.refreshAllBtn.classList.remove('is-loading');
    renderWatchlist();
  }
}

async function refreshAll() {
  dom.refreshAllBtn.classList.add('is-loading');
  await Promise.all([fetchCryptoData(), fetchQuotesData()]);
  dom.refreshAllBtn.classList.remove('is-loading');
}

/* ==========================================================================
   Rendering: MaiCoin (MAX) Crypto Cards
   ========================================================================== */
function renderCryptoSection() {
  if (state.cryptoFetchedAt) {
    dom.cryptoUpdatedLabel.textContent = `即時 TWD 報價 · 更新於 ${formatTimeHMS(state.cryptoFetchedAt)}（每 30 秒自動更新）`;
  }

  if (state.cryptoError && state.cryptoPairs.length === 0) {
    dom.cryptoGrid.innerHTML = `
      <article class="crypto-card" style="grid-column: 1 / -1;">
        <div class="error-inline">
          <span>MaiCoin (MAX) 報價暫時無法連線：${escapeHtml(state.cryptoError)}</span>
          <button type="button" class="retry-btn" id="retry-crypto-btn">重試</button>
        </div>
      </article>
    `;
    document.getElementById('retry-crypto-btn')?.addEventListener('click', () => fetchCryptoData());
    return;
  }

  if (state.cryptoPairs.length === 0) return;

  dom.cryptoGrid.innerHTML = state.cryptoPairs
    .map((pair) => {
      const isBtc = pair.base === 'BTC';
      const heatClass = getHeatTier(pair.distanceFromLowPct);
      const distText =
        pair.distanceFromLowPct != null ? `+${pair.distanceFromLowPct.toFixed(2)}%` : '—';
      const rangePct = pair.rangePosition != null ? Math.round(pair.rangePosition * 100) : 50;
      const strokeColor = isBtc ? 'var(--btc-brand)' : 'var(--accent)';

      return `
        <article class="crypto-card" data-market="${escapeHtml(pair.market)}">
          <div class="crypto-card-top">
            <div class="crypto-identity">
              <span class="coin-badge ${isBtc ? 'is-btc' : 'is-eth'}">${escapeHtml(pair.base)}</span>
              <div>
                <div class="crypto-pair">
                  ${escapeHtml(pair.pair)}
                  <span class="exchange-tag">MAX</span>
                </div>
                <div class="crypto-name">${escapeHtml(pair.name)} · 新台幣即時成交</div>
              </div>
            </div>
            <a class="text-link" href="${escapeHtml(pair.tradeUrl)}" target="_blank" rel="noopener noreferrer" aria-label="前往 MAX 查看 ${escapeHtml(pair.pair)}">
              交易頁 ↗
            </a>
          </div>

          <div class="crypto-price-row">
            <div class="crypto-price-block">
              <div class="crypto-price">
                <span class="crypto-currency">NT$</span>${formatPrice(pair.last, 'TWD')}
              </div>
              <div class="crypto-change-row">
                ${renderChangePill(pair.change24hPercent, '24H')}
                <span class="crypto-name mono">
                  ${pair.change24h != null ? `${pair.change24h >= 0 ? '+' : ''}${formatPrice(pair.change24h, 'TWD')}` : ''}
                </span>
              </div>
            </div>
            <div class="crypto-spark-wrap">
              ${renderSparklineSvg(pair.sparkline, strokeColor)}
            </div>
          </div>

          <div class="crypto-low-strip">
            <div>
              <div class="crypto-low-label">${state.periodDays}天最低價${pair.periodLowDate ? `（${formatShortDate(pair.periodLowDate)}）` : ''}</div>
              <div class="crypto-low-value">NT$ ${formatPrice(pair.periodLow, 'TWD')}</div>
            </div>
            <div style="text-align: right;">
              <span class="heat-pill ${heatClass}">距低點 ${distText}</span>
              <div class="range-track" style="margin-top: 7px; width: 96px; margin-left: auto;">
                <div class="range-fill" style="width: ${rangePct}%"></div>
                <div class="range-dot" style="left: ${rangePct}%"></div>
              </div>
            </div>
          </div>

          <div class="crypto-stats-grid">
            <div class="crypto-stat">
              <span class="crypto-stat-label">24H 高 / 低</span>
              <span class="crypto-stat-val">${formatPrice(pair.high24h, 'TWD')} / ${formatPrice(pair.low24h, 'TWD')}</span>
            </div>
            <div class="crypto-stat">
              <span class="crypto-stat-label">委買 / 委賣</span>
              <span class="crypto-stat-val">${formatPrice(pair.buy, 'TWD')} / ${formatPrice(pair.sell, 'TWD')}</span>
            </div>
            <div class="crypto-stat">
              <span class="crypto-stat-label">24H 成交額</span>
              <span class="crypto-stat-val">NT$ ${formatTwdCompact(pair.volTwd)}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

/* ==========================================================================
   Rendering: Watchlist (Mac Table + iPhone Cards)
   ========================================================================== */
function getVisibleRows() {
  const rows = state.watchlist.map((item) => {
    const quote = state.quotesBySymbol.get(item.symbol) || null;
    return {
      symbol: item.symbol,
      name: item.name || quote?.name || item.symbol,
      market: item.market || quote?.market || inferMarket(item.symbol),
      quote
    };
  });

  const filtered =
    state.marketFilter === 'ALL'
      ? rows
      : rows.filter((r) => r.market === state.marketFilter);

  const numOrInf = (v, fallback) => (v != null && Number.isFinite(v) ? v : fallback);

  filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'distance-asc':
        return (
          numOrInf(a.quote?.distanceFromLowPct, Infinity) -
            numOrInf(b.quote?.distanceFromLowPct, Infinity) ||
          a.symbol.localeCompare(b.symbol)
        );
      case 'low-asc':
        return (
          numOrInf(a.quote?.periodLow, Infinity) - numOrInf(b.quote?.periodLow, Infinity) ||
          a.symbol.localeCompare(b.symbol)
        );
      case 'low-desc':
        return (
          numOrInf(b.quote?.periodLow, -Infinity) - numOrInf(a.quote?.periodLow, -Infinity) ||
          a.symbol.localeCompare(b.symbol)
        );
      case 'change-desc':
        return (
          numOrInf(b.quote?.dayChangePercent, -Infinity) -
            numOrInf(a.quote?.dayChangePercent, -Infinity) ||
          a.symbol.localeCompare(b.symbol)
        );
      case 'change-asc':
        return (
          numOrInf(a.quote?.dayChangePercent, Infinity) -
            numOrInf(b.quote?.dayChangePercent, Infinity) ||
          a.symbol.localeCompare(b.symbol)
        );
      case 'symbol-asc':
      default:
        return a.symbol.localeCompare(b.symbol);
    }
  });

  return filtered;
}

function renderWatchlist() {
  const total = state.watchlist.length;
  const twCount = state.watchlist.filter((w) => w.market === 'TW').length;
  const usCount = state.watchlist.filter((w) => w.market !== 'TW').length;

  dom.countAll.textContent = String(total);
  dom.countTw.textContent = String(twCount);
  dom.countUs.textContent = String(usCount);

  const nearLowCount = state.watchlist.filter((w) => {
    const q = state.quotesBySymbol.get(w.symbol);
    return q && q.distanceFromLowPct != null && q.distanceFromLowPct <= 2.5;
  }).length;

  dom.etfSummaryLabel.textContent =
    nearLowCount > 0
      ? `共 ${total} 檔標的 · ${nearLowCount} 檔貼近 ${state.periodDays} 日低點（≤ 2.5%）`
      : `共 ${total} 檔標的 · 清單自動儲存在本機裝置`;

  const rows = getVisibleRows();
  const isEmpty = rows.length === 0;

  dom.emptyState.hidden = !isEmpty;
  if (isEmpty) {
    dom.tableBody.innerHTML = '';
    dom.mobileCards.innerHTML = '';
    return;
  }

  // Desktop Table Rows
  dom.tableBody.innerHTML = rows
    .map(({ symbol, name, market, quote }) => {
      const isTw = market === 'TW';
      const marketLabel = symbol.endsWith('.TWO') ? '上櫃' : isTw ? '台股' : '美股';
      const currency = quote?.currency || (isTw ? 'TWD' : 'USD');

      if (!quote && state.loadingQuotes) {
        return `
          <tr>
            <td>
              <div class="cell-symbol">
                <div class="symbol-row">
                  <span class="symbol-code">${escapeHtml(symbol)}</span>
                  <span class="market-badge ${isTw ? 'is-tw' : 'is-us'}">${marketLabel}</span>
                </div>
                <span class="symbol-name">${escapeHtml(name)}</span>
              </div>
            </td>
            <td colspan="4"><div class="skeleton-line w-60" style="margin-left:auto;"></div></td>
            <td class="col-action">${renderDeleteButton(symbol)}</td>
          </tr>
        `;
      }

      if (quote?.error) {
        return `
          <tr>
            <td>
              <div class="cell-symbol">
                <div class="symbol-row">
                  <span class="symbol-code">${escapeHtml(symbol)}</span>
                  <span class="market-badge ${isTw ? 'is-tw' : 'is-us'}">${marketLabel}</span>
                </div>
                <span class="symbol-name">${escapeHtml(name)}</span>
              </div>
            </td>
            <td colspan="4">
              <div class="error-inline">
                <span>讀取失敗：${escapeHtml(quote.error)}</span>
                <button type="button" class="retry-btn" data-retry-symbol="${escapeHtml(symbol)}">重試</button>
              </div>
            </td>
            <td class="col-action">${renderDeleteButton(symbol)}</td>
          </tr>
        `;
      }

      const heatClass = getHeatTier(quote?.distanceFromLowPct);
      const distText =
        quote?.distanceFromLowPct != null ? `+${quote.distanceFromLowPct.toFixed(2)}%` : '—';
      const rangePct = quote?.rangePosition != null ? Math.round(quote.rangePosition * 100) : 50;

      return `
        <tr>
          <td>
            <div class="cell-symbol">
              <div class="symbol-row">
                <span class="symbol-code">${escapeHtml(symbol)}</span>
                <span class="market-badge ${isTw ? 'is-tw' : 'is-us'}">${marketLabel}</span>
              </div>
              <span class="symbol-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
            </div>
          </td>
          <td class="cell-num">
            <div class="price-main">${formatPrice(quote?.currentPrice, currency)}</div>
            <div class="price-sub">
              <span>${escapeHtml(currency)}</span>
              ${renderChangePill(quote?.dayChangePercent)}
            </div>
          </td>
          <td class="cell-num">
            <div class="low-box ${heatClass}">
              <span class="low-val">${formatPrice(quote?.periodLow, currency)}</span>
              <span class="low-date">${quote?.periodLowDate ? `低點 ${formatShortDate(quote.periodLowDate)}` : '—'}</span>
            </div>
          </td>
          <td>
            <div class="range-bar-wrap">
              <div class="range-bar-head">
                <span class="heat-pill ${heatClass}">距低點 ${distText}</span>
                <span class="mono" style="color: var(--ink-muted);">高 ${formatPrice(quote?.periodHigh, currency)}</span>
              </div>
              <div class="range-track">
                <div class="range-fill" style="width: ${rangePct}%"></div>
                <div class="range-dot" style="left: ${rangePct}%"></div>
              </div>
            </div>
          </td>
          <td>
            <div class="table-spark-wrap">
              ${renderSparklineSvg(quote?.sparkline)}
            </div>
          </td>
          <td class="col-action">${renderDeleteButton(symbol)}</td>
        </tr>
      `;
    })
    .join('');

  // Mobile Cards (iPhone)
  dom.mobileCards.innerHTML = rows
    .map(({ symbol, name, market, quote }) => {
      const isTw = market === 'TW';
      const marketLabel = symbol.endsWith('.TWO') ? '上櫃' : isTw ? '台股' : '美股';
      const currency = quote?.currency || (isTw ? 'TWD' : 'USD');

      if (!quote && state.loadingQuotes) {
        return `
          <article class="stock-card">
            <div class="stock-card-head">
              <div class="stock-card-title">
                <div class="symbol-row">
                  <span class="symbol-code">${escapeHtml(symbol)}</span>
                  <span class="market-badge ${isTw ? 'is-tw' : 'is-us'}">${marketLabel}</span>
                </div>
                <div class="stock-card-name">${escapeHtml(name)}</div>
              </div>
              ${renderDeleteButton(symbol)}
            </div>
            <div class="skeleton-line w-60 h-lg"></div>
            <div class="skeleton-line w-100"></div>
          </article>
        `;
      }

      if (quote?.error) {
        return `
          <article class="stock-card">
            <div class="stock-card-head">
              <div class="stock-card-title">
                <div class="symbol-row">
                  <span class="symbol-code">${escapeHtml(symbol)}</span>
                  <span class="market-badge ${isTw ? 'is-tw' : 'is-us'}">${marketLabel}</span>
                </div>
                <div class="stock-card-name">${escapeHtml(name)}</div>
              </div>
              ${renderDeleteButton(symbol)}
            </div>
            <div class="error-inline">
              <span>讀取失敗：${escapeHtml(quote.error)}</span>
              <button type="button" class="retry-btn" data-retry-symbol="${escapeHtml(symbol)}">重試</button>
            </div>
          </article>
        `;
      }

      const heatClass = getHeatTier(quote?.distanceFromLowPct);
      const distText =
        quote?.distanceFromLowPct != null ? `+${quote.distanceFromLowPct.toFixed(2)}%` : '—';
      const rangePct = quote?.rangePosition != null ? Math.round(quote.rangePosition * 100) : 50;

      return `
        <article class="stock-card">
          <div class="stock-card-head">
            <div class="stock-card-title">
              <div class="symbol-row">
                <span class="symbol-code">${escapeHtml(symbol)}</span>
                <span class="market-badge ${isTw ? 'is-tw' : 'is-us'}">${marketLabel}</span>
              </div>
              <div class="stock-card-name">${escapeHtml(name)}</div>
            </div>
            ${renderDeleteButton(symbol)}
          </div>

          <div class="stock-card-mid">
            <div>
              <div class="stock-card-price">${formatPrice(quote?.currentPrice, currency)} <span class="crypto-currency">${escapeHtml(currency)}</span></div>
              <div style="margin-top: 4px;">${renderChangePill(quote?.dayChangePercent)}</div>
            </div>
            <div class="stock-card-spark">
              ${renderSparklineSvg(quote?.sparkline)}
            </div>
          </div>

          <div class="stock-card-low ${heatClass}">
            <div>
              <div class="crypto-low-label">${state.periodDays}天最低價${quote?.periodLowDate ? `（${formatShortDate(quote.periodLowDate)}）` : ''}</div>
              <div class="crypto-low-value">${formatPrice(quote?.periodLow, currency)} ${escapeHtml(currency)}</div>
            </div>
            <div style="text-align: right; min-width: 108px;">
              <span class="heat-pill ${heatClass}">距低點 ${distText}</span>
              <div class="range-track" style="margin-top: 7px;">
                <div class="range-fill" style="width: ${rangePct}%"></div>
                <div class="range-dot" style="left: ${rangePct}%"></div>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderDeleteButton(symbol) {
  return `<button type="button" class="delete-btn" data-delete-symbol="${escapeHtml(symbol)}" title="刪除 ${escapeHtml(symbol)}" aria-label="刪除 ${escapeHtml(symbol)}">
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12"></path>
    </svg>
  </button>`;
}

/* ==========================================================================
   Watchlist Mutations (Add / Delete / Undo / Reset / Export CSV)
   ========================================================================== */
async function addStock(item) {
  const symbol = String(item.symbol || '').trim().toUpperCase();
  if (!symbol) return;

  if (state.watchlist.some((w) => w.symbol === symbol)) {
    showToast(`${symbol} 已在自選清單中`);
    closeSearchDropdown();
    return;
  }

  const cleanName = String(item.name || symbol)
    .replace(/（台股.*直接查詢）|（直接以代號新增）/g, '')
    .trim();

  const newEntry = {
    symbol,
    name: cleanName || symbol,
    market: item.market || inferMarket(symbol)
  };

  state.watchlist.push(newEntry);
  saveWatchlist();
  closeSearchDropdown();
  dom.searchInput.value = '';
  dom.searchClearBtn.hidden = true;

  renderWatchlist();
  showToast(`已新增 ${symbol}`);

  await fetchQuotesData([symbol]);
}

function deleteStock(symbol) {
  const idx = state.watchlist.findIndex((w) => w.symbol === symbol);
  if (idx === -1) return;

  const [removed] = state.watchlist.splice(idx, 1);
  saveWatchlist();
  renderWatchlist();

  state.undoPayload = { item: removed, index: idx };
  showToast(`已刪除 ${removed.symbol}（${removed.name}）`, {
    actionLabel: '復原',
    onAction: () => {
      if (!state.undoPayload) return;
      const { item, index } = state.undoPayload;
      state.undoPayload = null;
      if (!state.watchlist.some((w) => w.symbol === item.symbol)) {
        state.watchlist.splice(Math.min(index, state.watchlist.length), 0, item);
        saveWatchlist();
        renderWatchlist();
      }
    }
  });
}

async function resetDefaultWatchlist() {
  state.watchlist = DEFAULT_WATCHLIST.map((x) => ({ ...x }));
  state.marketFilter = 'ALL';
  syncMarketTabs();
  saveWatchlist();
  renderWatchlist();
  showToast('已恢復預設 11 檔 ETF 清單');
  await fetchQuotesData();
}

function exportCsv() {
  const rows = getVisibleRows();
  if (rows.length === 0) {
    showToast('目前沒有可匯出的資料');
    return;
  }

  const header = [
    'ETF代碼',
    'ETF名稱',
    '市場',
    '幣別',
    '最新價格',
    '當日漲跌幅(%)',
    `最近${state.periodDays}天最低價`,
    '最低價日期',
    `最近${state.periodDays}天最高價`,
    '距低點(%)'
  ];

  const csvLines = [header.join(',')];
  for (const { symbol, name, market, quote } of rows) {
    const line = [
      symbol,
      `"${String(name).replaceAll('"', '""')}"`,
      market,
      quote?.currency || '',
      quote?.currentPrice ?? '',
      quote?.dayChangePercent ?? '',
      quote?.periodLow ?? '',
      quote?.periodLowDate || '',
      quote?.periodHigh ?? '',
      quote?.distanceFromLowPct ?? ''
    ];
    csvLines.push(line.join(','));
  }

  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `etf-${state.periodDays}d-low-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('已下載 CSV 檔案');
}

/* ==========================================================================
   Search Autocomplete
   ========================================================================== */
let searchDebounceTimer = null;
let searchAbortController = null;

function openSearchDropdown() {
  dom.searchDropdown.hidden = false;
  dom.searchInput.setAttribute('aria-expanded', 'true');
}

function closeSearchDropdown() {
  dom.searchDropdown.hidden = true;
  dom.searchInput.setAttribute('aria-expanded', 'false');
  state.searchHighlightIdx = -1;
}

function renderSearchDropdown(loading = false) {
  openSearchDropdown();

  if (loading) {
    dom.searchDropdown.innerHTML = `<div class="search-status">搜尋股票代號與名稱中…</div>`;
    return;
  }

  if (state.searchResults.length === 0) {
    dom.searchDropdown.innerHTML = `<div class="search-status">找不到相關標的，請嘗試輸入完整代號（如 0050.TW 或 AAPL）</div>`;
    return;
  }

  const existingSet = new Set(state.watchlist.map((w) => w.symbol));

  dom.searchDropdown.innerHTML = state.searchResults
    .map((item, idx) => {
      const added = existingSet.has(item.symbol.toUpperCase());
      const isTw = item.market === 'TW';
      const marketLabel = item.symbol.endsWith('.TWO') ? '上櫃' : isTw ? '台股' : '美股';
      const highlighted = idx === state.searchHighlightIdx ? 'is-highlighted' : '';

      return `
        <button type="button" class="search-item ${highlighted}" role="option" data-search-idx="${idx}">
          <div class="search-item-left">
            <div class="search-item-top">
              <span class="search-item-sym">${escapeHtml(item.symbol)}</span>
              <span class="market-badge ${isTw ? 'is-tw' : 'is-us'}">${marketLabel}</span>
            </div>
            <span class="search-item-name">${escapeHtml(item.name)}</span>
          </div>
          <span class="search-add-pill ${added ? 'is-added' : ''}">${added ? '已加入' : '+ 新增'}</span>
        </button>
      `;
    })
    .join('');
}

async function performSearch(query) {
  const q = query.trim();
  if (!q) {
    closeSearchDropdown();
    return;
  }

  if (searchAbortController) searchAbortController.abort();
  searchAbortController = new AbortController();

  renderSearchDropdown(true);

  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
      signal: searchAbortController.signal
    });
    const data = await res.json();
    state.searchResults = Array.isArray(data.results) ? data.results : [];
    state.searchHighlightIdx = state.searchResults.length > 0 ? 0 : -1;
    renderSearchDropdown(false);
  } catch (err) {
    if (err?.name === 'AbortError') return;
    state.searchResults = [];
    renderSearchDropdown(false);
  }
}

/* ==========================================================================
   Toast Feedback
   ========================================================================== */
function showToast(message, options = {}) {
  clearTimeout(state.toastTimer);
  dom.toastMessage.textContent = message;

  if (options.actionLabel && typeof options.onAction === 'function') {
    dom.toastAction.textContent = options.actionLabel;
    dom.toastAction.hidden = false;
    dom.toastAction.onclick = () => {
      options.onAction();
      hideToast();
    };
  } else {
    dom.toastAction.hidden = true;
    dom.toastAction.onclick = null;
  }

  dom.toast.hidden = false;
  state.toastTimer = setTimeout(hideToast, 5000);
}

function hideToast() {
  dom.toast.hidden = true;
}

function syncMarketTabs() {
  document.querySelectorAll('.tab-btn[data-market]').forEach((btn) => {
    const active = btn.dataset.market === state.marketFilter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */
function bindEvents() {
  // Period switcher (14 / 30 / 60 / 90 days)
  document.querySelectorAll('.seg-btn[data-days]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextDays = Number(btn.dataset.days);
      if (nextDays === state.periodDays) return;
      state.periodDays = nextDays;
      try {
        localStorage.setItem(STORAGE_KEYS.DAYS, String(nextDays));
      } catch {
        // ignore
      }
      syncPeriodButtons();
      refreshAll();
    });
  });

  // Theme & Color Convention Toggles
  dom.themeToggleBtn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  dom.colorModeBtn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-color-mode') || 'tw';
    const next = cur === 'tw' ? 'us' : 'tw';
    applyColorMode(next);
    showToast(next === 'tw' ? '已切換為台股配色（紅漲綠跌）' : '已切換為美股配色（綠漲紅跌）');
  });

  dom.refreshAllBtn.addEventListener('click', () => refreshAll());
  dom.exportCsvBtn.addEventListener('click', exportCsv);
  dom.resetDefaultBtn.addEventListener('click', resetDefaultWatchlist);
  dom.emptyResetBtn.addEventListener('click', resetDefaultWatchlist);

  // Market Filter Tabs
  document.querySelectorAll('.tab-btn[data-market]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.marketFilter = btn.dataset.market;
      syncMarketTabs();
      renderWatchlist();
    });
  });

  // Sort Select
  dom.sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderWatchlist();
  });

  // Search Input
  dom.searchInput.addEventListener('input', (e) => {
    const val = e.target.value;
    dom.searchClearBtn.hidden = val.length === 0;
    clearTimeout(searchDebounceTimer);
    if (!val.trim()) {
      closeSearchDropdown();
      return;
    }
    searchDebounceTimer = setTimeout(() => performSearch(val), 220);
  });

  dom.searchInput.addEventListener('focus', () => {
    if (dom.searchInput.value.trim() && state.searchResults.length > 0) {
      openSearchDropdown();
    }
  });

  dom.searchInput.addEventListener('keydown', (e) => {
    if (dom.searchDropdown.hidden || state.searchResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.searchHighlightIdx = (state.searchHighlightIdx + 1) % state.searchResults.length;
      renderSearchDropdown(false);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.searchHighlightIdx =
        (state.searchHighlightIdx - 1 + state.searchResults.length) % state.searchResults.length;
      renderSearchDropdown(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const picked = state.searchResults[Math.max(state.searchHighlightIdx, 0)];
      if (picked) addStock(picked);
    } else if (e.key === 'Escape') {
      closeSearchDropdown();
      dom.searchInput.blur();
    }
  });

  dom.searchClearBtn.addEventListener('click', () => {
    dom.searchInput.value = '';
    dom.searchClearBtn.hidden = true;
    closeSearchDropdown();
    dom.searchInput.focus();
  });

  dom.searchDropdown.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-search-idx]');
    if (!btn) return;
    const item = state.searchResults[Number(btn.dataset.searchIdx)];
    if (item) addStock(item);
  });

  // Close search dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!dom.searchWrapper.contains(e.target)) {
      closeSearchDropdown();
    }
  });

  // Mac keyboard shortcut "/" to focus search
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      document.activeElement !== dom.searchInput &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
    ) {
      e.preventDefault();
      dom.searchInput.focus();
    }
  });

  // Delegated Delete & Retry clicks (for both Mac table and iPhone cards)
  const handleListAction = (e) => {
    const deleteBtn = e.target.closest('[data-delete-symbol]');
    if (deleteBtn) {
      deleteStock(deleteBtn.dataset.deleteSymbol);
      return;
    }
    const retryBtn = e.target.closest('[data-retry-symbol]');
    if (retryBtn) {
      fetchQuotesData([retryBtn.dataset.retrySymbol]);
    }
  };
  dom.tableBody.addEventListener('click', handleListAction);
  dom.mobileCards.addEventListener('click', handleListAction);

  // Auto-refresh MaiCoin crypto every 30s while tab is visible
  state.cryptoPollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      fetchCryptoData();
    }
  }, 30000);
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */
function init() {
  state.watchlist = loadWatchlist();
  initPreferences();
  bindEvents();
  renderWatchlist();
  refreshAll();
}

init();
