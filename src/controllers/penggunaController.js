const asyncHandler = require('../utils/asyncHandler');
const penggunaService = require('../services/penggunaService');

// GET /api/pengguna?search=&role=
exports.getAll = asyncHandler(async (req, res) => {
  const data = await penggunaService.daftar(req.query);
  res.json({ message: 'Daftar pengguna', data });
});

// GET /api/pengguna/:id
exports.getById = asyncHandler(async (req, res) => {
  const data = await penggunaService.detail(Number(req.params.id));
  res.json({ message: 'Detail pengguna', data });
});

// POST /api/pengguna
exports.create = asyncHandler(async (req, res) => {
  const data = await penggunaService.tambah(req.body);
  res.status(201).json({ message: 'Pengguna berhasil ditambahkan', data });
});

// PUT /api/pengguna/:id
exports.update = asyncHandler(async (req, res) => {
  const data = await penggunaService.ubah(Number(req.params.id), req.body, req.user.id);
  res.json({ message: 'Pengguna berhasil diubah', data });
});

// DELETE /api/pengguna/:id
exports.remove = asyncHandler(async (req, res) => {
  await penggunaService.hapus(Number(req.params.id), req.user.id);
  res.json({ message: 'Pengguna berhasil dihapus', data: null });
});
