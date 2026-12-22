const { errorHandler } = require('../../src/middleware/errorHandler');
const { httpError } = require('../../src/utils/httpError');

const jalankan = (err) => {
  const res = { headersSent: false };
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  errorHandler(err, {}, res, jest.fn());
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
};

describe('errorHandler', () => {
  test('memakai status dan pesan dari httpError', () => {
    expect(jalankan(httpError(404, 'Tidak ada'))).toEqual({
      status: 404,
      body: { message: 'Tidak ada', data: null },
    });
  });

  test('menerjemahkan data dobel dari PostgreSQL menjadi 409', () => {
    expect(jalankan({ original: { code: '23505' } }).status).toBe(409);
  });

  test('tidak membocorkan detail error 500', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const hasil = jalankan(new Error('password database = 1234'));
    expect(hasil.status).toBe(500);
    expect(hasil.body.message).toBe('Terjadi kesalahan pada server');
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
