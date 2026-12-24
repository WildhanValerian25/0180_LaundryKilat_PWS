// Membuat .env.online berisi secret acak untuk API di Vercel: npm run online:env
const fs = require('fs');
const crypto = require('crypto');

const FILE = '.env.online';
const acak = () => crypto.randomBytes(32).toString('hex');

if (fs.existsSync(FILE)) {
  console.log(`${FILE} sudah ada, tidak ditimpa.`);
} else {
  const isi = [
    'DATABASE_URL=',
    `JWT_ACCESS_SECRET=${acak()}`,
    `JWT_REFRESH_SECRET=${acak()}`,
    'ACCESS_TOKEN_EXPIRES=15m',
    'REFRESH_TOKEN_EXPIRES=7d',
    `GATEWAY_KEY=${acak()}`,
    'SEED_PASSWORD=',
    '',
  ];
  fs.writeFileSync(FILE, isi.join('\n'), { mode: 0o600 });
  console.log(`${FILE} dibuat. Isi DATABASE_URL dan SEED_PASSWORD, lalu simpan.`);
}
