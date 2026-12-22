# Laundry Kilat API - Pengembangan Web Service (PWS)
REST API untuk aplikasi Laundry Kilat (Express.js + MySQL + JWT). Repository ini melanjutkan API yang dipakai aplikasi Android pada Project Akhir PAM.

**Nama:** Wildhan Valerian
**NIM:** (20240140180)
**Repository Mobile (PAM):** 0180_LaundryKilat
**Repository API awal (PAM):** 0180_API_LaundryKilat

## Cara Menjalankan
1. Jalankan XAMPP (MySQL), lalu import `database/schema.sql` lewat phpMyAdmin
2. Salin `.env.example` menjadi `.env`, isi `JWT_ACCESS_SECRET` dan `JWT_REFRESH_SECRET`
3. `npm install` lalu `npm run dev`
4. Server berjalan di `http://localhost:3000`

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
| 500 | Kesalahan server (detailnya hanya dicatat di log server) |

## Endpoint
### Auth
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | /api/auth/register | Publik | Registrasi pelanggan |
| POST | /api/auth/login | Publik | Login (access + refresh token) |
| POST | /api/auth/refresh | Publik | Access token baru |
| POST | /api/auth/logout | Publik | Hapus refresh token |
| GET | /api/auth/me | Login | Profil user |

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
| GET | /api/pesanan?search=&status= | Login | Admin: semua, pelanggan: miliknya, kurir: yang ditugaskan |
| GET | /api/pesanan/:id | Login | Detail + riwayat status + jadwal |
| GET | /api/pesanan/:id/log | Login | Riwayat status (log_status) |
| POST | /api/pesanan | Pelanggan | Buat pesanan |
| PUT | /api/pesanan/:id | Pelanggan, Admin | Pelanggan: ubah sebelum dijemput. Admin: isi berat → total & estimasi otomatis |
| PATCH | /api/pesanan/:id/status | Admin | Ubah status sesuai alur |
| PATCH | /api/pesanan/:id/batal | Pelanggan | Batalkan sebelum dijemput |
| DELETE | /api/pesanan/:id | Admin | Hapus pesanan selesai/dibatalkan |

Alur status: `menunggu_jemput → dijemput → dicuci → siap_antar → diantar → selesai` (atau `dibatalkan` sebelum dijemput).

### Jadwal Antar-Jemput
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | /api/jadwal?search=&status=&jenis= | Admin, Kurir | Admin: semua, kurir: tugasnya |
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
- **Error handling terpusat** (`HASH_1`, `HASH_4`): error database diterjemahkan ke kode 400/409, detail error 500 tidak dikirim ke client, endpoint yang tidak ada dan JSON rusak dijawab dengan format yang sama.
- **Validasi auth dan pengguna** (`HASH_2`): input wajib berupa teks, refresh token ditolak jika akunnya sudah dihapus.
- **Perbaikan layanan, alamat, pesanan, dan jadwal** (`HASH_3`): layanan dan alamat yang pernah dipakai pesanan tidak bisa dihapus, server tidak berhenti saat database mati.
- **Validasi parameter ID** (`HASH_5`): ID harus bilangan bulat positif.
