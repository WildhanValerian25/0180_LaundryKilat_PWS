const { idValid } = require('../utils/validasi');

// Pastikan parameter :id berupa bilangan bulat positif, dipasang lewat router.param('id', validasiId)
const validasiId = (req, res, next, id) => {
  if (!/^\d+$/.test(id) || !idValid(id)) {
    return res.status(400).json({ message: 'ID harus berupa bilangan bulat positif', data: null });
  }
  next();
};

module.exports = validasiId;
