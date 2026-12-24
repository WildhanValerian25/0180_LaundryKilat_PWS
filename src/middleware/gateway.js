const crypto = require('crypto');

const sama = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

// Di VPS, API hanya menerima request dari gateway yang membawa GATEWAY_KEY.
// Di laptop GATEWAY_KEY dikosongkan, jadi API bisa diakses langsung.
const cekGateway = (req, res, next) => {
  const kunci = process.env.GATEWAY_KEY;
  if (!kunci) return next();
  if (!sama(req.headers['x-gateway-key'] || '', kunci)) {
    return res.status(403).json({ message: 'Akses harus melalui gateway', data: null });
  }
  // IP asli pengguna, karena req.ip di sini adalah IP gateway
  req.ipPengguna = req.headers['x-client-ip'];
  next();
};

module.exports = { cekGateway };
