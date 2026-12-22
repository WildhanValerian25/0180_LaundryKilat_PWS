const pool = require('../config/db');
const { kirimError } = require('../utils/httpError');

// GET /api/alamat?search= (milik pelanggan yang login)
exports.getAll = async (req, res) => {
  try {
    const search = `%${req.query.search || ''}%`;
    const [rows] = await pool.query(
      'SELECT * FROM alamat WHERE user_id = ? AND (label LIKE ? OR alamat_lengkap LIKE ?) ORDER BY id DESC',
      [req.user.id, search, search]
    );
    return res.json({ message: 'Daftar alamat', data: rows });
  } catch (err) {
    return kirimError(res, err);
  }
};

// GET /api/alamat/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM alamat WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Alamat tidak ditemukan', data: null });
    return res.json({ message: 'Detail alamat', data: rows[0] });
  } catch (err) {
    return kirimError(res, err);
  }
};

// POST /api/alamat
exports.create = async (req, res) => {
  try {
    const { label, alamat_lengkap, catatan } = req.body;
    if (!label || !alamat_lengkap) {
      return res.status(400).json({ message: 'Label dan alamat lengkap wajib diisi', data: null });
    }
    const [hasil] = await pool.query(
      'INSERT INTO alamat (user_id, label, alamat_lengkap, catatan) VALUES (?, ?, ?, ?)',
      [req.user.id, label, alamat_lengkap, catatan || null]
    );
    return res.status(201).json({
      message: 'Alamat berhasil ditambahkan',
      data: { id: hasil.insertId, user_id: req.user.id, label, alamat_lengkap, catatan: catatan || null },
    });
  } catch (err) {
    return kirimError(res, err);
  }
};

// PUT /api/alamat/:id
exports.update = async (req, res) => {
  try {
    const { label, alamat_lengkap, catatan } = req.body;
    if (!label || !alamat_lengkap) {
      return res.status(400).json({ message: 'Label dan alamat lengkap wajib diisi', data: null });
    }
    const [hasil] = await pool.query(
      'UPDATE alamat SET label = ?, alamat_lengkap = ?, catatan = ? WHERE id = ? AND user_id = ?',
      [label, alamat_lengkap, catatan || null, req.params.id, req.user.id]
    );
    if (hasil.affectedRows === 0) return res.status(404).json({ message: 'Alamat tidak ditemukan', data: null });
    return res.json({ message: 'Alamat berhasil diubah', data: { id: Number(req.params.id), label, alamat_lengkap, catatan } });
  } catch (err) {
    return kirimError(res, err);
  }
};

// DELETE /api/alamat/:id
exports.remove = async (req, res) => {
  try {
    // Riwayat pesanan tetap membutuhkan data alamat, jadi yang pernah dipakai tidak boleh dihapus
    const [dipakai] = await pool.query(
      'SELECT COUNT(*) AS jumlah FROM pesanan WHERE alamat_id = ? AND pelanggan_id = ?',
      [req.params.id, req.user.id]
    );
    if (dipakai[0].jumlah > 0) {
      return res.status(409).json({ message: 'Alamat tidak bisa dihapus karena sudah dipakai pesanan', data: null });
    }
    const [hasil] = await pool.query('DELETE FROM alamat WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (hasil.affectedRows === 0) return res.status(404).json({ message: 'Alamat tidak ditemukan', data: null });
    return res.json({ message: 'Alamat berhasil dihapus', data: null });
  } catch (err) {
    return kirimError(res, err);
  }
};
