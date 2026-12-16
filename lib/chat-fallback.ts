// Responder cadangan berbasis pengetahuan resmi toko (lib/chat-knowledge.ts).
// Dipakai saat GEMINI_API_KEY belum dikonfigurasi atau layanan Gemini sedang tidak tersedia
// agar fitur chat cepat tetap bisa menjawab beragam pertanyaan secara spesifik dan natural.

export type ChatHistoryMsg = {
  role: "user" | "assistant";
  content: string;
};

interface CatalogItem {
  name: string;
  price: number;
  category: "buket" | "kotak-kado" | "hampers";
  occasions: string[];
  tags: string[];
}

const CATALOG_ITEMS: CatalogItem[] = [
  {
    name: "Buket Mawar Simple Elegance",
    price: 85000,
    category: "buket",
    occasions: ["wisuda", "ulang-tahun", "romantis"],
    tags: ["mawar", "merah", "bunga", "baby breath", "minimalis", "simple", "murah"],
  },
  {
    name: "Kotak Kado Ceria Mini",
    price: 95000,
    category: "kotak-kado",
    occasions: ["ulang-tahun", "teman"],
    tags: ["kotak", "kado", "boneka", "cokelat", "pita", "mini", "murah"],
  },
  {
    name: "Buket Wisuda Mawar Merah Klasik",
    price: 150000,
    category: "buket",
    occasions: ["wisuda", "romantis"],
    tags: ["mawar", "merah", "bunga", "wisuda", "klasik", "hitam", "emas"],
  },
  {
    name: "Hampers Mini Syukuran Manis",
    price: 180000,
    category: "hampers",
    occasions: ["syukuran", "acara", "keluarga"],
    tags: ["hampers", "keranjang", "camilan", "snack", "syukuran", "mini"],
  },
  {
    name: "Buket Boneka Kelulusan Bear",
    price: 220000,
    category: "buket",
    occasions: ["wisuda"],
    tags: ["boneka", "beruang", "bear", "toga", "wisuda", "balon", "bunga"],
  },
  {
    name: "Hampers Snack & Cokelat Ultah Ceria",
    price: 280000,
    category: "hampers",
    occasions: ["ulang-tahun", "teman"],
    tags: ["hampers", "snack", "cokelat", "balon", "ultah", "ulang tahun"],
  },
  {
    name: "Buket Bunga Meja Perayaan Anggun",
    price: 320000,
    category: "buket",
    occasions: ["syukuran", "acara", "wisuda", "keluarga"],
    tags: ["bunga", "meja", "vas", "kayu", "estetik", "anggun", "perayaan"],
  },
  {
    name: "Buket Mewah Sweet 17 Pink Rose Deluxe",
    price: 550000,
    category: "buket",
    occasions: ["ulang-tahun", "romantis"],
    tags: ["mawar", "pink", "rose", "mewah", "sweet 17", "lampu", "led", "pita", "jumbo", "besar"],
  },
  {
    name: "Hampers Spesial Corporate Acara Eksekutif",
    price: 650000,
    category: "hampers",
    occasions: ["corporate", "acara", "syukuran"],
    tags: ["hampers", "corporate", "eksekutif", "kantor", "teh", "madu", "cokelat", "diffuser", "premium"],
  },
];

function formatRp(amount: number): string {
  return "Rp" + amount.toLocaleString("id-ID");
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s+-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Cocokkan kata utuh atau frasa agar kata pendek ("wa", "cs", "hi") tidak salah tangkap substring.
function hasWord(text: string, term: string): boolean {
  const re = new RegExp(`(^|\\s)${escapeRegex(term)}($|\\s)`, "i");
  return re.test(text);
}

function hasAnyWord(text: string, terms: string[]): boolean {
  return terms.some((t) => hasWord(text, t));
}

function hasAnyPhrase(text: string, phrases: string[]): boolean {
  return phrases.some((p) => (p.includes(" ") ? text.includes(p) : hasWord(text, p)));
}

// Ekstrak angka bujet dari kalimat seperti "100rb", "150 ribu", "200k", "300000", "250.000".
function extractBudget(raw: string): number | null {
  const cleaned = raw.toLowerCase().replace(/\./g, "").replace(/,/g, "");
  const rbMatch = cleaned.match(/(\d{2,4})\s*(rb|ribu|k)\b/);
  if (rbMatch) {
    const val = parseInt(rbMatch[1], 10) * 1000;
    if (val >= 30000 && val <= 10000000) return val;
  }
  const fullMatch = cleaned.match(/\b(\d{5,7})\b/);
  if (fullMatch) {
    const val = parseInt(fullMatch[1], 10);
    if (val >= 30000 && val <= 10000000) return val;
  }
  return null;
}

function getPreviousUserContext(history: ChatHistoryMsg[]): string {
  const prevUsers = history.filter((m) => m.role === "user");
  if (prevUsers.length < 2) return "";
  return normalize(prevUsers[prevUsers.length - 2].content);
}

function getLastAssistantText(history: ChatHistoryMsg[]): string {
  const prevAsst = history.filter((m) => m.role === "assistant");
  if (prevAsst.length === 0) return "";
  return normalize(prevAsst[prevAsst.length - 1].content);
}

export function generateFallbackReply(
  userMessage: string,
  history: ChatHistoryMsg[] = []
): string {
  const q = normalize(userMessage);
  const prevUser = getPreviousUserContext(history);
  const lastAsst = getLastAssistantText(history);

  // 0. Ucapan terima kasih / penutup
  if (
    hasAnyPhrase(q, [
      "terima kasih",
      "makasih",
      "makasi",
      "thanks",
      "thank you",
      "thx",
      "oke sip",
      "oke makasih",
      "baik terima kasih",
    ]) ||
    (hasAnyWord(q, ["oke", "ok", "sip", "siap", "mantap"]) && q.length <= 15)
  ) {
    return "Sama-sama! Senang bisa membantu. Kalau masih ada pertanyaan lain soal katalog hadiah, Rakit Kadomu, ongkir, atau pembayaran, langsung tulis saja di sini ya.";
  }

  // 1. Sapaan singkat saja
  if (
    hasAnyPhrase(q, [
      "halo",
      "hallo",
      "hai",
      "hello",
      "hi",
      "selamat pagi",
      "selamat siang",
      "selamat sore",
      "selamat malam",
      "pagi",
      "siang",
      "sore",
      "malam",
      "permisi",
      "assalamualaikum",
      "p",
      "tes",
      "test",
    ]) &&
    q.split(" ").length <= 4 &&
    !hasAnyPhrase(q, ["harga", "ongkir", "rakit", "lacak", "buket", "hampers", "kado", "bayar", "pesan"])
  ) {
    return "Halo! Selamat datang di Florist & Hampers Studio. Kamu lagi cari hadiah untuk acara apa nih? Aku bisa bantu info produk & harga, cara Rakit Kadomu, ongkos kirim, pembayaran, atau lacak pesanan.";
  }

  // 2. Keluhan kerusakan / video unboxing -> [[ADMIN]]
  if (
    hasAnyPhrase(q, [
      "rusak",
      "komplain",
      "kecewa",
      "pecah",
      "layu",
      "unboxing",
      "kompensasi",
      "cacat",
      "salah kirim",
      "kurang barang",
    ])
  ) {
    return [
      "Mohon maaf atas ketidaknyamanannya. Jika kado tiba dalam kondisi rusak, silakan kirimkan bukti video unboxing tanpa jeda maksimal 2 jam setelah paket diterima agar tim kami bisa memproses penggantian atau kompensasi.",
      "Silakan langsung klik tombol WhatsApp Admin di bawah supaya segera ditangani ya.",
      "[[ADMIN]]",
    ].join("\n");
  }

  // 3. Refund / pembatalan -> [[ADMIN]]
  if (
    hasAnyPhrase(q, [
      "refund",
      "kembali uang",
      "kembalikan uang",
      "uang kembali",
      "batal",
      "batalkan",
      "cancel",
      "pembatalan",
    ])
  ) {
    return [
      "Untuk pesanan yang belum dibayar, pesanan akan otomatis batal tanpa biaya setelah melewati batas waktu bayar 60 menit.",
      "Jika pembayaran sudah berhasil, pembatalan/refund tidak dapat dilakukan mandiri di website dan hanya bisa diproses admin jika pesanan belum masuk tahap Sedang Dirangkai. Silakan hubungi admin lewat tombol WhatsApp di bawah ya.",
      "[[ADMIN]]",
    ].join("\n");
  }

  // 4. Permintaan bicara ke admin, nego, diskon, pesanan besar, ubah pesanan -> [[ADMIN]]
  if (
    hasAnyPhrase(q, [
      "admin",
      "manusia",
      "orang asli",
      "customer service",
      "cs",
      "whatsapp",
      "wa",
      "nomor wa",
      "no wa",
      "hubungi",
      "kontak",
      "nego",
      "diskon",
      "potongan harga",
      "voucher",
      "promo",
      "borongan",
      "grosir",
      "pesanan besar",
      "partai besar",
      "ubah pesanan",
      "edit pesanan",
      "ganti alamat",
      "ganti tanggal",
    ])
  ) {
    return [
      "Untuk bantuan langsung, permintaan khusus, nego/pesanan dalam jumlah besar, atau perubahan data pesanan, kamu bisa langsung chat admin kami (aktif setiap hari 08.00-18.00 WIB).",
      "Klik tombol WhatsApp Admin di bawah ini ya.",
      "[[ADMIN]]",
    ].join("\n");
  }

  // 5. Lacak pesanan / status pesanan
  if (
    hasAnyPhrase(q, [
      "lacak",
      "tracking",
      "track",
      "status pesanan",
      "pesanan saya",
      "cek pesanan",
      "cek order",
      "kode pesanan",
      "sampai mana",
      "sudah dikirim",
    ])
  ) {
    return [
      "Untuk mengecek status pesananmu, ada 2 cara praktis:",
      "- Kalau sudah login, buka menu Profil lalu klik tombol Lacak Pesanan di daftar riwayat pesananmu.",
      "- Atau buka menu Lacak Pesanan di bagian atas website, lalu masukkan kode pesanan (contoh: KD-261124-A7K2) beserta 4 digit terakhir nomor HP pemesan.",
    ].join("\n");
  }

  // 6. Pertanyaan tentang alamat / lokasi toko / pickup
  if (
    hasAnyPhrase(q, [
      "alamat toko",
      "lokasi toko",
      "lokasi",
      "dimana",
      "di mana",
      "toko offline",
      "datang langsung",
      "ambil sendiri",
      "pickup",
      "pick up",
      "kota mana",
      "daerah mana",
    ])
  ) {
    return [
      "Florist & Hampers Studio melayani pemesanan online dengan pengiriman kurir terjadwal sesuai 3 zona (Zona A radius 5 km, Zona B 5-15 km, dan Zona C >15 km).",
      "Jika kamu ingin menanyakan titik lokasi studio atau pengambilan langsung, silakan hubungi admin lewat WhatsApp di bawah ya.",
      "[[ADMIN]]",
    ].join("\n");
  }

  // 7. Pertanyaan spesifik COD / bayar di tempat
  if (hasAnyPhrase(q, ["cod", "bayar di tempat", "bayar ditempat", "cash", "tunai"])) {
    return "Saat ini kami belum menyediakan pembayaran COD (bayar di tempat). Semua pembayaran diproses secara online dan aman lewat Midtrans Snap, mendukung QRIS, GoPay, OVO, ShopeePay, Virtual Account (BCA, Mandiri, BNI, BRI), dan Kartu Kredit.";
  }

  // 8. Pertanyaan spesifik metode pembayaran (QRIS / E-Wallet / VA / Bank / Batas Waktu)
  if (hasAnyPhrase(q, ["qris", "gopay", "ovo", "shopeepay", "dana", "ewallet", "e-wallet"])) {
    return "Ya, kami mendukung pembayaran lewat QRIS, GoPay, OVO, dan ShopeePay secara otomatis melalui Midtrans Snap saat checkout. Harga yang tampil sebelum bayar sudah final (subtotal + ongkir) tanpa biaya tersembunyi.";
  }

  if (hasAnyPhrase(q, ["virtual account", "va", "transfer", "bca", "mandiri", "bni", "bri", "bank", "rekening"])) {
    return "Pembayaran transfer tersedia melalui Virtual Account (BCA, Mandiri, BNI, dan BRI) via Midtrans Snap, sehingga verifikasi pembayaran berjalan otomatis tanpa perlu kirim bukti transfer manual.";
  }

  if (hasAnyPhrase(q, ["kartu kredit", "credit card", "visa", "mastercard"])) {
    return "Pembayaran menggunakan Kartu Kredit tersedia melalui Midtrans Snap di halaman Checkout.";
  }

  if (hasAnyPhrase(q, ["batas waktu", "expired", "kedaluwarsa", "kadaluarsa", "berapa lama bayar"])) {
    return "Setelah pesanan dibuat di halaman Checkout, stok produk dan kuota tanggal kirim akan ditahan selama 60 menit. Jika belum dibayar dalam 60 menit, pesanan otomatis kedaluwarsa (EXPIRED) dan stok/slot dilepas kembali.";
  }

  // 9. Pertanyaan spesifik jadwal / same-day / kuota / jam antar / ongkir
  if (hasAnyPhrase(q, ["same day", "sameday", "hari ini", "sekarang juga", "mendadak", "buru buru", "ekspres", "express"])) {
    return "Saat ini belum tersedia pengiriman di hari yang sama (same-day). Pemesanan minimal H+1 (1 hari sebelum tanggal kirim) agar rangkaian bunga dan kado bisa disiapkan dengan teliti.";
  }

  if (hasAnyPhrase(q, ["kuota", "slot", "penuh", "tanggal tutup", "tanggal merah"])) {
    return "Setiap tanggal pengiriman memiliki kuota harian terbatas (default 10 pesanan per hari) untuk menjaga kualitas rangkaian. Jika suatu tanggal sudah penuh atau ditutup, tanggal tersebut tidak dapat dipilih saat checkout dan kamu bisa memilih tanggal tersedia berikutnya.";
  }

  if (hasAnyPhrase(q, ["jam antar", "jam kirim", "jam berapa sampai", "kapan sampai", "berapa lama sampai", "estimasi sampai"])) {
    return "Pengantaran dilakukan setiap hari pada pukul 09.00-17.00 WIB sesuai tanggal kirim yang kamu pilih (minimal H+1). Jam tiba spesifik mengikuti rute kurir pada hari pengantaran.";
  }

  if (
    hasAnyPhrase(q, [
      "ongkir",
      "ongkos kirim",
      "biaya kirim",
      "tarif kirim",
      "zona",
      "pengiriman",
      "kirim",
      "kurir",
      "antar",
      "h+1",
    ])
  ) {
    if (hasAnyPhrase(q, ["zona a"])) {
      return "Tarif Zona A (dalam kota radius 5 km) adalah Rp10.000 flat. Pengantaran minimal H+1 setiap hari pukul 09.00-17.00 WIB.";
    }
    if (hasAnyPhrase(q, ["zona b"])) {
      return "Tarif Zona B (sekitar kota radius 5-15 km) adalah Rp20.000 flat. Pengantaran minimal H+1 setiap hari pukul 09.00-17.00 WIB.";
    }
    if (hasAnyPhrase(q, ["zona c", "luar kota", "luar wilayah"])) {
      return "Tarif Zona C (luar wilayah kota lebih dari 15 km) adalah Rp35.000 flat. Pengantaran minimal H+1 setiap hari pukul 09.00-17.00 WIB.";
    }
    return [
      "Tarif ongkos kirim kami flat sesuai zona pengiriman:",
      "- Zona A (dalam kota radius 5 km): Rp10.000",
      "- Zona B (sekitar kota radius 5-15 km): Rp20.000",
      "- Zona C (luar wilayah >15 km): Rp35.000",
      "Pemesanan minimal H+1 (belum tersedia same-day) dengan pengantaran pukul 09.00-17.00 WIB.",
    ].join("\n");
  }

  // 10. Kartu ucapan
  if (hasAnyPhrase(q, ["kartu ucapan", "kartu", "ucapan", "greeting card", "tulis pesan"])) {
    return "Kartu ucapan sudah termasuk gratis! Kamu bisa menulis pesan pribadi (opsional, maksimal 200 karakter) di langkah ke-4 menu Rakit Kadomu atau langsung di formulir halaman Checkout.";
  }

  // 11. Jam operasional
  if (hasAnyPhrase(q, ["jam buka", "jam operasional", "jam layanan", "operasional", "buka jam", "tutup jam", "hari minggu", "weekend", "sabtu", "minggu"])) {
    return "Toko online dan admin WhatsApp Florist & Hampers buka setiap hari (Senin-Minggu) pukul 08.00-18.00 WIB, sedangkan jadwal pengantaran kurir berlangsung pukul 09.00-17.00 WIB.";
  }

  // 12. Pertanyaan bunga asli/segar, substitusi, kesesuaian foto
  if (hasAnyPhrase(q, ["bunga asli", "bunga segar", "asli atau palsu", "mirip foto", "sama persis", "sesuai foto", "substitusi", "ganti bunga"])) {
    return "Kami menggunakan bunga segar pilihan. Karena bunga segar adalah produk alami, ukuran kuncup dan gradasi warna dapat sedikit bervariasi secara natural dari foto ilustrasi. Jika ada bahan yang bermasalah setelah dibayar, kami tidak pernah menggantinya diam-diam—admin akan menghubungi kamu dulu untuk persetujuan.";
  }

  // 13. Rakit Kadomu — detail wadah, komponen, atau langkah
  if (
    hasAnyPhrase(q, [
      "rakit",
      "custom",
      "kustom",
      "merakit",
      "susun sendiri",
      "buat sendiri",
      "bikin sendiri",
      "wadah",
      "ukuran",
      "size",
      "kapasitas",
      "komponen",
      "isian",
      "dekorasi",
      "kanvas",
      "buket s",
      "buket m",
      "buket l",
      "kotak kado s",
      "kotak kado m",
      "hampers m",
      "hampers l",
    ])
  ) {
    if (hasAnyPhrase(q, ["wadah", "ukuran", "size", "kapasitas", "buket s", "buket m", "buket l", "kotak kado s", "kotak kado m", "hampers m", "hampers l"])) {
      return [
        "Pilihan wadah, harga dasar, dan kapasitas di menu Rakit Kadomu:",
        "- Buket: S (Rp75.000, 3-5 unit), M (Rp125.000, 5-10 unit), L (Rp200.000, 8-15 unit)",
        "- Kotak Kado: S (Rp60.000, 2-4 unit), M (Rp110.000, 4-8 unit)",
        "- Hampers: M (Rp150.000, 6-12 unit), L (Rp250.000, 10-20 unit)",
        "Total harga otomatis dihitung dari harga dasar wadah ditambah komponen yang kamu pilih.",
      ].join("\n");
    }

    if (hasAnyPhrase(q, ["komponen", "isian", "isi apa", "dekorasi", "tambahan"])) {
      return [
        "Pilihan komponen di menu Rakit Kadomu:",
        "- Isi utama: Mawar Merah Rp8.000 (1 unit), Mawar Pink Rp8.000 (1 unit), Baby's Breath Rp5.000 (1 unit), Cokelat Silverqueen Rp15.000 (1 unit), Boneka Mini Beruang Rp25.000 (2 unit), Snack Box Mini Spesial Rp30.000 (2 unit).",
        "- Dekorasi tambahan (tidak mengurangi kapasitas): Balon Foil Mini Karakter Rp10.000 dan Pita Satin Premium Gold/Silver Rp7.000.",
      ].join("\n");
    }

    return [
      "Di menu Rakit Kadomu kamu bisa menyusun buket, kotak kado, atau hampers sendiri dalam 5 langkah:",
      "- Pilih wadah & ukuran (Buket S/M/L, Kotak Kado S/M, atau Hampers M/L).",
      "- Pilih & tata komponen isi (mawar, baby's breath, cokelat, boneka, snack) di kanvas dengan meteran kapasitas otomatis.",
      "- Tambahkan dekorasi opsional (balon foil atau pita satin) tanpa mengurangi kapasitas.",
      "- Tulis kartu ucapan gratis (maks. 200 karakter).",
      "- Cek ringkasan & total harga otomatis, lalu masukkan ke Keranjang.",
    ].join("\n");
  }

  // 14. Pertanyaan berdasarkan angka bujet (misal: "bujet 150rb", "punya uang 200 ribu", "dibawah 300k")
  const budget = extractBudget(userMessage);
  if (budget !== null) {
    const affordable = CATALOG_ITEMS.filter((p) => p.price <= budget);
    if (affordable.length > 0) {
      const top = affordable.slice(-4).reverse();
      return [
        `Dengan bujet sekitar ${formatRp(budget)}, berikut pilihan siap beli yang pas buat kamu:`,
        ...top.map((p) => `- ${p.name} (${formatRp(p.price)})`),
        "Kamu juga bisa merakit kado sendiri sesuai bujet di menu Rakit Kadomu (wadah mulai Rp60.000).",
      ].join("\n");
    }
    return `Produk siap beli kami mulai dari Rp85.000 (Buket Mawar Simple Elegance) dan Rp95.000 (Kotak Kado Ceria Mini). Untuk bujet lebih fleksibel, kamu bisa coba menu Rakit Kadomu dengan wadah mulai Rp60.000.`;
  }

  // 15. Pertanyaan komponen/item spesifik (mawar, boneka, cokelat, snack, balon, pita, bunga meja)
  if (hasAnyPhrase(q, ["mawar", "rose", "baby breath", "babys breath"])) {
    return [
      "Untuk pilihan bunga mawar, tersedia produk siap beli maupun satuan di Rakit Kadomu:",
      "- Siap beli: Buket Mawar Simple Elegance (Rp85.000), Buket Wisuda Mawar Merah Klasik (Rp150.000), Buket Mewah Sweet 17 Pink Rose Deluxe (Rp550.000).",
      "- Komponen Rakit Kadomu: Mawar Merah Rp8.000/unit, Mawar Pink Rp8.000/unit, dan Baby's Breath Rp5.000/unit.",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["boneka", "beruang", "bear"])) {
    return [
      "Pilihan hadiah dengan boneka yang tersedia:",
      "- Kotak Kado Ceria Mini Rp95.000 (berisi boneka mini dan cokelat).",
      "- Buket Boneka Kelulusan Bear Rp220.000 (beruang toga wisuda, bunga, dan balon).",
      "- Di menu Rakit Kadomu, kamu juga bisa menambahkan Boneka Mini Beruang seharga Rp25.000 (2 unit).",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["cokelat", "coklat", "silverqueen", "snack", "camilan"])) {
    return [
      "Pilihan hadiah dengan cokelat & snack:",
      "- Kotak Kado Ceria Mini Rp95.000 (boneka mini + cokelat).",
      "- Hampers Mini Syukuran Manis Rp180.000 (aneka camilan premium).",
      "- Hampers Snack & Cokelat Ultah Ceria Rp280.000.",
      "- Di Rakit Kadomu juga tersedia Cokelat Silverqueen Rp15.000 (1 unit) dan Snack Box Mini Spesial Rp30.000 (2 unit).",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["balon", "pita"])) {
    return "Balon Foil Mini Karakter (Rp10.000) dan Pita Satin Premium Gold/Silver (Rp7.000) tersedia sebagai dekorasi tambahan di menu Rakit Kadomu, dan tidak mengurangi kapasitas unit wadah.";
  }

  // 16. Pertanyaan berdasarkan acara atau penerima hadiah
  if (hasAnyPhrase(q, ["wisuda", "kelulusan", "sidang", "sempro", "skripsi"])) {
    return [
      "Rekomendasi hadiah untuk momen Wisuda / Kelulusan:",
      "- Buket Mawar Simple Elegance (Rp85.000)",
      "- Buket Wisuda Mawar Merah Klasik (Rp150.000)",
      "- Buket Boneka Kelulusan Bear (Rp220.000)",
      "- Buket Bunga Meja Perayaan Anggun (Rp320.000)",
      "Kamu juga bisa filter acara Wisuda di Katalog Hadiah atau merakit sendiri di Rakit Kadomu.",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["ulang tahun", "ultah", "birthday", "sweet 17", "hbd"])) {
    return [
      "Rekomendasi hadiah untuk Ulang Tahun:",
      "- Buket Mawar Simple Elegance (Rp85.000)",
      "- Kotak Kado Ceria Mini (Rp95.000)",
      "- Hampers Snack & Cokelat Ultah Ceria (Rp280.000)",
      "- Buket Mewah Sweet 17 Pink Rose Deluxe (Rp550.000)",
      "Semua sudah termasuk kartu ucapan gratis yang bisa kamu tulis sendiri.",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["pacar", "pasangan", "cewek", "cowok", "gebetan", "romantis", "anniversary", "valentine", "istri", "suami"])) {
    return [
      "Untuk hadiah spesial buat pasangan, beberapa pilihan favorit kami:",
      "- Buket Mawar Simple Elegance (Rp85.000) untuk kesan manis dan minimalis.",
      "- Buket Wisuda Mawar Merah Klasik (Rp150.000) dengan balutan hitam-emas elegan.",
      "- Buket Mewah Sweet 17 Pink Rose Deluxe (Rp550.000) berisi mawar pink premium & lampu LED peri.",
      "Mau lebih personal? Kamu bisa pilih sendiri kombinasi mawar, cokelat, dan boneka di menu Rakit Kadomu.",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["ibu", "mama", "ayah", "orang tua", "guru", "dosen", "syukuran", "corporate", "kantor", "rekan", "bos", "perayaan", "nikah", "wedding"])) {
    return [
      "Untuk hadiah acara formal, keluarga, dosen, atau rekan kerja, ini pilihan yang cocok:",
      "- Hampers Mini Syukuran Manis (Rp180.000)",
      "- Buket Bunga Meja Perayaan Anggun (Rp320.000) dalam vas kotak kayu estetik",
      "- Hampers Spesial Corporate Acara Eksekutif (Rp650.000) berisi teh artisan, madu, cokelat, dan diffuser.",
    ].join("\n");
  }

  // 17. Pertanyaan spesifik kategori: Kotak Kado, Hampers, atau Buket
  if (hasAnyPhrase(q, ["kotak kado", "gift box", "box kado"])) {
    return [
      "Untuk kategori Kotak Kado:",
      "- Siap beli: Kotak Kado Ceria Mini Rp95.000 (boneka mini + cokelat + pita).",
      "- Rakit custom: Kotak Kado S (harga dasar Rp60.000, isi 2-4 unit) dan Kotak Kado M (harga dasar Rp110.000, isi 4-8 unit).",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["hampers", "parcel", "parsel"])) {
    return [
      "Pilihan Hampers yang tersedia di toko kami:",
      "- Hampers Mini Syukuran Manis (Rp180.000)",
      "- Hampers Snack & Cokelat Ultah Ceria (Rp280.000)",
      "- Hampers Spesial Corporate Acara Eksekutif (Rp650.000)",
      "Kamu juga bisa merakit Hampers M (mulai Rp150.000) atau Hampers L (mulai Rp250.000) di menu Rakit Kadomu.",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["buket", "bouquet", "bunga"]) && !hasAnyPhrase(q, ["hadiah apa", "tersedia", "katalog"])) {
    return [
      "Pilihan Buket siap beli kami mulai Rp85.000 sampai Rp550.000:",
      "- Buket Mawar Simple Elegance (Rp85.000)",
      "- Buket Wisuda Mawar Merah Klasik (Rp150.000)",
      "- Buket Boneka Kelulusan Bear (Rp220.000)",
      "- Buket Bunga Meja Perayaan Anggun (Rp320.000)",
      "- Buket Mewah Sweet 17 Pink Rose Deluxe (Rp550.000)",
      "Atau kamu bisa rakit buket sendiri (Buket S/M/L) di menu Rakit Kadomu.",
    ].join("\n");
  }

  // 18. Pertanyaan murah / paling mahal / termurah / termahal
  if (hasAnyPhrase(q, ["termurah", "paling murah", "murah", "hemat", "terjangkau"])) {
    return [
      "Produk siap beli paling terjangkau kami berada di bawah Rp100.000:",
      "- Buket Mawar Simple Elegance (Rp85.000)",
      "- Kotak Kado Ceria Mini (Rp95.000)",
      "Kamu juga bisa mengatur isi sendiri sesuai bujet di menu Rakit Kadomu (wadah mulai Rp60.000).",
    ].join("\n");
  }

  if (hasAnyPhrase(q, ["termahal", "paling mahal", "mewah", "premium", "eksklusif", "deluxe"])) {
    return [
      "Pilihan hadiah premium / eksklusif kami di atas Rp500.000:",
      "- Buket Mewah Sweet 17 Pink Rose Deluxe (Rp550.000) dengan mawar pink import & lampu LED peri.",
      "- Hampers Spesial Corporate Acara Eksekutif (Rp650.000) dengan teh artisan, madu, cokelat, dan aroma diffuser.",
    ].join("\n");
  }

  // 19. Katalog umum / hadiah apa saja / daftar harga / rekomendasi umum
  if (
    hasAnyPhrase(q, [
      "hadiah apa",
      "produk",
      "katalog",
      "tersedia",
      "jual apa",
      "daftar harga",
      "list harga",
      "harga",
      "rekomendasi",
      "kado",
      "hadiah",
      "bujet",
      "budget",
    ])
  ) {
    return [
      "Di Florist & Hampers tersedia produk siap beli dan layanan rakit custom:",
      "- Buket siap beli mulai Rp85.000 - Rp550.000 (contoh: Buket Mawar Simple Elegance Rp85.000, Buket Wisuda Mawar Merah Klasik Rp150.000, Buket Boneka Kelulusan Bear Rp220.000).",
      "- Kotak kado siap beli mulai Rp95.000 (Kotak Kado Ceria Mini).",
      "- Hampers siap beli mulai Rp180.000 - Rp650.000 (contoh: Hampers Mini Syukuran Manis Rp180.000, Hampers Corporate Rp650.000).",
      "Kamu bisa memfilter berdasarkan acara & bujet di Katalog Hadiah, atau merakit sendiri di menu Rakit Kadomu.",
    ].join("\n");
  }

  // 20. Akun / login / daftar / cara pesan / pembayaran umum
  if (hasAnyPhrase(q, ["login", "masuk", "daftar", "registrasi", "akun", "tanpa akun", "guest"])) {
    return "Untuk memilih katalog, merakit kado, dan melanjutkan ke Checkout, kamu perlu masuk (login) atau mendaftar akun pembeli dulu lewat menu Masuk / Daftar. Dengan akun pembeli, semua riwayat pesananmu otomatis tersimpan di halaman Profil sehingga mudah dilacak.";
  }

  if (
    hasAnyPhrase(q, [
      "cara pesan",
      "cara order",
      "cara beli",
      "gimana pesan",
      "gimana beli",
      "checkout",
      "bayar",
      "pembayaran",
      "metode",
      "midtrans",
      "keranjang",
    ])
  ) {
    return [
      "Cara memesan dan membayar di Florist & Hampers:",
      "- Login atau daftar akun pembeli, lalu pilih produk di Katalog Hadiah atau rakit sendiri di Rakit Kadomu.",
      "- Masukkan ke Keranjang, lalu isi data penerima, alamat, zona kirim, tanggal kirim (minimal H+1), dan kartu ucapan gratis di halaman Checkout.",
      "- Selesaikan pembayaran dalam 60 menit melalui Midtrans Snap (QRIS, GoPay, OVO, ShopeePay, Virtual Account BCA/Mandiri/BNI/BRI, atau Kartu Kredit).",
    ].join("\n");
  }

  // 21. Follow-up pendek berdasarkan konteks percakapan sebelumnya
  if (q.split(" ").length <= 5 && (prevUser || lastAsst)) {
    if (hasAnyPhrase(q, ["lainnya", "ada lagi", "selain itu", "contoh lain"])) {
      return [
        "Selain yang tadi, ini beberapa pilihan lain dari katalog kami:",
        "- Buket Bunga Meja Perayaan Anggun (Rp320.000)",
        "- Hampers Snack & Cokelat Ultah Ceria (Rp280.000)",
        "- Buket Mewah Sweet 17 Pink Rose Deluxe (Rp550.000)",
        "Kamu bisa lihat katalog lengkapnya di menu Katalog Hadiah atau berkreasi di menu Rakit Kadomu.",
      ].join("\n");
    }
    if (hasAnyPhrase(q, ["caranya", "gimana", "bagaimana", "langkahnya"])) {
      if (lastAsst.includes("rakit") || prevUser.includes("rakit")) {
        return "Langsung buka menu Rakit Kadomu di bagian atas website, pilih wadah (Buket/Kotak Kado/Hampers), klik atau geser komponen isi ke kanvas sesuai meteran kapasitas, tulis kartu ucapan gratis, lalu klik masukkan ke Keranjang.";
      }
      return "Caranya cukup login lewat menu Masuk, pilih hadiah di Katalog Hadiah atau Rakit Kadomu, masukkan ke Keranjang, lalu lanjut ke Checkout untuk memilih tanggal kirim dan menyelesaikan pembayaran.";
    }
  }

  // 22. Jawaban fallback yang ramah & tidak kaku bila pertanyaan di luar cakupan info toko
  const alreadySentDefault = lastAsst.includes("belum punya info spesifik");
  if (alreadySentDefault) {
    return [
      `Untuk pertanyaan "${userMessage.trim()}" belum ada di catatan info toko saya. Supaya kamu dapat jawaban paling akurat, langsung klik tombol WhatsApp Admin di bawah untuk dibantu tim kami ya.`,
      "[[ADMIN]]",
    ].join("\n");
  }

  return [
    `Maaf, saya belum punya info spesifik tentang "${userMessage.trim()}". Saya bisa bantu menjawab pertanyaan seputar:`,
    "- Produk & harga (buket, kotak kado, hampers, atau rekomendasi sesuai acara & bujet)",
    "- Cara merakit kado custom di menu Rakit Kadomu",
    "- Ongkos kirim per zona, jadwal H+1, pembayaran, dan lacak pesanan",
    "Jika kamu butuh bantuan khusus di luar itu, silakan klik tombol WhatsApp Admin di bawah ya.",
    "[[ADMIN]]",
  ].join("\n");
}
