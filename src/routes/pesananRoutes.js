const express = require('express');
const router = express.Router();
const pesanan = require('../controllers/pesananController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const validasiId = require('../middleware/validasiId');

router.param('id', validasiId);

router.use(verifyToken);

router.get('/', pesanan.getAll);
router.get('/:id', pesanan.getById);
router.get('/:id/log', pesanan.getLog);
router.post('/', authorizeRoles('pelanggan'), pesanan.create);
router.put('/:id', authorizeRoles('admin', 'pelanggan'), pesanan.update);
router.patch('/:id/status', authorizeRoles('admin'), pesanan.updateStatus);
router.patch('/:id/batal', authorizeRoles('pelanggan'), pesanan.batal);
router.delete('/:id', authorizeRoles('admin'), pesanan.remove);

module.exports = router;
