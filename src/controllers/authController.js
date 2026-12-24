const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  res.status(201).json({ message: 'Registrasi berhasil', data });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  res.json({ message: 'Login berhasil', data });
});

// POST /api/auth/refresh
exports.refresh = asyncHandler(async (req, res) => {
  const data = await authService.refresh(req.body);
  res.json({ message: 'Token diperbarui', data });
});

// POST /api/auth/logout
exports.logout = asyncHandler(async (req, res) => {
  await authService.logout(req.body);
  res.json({ message: 'Logout berhasil', data: null });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  const data = await authService.profil(req.user.id);
  res.json({ message: 'Data user', data });
});

// PUT /api/auth/me
exports.updateMe = asyncHandler(async (req, res) => {
  const data = await authService.ubahProfil(req.user.id, req.body);
  res.json({ message: 'Profil berhasil diperbarui', data });
});
