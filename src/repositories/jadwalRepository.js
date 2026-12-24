const { Op } = require('sequelize');
const { Jadwal, Pesanan, User, Alamat } = require('../models');

const RELASI = [
  { model: User, as: 'kurir', attributes: ['nama'] },
  {
    model: Pesanan,
    as: 'pesanan',
    attributes: ['status'],
    include: [
      { model: User, as: 'pelanggan', attributes: ['nama', 'no_hp'] },
      { model: Alamat, as: 'alamat', attributes: ['label', 'alamat_lengkap'] },
    ],
  },
];

const ratakan = (jadwal) => {
  const { kurir, pesanan, ...data } = jadwal.toJSON();
  return {
    ...data,
    nama_kurir: kurir.nama,
    status_pesanan: pesanan.status,
    nama_pelanggan: pesanan.pelanggan.nama,
    no_hp_pelanggan: pesanan.pelanggan.no_hp,
    label_alamat: pesanan.alamat.label,
    alamat_lengkap: pesanan.alamat.alamat_lengkap,
  };
};

exports.cari = async ({ search, status, jenis, kurirId, rentang }) => {
  const where = {
    [Op.or]: [
      { '$pesanan.pelanggan.nama$': { [Op.iLike]: `%${search}%` } },
      { '$pesanan.alamat.alamat_lengkap$': { [Op.iLike]: `%${search}%` } },
      { '$kurir.nama$': { [Op.iLike]: `%${search}%` } },
    ],
  };
  if (status) where.status = status;
  if (jenis) where.jenis = jenis;
  if (kurirId) where.kurir_id = kurirId;
  if (rentang) where.waktu_jadwal = { [Op.gte]: rentang.awal, [Op.lt]: rentang.akhir };
  const rows = await Jadwal.findAll({ where, include: RELASI, order: [['waktu_jadwal', 'ASC']] });
  return rows.map(ratakan);
};

exports.ambilDetail = async (id) => {
  const jadwal = await Jadwal.findByPk(id, { include: RELASI });
  return jadwal && ratakan(jadwal);
};

exports.cariByPesanan = async (pesananId) => {
  const rows = await Jadwal.findAll({
    where: { pesanan_id: pesananId },
    include: [{ model: User, as: 'kurir', attributes: ['nama'] }],
    order: [['waktu_jadwal', 'ASC']],
  });
  return rows.map((row) => {
    const { kurir, ...data } = row.toJSON();
    return { ...data, nama_kurir: kurir.nama };
  });
};

exports.ambilByJenis = (pesananId, jenis) => Jadwal.findOne({ where: { pesanan_id: pesananId, jenis } });

exports.ambilUntukDiubah = (id, transaction) => Jadwal.findByPk(id, { transaction, lock: true });

exports.tambah = (data) => Jadwal.create(data);

exports.ubah = (jadwal, data, transaction) => jadwal.update(data, { transaction });

exports.ubahById = (id, data) => Jadwal.update(data, { where: { id } });

exports.hapus = (id) => Jadwal.destroy({ where: { id } });

exports.hitungMilikKurir = (kurirId) => Jadwal.count({ where: { kurir_id: kurirId } });
