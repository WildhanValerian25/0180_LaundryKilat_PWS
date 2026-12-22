// Membuat error yang membawa kode status HTTP, contoh: throw httpError(404, 'Pesanan tidak ditemukan')
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

// Error dari MySQL yang penyebabnya data dari client, bukan kerusakan server
const ERROR_DATABASE = {
  ER_DUP_ENTRY: [409, 'Data sudah terdaftar'],
  ER_ROW_IS_REFERENCED_2: [409, 'Data masih dipakai oleh data lain'],
  ER_DATA_TOO_LONG: [400, 'Data yang dikirim terlalu panjang'],
  ER_WARN_DATA_OUT_OF_RANGE: [400, 'Angka yang dikirim terlalu besar'],
};

// Kirim error ke client dengan format { message, data: null }
// Error 500 hanya dicatat di server supaya detail database tidak bocor ke client
const kirimError = (res, err) => {
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message, data: null });
  }
  if (ERROR_DATABASE[err.code]) {
    const [status, message] = ERROR_DATABASE[err.code];
    return res.status(status).json({ message, data: null });
  }
  console.error(err);
  return res.status(500).json({ message: 'Terjadi kesalahan pada server', data: null });
};

module.exports = { httpError, kirimError };
