const { siapkanData, login, kirim, tutup, PASSWORD } = require('../helper');

let data;
let admin;
let pelanggan;
let orangLain;

beforeEach(async () => {
  data = await siapkanData();
  admin = (await login('admin@test.com')).accessToken;
  pelanggan = (await login('pelanggan@test.com')).accessToken;
  orangLain = (await login('lain@test.com')).accessToken;
});
afterAll(tutup);

describe('Layanan', () => {
  const baru = { nama_layanan: 'Kilat 6 Jam', durasi_jam: 6, harga_per_kg: 12000 };

  test('admin bisa menambah, mengubah, mencari, dan menghapus', async () => {
    const tambah = await kirim('post', '/api/layanan', admin, baru);
    expect(tambah.status).toBe(201);
    const url = `/api/layanan/${tambah.body.data.id}`;

    const ubah = await kirim('put', url, admin, { ...baru, harga_per_kg: 13000 });
    expect(ubah.body.data.harga_per_kg).toBe(13000);

    const cari = await kirim('get', '/api/layanan?search=6 jam', pelanggan);
    expect(cari.body.data).toHaveLength(1);

    expect((await kirim('delete', url, admin)).status).toBe(200);
    expect((await kirim('get', url, admin)).status).toBe(404);
  });

  test('pelanggan tidak boleh menambah layanan', async () => {
    expect((await kirim('post', '/api/layanan', pelanggan, baru)).status).toBe(403);
  });

  test('menolak harga dan durasi yang tidak masuk akal', async () => {
    expect((await kirim('post', '/api/layanan', admin, { ...baru, harga_per_kg: 0 })).status).toBe(400);
    expect((await kirim('post', '/api/layanan', admin, { ...baru, durasi_jam: 1.5 })).status).toBe(400);
  });

  test('ID yang bukan angka ditolak', async () => {
    expect((await kirim('get', '/api/layanan/abc', admin)).status).toBe(400);
  });
});

describe('Alamat', () => {
  test('alamat hanya bisa dibuka pemiliknya', async () => {
    const tambah = await kirim('post', '/api/alamat', pelanggan, { label: 'Kos', alamat_lengkap: 'Jl. Mawar 1' });
    expect(tambah.status).toBe(201);
    const url = `/api/alamat/${tambah.body.data.id}`;

    expect((await kirim('get', url, pelanggan)).status).toBe(200);
    expect((await kirim('get', url, orangLain)).status).toBe(404);
    expect((await kirim('delete', url, orangLain)).status).toBe(404);
  });

  test('admin tidak punya akses ke alamat', async () => {
    expect((await kirim('get', '/api/alamat', admin)).status).toBe(403);
  });
});

describe('Pengguna', () => {
  test('admin bisa membuat akun kurir yang langsung bisa login', async () => {
    const res = await kirim('post', '/api/pengguna', admin, {
      nama: 'Kurir Baru',
      email: 'kurirbaru@test.com',
      password: PASSWORD,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('kurir');
    expect((await login('kurirbaru@test.com')).user.role).toBe('kurir');
  });

  test('daftar pengguna tidak pernah berisi password', async () => {
    const res = await kirim('get', '/api/pengguna', admin);
    expect(res.body.data).toHaveLength(4);
    res.body.data.forEach((user) => expect(user.password).toBeUndefined());
  });

  test('selain admin ditolak', async () => {
    expect((await kirim('get', '/api/pengguna', pelanggan)).status).toBe(403);
  });

  test('admin tidak bisa menghapus atau menurunkan akunnya sendiri', async () => {
    const url = `/api/pengguna/${data.admin.id}`;
    expect((await kirim('delete', url, admin)).status).toBe(400);
    expect((await kirim('put', url, admin, { role: 'kurir' })).status).toBe(400);
  });

  test('ganti password membatalkan sesi lama', async () => {
    const lama = await login('pelanggan@test.com');
    await kirim('put', `/api/pengguna/${data.pelanggan.id}`, admin, { password: 'passwordbaru' });
    expect((await kirim('post', '/api/auth/refresh', null, { refreshToken: lama.refreshToken })).status).toBe(401);
    expect((await login('pelanggan@test.com', 'passwordbaru')).accessToken).toBeDefined();
  });
});

describe('Error umum', () => {
  test('endpoint yang tidak ada dijawab 404 dengan format yang sama', async () => {
    const res = await kirim('get', '/api/ngawur');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Endpoint GET /api/ngawur tidak ditemukan', data: null });
  });

  test('JSON rusak dijawab 400', async () => {
    const res = await kirim('post', '/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Format JSON tidak valid');
  });
});
