// Dokumentasi OpenAPI 3, ditampilkan oleh Swagger UI di /api-docs
const { STATUS_VALID } = require('../utils/statusPesanan');

const PESAN_ERROR = {
  400: 'Input, ID, atau format JSON tidak valid',
  401: 'Token tidak ada, tidak valid, atau kedaluwarsa',
  403: 'Role tidak punya akses',
  404: 'Data tidak ditemukan',
  409: 'Data bentrok atau masih dipakai',
  429: 'Terlalu banyak request',
  503: 'Database tidak terhubung',
};

const teks = (example) => ({ type: 'string', example });
const angka = (example) => ({ type: 'number', example });
const bulat = (example) => ({ type: 'integer', example });
const pilihan = (...nilai) => ({ type: 'string', enum: nilai });
const objek = (properties, required) => ({ type: 'object', properties, ...(required && { required }) });
const query = (name, schema, description) => ({ name, in: 'query', schema, description });

const ID = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const SEARCH = query('search', { type: 'string' }, 'Kata kunci pencarian');

// Membuat satu operasi beserta respons sukses dan error yang mungkin muncul
const operasi = (tag, summary, { body, params, publik, sukses = 200, error = [], akses } = {}) => {
  const kodeError = [...new Set([...error, ...(publik ? [] : [401]), ...(akses ? [403] : []), 429])];
  const responses = {
    [sukses]: {
      description: 'Berhasil',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Respons' } } },
    },
  };
  kodeError.sort().forEach((kode) => {
    responses[kode] = {
      description: PESAN_ERROR[kode],
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    };
  });
  return {
    tags: [tag],
    summary,
    description: `Akses: ${publik ? 'publik' : akses || 'semua role yang login'}`,
    ...(publik && { security: [] }),
    ...(params && { parameters: params }),
    ...(body && {
      requestBody: { required: true, content: { 'application/json': { schema: body } } },
    }),
    responses,
  };
};

const layanan = objek(
  {
    nama_layanan: teks('Kilat 3 Jam'),
    durasi_jam: bulat(3),
    harga_per_kg: angka(15000),
    deskripsi: teks('Selesai dalam 3 jam'),
  },
  ['nama_layanan', 'durasi_jam', 'harga_per_kg']
);
const alamat = objek(
  { label: teks('Kos'), alamat_lengkap: teks('Jl. Mawar No. 1'), catatan: teks('Pagar hijau') },
  ['label', 'alamat_lengkap']
);
const pengguna = {
  nama: teks('Kurir Baru'),
  email: teks('kurirbaru@kilat.com'),
  password: teks('rahasia123'),
  no_hp: teks('081234567890'),
  role: pilihan('admin', 'kurir', 'pelanggan'),
};
const refresh = objek({ refreshToken: teks('refresh token dari login') }, ['refreshToken']);

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Laundry Kilat API',
    version: '1.0.0',
    description:
      'REST API laundry express dengan antar-jemput kurir. Cara mencoba: jalankan **Login**, salin `accessToken`, klik **Authorize**, lalu tempel tokennya.',
  },
  servers: [{ url: '/', description: 'Server ini' }],
  security: [{ bearerAuth: [] }],
  tags: ['Sistem', 'Auth', 'Layanan', 'Alamat', 'Pesanan', 'Jadwal', 'Pengguna'].map((name) => ({ name })),
  paths: {
    '/api/health': {
      get: operasi('Sistem', 'Periksa server dan database', { publik: true, error: [503] }),
    },
    '/api/auth/register': {
      post: operasi('Auth', 'Registrasi pelanggan', {
        publik: true,
        sukses: 201,
        error: [400, 409],
        body: objek(
          {
            nama: teks('Budi'),
            email: teks('budi@example.com'),
            password: teks('rahasia123'),
            no_hp: teks('081234567890'),
          },
          ['nama', 'email', 'password']
        ),
      }),
    },
    '/api/auth/login': {
      post: operasi('Auth', 'Login, menghasilkan access dan refresh token', {
        publik: true,
        error: [400, 401],
        body: objek({ email: teks('admin@kilat.com'), password: teks('password_admin') }, ['email', 'password']),
      }),
    },
    '/api/auth/refresh': {
      post: operasi('Auth', 'Minta access token baru', { publik: true, error: [400, 401], body: refresh }),
    },
    '/api/auth/logout': {
      post: operasi('Auth', 'Logout, refresh token dihapus', { publik: true, error: [400], body: refresh }),
    },
    '/api/auth/me': {
      get: operasi('Auth', 'Lihat profil sendiri', { error: [404] }),
      put: operasi('Auth', 'Ubah profil sendiri, password opsional', {
        error: [400, 404],
        body: objek(
          {
            nama: teks('Budi'),
            no_hp: teks('081234567890'),
            password_lama: teks('rahasia123'),
            password_baru: teks('rahasiabaru'),
          },
          ['nama']
        ),
      }),
    },
    '/api/layanan': {
      get: operasi('Layanan', 'Daftar dan cari layanan', { params: [SEARCH] }),
      post: operasi('Layanan', 'Tambah layanan', { akses: 'admin', sukses: 201, error: [400], body: layanan }),
    },
    '/api/layanan/{id}': {
      get: operasi('Layanan', 'Detail layanan', { params: [ID], error: [400, 404] }),
      put: operasi('Layanan', 'Ubah layanan', { akses: 'admin', params: [ID], error: [400, 404], body: layanan }),
      delete: operasi('Layanan', 'Hapus layanan yang belum pernah dipakai', {
        akses: 'admin',
        params: [ID],
        error: [400, 404, 409],
      }),
    },
    '/api/alamat': {
      get: operasi('Alamat', 'Daftar alamat milik sendiri', { akses: 'pelanggan', params: [SEARCH] }),
      post: operasi('Alamat', 'Tambah alamat', { akses: 'pelanggan', sukses: 201, error: [400], body: alamat }),
    },
    '/api/alamat/{id}': {
      get: operasi('Alamat', 'Detail alamat', { akses: 'pelanggan', params: [ID], error: [400, 404] }),
      put: operasi('Alamat', 'Ubah alamat', {
        akses: 'pelanggan',
        params: [ID],
        error: [400, 404],
        body: alamat,
      }),
      delete: operasi('Alamat', 'Hapus alamat yang belum pernah dipakai', {
        akses: 'pelanggan',
        params: [ID],
        error: [400, 404, 409],
      }),
    },
    '/api/pesanan': {
      get: operasi('Pesanan', 'Daftar pesanan sesuai role, bisa dicari dengan nomor pesanan', {
        params: [SEARCH, query('status', pilihan(...STATUS_VALID), 'Saring berdasarkan status')],
        error: [400],
      }),
      post: operasi('Pesanan', 'Buat pesanan', {
        akses: 'pelanggan',
        sukses: 201,
        error: [400, 404],
        body: objek({ layanan_id: bulat(1), alamat_id: bulat(1), catatan: teks('Jangan pakai pewangi') }, [
          'layanan_id',
          'alamat_id',
        ]),
      }),
    },
    '/api/pesanan/{id}': {
      get: operasi('Pesanan', 'Detail pesanan, riwayat status, dan jadwal', { params: [ID], error: [400, 404] }),
      put: operasi('Pesanan', 'Admin mengisi berat, pelanggan mengubah isi pesanan', {
        akses: 'admin, pelanggan',
        params: [ID],
        error: [400, 404],
        body: objek({ berat_kg: angka(2.5) }),
      }),
      delete: operasi('Pesanan', 'Hapus pesanan yang dibatalkan', {
        akses: 'admin',
        params: [ID],
        error: [400, 404, 409],
      }),
    },
    '/api/pesanan/{id}/log': {
      get: operasi('Pesanan', 'Riwayat status pesanan', { params: [ID], error: [400, 404] }),
    },
    '/api/pesanan/{id}/status': {
      patch: operasi('Pesanan', 'Ubah status sesuai alur', {
        akses: 'admin',
        params: [ID],
        error: [400, 404],
        body: objek({ status: { ...pilihan(...STATUS_VALID), example: 'dicuci' }, keterangan: teks('Mulai dicuci') }, [
          'status',
        ]),
      }),
    },
    '/api/pesanan/{id}/batal': {
      patch: operasi('Pesanan', 'Batalkan pesanan sebelum dijemput', {
        akses: 'pelanggan',
        params: [ID],
        error: [400, 404],
      }),
    },
    '/api/jadwal': {
      get: operasi('Jadwal', 'Daftar jadwal, kurir hanya melihat tugasnya', {
        akses: 'admin, kurir',
        error: [400],
        params: [
          SEARCH,
          query('status', pilihan('dijadwalkan', 'berjalan', 'selesai')),
          query('jenis', pilihan('jemput', 'antar')),
          query('tanggal', { type: 'string', format: 'date' }, 'Tanggal WIB, format YYYY-MM-DD'),
        ],
      }),
      post: operasi('Jadwal', 'Tugaskan kurir', {
        akses: 'admin',
        sukses: 201,
        error: [400, 404, 409],
        body: objek(
          {
            pesanan_id: bulat(1),
            kurir_id: bulat(2),
            jenis: pilihan('jemput', 'antar'),
            waktu_jadwal: teks('2026-12-26 10:00'),
          },
          ['pesanan_id', 'kurir_id', 'jenis', 'waktu_jadwal']
        ),
      }),
    },
    '/api/jadwal/{id}': {
      get: operasi('Jadwal', 'Detail jadwal', { akses: 'admin, kurir', params: [ID], error: [400, 404] }),
      put: operasi('Jadwal', 'Ganti kurir atau waktu sebelum berjalan', {
        akses: 'admin',
        params: [ID],
        error: [400, 404],
        body: objek({ kurir_id: bulat(2), waktu_jadwal: teks('2026-12-26 13:00') }),
      }),
      delete: operasi('Jadwal', 'Hapus jadwal yang belum berjalan', {
        akses: 'admin',
        params: [ID],
        error: [400, 404, 409],
      }),
    },
    '/api/jadwal/{id}/status': {
      patch: operasi('Jadwal', 'Mulai atau selesaikan tugas, status pesanan ikut berubah', {
        akses: 'kurir',
        params: [ID],
        error: [400, 404],
        body: objek({ status: pilihan('berjalan', 'selesai'), foto_bukti: teks('bukti.jpg') }, ['status']),
      }),
    },
    '/api/pengguna': {
      get: operasi('Pengguna', 'Daftar pengguna', {
        akses: 'admin',
        error: [400],
        params: [SEARCH, query('role', pilihan('admin', 'kurir', 'pelanggan'))],
      }),
      post: operasi('Pengguna', 'Tambah akun', {
        akses: 'admin',
        sukses: 201,
        error: [400, 409],
        body: objek(pengguna, ['nama', 'email', 'password']),
      }),
    },
    '/api/pengguna/{id}': {
      get: operasi('Pengguna', 'Detail pengguna', { akses: 'admin', params: [ID], error: [400, 404] }),
      put: operasi('Pengguna', 'Ubah akun, password opsional', {
        akses: 'admin',
        params: [ID],
        error: [400, 404, 409],
        body: objek(pengguna),
      }),
      delete: operasi('Pengguna', 'Hapus akun tanpa riwayat', {
        akses: 'admin',
        params: [ID],
        error: [400, 404, 409],
      }),
    },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Respons: objek({ message: teks('Berhasil'), data: { description: 'Objek, daftar, atau null' } }),
      Error: objek({ message: teks('Pesan error'), data: { nullable: true, example: null } }),
    },
  },
};
