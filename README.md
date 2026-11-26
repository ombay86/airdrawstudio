# AirDraw Studio — Live Stage & Doorprize System

Aplikasi pengundian doorprize panggung profesional berbasis **Next.js** dengan sinkronisasi **real-time lintas PC (LAN / Internet)** untuk kebutuhan LED Wall, vMix, OBS Studio, Resolume, maupun proyektor.

---

## Fitur Utama

- **Kontrol Operator Terpisah & Layar On-Air Bersih (`/on-air`)**
  - Panel kontrol operator di `/` terpisah penuh dari tampilan panggung di `/on-air`.
  - Mendukung rasio layar terkunci (*aspect-ratio locked*) seperti `10:3.5` (LED Wall), `16:9`, `9:16`, `4:3`, `21:9`, atau resolusi kustom.
- **Sinkronisasi Real-Time Antar PC (SSE)**
  - Menggunakan **Server-Sent Events (`/api/sync/events`)** dan `POST /api/sync` sehingga setiap trigger dari PC Operator langsung dieksekusi secara *real-time* di PC penangkap layar / vMix / OBS.
- **Panggung Teater, Carousel Hadiah & Podium Pemenang**
  - *Infinite horizontal carousel* kartu hadiah di depan tirai tertutup (status hadiah habis otomatis *greyscale*, hadiah belum diundi berbentuk siluet).
  - Saat undian dimulai, kartu menghilang, tirai teater terbuka, dan *reel* nama berputar dengan tinggi 1 baris tetap (*fixed*).
  - Saat operator menekan **Sahkan Pemenang**, panggung terbuka menampilkan **Podium Pemenang** (gambar hadiah, nama pemenang, dan semburan *confetti*). Tirai hanya menutup kembali setelah trigger manual dari operator (**Tutup Tirai**).
- **Manajemen Multi-Event, Peserta & Hadiah**
  - Kelola banyak event/proyek, impor/ekspor Excel (`.xlsx`), sinkronisasi API eksternal, dan pengisian data sampel cepat.
- **Laporan & Berita Acara Resmi Siap Cetak (A4 Multi-Halaman)**
  - Ekspor laporan lengkap ke Excel (4-in-1: Ringkasan, Pemenang, Rekap Hadiah, Kehadiran).
  - Cetak **Berita Acara Resmi** format A4 formal multi-halaman (header tabel berulang di tiap halaman dan blok tanda tangan Saksi I, Saksi II, dan Ketua Penyelenggara).
- **Autentikasi Server-Side & Cloud Database**
  - Login operator diverifikasi di server menggunakan cookie `HttpOnly` bertanda tangan HMAC-SHA256 (`.env`).
  - Data proyek, peserta, hadiah, dan pemenang otomatis tersimpan permanen di **Neon Lakebase Postgres** lintas PC.

---

## Tech Stack

- **Framework**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS, Lucide Icons
- **Database**: Neon Lakebase Postgres (`@neondatabase/serverless`)
- **Real-Time Sync**: Server-Sent Events (SSE) + `BroadcastChannel`
- **Utilities**: `xlsx` (Export/Import Excel), `canvas-confetti` (Efek Podium)

---

## Menjalankan Secara Lokal

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment Variables
Salin `.env.example` menjadi `.env.local`, lalu isi variabelnya:
```bash
cp .env.example .env.local
```

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
OPERATOR_USERNAME="gmsco"
OPERATOR_PASSWORD="password-aman-anda"
OPERATOR_NAME="Operator GMSCO"
OPERATOR_ROLE="Master Operator"
AUTH_SECRET="string-acak-minimal-32-karakter"
```

### 3. Jalankan Server
- **Mode Development** (terbuka di LAN port `3002`):
  ```bash
  npm run dev
  ```
- **Mode Production**:
  ```bash
  npm run build
  npm start
  ```

---

## Penggunaan Multi-PC (LAN / vMix / OBS)

1. Buka **Panel Kontrol Operator** di PC utama:
   `http://localhost:3002` atau `http://<IP-PC-OPERATOR>:3002`
2. Masuk ke menu **Kelola Layar (On-Air)**, buat atau pilih konfigurasi layar, lalu klik **Salin URL**.
3. Tempelkan URL tersebut sebagai **Browser Source** di vMix / OBS atau buka di browser PC penangkap layar (ganti `localhost` dengan IP LAN PC Operator jika diakses dari PC berbeda).

---

## Shortcut Keyboard Operator

| Tombol | Fungsi |
| :--- | :--- |
| **`SPASI`** | Mulai putar undian jackpot |
| **`ENTER`** | Sahkan pemenang terpilih & tampilkan Podium di On-Air |
| **`R`** / **`ESC`** | Batalkan hasil & putar ulang |
| **`T`** | Tutup / Buka tirai teater panggung On-Air |

---

## Deploy ke Domain Publik

Aplikasi sudah dilengkapi `Dockerfile` dan dukungan `PORT` dinamis. Lihat panduan lengkap konfigurasi **Railway / Render / VPS + PM2 + Nginx SSE** pada file [DEPLOY.md](./DEPLOY.md).
