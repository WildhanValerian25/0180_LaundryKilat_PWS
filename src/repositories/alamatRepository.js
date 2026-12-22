const { Op } = require('sequelize');
const { Alamat } = require('../models');

exports.cariMilikUser = (userId, search) =>
  Alamat.findAll({
    where: {
      user_id: userId,
      [Op.or]: [
        { label: { [Op.iLike]: `%${search}%` } },
        { alamat_lengkap: { [Op.iLike]: `%${search}%` } },
      ],
    },
    order: [['id', 'DESC']],
  });

exports.ambilMilikUser = (id, userId) => Alamat.findOne({ where: { id, user_id: userId } });

exports.tambah = (data) => Alamat.create(data);

exports.ubah = (alamat, data) => alamat.update(data);

exports.hapus = (alamat) => alamat.destroy();
