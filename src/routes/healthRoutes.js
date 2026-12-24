const express = require('express');
const { sequelize } = require('../models');

const router = express.Router();

// Dipakai untuk memeriksa apakah server dan database hidup
router.get('/', async (req, res) => {
  try {
    await sequelize.authenticate();
    return res.json({ message: 'Server dan database berjalan', data: { database: 'terhubung' } });
  } catch (err) {
    console.error('Health check gagal:', err.message);
    return res.status(503).json({ message: 'Database tidak terhubung', data: null });
  }
});

module.exports = router;
