/**
 * Yahoo Finance v8 Chart & v1 Search client (no external dependencies, Vercel-ready).
 * Uses the same public chart endpoint underlying yfinance, computing exact N-day
 * lowest intraday price (Low.min()) without requiring crumbs or API keys.
 */

import { CATALOG_BY_SYMBOL, inferMarket, searchLocalCatalog } from './catalog.js';

const YAHOO_HOSTS = [
  'https://query1.finance.yahoo.com',
  'https://query2.finance.yahoo.com'
];

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0',
  'Accept': 'application/json'
};

/**
 * Fetch JSON from Yahoo Finance with host fallback and timeout protection.
 */
async function fetchYahooJson(path, timeoutMs = 8000) {
  let lastError = null;

  for (const host of YAHOO_HOSTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${host}${path}`, {
        headers: DEFAULT_HEADERS,
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status} from ${host}`);
        continue;
      }
      return await response.json();
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
  }

  throw lastError || new Error('Yahoo Finance unavailable');
}

function formatDateYMD(unixSeconds) {
  const d = new Date(unixSeconds * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function round2(num) {
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : null;
}

/**
 * Parse a Yahoo Finance v8 chart response into our normalized stock/ETF summary.
 * Matches yfinance's `df["Low"].min()` behavior over the requested period.
 */
export function parseYahooChartResponse(symbol, payload, days = 30) {
  const result = payload?.chart?.result?.[0];
  if (!result) {
    const errMsg = payload?.chart?.error?.description || '找不到該股票資料';
    throw new Error(errMsg);
  }

  const meta = result.meta || {};
  const timestamps = Array.isArray(result.timestamp) ? result.timestamp : [];
  const quote = result.indicators?.quote?.[0] || {};
  const lows = Array.isArray(quote.low) ? quote.low : [];
  const highs = Array.isArray(quote.high) ? quote.high : [];
  const closes = Array.isArray(quote.close) ? quote.close : [];

  let minLow = Infinity;
  let minLowDate = null;
  let maxHigh = -Infinity;
  let maxHighDate = null;
  const sparkline = [];

  for (let i = 0; i < timestamps.length; i += 1) {
    const ts = timestamps[i];
    const low = lows[i];
    const high = highs[i];
    const close = closes[i];

    if (typeof low === 'number' && Number.isFinite(low) && low > 0) {
      if (low < minLow) {
        minLow = low;
        minLowDate = formatDateYMD(ts);
      }
    }
    if (typeof high === 'number' && Number.isFinite(high) && high > 0) {
      if (high > maxHigh) {
        maxHigh = high;
        maxHighDate = formatDateYMD(ts);
      }
    }
    if (typeof close === 'number' && Number.isFinite(close) && close > 0) {
      sparkline.push({
        date: formatDateYMD(ts),
        close: round2(close),
        low: typeof low === 'number' && Number.isFinite(low) ? round2(low) : round2(close)
      });
    }
  }

  const validLastClose = sparkline.length > 0 ? sparkline[sparkline.length - 1].close : null;
  const validPrevClose = sparkline.length > 1 ? sparkline[sparkline.length - 2].close : null;

  const currentPrice = Number.isFinite(meta.regularMarketPrice)
    ? round2(meta.regularMarketPrice)
    : validLastClose;

  const previousClose = Number.isFinite(meta.chartPreviousClose)
    ? round2(meta.chartPreviousClose)
    : validPrevClose;

  const dailyBase = validPrevClose || previousClose;
  const dayChange =
    currentPrice != null && dailyBase != null ? round2(currentPrice - dailyBase) : null;
  const dayChangePercent =
    currentPrice != null && dailyBase != null && dailyBase > 0
      ? round2(((currentPrice - dailyBase) / dailyBase) * 100)
      : null;

  const periodLow = Number.isFinite(minLow) ? round2(minLow) : null;
  const periodHigh = Number.isFinite(maxHigh) ? round2(maxHigh) : null;

  const distanceFromLowPct =
    currentPrice != null && periodLow != null && periodLow > 0
      ? round2(((currentPrice - periodLow) / periodLow) * 100)
      : null;

  const rangePosition =
    currentPrice != null &&
    periodLow != null &&
    periodHigh != null &&
    periodHigh > periodLow
      ? Math.max(0, Math.min(1, (currentPrice - periodLow) / (periodHigh - periodLow)))
      : 0.5;

  const upper = symbol.toUpperCase();
  const catalogEntry = CATALOG_BY_SYMBOL.get(upper);

  return {
    symbol: upper,
    name: catalogEntry?.name || meta.shortName || meta.longName || upper,
    market: catalogEntry?.market || inferMarket(upper),
    exchange: meta.exchangeName || catalogEntry?.exchange || '',
    currency: meta.currency || (upper.endsWith('.TW') || upper.endsWith('.TWO') ? 'TWD' : 'USD'),
    currentPrice,
    dayChange,
    dayChangePercent,
    periodDays: days,
    periodLow,
    periodLowDate: minLowDate,
    periodHigh,
    periodHighDate: maxHighDate,
    distanceFromLowPct,
    rangePosition: Math.round(rangePosition * 1000) / 1000,
    sparkline,
    updatedAt: meta.regularMarketTime
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : new Date().toISOString(),
    error: null
  };
}

/**
 * Fetch 30-day (or N-day) daily chart quote for a single symbol.
 */
export async function fetchStockQuote(symbol, days = 30) {
  const cleanSymbol = String(symbol || '').trim().toUpperCase();
  const safeDays = Math.min(Math.max(Number(days) || 30, 7), 365);

  const nowSec = Math.floor(Date.now() / 1000);
  const startSec = nowSec - safeDays * 86400;

  const path = `/v8/finance/chart/${encodeURIComponent(cleanSymbol)}?period1=${startSec}&period2=${nowSec}&interval=1d&includePrePost=false`;

  try {
    const payload = await fetchYahooJson(path);
    return parseYahooChartResponse(cleanSymbol, payload, safeDays);
  } catch (err) {
    const catalogEntry = CATALOG_BY_SYMBOL.get(cleanSymbol);
    return {
      symbol: cleanSymbol,
      name: catalogEntry?.name || cleanSymbol,
      market: catalogEntry?.market || inferMarket(cleanSymbol),
      exchange: catalogEntry?.exchange || '',
      currency: cleanSymbol.endsWith('.TW') || cleanSymbol.endsWith('.TWO') ? 'TWD' : 'USD',
      currentPrice: null,
      dayChange: null,
      dayChangePercent: null,
      periodDays: safeDays,
      periodLow: null,
      periodLowDate: null,
      periodHigh: null,
      periodHighDate: null,
      distanceFromLowPct: null,
      rangePosition: null,
      sparkline: [],
      updatedAt: new Date().toISOString(),
      error: err?.message || '讀取失敗'
    };
  }
}

/**
 * Fetch multiple symbols with bounded concurrency to be gentle with Yahoo Finance rate limits.
 */
export async function fetchStockQuotesBatch(symbols, days = 30, concurrency = 4) {
  const unique = [...new Set(symbols.map((s) => String(s || '').trim().toUpperCase()).filter(Boolean))];
  const results = new Array(unique.length);
  let cursor = 0;

  async function worker() {
    while (cursor < unique.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await fetchStockQuote(unique[idx], days);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, unique.length) }, () => worker());
  await Promise.all(workers);

  return results;
}

/**
 * Search symbols combining curated local Taiwan/US catalog and live Yahoo Finance Search API.
 */
export async function searchStocks(query) {
  const raw = String(query || '').trim();
  if (!raw) return [];

  const localResults = searchLocalCatalog(raw, 8);
  const seen = new Set(localResults.map((r) => r.symbol.toUpperCase()));
  const merged = [...localResults];

  // Try live Yahoo Finance search API
  try {
    const path = `/v1/finance/search?q=${encodeURIComponent(raw)}&quotesCount=10&newsCount=0&lang=zh-Hant-TW&region=TW`;
    const data = await fetchYahooJson(path, 5000);
    const quotes = Array.isArray(data?.quotes) ? data.quotes : [];

    for (const q of quotes) {
      if (!q?.symbol) continue;
      if (q.quoteType && !['EQUITY', 'ETF', 'INDEX', 'MUTUALFUND', 'CRYPTOCURRENCY'].includes(q.quoteType)) {
        continue;
      }
      const sym = String(q.symbol).toUpperCase();
      if (seen.has(sym)) continue;
      seen.add(sym);

      const catalogEntry = CATALOG_BY_SYMBOL.get(sym);
      merged.push({
        symbol: sym,
        name: catalogEntry?.name || q.shortname || q.longname || sym,
        market: catalogEntry?.market || inferMarket(sym),
        exchange: q.exchDisp || q.exchange || '',
        quoteType: q.quoteType || '',
        source: 'yahoo'
      });
    }
  } catch {
    // Graceful fallback: local catalog + direct ticker suggestions still work
  }

  // If user typed a Taiwan stock/ETF code like "00919" or "00937B" without suffix, offer .TW and .TWO quick picks
  const upperRaw = raw.toUpperCase();
  if (/^\d{4,6}[A-Z]?$/.test(upperRaw)) {
    const isLikelyBond = upperRaw.endsWith('B');
    const candidates = isLikelyBond
      ? [`${upperRaw}.TWO`, `${upperRaw}.TW`]
      : [`${upperRaw}.TW`, `${upperRaw}.TWO`];

    for (const sym of candidates) {
      if (!seen.has(sym)) {
        seen.add(sym);
        merged.push({
          symbol: sym,
          name: sym.endsWith('.TWO') ? `${upperRaw}（台股上櫃直接查詢）` : `${upperRaw}（台股上市直接查詢）`,
          market: 'TW',
          exchange: sym.endsWith('.TWO') ? 'TPEx' : 'TWSE',
          source: 'direct'
        });
      }
    }
  } else if (/^[A-Z0-9][A-Z0-9.-]{0,11}$/.test(upperRaw) && !seen.has(upperRaw)) {
    merged.push({
      symbol: upperRaw,
      name: `${upperRaw}（直接以代號新增）`,
      market: inferMarket(upperRaw),
      exchange: inferMarket(upperRaw) === 'TW' ? 'TW' : 'US / Global',
      source: 'direct'
    });
  }

  return merged.slice(0, 12);
}
