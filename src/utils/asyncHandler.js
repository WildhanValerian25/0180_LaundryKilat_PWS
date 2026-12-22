// Meneruskan error dari controller async ke errorHandler, jadi controller tidak perlu try/catch
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
