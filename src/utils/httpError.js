// Membuat error yang membawa kode status HTTP, contoh: throw httpError(404, 'Pesanan tidak ditemukan')
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

module.exports = { httpError };
