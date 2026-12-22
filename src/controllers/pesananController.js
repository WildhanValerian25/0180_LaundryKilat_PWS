const asyncHandler = require('../utils/asyncHandler');
const pesananService = require('../services/pesananService');

// GET /api/pesanan?search=&status=
exports.getAll = asyncHandler(async (req, res) => {
  const data = await pesananService.daftar(req.query, req.user);
  res.json({ message: 'Daftar pesanan', data });
});

// GET /api/pesanan/:id
exports.getById = asyncHandler(async (req, res) => {
  const data = await pesananService.detail(Number(req.params.id), req.user);
  res.json({ message: 'Detail pesanan', data });
});

// GET /api/pesanan/:id/log
exports.getLog = asyncHandler(async (req, res) => {
  const data = await pesananService.riwayat(Number(req.params.id), req.user);
  res.json({ message: 'Riwayat status pesanan', data });
});

// POST /api/pesanan (pelanggan)
exports.create = asyncHandler(async (req, res) => {
  const data = await pesananService.tambah(req.body, req.user);
  res.status(201).json({ message: 'Pesanan berhasil dibuat', data });
});

// PUT /api/pesanan/:id (admin: isi berat, pelanggan: ubah layanan/alamat/catatan)
exports.update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (req.user.role === 'admin') {
    const data = await pesananService.isiBerat(id, req.body, req.user);
    return res.json({ message: 'Berat dan total harga berhasil disimpan', data });
  }
  const data = await pesananService.ubahOlehPelanggan(id, req.body, req.user);
  return res.json({ message: 'Pesanan berhasil diubah', data });
});

// PATCH /api/pesanan/:id/status (admin)
exports.updateStatus = asyncHandler(async (req, res) => {
  const data = await pesananService.ubahStatus(Number(req.params.id), req.body, req.user);
  res.json({ message: 'Status pesanan diperbarui', data });
});

// PATCH /api/pesanan/:id/batal (pelanggan)
exports.batal = asyncHandler(async (req, res) => {
  const data = await pesananService.batal(Number(req.params.id), req.body, req.user);
  res.json({ message: 'Pesanan dibatalkan', data });
});

// DELETE /api/pesanan/:id (admin)
exports.remove = asyncHandler(async (req, res) => {
  await pesananService.hapus(Number(req.params.id), req.user);
  res.json({ message: 'Pesanan berhasil dihapus', data: null });
});
