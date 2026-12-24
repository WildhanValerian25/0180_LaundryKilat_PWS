# Panduan Deployment

```
Android / Postman / Swagger
        | HTTPS
        v
Gateway di Vercel        rate limiting, cek token, routing
        | HTTPS + X-Gateway-Key
        v
Tailscale Funnel         pintu masuk satu-satunya ke VPS
        v
Nginx (127.0.0.1:80)     reverse proxy
        v
API Express (PM2, 3000)  cek kunci gateway, token, dan role
        v
PostgreSQL (127.0.0.1:5432)
```

Nginx, API, dan PostgreSQL tidak bisa diakses langsung dari internet. SSH dilakukan lewat jaringan privat Tailscale.

## 1. VPS (Ubuntu 22.04 atau 24.04)
```bash
git clone https://github.com/WildhanValerian25/0180_LaundryKilat_PWS.git
cd 0180_LaundryKilat_PWS
bash deploy/setup-vps.sh
```
Skrip memasang semua kebutuhan, membuat `.env` dengan secret acak, dan menyalakan API. Hasil akhirnya harus `Server dan database berjalan`.

## 2. Tailscale
```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up --ssh
sudo tailscale funnel --bg 80
tailscale funnel status
```
Buka link yang muncul untuk login dan mengaktifkan Funnel. Catat alamat `https://nama-vps.nama-tailnet.ts.net`.

## 3. Gateway di Vercel
1. Vercel > Add New > Project, pilih repository ini.
2. **Root Directory: `gateway`**
3. Isi Environment Variables:

| Nama | Nilai |
|---|---|
| `UPSTREAM_URL` | Alamat `https://...ts.net` dari langkah 2 |
| `GATEWAY_KEY` | Sama dengan `GATEWAY_KEY` di `.env` VPS |
| `JWT_ACCESS_SECRET` | Sama dengan `JWT_ACCESS_SECRET` di `.env` VPS |

4. Deploy.

## 4. Pemeriksaan
| Request | Hasil |
|---|---|
| `GET https://<vercel>/api/health` | 200, server dan database berjalan |
| `GET https://<vercel>/api/pesanan` tanpa token | 401 dari gateway |
| `GET https://<ts.net>/api/pesanan` langsung | 403, harus melalui gateway |
| `https://<vercel>/api-docs` | Swagger UI |

## Perintah harian di VPS
| Perintah | Fungsi |
|---|---|
| `pm2 status` | Status API |
| `pm2 logs laundry-kilat-api` | Log dan detail error |
| `pm2 restart laundry-kilat-api` | Menyalakan ulang |
| `bash deploy/update.sh` | Memasang versi terbaru dari GitHub |
| `sudo tail -f /var/log/nginx/access.log` | Request yang masuk |

## Jika bermasalah
| Gejala | Periksa |
|---|---|
| 502 dari gateway | `tailscale funnel status`, `sudo service nginx status` |
| 502 dari Nginx | `pm2 status`, `pm2 logs` |
| 503 di `/api/health` | `sudo service postgresql status` |
| 403 dari gateway | `GATEWAY_KEY` di Vercel dan VPS berbeda |
| 401 padahal baru login | `JWT_ACCESS_SECRET` di Vercel dan VPS berbeda |

## Alternatif tanpa VPS: API di Vercel dan database Neon
```
Android / Swagger -> Gateway (Vercel) -> API (Vercel) -> PostgreSQL (Neon)
```
1. Buat project di Neon, lalu jalankan `npm run online:env` di laptop.
2. Isi `DATABASE_URL` dan `SEED_PASSWORD` di `.env.online`. File ini tidak ikut ke GitHub.
3. Jalankan `npm run online:migrate`, lalu `npm run online:seed` satu kali.
4. Impor repository ini sekali lagi di Vercel dengan Root Directory `./`, lalu tempel isi `.env.online` ke Environment Variables, kecuali `SEED_PASSWORD`.
5. Di project gateway, isi `UPSTREAM_URL` dengan alamat API, serta `GATEWAY_KEY` dan `JWT_ACCESS_SECRET` yang sama, lalu Redeploy.

Pindah ke VPS cukup dengan mengganti ketiga nilai di project gateway.
