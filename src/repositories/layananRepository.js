const { Op } = require('sequelize');
const { Layanan } = require('../models');

exports.cari = (search) =>
  Layanan.findAll({
    where: { nama_layanan: { [Op.iLike]: `%${search}%` } },
    order: [['durasi_jam', 'ASC']],
  });

exports.ambilById = (id) => Layanan.findByPk(id);

exports.tambah = (data) => Layanan.create(data);

exports.ubah = (layanan, data) => layanan.update(data);

exports.hapus = (layanan) => layanan.destroy();
