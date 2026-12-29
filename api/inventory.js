// Vercel Serverless Function: /api/inventory
// Set INVENTORY_GAS_URL to the Inventory Apps Script Web App URL ending in /exec.

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!['GET', 'POST'].includes(req.method)) {
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const gasUrl = process.env.INVENTORY_GAS_URL;
  if (!gasUrl) {
    return res.status(500).json({
      success: false,
      message: 'Environment variable INVENTORY_GAS_URL belum disetel di Vercel.'
    });
  }

  try {
    let target = gasUrl;
    const options = { method: req.method, redirect: 'follow', headers: {} };

    if (req.method === 'GET') {
      const params = new URLSearchParams();
      Object.entries(req.query || {}).forEach(([key, value]) => {
        if (Array.isArray(value)) value.forEach(v => params.append(key, String(v)));
        else if (value !== undefined) params.append(key, String(value));
      });
      if (params.toString()) target += (target.includes('?') ? '&' : '?') + params.toString();
    } else {
      options.headers['Content-Type'] = 'application/json';
      options.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    }

    const upstream = await fetch(target, options);
    const text = await upstream.text();
    let data;
    try { data = JSON.parse(text); }
    catch (_) {
      return res.status(502).json({
        success: false,
        message: 'Google Apps Script tidak mengembalikan JSON. Pastikan deployment dapat diakses Anyone.',
        upstreamStatus: upstream.status,
        responsePreview: text.slice(0, 160)
      });
    }
    return res.status(upstream.ok ? 200 : upstream.status).json(data);
  } catch (error) {
    console.error('AIAS Inventory proxy error:', error);
    return res.status(502).json({ success: false, message: 'Tidak dapat menghubungi Inventory Apps Script.', detail: error.message });
  }
};
