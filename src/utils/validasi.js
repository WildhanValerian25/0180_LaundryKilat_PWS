const { httpError } = require('./httpError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_MAKS = 2147483647; // batas tipe INTEGER di PostgreSQL

// Semua nilai harus berupa teks dan tidak kosong
const teksTerisi = (...nilai) => nilai.every((n) => typeof n === 'string' && n.trim() !== '');

const idValid = (nilai) => Number.isInteger(Number(nilai)) && Number(nilai) > 0 && Number(nilai) <= ID_MAKS;

const wajibId = (nilai, nama) => {
  if (!idValid(nilai)) throw httpError(400, `${nama} tidak valid`);
  return Number(nilai);
};

const wajibPilihan = (nilai, pilihan, nama) => {
  if (!pilihan.includes(nilai)) throw httpError(400, `${nama} harus salah satu dari: ${pilihan.join(', ')}`);
  return nilai;
};

// Email disimpan dengan huruf kecil supaya Admin@x.com dan admin@x.com dianggap sama
const wajibEmail = (email) => {
  const rapi = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(rapi)) throw httpError(400, 'Format email tidak valid');
  return rapi;
};

const wajibPassword = (password) => {
  if (typeof password !== 'string' || password.length < 6) throw httpError(400, 'Password minimal 6 karakter');
  return password;
};

module.exports = { teksTerisi, idValid, wajibId, wajibPilihan, wajibEmail, wajibPassword };
