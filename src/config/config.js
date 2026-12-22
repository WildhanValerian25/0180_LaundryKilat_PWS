require('dotenv').config();

// Dipakai oleh aplikasi (src/models/index.js) dan sequelize-cli
const config = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
  dialect: 'postgres',
  logging: false,
};

// Test memakai database terpisah supaya data asli tidak tersentuh
const test = { ...config, database: `${process.env.DB_NAME}_test` };

module.exports = { development: config, test, production: config };
