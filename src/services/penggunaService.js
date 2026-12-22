const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const refreshTokenRepository = require('../repositories/refreshTokenRepository');
const pesananRepository = require('../repositories/pesananRepository');
const jadwalRepository = require('../repositories/jadwalRepository');
const { httpError } = require('../utils/httpError');
const { teksTerisi, wajibEmail, wajibPassword, wajibPilihan } = require('../utils/validasi');

const ROLE_VALID = ['admin', 'kurir', 'pelanggan'];

const ambil = async (id) => {
  const user = await userRepository.ambilById(id);
  if (!user) throw httpError(404, 'Pengguna tidak ditemukan');
  return user;
};

exports.daftar = ({ search = '', role }) => {
  if (role) wajibPilihan(role, ROLE_VALID, 'Role');
  return userRepository.cari({ search, role });
};

exports.detail = ambil;

exports.tambah = async ({ nama, email, password, no_hp, role = 'kurir' }) => {
  if (!teksTerisi(nama, email, password)) throw httpError(400, 'Nama, email, dan password wajib diisi');
  const emailRapi = wajibEmail(email);
  wajibPassword(password);
  wajibPilihan(role, ROLE_VALID, 'Role');
  if (await userRepository.ambilByEmail(emailRapi)) throw httpError(409, 'Email sudah terdaftar');

  const user = await userRepository.tambah({
    nama,
    email: emailRapi,
    password: await bcrypt.hash(password, 10),
    no_hp: no_hp || null,
    role,
  });
  return { id: user.id, nama: user.nama, email: user.email, no_hp: user.no_hp, role: user.role };
};

// Kolom yang tidak dikirim memakai nilai lama, password hanya diganti jika diisi
exports.ubah = async (id, body, adminId) => {
  const lama = await ambil(id);
  const data = {
    nama: body.nama || lama.nama,
    email: wajibEmail(body.email || lama.email),
    no_hp: (body.no_hp !== undefined ? body.no_hp : lama.no_hp) || null,
    role: wajibPilihan(body.role || lama.role, ROLE_VALID, 'Role'),
  };
  if (lama.id === adminId && data.role !== 'admin') {
    throw httpError(400, 'Admin tidak bisa menurunkan role akunnya sendiri');
  }
  const pemilikEmail = await userRepository.ambilByEmail(data.email);
  if (pemilikEmail && pemilikEmail.id !== lama.id) throw httpError(409, 'Email sudah dipakai pengguna lain');

  if (body.password) {
    data.password = await bcrypt.hash(wajibPassword(body.password), 10);
    // Password diganti, jadi semua sesi lama harus login ulang
    await refreshTokenRepository.hapusMilikUser(lama.id);
  }
  await userRepository.ubah(lama.id, data);
  const { password, ...hasil } = data;
  return { id: lama.id, ...hasil };
};

exports.hapus = async (id, adminId) => {
  if (id === adminId) throw httpError(400, 'Tidak bisa menghapus akun sendiri');
  await ambil(id);
  const jumlahPesanan = await pesananRepository.hitung({ pelanggan_id: id });
  const jumlahJadwal = await jadwalRepository.hitungMilikKurir(id);
  if (jumlahPesanan > 0 || jumlahJadwal > 0) {
    throw httpError(409, 'Pengguna masih memiliki riwayat pesanan atau jadwal');
  }
  await userRepository.hapus(id);
};
