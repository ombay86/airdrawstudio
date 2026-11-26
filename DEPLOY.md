# Panduan Deploy AirDraw Studio ke Domain Publik

Aplikasi ini sudah dilengkapi:
- **Autentikasi Server-Side (`.env` + HTTP-only Signed Cookie)** — tidak ada password yang terekspos di browser.
- **Cloud Database Neon Lakebase Postgres (Singapura)** — data proyek, peserta, hadiah, dan pemenang tersimpan permanen lintas PC.
- **Real-Time Multi-PC Sync (`/api/sync` & `/api/sync/events` SSE)** — layar On-Air/vMix merespons kontrol operator secara real-time.

---

## 1. Environment Variables Wajib di Hosting

Salin variabel berikut ke panel **Environment Variables** hosting Anda (atau file `.env.local` di VPS):

```env
DATABASE_URL="postgresql://neondb_owner:...@ep-green-firefly-bia8bp0x-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require"
OPERATOR_USERNAME="gmsco"
OPERATOR_PASSWORD="ganti-password-kuat-anda"
OPERATOR_NAME="Operator GMSCO"
OPERATOR_ROLE="Master Operator"
AUTH_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
```

---

## 2. Opsi Deploy Paling Praktis (Custom Domain + SSL Gratis)

### Opsi A: Railway / Render (Paling Mudah, Tanpa Kelola Server)
1. Push repository ke GitHub (pastikan `.env.local` **tidak** ikut ter-commit).
2. Buat project baru di **Railway** atau **Render** → pilih **Deploy from GitHub repo** (otomatis mendeteksi `Dockerfile` atau Next.js).
3. Masukkan semua **Environment Variables** dari bagian 1.
4. Di menu **Settings → Custom Domain**, masukkan nama domain Anda lalu pasang DNS **CNAME / A Record** sesuai instruksi platform. SSL (HTTPS) aktif otomatis.

### Opsi B: VPS Linux (Ubuntu + PM2 + Nginx)
```bash
npm install
npm run build
pm2 start npm --name "airdraw-doorprize" -- start
```
Jika memakai **Nginx Reverse Proxy** di depan aplikasi, pastikan blok `/api/sync/events` mematikan buffering agar sinyal real-time langsung tembus tanpa delay:

```nginx
location /api/sync/events {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Connection '';
    proxy_buffering off;
    proxy_cache off;
    chunked_transfer_encoding off;
    proxy_read_timeout 24h;
}

location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
}
```
Lalu aktifkan HTTPS gratis dengan `sudo certbot --nginx -d domainanda.com`.
