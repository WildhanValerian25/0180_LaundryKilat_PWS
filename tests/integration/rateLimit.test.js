// Batas dibuat kecil sebelum aplikasi dimuat, supaya test cepat
process.env.BATAS_LOGIN_GAGAL = '3';
process.env.BATAS_REQUEST = '20';

const { siapkanData, kirim, tutup, PASSWORD } = require('../helper');

beforeAll(siapkanData);
afterAll(tutup);

const login = (password) => kirim('post', '/api/auth/login', null, { email: 'admin@test.com', password });

describe('Rate limiting', () => {
  test('login yang berhasil tidak mengurangi jatah', async () => {
    for (let i = 0; i < 5; i += 1) {
      expect((await login(PASSWORD)).status).toBe(200);
    }
  });

  test('login diblokir setelah 3 kali gagal, walaupun password berikutnya benar', async () => {
    for (let i = 0; i < 3; i += 1) {
      expect((await login('salah123')).status).toBe(401);
    }
    const res = await login(PASSWORD);
    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      message: 'Terlalu banyak percobaan login, coba lagi dalam 15 menit',
      data: null,
    });
    expect(res.headers['retry-after']).toBeDefined();
  });

  test('semua endpoint diblokir setelah batas umum habis', async () => {
    let res;
    for (let i = 0; i < 20; i += 1) res = await kirim('get', '/api/ngawur');
    expect(res.status).toBe(429);
  });
});
