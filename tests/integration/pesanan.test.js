const { siapkanData, login, kirim, tutup } = require('../helper');

let data;
let admin;
let kurir;
let pelanggan;
let orangLain;
let alamatId;

beforeEach(async () => {
  data = await siapkanData();
  admin = (await login('admin@test.com')).accessToken;
  kurir = (await login('kurir@test.com')).accessToken;
  pelanggan = (await login('pelanggan@test.com')).accessToken;
  orangLain = (await login('lain@test.com')).accessToken;
  const alamat = await kirim('post', '/api/alamat', pelanggan, { label: 'Kos', alamat_lengkap: 'Jl. Mawar 1' });
  alamatId = alamat.body.data.id;
});
afterAll(tutup);

const buatPesanan = async () => {
  const res = await kirim('post', '/api/pesanan', pelanggan, { layanan_id: data.layanan.id, alamat_id: alamatId });
  expect(res.status).toBe(201);
  return res.body.data.id;
};

const buatJadwal = (pesananId, jenis) =>
  kirim('post', '/api/jadwal', admin, {
    pesanan_id: pesananId,
    kurir_id: data.kurir.id,
    jenis,
    waktu_jadwal: '2026-12-23 10:00',
  });

const jalankanKurir = async (jadwalId) => {
  for (const status of ['berjalan', 'selesai']) {
    const res = await kirim('patch', `/api/jadwal/${jadwalId}/status`, kurir, { status });
    expect(res.status).toBe(200);
  }
};

describe('Alur pesanan', () => {
  test('dari dipesan sampai selesai, lengkap dengan harga dan riwayat', async () => {
    const id = await buatPesanan();

    const jemput = await buatJadwal(id, 'jemput');
    expect(jemput.status).toBe(201);
    await jalankanKurir(jemput.body.data.id);

    const berat = await kirim('put', `/api/pesanan/${id}`, admin, { berat_kg: 2.5 });
    expect(berat.body.data.total_harga).toBe(37500);

    for (const status of ['dicuci', 'siap_antar']) {
      expect((await kirim('patch', `/api/pesanan/${id}/status`, admin, { status })).status).toBe(200);
    }
    const antar = await buatJadwal(id, 'antar');
    await jalankanKurir(antar.body.data.id);

    const detail = await kirim('get', `/api/pesanan/${id}`, pelanggan);
    expect(detail.body.data.status).toBe('selesai');
    expect(detail.body.data.jadwal).toHaveLength(2);
    expect(detail.body.data.log_status.map((log) => log.status)).toEqual([
      'menunggu_jemput',
      'dijemput',
      'dicuci',
      'siap_antar',
      'diantar',
      'selesai',
    ]);
  });

  test('status tidak bisa melompat', async () => {
    const id = await buatPesanan();
    const res = await kirim('patch', `/api/pesanan/${id}/status`, admin, { status: 'selesai' });
    expect(res.status).toBe(400);
  });

  test('berat tidak bisa diisi sebelum cucian dijemput', async () => {
    const id = await buatPesanan();
    expect((await kirim('put', `/api/pesanan/${id}`, admin, { berat_kg: 2 })).status).toBe(400);
  });

  test('lima pembatalan bersamaan hanya berhasil sekali', async () => {
    const id = await buatPesanan();
    const hasil = await Promise.all(
      Array.from({ length: 5 }, () => kirim('patch', `/api/pesanan/${id}/batal`, pelanggan, {}))
    );
    expect(hasil.filter((res) => res.status === 200)).toHaveLength(1);
    const log = await kirim('get', `/api/pesanan/${id}/log`, pelanggan);
    expect(log.body.data).toHaveLength(2);
  });
});

describe('Hak akses pesanan', () => {
  test('pelanggan lain dan kurir yang tidak bertugas tidak bisa melihat', async () => {
    const id = await buatPesanan();
    expect((await kirim('get', `/api/pesanan/${id}`, orangLain)).status).toBe(404);
    expect((await kirim('get', `/api/pesanan/${id}`, kurir)).status).toBe(404);

    await buatJadwal(id, 'jemput');
    expect((await kirim('get', `/api/pesanan/${id}`, kurir)).status).toBe(200);
  });

  test('pelanggan tidak bisa memakai alamat orang lain', async () => {
    const res = await kirim('post', '/api/pesanan', orangLain, {
      layanan_id: data.layanan.id,
      alamat_id: alamatId,
    });
    expect(res.status).toBe(404);
  });

  test('kurir tidak bisa membuat jadwal', async () => {
    expect((await kirim('post', '/api/jadwal', kurir, {})).status).toBe(403);
  });
});

describe('Jadwal dan konsistensi data', () => {
  test('satu pesanan hanya punya satu jadwal jemput', async () => {
    const id = await buatPesanan();
    expect((await buatJadwal(id, 'jemput')).status).toBe(201);
    expect((await buatJadwal(id, 'jemput')).status).toBe(409);
  });

  test('jadwal antar ditolak sebelum cucian siap', async () => {
    const id = await buatPesanan();
    expect((await buatJadwal(id, 'antar')).status).toBe(400);
  });

  test('layanan dan alamat yang sudah dipakai tidak bisa dihapus', async () => {
    await buatPesanan();
    expect((await kirim('delete', `/api/layanan/${data.layanan.id}`, admin)).status).toBe(409);
    expect((await kirim('delete', `/api/alamat/${alamatId}`, pelanggan)).status).toBe(409);
  });
});
