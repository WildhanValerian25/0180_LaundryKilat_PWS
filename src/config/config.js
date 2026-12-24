require('dotenv').config();
const pg = require('pg');

const umum = {
  dialect: 'postgres',
  dialectModule: pg, // disebut langsung supaya ikut terbawa saat deploy ke Vercel
  logging: false,
};

// Database di laptop atau VPS, diatur lewat DB_HOST, DB_USER, dan seterusnya
const lokal = {
  ...umum,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 5432,
};

// Database online cukup memakai satu alamat DATABASE_URL, koneksinya selalu terenkripsi
const online = (alamat) => {
  const url = new URL(alamat);
  return {
    ...umum,
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    host: url.hostname,
    port: url.port || 5432,
    dialectOptions: { ssl: { require: true, rejectUnauthorized: true } },
  };
};

const config = process.env.DATABASE_URL ? online(process.env.DATABASE_URL) : lokal;

// Test selalu memakai database lokal yang terpisah, supaya data asli tidak tersentuh
const test = { ...lokal, database: `${process.env.DB_NAME}_test` };

module.exports = { development: config, test, production: config };
