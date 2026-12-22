const asyncHandler = require('../utils/asyncHandler');
const alamatService = require('../services/alamatService');

// GET /api/alamat?search= (milik pelanggan yang login)
exports.getAll = asyncHandler(async (req, res) => {
  const data = await alamatService.daftar(req.user.id, req.query.search);
  res.json({ message: 'Daftar alamat', data });
});

// GET /api/alamat/:id
exports.getById = asyncHandler(async (req, res) => {
  const data = await alamatService.detail(Number(req.params.id), req.user.id);
  res.json({ message: 'Detail alamat', data });
});

// POST /api/alamat
exports.create = asyncHandler(async (req, res) => {
  const data = await alamatService.tambah(req.user.id, req.body);
  res.status(201).json({ message: 'Alamat berhasil ditambahkan', data });
});

// PUT /api/alamat/:id
exports.update = asyncHandler(async (req, res) => {
  const data = await alamatService.ubah(Number(req.params.id), req.user.id, req.body);
  res.json({ message: 'Alamat berhasil diubah', data });
});

// DELETE /api/alamat/:id
exports.remove = asyncHandler(async (req, res) => {
  await alamatService.hapus(Number(req.params.id), req.user.id);
  res.json({ message: 'Alamat berhasil dihapus', data: null });
});
