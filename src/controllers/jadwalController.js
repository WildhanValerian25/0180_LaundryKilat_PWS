const asyncHandler = require('../utils/asyncHandler');
const jadwalService = require('../services/jadwalService');

// GET /api/jadwal?search=&status=&jenis=&tanggal=
exports.getAll = asyncHandler(async (req, res) => {
  const data = await jadwalService.daftar(req.query, req.user);
  res.json({ message: 'Daftar jadwal antar-jemput', data });
});

// GET /api/jadwal/:id
exports.getById = asyncHandler(async (req, res) => {
  const data = await jadwalService.detail(Number(req.params.id), req.user);
  res.json({ message: 'Detail jadwal', data });
});

// POST /api/jadwal (admin)
exports.create = asyncHandler(async (req, res) => {
  const data = await jadwalService.tambah(req.body);
  res.status(201).json({ message: 'Jadwal berhasil dibuat', data });
});

// PUT /api/jadwal/:id (admin)
exports.update = asyncHandler(async (req, res) => {
  const data = await jadwalService.ubah(Number(req.params.id), req.body, req.user);
  res.json({ message: 'Jadwal berhasil diubah', data });
});

// PATCH /api/jadwal/:id/status (kurir)
exports.updateStatus = asyncHandler(async (req, res) => {
  const data = await jadwalService.ubahStatus(Number(req.params.id), req.body, req.user);
  res.json({ message: 'Status jadwal diperbarui', data });
});

// DELETE /api/jadwal/:id (admin)
exports.remove = asyncHandler(async (req, res) => {
  await jadwalService.hapus(Number(req.params.id), req.user);
  res.json({ message: 'Jadwal berhasil dihapus', data: null });
});
