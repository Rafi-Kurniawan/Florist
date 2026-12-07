# Log Keputusan Teknis & Arsitektur (DECISIONS.md)

Dokumen ini mencatat keputusan teknis yang melengkapi PRD Toko Kado, Buket & Hampers Custom.

## D-T01: Database Server Port & Setup
- **Latar Belakang**: Mesin lokal memiliki PostgreSQL service bawaan di port 5432 dengan kredensial sistem.
- **Keputusan**: Menginisialisasi cluster PostgreSQL lokal terisolasi di folder `./pgdata` yang berjalan di port `5433` dengan database `florist_db` dan user `postgres`.
- **Dampak**: Bebas dari ketergantungan kredensial OS, port aman dan tidak berbenturan, serta sepenuhnya konsisten dengan skema Prisma dan pengujian otomatis.

## D-T02: Tech Stack
- **Framework**: Next.js 14 App Router + TypeScript
- **Styling**: Tailwind CSS dengan skema warna ramah toko bunga/kado (rose/primary)
- **Database & ORM**: PostgreSQL + Prisma ORM
- **Auth Admin**: Cookie sesi HTTP-Only yang ditandatangani HMAC-SHA256 dengan hashing password `bcryptjs`.
- **Payment Provider**: Modul `PaymentProvider` abstrak dengan implementasi `MidtransProvider` (Snap API sandbox dan SHA512 signature verification) serta mock provider untuk pengujian integrasi.
- **Validasi**: Zod schemas untuk seluruh payload API dan kalkulasi.

## D-T03: Testing Suite
- **Vitest** untuk pengujian unit kalkulasi harga (`lib/pricing.ts`), integrasi reservasi stok/kuota (`lib/inventory.ts`), state machine pesanan, verifikasi webhook Midtrans, dan alur penuh End-to-End (`tests/e2e-flow.test.ts`).

## D-T04: Autentikasi & Otorisasi Admin
- Menggunakan cookie HTTP-Only `florist_admin_session` yang ditandatangani HMAC-SHA256 dengan payload terenkripsi base64url dan waktu kedaluwarsa 7 hari.
- Setiap endpoint admin (`/api/admin/*`) memvalidasi sesi secara server-side dan memeriksa keaktifan akun admin di database.

## D-T05: Mekanisme Konkurensi & Idempotensi
- Reservasi kuota tanggal menggunakan atomic raw SQL: `UPDATE delivery_day SET booked_count = booked_count + 1 WHERE date = :date AND is_closed = false AND booked_count < capacity`.
- Pelepasan stok pesanan (`releaseOrderInventory`) bersifat idempoten dengan mencatat kolom `stock_released_at`.
- Webhook pembayaran Midtrans memeriksa keunikan status dan gross amount; jika pesanan sempat kedaluwarsa, webhook mencoba reservasi ulang atau menandai `needs_attention = true` bila kuota telah habis.

## D-T06: Frontend & UX Mobile-First
- Perakit kado (`/rakit`) mengimplementasikan wizard 5-langkah dengan meteran kapasitas visual (`validateUnitCapacity`), sticky bottom price bar, dan pratinjau kartu ucapan.
- Keranjang (`/keranjang`) dan Checkout (`/checkout`) terintegrasi dengan Snap Midtrans script dan fallback redirect otomatis.
- Halaman Pelacakan (`/lacak`) memungkinkan pembeli memeriksa progres pesanan hanya dengan kode pesanan dan 4 digit terakhir nomor WhatsApp pembeli tanpa registrasi akun.

## D-T07: Upgrade Interactive Visual Bouquet Canvas (Drag-and-Drop & Touch-Placement)
- **Latar Belakang**: Permintaan pengguna untuk memungkinkan pembeli mendesain model kado secara visual langsung di atas kanvas buket/wadah.
- **Implementasi**: Komponen `VisualBouquetCanvas.tsx` yang mendukung:
  1. Drag & drop HTML5 dari baki komponen ke kanvas buket.
  2. Tap/klik tombol "+ Pasang" untuk kemudahan layar sentuh ponsel.
  3. Menggeser (reposition) bebas di dalam area buket dengan mouse/sentuhan jari.
  4. Memutar sudut (rotation) dan menghapus bahan langsung dari kanvas.
  5. Fitur "Rapikan Otomatis" untuk menata posisi bahan melengkung estetik seperti buket asli.
  6. Terintegrasi penuh dan real-time dengan kalkulator harga IDR dan meteran kapasitas unit (`validateUnitCapacity`).
