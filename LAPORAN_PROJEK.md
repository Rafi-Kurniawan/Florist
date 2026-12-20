# Laporan Lengkap Proyek: Florist & Hampers Studio (Florist E-Commerce)

| Informasi Proyek | Detail |
| :--- | :--- |
| **Nama Aplikasi** | Florist & Hampers Studio (`florist-gift-shop`) |
| **Versi** | `1.0.0` |
| **Tagline / Pesan Utama** | *"Rakit sendiri, harga jelas, tiba tepat waktu."* |
| **Platform & Stack** | Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL / Supabase |
| **Integrasi Eksternal** | Midtrans Snap (Payment Gateway), Google Gemini API (Asisten Chat AI), WhatsApp (`wa.me`) |
| **Bahasa & Lokalisasi** | Bahasa Indonesia · Mata Uang IDR (Integer) · Zona Waktu `Asia/Jakarta` (WIB) |
| **Skala Kode Sumber** | 104 file kode (`*.ts`, `*.tsx`, `*.css`, `*.prisma`) · ±16.982 baris kode · 80 aset gambar lokal |

---

## 1. Ringkasan Eksekutif

**Florist & Hampers Studio** adalah aplikasi web *e-commerce* untuk toko buket bunga, kotak kado, dan hampers *custom*. Aplikasi ini dirancang untuk menghilangkan hambatan klasik dalam pemesanan hadiah secara manual melalui chat—seperti tanya-jawab panjang mengenai kombinasi isi, ketidakpastian harga akhir, serta risiko kesalahan pencatatan dan bentrok jadwal pengiriman.

Melalui platform ini, pembeli dapat:
1. Menjelajahi katalog produk siap beli berdasarkan kategori acara, rentang bujet, pencarian kata kunci, dan pengurutan harga.
2. Merancang kado secara visual melalui **Interactive Visual Bouquet Canvas** (drag-and-drop & sentuh) dengan pilihan 20 jenis wadah/wrapping, 42 komponen isi/tambahan, meteran kapasitas unit otomatis, dan pratinjau kartu ucapan.
3. Memilih tanggal pengiriman secara *real-time* sesuai kapasitas harian dan *lead time* (minimal H+1 WIB), serta memilih dari **11 metode pembayaran** (COD, Transfer Bank, E-Wallet/QRIS, hingga Midtrans Snap).
4. Memantau status pesanan melalui halaman profil akun maupun fitur pelacakan pesanan (`/lacak`), serta berkonsultasi langsung dengan **Asisten Chat Toko** berbasis AI Gemini dengan *fallback* lokal.

Sementara itu, pemilik toko/admin dilengkapi **Panel Admin terintegrasi** (`/admin`) untuk mengelola katalog produk, varian wadah, komponen & stok, kalender kuota pengiriman harian, zona ongkir, pemrosesan status pesanan, pembuatan pesanan manual, hingga pengaturan global toko.

---

## 2. Arsitektur Sistem & Tech Stack

### 2.1 Diagram Arsitektur Sistem

```mermaid
flowchart TD
    subgraph Client ["Lapisan Klien (Browser Mobile & Desktop)"]
        BuyerUI["Antarmuka Pembeli\n(Beranda, Katalog, Perakit Kanvas,\nKeranjang, Checkout, Profil, Lacak, Chat)"]
        AdminUI["Panel Admin\n(Dashboard, Pesanan, Produk, Varian,\nKomponen, Kuota, Zona, Pengaturan)"]
    end

    subgraph NextApp ["Next.js 14 App Router (Fullstack Server)"]
        SSR["Server Components & Layouts\n(Auth Gating & SSR Data Fetch)"]
        API["Route Handlers (/api/*)\nValidasi Zod & Session Verification"]
        subgraph Domain ["Lapisan Logika Bisnis (lib/)"]
            Pricing["pricing.ts\nKalkulasi Harga & Kapasitas"]
            Inventory["inventory.ts\nReservasi Atomik & Release"]
            Orders["orders.ts\nState Machine & Kode Pesanan"]
            Auth["auth.ts & user-auth.ts\nCookie HMAC-SHA256 & Rate Limit"]
            ChatEngine["chat-fallback.ts & chat-knowledge.ts\nAsisten Toko & Fallback"]
            PayMod["payments/midtrans.ts & methods.ts\nAbstraksi Pembayaran"]
        end
    end

    subgraph Data ["Lapisan Data"]
        Prisma["Prisma ORM v5.22"]
        PG[("PostgreSQL / Supabase\n20 Tabel · Transaksi ACID")]
    end

    subgraph External ["Layanan Eksternal"]
        Midtrans["Midtrans Snap API\n& Webhook Notifikasi"]
        Gemini["Google Gemini API\n(Multi-Model Fallback)"]
        WA["WhatsApp Admin (wa.me)"]
    end

    BuyerUI --> SSR
    BuyerUI --> API
    AdminUI --> SSR
    AdminUI --> API

    SSR --> Auth
    SSR --> Prisma
    API --> Domain
    Domain --> Prisma
    Prisma --> PG

    PayMod <--> Midtrans
    ChatEngine --> Gemini
    BuyerUI -.-> WA
```

### 2.2 Teknologi yang Digunakan (*Tech Stack*)

| Lapisan | Teknologi | Versi | Peran Utama |
| :--- | :--- | :--- | :--- |
| **Framework Fullstack** | Next.js (App Router) | `^14.2.20` | SSR, RSC, Routing halaman, dan API Route Handlers |
| **Bahasa Pemrograman** | TypeScript | `^5.7.2` | *Type safety* menyeluruh dari skema DB hingga UI |
| **UI Library** | React & React DOM | `^18.3.1` | Antarmuka interaktif (kanvas drag-and-drop, wizard, chat) |
| **Styling & Ikon** | Tailwind CSS, `lucide-react`, `clsx`, `tailwind-merge` | `^3.4.15` / `^0.468.0` | Desain *mobile-first*, animasi, dan ikonografi konsisten |
| **Tipografi** | Google Fonts (`Plus Jakarta Sans` & `Playfair Display`) | Built-in `next/font` | Identitas visual editorial dan modern |
| **Database & ORM** | PostgreSQL + Prisma ORM | `^5.22.0` | Skema relasional, transaksi atomik, dan *seeding* |
| **Validasi Payload** | Zod | `^3.23.8` | Validasi ketat seluruh input API dan formulir |
| **Keamanan & Auth** | `bcryptjs` + Node `crypto` (HMAC-SHA256) | `^2.4.3` | Hashing password & penandatanganan sesi cookie `httpOnly` |
| **Pembayaran** | Midtrans Snap + Modul Metode Lokal | Custom Provider | Integrasi Snap API, verifikasi SHA-512, dan 10 metode manual/COD |
| **AI Chat** | Google Gemini REST API + Fallback Lokal | Multi-model | Asisten pelanggan otomatis dengan *fallback* tanpa ketergantungan |
| **Pengujian Otomatis** | Vitest + `tsx` | `^2.1.6` / `^4.19.2` | Pengujian unit, integrasi, webhook, autentikasi, dan E2E |

### 2.3 Struktur Direktori Proyek

```text
Florist_e-commerce/
├── app/
│   ├── page.tsx                  # Beranda (Hero floral, pintasan acara/bujet, produk unggulan)
│   ├── katalog/                  # Katalog produk siap beli + pencarian, filter & sortir
│   ├── produk/[slug]/            # Detail produk siap beli
│   ├── rakit/                    # Wizard 5-langkah perakit kado & kanvas visual
│   ├── keranjang/                # Keranjang multi-item & edit rakitan custom
│   ├── checkout/                 # Checkout alamat, zona, kalender kuota, 11 metode bayar
│   ├── masuk/, daftar/, profil/  # Autentikasi pembeli, profil, ubah password & riwayat pesanan
│   ├── lacak/, pesanan/[code]/   # Pelacakan & halaman status pesanan real-time
│   ├── bantuan/, kebijakan/      # Halaman bantuan & 4 dokumen kebijakan toko
│   ├── admin/                    # 11 halaman Panel Admin (dashboard hingga pengaturan)
│   └── api/                      # 35+ endpoint REST (publik, pembeli, webhook, cron, admin)
├── components/                   # 10 komponen UI reusable (VisualBouquetCanvas, ChatWidget, dll.)
├── lib/                          # 14 modul logika bisnis (pricing, inventory, orders, auth, payments, chat)
├── prisma/
│   ├── schema.prisma             # 20 model relasional & 7 enum PostgreSQL
│   └── seed.ts                   # Script inisialisasi data lengkap (799 baris)
├── public/images/                # 80 aset visual (bunga, snack, aksesoris, hiasan, wrapping, box, hampers, produk)
├── tests/                        # 9 suite pengujian otomatis Vitest (39 test cases)
├── PRD.md                        # Dokumen Product Requirements Document (v1.1)
├── DECISIONS.md                  # Log keputusan teknis & arsitektur (D-T01 s.d. D-T07)
└── README.md                     # Panduan instalasi dan konfigurasi lokal
```

---

## 3. Perancangan Basis Data

Skema database didefinisikan di [schema.prisma](file:///D:/SEMESTER%205/Florist_e-commerce/prisma/schema.prisma) dengan **20 tabel relasional** dan **7 tipe Enum** (`Role`, `ComponentKind`, `OrderSource`, `PaymentStatus`, `FulfillmentStatus`, `OrderItemType`, `StockEntityType`). Seluruh nominal uang disimpan sebagai **`Int` (integer Rupiah)** guna mencegah galat pembulatan *floating-point*.

### 3.1 Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Order : "memiliki"
    DeliveryZone ||--o{ Order : "menentukan ongkir"
    Order ||--|{ OrderItem : "berisi"
    Order ||--o{ Payment : "memiliki transaksi"
    Order ||--o{ OrderStatusHistory : "mencatat riwayat"

    Product ||--o{ ProductOccasion : "terkait"
    Occasion ||--o{ ProductOccasion : "mengkategorikan"
    Product ||--o{ OrderItem : "dipesan (READY)"

    BoxType ||--|{ Variant : "memiliki ukuran"
    Variant ||--o{ OrderItem : "dirakit (CUSTOM)"

    OrderItem ||--o{ OrderItemComponent : "tersusun dari"
    ComponentCategory ||--|{ Component : "mengelompokkan"
    Component ||--o{ OrderItemComponent : "dipakai di"

    AdminUser {
        string id PK
        string email UK
        string password_hash
        Role role
        boolean is_active
    }
    User {
        string id PK
        string email UK
        string name
        string phone
        string address
        string password_hash
    }
    DeliveryDay {
        string id PK
        string date UK
        int capacity
        int booked_count
        boolean is_closed
    }
    Order {
        string id PK
        string code UK
        string access_token UK
        OrderSource source
        PaymentStatus payment_status
        FulfillmentStatus fulfillment_status
        string delivery_date
        int subtotal
        int shipping_fee
        int discount
        int total
        datetime expires_at
        datetime stock_released_at
        boolean needs_attention
    }
    StockMovement {
        string id PK
        StockEntityType entity_type
        string entity_id
        int delta
        string reason
        string order_id
    }
    Setting {
        string id PK
        string key UK
        string value
    }
    AnalyticsEvent {
        string id PK
        string name
        json props
        string session_id
    }
```

### 3.2 Indeks Basis Data Kritis
Untuk menjamin performa *query* saat trafik tinggi maupun proses *cron*:
- `order(code)` — pencarian cepat saat pelacakan & webhook pembayaran.
- `order(payment_status, expires_at)` — akselerasi pencarian pesanan kedaluwarsa oleh cron.
- `order(delivery_date)` — filter jadwal kirim harian pada dashboard admin.
- `order(user_id)` — pengambilan riwayat pesanan per pengguna.
- `payment(provider_ref)` — pencocokan referensi transaksi Midtrans.
- `delivery_day(date)` — pengecekan & penguncian atomik kuota pengiriman harian.

### 3.3 Inventaris Data Awal (*Seeding*)
Script [seed.ts](file:///D:/SEMESTER%205/Florist_e-commerce/prisma/seed.ts) mengisi data awal secara idempoten (*upsert*):
- **Akun Default**: 1 Admin (`ADMIN_SEED_EMAIL`, default `admin@florist.com`) dan 1 Akun Demo Pembeli (`demo@florist.com`).
- **Pengaturan Toko (`Setting`)**: 9 parameter operasional (`store_name`, `admin_whatsapp`, `support_hours`, `lead_time_days=1`, `default_daily_capacity=10`, `reservation_ttl_minutes=60`, `card_max_chars=200`, `enable_time_window=false`, `pii_retention_months=12`).
- **Acara & Rentang Bujet**: 3 kategori acara (*Wisuda*, *Ulang Tahun*, *Hampers Acara*) dan 4 rentang bujet (`< Rp100.000`, `Rp100.000–250.000`, `Rp250.000–500.000`, `> Rp500.000`).
- **Zona Pengiriman**: 3 zona tarif (*Zona A* Rp10.000, *Zona B* Rp20.000, *Zona C* Rp35.000).
- **Wadah & Varian Perakit**: 3 jenis wadah (*Buket* S/M/L, *Kotak Kado* S/M, *Hampers* M/L — total 7 varian dengan `base_price`, `min_units`, dan `capacity_units`).
- **Komponen Perakit**: 4 kategori (*Bunga Segar & Kering*, *Cokelat & Snack*, *Boneka & Aksesoris Tambahan*, *Hiasan*) berisi **42 komponen** (40 komponen `ISI` berstok terbatas + 2 komponen `TAMBAHAN` berstok tak terbatas dan `unit_size = 0`).
- **Produk Siap Beli**: 9 produk siap beli tersebar di seluruh kategori acara dan rentang harga Rp85.000 hingga Rp650.000.

---

## 4. Fitur Utama & Modul Aplikasi

### 4.1 Modul Pembeli (*Storefront*)

1. **Beranda Interaktif (`/`)** — [app/page.tsx](file:///D:/SEMESTER%205/Florist_e-commerce/app/page.tsx)
   - Menampilkan latar foto buket dengan animasi *Ken Burns*, dekorasi floral ([HeroDecorations.tsx](file:///D:/SEMESTER%205/Florist_e-commerce/components/HeroDecorations.tsx)), *scroll progress bar*, animasi *ScrollReveal*, *marquee* keunggulan layanan, pintasan kategori acara & rentang bujet, serta 6 produk unggulan dengan caching ISR (`revalidate = 60`).
2. **Katalog & Detail Produk (`/katalog`, `/produk/[slug]`)**
   - Dilengkapi dropdown filter kategori hadiah & rentang harga, pencarian kata kunci (*case-insensitive* pada nama & deskripsi), serta pengurutan otomatis (Termurah, Termahal, Terbaru) melalui [CatalogSearchSort.tsx](file:///D:/SEMESTER%205/Florist_e-commerce/components/CatalogSearchSort.tsx).
   - Menampilkan status ketersediaan stok aktual dan tombol langsung tambah ke keranjang.
3. **Perakit Kado & Buket Interaktif (`/rakit`)** — [app/rakit/page.tsx](file:///D:/SEMESTER%205/Florist_e-commerce/app/rakit/page.tsx) & [VisualBouquetCanvas.tsx](file:///D:/SEMESTER%205/Florist_e-commerce/components/VisualBouquetCanvas.tsx)
   - **Wizard 5 Langkah**: (1) Pilih Jenis, Ukuran & Tema Wrapping/Wadah, (2) Susun Isi pada Kanvas Visual, (3) Tambahan Opsional, (4) Tulis Kartu Ucapan dengan pratinjau & penghitung karakter, (5) Ringkasan Akhir & Rincian Harga.
   - **Kanvas Visual Interaktif**: Mendukung *drag-and-drop* (desktop) dan tap tombol "+ Pasang" (mobile), geser posisi bebas, atur rotasi sudut, hapus item langsung dari kanvas, serta tombol **"Rapikan Otomatis"** untuk menata bunga/isi secara melengkung estetik.
   - **20 Opsi Desain Wadah** ([lib/wrappings.ts](file:///D:/SEMESTER%205/Florist_e-commerce/lib/wrappings.ts)): 10 kertas wrapping buket, 5 desain kotak kado, dan 5 desain keranjang hampers.
   - **Validasi Real-Time**: Meteran kapasitas (`terpakai / kapasitas`) berdasarkan `min_units` & `capacity_units`, *sticky price bar*, serta dukungan membuka ulang dan mengedit rakitan yang sudah berada di keranjang.
4. **Keranjang & Checkout (`/keranjang`, `/checkout`)**
   - Mendukung gabungan banyak item (produk siap beli dengan kuantitas + rakitan custom) dalam satu pesanan.
   - Pemilihan zona ongkir, kalender tanggal kirim dinamis dari `/api/delivery-days` (menandai tanggal tutup, penuh, atau di bawah H+1 WIB), serta **11 pilihan metode pembayaran** ([lib/payments/methods.ts](file:///D:/SEMESTER%205/Florist_e-commerce/lib/payments/methods.ts)):
     - **COD** (*Bayar di Tempat*) — langsung masuk status `NEW` untuk dirangkai.
     - **Transfer Bank Manual (4 bank)**: BCA, Mandiri, BNI, BRI lengkap dengan nomor rekening dan panduan konfirmasi WhatsApp.
     - **E-Wallet & QRIS (5 opsi)**: QRIS, GoPay, OVO, DANA, ShopeePay.
     - **Midtrans Snap Online**: Virtual Account otomatis, kartu kredit/debit, dan pembayaran instan.
5. **Akun Pembeli & Pelacakan Pesanan (`/masuk`, `/daftar`, `/profil`, `/lacak`, `/pesanan/[code]`)**
   - Pembeli dapat mendaftar, masuk, memperbarui profil (nama, nomor HP, alamat default), mengganti password, dan melihat riwayat pesanan lengkap di `/profil`.
   - Halaman `/katalog`, `/rakit`, `/keranjang`, dan pembuatan pesanan (`POST /api/orders`) diproteksi sesi pengguna untuk memastikan data profil dan riwayat pesanan terhubung konsisten.
   - Pelacakan pesanan tetap mudah diakses melalui `/pesanan/[code]?t={access_token}` atau pencarian `/lacak` menggunakan kode pesanan + 4 digit terakhir nomor HP pembeli.
6. **Asisten Chat Toko AI & Fallback Lokal** — [ChatWidget.tsx](file:///D:/SEMESTER%205/Florist_e-commerce/components/ChatWidget.tsx) & [app/api/chat/route.ts](file:///D:/SEMESTER%205/Florist_e-commerce/app/api/chat/route.ts)
   - Widget chat mengambang (menutup otomatis saat klik di luar) terhubung ke Google Gemini API dengan *fallback* berjenjang (`GEMINI_MODEL` → `gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-2.0-flash`).
   - Jika `GEMINI_API_KEY` kosong, layanan AI mengalami *rate limit* (429), atau terjadi gangguan jaringan, sistem otomatis beralih ke mesin respons lokal ([lib/chat-fallback.ts](file:///D:/SEMESTER%205/Florist_e-commerce/lib/chat-fallback.ts)) yang memahami pertanyaan seputar harga, katalog, cara merakit, pengiriman, metode bayar, hingga mengarahkan ke WhatsApp admin.
7. **Halaman Bantuan & Kebijakan (`/bantuan`, `/kebijakan/*`)**
   - Menyediakan pusat kontak bantuan (tautan WhatsApp admin) dan 4 halaman kebijakan resmi: Privasi, Pengembalian & Pembatalan, Pengiriman, serta Syarat & Ketentuan.

### 4.2 Modul Panel Admin (`/admin/*`)

| Halaman | Fungsi Operasional |
| :--- | :--- |
| `/admin/login` | Autentikasi khusus admin dengan sesi cookie `httpOnly` terpisah dari pembeli. |
| `/admin` | Dashboard ringkasan: metrik pesanan kirim hari ini (WIB), pesanan *Butuh Perhatian*, pembayaran *Pending*, pesanan aktif, kuota 5 hari terdekat, dan 8 pesanan terbaru. |
| `/admin/pesanan` & `/admin/pesanan/[id]` | Daftar & detail pesanan lengkap (rincian rakitan, pesan kartu & alamat mudah disalin, riwayat perubahan status, tombol transisi status sesuai *state machine*, edit alamat/jadwal sebelum `SHIPPED`, pembatalan & tandai `REFUNDED`). |
| `/admin/pesanan/baru` | Pembuatan pesanan manual (mis. dari pesanan WhatsApp) dengan dukungan diskon manual serta pemotongan stok & kuota yang sama ketatnya. |
| `/admin/produk` | CRUD produk siap beli, pengelolaan harga, stok, gambar, kategori acara, dan status aktif. |
| `/admin/varian` | Pengelolaan jenis wadah (`BoxType`) dan ukuran/varian (`Variant`: harga dasar, `min_units`, `capacity_units`). |
| `/admin/komponen` | CRUD komponen perakit (`ISI` / `TAMBAHAN`), kategori komponen, harga satuan, bobot unit, dan penyesuaian stok. |
| `/admin/kuota` | Kalender pengelolaan kapasitas pengiriman harian (`capacity`, `booked_count`, tutup tanggal `is_closed`, catatan). |
| `/admin/zona` | CRUD zona pengiriman dan tarif ongkir. |
| `/admin/pengaturan` | Pengaturan dinamis toko (`store_name`, `admin_whatsapp`, `lead_time_days`, `default_daily_capacity`, `reservation_ttl_minutes`, `card_max_chars`, dll.). |

---

## 5. Logika Bisnis Inti, Konkurensi & Integrasi Pembayaran

### 5.1 Mesin Kalkulasi Harga & Validasi Kapasitas ([lib/pricing.ts](file:///D:/SEMESTER%205/Florist_e-commerce/lib/pricing.ts))
- Rumus deterministik berbasis integer Rupiah:
  - Item Custom: `line_total = variant.base_price + Σ(component.price × qty)`
  - Item Siap Beli: `line_total = product.price × qty`
  - Total Akhir: `total = max(0, Σ(line_total) + shipping_fee - discount)`
- **Otoritas Server**: Harga dari browser tidak pernah dipercaya. Endpoint `/api/pricing/quote` dan `/api/orders` selalu menghitung ulang langsung dari database dan menyimpan *snapshot* harga pada `OrderItem` dan `OrderItemComponent` agar perubahan harga di masa depan tidak mengubah pesanan historis.
- **Validasi Kapasitas**: Komponen `ISI` dihitung bobot unitnya (`min_units ≤ Σ(qty × unit_size) ≤ capacity_units`), sedangkan komponen `TAMBAHAN` (`unit_size = 0`) tidak mengurangi slot kapasitas wadah.

### 5.2 Reservasi Atomik & Anti *Double-Booking* ([lib/inventory.ts](file:///D:/SEMESTER%205/Florist_e-commerce/lib/inventory.ts))
Seluruh proses pembuatan pesanan dijalankan dalam **satu transaksi database PostgreSQL (`prisma.$transaction`)**:
1. Membuat baris `DeliveryDay` secara *on-demand* (dari `default_daily_capacity`) bila tanggal belum tercatat.
2. Mengunci kuota harian dengan *atomic conditional update*:
   ```sql
   UPDATE delivery_day
      SET booked_count = booked_count + 1, updated_at = NOW()
    WHERE date = $1 AND is_closed = false AND booked_count < capacity
   ```
   Jika baris terdampak ≠ 1, seluruh transaksi di-*rollback*.
3. Mengurangi stok produk (`product.stock >= qty`) dan komponen (`component.stock >= qty`, kecuali `stock IS NULL`) secara atomik sekaligus mencatat audit di tabel `stock_movement`.
4. **Pelepasan Idempoten (`releaseOrderInventory`)**: Saat pesanan kedaluwarsa, gagal, atau dibatalkan, stok dan kuota dikembalikan tepat satu kali dengan memeriksa dan mengisi kolom `stock_released_at`.

### 5.3 State Machine Status Pesanan ([lib/orders.ts](file:///D:/SEMESTER%205/Florist_e-commerce/lib/orders.ts))

```mermaid
stateDiagram-v2
    state "Payment Status" as PS {
        [*] --> PENDING
        PENDING --> PAID
        PENDING --> FAILED
        PENDING --> EXPIRED
        PAID --> REFUNDED : Refund manual admin
    }

    state "Fulfillment Status" as FS {
        [*] --> WAITING_PAYMENT : Online / Transfer
        [*] --> NEW : COD
        WAITING_PAYMENT --> NEW : Webhook PAID
        WAITING_PAYMENT --> CANCELLED : EXPIRED / FAILED
        NEW --> PREPARING
        PREPARING --> SHIPPED
        SHIPPED --> DONE
        NEW --> CANCELLED : Batal admin
        PREPARING --> CANCELLED : Batal admin
        SHIPPED --> CANCELLED : Batal admin
    }
```

Transisi status mundur (mis. `DONE → SHIPPED`) atau transisi ilegal ditolak oleh server, dan setiap perubahan dicatat di tabel `order_status_history` lengkap dengan pelaku (`actor`) dan catatan.

### 5.4 Alur Pembayaran, Webhook Midtrans & Kedaluwarsa Otomatis

```mermaid
sequenceDiagram
    actor Buyer as Pembeli
    participant API as Next.js API (/api/orders)
    participant DB as PostgreSQL
    participant Midtrans as Midtrans Snap
    participant Cron as Cron (/api/cron/expire-orders)

    Buyer->>API: POST /api/orders (keranjang, alamat, tanggal, metode)
    API->>DB: Transaksi: Cek harga + Lock Kuota + Potong Stok + Buat Order
    alt Metode MIDTRANS
        API->>Midtrans: Create Snap Transaction (order.code, order.total)
        Midtrans-->>API: Snap Token & Redirect URL
        API-->>Buyer: Order Created + Snap Token
        Buyer->>Midtrans: Menyelesaikan Pembayaran
        Midtrans->>API: POST /api/payments/midtrans/notify
        API->>API: Verifikasi SHA512 Signature & gross_amount
        alt Pesanan masih PENDING
            API->>DB: Update PAID + NEW + Catat Payment & History
        else Pesanan sempat EXPIRED (stok sudah dilepas)
            API->>DB: Coba Reservasi Ulang Atomik
            Note right of DB: Jika gagal, set PAID + needs_attention = true
        end
        API-->>Midtrans: HTTP 200 OK (Idempoten)
    else Tidak dibayar > 60 menit (TTL)
        Cron->>API: POST /api/cron/expire-orders (Bearer CRON_SECRET)
        API->>DB: releaseOrderInventory() + Set EXPIRED & CANCELLED
    end
```

---

## 6. Daftar Rute Halaman & Endpoint API

### 6.1 Rute Halaman Aplikasi (27 Halaman)
- **Publik & Pembeli (16 halaman)**: `/`, `/katalog`, `/produk/[slug]`, `/rakit`, `/keranjang`, `/checkout`, `/masuk`, `/daftar`, `/profil`, `/lacak`, `/pesanan/[code]`, `/bantuan`, `/kebijakan/privasi`, `/kebijakan/pengembalian`, `/kebijakan/pengiriman`, `/kebijakan/syarat`.
- **Panel Admin (11 halaman)**: `/admin/login`, `/admin`, `/admin/pesanan`, `/admin/pesanan/baru`, `/admin/pesanan/[id]`, `/admin/produk`, `/admin/varian`, `/admin/komponen`, `/admin/kuota`, `/admin/zona`, `/admin/pengaturan`.

### 6.2 Ringkasan Endpoint API (35 Route Handler)

| Kelompok | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| **Autentikasi Pembeli** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Registrasi, login (dengan *rate limit*), logout, dan cek sesi pembeli. |
| **Profil Pembeli** | `GET/PATCH /api/profile`, `POST /api/profile/password`, `GET /api/profile/orders` | Pengelolaan profil, ganti password, dan riwayat pesanan milik akun aktif. |
| **Katalog & Kalkulasi** | `GET /api/catalog`, `GET /api/zones`, `GET /api/delivery-days`, `POST /api/pricing/quote` | Data produk/komponen aktif, zona ongkir, kuota kalender bulanan, dan validasi/quote harga. |
| **Pesanan & Pelacakan** | `POST /api/orders`, `GET /api/orders/[code]`, `POST /api/orders/track` | Pembuatan pesanan transaksional, cek status via token, dan pelacakan via kode + 4 digit HP. |
| **Pembayaran & Cron** | `POST /api/payments/midtrans/notify`, `POST /api/cron/expire-orders` | Webhook Midtrans terverifikasi SHA-512 & layanan otomatis kedaluwarsa pesanan. |
| **Asisten Chat** | `POST /api/chat` | Asisten AI Gemini dengan *fallback* lokal dan pembatasan 20 pesan/menit/IP. |
| **Autentikasi Admin** | `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me` | Manajemen sesi khusus admin (`florist_admin_session`). |
| **Manajemen Admin** | `/api/admin/orders` (+ `/[id]`, `/[id]/status`, `/[id]/cancel`), `/api/admin/products` (+ `/[id]`), `/api/admin/variants` (+ `/[id]`), `/api/admin/components` (+ `/[id]`), `/api/admin/delivery-days`, `/api/admin/zones` (+ `/[id]`), `/api/admin/settings` | CRUD penuh data operasional, pembaruan status *state machine*, pembatalan + pelepasan stok, dan pembuatan pesanan manual. |

---

## 7. Keamanan, Privasi & Inventaris Aset

### 7.1 Implementasi Keamanan
- **Isolasi Sesi**: Sesi admin (`florist_admin_session`) dan sesi pembeli (`florist_user_session`) dipisahkan dengan *secret key* berbeda (`AUTH_SECRET` dan `USER_SESSION_SECRET`), ditandatangani HMAC-SHA256, diverifikasi dengan `crypto.timingSafeEqual`, serta disimpan pada cookie `httpOnly`, `sameSite: 'lax'`, dan `secure` pada mode produksi (masa berlaku 7 hari).
- **Proteksi Password & Timing Attack**: Seluruh password di-hash memakai `bcryptjs` (cost 10). Saat email tidak ditemukan pada login pembeli, sistem tetap menjalankan `verifyDummyPassword()` agar waktu respons konsisten dan mencegah enumerasi akun.
- **Rate Limiting**:
  - Login pembeli: Maksimal 5 kali gagal per kombinasi IP+email dan 20 kali gagal per IP dalam jendela 15 menit.
  - Chat AI (`/api/chat`): Maksimal 20 permintaan per menit per IP.
- **Validasi Input & Proteksi Webhook**: Seluruh payload API divalidasi dengan skema Zod. Webhook Midtrans menolak payload jika `signature_key` SHA-512 atau `gross_amount` tidak cocok. Endpoint cron diproteksi header `Authorization: Bearer <CRON_SECRET>`.
- **Privasi Data Pembayaran**: Data kartu kredit/debit atau akun bank pembeli tidak pernah disimpan atau melewati database toko.

### 7.2 Inventaris Aset Visual Lokal (`public/images/`)
Total **80 file gambar** tersimpan lokal untuk mendukung katalog produk dan kanvas perakit visual:

| Folder Aset | Jumlah File | Penggunaan |
| :--- | :---: | :--- |
| `public/images/accessories/` | 20 | Boneka beruang, panda, toga wisuda, mahkota, kupu-kupu, balon, pita |
| `public/images/flowers/` | 10 | Mawar (merah/pink/putih), tulip, bunga matahari, lily, peony, hydrangea, gerbera, baby's breath |
| `public/images/snacks/` | 10 | Cokelat batang, truffle, wafer, praline, biskuit, macaron, lollipop |
| `public/images/decorations/` | 10 | Lampu LED peri, lilin aroma, topper akrilik, daun eucalyptus, mutiara |
| `public/images/wrappings/` | 10 | 10 variasi kertas wrapping buket (Korean Matte Black s.d. Terracotta Linen) |
| `public/images/products/` | 9 | Foto produk siap beli katalog |
| `public/images/boxes/` | 5 | 5 variasi desain kotak kado eksklusif |
| `public/images/hampers/` | 5 | 5 variasi keranjang hampers anyam |
| `public/images/hero-bouquet-bg.jpg` | 1 | Latar belakang utama *Hero Section* beranda |

---

## 8. Perbandingan Cakupan PRD vs. Realisasi Implementasi

Selain memenuhi seluruh kebutuhan fungsional utama (FR-01 hingga FR-19) dalam [PRD.md](file:///D:/SEMESTER%205/Florist_e-commerce/PRD.md), implementasi proyek telah mengalami beberapa peningkatan signifikan (*beyond MVP*) sebagaimana tercatat pada riwayat pengembangan dan [DECISIONS.md](file:///D:/SEMESTER%205/Florist_e-commerce/DECISIONS.md):

| Aspek | Spesifikasi Awal PRD (v1.1) | Realisasi pada Kode Aktual |
| :--- | :--- | :--- |
| **Perakit Kado (`/rakit`)** | Tingkat 1: ringkasan teks + foto representatif + meteran kapasitas. | **Upgrade ke Kanvas Visual Interaktif** (`VisualBouquetCanvas.tsx`): *drag-and-drop*, sentuh mobile, reposisi, rotasi, "Rapikan Otomatis", serta 20 pilihan wrapping/kotak/hampers. |
| **Akun Pembeli** | Tanpa akun (checkout tamu murni). | **Sistem Akun Pembeli Lengkap** (`/masuk`, `/daftar`, `/profil`) dengan riwayat pesanan, edit profil, ganti password, serta *login gating* pada katalog/rakit/keranjang/checkout (fitur `/lacak` tetap aktif). |
| **Metode Pembayaran** | Midtrans Snap saja. | **11 Pilihan Metode Pembayaran**: COD, 4 Transfer Bank (BCA, Mandiri, BNI, BRI), 5 E-Wallet/QRIS (QRIS, GoPay, OVO, DANA, ShopeePay), dan Midtrans Snap. |
| **Bantuan Pelanggan** | Halaman bantuan + tautan `wa.me`. | Ditambah **Widget Asisten Chat AI** (Google Gemini API multi-model + mesin *fallback* lokal cerdas + tombol cepat WhatsApp). |
| **Katalog & UX** | Filter acara dan rentang bujet dasar. | Ditambah **pencarian kata kunci**, **sortir otomatis** (termurah/termahal/terbaru), filter dropdown ringkas, tipografi editorial, dan animasi floral/scroll. |

---

## 9. Pengujian & Evaluasi Kualitas

Pengujian otomatis dikelola menggunakan **Vitest v2.1.9** (`npm test`) yang mencakup **9 berkas uji** dengan total **39 kasus uji (*test cases*)**. Berikut hasil verifikasi eksekusi pengujian aktual pada lingkungan proyek:

| Berkas Pengujian | Cakupan Pengujian | Jumlah Tes | Status (Eksekusi Lokal/Offline) |
| :--- | :--- | :---: | :---: |
| [tests/pricing.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/pricing.test.ts) | Kalkulasi harga custom/ready, ongkir, diskon non-negatif, batas kapasitas unit, format Rupiah | 6 | **LULUS (6/6)** |
| [tests/chat-fallback.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/chat-fallback.test.ts) | Respons *fallback* asisten toko untuk topik harga, pengiriman, cara rakit, pembayaran, dan WA admin | 7 | **LULUS (7/7)** |
| [tests/user-auth.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/user-auth.test.ts) | Validasi Zod registrasi/login, hashing `bcryptjs`, *dummy password check*, sign/verify token, *rate limiting* | 6 | **LULUS (6/6)** |
| [tests/payment-methods.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/payment-methods.test.ts) | Konfigurasi 11 metode bayar, pemetaan label/provider, perilaku COD vs non-COD | 5 | **LULUS (5/5)** |
| [tests/orders.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/orders.test.ts) | Format kode pesanan `KD-YYMMDD-XXXX`, *access token*, validasi *state machine* pembayaran & pemenuhan | 4 | **LULUS (4/4)** |
| [tests/webhook.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/webhook.test.ts) | Verifikasi signature SHA-512 Midtrans, pemetaan status `settlement`/`capture`/`deny`/`expire` | 4 | **LULUS (4/4)** |
| [tests/guest-checkout.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/guest-checkout.test.ts) | Validasi otorisasi endpoint checkout & keamanan akses pesanan | 3 | **LULUS (3/3)** |
| [tests/inventory.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/inventory.test.ts) | Konkurensi reservasi slot terakhir & stok terakhir, pelepasan stok idempoten | 3 | *Membutuhkan koneksi DB aktif* |
| [tests/e2e-flow.test.ts](file:///D:/SEMESTER%205/Florist_e-commerce/tests/e2e-flow.test.ts) | Alur penuh katalog → perakit → checkout transaksi → webhook bayar → lacak → admin ubah status ke `DONE` | 1 | *Membutuhkan koneksi DB aktif* |

**Catatan Hasil Pengujian:**
- Seluruh **7 suite pengujian unit & logika bisnis (35/35 test cases)** lulus 100% tanpa galat.
- 2 suite pengujian integrasi basis data (`inventory.test.ts` dan `e2e-flow.test.ts`) mengarah ke server database PostgreSQL/Supabase (`DATABASE_URL` pada `.env`), sehingga perlu dijalankan pada lingkungan yang memiliki akses jaringan ke Supabase atau instance PostgreSQL lokal.

---

## 10. Panduan Instalasi & Rekomendasi Kesiapan Produksi

### 10.1 Langkah Menjalankan Proyek Lokal
1. Instal dependensi: `npm install`
2. Salin `.env.example` menjadi `.env` dan isi seluruh variabel lingkungan:
   - Wajib: `DATABASE_URL`, `APP_BASE_URL`, `AUTH_SECRET`, `USER_SESSION_SECRET`, `CRON_SECRET`, `TZ="Asia/Jakarta"`
   - Seed & Pembayaran: `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`
   - Opsional (Chat AI & Kontak): `GEMINI_API_KEY`, `GEMINI_MODEL`, `NEXT_PUBLIC_WA_NUMBER`
3. Sinkronkan skema database: `npx prisma db push`
4. Isi data awal: `npm run seed`
5. Jalankan server pengembangan: `npm run dev` (akses di `http://localhost:3000`, panel admin di `http://localhost:3000/admin`).

### 10.2 Rekomendasi Penyempurnaan Sebelum Peluncuran Produksi
Berdasarkan audit terhadap kode sumber dan daftar periksa kesiapan produksi pada PRD Bagian 23, beberapa hal yang direkomendasikan sebelum *go-live*:

1. **Penggantian Data Contoh (`[CONTOH]`)**: Ganti nomor rekening bank, nomor e-wallet/QRIS pada [lib/payments/methods.ts](file:///D:/SEMESTER%205/Florist_e-commerce/lib/payments/methods.ts), nomor WhatsApp default (`6281234567890`), serta harga/stok produk awal dengan data operasional toko yang sesungguhnya.
2. **Migrasi Rate Limiter ke Penyimpanan Terdistribusi**: Saat ini *rate limiter* login (`lib/user-auth.ts`) dan chat (`app/api/chat/route.ts`) menggunakan `Map` in-memory. Untuk deployment *serverless* (seperti Vercel), disarankan memindahkannya ke Redis / Upstash agar konsisten lintas instance.
3. **Penjadwalan Cron Kedaluwarsa**: Konfigurasikan *cron job* (mis. Vercel Cron Jobs atau GitHub Actions) setiap 5 menit untuk memanggil `POST /api/cron/expire-orders` dengan header `Authorization: Bearer <CRON_SECRET>` agar stok pesanan kedaluwarsa dilepas otomatis tepat waktu.
4. **Kredensial Produksi & Keamanan Webhook**: Pastikan `MIDTRANS_IS_PRODUCTION="true"` dengan kunci produksi yang terpisah, daftarkan URL webhook `/api/payments/midtrans/notify` pada dashboard Midtrans, serta aktifkan HTTPS dan *backup* otomatis PostgreSQL/Supabase.
5. **Pengujian Browser End-to-End & Observabilitas**: Tambahkan pengujian Playwright untuk memverifikasi interaksi *drag-and-drop* kanvas pada berbagai ukuran layar ponsel, serta integrasikan layanan *error monitoring* (seperti Sentry) dan *job* anonimisasi PII 12 bulan sesuai kebijakan privasi (D-12).
