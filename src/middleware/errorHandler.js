const { kirimError } = require('../utils/httpError');

// Dipanggil jika tidak ada route yang cocok
const notFound = (req, res) =>
  res.status(404).json({ message: `Endpoint ${req.method} ${req.path} tidak ditemukan`, data: null });

// Penangkap error terakhir, contohnya body JSON yang formatnya rusak
// Express mengenali error handler dari jumlah parameternya, jadi next tetap ditulis
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON tidak valid', data: null });
  }
  return kirimError(res, err);
};

module.exports = { notFound, errorHandler };
