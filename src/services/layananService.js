const layananRepository = require('../repositories/layananRepository');
const pesananRepository = require('../repositories/pesananRepository');
const { httpError } = require('../utils/httpError');
const { teksTerisi } = require('../utils/validasi');

const validasi = ({ nama_layanan, durasi_jam, harga_per_kg, deskripsi }) => {
  if (!teksTerisi(nama_layanan)) throw httpError(400, 'Nama layanan wajib diisi');
  if (!Number.isInteger(Number(durasi_jam)) || Number(durasi_jam) <= 0) {
    throw httpError(400, 'Durasi harus bilangan bulat lebih dari 0');
  }
  if (!(Number(harga_per_kg) > 0)) throw httpError(400, 'Harga per kg harus lebih dari 0');
  return {
    nama_layanan,
    durasi_jam: Number(durasi_jam),
    harga_per_kg: Number(harga_per_kg),
    deskripsi: deskripsi || null,
  };
};

const ambil = async (id) => {
  const layanan = await layananRepository.ambilById(id);
  if (!layanan) throw httpError(404, 'Layanan tidak ditemukan');
  return layanan;
};

exports.daftar = (search = '') => layananRepository.cari(search);

exports.detail = ambil;

exports.tambah = (body) => layananRepository.tambah(validasi(body));

exports.ubah = async (id, body) => {
  const data = validasi(body);
  return layananRepository.ubah(await ambil(id), data);
};

exports.hapus = async (id) => {
  const layanan = await ambil(id);
  // Riwayat pesanan tetap membutuhkan data layanan, jadi yang pernah dipakai tidak boleh dihapus
  if ((await pesananRepository.hitung({ layanan_id: id })) > 0) {
    throw httpError(409, 'Layanan tidak bisa dihapus karena sudah dipakai pesanan');
  }
  await layananRepository.hapus(layanan);
};
