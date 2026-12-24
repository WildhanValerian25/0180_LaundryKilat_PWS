const { Op } = require('sequelize');
const { Pesanan, Layanan, User, Alamat, Jadwal } = require('../models');
const { idValid } = require('../utils/validasi');

const RELASI = [
  { model: Layanan, as: 'layanan', attributes: ['nama_layanan', 'durasi_jam', 'harga_per_kg'] },
  { model: User, as: 'pelanggan', attributes: ['nama', 'no_hp'] },
  { model: Alamat, as: 'alamat', attributes: ['label', 'alamat_lengkap'] },
];

// Ratakan data relasi supaya bentuk respons sederhana untuk aplikasi Android
const ratakan = (pesanan) => {
  const { layanan, pelanggan, alamat, ...data } = pesanan.toJSON();
  return {
    ...data,
    ...layanan,
    nama_pelanggan: pelanggan.nama,
    no_hp: pelanggan.no_hp,
    label_alamat: alamat.label,
    alamat_lengkap: alamat.alamat_lengkap,
  };
};

exports.cari = async ({ search, status, pelangganId, ids }) => {
  const where = {
    [Op.or]: [
      { '$pelanggan.nama$': { [Op.iLike]: `%${search}%` } },
      { '$layanan.nama_layanan$': { [Op.iLike]: `%${search}%` } },
      { '$alamat.label$': { [Op.iLike]: `%${search}%` } },
    ],
  };
  // Bisa juga dicari dengan nomor pesanan, contoh "12" atau "#12" (FR-PSN-05)
  const nomor = Number(String(search).trim().replace('#', ''));
  if (idValid(nomor)) where[Op.or].push({ id: nomor });
  if (status) where.status = status;
  if (pelangganId) where.pelanggan_id = pelangganId;
  if (ids) where.id = ids;
  const rows = await Pesanan.findAll({
    where,
    include: RELASI,
    order: [['created_at', 'DESC'], ['id', 'DESC']],
  });
  return rows.map(ratakan);
};

exports.ambilDetail = async (id) => {
  const pesanan = await Pesanan.findByPk(id, { include: RELASI });
  return pesanan && ratakan(pesanan);
};

// Kunci baris selama transaksi supaya dua request tidak mengubah status bersamaan
exports.ambilUntukDiubah = (id, transaction) => Pesanan.findByPk(id, { transaction, lock: true });

exports.tambah = (data, transaction) => Pesanan.create(data, { transaction });

exports.ubah = (pesanan, data, transaction) => pesanan.update(data, { transaction });

exports.hapus = (id) => Pesanan.destroy({ where: { id } });

exports.hitung = (where) => Pesanan.count({ where });

// Daftar id pesanan yang ditugaskan ke seorang kurir
exports.idTugasKurir = async (kurirId) => {
  const rows = await Jadwal.findAll({ where: { kurir_id: kurirId }, attributes: ['pesanan_id'] });
  return rows.map((row) => row.pesanan_id);
};
