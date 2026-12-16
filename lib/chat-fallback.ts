// Responder cadangan berbasis pengetahuan resmi toko (lib/chat-knowledge.ts).
// Dipakai saat GEMINI_API_KEY belum dikonfigurasi atau layanan Gemini sedang tidak tersedia
// agar fitur chat cepat tetap bisa melayani pelanggan dengan akurat.

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s+-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasAny(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

export function generateFallbackReply(userMessage: string): string {
  const q = normalize(userMessage);

  // 1. Keluhan, kerusakan, refund, batal, nego, atau permintaan bicara ke admin manusia
  if (
    hasAny(q, [
      "rusak",
      "komplain",
      "kecewa",
      "pecah",
      "layu",
      "unboxing",
      "kompensasi",
    ])
  ) {
    return [
      "Mohon maaf atas ketidaknyamanannya. Jika kado tiba dalam kondisi rusak, silakan kirimkan bukti video unboxing tanpa jeda maksimal 2 jam setelah paket diterima untuk proses penggantian atau kompensasi.",
      "Silakan langsung hubungi admin kami lewat tombol WhatsApp di bawah agar segera ditangani.",
      "[[ADMIN]]",
    ].join("\n");
  }

  if (hasAny(q, ["refund", "kembali uang", "kembalikan uang", "batal", "cancel"])) {
    return [
      "Untuk pesanan yang belum dibayar, pesanan akan otomatis batal tanpa biaya jika melewati batas waktu bayar 60 menit.",
      "Jika pembayaran sudah berhasil, pembatalan atau refund tidak bisa dilakukan mandiri lewat website dan hanya dapat diproses oleh admin apabila pesanan belum masuk tahap Sedang Dirangkai. Silakan hubungi admin WhatsApp di bawah ya.",
      "[[ADMIN]]",
    ].join("\n");
  }

  if (
    hasAny(q, [
      "admin",
      "manusia",
      "customer service",
      "cs",
      "whatsapp",
      "wa ",
      "hubungi",
      "kontak",
      "nego",
      "diskon",
      "promo",
      "borongan",
      "pesanan besar",
      "ubah pesanan",
      "ganti alamat",
    ]) ||
    q === "wa"
  ) {
    return [
      "Tentu, untuk bantuan langsung, permintaan khusus, atau perubahan pesanan, kamu bisa terhubung dengan admin kami (layanan setiap hari pukul 08.00-18.00 WIB).",
      "Klik tombol WhatsApp di bawah ini untuk langsung chat dengan admin ya.",
      "[[ADMIN]]",
    ].join("\n");
  }

  // 2. Cara Rakit Kadomu / custom / wadah / komponen
  if (
    hasAny(q, [
      "rakit",
      "custom",
      "kustom",
      "merakit",
      "susun sendiri",
      "buat sendiri",
      "bikin sendiri",
      "wadah",
      "komponen",
      "isian",
      "kapasitas",
      "kanvas",
    ])
  ) {
    if (hasAny(q, ["wadah", "ukuran", "size", "kapasitas"])) {
      return [
        "Berikut pilihan wadah dan harga dasar di menu Rakit Kadomu:",
        "- Buket: S (Rp75.000, 3-5 unit), M (Rp125.000, 5-10 unit), L (Rp200.000, 8-15 unit)",
        "- Kotak Kado: S (Rp60.000, 2-4 unit), M (Rp110.000, 4-8 unit)",
        "- Hampers: M (Rp150.000, 6-12 unit), L (Rp250.000, 10-20 unit)",
        "Kamu bisa langsung mencobanya di menu Rakit Kadomu dengan meteran kapasitas otomatis.",
      ].join("\n");
    }

    if (hasAny(q, ["komponen", "isian", "isi apa", "bunga apa", "tambahan", "dekorasi"])) {
      return [
        "Komponen yang bisa kamu pilih di Rakit Kadomu:",
        "- Isi utama: Mawar Merah Rp8.000 (1 unit), Mawar Pink Rp8.000 (1 unit), Baby's Breath Rp5.000 (1 unit), Cokelat Silverqueen Rp15.000 (1 unit), Boneka Mini Beruang Rp25.000 (2 unit), Snack Box Mini Spesial Rp30.000 (2 unit).",
        "- Tambahan dekorasi (tidak mengurangi kapasitas): Balon Foil Mini Karakter Rp10.000 dan Pita Satin Premium Rp7.000.",
      ].join("\n");
    }

    return [
      "Cara merakit hadiah sendiri di menu Rakit Kadomu sangat mudah, cukup 5 langkah:",
      "- Pilih jenis wadah & ukuran (Buket S/M/L, Kotak Kado S/M, atau Hampers M/L).",
      "- Pilih dan tata komponen isi (bunga, cokelat, boneka, snack) di kanvas dengan bantuan meteran kapasitas otomatis.",
      "- Tambahkan dekorasi opsional seperti balon foil atau pita satin jika mau.",
      "- Tulis pesan kartu ucapan gratis (maks. 200 karakter).",
      "- Cek total harga otomatis, lalu masukkan ke Keranjang.",
    ].join("\n");
  }

  // 3. Ongkos kirim & pengiriman / jadwal / same-day / kuota
  if (
    hasAny(q, [
      "ongkir",
      "ongkos kirim",
      "biaya kirim",
      "zona",
      "kirim",
      "pengiriman",
      "antar",
      "same day",
      "sameday",
      "hari ini",
      "besok",
      "h+1",
      "kuota",
      "jadwal",
    ])
  ) {
    if (hasAny(q, ["same day", "sameday", "hari ini", "langsung kirim", "cepat"])) {
      return "Saat ini belum tersedia pengiriman di hari yang sama (same-day). Pemesanan minimal H+1 (1 hari sebelum tanggal kirim) dengan jam pengantaran setiap hari pukul 09.00-17.00 WIB dan kuota harian terbatas agar kualitas rangkaian tetap terjaga.";
    }

    return [
      "Tarif ongkos kirim kami flat sesuai zona pengiriman:",
      "- Zona A (radius 5 km): Rp10.000",
      "- Zona B (radius 5-15 km): Rp20.000",
      "- Zona C (luar wilayah >15 km): Rp35.000",
      "Pemesanan minimal H+1 (belum tersedia same-day) dengan pengantaran setiap hari pukul 09.00-17.00 WIB dan kuota harian terbatas.",
    ].join("\n");
  }

  // 4. Lacak pesanan
  if (hasAny(q, ["lacak", "tracking", "status pesanan", "pesanan saya", "cek pesanan", "kode pesanan"])) {
    return [
      "Kamu bisa melacak status pesanan dengan 2 cara mudah:",
      "- Jika sudah login, buka menu Profil lalu klik tombol Lacak Pesanan pada riwayat pesananmu.",
      "- Atau langsung buka menu Lacak Pesanan, lalu masukkan kode pesanan (contoh: KD-261124-A7K2) dan 4 digit terakhir nomor HP pemesan.",
    ].join("\n");
  }

  // 5. Produk / katalog / hadiah / acara / bujet
  if (
    hasAny(q, [
      "hadiah apa",
      "produk",
      "katalog",
      "tersedia",
      "jual apa",
      "buket",
      "hampers",
      "kotak kado",
      "wisuda",
      "ulang tahun",
      "ultah",
      "syukuran",
      "corporate",
      "bujet",
      "budget",
      "murah",
      "harga",
      "rekomendasi",
    ])
  ) {
    if (hasAny(q, ["wisuda", "kelulusan"])) {
      return [
        "Untuk momen Wisuda, berikut beberapa pilihan siap beli yang populer:",
        "- Buket Mawar Simple Elegance (Rp85.000)",
        "- Buket Wisuda Mawar Merah Klasik (Rp150.000)",
        "- Buket Boneka Kelulusan Bear (Rp220.000)",
        "- Buket Bunga Meja Perayaan Anggun (Rp320.000)",
        "Kamu juga bisa merakit buket wisuda sendiri di menu Rakit Kadomu.",
      ].join("\n");
    }

    if (hasAny(q, ["ulang tahun", "ultah", "sweet 17"])) {
      return [
        "Untuk hadiah Ulang Tahun, kami punya beberapa pilihan siap beli:",
        "- Buket Mawar Simple Elegance (Rp85.000)",
        "- Kotak Kado Ceria Mini (Rp95.000)",
        "- Hampers Snack & Cokelat Ultah Ceria (Rp280.000)",
        "- Buket Mewah Sweet 17 Pink Rose Deluxe (Rp550.000)",
        "Semua produk bisa dilihat di menu Katalog Hadiah atau dirakit custom di Rakit Kadomu.",
      ].join("\n");
    }

    if (hasAny(q, ["hampers", "syukuran", "corporate"])) {
      return [
        "Pilihan Hampers siap beli kami mulai Rp180.000 hingga Rp650.000:",
        "- Hampers Mini Syukuran Manis (Rp180.000)",
        "- Hampers Snack & Cokelat Ultah Ceria (Rp280.000)",
        "- Hampers Spesial Corporate Acara Eksekutif (Rp650.000)",
        "Kamu juga bisa merakit Hampers M (mulai Rp150.000) atau Hampers L (mulai Rp250.000) di menu Rakit Kadomu.",
      ].join("\n");
    }

    if (hasAny(q, ["100", "murah", "hemat", "terjangkau"])) {
      return [
        "Untuk bujet di bawah Rp100.000, tersedia:",
        "- Buket Mawar Simple Elegance (Rp85.000)",
        "- Kotak Kado Ceria Mini (Rp95.000)",
        "Kamu juga bisa memanfaatkan filter rentang bujet di menu Katalog Hadiah atau mengatur isi sesuai bujet di Rakit Kadomu.",
      ].join("\n");
    }

    return [
      "Di Florist & Hampers tersedia produk siap beli dan layanan rakit custom:",
      "- Buket siap beli mulai Rp85.000 - Rp550.000 (contoh: Buket Mawar Simple Elegance Rp85.000, Buket Wisuda Mawar Merah Klasik Rp150.000, Buket Boneka Kelulusan Bear Rp220.000).",
      "- Kotak kado siap beli mulai Rp95.000 (Kotak Kado Ceria Mini).",
      "- Hampers siap beli mulai Rp180.000 - Rp650.000 (contoh: Hampers Mini Syukuran Manis Rp180.000, Hampers Corporate Rp650.000).",
      "Kamu bisa memfilter berdasarkan acara & bujet di Katalog Hadiah, atau merakit sendiri di menu Rakit Kadomu.",
    ].join("\n");
  }

  // 6. Cara pemesanan, login, & pembayaran
  if (
    hasAny(q, [
      "bayar",
      "pembayaran",
      "metode",
      "qris",
      "gopay",
      "ovo",
      "shopeepay",
      "transfer",
      "virtual account",
      "midtrans",
      "checkout",
      "cara pesan",
      "cara order",
      "cara beli",
      "login",
      "daftar",
      "akun",
    ])
  ) {
    return [
      "Cara memesan dan membayar di Florist & Hampers:",
      "- Pilih produk di Katalog Hadiah atau buat rangkaian sendiri di Rakit Kadomu, lalu masukkan ke Keranjang.",
      "- Masuk (login) atau daftar akun pembeli terlebih dahulu untuk lanjut ke Checkout.",
      "- Pembayaran diproses aman via Midtrans Snap (mendukung QRIS, GoPay, OVO, ShopeePay, Virtual Account BCA/Mandiri/BNI/BRI, dan Kartu Kredit).",
      "Setelah checkout, stok dan kuota tanggal kirim ditahan selama 60 menit untuk menyelesaikan pembayaran.",
    ].join("\n");
  }

  // 7. Kartu ucapan
  if (hasAny(q, ["kartu", "ucapan", "pesan singkat", "catatan"])) {
    return "Kartu ucapan sudah termasuk gratis! Kamu bisa menulis pesan pribadi (maksimal 200 karakter) langsung di langkah 4 menu Rakit Kadomu atau saat mengisi form di halaman Checkout.";
  }

  // 8. Jam operasional
  if (hasAny(q, ["jam buka", "jam layanan", "operasional", "buka jam", "tutup jam"])) {
    return "Toko online dan admin WhatsApp Florist & Hampers melayani setiap hari (Senin-Minggu) pukul 08.00-18.00 WIB, dengan jadwal pengantaran kurir pukul 09.00-17.00 WIB.";
  }

  // 9. Substitusi bunga / bahan
  if (hasAny(q, ["substitusi", "ganti bunga", "stok kosong", "habis"])) {
    return "Kami tidak pernah mengganti isi rangkaian secara diam-diam. Jika ada bunga atau bahan yang bermasalah setelah dibayar, admin akan menghubungi kamu terlebih dahulu untuk persetujuan penggantian yang sepadan atau pengembalian selisih dana.";
  }

  // 10. Sapaan & ucapan terima kasih
  if (hasAny(q, ["terima kasih", "makasih", "thanks", "thank you", "thx"])) {
    return "Sama-sama! Senang bisa membantu. Kalau masih ada pertanyaan soal buket, hampers, Rakit Kadomu, atau pengiriman, langsung tulis saja di sini ya.";
  }

  if (
    hasAny(q, ["halo", "hai", "hello", "hi", "pagi", "siang", "sore", "malam", "permisi", "assalamualaikum"]) &&
    q.length <= 40
  ) {
    return "Halo! Selamat datang di Florist & Hampers Studio. Ada yang bisa saya bantu hari ini? Kamu bisa tanya seputar produk & harga, cara Rakit Kadomu, ongkos kirim, pembayaran, atau cara lacak pesanan.";
  }

  // 11. Jawaban default ramah
  return [
    "Saya belum menemukan info spesifik untuk pertanyaan itu, tapi saya siap bantu menjawab seputar:",
    "- Daftar produk siap beli (buket, kotak kado, hampers) & harga",
    "- Cara merakit sendiri di menu Rakit Kadomu",
    "- Tarif ongkos kirim per zona & jadwal pengiriman H+1",
    "- Metode pembayaran & cara lacak pesanan",
    "Jika kamu butuh bantuan khusus atau ingin bertanya langsung ke tim kami, silakan klik tombol WhatsApp Admin di bawah ya.",
    "[[ADMIN]]",
  ].join("\n");
}
