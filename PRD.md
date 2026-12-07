# PRD — Toko Kado, Buket & Hampers Custom

| | |
|---|---|
| **Versi** | 1.1 (Final, siap dibangun) |
| **Status** | Disetujui sebagai dasar pembangunan MVP; nilai bisnis bertanda **[CONTOH]** wajib diganti pemilik toko sebelum peluncuran |
| **Pesan utama** | "Rakit sendiri, harga jelas, tiba tepat waktu." |
| **Bahasa antarmuka** | Indonesia · Mata uang IDR · Zona waktu Asia/Jakarta (WIB) |

---

## 0. Cara memakai dokumen ini (untuk developer / AI coding agent)

1. Dokumen ini adalah **sumber kebenaran tunggal**. Jika ada yang tidak tertulis, pilih opsi paling sederhana yang konsisten dengan dokumen ini, lalu catat di `DECISIONS.md`.
2. **Jangan mengarang nilai bisnis** (harga, kapasitas, wilayah). Pakai data seed di Bagian 19 dan semuanya harus bisa diubah lewat panel admin.
3. **Server adalah otoritas** untuk harga, stok, dan kuota. Browser hanya menampilkan.
4. Uang disimpan sebagai **integer rupiah** (tanpa desimal, tanpa float).
5. Identifier kode dalam bahasa Inggris; teks yang dilihat pengguna dalam bahasa Indonesia.
6. Bangun mengikuti urutan milestone di Bagian 21. Setiap milestone harus lulus kriteria "Selesai bila" sebelum lanjut.
7. Logika harga, stok/kuota, dan webhook pembayaran **wajib punya tes otomatis** (Bagian 20).

---

## 1. Ringkasan Produk

Toko online untuk buket, hampers, dan kado custom. Pembeli dapat:

- memilih **produk siap beli**, atau **merakit kado sendiri** lewat alur terpandu;
- melihat harga berubah otomatis sesuai pilihan;
- menulis kartu ucapan;
- memilih tanggal kirim yang masih punya kapasitas;
- membayar online.

Admin menerima rincian pesanan terstruktur (komposisi, kartu, penerima, alamat, jadwal) untuk menyiapkan dan mengirim hadiah.

**Visi:** pemesanan kado personal terasa mudah, jelas, dan meyakinkan tanpa percakapan panjang untuk menanyakan kombinasi isi dan harga.

**Pasar awal:** pembeli hadiah wisuda, ulang tahun, dan hampers acara. Wilayah layanan ditentukan lewat Zona Pengiriman (Bagian 4, D-05).

## 2. Masalah, Tujuan, dan Batasan

### Masalah
- Pembeli sulit memilih hadiah yang cocok dengan acara dan bujet.
- Pesanan custom lewat chat butuh banyak tanya-jawab dan rawan salah catat.
- Harga akhir dan ketersediaan tanggal kirim tidak pasti sejak awal.

### Tujuan MVP
- Membantu pembeli menemukan hadiah lewat kategori acara, rentang bujet, dan katalog siap beli.
- Memungkinkan pemilihan jenis/ukuran, isi, dan kartu ucapan dalam satu alur.
- Menampilkan perincian harga otomatis dan hanya menawarkan tanggal yang masih tersedia.
- Mengirim pesanan lengkap dan terstruktur ke admin.

### Bukan sasaran MVP
- Aplikasi kurir atau pelacakan GPS.
- Menjamin hasil rangkaian identik dengan gambar pratinjau.
- Poin, referral, voucher kode, pengingat hari penting, galeri/ulasan, blog, kampanye iklan.
- Perakit drag-and-drop bebas atau 3D.
- Akun pembeli (login/registrasi pembeli).

## 3. Pengguna dan Peran

| Peran | Kebutuhan |
|---|---|
| **Pembeli** (tamu, tanpa akun) | Mencari hadiah berdasarkan acara/bujet/tanggal, merakit kado, menulis pesan, membayar, memeriksa status pesanan. |
| **Admin / penjual** | Mengelola produk, komponen, harga, stok, kuota tanggal, zona ongkir; meninjau pesanan; memperbarui status; membuat pesanan manual. |
| **Penerima & kurir** | Bukan pengguna situs. Pengiriman dilakukan toko/kurir pilihan toko di luar sistem. |

## 4. Keputusan dan Asumsi Default

Seluruh poin di bawah **sudah diputuskan** untuk MVP. Nilai angka dapat diubah lewat halaman Pengaturan admin tanpa mengubah kode.

| ID | Topik | Keputusan |
|---|---|---|
| D-01 | Akun pembeli | **Checkout tamu**. Setiap pesanan punya `code` (mis. `KD-261124-A7K2`) dan `access_token` acak panjang. Status dapat dilihat lewat tautan `/pesanan/{code}?t={token}` atau halaman `/lacak` (kode + 4 digit terakhir HP pembeli). |
| D-02 | Reservasi stok & slot | Ditahan **saat pesanan dibuat** (status menunggu bayar). **TTL 60 menit** (`reservation_ttl_minutes`). Jika kedaluwarsa, stok dan slot dilepas otomatis. |
| D-03 | Pembayaran | **Midtrans Snap** (mode sandbox dulu). Dibungkus antarmuka `PaymentProvider` agar mudah diganti (Xendit, dll.). Metode mengikuti yang diaktifkan di akun Midtrans pemilik. |
| D-04 | Notifikasi | MVP: halaman konfirmasi + tautan status + email transaksional **opsional** (jika email diisi dan penyedia email dikonfigurasi). WhatsApp: **tombol "Hubungi admin" via tautan `wa.me`** dengan pesan terisi kode pesanan. Integrasi WhatsApp API ditunda ke Tahap 2. |
| D-05 | Ongkir | **Tarif per Zona Pengiriman** yang diisi admin (nama zona, tarif, aktif). Pembeli memilih zona saat checkout. Tidak ada integrasi kurir. |
| D-06 | Kapasitas & jadwal | Kuota **per tanggal** dalam jumlah pesanan. Default `default_daily_capacity` = **10 [CONTOH]**. Pesanan minimal **H+1** (`lead_time_days` = 1). Admin dapat menutup tanggal atau mengubah kuota per tanggal. Opsi jam kirim: **fitur-flag `enable_time_window` = nonaktif** di MVP. |
| D-07 | Pratinjau perakit | **Tingkat 1**: ringkasan teks + foto representatif + meteran kapasitas. Tanpa gambar berlapis di MVP. |
| D-08 | Harga & pajak | Harga yang ditampilkan adalah **harga final**. IDR integer. Tidak ada kalkulasi pajak terpisah di MVP. |
| D-09 | Substitusi | Sistem **tidak pernah mengganti isi secara diam-diam**. Jika komponen habis saat merakit/checkout, pembeli diminta mengganti atau menghapus. Jika masalah muncul **setelah dibayar**, admin menghubungi pembeli untuk ganti/refund manual. |
| D-10 | Pembatalan & refund | Pembeli **tidak** membatalkan sendiri setelah bayar; hubungi admin. Admin dapat membatalkan pesanan dan menandai `REFUNDED` (refund dilakukan manual lewat dashboard Midtrans). Pesanan belum bayar dibatalkan otomatis saat TTL habis. |
| D-11 | Kartu ucapan | Teks polos, maksimal **200 karakter** (`card_max_chars`), gratis. Opsional (boleh kosong). |
| D-12 | Retensi data | Data pribadi penerima/pembeli **dianonimkan 12 bulan** setelah pesanan selesai (`pii_retention_months` = 12). Sesuaikan dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi dan konsultasikan dengan penasihat hukum. |
| D-13 | Admin | Login email + password (hash bcrypt/argon2). Satu peran `ADMIN` aktif; kolom `role` disiapkan untuk `STAFF` di masa depan. Sesi memakai cookie `httpOnly`. |
| D-14 | Batas isi buket | Setiap **Varian** punya `min_units` dan `capacity_units`. Setiap **Komponen** memakai `unit_size` unit. Total unit terpakai harus berada di antara `min_units` dan `capacity_units`. |
| D-15 | Keranjang | Mendukung **banyak item** (produk siap beli dengan qty, dan rakitan custom dengan qty 1 per rakitan) dalam satu pesanan, **satu penerima, satu alamat, satu tanggal**. |
| D-16 | Pesanan manual | Admin dapat membuat pesanan manual (mis. dari chat) dan mengisi diskon manual. Pesanan manual melewati pembayaran Midtrans (ditandai dibayar manual). |
| D-17 | Diskon | MVP **tanpa kode voucher**. Kolom `discount` ada di pesanan, hanya dapat diisi admin pada pesanan manual. |

## 5. Alur Utama Pembeli

1. Menjelajah katalog menurut acara dan rentang bujet, atau memilih produk siap beli.
2. Memulai perakit kado → memilih jenis dan ukuran → memilih isi → memilih tambahan.
3. Menulis kartu ucapan, meninjau ringkasan dan harga.
4. Menambahkan ke keranjang.
5. Checkout: data pembeli, data penerima, alamat, zona, tanggal kirim.
6. Memeriksa total akhir (rincian harga + ongkir), menyetujui ringkasan, membayar.
7. Menerima konfirmasi, kode pesanan, dan tautan status.
8. Admin menyiapkan kado, memperbarui status hingga selesai.

Alur pendamping: pembeli dapat langsung menambahkan produk siap beli ke keranjang tanpa perakit.

## 6. Cakupan

### MVP (wajib)
- Katalog produk siap beli (foto, deskripsi, harga, kategori acara, ketersediaan) + filter acara dan bujet.
- Perakit kado (Tingkat 1) untuk jenis yang diaktifkan toko.
- Pilihan ukuran, isi, kuantitas, tambahan berbayar, kartu ucapan.
- Harga otomatis, ongkir per zona.
- Pemilihan tanggal dengan pemeriksaan kuota.
- Keranjang, checkout tamu, pembayaran online, konfirmasi, halaman status.
- Panel admin: produk, varian, komponen, stok, zona, kuota tanggal, pesanan, status, pesanan manual, pengaturan.
- Halaman kebijakan (privasi, pengembalian/pembatalan, pengiriman, syarat) dan bantuan.
- Analytics event dasar (Bagian 18).

### Tahap berikutnya (bukan syarat peluncuran)
- Ulasan & foto pembeli, voucher, referral, poin, pengingat acara.
- Blog/SEO lanjutan, galeri, kampanye, giveaway.
- Pesanan korporat/partai besar, integrasi kurir/pelacakan.
- Notifikasi WhatsApp via API, pratinjau gambar berlapis (Tingkat 2).

## 7. Kebutuhan Fungsional

Prioritas: **P1** = wajib MVP, **P2** = setelah MVP.

| ID | Pri | Kebutuhan |
|---|---|---|
| FR-01 | P1 | **Katalog & filter.** Menampilkan produk siap beli (foto, nama, harga, deskripsi, acara, ketersediaan). Filter acara dan rentang bujet yang dikonfigurasi admin. |
| FR-02 | P1 | **Mulai perakitan.** Dari katalog/beranda, pembeli memilih produk siap beli atau masuk ke perakit. |
| FR-03 | P1 | **Jenis & ukuran.** Perakit menampilkan jenis (BoxType) dan varian/ukuran aktif beserta harga dasar dan kapasitas. |
| FR-04 | P1 | **Isi & tambahan.** Tambah/kurangi komponen dan tambahan. Harga, stok, batas jumlah mengikuti data aktif. Komponen habis tidak dapat dipilih. |
| FR-05 | P1 | **Ringkasan rakitan.** Menampilkan jenis, ukuran, isi, jumlah, tambahan, kartu. Menampilkan catatan bahwa hasil akhir dapat berbeda dari ilustrasi. |
| FR-06 | P1 | **Kartu ucapan.** Input pesan dengan penghitung karakter, batas `card_max_chars`, ditinjau sebelum checkout. |
| FR-07 | P1 | **Harga transparan.** Total diperbarui saat pilihan berubah. Rincian: harga dasar, isi, tambahan, ongkir, diskon, total. Tidak ada biaya yang muncul setelah halaman pembayaran. |
| FR-08 | P1 | **Jadwal & kapasitas.** Hanya tanggal terbuka yang dapat dipilih. Tanggal penuh/tutup/di bawah lead time ditandai tidak tersedia. Sistem menolak pesanan melebihi kapasitas. |
| FR-09 | P1 | **Data checkout.** Pembeli (nama, HP wajib; email opsional), penerima (nama, HP), alamat lengkap, zona, catatan kirim opsional. Kolom wajib ditandai. |
| FR-10 | P1 | **Pembayaran.** Status pembayaran: menunggu, berhasil, gagal, kedaluwarsa, refund. Pesanan dianggap terbayar hanya setelah notifikasi pembayaran terverifikasi server. |
| FR-11 | P1 | **Pesanan untuk admin.** Satu tampilan memuat item/rakitan, jumlah, kartu, harga, kontak, penerima, alamat, jadwal, status pembayaran, riwayat status. Pesan kartu dan alamat mudah disalin. |
| FR-12 | P1 | **Stok & ketersediaan.** Admin memperbarui stok produk dan komponen. Sistem mencegah pemesanan melebihi stok dan memotong stok sesuai D-02. |
| FR-13 | P1 | **Status pesanan.** Admin mengubah status pemenuhan sesuai state machine (Bagian 11). Pembeli melihat status lewat tautan/kode. |
| FR-14 | P1 | **Notifikasi dasar.** Halaman konfirmasi + email opsional + tombol WhatsApp admin (D-04). |
| FR-15 | P1 | **Keranjang.** Banyak item, ubah qty, hapus, edit rakitan. Disimpan di browser; divalidasi ulang server saat checkout. |
| FR-16 | P1 | **Pesanan manual admin.** Admin membuat pesanan dari awal (item, penerima, jadwal, ongkir, diskon), dengan aturan stok/kuota yang sama. |
| FR-17 | P1 | **Pembatalan admin & kasus perhatian.** Admin dapat membatalkan pesanan (melepas stok/slot) dan melihat daftar pesanan bertanda "butuh perhatian" (Bagian 12). |
| FR-18 | P1 | **Analytics.** Event dasar tercatat (Bagian 18). |
| FR-19 | P1 | **Pengaturan & konten statis.** Admin mengubah pengaturan toko (Bagian 13, tabel `Setting`). Halaman kebijakan dapat diedit (Markdown) atau minimal berupa file konten. |
| FR-20 | P2 | Ulasan, voucher, referral, promosi, WhatsApp API, pratinjau gambar berlapis. |

## 8. Spesifikasi Perakit Kado (Tingkat 1)

**Langkah (wizard, mobile-first, progress terlihat):**

1. **Jenis & ukuran** — pilih BoxType (mis. Buket, Kotak Kado, Hampers) lalu Varian (S/M/L). Tampilkan harga dasar dan kapasitas unit.
2. **Isi** — daftar komponen `kind = ISI` per kategori (bunga, cokelat, boneka, dll.) dengan stepper jumlah. Tampilkan **meteran kapasitas** (`terpakai / kapasitas`). Komponen habis: tampil abu-abu "Habis", tidak bisa dipilih.
3. **Tambahan** — komponen `kind = TAMBAHAN` (mis. balon, pita premium). Tidak memakai unit kapasitas (`unit_size = 0`) kecuali ditentukan.
4. **Kartu ucapan** — textarea dengan penghitung karakter dan pratinjau kartu.
5. **Ringkasan** — daftar pilihan, rincian harga, catatan "hasil akhir dapat berbeda dari ilustrasi", tombol **Tambah ke keranjang**.

**Aturan:**
- `min_units ≤ Σ(qty × unit_size) ≤ capacity_units`. Tombol lanjut nonaktif dan pesan jelas jika di luar batas.
- Setiap komponen punya `max_qty_per_item` (opsional) dan `stock` (null = tak terbatas, hanya untuk TAMBAHAN).
- Bilah harga **selalu terlihat** (sticky) dan diperbarui setiap perubahan; nilai tampilan berasal dari endpoint `POST /api/pricing/quote` (atau fungsi bersama yang identik dengan server).
- Status rakitan dipertahankan saat pembeli kembali ke langkah sebelumnya atau membuka ulang dari keranjang.
- Jika stok berubah saat merakit: tampilkan pesan, tandai komponen bermasalah, minta pembeli mengganti/menghapus. **Tidak ada penggantian otomatis.**

## 9. Aturan Harga

```
line_total(custom)  = variant.base_price
                    + Σ (component.price × qty)          // ISI
                    + Σ (addon.price × qty)              // TAMBAHAN
line_total(ready)   = product.price × qty

subtotal = Σ line_total
shipping_fee = zone.fee
discount = order.discount            // default 0; hanya admin pada pesanan manual
total = subtotal + shipping_fee − discount        // tidak boleh < 0
```

- Semua nilai integer IDR.
- Server menghitung ulang harga dari database saat **quote** dan saat **membuat pesanan**; harga dari klien diabaikan.
- Saat pesanan dibuat, simpan **snapshot** nama, harga satuan, qty, dan total tiap baris. Perubahan harga setelahnya tidak memengaruhi pesanan lama.
- Rincian yang ditampilkan sebelum bayar harus sama persis dengan `total` yang dikirim ke penyedia pembayaran.

## 10. Stok, Kuota, dan Konkurensi

**Pembuatan pesanan = satu transaksi database** yang melakukan, berurutan:

1. Validasi input dan hitung ulang harga.
2. Reservasi kuota tanggal:
   ```sql
   UPDATE delivery_day
      SET booked_count = booked_count + 1
    WHERE date = :date AND is_closed = false AND booked_count < capacity;
   -- harus mengubah tepat 1 baris, jika tidak → tanggal penuh/tutup
   ```
   (Baris `delivery_day` dibuat on-demand dari `default_daily_capacity` bila belum ada.)
3. Reservasi stok setiap komponen/produk:
   ```sql
   UPDATE component SET stock = stock - :qty
    WHERE id = :id AND stock >= :qty;     -- cek rows affected
   ```
4. Buat `Order`, `OrderItem`, `OrderItemComponent`, catat `StockMovement`.
5. Jika langkah mana pun gagal → **rollback seluruhnya** dan kembalikan daftar masalah per item/tanggal ke klien (tidak ada pesanan setengah jadi).

**Pelepasan (release):** saat pesanan `EXPIRED`, `FAILED` final, atau `CANCELLED`, kembalikan stok dan kurangi `booked_count`. Pelepasan **idempoten** (gunakan `stock_released_at`; jangan lepas dua kali).

**Kedaluwarsa otomatis:** endpoint cron `/api/cron/expire-orders` (dilindungi secret) dijalankan tiap 5 menit, dan pemeriksaan "lazy expiry" saat pesanan dibaca. Pesanan `WAITING_PAYMENT` dengan `expires_at < now` → `EXPIRED` + release.

**Lead time & zona waktu:** tanggal terawal = hari ini (WIB) + `lead_time_days`. Semua perhitungan tanggal memakai Asia/Jakarta.

## 11. Status Pesanan (State Machine)

Dua dimensi status dipisah.

**`payment_status`**

```
PENDING ──► PAID ──► REFUNDED (manual admin)
   ├──────► FAILED
   └──────► EXPIRED
```

**`fulfillment_status`**

```
WAITING_PAYMENT ──(PAID)──► NEW ──► PREPARING ──► SHIPPED ──► DONE
        │                    └───────────┴────────────┴─────► CANCELLED (admin)
        └──(EXPIRED / FAILED final)──► CANCELLED
```

| Status internal | Label untuk pembeli |
|---|---|
| WAITING_PAYMENT | Menunggu pembayaran |
| NEW | Pembayaran diterima |
| PREPARING | Sedang dirangkai |
| SHIPPED | Dalam pengiriman |
| DONE | Selesai |
| CANCELLED | Dibatalkan |

- Hanya transisi di atas yang valid; transisi lain ditolak server.
- Setiap perubahan dicatat di `OrderStatusHistory` (status lama, baru, pelaku, waktu, catatan).
- Mundur status (mis. DONE → SHIPPED) tidak diizinkan di MVP.

## 12. Pembayaran dan Webhook

**Alur:** `POST /api/orders` membuat pesanan → membuat transaksi Snap Midtrans dengan `order_id = order.code` dan `gross_amount = order.total` → klien menampilkan Snap → hasil final ditentukan oleh **notifikasi server** (webhook), bukan oleh callback di browser.

**Webhook `POST /api/payments/midtrans/notify`:**
1. Verifikasi `signature_key` = `SHA512(order_id + status_code + gross_amount + ServerKey)`. Tolak jika tidak cocok.
2. Cocokkan `gross_amount` dengan `order.total`.
3. Disarankan verifikasi tambahan lewat Get Status API sebelum menandai berhasil.
4. Petakan status: `settlement`/`capture` (diterima) → `PAID`; `pending` → tetap `PENDING`; `deny`/`cancel` → `FAILED`; `expire` → `EXPIRED`.
5. **Idempoten:** notifikasi berulang untuk status yang sama tidak mengubah apa pun dan tidak menggandakan efek samping. Simpan `raw_payload` di tabel `Payment`.
6. Selalu balas HTTP 200 setelah diproses.

**Kasus pembayaran masuk setelah pesanan kedaluwarsa dan stok/slot sudah dilepas:**
- Coba reservasi ulang stok/slot dalam satu transaksi.
- Jika berhasil → tandai `PAID` normal.
- Jika gagal → tandai `PAID` dengan `needs_attention = true` dan `attention_reason` (mis. "slot penuh setelah kedaluwarsa"). Admin menghubungi pembeli untuk ubah jadwal atau refund manual.

**Kegagalan pembayaran** tidak pernah menampilkan pesanan sebagai dibayar. Pembeli melihat pesan tindakan berikutnya ("coba bayar lagi sebelum {expires_at}" atau "buat pesanan baru").

**Keamanan:** data kartu/rekening tidak pernah menyentuh server atau database toko.

## 13. Model Data

Gunakan ORM dengan migrasi. Semua tabel punya `id`, `created_at`, `updated_at`. Uang = integer.

| Entitas | Kolom utama |
|---|---|
| **AdminUser** | email (unik), password_hash, role (`ADMIN`), is_active |
| **Occasion** | name, slug, sort_order, is_active |
| **BudgetRange** | label, min_price, max_price (null = tak terbatas), sort_order, is_active |
| **Product** (siap beli) | name, slug, description, price, stock, is_active, images (list URL) |
| **ProductOccasion** | product_id, occasion_id (many-to-many) |
| **BoxType** | name, slug, description, image, is_active |
| **Variant** | box_type_id, name (S/M/L), base_price, min_units, capacity_units, is_active |
| **ComponentCategory** | name, sort_order |
| **Component** | category_id, name, kind (`ISI`/`TAMBAHAN`), price, unit_size, stock (null = tak terbatas), max_qty_per_item, image, is_active |
| **DeliveryZone** | name, fee, is_active |
| **DeliveryDay** | date (unik), capacity, booked_count, is_closed, note |
| **Order** | code (unik), access_token, source (`WEB`/`MANUAL`), payment_status, fulfillment_status, buyer_name, buyer_phone, buyer_email?, recipient_name, recipient_phone, address_line, zone_id, delivery_notes?, delivery_date, delivery_window?, card_message?, subtotal, shipping_fee, discount, total, expires_at, paid_at?, stock_released_at?, needs_attention, attention_reason? |
| **OrderItem** | order_id, type (`READY`/`CUSTOM`), product_id?, variant_id?, name_snapshot, unit_price_snapshot, qty, line_total |
| **OrderItemComponent** | order_item_id, component_id, name_snapshot, kind, unit_price_snapshot, qty, line_total |
| **Payment** | order_id, provider, provider_ref, method?, amount, status, raw_payload (JSON), settled_at? |
| **OrderStatusHistory** | order_id, field (`payment`/`fulfillment`), from_status, to_status, actor, note |
| **StockMovement** | entity_type (`PRODUCT`/`COMPONENT`), entity_id, delta, reason, order_id? |
| **Setting** | key (unik), value (JSON/teks) |
| **AnalyticsEvent** | name, props (JSON), session_id, created_at |

**Kunci `Setting` awal:** `store_name`, `admin_whatsapp`, `support_hours`, `lead_time_days` (1), `default_daily_capacity` (10), `reservation_ttl_minutes` (60), `card_max_chars` (200), `enable_time_window` (false), `pii_retention_months` (12).

**Indeks penting:** `Order.code`, `Order.(payment_status, expires_at)`, `Order.delivery_date`, `Payment.provider_ref`, `DeliveryDay.date`.

## 14. Halaman dan Endpoint

### Halaman pembeli
| Rute | Fungsi |
|---|---|
| `/` | Beranda: pesan utama, pintasan acara, produk unggulan, tombol "Rakit kadomu" |
| `/katalog` | Daftar produk + filter `?acara=&bujet=` |
| `/produk/[slug]` | Detail produk siap beli |
| `/rakit` | Wizard perakit (Bagian 8) |
| `/keranjang` | Daftar item, ubah qty, edit rakitan |
| `/checkout` | Data, zona, tanggal, ringkasan akhir, tombol bayar |
| `/pesanan/[code]?t=token` | Status pesanan |
| `/lacak` | Cari pesanan (kode + 4 digit akhir HP) |
| `/kebijakan/privasi`, `/pengembalian`, `/pengiriman`, `/syarat` | Halaman kebijakan |
| `/bantuan` | Kontak layanan + tautan WhatsApp |

### Halaman admin (`/admin/*`, wajib login)
`/admin/login` · `/admin` (dashboard: pesanan hari ini, butuh perhatian, kuota terdekat) · `/admin/pesanan` · `/admin/pesanan/[id]` · `/admin/pesanan/baru` · `/admin/produk` · `/admin/varian` · `/admin/komponen` · `/admin/kuota` (kalender) · `/admin/zona` · `/admin/pengaturan`

### Endpoint utama
| Metode & rute | Fungsi |
|---|---|
| `GET /api/catalog` | Produk, acara, rentang bujet, jenis/varian, komponen aktif |
| `GET /api/delivery-days?month=YYYY-MM` | Ketersediaan tanggal |
| `POST /api/pricing/quote` | Hitung & validasi (stok, batas unit, kartu) tanpa menyimpan |
| `POST /api/orders` | Buat pesanan (transaksi Bagian 10) + transaksi pembayaran |
| `POST /api/payments/midtrans/notify` | Webhook pembayaran |
| `GET /api/orders/[code]` | Status pesanan (butuh token atau 4 digit HP) |
| `POST /api/cron/expire-orders` | Kedaluwarsa otomatis (dilindungi secret) |
| `/api/admin/*` | CRUD admin + ubah status + pesanan manual (wajib sesi admin) |

Semua input divalidasi dengan skema (mis. Zod). Admin API harus memeriksa sesi di server, bukan hanya menyembunyikan menu.

## 15. Aturan Bisnis dan Kasus Khusus

- Harga yang ditampilkan sebelum bayar harus mencerminkan pilihan terakhir, zona ongkir, dan diskon yang berlaku.
- Stok dan kuota **diperiksa ulang** saat checkout dalam transaksi pembuatan pesanan.
- Jika stok berubah saat merakit atau di keranjang: beri tahu, minta ganti/hapus; tidak ada penggantian otomatis.
- Jika tanggal penuh sebelum pesanan dibuat: minta pilih tanggal lain; tidak ada pesanan terbentuk.
- Kegagalan pembayaran tidak menampilkan status dibayar; slot/stok dilepas sesuai D-02.
- Pesan kartu dan alamat ditampilkan pada pesanan admin dalam bentuk yang mudah disalin.
- Foto/pratinjau bersifat representatif; kebijakan substitusi dan perbedaan tampilan tertulis jelas sebelum checkout dan di halaman kebijakan.
- Admin dapat mengedit alamat/jadwal pesanan sebelum status `SHIPPED`. Perubahan tanggal harus memindahkan kuota secara atomik (lepas tanggal lama, ambil tanggal baru; gagal jika penuh).
- Pesanan manual mengikuti aturan stok/kuota yang sama.
- Pembeli yang menutup halaman pembayaran dapat membuka tautan status untuk melanjutkan pembayaran selama belum kedaluwarsa.

## 16. Kebutuhan Nonfungsional

- **Mobile-first:** perakit dan checkout nyaman di layar ponsel (≥ 360 px) tanpa kehilangan pilihan, harga, atau tombol utama; tetap berfungsi di desktop.
- **Aksesibilitas:** label input jelas, navigasi keyboard, kontras memadai (target WCAG 2.1 AA), pesan galat dekat kolom terkait, status tidak hanya mengandalkan warna.
- **Keandalan:** pemeriksaan stok/kuota/total di server sebelum pesanan dikonfirmasi; webhook idempoten; cadangan basis data harian.
- **Performa:** gambar dioptimalkan (ukuran responsif, lazy-load); target LCP halaman katalog ≤ 2,5 detik pada koneksi seluler umum.
- **Keamanan:** HTTPS; password di-hash; cookie admin `httpOnly` + `secure` + `sameSite`; rate limit pada `/api/orders`, `/lacak`, dan login admin; rahasia hanya di environment variable; tidak menyimpan data kartu.
- **Privasi:** kumpulkan data seperlunya; akses admin dibatasi; anonimkan sesuai D-12; log tidak memuat data pribadi berlebih.
- **SEO dasar:** `<title>`, meta description, dan Open Graph (gambar + judul) untuk beranda, katalog, dan detail produk agar tautan rapi saat dibagikan di WhatsApp/media sosial.
- **Observabilitas:** pencatatan error (mis. Sentry atau setara) dan log webhook pembayaran.

## 17. Arsitektur dan Tech Stack (default, boleh diganti jika konsisten)

| Lapisan | Pilihan |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS (komponen sederhana, mobile-first) |
| Basis data | PostgreSQL (lokal via Docker Compose) |
| ORM | Prisma (migrasi + seed) |
| Validasi | Zod |
| Auth admin | Auth.js (Credentials) atau sesi cookie sendiri dengan hash password |
| Pembayaran | Midtrans Snap (sandbox) di balik antarmuka `PaymentProvider` |
| Penyimpanan gambar | Lokal `/public/uploads` untuk dev; adapter objek-storage (Cloudinary/S3) untuk produksi |
| Pengujian | Vitest (unit/integrasi), Playwright (end-to-end) |
| Hosting (saran) | Vercel + PostgreSQL terkelola (Neon/Supabase) atau VPS dengan Docker |

**Struktur folder (saran):**
```
/app            # rute halaman & API (App Router)
/components     # komponen UI
/lib
  pricing.ts    # fungsi harga murni (dipakai klien & server)
  inventory.ts  # reservasi/pelepasan stok & kuota (transaksi)
  orders.ts     # pembuatan pesanan, state machine
  payments/     # PaymentProvider + midtrans.ts
  analytics.ts  # track(event, props)
/prisma         # schema.prisma, migrations, seed.ts
/tests          # unit, integrasi, e2e
DECISIONS.md    # keputusan tambahan selama pembangunan
```

**Environment variables:**
```
DATABASE_URL=
APP_BASE_URL=
AUTH_SECRET=
CRON_SECRET=
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false
ADMIN_SEED_EMAIL=
ADMIN_SEED_PASSWORD=
TZ=Asia/Jakarta
```

## 18. Analytics (Event Minimal)

`view_catalog`, `use_filter` {acara, bujet}, `view_product` {id}, `start_builder`, `builder_step` {step}, `complete_builder` {variant, total}, `add_to_cart` {type}, `begin_checkout`, `select_delivery_date`, `payment_started`, `payment_success`, `payment_failed`, `order_expired`, `stock_conflict`.

Implementasikan `track(name, props)` yang menulis ke `AnalyticsEvent` (tanpa data pribadi). Pengunjung dibedakan dengan `session_id` acak anonim.

**Metrik turunan (dashboard sederhana atau query):** rasio mulai→selesai perakit, selesai→checkout, checkout→bayar berhasil; produk/komponen paling sering dipilih; jumlah pembatalan, kegagalan bayar, dan pesanan "butuh perhatian".

## 19. Data Awal (Seed) — semua **[CONTOH]**, ganti dengan data asli toko

- **Acara:** Wisuda, Ulang Tahun, Hampers Acara.
- **Rentang bujet:** < Rp100.000 · Rp100.000–250.000 · Rp250.000–500.000 · > Rp500.000.
- **Jenis & varian:** Buket (S: dasar Rp75.000, 3–5 unit · M: Rp125.000, 5–10 unit · L: Rp200.000, 8–15 unit); Kotak Kado (S/M); Hampers (M/L).
- **Komponen ISI:** Mawar merah Rp8.000 (1 unit), Mawar pink Rp8.000 (1), Baby's breath Rp5.000 (1), Cokelat batang Rp15.000 (1), Boneka mini Rp25.000 (2), Snack box mini Rp30.000 (2). Stok awal 50–100 tiap item.
- **Komponen TAMBAHAN:** Balon Rp10.000, Pita premium Rp7.000 (stok tak terbatas, 0 unit).
- **Zona pengiriman:** Zona A Rp10.000 · Zona B Rp20.000 · Zona C Rp35.000.
- **Produk siap beli:** 8–10 produk contoh dengan gambar placeholder, tersebar di tiga acara dan keempat rentang bujet.
- **Pengaturan:** sesuai Bagian 13. **Akun admin:** dari `ADMIN_SEED_EMAIL`/`ADMIN_SEED_PASSWORD`.

## 20. Kriteria Penerimaan dan Rencana Pengujian

### Kriteria penerimaan MVP
1. Memilih acara dan bujet → katalog hanya menampilkan produk yang cocok.
2. Menambah/menghapus isi → rincian dan total berubah sesuai harga komponen terkonfigurasi.
3. Membuka ulang rakitan dari keranjang → semua pilihan dan pesan kartu tetap utuh.
4. Komponen ditandai habis → tidak dapat dipilih untuk pesanan baru.
5. Tanggal penuh, ditutup admin, atau di bawah lead time → tidak dapat dipilih maupun dipesan.
6. Ongkir/diskon memengaruhi total → nilai akhir dan penyebabnya tampil sebelum bayar.
7. Total di ringkasan = jumlah yang dikirim ke penyedia pembayaran.
8. Pembayaran gagal → status tidak menjadi dibayar; pembeli melihat tindakan berikutnya.
9. Pembayaran berhasil → admin melihat komposisi, kartu, alamat, jadwal, status pembayaran.
10. Admin mengubah status → pembeli melihat status terbaru di halaman/tautan pesanan.
11. Stok/kuota tidak tersedia pada pemeriksaan akhir → checkout berhenti dengan pesan jelas, tanpa pesanan terbentuk.
12. Perakit dan checkout dapat dipakai penuh di ponsel.
13. Pesanan belum bayar melewati TTL → otomatis `EXPIRED` dan stok/slot kembali.
14. Admin membuat pesanan manual → stok/kuota ikut terpotong.

### Tes otomatis wajib
- **Unit (harga):** kombinasi varian/isi/tambahan/ongkir/diskon; total tidak negatif; konsistensi klien–server.
- **Integrasi (konkurensi):** dua permintaan bersamaan memesan slot terakhir → hanya satu berhasil. Dua permintaan memesan stok terakhir → hanya satu berhasil.
- **Integrasi (webhook):** signature salah ditolak; notifikasi ganda tidak menggandakan efek; `gross_amount` tidak cocok ditolak; bayar setelah kedaluwarsa → `needs_attention` bila slot habis.
- **Integrasi (release):** expire/cancel mengembalikan stok dan slot tepat satu kali.
- **State machine:** transisi tidak valid ditolak.
- **E2E (Playwright):** alur penuh katalog → perakit → keranjang → checkout → bayar sandbox → status → admin ubah status; juga alur produk siap beli dan viewport ponsel.

## 21. Urutan Pembangunan (Milestone)

| # | Milestone | Selesai bila |
|---|---|---|
| M0 | Setup proyek, Docker Postgres, lint, struktur folder, env | Aplikasi berjalan lokal, migrasi kosong sukses |
| M1 | Skema data + seed + login admin | `npm run seed` mengisi data Bagian 19; admin bisa login |
| M2 | CRUD admin: produk, varian, komponen, stok, zona, kuota, pengaturan | Semua data dapat diubah dari panel |
| M3 | Katalog publik + filter acara/bujet + detail produk | Kriteria 1 lulus |
| M4 | Perakit + `lib/pricing.ts` + endpoint quote + keranjang | Kriteria 2, 3, 4 lulus; tes unit harga lulus |
| M5 | Checkout + `lib/inventory.ts` + kuota tanggal + pembuatan pesanan transaksional | Kriteria 5, 6, 11 lulus; tes konkurensi lulus |
| M6 | Integrasi Midtrans + webhook + kedaluwarsa otomatis | Kriteria 7, 8, 9, 13 lulus; tes webhook lulus |
| M7 | Halaman status/lacak + manajemen pesanan admin + status + pesanan manual + pembatalan | Kriteria 10, 14 lulus |
| M8 | Polesan: aksesibilitas, mobile, SEO dasar, halaman kebijakan, analytics, rate limit, error monitoring | Kriteria 12 lulus; audit aksesibilitas dasar |
| M9 | UAT end-to-end dengan data asli, sandbox → produksi | Daftar "Siap Diluncurkan" (Bagian 23) terpenuhi |

## 22. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| Stok bunga segar cepat berubah | Stok mudah diubah admin; cek ulang saat checkout; tanpa substitusi otomatis (D-09). |
| Hasil akhir berbeda dari pratinjau | Foto representatif, catatan perbedaan di perakit/checkout/kebijakan, alur konfirmasi admin. |
| Lonjakan musiman (wisuda, hari raya) | Kuota per tanggal, tanggal tutup, lead time yang dapat diubah. |
| Kado rusak saat pengiriman | Tentukan kemasan, kurir, bukti serah-terima, dan kebijakan komplain sebelum peluncuran. |
| Pembeli butuh bantuan | Tautan WhatsApp admin terlihat di perakit, checkout, dan status pesanan. |
| Pembayaran/koneksi gagal atau terlambat | Webhook idempoten, `needs_attention`, TTL jelas, tidak menganggap berhasil sebelum notifikasi sah. |
| Double-booking | Reservasi atomik dalam transaksi (Bagian 10) + tes konkurensi. |
| Data pribadi bocor | Akses admin terbatas, rate limit, anonimisasi terjadwal, log bersih. |

## 23. Definisi Siap Diluncurkan

- [ ] Produk, komponen, harga, stok, zona, dan kuota **asli** sudah dimasukkan dan disetujui pemilik toko (semua nilai **[CONTOH]** sudah diganti).
- [ ] Nama toko, kontak, nomor WhatsApp admin, dan foto produk asli terpasang.
- [ ] Seluruh kriteria penerimaan (Bagian 20) lulus; tes otomatis lulus.
- [ ] Alur penuh diuji dari katalog sampai status pesanan terbaca kembali, di ponsel dan desktop.
- [ ] Akun Midtrans produksi aktif, webhook URL terdaftar, uji transaksi nyata nominal kecil berhasil.
- [ ] Admin dapat menerima pesanan lengkap, memperbarui stok/kuota, mengubah status, dan membuat pesanan manual.
- [ ] Halaman kebijakan (privasi, pengembalian/pembatalan, pengiriman, syarat, perbedaan pratinjau) terisi dan ditinjau pemilik/penasihat hukum.
- [ ] Cadangan basis data, pemantauan error, cron kedaluwarsa, dan HTTPS aktif.
- [ ] Secret produksi terpisah dari sandbox dan tidak ada di repositori.

## 24. Hal yang Wajib Diisi Pemilik Toko Sebelum Peluncuran

Sistem sudah berjalan dengan nilai default, tetapi data berikut harus datang dari pemilik:

1. Nama toko, identitas visual, kontak layanan, jam layanan, nomor WhatsApp admin.
2. Daftar jenis rakitan, varian, komponen, harga, stok awal, batas isi, dan foto asli.
3. Wilayah pengiriman, pembagian zona, tarif, kurir yang dipakai, dan kapasitas harian per musim.
4. Akun merchant penyedia pembayaran dan metode yang diaktifkan.
5. Teks kebijakan pembatalan/pengembalian dana, substitusi, dan penanganan kerusakan.
6. Target angka peluncuran (rasio penyelesaian, ketepatan waktu, tingkat komplain) setelah data awal terkumpul.

---

*Perubahan harga, wilayah layanan, kuota, atau kebijakan operasional disetujui pemilik toko sebelum diterapkan. Keputusan tambahan selama pembangunan dicatat di `DECISIONS.md`.*
