// Memastikan aturan pada SRS Laundry Kilat, sama seperti API yang dipakai aplikasi Android
const { siapkanData, login, kirim, tutup, PASSWORD } = require('../helper');

let data;
let admin;
let kurir;
let pelanggan;
let alamatId;

beforeEach(async () => {
  data = await siapkanData();
  admin = (await login('admin@test.com')).accessToken;
  kurir = (await login('kurir@test.com')).accessToken;
  pelanggan = (await login('pelanggan@test.com')).accessToken;
  const alamat = await kirim('post', '/api/alamat', pelanggan, { label: 'Kos', alamat_lengkap: 'Jl. Mawar 1' });
  alamatId = alamat.body.data.id;
});
afterAll(tutup);

const buatPesanan = async () => {
  const res = await kirim('post', '/api/pesanan', pelanggan, { layanan_id: data.layanan.id, alamat_id: alamatId });
  return res.body.data.id;
};

const jadwalkanJemput = async (pesananId, waktu) => {
  const res = await kirim('post', '/api/jadwal', admin, {
    pesanan_id: pesananId,
    kurir_id: data.kurir.id,
    jenis: 'jemput',
    waktu_jadwal: waktu,
  });
  return res.body.data.id;
};

test('FR-PSN-07: estimasi selesai dihitung saat dijemput dan tidak berubah saat berat diisi', async () => {
  const id = await buatPesanan();
  const jadwalId = await jadwalkanJemput(id, '2026-12-23 10:00');
  await kirim('patch', `/api/jadwal/${jadwalId}/status`, kurir, { status: 'berjalan' });
  await kirim('patch', `/api/jadwal/${jadwalId}/status`, kurir, { status: 'selesai' });

  const sebelum = (await kirim('get', `/api/pesanan/${id}`, admin)).body.data.estimasi_selesai;
  const tigaJam = Date.now() + 3 * 60 * 60 * 1000;
  expect(Math.abs(new Date(sebelum).getTime() - tigaJam)).toBeLessThan(10000);

  const berat = await kirim('put', `/api/pesanan/${id}`, admin, { berat_kg: 2 });
  expect(berat.body.data).toEqual({ id, berat_kg: 2, total_harga: 30000 });
  expect((await kirim('get', `/api/pesanan/${id}`, admin)).body.data.estimasi_selesai).toBe(sebelum);
});

test('FR-PSN-05: pesanan bisa dicari dengan nomor', async () => {
  await buatPesanan();
  const id = await buatPesanan();
  const cari = async (kata) =>
    (await kirim('get', `/api/pesanan?search=${encodeURIComponent(kata)}`, admin)).body.data.map((p) => p.id);
  expect(await cari(`${id}`)).toEqual([id]);
  expect(await cari(`#${id}`)).toEqual([id]);
  expect(await cari('9999')).toEqual([]);
});

test('FR-JDW-05: jadwal bisa disaring per tanggal menurut WIB', async () => {
  // 00:30 WIB masih tanggal sebelumnya menurut UTC
  await jadwalkanJemput(await buatPesanan(), '2026-12-23 00:30');
  await jadwalkanJemput(await buatPesanan(), '2026-12-24 09:00');
  const jumlah = async (tanggal) =>
    (await kirim('get', `/api/jadwal?tanggal=${tanggal}`, kurir)).body.data.length;
  expect(await jumlah('2026-12-22')).toBe(0);
  expect(await jumlah('2026-12-23')).toBe(1);
  expect(await jumlah('2026-12-24')).toBe(1);
  expect((await kirim('get', '/api/jadwal?tanggal=besok', kurir)).status).toBe(400);
});

test('F-04: pelanggan bisa menyimpan lebih dari satu alamat', async () => {
  const res = await kirim('post', '/api/alamat', pelanggan, { label: 'Rumah', alamat_lengkap: 'Jl. Melati 2' });
  expect(res.status).toBe(201);
  expect((await kirim('get', '/api/alamat', pelanggan)).body.data).toHaveLength(2);
});

describe('Ubah profil sendiri', () => {
  test('nama dan nomor HP berubah, email dan role tetap', async () => {
    const res = await kirim('put', '/api/auth/me', pelanggan, {
      nama: ' Budi ',
      no_hp: '0812',
      email: 'x@test.com',
      role: 'admin',
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      id: data.pelanggan.id,
      nama: 'Budi',
      email: 'pelanggan@test.com',
      no_hp: '0812',
      role: 'pelanggan',
    });
  });

  test('ganti password membutuhkan password lama yang benar', async () => {
    const ganti = (lama, baru) =>
      kirim('put', '/api/auth/me', pelanggan, { nama: 'Budi', password_lama: lama, password_baru: baru });
    expect((await ganti('salah123', 'passwordbaru')).status).toBe(400);
    expect((await ganti(undefined, 'passwordbaru')).status).toBe(400);
    expect((await ganti(PASSWORD, '123')).status).toBe(400);
    expect((await ganti(PASSWORD, 'passwordbaru')).status).toBe(200);
    expect((await login('pelanggan@test.com', 'passwordbaru')).accessToken).toBeDefined();
  });

  test('ditolak tanpa token dan tanpa nama', async () => {
    expect((await kirim('put', '/api/auth/me', null, { nama: 'Budi' })).status).toBe(401);
    expect((await kirim('put', '/api/auth/me', pelanggan, {})).status).toBe(400);
  });
});
