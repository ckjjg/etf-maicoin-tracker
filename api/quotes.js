import { DEFAULT_ETFS } from '../lib/catalog.js';
import { fetchStockQuotesBatch } from '../lib/yahoo.js';

function sendJson(res, statusCode, data, cacheControl) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (cacheControl) {
    res.setHeader('Cache-Control', cacheControl);
  }
  res.end(JSON.stringify(data));
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const url = new URL(req.url, 'http://localhost');
    const symbolsParam = url.searchParams.get('symbols');
    const daysParam = Number(url.searchParams.get('days')) || 30;
    const days = Math.min(Math.max(daysParam, 7), 365);

    const symbols = symbolsParam
      ? symbolsParam
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
          .slice(0, 40)
      : DEFAULT_ETFS.map((e) => e.symbol);

    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 86400 * 1000);
    const items = await fetchStockQuotesBatch(symbols, days, 4);

    return sendJson(
      res,
      200,
      {
        periodDays: days,
        startDate: startDate.toISOString().slice(0, 10),
        endDate: endDate.toISOString().slice(0, 10),
        fetchedAt: endDate.toISOString(),
        items
      },
      'public, s-maxage=120, stale-while-revalidate=300'
    );
  } catch (err) {
    return sendJson(res, 500, {
      error: err?.message || '查詢股票報價失敗'
    });
  }
}
