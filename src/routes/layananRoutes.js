const express = require('express');
const router = express.Router();
const layanan = require('../controllers/layananController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const validasiId = require('../middleware/validasiId');

router.param('id', validasiId);

router.get('/', verifyToken, layanan.getAll);
router.get('/:id', verifyToken, layanan.getById);
router.post('/', verifyToken, authorizeRoles('admin'), layanan.create);
router.put('/:id', verifyToken, authorizeRoles('admin'), layanan.update);
router.delete('/:id', verifyToken, authorizeRoles('admin'), layanan.remove);

module.exports = router;
