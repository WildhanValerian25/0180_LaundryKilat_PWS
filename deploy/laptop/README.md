# Server di Laptop dengan Tailscale
Dipakai untuk mendemokan jalur Tailscale, reverse proxy, dan process manager tanpa menyewa VPS. Laptop berperan sebagai server.

```
Swagger / Postman
        v
Gateway (Vercel)               rate limiting, cek token
        v
Tailscale Funnel               pintu masuk ke laptop
        v
Nginx (127.0.0.1:8088)         reverse proxy
        v
API Express (PM2, port 3100)   cek kunci gateway, token, dan role
        v
PostgreSQL (Neon)
```

## Persiapan (sekali saja)
1. Pasang Tailscale untuk Windows, lalu login
2. Unduh Nginx untuk Windows, ekstrak ke `C:\nginx` sampai ada `C:\nginx\nginx.exe`
3. Jalankan `npm install -g pm2`

## Menyalakan
Dari folder project:
```powershell
pm2.cmd start deploy/laptop/ecosystem.config.js
copy deploy\laptop\nginx.conf C:\nginx\conf\nginx.conf
cd C:\nginx; start .\nginx.exe
```
Di PowerShell sebagai Administrator:
```powershell
tailscale funnel --bg 8088
tailscale funnel status
```

## Gateway
Jalur ini memakai project Vercel terpisah, supaya link utama tetap hidup saat laptop mati:

| Project Vercel | `UPSTREAM_URL` |
|---|---|
| `0180-laundry-kilat-pws` (utama) | `https://0180-laundry-kilat-api.vercel.app` |
| `0180-laundry-kilat-tailscale` (demo) | `https://laundry-kilat.tail540c15.ts.net` |

Pemeriksaan: buka https://0180-laundry-kilat-tailscale.vercel.app/api/health

## Mematikan
```powershell
tailscale funnel --https=443 off
cd C:\nginx; .\nginx.exe -s stop
pm2.cmd stop laundry-kilat-server
```
