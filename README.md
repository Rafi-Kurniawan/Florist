# Florist & Hampers Studio (Florist E-Commerce)

Aplikasi e-commerce toko kado, buket, dan hampers custom berbasis **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma**, dan **PostgreSQL** (mendukung PostgreSQL lokal maupun Supabase).

## Fitur Utama

- **Katalog Produk Siap Beli (`/katalog`, `/produk`)** — Pencarian hadiah berdasarkan kategori acara dan rentang bujet.
- **Perakit Kado & Buket Custom (`/rakit`)** — Pilih jenis wadah/ukuran, isi bunga/snack/aksesoris, dan tambahan dengan perhitungan harga serta kapasitas otomatis.
- **Checkout & Pembayaran (`/keranjang`, `/checkout`)** — Pemilihan zona pengiriman, tanggal kirim sesuai kuota harian, kartu ucapan, dan integrasi pembayaran Midtrans Snap.
- **Akun Pembeli & Pelacakan Pesanan (`/masuk`, `/daftar`, `/profil`, `/lacak`, `/pesanan`)** — Mendukung checkout tamu maupun akun pembeli terdaftar untuk memantau status pesanan.
- **Panel Admin (`/admin`)** — Pengelolaan produk, komponen, pesanan, stok, kuota tanggal kirim, zona pengiriman, dan pengaturan toko.

## Cara Menjalankan di Laptop

### Prasyarat

- **Node.js** (disarankan v18 atau v20+) dan **npm**
- Database **PostgreSQL** (lokal atau proyek **Supabase**)

### Langkah-langkah

1. **Install dependensi**
   ```bash
   npm install
   ```

2. **Siapkan file environment**
   Salin `.env.example` menjadi `.env`, lalu isi konfigurasi yang diperlukan (terutama `DATABASE_URL` untuk koneksi PostgreSQL / Supabase Session pooler):
   ```bash
   cp .env.example .env
   ```
   *(Di Windows PowerShell: `Copy-Item .env.example .env`. Jika password database mengandung karakter khusus seperti `#` atau `@`, pastikan di-URL-encode, misalnya `#` → `%23`.)*

3. **Sinkronkan skema database**
   ```bash
   npx prisma db push
   ```

4. **Isi data awal (seed)**
   ```bash
   npm run seed
   ```

5. **Jalankan server development**
   ```bash
   npm run dev
   ```

6. **Buka aplikasi di browser**
   - Halaman toko: `http://localhost:3000`
   - Login pembeli: `http://localhost:3000/masuk`
   - Panel admin: `http://localhost:3000/admin`

*(Jika server berhenti di kemudian hari, cukup jalankan `npm run dev` saja tanpa perlu mengulang `prisma db push` atau `npm run seed`.)*

### Perintah Tambahan

- `npm run build` — Build aplikasi untuk produksi
- `npm run start` — Menjalankan hasil build produksi
- `npm run lint` — Memeriksa lint
- `npm test` — Menjalankan tes otomatis (Vitest)

## Daftar Variabel `.env`

Daftar nama variabel environment yang digunakan (diambil dari `.env.example`):

- `DATABASE_URL`
- `APP_BASE_URL`
- `AUTH_SECRET`
- `USER_SESSION_SECRET`
- `CRON_SECRET`
- `MIDTRANS_SERVER_KEY`
- `MIDTRANS_CLIENT_KEY`
- `MIDTRANS_IS_PRODUCTION`
- `ADMIN_SEED_EMAIL`
- `ADMIN_SEED_PASSWORD`
- `TZ`
