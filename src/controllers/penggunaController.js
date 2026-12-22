const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { httpError, kirimError } = require('../utils/httpError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_VALID = ['admin', 'kurir', 'pelanggan'];
const KOLOM = 'id, nama, email, no_hp, role, created_at';

// GET /api/pengguna?search=&role=
exports.getAll = async (req, res) => {
  try {
    const search = `%${req.query.search || ''}%`;
    let sql = `SELECT ${KOLOM} FROM users WHERE (nama LIKE ? OR email LIKE ?)`;
    const params = [search, search];
    if (req.query.role) {
      sql += ' AND role = ?';
      params.push(req.query.role);
    }
    sql += ' ORDER BY role, nama';
    const [rows] = await pool.query(sql, params);
    return res.json({ message: 'Daftar pengguna', data: rows });
  } catch (err) {
    return kirimError(res, err);
  }
};

// GET /api/pengguna/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT ${KOLOM} FROM users WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) throw httpError(404, 'Pengguna tidak ditemukan');
    return res.json({ message: 'Detail pengguna', data: rows[0] });
  } catch (err) {
    return kirimError(res, err);
  }
};

// POST /api/pengguna  (admin menambah akun kurir/admin)
exports.create = async (req, res) => {
  try {
    const { nama, email, password, no_hp } = req.body;
    const role = req.body.role || 'kurir';
    if (!nama || !email || !password) throw httpError(400, 'Nama, email, dan password wajib diisi');
    if (!EMAIL_REGEX.test(email)) throw httpError(400, 'Format email tidak valid');
    if (typeof password !== 'string' || password.length < 6) throw httpError(400, 'Password minimal 6 karakter');
    if (!ROLE_VALID.includes(role)) throw httpError(400, 'Role tidak valid');

    const [cek] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (cek.length > 0) throw httpError(409, 'Email sudah terdaftar');

    const hash = await bcrypt.hash(password, 10);
    const [hasil] = await pool.query(
      'INSERT INTO users (nama, email, password, no_hp, role) VALUES (?, ?, ?, ?, ?)',
      [nama, email, hash, no_hp || null, role]
    );
    return res.status(201).json({
      message: 'Pengguna berhasil ditambahkan',
      data: { id: hasil.insertId, nama, email, no_hp: no_hp || null, role },
    });
  } catch (err) {
    return kirimError(res, err);
  }
};

// PUT /api/pengguna/:id  (password boleh dikosongkan jika tidak diganti)
exports.update = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) throw httpError(404, 'Pengguna tidak ditemukan');
    const lama = rows[0];

    const nama = req.body.nama || lama.nama;
    const email = req.body.email || lama.email;
    const noHp = req.body.no_hp !== undefined ? req.body.no_hp : lama.no_hp;
    const role = req.body.role || lama.role;

    if (!EMAIL_REGEX.test(email)) throw httpError(400, 'Format email tidak valid');
    if (!ROLE_VALID.includes(role)) throw httpError(400, 'Role tidak valid');
    if (lama.id === req.user.id && role !== 'admin') {
      throw httpError(400, 'Admin tidak bisa menurunkan role akunnya sendiri');
    }
    const [dobel] = await pool.query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, lama.id]);
    if (dobel.length > 0) throw httpError(409, 'Email sudah dipakai pengguna lain');

    let hash = lama.password;
    if (req.body.password) {
      if (typeof req.body.password !== 'string' || req.body.password.length < 6) throw httpError(400, 'Password minimal 6 karakter');
      hash = await bcrypt.hash(req.body.password, 10);
    }

    await pool.query(
      'UPDATE users SET nama = ?, email = ?, no_hp = ?, role = ?, password = ? WHERE id = ?',
      [nama, email, noHp || null, role, hash, lama.id]
    );
    return res.json({ message: 'Pengguna berhasil diubah', data: { id: lama.id, nama, email, no_hp: noHp, role } });
  } catch (err) {
    return kirimError(res, err);
  }
};

// DELETE /api/pengguna/:id  (ditolak jika masih punya pesanan/jadwal)
exports.remove = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user.id) throw httpError(400, 'Tidak bisa menghapus akun sendiri');

    const [pesanan] = await pool.query('SELECT COUNT(*) AS jumlah FROM pesanan WHERE pelanggan_id = ?', [id]);
    const [jadwal] = await pool.query('SELECT COUNT(*) AS jumlah FROM jadwal_antar_jemput WHERE kurir_id = ?', [id]);
    if (pesanan[0].jumlah > 0 || jadwal[0].jumlah > 0) {
      throw httpError(409, 'Pengguna masih memiliki riwayat pesanan atau jadwal');
    }

    const [hasil] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    if (hasil.affectedRows === 0) throw httpError(404, 'Pengguna tidak ditemukan');
    return res.json({ message: 'Pengguna berhasil dihapus', data: null });
  } catch (err) {
    return kirimError(res, err);
  }
};
