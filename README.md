# Laundry Kilat API - Pengembangan Web Service (PWS)
REST API untuk aplikasi Laundry Kilat (Express.js + PostgreSQL + Sequelize + JWT). Repository ini melanjutkan API yang dipakai aplikasi Android pada Project Akhir PAM, lalu database-nya dipindah dari MySQL ke PostgreSQL.

**Nama:** Wildhan Valerian
**NIM:** (20240140180)
**Repository Mobile (PAM):** 0180_LaundryKilat
**Repository API awal (PAM):** 0180_API_LaundryKilat

## Link Online
| Bagian | Alamat |
|---|---|
| Alamat utama (gateway) | https://0180-laundry-kilat-pws.vercel.app |
| Dokumentasi Swagger | https://0180-laundry-kilat-pws.vercel.app/api-docs |
| Pemeriksaan server | https://0180-laundry-kilat-pws.vercel.app/api/health |
| Jalur demo Tailscale | https://0180-laundry-kilat-tailscale.vercel.app |

Cara mencoba: buka Swagger, jalankan **Login**, salin `accessToken`, klik **Authorize**, lalu tempel tokennya.

## Cara Menjalankan
1. Pastikan PostgreSQL menyala
2. Salin `.env.example` menjadi `.env`, lalu isi password PostgreSQL, secret JWT, dan `SEED_PASSWORD`
3. Jalankan:
```bash
npm install
npm run db:create
npm run db:migrate
npm run db:seed
npm run dev
```
4. Server berjalan di `http://localhost:3000`

Seeder membuat 3 layanan dan 3 akun awal: `admin@kilat.com`, `kurir@kilat.com`, `pelanggan@kilat.com`. Password-nya sesuai `SEED_PASSWORD`.

## Arsitektur
```
request -> routes -> middleware -> controller -> service -> repository -> model -> PostgreSQL
```
| Lapisan | Folder | Tanggung jawab |
|---|---|---|
| Route | `src/routes` | Memetakan URL dan role yang boleh mengakses |
| Middleware | `src/middleware` | Rate limiting, cek token, role, parameter ID, dan error |
| Controller | `src/controllers` | Membaca request dan mengirim respons |
| Service | `src/services` | Validasi, aturan bisnis, dan transaksi |
| Repository | `src/repositories` | Satu-satunya tempat query ke database |
| Model | `src/models` | Bentuk tabel dan relasi |

Semua endpoint selain register/login/refresh/logout memakai header `Authorization: Bearer <accessToken>`.
Format respons: `{ "message": "...", "data": ... }`

## Kode Status
| Kode | Arti |
|---|---|
| 200 / 201 | Berhasil / data berhasil dibuat |
| 400 | Input, ID, atau format JSON tidak valid |
| 401 | Token tidak ada, tidak valid, atau kedaluwarsa |
| 403 | Role tidak punya akses |
| 404 | Data atau endpoint tidak ditemukan |
| 409 | Data bentrok (sudah terdaftar atau masih dipakai) |
| 429 | Terlalu banyak request atau percobaan login |
| 502 / 504 | Gateway tidak bisa menghubungi API atau terlalu lama |
| 500 | Kesalahan server (detailnya hanya dicatat di log server) |

## Arsitektur Deployment
Yang berjalan sekarang:
```
Swagger / Postman -> Gateway (Vercel) -> API (Vercel) -> PostgreSQL (Neon)
```
Jalur kedua untuk demo, dengan laptop sebagai server (hanya hidup saat laptop menyala, panduan di [deploy/laptop/README.md](deploy/laptop/README.md)):
```
Swagger / Postman -> Gateway (Vercel) -> Tailscale Funnel -> Nginx -> API (PM2) -> PostgreSQL (Neon)
```
Alternatif dengan VPS, skripnya sudah disiapkan di `deploy/` tetapi belum dipasang:
```
Swagger / Postman -> Gateway (Vercel) -> Tailscale Funnel -> Nginx -> API (PM2) -> PostgreSQL
```
| Bagian | Tugas |
|---|---|
| `gateway/` | Rate limiting, memeriksa access token, meneruskan request ke endpoint yang terdaftar |
| `src/middleware/gateway.js` | API hanya menerima request yang membawa `GATEWAY_KEY` |
| `deploy/` | Skrip pemasangan VPS, konfigurasi Nginx, dan panduan lengkap |
| `ecosystem.config.js` | PM2 menyalakan ulang API jika mati (untuk VPS) |

Panduan langkah demi langkah ada di [deploy/README.md](deploy/README.md).

## Diagram
| Diagram | Gambar |
|---|---|
| ERD (notasi Chen) | [docs/erd.png](docs/erd.png) |
| Skema tabel PostgreSQL | [docs/skema-tabel.png](docs/skema-tabel.png) |
| Use case | [Pelanggan](docs/usecase-pelanggan.png), [Admin](docs/usecase-admin.png), [Kurir](docs/usecase-kurir.png) |

![Skema tabel](docs/skema-tabel.png)

## Dokumentasi API
| Jenis | Lokasi |
|---|---|
| Swagger UI | `http://localhost:3000/api-docs` |
| OpenAPI (JSON) | `http://localhost:3000/api-docs.json` |
| Postman Collection | `postman/LaundryKilat.postman_collection.json` |

Di Postman, isi variabel `password`, lalu jalankan **Login**. Token tersimpan otomatis untuk request lain. Folder **Contoh Error** berisi contoh respons 400, 401, dan 404.

## Rate Limiting
| Batas | Berlaku untuk | Pengaturan di `.env` |
|---|---|---|
| 500 request per 15 menit per IP | Semua `/api` | `BATAS_REQUEST` |
| 10 login gagal per 15 menit per IP | `/api/auth/login` | `BATAS_LOGIN_GAGAL` |
| 100 request per menit per IP | Gateway | `BATAS_GATEWAY` di Vercel |

Login yang berhasil tidak mengurangi jatah. Jika batas habis, API menjawab 429.

## Testing
Test memakai Jest dan Supertest, dengan database terpisah `<DB_NAME>_test` yang dibuat otomatis.
```bash
npm test                 # semua test
npm run test:unit        # hanya unit test, tanpa database
npm run test:coverage    # semua test dan laporan coverage
```
| Jenis | Folder | Yang diuji |
|---|---|---|
| Unit | `tests/unit` | Alur status, validasi, middleware auth, errorHandler, authService dengan repository tiruan, kelengkapan dokumentasi |
| Integration | `tests/integration` | Auth, CRUD, hak akses, alur pesanan sampai selesai, aturan SRS, konsistensi data, rate limiting, gateway sampai database |

## Endpoint
`GET /api/health` (publik) memeriksa server dan database.

### Auth
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | /api/auth/register | Publik | Registrasi pelanggan |
| POST | /api/auth/login | Publik | Login (access + refresh token) |
| POST | /api/auth/refresh | Publik | Access token baru |
| POST | /api/auth/logout | Publik | Hapus refresh token |
| GET | /api/auth/me | Login | Profil user |
| PUT | /api/auth/me | Login | Ubah profil sendiri (nama, no HP, password) |

### Layanan Express
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | /api/layanan?search= | Login | Daftar & cari layanan |
| GET | /api/layanan/:id | Login | Detail layanan |
| POST | /api/layanan | Admin | Tambah layanan |
| PUT | /api/layanan/:id | Admin | Ubah layanan |
| DELETE | /api/layanan/:id | Admin | Hapus (ditolak jika pernah dipakai pesanan) |

### Alamat
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | /api/alamat?search= | Pelanggan | Daftar alamat milik sendiri |
| GET | /api/alamat/:id | Pelanggan | Detail alamat |
| POST | /api/alamat | Pelanggan | Tambah alamat |
| PUT | /api/alamat/:id | Pelanggan | Ubah alamat |
| DELETE | /api/alamat/:id | Pelanggan | Hapus (ditolak jika pernah dipakai pesanan) |

### Pesanan
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | /api/pesanan?search=&status= | Login | Bisa dicari dengan nomor pesanan. Admin: semua, pelanggan: miliknya, kurir: yang ditugaskan |
| GET | /api/pesanan/:id | Login | Detail + riwayat status + jadwal |
| GET | /api/pesanan/:id/log | Login | Riwayat status (log_status) |
| POST | /api/pesanan | Pelanggan | Buat pesanan |
| PUT | /api/pesanan/:id | Pelanggan, Admin | Pelanggan: ubah sebelum dijemput. Admin: isi berat → total harga otomatis |
| PATCH | /api/pesanan/:id/status | Admin | Ubah status sesuai alur |
| PATCH | /api/pesanan/:id/batal | Pelanggan | Batalkan sebelum dijemput |
| DELETE | /api/pesanan/:id | Admin | Hapus pesanan yang dibatalkan |

Alur status: `menunggu_jemput → dijemput → dicuci → siap_antar → diantar → selesai` (atau `dibatalkan` sebelum dijemput). Estimasi selesai dihitung saat cucian dijemput, yaitu waktu jemput + durasi layanan.

### Jadwal Antar-Jemput
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | /api/jadwal?search=&status=&jenis=&tanggal= | Admin, Kurir | Admin: semua, kurir: tugasnya |
| GET | /api/jadwal/:id | Admin, Kurir | Detail jadwal |
| POST | /api/jadwal | Admin | Tugaskan kurir (jemput/antar) |
| PUT | /api/jadwal/:id | Admin | Ganti kurir/waktu selama belum berjalan |
| PATCH | /api/jadwal/:id/status | Kurir | `berjalan` / `selesai` (+ `foto_bukti`), status pesanan ikut berubah |
| DELETE | /api/jadwal/:id | Admin | Hapus jadwal yang belum berjalan |

### Pengguna (Admin)
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | /api/pengguna?search=&role= | Admin | Daftar pengguna |
| GET | /api/pengguna/:id | Admin | Detail pengguna |
| POST | /api/pengguna | Admin | Tambah akun (kurir/admin/pelanggan) |
| PUT | /api/pengguna/:id | Admin | Ubah akun (password opsional) |
| DELETE | /api/pengguna/:id | Admin | Hapus (ditolak jika punya riwayat) |

## Progress Mingguan (Weekly Progress)
### Minggu 1 (21 – 23 Desember 2026)
**21 Desember 2026**
- **Setup project & database** (`f9f3084`, `83e93aa`, `6accaac`): inisialisasi Express dan dependency, README awal, rancangan skema MySQL 7 tabel (users, refresh_tokens, layanan_express, alamat, pesanan, jadwal_antar_jemput, log_status).
- **Autentikasi JWT** (`9bdc588`, `6091bab`, `47cc2ca`, `385815d`, `dabc4f8`): koneksi database dengan connection pool, pembuatan access & refresh token, middleware `verifyToken` dan `authorizeRoles`, endpoint register/login/refresh/logout/me, server Express.
- **Perbaikan koneksi database** (`c810f8b`): host database memakai `127.0.0.1`.
- **CRUDS Layanan Express** (`6f09cd6`, `14d879a`): tambah, lihat, cari, ubah, hapus layanan; hanya admin yang dapat mengubah data.
- **CRUDS Alamat** (`966c7a1`, `75f785c`, `4f13a68`): alamat milik pelanggan yang login, hapus ditolak jika dipakai pesanan aktif, pendaftaran route layanan & alamat.

**22 Desember 2026**
- **Perbaikan format angka** (`f4b1504`): kolom DECIMAL (harga, berat) dikirim sebagai angka.
- **Alur status & log status** (`18ad9a2`, `f16fbd5`): helper error HTTP, aturan alur status pesanan, pencatatan otomatis ke tabel `log_status`.
- **CRUDS Pesanan** (`3c57c7e`, `c28accc`): buat, lihat, cari, filter status, ubah, batal, hapus; total harga = berat × harga/kg dan estimasi selesai dihitung otomatis; hak akses per role.
- **CRUDS Jadwal Antar-Jemput** (`b9b78b9`, `fe946c3`): admin menugaskan kurir; kurir mengubah status jadwal sehingga status pesanan ikut berubah.
- **CRUDS Pengguna & Kurir** (`fb16fb0`, `243458d`, `9563363`): admin mengelola akun kurir/admin/pelanggan, pendaftaran route pesanan, jadwal, dan pengguna.

### Progress PWS
**22 Desember 2026: validasi dan error handling**
- **Error handling terpusat** (`da907ca`, `04771dc`): error database diterjemahkan ke kode 400/409, detail error 500 tidak dikirim ke client, endpoint yang tidak ada dan JSON rusak dijawab dengan format yang sama.
- **Validasi auth dan pengguna** (`e08b988`): input wajib berupa teks, refresh token ditolak jika akunnya sudah dihapus.
- **Perbaikan layanan, alamat, pesanan, dan jadwal** (`4a349ac`): layanan dan alamat yang pernah dipakai pesanan tidak bisa dihapus, server tidak berhenti saat database mati.
- **Validasi parameter ID** (`f823de2`): ID harus bilangan bulat positif.

**22 Desember 2026: PostgreSQL dan layered architecture**
- **PostgreSQL dan Sequelize** (`42b46fb`, `ad00293`, `3914080`, `0ad36c1`): konfigurasi, migration 7 tabel, model dan relasi, serta seeder data awal.
- **Validasi dan error terpusat** (`5c246c6`): semua error berakhir di satu errorHandler, controller tidak perlu try/catch.
- **Repository** (`ec437e3`): semua query dipindah ke satu lapisan.
- **Service dan controller** (`ed24e79`, `8012404`, `8eccc79`): aturan bisnis dipisah dari controller, perubahan status memakai transaksi dan penguncian baris.
- **Pembersihan** (`0e3759a`): koneksi dan skema MySQL lama dihapus.

**22 Desember 2026: rate limiting dan testing**
- **Keamanan request** (`b496ac2`): rate limiting umum dan khusus login gagal, header keamanan dengan Helmet.
- **Testing** (`47d94dd`, `de5d1b6`, `0eec7d4`, `69a62ca`, `fd57c43`): konfigurasi Jest dengan database terpisah, unit test, integration test, dan test rate limiting.

**24 Desember 2026: penyesuaian SRS dan dokumentasi API**
- **Aturan pesanan** (`71c65b1`): estimasi selesai dihitung saat dijemput (FR-PSN-07), pencarian nomor pesanan (FR-PSN-05), hanya pesanan yang dibatalkan yang bisa dihapus (FR-PSN-04).
- **Jadwal dan profil** (`1ae0d85`, `ed9475a`): filter jadwal per tanggal menurut WIB (FR-JDW-05), endpoint ubah profil.
- **Test aturan SRS** (`256f12b`).
- **Swagger** (`0ff9e0d`): dokumentasi 35 endpoint, dijaga test supaya selalu sama dengan route.
- **Postman Collection** (`6d89045`): seluruh endpoint, token otomatis, dan contoh error.

**24 Desember 2026: gateway dan persiapan deployment**
- **Pemeriksaan server dan kunci gateway** (`e8e527a`): endpoint `/api/health`, API hanya bisa diakses lewat gateway, rate limiting dihitung per pengguna.
- **Gateway Vercel** (`d102476`): rate limiting, validasi token, dan routing ke VPS.
- **Test gateway** (`d22b13a`): alur client, gateway, API, sampai PostgreSQL.
- **Konfigurasi VPS** (`cc0181d`): skrip pemasangan, PM2, Nginx, dan panduan Tailscale.
- **Diagram** (`47ad78e`): ERD, skema tabel PostgreSQL, dan use case tiap aktor.
- **Database online** (`cefa4b2`): dukungan `DATABASE_URL` dan skrip untuk menjalankan API di Vercel dengan PostgreSQL Neon.
- **Deployment online**: gateway dan API berjalan di Vercel, terhubung ke PostgreSQL Neon, dan sudah diuji sampai login.

**25 Desember 2026: server laptop dengan Tailscale**
- **Server laptop** (`27b45fa`): Tailscale Funnel, Nginx sebagai reverse proxy, dan PM2 di Windows, diakses lewat gateway terpisah.
