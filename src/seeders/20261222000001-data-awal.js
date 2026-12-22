const bcrypt = require('bcryptjs');

const EMAIL_AWAL = ['admin@kilat.com', 'kurir@kilat.com', 'pelanggan@kilat.com'];
const LAYANAN_AWAL = ['Kilat 3 Jam', 'Kilat 6 Jam', 'Kilat 12 Jam'];

module.exports = {
  async up(queryInterface) {
    const passwordAwal = process.env.SEED_PASSWORD;
    if (!passwordAwal || passwordAwal.length < 6) {
      throw new Error('Isi SEED_PASSWORD di file .env, minimal 6 karakter');
    }
    const password = await bcrypt.hash(passwordAwal, 10);

    await queryInterface.bulkInsert('users', [
      { nama: 'Admin Kilat', email: 'admin@kilat.com', password, role: 'admin' },
      { nama: 'Kurir Kilat', email: 'kurir@kilat.com', password, role: 'kurir' },
      { nama: 'Pelanggan Kilat', email: 'pelanggan@kilat.com', password, role: 'pelanggan' },
    ]);
    await queryInterface.bulkInsert('layanan_express', [
      { nama_layanan: 'Kilat 3 Jam', durasi_jam: 3, harga_per_kg: 15000, deskripsi: 'Selesai dalam 3 jam' },
      { nama_layanan: 'Kilat 6 Jam', durasi_jam: 6, harga_per_kg: 12000, deskripsi: 'Selesai dalam 6 jam' },
      { nama_layanan: 'Kilat 12 Jam', durasi_jam: 12, harga_per_kg: 9000, deskripsi: 'Selesai dalam 12 jam' },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('layanan_express', { nama_layanan: LAYANAN_AWAL });
    await queryInterface.bulkDelete('users', { email: EMAIL_AWAL });
  },
};
