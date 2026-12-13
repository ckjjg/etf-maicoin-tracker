/**
 * Default watchlist ported directly from the user's Python script,
 * plus a curated Taiwan + US ETF & stock catalog for instant Traditional Chinese search.
 */

export const DEFAULT_ETFS = [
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

export const POPULAR_CATALOG = [
  ...DEFAULT_ETFS,
  // 熱門台股 ETF (上市 TWSE)
  { symbol: '0050.TW', name: '元大台灣50', market: 'TW', exchange: 'TWSE' },
  { symbol: '0056.TW', name: '元大高股息', market: 'TW', exchange: 'TWSE' },
  { symbol: '006208.TW', name: '富邦台50', market: 'TW', exchange: 'TWSE' },
  { symbol: '00878.TW', name: '國泰永續高股息', market: 'TW', exchange: 'TWSE' },
  { symbol: '00919.TW', name: '群益台灣精選高息', market: 'TW', exchange: 'TWSE' },
  { symbol: '00929.TW', name: '復華台灣科技優息', market: 'TW', exchange: 'TWSE' },
  { symbol: '00940.TW', name: '元大台灣價值高息', market: 'TW', exchange: 'TWSE' },
  { symbol: '00713.TW', name: '元大台灣高息低波', market: 'TW', exchange: 'TWSE' },
  { symbol: '00850.TW', name: '元大臺灣ESG永續', market: 'TW', exchange: 'TWSE' },
  { symbol: '00881.TW', name: '國泰台灣5G+', market: 'TW', exchange: 'TWSE' },
  { symbol: '00891.TW', name: '中信關鍵半導體', market: 'TW', exchange: 'TWSE' },
  { symbol: '00915.TW', name: '凱基優選高股息30', market: 'TW', exchange: 'TWSE' },
  { symbol: '00922.TW', name: '國泰台灣領袖50', market: 'TW', exchange: 'TWSE' },
  { symbol: '00923.TW', name: '群益台ESG低碳50', market: 'TW', exchange: 'TWSE' },
  { symbol: '00646.TW', name: '元大S&P500', market: 'TW', exchange: 'TWSE' },
  { symbol: '00662.TW', name: '富邦NASDAQ', market: 'TW', exchange: 'TWSE' },
  { symbol: '00757.TW', name: '統一FANG+', market: 'TW', exchange: 'TWSE' },
  { symbol: '00830.TW', name: '國泰費城半導體', market: 'TW', exchange: 'TWSE' },
  { symbol: '00924.TW', name: '復華S&P500成長', market: 'TW', exchange: 'TWSE' },
  { symbol: '00733.TW', name: '富邦臺灣中小', market: 'TW', exchange: 'TWSE' },
  { symbol: '0051.TW', name: '元大中型100', market: 'TW', exchange: 'TWSE' },
  { symbol: '0052.TW', name: '富邦科技', market: 'TW', exchange: 'TWSE' },
  { symbol: '00631L.TW', name: '元大台灣50正2', market: 'TW', exchange: 'TWSE' },
  // 熱門台股債券 ETF (上櫃 TPEx)
  { symbol: '00679B.TWO', name: '元大美債20年', market: 'TW', exchange: 'TPEx' },
  { symbol: '00687B.TWO', name: '國泰20年美債', market: 'TW', exchange: 'TPEx' },
  { symbol: '00720B.TWO', name: '元大投資級公司債', market: 'TW', exchange: 'TPEx' },
  { symbol: '00725B.TWO', name: '國泰投資級公司債', market: 'TW', exchange: 'TPEx' },
  { symbol: '00740B.TWO', name: '富邦全球投等債', market: 'TW', exchange: 'TPEx' },
  { symbol: '00772B.TWO', name: '中信高評級公司債', market: 'TW', exchange: 'TPEx' },
  { symbol: '00795B.TWO', name: '中信美國公債20年', market: 'TW', exchange: 'TPEx' },
  { symbol: '00933B.TWO', name: '國泰10Y+金融債', market: 'TW', exchange: 'TPEx' },
  { symbol: '00937B.TWO', name: '群益ESG投等債20+', market: 'TW', exchange: 'TPEx' },
  { symbol: '00864B.TWO', name: '中信美國市政債', market: 'TW', exchange: 'TPEx' },
  // 熱門台股個股
  { symbol: '2330.TW', name: '台積電', market: 'TW', exchange: 'TWSE' },
  { symbol: '2317.TW', name: '鴻海', market: 'TW', exchange: 'TWSE' },
  { symbol: '2454.TW', name: '聯發科', market: 'TW', exchange: 'TWSE' },
  { symbol: '2308.TW', name: '台達電', market: 'TW', exchange: 'TWSE' },
  { symbol: '2382.TW', name: '廣達', market: 'TW', exchange: 'TWSE' },
  { symbol: '2881.TW', name: '富邦金', market: 'TW', exchange: 'TWSE' },
  { symbol: '2882.TW', name: '國泰金', market: 'TW', exchange: 'TWSE' },
  { symbol: '2884.TW', name: '玉山金', market: 'TW', exchange: 'TWSE' },
  { symbol: '2886.TW', name: '兆豐金', market: 'TW', exchange: 'TWSE' },
  { symbol: '2891.TW', name: '中信金', market: 'TW', exchange: 'TWSE' },
  { symbol: '2412.TW', name: '中華電', market: 'TW', exchange: 'TWSE' },
  { symbol: '3711.TW', name: '日月光投控', market: 'TW', exchange: 'TWSE' },
  { symbol: '2303.TW', name: '聯電', market: 'TW', exchange: 'TWSE' },
  { symbol: '2603.TW', name: '長榮', market: 'TW', exchange: 'TWSE' },
  // 熱門美股 ETF
  { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'VT', name: 'Vanguard Total World Stock ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'QQQ', name: 'Invesco QQQ Trust (Nasdaq-100)', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'QQQM', name: 'Invesco NASDAQ 100 ETF', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'IVV', name: 'iShares Core S&P 500 ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'SCHD', name: 'Schwab US Dividend Equity ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'SMH', name: 'VanEck Semiconductor ETF', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'SOXX', name: 'iShares Semiconductor ETF', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'TLT', name: 'iShares 20+ Year Treasury Bond ETF', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'SGOV', name: 'iShares 0-3 Month Treasury Bond ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'AGG', name: 'iShares Core U.S. Aggregate Bond ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'BNDW', name: 'Vanguard Total World Bond ETF', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'VNQ', name: 'Vanguard Real Estate ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'GLD', name: 'SPDR Gold Shares', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'IAU', name: 'iShares Gold Trust', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'VWO', name: 'Vanguard FTSE Emerging Markets ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'VEA', name: 'Vanguard FTSE Developed Markets ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'EWT', name: 'iShares MSCI Taiwan ETF', market: 'US', exchange: 'NYSE Arca' },
  { symbol: 'IBIT', name: 'iShares Bitcoin Trust ETF', market: 'US', exchange: 'NASDAQ' },
  // 熱門美股個股
  { symbol: 'AAPL', name: 'Apple Inc.', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'GOOGL', name: 'Alphabet Inc. (Google)', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'AMZN', name: 'Amazon.com, Inc.', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'META', name: 'Meta Platforms, Inc.', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'TSLA', name: 'Tesla, Inc.', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'TSM', name: 'TSMC ADR (台積電 ADR)', market: 'US', exchange: 'NYSE' },
  { symbol: 'AVGO', name: 'Broadcom Inc.', market: 'US', exchange: 'NASDAQ' },
  { symbol: 'BRK-B', name: 'Berkshire Hathaway Inc. Class B', market: 'US', exchange: 'NYSE' }
];

export const CATALOG_BY_SYMBOL = new Map(
  POPULAR_CATALOG.map((item) => [item.symbol.toUpperCase(), item])
);

/**
 * Search the curated local catalog by ticker, base code, or Chinese/English name.
 */
export function searchLocalCatalog(query, limit = 10) {
  const raw = String(query || '').trim();
  if (!raw) return [];
  const q = raw.toLowerCase();

  const scored = [];
  for (const item of POPULAR_CATALOG) {
    const sym = item.symbol.toLowerCase();
    const baseSym = sym.split('.')[0];
    const name = item.name.toLowerCase();

    let score = 0;
    if (sym === q || baseSym === q) score = 100;
    else if (sym.startsWith(q) || baseSym.startsWith(q)) score = 85;
    else if (name.startsWith(q)) score = 80;
    else if (sym.includes(q)) score = 70;
    else if (name.includes(q)) score = 65;

    if (score > 0) {
      scored.push({
        symbol: item.symbol,
        name: item.name,
        market: item.market || (item.symbol.endsWith('.TW') || item.symbol.endsWith('.TWO') ? 'TW' : 'US'),
        exchange: item.exchange || (item.symbol.endsWith('.TWO') ? 'TPEx' : item.symbol.endsWith('.TW') ? 'TWSE' : 'US'),
        source: 'catalog',
        score
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.symbol.localeCompare(b.symbol));
  return scored.slice(0, limit).map(({ score, ...rest }) => rest);
}

/**
 * Infer market code ("TW" vs "US" vs "GLOBAL") from symbol suffix.
 */
export function inferMarket(symbol) {
  const upper = String(symbol || '').toUpperCase();
  if (upper.endsWith('.TW') || upper.endsWith('.TWO')) return 'TW';
  if (upper.includes('.')) return 'GLOBAL';
  return 'US';
}
