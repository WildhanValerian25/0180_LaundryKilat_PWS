const pool = require('../config/db');
const { httpError, kirimError } = require('../utils/httpError');
const { ubahStatus } = require('../utils/statusPesanan');

const SELECT_JADWAL = `
  SELECT j.*, k.nama AS nama_kurir, p.status AS status_pesanan,
         u.nama AS nama_pelanggan, u.no_hp AS no_hp_pelanggan,
         a.label AS label_alamat, a.alamat_lengkap
  FROM jadwal_antar_jemput j
  JOIN users k ON k.id = j.kurir_id
  JOIN pesanan p ON p.id = j.pesanan_id
  JOIN users u ON u.id = p.pelanggan_id
  JOIN alamat a ON a.id = p.alamat_id`;

// Alur status jadwal kurir
const ALUR_JADWAL = { dijadwalkan: 'berjalan', berjalan: 'selesai' };

// Status pesanan yang ikut berubah saat kurir mengubah status jadwal
const STATUS_PESANAN_IKUT = {
  jemput: { selesai: 'dijemput' },
  antar: { berjalan: 'diantar', selesai: 'selesai' },
};

const ambilJadwal = async (id, user) => {
  const [rows] = await pool.query(`${SELECT_JADWAL} WHERE j.id = ?`, [id]);
  if (rows.length === 0) throw httpError(404, 'Jadwal tidak ditemukan');
  if (user.role === 'kurir' && rows[0].kurir_id !== user.id) throw httpError(404, 'Jadwal tidak ditemukan');
  return rows[0];
};

const cekKurir = async (kurirId) => {
  const [rows] = await pool.query("SELECT id FROM users WHERE id = ? AND role = 'kurir'", [kurirId]);
  if (rows.length === 0) throw httpError(404, 'Kurir tidak ditemukan');
};

const parseWaktu = (waktu) => {
  const tanggal = new Date(waktu);
  if (!waktu || isNaN(tanggal.getTime())) throw httpError(400, 'Waktu jadwal tidak valid (contoh: 2026-12-22 14:00)');
  return tanggal;
};

// GET /api/jadwal?search=&status=&jenis=  (admin: semua, kurir: tugasnya sendiri)
exports.getAll = async (req, res) => {
  try {
    const search = `%${req.query.search || ''}%`;
    let sql = `${SELECT_JADWAL} WHERE (u.nama LIKE ? OR a.alamat_lengkap LIKE ? OR k.nama LIKE ?)`;
    const params = [search, search, search];

    if (req.user.role === 'kurir') {
      sql += ' AND j.kurir_id = ?';
      params.push(req.user.id);
    }
    if (req.query.status) {
      sql += ' AND j.status = ?';
      params.push(req.query.status);
    }
    if (req.query.jenis) {
      sql += ' AND j.jenis = ?';
      params.push(req.query.jenis);
    }
    sql += ' ORDER BY j.waktu_jadwal ASC';

    const [rows] = await pool.query(sql, params);
    return res.json({ message: 'Daftar jadwal antar-jemput', data: rows });
  } catch (err) {
    return kirimError(res, err);
  }
};

// GET /api/jadwal/:id
exports.getById = async (req, res) => {
  try {
    const jadwal = await ambilJadwal(req.params.id, req.user);
    return res.json({ message: 'Detail jadwal', data: jadwal });
  } catch (err) {
    return kirimError(res, err);
  }
};

// POST /api/jadwal  (admin menugaskan kurir)
exports.create = async (req, res) => {
  try {
    const { pesanan_id, kurir_id, jenis, waktu_jadwal } = req.body;
    if (!pesanan_id || !kurir_id || !jenis) throw httpError(400, 'Pesanan, kurir, dan jenis wajib diisi');
    if (!['jemput', 'antar'].includes(jenis)) throw httpError(400, 'Jenis harus jemput atau antar');
    const waktu = parseWaktu(waktu_jadwal);
    await cekKurir(kurir_id);

    const [pesanan] = await pool.query('SELECT id, status FROM pesanan WHERE id = ?', [pesanan_id]);
    if (pesanan.length === 0) throw httpError(404, 'Pesanan tidak ditemukan');
    const statusSyarat = jenis === 'jemput' ? 'menunggu_jemput' : 'siap_antar';
    if (pesanan[0].status !== statusSyarat) {
      throw httpError(400, `Jadwal ${jenis} hanya untuk pesanan berstatus ${statusSyarat}`);
    }

    const [ada] = await pool.query(
      'SELECT id FROM jadwal_antar_jemput WHERE pesanan_id = ? AND jenis = ?',
      [pesanan_id, jenis]
    );
    if (ada.length > 0) throw httpError(409, `Pesanan ini sudah punya jadwal ${jenis}`);

    const [hasil] = await pool.query(
      'INSERT INTO jadwal_antar_jemput (pesanan_id, kurir_id, jenis, waktu_jadwal) VALUES (?, ?, ?, ?)',
      [pesanan_id, kurir_id, jenis, waktu]
    );
    return res.status(201).json({
      message: 'Jadwal berhasil dibuat',
      data: { id: hasil.insertId, pesanan_id, kurir_id, jenis, waktu_jadwal: waktu, status: 'dijadwalkan' },
    });
  } catch (err) {
    return kirimError(res, err);
  }
};

// PUT /api/jadwal/:id  (admin ganti kurir / waktu selama belum berjalan)
exports.update = async (req, res) => {
  try {
    const jadwal = await ambilJadwal(req.params.id, req.user);
    if (jadwal.status !== 'dijadwalkan') throw httpError(400, 'Jadwal yang sudah berjalan tidak bisa diubah');

    const kurirId = req.body.kurir_id || jadwal.kurir_id;
    const waktu = req.body.waktu_jadwal ? parseWaktu(req.body.waktu_jadwal) : jadwal.waktu_jadwal;
    await cekKurir(kurirId);

    await pool.query(
      'UPDATE jadwal_antar_jemput SET kurir_id = ?, waktu_jadwal = ? WHERE id = ?',
      [kurirId, waktu, jadwal.id]
    );
    return res.json({ message: 'Jadwal berhasil diubah', data: { id: jadwal.id, kurir_id: kurirId, waktu_jadwal: waktu } });
  } catch (err) {
    return kirimError(res, err);
  }
};

// PATCH /api/jadwal/:id/status  (kurir: dijadwalkan -> berjalan -> selesai)
// Status pesanan ikut berubah otomatis dan tercatat di log_status
exports.updateStatus = async (req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    const { status, foto_bukti } = req.body;
    const jadwal = await ambilJadwal(req.params.id, req.user);
    if (ALUR_JADWAL[jadwal.status] !== status) {
      throw httpError(400, `Status jadwal tidak bisa diubah dari ${jadwal.status} ke ${status}`);
    }

    await conn.beginTransaction();
    await conn.query(
      'UPDATE jadwal_antar_jemput SET status = ?, foto_bukti = COALESCE(?, foto_bukti) WHERE id = ?',
      [status, foto_bukti || null, jadwal.id]
    );

    const statusPesananBaru = STATUS_PESANAN_IKUT[jadwal.jenis][status];
    if (statusPesananBaru) {
      const pesanan = { id: jadwal.pesanan_id, status: jadwal.status_pesanan };
      const ket = `Kurir ${jadwal.nama_kurir}: ${jadwal.jenis} ${status}`;
      await ubahStatus(conn, pesanan, statusPesananBaru, req.user.id, ket);
    }
    await conn.commit();

    return res.json({
      message: 'Status jadwal diperbarui',
      data: { id: jadwal.id, status, status_pesanan: statusPesananBaru || jadwal.status_pesanan },
    });
  } catch (err) {
    if (conn) await conn.rollback();
    return kirimError(res, err);
  } finally {
    if (conn) conn.release();
  }
};

// DELETE /api/jadwal/:id  (admin, hanya jadwal yang belum berjalan)
exports.remove = async (req, res) => {
  try {
    const jadwal = await ambilJadwal(req.params.id, req.user);
    if (jadwal.status !== 'dijadwalkan') throw httpError(409, 'Jadwal yang sudah berjalan tidak bisa dihapus');
    await pool.query('DELETE FROM jadwal_antar_jemput WHERE id = ?', [jadwal.id]);
    return res.json({ message: 'Jadwal berhasil dihapus', data: null });
  } catch (err) {
    return kirimError(res, err);
  }
};
