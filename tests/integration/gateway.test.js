// Alur lengkap: client -> gateway -> API -> PostgreSQL
process.env.GATEWAY_KEY = 'kunci-gateway-test';
process.env.BATAS_GATEWAY = '40';
process.env.BATAS_LOGIN_GAGAL = '3';

const jwt = require('jsonwebtoken');
const { app: api, request, siapkanData, tutup, PASSWORD } = require('../helper');
const gateway = require('../../gateway');
const { LAYANAN, cariLayanan } = require('../../gateway/routes');
const openapi = require('../../src/docs/openapi');

let server;

// Tiap test memakai IP berbeda supaya hitungan rate limiting tidak bercampur
let nomorIp = 0;
let ip;

beforeAll(async () => {
  await siapkanData();
  await new Promise((selesai) => {
    server = api.listen(0, '127.0.0.1', selesai);
  });
  process.env.UPSTREAM_URL = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(() => {
  nomorIp += 1;
  ip = `10.0.0.${nomorIp}`;
});
afterAll(async () => {
  await new Promise((selesai) => server.close(selesai));
  await tutup();
});

const lewat = (method, url) => request(gateway)[method](url).set('X-Forwarded-For', ip);
const login = (password = PASSWORD) =>
  lewat('post', '/api/auth/login').send({ email: 'admin@test.com', password });

test('login lalu mengubah data berhasil dari ujung ke ujung', async () => {
  const masuk = await login();
  expect(masuk.status).toBe(200);
  const auth = `Bearer ${masuk.body.data.accessToken}`;

  const tambah = await lewat('post', '/api/layanan')
    .set('Authorization', auth)
    .send({ nama_layanan: 'Lewat Gateway', durasi_jam: 6, harga_per_kg: 12000 });
  expect(tambah.status).toBe(201);

  const cari = await lewat('get', '/api/layanan?search=lewat%20gateway').set('Authorization', auth);
  expect(cari.body.data).toHaveLength(1);

  const hapus = await lewat('delete', `/api/layanan/${tambah.body.data.id}`).set('Authorization', auth);
  expect(hapus.status).toBe(200);
});

test('API menolak akses langsung yang tidak membawa kunci gateway', async () => {
  expect((await request(api).get('/api/layanan')).status).toBe(403);
  expect((await request(api).get('/api/layanan').set('X-Gateway-Key', 'tebakan')).status).toBe(403);
});

test('kunci gateway dari client tidak diteruskan', async () => {
  const res = await lewat('get', '/api/health').set('X-Gateway-Key', 'palsu');
  expect(res.status).toBe(200);
});

test('token diperiksa di gateway, sebelum request sampai ke VPS', async () => {
  const asli = process.env.UPSTREAM_URL;
  process.env.UPSTREAM_URL = 'http://127.0.0.1:1';
  const palsu = jwt.sign({ id: 1, role: 'admin' }, 'secret-palsu');
  const lama = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_ACCESS_SECRET, { expiresIn: -1 });
  const tanpa = await lewat('get', '/api/pesanan');
  const hasilPalsu = await lewat('get', '/api/pesanan').set('Authorization', `Bearer ${palsu}`);
  const hasilLama = await lewat('get', '/api/pesanan').set('Authorization', `Bearer ${lama}`);
  process.env.UPSTREAM_URL = asli;
  expect([tanpa.status, hasilPalsu.status, hasilLama.status]).toEqual([401, 401, 401]);
});

test('path yang tidak terdaftar ditolak, termasuk yang mirip', async () => {
  expect((await lewat('get', '/admin')).status).toBe(404);
  expect((await lewat('get', '/api/layananpalsu')).status).toBe(404);
});

test('pemeriksaan token tidak bisa dilewati lewat path publik', async () => {
  // Dikirim lewat socket, karena client biasa merapikan ".." lebih dulu
  const http = require('http');
  const gw = gateway.listen(0, '127.0.0.1');
  await new Promise((selesai) => gw.once('listening', selesai));
  const status = (path) =>
    new Promise((selesai) => {
      http.get({ host: '127.0.0.1', port: gw.address().port, path, headers: { 'X-Forwarded-For': ip } }, (res) => {
        res.resume();
        selesai(res.statusCode);
      });
    });
  const hasil = [await status('/api/health/../layanan'), await status('/api/health/%2e%2e/layanan')];
  await new Promise((selesai) => gw.close(selesai));
  expect(hasil).toEqual([404, 404]);
});

test('VPS mati dijawab 502 dengan format yang sama', async () => {
  const asli = process.env.UPSTREAM_URL;
  process.env.UPSTREAM_URL = 'http://127.0.0.1:1';
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  const res = await lewat('get', '/api/health');
  log.mockRestore();
  process.env.UPSTREAM_URL = asli;
  expect(res.status).toBe(502);
  expect(res.body).toEqual({ message: 'Server API tidak bisa dihubungi', data: null });
});

test('login gagal dihitung per pengguna, bukan per gateway', async () => {
  for (let i = 0; i < 3; i += 1) expect((await login('salah123')).status).toBe(401);
  const diblokir = await login();
  expect(diblokir.status).toBe(429);
  expect(diblokir.headers['retry-after']).toBeDefined();

  ip = '10.0.1.1';
  expect((await login()).status).toBe(200);
});

test('rate limiting gateway', async () => {
  let res;
  for (let i = 0; i <= 40; i += 1) res = await lewat('get', '/');
  expect(res.status).toBe(429);
  expect(res.body.message).toContain('gateway');
});

test('semua endpoint di dokumentasi punya rute di gateway, dengan aturan publik yang sama', () => {
  Object.entries(openapi.paths).forEach(([path, operasi]) => {
    const layanan = cariLayanan(path.replace('{id}', '1'));
    expect(layanan).toBeDefined();
    Object.values(operasi).forEach((op) => {
      expect({ path, publik: Boolean(layanan.publik) }).toEqual({ path, publik: Array.isArray(op.security) });
    });
  });
  expect(LAYANAN.length).toBeGreaterThan(0);
});
