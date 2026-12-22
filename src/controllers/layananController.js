const asyncHandler = require('../utils/asyncHandler');
const layananService = require('../services/layananService');

// GET /api/layanan?search=
exports.getAll = asyncHandler(async (req, res) => {
  const data = await layananService.daftar(req.query.search);
  res.json({ message: 'Daftar layanan', data });
});

// GET /api/layanan/:id
exports.getById = asyncHandler(async (req, res) => {
  const data = await layananService.detail(Number(req.params.id));
  res.json({ message: 'Detail layanan', data });
});

// POST /api/layanan (admin)
exports.create = asyncHandler(async (req, res) => {
  const data = await layananService.tambah(req.body);
  res.status(201).json({ message: 'Layanan berhasil ditambahkan', data });
});

// PUT /api/layanan/:id (admin)
exports.update = asyncHandler(async (req, res) => {
  const data = await layananService.ubah(Number(req.params.id), req.body);
  res.json({ message: 'Layanan berhasil diubah', data });
});

// DELETE /api/layanan/:id (admin)
exports.remove = asyncHandler(async (req, res) => {
  await layananService.hapus(Number(req.params.id));
  res.json({ message: 'Layanan berhasil dihapus', data: null });
});
