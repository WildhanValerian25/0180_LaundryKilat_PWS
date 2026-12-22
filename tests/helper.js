const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { sequelize, User, Layanan } = require('../src/models');

const PASSWORD = 'rahasia1';

// Kosongkan semua tabel, lalu isi satu akun per role dan satu layanan
const siapkanData = async () => {
  if (!sequelize.config.database.endsWith('_test')) throw new Error('Test hanya boleh memakai database _test');
  await sequelize.query('TRUNCATE users, layanan_express RESTART IDENTITY CASCADE');

  const password = await bcrypt.hash(PASSWORD, 4);
  const [admin, kurir, pelanggan, pelangganLain] = await User.bulkCreate([
    { nama: 'Admin', email: 'admin@test.com', password, role: 'admin' },
    { nama: 'Kurir', email: 'kurir@test.com', password, role: 'kurir' },
    { nama: 'Pelanggan', email: 'pelanggan@test.com', password, role: 'pelanggan' },
    { nama: 'Orang Lain', email: 'lain@test.com', password, role: 'pelanggan' },
  ]);
  const layanan = await Layanan.create({ nama_layanan: 'Kilat 3 Jam', durasi_jam: 3, harga_per_kg: 15000 });
  return { admin, kurir, pelanggan, pelangganLain, layanan };
};

const login = async (email, password = PASSWORD) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data;
};

// Contoh: await kirim('post', '/api/layanan', token, { ... })
const kirim = (method, url, token, body) => {
  const req = request(app)[method](url);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return body ? req.send(body) : req;
};

const tutup = () => sequelize.close();

module.exports = { app, request, PASSWORD, siapkanData, login, kirim, tutup };
