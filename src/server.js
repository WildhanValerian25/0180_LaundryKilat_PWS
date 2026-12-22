require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 3000;

const mulai = async () => {
  try {
    await sequelize.authenticate();
    console.log('Koneksi PostgreSQL berhasil');
  } catch (err) {
    console.error('Gagal terhubung ke PostgreSQL:', err.message);
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
};

mulai();
