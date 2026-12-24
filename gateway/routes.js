// Daftar layanan yang boleh dilewati gateway, selain ini ditolak dengan 404
// publik: endpoint yang boleh dipanggil tanpa access token
const LAYANAN = [
  { awalan: '/api/health', publik: true },
  { awalan: '/api/auth/register', publik: true },
  { awalan: '/api/auth/login', publik: true },
  { awalan: '/api/auth/refresh', publik: true },
  { awalan: '/api/auth/logout', publik: true },
  { awalan: '/api/auth/me' },
  { awalan: '/api/layanan' },
  { awalan: '/api/alamat' },
  { awalan: '/api/pesanan' },
  { awalan: '/api/jadwal' },
  { awalan: '/api/pengguna' },
  { awalan: '/api-docs.json', publik: true },
  { awalan: '/api-docs', publik: true },
];

const cariLayanan = (path) =>
  LAYANAN.find(({ awalan }) => path === awalan || path.startsWith(`${awalan}/`));

module.exports = { LAYANAN, cariLayanan };
