const express = require('express');
const router = express.Router();
const jadwal = require('../controllers/jadwalController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const validasiId = require('../middleware/validasiId');

router.param('id', validasiId);

router.use(verifyToken);

router.get('/', authorizeRoles('admin', 'kurir'), jadwal.getAll);
router.get('/:id', authorizeRoles('admin', 'kurir'), jadwal.getById);
router.post('/', authorizeRoles('admin'), jadwal.create);
router.put('/:id', authorizeRoles('admin'), jadwal.update);
router.patch('/:id/status', authorizeRoles('kurir'), jadwal.updateStatus);
router.delete('/:id', authorizeRoles('admin'), jadwal.remove);

module.exports = router;
