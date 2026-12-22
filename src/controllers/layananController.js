const pool = require('../config/db');
const { kirimError } = require('../utils/httpError');

const validasi = ({ nama_layanan, durasi_jam, harga_per_kg }) => {
  if (!nama_layanan || !String(nama_layanan).trim()) return 'Nama layanan wajib diisi';
  if (!Number.isInteger(Number(durasi_jam)) || Number(durasi_jam) <= 0) return 'Durasi harus bilangan bulat lebih dari 0';
  if (!(Number(harga_per_kg) > 0)) return 'Harga per kg harus lebih dari 0';
  return null;
};

// GET /api/layanan?search=
exports.getAll = async (req, res) => {
  try {
    const search = `%${req.query.search || ''}%`;
    const [rows] = await pool.query(
      'SELECT * FROM layanan_express WHERE nama_layanan LIKE ? ORDER BY durasi_jam ASC',
      [search]
    );
    return res.json({ message: 'Daftar layanan', data: rows });
  } catch (err) {
    return kirimError(res, err);
  }
};

// GET /api/layanan/:id
exports.getById = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM layanan_express WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Layanan tidak ditemukan', data: null });
    return res.json({ message: 'Detail layanan', data: rows[0] });
  } catch (err) {
    return kirimError(res, err);
  }
};

// POST /api/layanan (admin)
exports.create = async (req, res) => {
  try {
    const error = validasi(req.body);
    if (error) return res.status(400).json({ message: error, data: null });
    const { nama_layanan, durasi_jam, harga_per_kg, deskripsi } = req.body;
    const [hasil] = await pool.query(
      'INSERT INTO layanan_express (nama_layanan, durasi_jam, harga_per_kg, deskripsi) VALUES (?, ?, ?, ?)',
      [nama_layanan, durasi_jam, harga_per_kg, deskripsi || null]
    );
    return res.status(201).json({
      message: 'Layanan berhasil ditambahkan',
      data: { id: hasil.insertId, nama_layanan, durasi_jam, harga_per_kg, deskripsi: deskripsi || null },
    });
  } catch (err) {
    return kirimError(res, err);
  }
};

// PUT /api/layanan/:id (admin)
exports.update = async (req, res) => {
  try {
    const error = validasi(req.body);
    if (error) return res.status(400).json({ message: error, data: null });
    const { nama_layanan, durasi_jam, harga_per_kg, deskripsi } = req.body;
    const [hasil] = await pool.query(
      'UPDATE layanan_express SET nama_layanan = ?, durasi_jam = ?, harga_per_kg = ?, deskripsi = ? WHERE id = ?',
      [nama_layanan, durasi_jam, harga_per_kg, deskripsi || null, req.params.id]
    );
    if (hasil.affectedRows === 0) return res.status(404).json({ message: 'Layanan tidak ditemukan', data: null });
    return res.json({ message: 'Layanan berhasil diubah', data: { id: Number(req.params.id), ...req.body } });
  } catch (err) {
    return kirimError(res, err);
  }
};

// DELETE /api/layanan/:id (admin)
exports.remove = async (req, res) => {
  try {
    // Riwayat pesanan tetap membutuhkan data layanan, jadi yang pernah dipakai tidak boleh dihapus
    const [dipakai] = await pool.query(
      'SELECT COUNT(*) AS jumlah FROM pesanan WHERE layanan_id = ?',
      [req.params.id]
    );
    if (dipakai[0].jumlah > 0) {
      return res.status(409).json({ message: 'Layanan tidak bisa dihapus karena sudah dipakai pesanan', data: null });
    }
    const [hasil] = await pool.query('DELETE FROM layanan_express WHERE id = ?', [req.params.id]);
    if (hasil.affectedRows === 0) return res.status(404).json({ message: 'Layanan tidak ditemukan', data: null });
    return res.json({ message: 'Layanan berhasil dihapus', data: null });
  } catch (err) {
    return kirimError(res, err);
  }
};
