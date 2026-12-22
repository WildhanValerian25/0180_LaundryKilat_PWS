// Kode error PostgreSQL yang penyebabnya data dari client, bukan kerusakan server
const ERROR_DATABASE = {
  23505: [409, 'Data sudah terdaftar'],
  23503: [409, 'Data masih dipakai oleh data lain'],
  23001: [409, 'Data masih dipakai oleh data lain'],
  22001: [400, 'Data yang dikirim terlalu panjang'],
  22003: [400, 'Angka yang dikirim terlalu besar'],
  '22P02': [400, 'Format data tidak valid'],
};

// Dipanggil jika tidak ada route yang cocok
const notFound = (req, res) =>
  res.status(404).json({ message: `Endpoint ${req.method} ${req.path} tidak ditemukan`, data: null });

// Semua error dari controller, service, dan repository berakhir di sini
// Express mengenali error handler dari jumlah parameternya, jadi next tetap ditulis
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON tidak valid', data: null });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message, data: null });
  }
  const errorDb = ERROR_DATABASE[err.original && err.original.code];
  if (errorDb) return res.status(errorDb[0]).json({ message: errorDb[1], data: null });

  // Detail error 500 hanya dicatat di server, tidak dikirim ke client
  console.error(err);
  return res.status(500).json({ message: 'Terjadi kesalahan pada server', data: null });
};

module.exports = { notFound, errorHandler };
