const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const refreshTokenRepository = require('../repositories/refreshTokenRepository');
const { httpError } = require('../utils/httpError');
const { teksTerisi, wajibEmail, wajibPassword } = require('../utils/validasi');
const { generateAccessToken, generateRefreshToken } = require('../utils/token');

exports.register = async ({ nama, email, password, no_hp }) => {
  if (!teksTerisi(nama, email, password)) throw httpError(400, 'Nama, email, dan password wajib diisi');
  const emailRapi = wajibEmail(email);
  wajibPassword(password);
  if (await userRepository.ambilByEmail(emailRapi)) throw httpError(409, 'Email sudah terdaftar');

  // Role selalu pelanggan, akun admin dan kurir hanya bisa dibuat oleh admin
  const user = await userRepository.tambah({
    nama,
    email: emailRapi,
    password: await bcrypt.hash(password, 10),
    no_hp: no_hp || null,
    role: 'pelanggan',
  });
  return { id: user.id, nama: user.nama, email: user.email, role: user.role };
};

exports.login = async ({ email, password }) => {
  if (!teksTerisi(email, password)) throw httpError(400, 'Email dan password wajib diisi');
  const user = await userRepository.ambilByEmail(email.trim().toLowerCase());
  // Pesan disamakan supaya orang lain tidak bisa menebak email mana yang terdaftar
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw httpError(401, 'Email atau password salah');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await refreshTokenRepository.simpan({
    user_id: user.id,
    token: refreshToken,
    expires_at: new Date(jwt.decode(refreshToken).exp * 1000),
  });
  return {
    accessToken,
    refreshToken,
    user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
  };
};

exports.refresh = async ({ refreshToken }) => {
  if (!teksTerisi(refreshToken)) throw httpError(400, 'Refresh token wajib dikirim');
  // Token yang sudah logout tidak ada lagi di database, jadi langsung ditolak
  if (!(await refreshTokenRepository.ambilAktif(refreshToken))) {
    throw httpError(401, 'Refresh token tidak valid');
  }
  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    throw httpError(401, 'Refresh token kedaluwarsa');
  }
  const user = await userRepository.ambilById(payload.id);
  if (!user) throw httpError(401, 'Akun sudah tidak ada');
  return { accessToken: generateAccessToken(user) };
};

exports.logout = async ({ refreshToken }) => {
  if (!teksTerisi(refreshToken)) throw httpError(400, 'Refresh token wajib dikirim');
  await refreshTokenRepository.hapus(refreshToken);
};

exports.profil = async (userId) => {
  const user = await userRepository.ambilById(userId);
  if (!user) throw httpError(404, 'Akun tidak ditemukan');
  const { id, nama, email, no_hp, role } = user;
  return { id, nama, email, no_hp, role };
};
