const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const LIMA_BELAS_MENIT = 15 * 60 * 1000;

const buatPembatas = (maks, pesan, opsi = {}) =>
  rateLimit({
    windowMs: LIMA_BELAS_MENIT,
    limit: maks,
    standardHeaders: 'draft-7', // sisa kuota dikirim lewat header RateLimit
    legacyHeaders: false,
    // Lewat gateway: hitung per pengguna, bukan per gateway
    keyGenerator: (req) => ipKeyGenerator(req.ipPengguna || req.ip),
    handler: (req, res) => res.status(429).json({ message: pesan, data: null }),
    ...opsi,
  });

// Batas umum untuk semua endpoint
const batasRequest = buatPembatas(
  Number(process.env.BATAS_REQUEST) || 500,
  'Terlalu banyak request, coba lagi nanti'
);

// Hanya menghitung login yang gagal (401), supaya password tidak bisa ditebak berulang kali
const batasLogin = buatPembatas(
  Number(process.env.BATAS_LOGIN_GAGAL) || 10,
  'Terlalu banyak percobaan login, coba lagi dalam 15 menit',
  { skipSuccessfulRequests: true, requestWasSuccessful: (req, res) => res.statusCode !== 401 }
);

module.exports = { batasRequest, batasLogin };
