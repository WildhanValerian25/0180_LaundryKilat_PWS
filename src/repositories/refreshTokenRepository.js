const { Op } = require('sequelize');
const { RefreshToken } = require('../models');

exports.simpan = (data) => RefreshToken.create(data);

exports.ambilAktif = (token) =>
  RefreshToken.findOne({ where: { token, expires_at: { [Op.gt]: new Date() } } });

exports.hapus = (token) => RefreshToken.destroy({ where: { token } });

exports.hapusMilikUser = (userId) => RefreshToken.destroy({ where: { user_id: userId } });
