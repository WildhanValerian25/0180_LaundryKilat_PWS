const { execSync } = require('child_process');

const cli = (perintah) => execSync(`npx sequelize-cli ${perintah} --env test`, { stdio: 'pipe' });

// Dijalankan sekali sebelum semua test: siapkan database <DB_NAME>_test beserta tabelnya
module.exports = async (globalConfig) => {
  // npm run test:unit tidak membutuhkan database
  if (/unit/.test(globalConfig.testPathPattern)) return;

  try {
    cli('db:create');
  } catch (err) {
    const pesan = `${err.stdout}${err.stderr}`;
    if (!pesan.includes('already exists')) throw new Error(`Database test gagal dibuat:\n${pesan}`);
  }
  cli('db:migrate');
};
