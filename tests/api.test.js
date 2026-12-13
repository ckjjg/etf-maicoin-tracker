import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_ETFS, searchLocalCatalog } from '../lib/catalog.js';
import { parseYahooChartResponse, searchStocks } from '../lib/yahoo.js';
import { fetchMaiCoinCrypto, normalizeMaxPair } from '../lib/maicoin.js';
import { createServer } from '../scripts/dev-server.js';

test('DEFAULT_ETFS contains all 11 original ETFs from user script', () => {
  const expectedSymbols = [
    '00692.TW',
    '00771.TW',
    '00736.TW',
    '0055.TW',
    '00751B.TWO',
    'VTI',
    'VXUS',
    'BND',
    'FLJP',
    'IXJ',
    'REET'
  ];
  const actual = new Set(DEFAULT_ETFS.map((e) => e.symbol));
  assert.equal(actual.size, 11);
  for (const sym of expectedSymbols) {
    assert.ok(actual.has(sym), `Missing default ETF ${sym}`);
  }
});

test('parseYahooChartResponse accurately calculates 30-day low ignoring nulls', () => {
  const mockPayload = {
    chart: {
      result: [
        {
          meta: {
            currency: 'TWD',
            exchangeName: 'TAI',
            regularMarketPrice: 44.5,
            chartPreviousClose: 43.8,
            regularMarketTime: 1733961600
          },
          timestamp: [1733616000, 1733702400, 1733788800, 1733875200],
          indicators: {
            quote: [
              {
                low: [42.1, null, 41.25, 43.0],
                high: [43.5, null, 43.2, 45.0],
                close: [43.0, null, 42.5, 44.0]
              }
            ]
          }
        }
      ]
    }
  };

  const parsed = parseYahooChartResponse('00692.TW', mockPayload, 30);
  assert.equal(parsed.symbol, '00692.TW');
  assert.equal(parsed.name, '富邦公司治理');
  assert.equal(parsed.currency, 'TWD');
  assert.equal(parsed.periodLow, 41.25);
  assert.equal(parsed.periodHigh, 45);
  assert.equal(parsed.currentPrice, 44.5);
  assert.equal(parsed.sparkline.length, 3);
  assert.ok(parsed.distanceFromLowPct > 7 && parsed.distanceFromLowPct < 8);
});

test('searchLocalCatalog and searchStocks handle Chinese names and numeric Taiwan codes', async () => {
  const tsmc = searchLocalCatalog('台積電');
  assert.ok(tsmc.some((item) => item.symbol === '2330.TW'));

  const etfSearch = await searchStocks('00919');
  assert.ok(etfSearch.some((item) => item.symbol === '00919.TW'));

  const directBond = await searchStocks('00999B');
  assert.ok(directBond.some((item) => item.symbol === '00999B.TWO'));
});

test('normalizeMaxPair computes 24h change and 30-day low from MAX v3 payloads', () => {
  const meta = { market: 'btctwd', pair: 'BTC/TWD', base: 'BTC', quote: 'TWD', name: '比特幣' };
  const ticker = {
    market: 'btctwd',
    at: 1797119607,
    buy: '1577465.0',
    sell: '1577539.1',
    open: '1556273.0',
    low: '1556273.0',
    high: '1599181.6',
    last: '1576947.8',
    vol: '12.7044',
    vol_in_quote: '19992177.85'
  };
  const klines = [
    [1796860800, 1668306.8, 1668306.8, 1544392.0, 1551917.4, 32.381],
    [1796947200, 1552596.1, 1569729.7, 1514014.9, 1558333.3, 21.8104],
    [1797033600, 1557802.4, 1599181.6, 1557802.4, 1576947.8, 12.7001]
  ];

  const normalized = normalizeMaxPair(meta, ticker, klines, 30);
  assert.equal(normalized.last, 1576947.8);
  assert.equal(normalized.periodLow, 1514014.9);
  assert.equal(normalized.periodHigh, 1668306.8);
  assert.ok(normalized.change24hPercent > 1.3);
  assert.equal(normalized.sparkline.length, 3);
});

test('Live MaiCoin MAX API returns valid BTC/TWD and ETH/TWD data', async () => {
  const pairs = await fetchMaiCoinCrypto(30);
  assert.equal(pairs.length, 2);
  const btc = pairs.find((p) => p.market === 'btctwd');
  const eth = pairs.find((p) => p.market === 'ethtwd');

  assert.ok(btc && btc.last > 100000, 'BTC/TWD last price should be valid');
  assert.ok(btc.periodLow > 100000, 'BTC/TWD 30d low should be valid');
  assert.ok(eth && eth.last > 10000, 'ETH/TWD last price should be valid');
  assert.ok(eth.periodLow > 10000, 'ETH/TWD 30d low should be valid');
});

test('Local HTTP server serves static assets and API routes', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const htmlRes = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('ETF 低點追蹤'));

    const searchRes = await fetch(`http://127.0.0.1:${port}/api/search?q=0050`);
    assert.equal(searchRes.status, 200);
    const searchJson = await searchRes.json();
    assert.ok(searchJson.results.some((r) => r.symbol === '0050.TW'));

    const cryptoRes = await fetch(`http://127.0.0.1:${port}/api/crypto?days=30`);
    assert.equal(cryptoRes.status, 200);
    const cryptoJson = await cryptoRes.json();
    assert.equal(cryptoJson.pairs.length, 2);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
