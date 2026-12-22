const express = require('express');
const router = express.Router();
const pengguna = require('../controllers/penggunaController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const validasiId = require('../middleware/validasiId');

router.param('id', validasiId);

// Semua endpoint pengguna khusus admin
router.use(verifyToken, authorizeRoles('admin'));

router.get('/', pengguna.getAll);
router.get('/:id', pengguna.getById);
router.post('/', pengguna.create);
router.put('/:id', pengguna.update);
router.delete('/:id', pengguna.remove);

module.exports = router;
