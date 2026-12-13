import { fetchMaiCoinCrypto } from '../lib/maicoin.js';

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
    const daysParam = Number(url.searchParams.get('days')) || 30;
    const days = Math.min(Math.max(daysParam, 7), 180);

    const pairs = await fetchMaiCoinCrypto(days);
    return sendJson(
      res,
      200,
      {
        exchange: 'MaiCoin MAX',
        periodDays: days,
        fetchedAt: new Date().toISOString(),
        pairs
      },
      'public, s-maxage=15, stale-while-revalidate=45'
    );
  } catch (err) {
    return sendJson(res, 502, {
      error: err?.message || 'MaiCoin MAX API 連線失敗',
      pairs: []
    });
  }
}
