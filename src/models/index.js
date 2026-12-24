const Sequelize = require('sequelize');

const env = process.env.NODE_ENV || 'development';
const config = require('../config/config')[env];

const sequelize = new Sequelize(config.database, config.username, config.password, config);
const db = {};

// Ditulis satu per satu supaya semua file model terbawa saat deploy ke Vercel
[
  require('./user'),
  require('./refreshToken'),
  require('./layanan'),
  require('./alamat'),
  require('./pesanan'),
  require('./jadwal'),
  require('./logStatus'),
].forEach((buatModel) => {
  const model = buatModel(sequelize, Sequelize.DataTypes);
  db[model.name] = model;
});

// Hubungkan relasi setelah semua model tersedia
Object.values(db).forEach((model) => {
  if (model.associate) model.associate(db);
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
