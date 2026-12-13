/**
 * MaiCoin (MAX Digital Asset Exchange) Public REST API v3 client.
 * Fetches live BTC/TWD and ETH/TWD tickers plus 30-day daily candlesticks (k-lines)
 * from https://max-api.maicoin.com without requiring any API keys.
 */

const MAX_API_BASE = 'https://max-api.maicoin.com';

const CRYPTO_PAIRS = [
  {
    market: 'btctwd',
    pair: 'BTC/TWD',
    base: 'BTC',
    quote: 'TWD',
    name: '比特幣',
    tradeUrl: 'https://max.maicoin.com/trades/btctwd'
  },
  {
    market: 'ethtwd',
    pair: 'ETH/TWD',
    base: 'ETH',
    quote: 'TWD',
    name: '以太幣',
    tradeUrl: 'https://max.maicoin.com/trades/ethtwd'
  }
];

function formatDateYMD(unixSeconds) {
  const d = new Date(unixSeconds * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function round(num, digits = 1) {
  if (!Number.isFinite(num)) return null;
  const factor = 10 ** digits;
  return Math.round(num * factor) / factor;
}

async function fetchMaxJson(path, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${MAX_API_BASE}${path}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`MAX API HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

/**
 * Parse MAX v3 ticker + daily k-line array into normalized crypto summary.
 * MAX k-line tuple format: [timestampSec, open, high, low, close, volume]
 */
export function normalizeMaxPair(pairMeta, ticker, klines, days = 30) {
  const last = Number(ticker?.last);
  const open24h = Number(ticker?.open);
  const high24h = Number(ticker?.high);
  const low24h = Number(ticker?.low);
  const buy = Number(ticker?.buy);
  const sell = Number(ticker?.sell);
  const volBase = Number(ticker?.vol);
  const volTwd = Number(ticker?.vol_in_quote);

  const change24h =
    Number.isFinite(last) && Number.isFinite(open24h) ? round(last - open24h, 1) : null;
  const change24hPercent =
    Number.isFinite(last) && Number.isFinite(open24h) && open24h > 0
      ? round(((last - open24h) / open24h) * 100, 2)
      : null;

  let minLow = Infinity;
  let minLowDate = null;
  let maxHigh = -Infinity;
  let maxHighDate = null;
  const sparkline = [];

  if (Array.isArray(klines)) {
    for (const bar of klines) {
      if (!Array.isArray(bar) || bar.length < 5) continue;
      const ts = Number(bar[0]);
      const high = Number(bar[2]);
      const low = Number(bar[3]);
      const close = Number(bar[4]);

      if (Number.isFinite(low) && low > 0 && low < minLow) {
        minLow = low;
        minLowDate = formatDateYMD(ts);
      }
      if (Number.isFinite(high) && high > 0 && high > maxHigh) {
        maxHigh = high;
        maxHighDate = formatDateYMD(ts);
      }
      if (Number.isFinite(close) && close > 0) {
        sparkline.push({
          date: formatDateYMD(ts),
          close: round(close, 1),
          low: Number.isFinite(low) ? round(low, 1) : round(close, 1)
        });
      }
    }
  }

  // Ensure 24h intraday low/high is also accounted for in the 30-day extremum
  if (Number.isFinite(low24h) && low24h > 0 && low24h < minLow) {
    minLow = low24h;
    minLowDate = formatDateYMD(Number(ticker?.at) || Math.floor(Date.now() / 1000));
  }
  if (Number.isFinite(high24h) && high24h > 0 && high24h > maxHigh) {
    maxHigh = high24h;
    maxHighDate = formatDateYMD(Number(ticker?.at) || Math.floor(Date.now() / 1000));
  }

  const periodLow = Number.isFinite(minLow) ? round(minLow, 1) : null;
  const periodHigh = Number.isFinite(maxHigh) ? round(maxHigh, 1) : null;
  const distanceFromLowPct =
    Number.isFinite(last) && periodLow != null && periodLow > 0
      ? round(((last - periodLow) / periodLow) * 100, 2)
      : null;

  const rangePosition =
    Number.isFinite(last) &&
    periodLow != null &&
    periodHigh != null &&
    periodHigh > periodLow
      ? Math.max(0, Math.min(1, (last - periodLow) / (periodHigh - periodLow)))
      : 0.5;

  return {
    ...pairMeta,
    source: 'MaiCoin MAX',
    last: Number.isFinite(last) ? round(last, 1) : null,
    buy: Number.isFinite(buy) ? round(buy, 1) : null,
    sell: Number.isFinite(sell) ? round(sell, 1) : null,
    open24h: Number.isFinite(open24h) ? round(open24h, 1) : null,
    high24h: Number.isFinite(high24h) ? round(high24h, 1) : null,
    low24h: Number.isFinite(low24h) ? round(low24h, 1) : null,
    change24h,
    change24hPercent,
    volBase: Number.isFinite(volBase) ? round(volBase, 4) : null,
    volTwd: Number.isFinite(volTwd) ? Math.round(volTwd) : null,
    periodDays: days,
    periodLow,
    periodLowDate: minLowDate,
    periodHigh,
    periodHighDate: maxHighDate,
    distanceFromLowPct,
    rangePosition: Math.round(rangePosition * 1000) / 1000,
    sparkline,
    updatedAt: ticker?.at
      ? new Date(Number(ticker.at) * 1000).toISOString()
      : new Date().toISOString(),
    error: null
  };
}

/**
 * Fetch BTC/TWD and ETH/TWD live tickers and N-day daily k-lines from MaiCoin MAX API v3.
 */
export async function fetchMaiCoinCrypto(days = 30) {
  const safeDays = Math.min(Math.max(Number(days) || 30, 7), 180);
  const queryMarkets = CRYPTO_PAIRS.map((p) => `markets[]=${p.market}`).join('&');

  const [tickers, ...klineLists] = await Promise.all([
    fetchMaxJson(`/api/v3/tickers?${queryMarkets}`),
    ...CRYPTO_PAIRS.map((p) =>
      fetchMaxJson(`/api/v3/k?market=${p.market}&limit=${safeDays}&period=1440`).catch(() => [])
    )
  ]);

  const tickerByMarket = new Map(
    (Array.isArray(tickers) ? tickers : []).map((t) => [String(t.market).toLowerCase(), t])
  );

  return CRYPTO_PAIRS.map((pairMeta, idx) =>
    normalizeMaxPair(pairMeta, tickerByMarket.get(pairMeta.market), klineLists[idx], safeDays)
  );
}
