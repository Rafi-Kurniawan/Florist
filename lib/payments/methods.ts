export type PaymentMethodCode =
  | 'COD'
  | 'BANK_BCA'
  | 'BANK_MANDIRI'
  | 'BANK_BNI'
  | 'BANK_BRI'
  | 'QRIS'
  | 'GOPAY'
  | 'OVO'
  | 'DANA'
  | 'SHOPEEPAY'
  | 'MIDTRANS';

export type PaymentCategory = 'COD' | 'BANK_TRANSFER' | 'E_WALLET' | 'MIDTRANS';

export interface PaymentMethodConfig {
  code: PaymentMethodCode;
  provider: PaymentCategory;
  label: string;
  shortLabel: string;
  description: string;
  accountNumber?: string;
  accountName?: string;
  instructions: string[];
}

export const PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    code: 'COD',
    provider: 'COD',
    label: 'COD (Bayar di Tempat)',
    shortLabel: 'COD',
    description: 'Bayar tunai langsung ke kurir saat pesanan tiba di lokasi tujuan.',
    instructions: [
      'Pesanan langsung kami terima dan masuk antrean perangkaian sesuai tanggal kirim.',
      'Siapkan uang tunai sesuai total tagihan saat kurir tiba di alamat tujuan.',
      'Pastikan nomor HP penerima aktif agar kurir mudah menghubungi saat pengiriman.',
    ],
  },
  {
    code: 'BANK_BCA',
    provider: 'BANK_TRANSFER',
    label: 'Transfer Bank BCA',
    shortLabel: 'Bank BCA',
    description: 'Transfer manual ke rekening BCA toko (verifikasi cepat via admin).',
    accountNumber: '1234567890',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Transfer sesuai total tagihan ke rekening BCA di atas melalui m-Banking, ATM, atau Internet Banking.',
      'Simpan bukti transfer Anda.',
      'Klik tombol Konfirmasi via WhatsApp di bawah atau kirim bukti transfer ke admin agar pesanan segera diproses.',
    ],
  },
  {
    code: 'BANK_MANDIRI',
    provider: 'BANK_TRANSFER',
    label: 'Transfer Bank Mandiri',
    shortLabel: 'Bank Mandiri',
    description: 'Transfer manual ke rekening Mandiri toko.',
    accountNumber: '1300012345678',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Transfer sesuai total tagihan ke rekening Mandiri di atas melalui Livin’ by Mandiri atau ATM.',
      'Simpan bukti transfer Anda.',
      'Klik tombol Konfirmasi via WhatsApp di bawah agar admin segera memverifikasi pembayaran Anda.',
    ],
  },
  {
    code: 'BANK_BNI',
    provider: 'BANK_TRANSFER',
    label: 'Transfer Bank BNI',
    shortLabel: 'Bank BNI',
    description: 'Transfer manual ke rekening BNI toko.',
    accountNumber: '0987654321',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Transfer sesuai total tagihan ke rekening BNI di atas melalui BNI Mobile Banking atau ATM.',
      'Simpan bukti transfer Anda.',
      'Klik tombol Konfirmasi via WhatsApp di bawah agar pesanan segera dirangkai.',
    ],
  },
  {
    code: 'BANK_BRI',
    provider: 'BANK_TRANSFER',
    label: 'Transfer Bank BRI',
    shortLabel: 'Bank BRI',
    description: 'Transfer manual ke rekening BRI toko.',
    accountNumber: '001201001234567',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Transfer sesuai total tagihan ke rekening BRI di atas melalui BRImo atau ATM.',
      'Simpan bukti transfer Anda.',
      'Klik tombol Konfirmasi via WhatsApp di bawah untuk mempercepat verifikasi.',
    ],
  },
  {
    code: 'QRIS',
    provider: 'E_WALLET',
    label: 'QRIS (Semua Bank & E-Wallet)',
    shortLabel: 'QRIS',
    description: 'Scan QRIS dari aplikasi m-Banking, GoPay, OVO, DANA, atau ShopeePay.',
    accountNumber: 'NMID: ID1026001234567',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Hubungi admin via tombol WhatsApp di bawah untuk mendapatkan kode QRIS resmi toko (atau scan QRIS di kasir/WA admin).',
      'Masukkan nominal sesuai total tagihan dan selesaikan pembayaran.',
      'Kirim bukti pembayaran agar pesanan langsung kami proses.',
    ],
  },
  {
    code: 'GOPAY',
    provider: 'E_WALLET',
    label: 'GoPay',
    shortLabel: 'GoPay',
    description: 'Transfer saldo GoPay ke nomor resmi toko.',
    accountNumber: '081234567890',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Buka aplikasi Gojek / GoPay lalu pilih menu Transfer ke nomor HP di atas.',
      'Masukkan nominal sesuai total tagihan dan tambahkan kode pesanan di catatan.',
      'Kirim screenshot bukti transfer ke WhatsApp admin untuk konfirmasi.',
    ],
  },
  {
    code: 'OVO',
    provider: 'E_WALLET',
    label: 'OVO',
    shortLabel: 'OVO',
    description: 'Transfer saldo OVO ke nomor resmi toko.',
    accountNumber: '081234567890',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Buka aplikasi OVO lalu pilih menu Transfer ke sesama OVO pada nomor di atas.',
      'Masukkan nominal sesuai total tagihan dan tambahkan kode pesanan di pesan.',
      'Kirim bukti pembayaran melalui tombol WhatsApp di bawah.',
    ],
  },
  {
    code: 'DANA',
    provider: 'E_WALLET',
    label: 'DANA',
    shortLabel: 'DANA',
    description: 'Transfer saldo DANA ke nomor resmi toko.',
    accountNumber: '081234567890',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Buka aplikasi DANA lalu pilih Kirim ke nomor HP di atas.',
      'Masukkan nominal sesuai total tagihan dan sertakan kode pesanan pada catatan.',
      'Kirim screenshot bukti transfer ke WhatsApp admin.',
    ],
  },
  {
    code: 'SHOPEEPAY',
    provider: 'E_WALLET',
    label: 'ShopeePay',
    shortLabel: 'ShopeePay',
    description: 'Transfer saldo ShopeePay ke nomor resmi toko.',
    accountNumber: '081234567890',
    accountName: 'Florist & Hampers Studio',
    instructions: [
      'Buka ShopeePay lalu pilih Transfer ke nomor HP di atas.',
      'Masukkan nominal sesuai total tagihan dan cantumkan kode pesanan.',
      'Konfirmasi pembayaran lewat tombol WhatsApp di bawah.',
    ],
  },
  {
    code: 'MIDTRANS',
    provider: 'MIDTRANS',
    label: 'Pembayaran Online (Midtrans)',
    shortLabel: 'Midtrans Online',
    description: 'Virtual Account otomatis, kartu kredit/debit, dan pembayaran instan via Midtrans Snap.',
    instructions: [
      'Selesaikan pembayaran melalui jendela Midtrans Snap yang muncul setelah checkout.',
      'Status pesanan akan otomatis berubah menjadi Lunas setelah transaksi terverifikasi.',
    ],
  },
];

export const PAYMENT_METHOD_CODES = PAYMENT_METHODS.map((m) => m.code) as [
  PaymentMethodCode,
  ...PaymentMethodCode[],
];

export function getPaymentMethodConfig(code?: string | null): PaymentMethodConfig | undefined {
  if (!code) return undefined;
  return PAYMENT_METHODS.find((m) => m.code === code.toUpperCase());
}

export function getPaymentMethodLabel(method?: string | null, provider?: string | null): string {
  const config = getPaymentMethodConfig(method);
  if (config) return config.label;
  if (provider === 'COD') return 'COD (Bayar di Tempat)';
  if (provider === 'BANK_TRANSFER') return method ? `Transfer Bank (${method})` : 'Transfer Bank';
  if (provider === 'E_WALLET') return method ? `E-Wallet (${method})` : 'E-Wallet / QRIS';
  if (provider === 'MIDTRANS') return method ? `Midtrans (${method.toUpperCase()})` : 'Pembayaran Online (Midtrans)';
  return method || provider || 'Belum dipilih';
}
