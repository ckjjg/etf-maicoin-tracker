import { searchStocks } from '../lib/yahoo.js';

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
    const q = (url.searchParams.get('q') || '').trim();

    if (!q) {
      return sendJson(res, 200, { query: '', results: [] });
    }

    const results = await searchStocks(q);
    return sendJson(
      res,
      200,
      { query: q, results },
      'public, s-maxage=300, stale-while-revalidate=600'
    );
  } catch (err) {
    return sendJson(res, 500, {
      error: err?.message || '搜尋股票失敗',
      results: []
    });
  }
}
