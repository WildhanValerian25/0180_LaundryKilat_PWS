const { siapkanData, login, kirim, tutup } = require('../helper');

let data;
let admin;
let kurir;
let pelanggan;
let orangLain;
let alamatId;
let pesananId;
let jadwalId;

beforeEach(async () => {
  data = await siapkanData();
  admin = (await login('admin@test.com')).accessToken;
  kurir = (await login('kurir@test.com')).accessToken;
  pelanggan = (await login('pelanggan@test.com')).accessToken;
  orangLain = (await login('lain@test.com')).accessToken;
  alamatId = (await kirim('post', '/api/alamat', pelanggan, { label: 'Kos', alamat_lengkap: 'Jl. Mawar 1' })).body
    .data.id;
  pesananId = (await kirim('post', '/api/pesanan', pelanggan, { layanan_id: data.layanan.id, alamat_id: alamatId }))
    .body.data.id;
  jadwalId = (
    await kirim('post', '/api/jadwal', admin, {
      pesanan_id: pesananId,
      kurir_id: data.kurir.id,
      jenis: 'jemput',
      waktu_jadwal: '2026-12-23 10:00',
    })
  ).body.data.id;
});
afterAll(tutup);

const jumlah = async (url, token) => (await kirim('get', url, token)).body.data.length;

describe('Daftar pesanan', () => {
  test('isinya sesuai role yang login', async () => {
    expect(await jumlah('/api/pesanan', admin)).toBe(1);
    expect(await jumlah('/api/pesanan', pelanggan)).toBe(1);
    expect(await jumlah('/api/pesanan', kurir)).toBe(1);
    expect(await jumlah('/api/pesanan', orangLain)).toBe(0);
  });

  test('bisa dicari dan disaring berdasarkan status', async () => {
    expect(await jumlah('/api/pesanan?search=KOS', admin)).toBe(1);
    expect(await jumlah('/api/pesanan?search=tidakada', admin)).toBe(0);
    expect(await jumlah('/api/pesanan?status=selesai', admin)).toBe(0);
    expect((await kirim('get', '/api/pesanan?status=ngawur', admin)).status).toBe(400);
  });

  test('membawa nama layanan, pelanggan, dan alamat untuk ditampilkan aplikasi', async () => {
    const res = await kirim('get', '/api/pesanan', admin);
    expect(res.body.data[0]).toMatchObject({
      nama_layanan: 'Kilat 3 Jam',
      harga_per_kg: 15000,
      nama_pelanggan: 'Pelanggan',
      label_alamat: 'Kos',
      status: 'menunggu_jemput',
    });
  });
});

describe('Daftar dan perubahan jadwal', () => {
  test('kurir melihat tugasnya, pelanggan ditolak', async () => {
    expect(await jumlah('/api/jadwal?jenis=jemput&status=dijadwalkan', kurir)).toBe(1);
    expect((await kirim('get', '/api/jadwal', pelanggan)).status).toBe(403);
  });

  test('admin bisa mengubah waktu lalu menghapus jadwal yang belum berjalan', async () => {
    const url = `/api/jadwal/${jadwalId}`;
    const ubah = await kirim('put', url, admin, { waktu_jadwal: '2026-12-23 13:00' });
    expect(ubah.body.data.waktu_jadwal).toBe('2026-12-23T06:00:00.000Z');
    expect((await kirim('delete', url, admin)).status).toBe(200);
    expect((await kirim('get', url, admin)).status).toBe(404);
  });

  test('jadwal yang sudah berjalan tidak bisa diubah atau dihapus', async () => {
    const url = `/api/jadwal/${jadwalId}`;
    await kirim('patch', `${url}/status`, kurir, { status: 'berjalan' });
    expect((await kirim('put', url, admin, { waktu_jadwal: '2026-12-23 13:00' })).status).toBe(400);
    expect((await kirim('delete', url, admin)).status).toBe(409);
  });
});

describe('Perubahan pesanan dan alamat', () => {
  test('pelanggan bisa mengubah catatan sebelum dijemput', async () => {
    const res = await kirim('put', `/api/pesanan/${pesananId}`, pelanggan, { catatan: 'Jangan pakai pewangi' });
    expect(res.status).toBe(200);
    const detail = await kirim('get', `/api/pesanan/${pesananId}`, pelanggan);
    expect(detail.body.data.catatan).toBe('Jangan pakai pewangi');
  });

  test('FR-PSN-04: pesanan aktif tidak bisa dihapus, yang dibatalkan bisa', async () => {
    const url = `/api/pesanan/${pesananId}`;
    expect((await kirim('delete', url, admin)).status).toBe(409);
    await kirim('patch', `${url}/batal`, pelanggan, {});
    expect((await kirim('delete', url, admin)).status).toBe(200);
  });

  test('alamat bisa diubah dan dicari', async () => {
    await kirim('put', `/api/alamat/${alamatId}`, pelanggan, { label: 'Rumah', alamat_lengkap: 'Jl. Melati 2' });
    expect(await jumlah('/api/alamat?search=melati', pelanggan)).toBe(1);
    expect(await jumlah('/api/alamat?search=mawar', pelanggan)).toBe(0);
  });
});
