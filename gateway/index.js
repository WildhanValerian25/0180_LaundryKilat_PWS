const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { cariLayanan } = require('./routes');

const BATAS_WAKTU = 15000;
const app = express();

const tolak = (res, status, message) => res.status(status).json({ message, data: null });

app.disable('x-powered-by');
app.set('trust proxy', 1); // IP pengguna diisi oleh Vercel
app.use(cors());

// 1. Rate limiting per IP. Hitungannya disimpan di memori tiap instance Vercel,
//    jadi API di VPS tetap punya rate limiting sendiri sebagai lapisan kedua.
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: Number(process.env.BATAS_GATEWAY) || 100,
    standardHeaders: false,
    legacyHeaders: false,
    handler: (req, res) => tolak(res, 429, 'Terlalu banyak request ke gateway, coba lagi dalam 1 menit'),
  })
);

app.get('/', (req, res) =>
  res.json({ message: 'Gateway Laundry Kilat berjalan', data: { dokumentasi: '/api-docs' } })
);

// 2. Hanya path yang terdaftar yang diteruskan
app.use((req, res, next) => {
  // Path seperti /api/health/../layanan ditolak, supaya pemeriksaan token tidak bisa dilewati
  const pathBersih = new URL(req.path, 'http://gateway').pathname;
  const layanan = pathBersih === req.path && cariLayanan(req.path);
  if (!layanan) return tolak(res, 404, `Endpoint ${req.method} ${req.path} tidak ditemukan`);
  req.layanan = layanan;
  next();
});

// 3. Token diperiksa di gateway, jadi request tanpa token yang sah tidak sampai ke VPS
app.use((req, res, next) => {
  if (req.layanan.publik) return next();
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return tolak(res, 401, 'Token tidak ditemukan');
  try {
    jwt.verify(header.slice(7), process.env.JWT_ACCESS_SECRET);
    next();
  } catch (err) {
    return tolak(res, 401, 'Token tidak valid atau kedaluwarsa');
  }
});

// 4. Teruskan ke API di VPS
app.use(express.raw({ type: () => true, limit: '1mb' }));
app.use(async (req, res) => {
  const headers = {
    accept: req.headers.accept || '*/*',
    'x-gateway-key': process.env.GATEWAY_KEY || '',
    'x-client-ip': req.ip,
  };
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];

  try {
    const hasil = await fetch(process.env.UPSTREAM_URL.replace(/\/$/, '') + req.originalUrl, {
      method: req.method,
      headers,
      body: Buffer.isBuffer(req.body) && req.body.length > 0 ? req.body : undefined,
      signal: AbortSignal.timeout(BATAS_WAKTU),
    });
    // 502 dari Nginx berbentuk HTML, jadi diganti supaya aplikasi tetap menerima JSON
    if (hasil.status === 502) return tolak(res, 502, 'Server API sedang tidak aktif');
    const isi = Buffer.from(await hasil.arrayBuffer());
    ['content-type', 'retry-after', 'ratelimit', 'ratelimit-policy'].forEach((nama) => {
      if (hasil.headers.has(nama)) res.set(nama, hasil.headers.get(nama));
    });
    return res.status(hasil.status).send(isi);
  } catch (err) {
    console.error('Gagal meneruskan ke VPS:', err.message);
    if (err.name === 'TimeoutError') return tolak(res, 504, 'Server terlalu lama merespons');
    return tolak(res, 502, 'Server API tidak bisa dihubungi');
  }
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 413) return tolak(res, 413, 'Data yang dikirim terlalu besar');
  console.error(err);
  return tolak(res, 500, 'Terjadi kesalahan pada gateway');
});

// Di laptop dijalankan dengan "npm start", di Vercel app langsung dipakai
if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log(`Gateway berjalan di http://localhost:${PORT}`));
}

module.exports = app;
