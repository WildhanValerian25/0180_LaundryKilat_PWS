const pool = require('../config/db');
const { httpError, kirimError } = require('../utils/httpError');
const { STATUS_VALID, catatLog, ubahStatus } = require('../utils/statusPesanan');

const SELECT_PESANAN = `
  SELECT p.*, l.nama_layanan, l.durasi_jam, l.harga_per_kg,
         u.nama AS nama_pelanggan, u.no_hp,
         a.label AS label_alamat, a.alamat_lengkap
  FROM pesanan p
  JOIN layanan_express l ON l.id = p.layanan_id
  JOIN users u ON u.id = p.pelanggan_id
  JOIN alamat a ON a.id = p.alamat_id`;

// Ambil satu pesanan dan pastikan user boleh melihatnya
const ambilPesanan = async (id, user) => {
  const [rows] = await pool.query(`${SELECT_PESANAN} WHERE p.id = ?`, [id]);
  if (rows.length === 0) throw httpError(404, 'Pesanan tidak ditemukan');
  const pesanan = rows[0];

  if (user.role === 'pelanggan' && pesanan.pelanggan_id !== user.id) {
    throw httpError(404, 'Pesanan tidak ditemukan');
  }
  if (user.role === 'kurir') {
    const [tugas] = await pool.query(
      'SELECT id FROM jadwal_antar_jemput WHERE pesanan_id = ? AND kurir_id = ?',
      [id, user.id]
    );
    if (tugas.length === 0) throw httpError(404, 'Pesanan tidak ditemukan');
  }
  return pesanan;
};

// GET /api/pesanan?search=&status=
// admin: semua, pelanggan: miliknya, kurir: pesanan yang dijadwalkan ke dia
exports.getAll = async (req, res) => {
  try {
    const search = `%${req.query.search || ''}%`;
    let sql = `${SELECT_PESANAN} WHERE (u.nama LIKE ? OR l.nama_layanan LIKE ? OR a.label LIKE ?)`;
    const params = [search, search, search];

    if (req.user.role === 'pelanggan') {
      sql += ' AND p.pelanggan_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'kurir') {
      sql += ' AND p.id IN (SELECT pesanan_id FROM jadwal_antar_jemput WHERE kurir_id = ?)';
      params.push(req.user.id);
    }
    if (req.query.status) {
      sql += ' AND p.status = ?';
      params.push(req.query.status);
    }
    sql += ' ORDER BY p.created_at DESC';

    const [rows] = await pool.query(sql, params);
    return res.json({ message: 'Daftar pesanan', data: rows });
  } catch (err) {
    return kirimError(res, err);
  }
};

// GET /api/pesanan/:id  (detail + riwayat status + jadwal kurir)
exports.getById = async (req, res) => {
  try {
    const pesanan = await ambilPesanan(req.params.id, req.user);
    const [log] = await pool.query(
      `SELECT ls.*, u.nama AS nama_pengubah FROM log_status ls
       JOIN users u ON u.id = ls.diubah_oleh
       WHERE ls.pesanan_id = ? ORDER BY ls.created_at ASC, ls.id ASC`,
      [pesanan.id]
    );
    const [jadwal] = await pool.query(
      `SELECT j.*, k.nama AS nama_kurir FROM jadwal_antar_jemput j
       JOIN users k ON k.id = j.kurir_id
       WHERE j.pesanan_id = ? ORDER BY j.waktu_jadwal ASC`,
      [pesanan.id]
    );
    return res.json({ message: 'Detail pesanan', data: { ...pesanan, log_status: log, jadwal } });
  } catch (err) {
    return kirimError(res, err);
  }
};

// GET /api/pesanan/:id/log  (riwayat status saja)
exports.getLog = async (req, res) => {
  try {
    const pesanan = await ambilPesanan(req.params.id, req.user);
    const [log] = await pool.query(
      `SELECT ls.*, u.nama AS nama_pengubah FROM log_status ls
       JOIN users u ON u.id = ls.diubah_oleh
       WHERE ls.pesanan_id = ? ORDER BY ls.created_at ASC, ls.id ASC`,
      [pesanan.id]
    );
    return res.json({ message: 'Riwayat status pesanan', data: log });
  } catch (err) {
    return kirimError(res, err);
  }
};

// POST /api/pesanan  (pelanggan membuat pesanan)
exports.create = async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const { layanan_id, alamat_id, catatan } = req.body;
    if (!layanan_id || !alamat_id) throw httpError(400, 'Layanan dan alamat wajib dipilih');

    const [layanan] = await conn.query('SELECT id FROM layanan_express WHERE id = ?', [layanan_id]);
    if (layanan.length === 0) throw httpError(404, 'Layanan tidak ditemukan');
    const [alamat] = await conn.query('SELECT id FROM alamat WHERE id = ? AND user_id = ?', [alamat_id, req.user.id]);
    if (alamat.length === 0) throw httpError(404, 'Alamat tidak ditemukan');

    await conn.beginTransaction();
    const [hasil] = await conn.query(
      'INSERT INTO pesanan (pelanggan_id, layanan_id, alamat_id, catatan) VALUES (?, ?, ?, ?)',
      [req.user.id, layanan_id, alamat_id, catatan || null]
    );
    await catatLog(conn, hasil.insertId, 'menunggu_jemput', req.user.id, 'Pesanan dibuat');
    await conn.commit();

    return res.status(201).json({
      message: 'Pesanan berhasil dibuat',
      data: { id: hasil.insertId, layanan_id, alamat_id, status: 'menunggu_jemput', catatan: catatan || null },
    });
  } catch (err) {
    if (conn) await conn.rollback();
    return kirimError(res, err);
  } finally {
    if (conn) conn.release();
  }
};

// PUT /api/pesanan/:id
// pelanggan: ubah layanan/alamat/catatan selama masih menunggu_jemput
// admin: isi berat cucian -> total harga & estimasi selesai dihitung otomatis
exports.update = async (req, res) => {
  try {
    const pesanan = await ambilPesanan(req.params.id, req.user);

    if (req.user.role === 'pelanggan') {
      if (pesanan.status !== 'menunggu_jemput') {
        throw httpError(400, 'Pesanan hanya bisa diubah sebelum dijemput kurir');
      }
      const layananId = req.body.layanan_id || pesanan.layanan_id;
      const alamatId = req.body.alamat_id || pesanan.alamat_id;
      const catatan = req.body.catatan !== undefined ? req.body.catatan : pesanan.catatan;

      const [layanan] = await pool.query('SELECT id FROM layanan_express WHERE id = ?', [layananId]);
      if (layanan.length === 0) throw httpError(404, 'Layanan tidak ditemukan');
      const [alamat] = await pool.query('SELECT id FROM alamat WHERE id = ? AND user_id = ?', [alamatId, req.user.id]);
      if (alamat.length === 0) throw httpError(404, 'Alamat tidak ditemukan');

      await pool.query(
        'UPDATE pesanan SET layanan_id = ?, alamat_id = ?, catatan = ? WHERE id = ?',
        [layananId, alamatId, catatan || null, pesanan.id]
      );
      return res.json({ message: 'Pesanan berhasil diubah', data: { id: pesanan.id, layanan_id: layananId, alamat_id: alamatId, catatan } });
    }

    // Admin: input berat setelah cucian dijemput
    const berat = Number(req.body.berat_kg);
    if (!(berat > 0)) throw httpError(400, 'Berat cucian harus lebih dari 0 kg');
    if (!['dijemput', 'dicuci'].includes(pesanan.status)) {
      throw httpError(400, 'Berat hanya bisa diisi setelah cucian dijemput');
    }
    const totalHarga = berat * Number(pesanan.harga_per_kg);
    const estimasi = new Date(Date.now() + pesanan.durasi_jam * 60 * 60 * 1000);

    await pool.query(
      'UPDATE pesanan SET berat_kg = ?, total_harga = ?, estimasi_selesai = ? WHERE id = ?',
      [berat, totalHarga, estimasi, pesanan.id]
    );
    return res.json({
      message: 'Berat dan total harga berhasil disimpan',
      data: { id: pesanan.id, berat_kg: berat, total_harga: totalHarga, estimasi_selesai: estimasi },
    });
  } catch (err) {
    return kirimError(res, err);
  }
};

// PATCH /api/pesanan/:id/status  (admin menggeser status sesuai alur)
exports.updateStatus = async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const { status, keterangan } = req.body;
    if (!STATUS_VALID.includes(status)) throw httpError(400, 'Status tidak valid');

    const pesanan = await ambilPesanan(req.params.id, req.user);
    if (status === 'dicuci' && !pesanan.berat_kg) {
      throw httpError(400, 'Isi berat cucian terlebih dahulu');
    }

    await conn.beginTransaction();
    await ubahStatus(conn, pesanan, status, req.user.id, keterangan);
    await conn.commit();
    return res.json({ message: 'Status pesanan diperbarui', data: { id: pesanan.id, status } });
  } catch (err) {
    if (conn) await conn.rollback();
    return kirimError(res, err);
  } finally {
    if (conn) conn.release();
  }
};

// PATCH /api/pesanan/:id/batal  (pelanggan membatalkan sebelum dijemput)
exports.batal = async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const pesanan = await ambilPesanan(req.params.id, req.user);
    await conn.beginTransaction();
    await ubahStatus(conn, pesanan, 'dibatalkan', req.user.id, req.body.keterangan || 'Dibatalkan pelanggan');
    await conn.commit();
    return res.json({ message: 'Pesanan dibatalkan', data: { id: pesanan.id, status: 'dibatalkan' } });
  } catch (err) {
    if (conn) await conn.rollback();
    return kirimError(res, err);
  } finally {
    if (conn) conn.release();
  }
};

// DELETE /api/pesanan/:id  (admin, hanya pesanan selesai/dibatalkan)
exports.remove = async (req, res) => {
  try {
    const pesanan = await ambilPesanan(req.params.id, req.user);
    if (!['selesai', 'dibatalkan'].includes(pesanan.status)) {
      throw httpError(409, 'Hanya pesanan selesai atau dibatalkan yang bisa dihapus');
    }
    await pool.query('DELETE FROM pesanan WHERE id = ?', [pesanan.id]);
    return res.json({ message: 'Pesanan berhasil dihapus', data: null });
  } catch (err) {
    return kirimError(res, err);
  }
};
