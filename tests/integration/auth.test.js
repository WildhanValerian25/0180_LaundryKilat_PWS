const jwt = require('jsonwebtoken');
const { siapkanData, login, kirim, tutup, PASSWORD } = require('../helper');

beforeEach(siapkanData);
afterAll(tutup);

describe('Register', () => {
  test('berhasil dan password tidak ikut dikirim', async () => {
    const res = await kirim('post', '/api/auth/register', null, {
      nama: 'Baru',
      email: 'baru@test.com',
      password: PASSWORD,
    });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ email: 'baru@test.com', role: 'pelanggan' });
    expect(res.body.data.password).toBeUndefined();
  });

  test.each([
    ['data kurang', { nama: 'A' }, 400],
    ['email salah', { nama: 'A', email: 'salah', password: PASSWORD }, 400],
    ['password pendek', { nama: 'A', email: 'a@test.com', password: '123' }, 400],
    ['email dobel', { nama: 'A', email: 'ADMIN@test.com', password: PASSWORD }, 409],
  ])('menolak %s', async (_, body, status) => {
    const res = await kirim('post', '/api/auth/register', null, body);
    expect(res.status).toBe(status);
    expect(res.body.data).toBeNull();
  });
});

describe('Login dan protected endpoint', () => {
  test('token hasil login bisa membuka profil', async () => {
    const { accessToken } = await login('pelanggan@test.com');
    const res = await kirim('get', '/api/auth/me', accessToken);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('pelanggan@test.com');
  });

  test('password salah ditolak', async () => {
    const res = await kirim('post', '/api/auth/login', null, { email: 'admin@test.com', password: 'salah123' });
    expect(res.status).toBe(401);
  });

  test('tanpa token atau dengan token palsu ditolak', async () => {
    expect((await kirim('get', '/api/auth/me')).status).toBe(401);
    expect((await kirim('get', '/api/auth/me', 'token.palsu.sekali')).status).toBe(401);
  });

  test('access token yang kedaluwarsa ditolak', async () => {
    const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_ACCESS_SECRET, { expiresIn: -1 });
    expect((await kirim('get', '/api/pengguna', token)).status).toBe(401);
  });
});

describe('Refresh token dan logout', () => {
  test('refresh memberi access token baru yang bisa dipakai', async () => {
    const { refreshToken } = await login('admin@test.com');
    const res = await kirim('post', '/api/auth/refresh', null, { refreshToken });
    expect(res.status).toBe(200);
    expect((await kirim('get', '/api/pengguna', res.body.data.accessToken)).status).toBe(200);
  });

  test('refresh token tidak berlaku lagi setelah logout', async () => {
    const { refreshToken } = await login('admin@test.com');
    expect((await kirim('post', '/api/auth/logout', null, { refreshToken })).status).toBe(200);
    expect((await kirim('post', '/api/auth/refresh', null, { refreshToken })).status).toBe(401);
  });

  test('access token tidak bisa dipakai sebagai refresh token', async () => {
    const { accessToken } = await login('admin@test.com');
    const res = await kirim('post', '/api/auth/refresh', null, { refreshToken: accessToken });
    expect(res.status).toBe(401);
  });
});
