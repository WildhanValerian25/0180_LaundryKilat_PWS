const alamatRepository = require('../repositories/alamatRepository');
const pesananRepository = require('../repositories/pesananRepository');
const { httpError } = require('../utils/httpError');
const { teksTerisi } = require('../utils/validasi');

const validasi = ({ label, alamat_lengkap, catatan }) => {
  if (!teksTerisi(label, alamat_lengkap)) throw httpError(400, 'Label dan alamat lengkap wajib diisi');
  return { label, alamat_lengkap, catatan: catatan || null };
};

// Alamat milik orang lain dianggap tidak ditemukan
const ambil = async (id, userId) => {
  const alamat = await alamatRepository.ambilMilikUser(id, userId);
  if (!alamat) throw httpError(404, 'Alamat tidak ditemukan');
  return alamat;
};

exports.daftar = (userId, search = '') => alamatRepository.cariMilikUser(userId, search);

exports.detail = ambil;

exports.tambah = (userId, body) => alamatRepository.tambah({ user_id: userId, ...validasi(body) });

exports.ubah = async (id, userId, body) => {
  const data = validasi(body);
  return alamatRepository.ubah(await ambil(id, userId), data);
};

exports.hapus = async (id, userId) => {
  const alamat = await ambil(id, userId);
  // Riwayat pesanan tetap membutuhkan data alamat, jadi yang pernah dipakai tidak boleh dihapus
  if ((await pesananRepository.hitung({ alamat_id: id })) > 0) {
    throw httpError(409, 'Alamat tidak bisa dihapus karena sudah dipakai pesanan');
  }
  await alamatRepository.hapus(alamat);
};
