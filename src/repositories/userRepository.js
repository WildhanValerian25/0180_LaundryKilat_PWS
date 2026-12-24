const { Op } = require('sequelize');
const { User } = require('../models');

const TANPA_PASSWORD = { exclude: ['password'] };

exports.cari = ({ search, role }) => {
  const where = {
    [Op.or]: [{ nama: { [Op.iLike]: `%${search}%` } }, { email: { [Op.iLike]: `%${search}%` } }],
  };
  if (role) where.role = role;
  return User.findAll({ where, attributes: TANPA_PASSWORD, order: [['role', 'ASC'], ['nama', 'ASC']] });
};

exports.ambilById = (id) => User.findByPk(id, { attributes: TANPA_PASSWORD });

// Hanya untuk login, karena ikut mengambil hash password
exports.ambilByEmail = (email) => User.findOne({ where: { email } });

// Hanya untuk ganti password, karena ikut mengambil hash password
exports.ambilDenganPassword = (id) => User.findByPk(id);

exports.ambilKurir = (id) => User.findOne({ where: { id, role: 'kurir' }, attributes: TANPA_PASSWORD });

exports.tambah = (data) => User.create(data);

exports.ubah = (id, data) => User.update(data, { where: { id } });

exports.hapus = (id) => User.destroy({ where: { id } });
