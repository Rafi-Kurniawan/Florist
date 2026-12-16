import { describe, it, expect, vi, afterEach } from 'vitest';
import { generateFallbackReply } from '../lib/chat-fallback';
import { POST } from '../app/api/chat/route';

describe('Chat Fallback Responder & /api/chat', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('menjawab tombol cepat katalog hadiah dengan daftar produk dan harga', () => {
    const reply = generateFallbackReply('Hadiah apa saja yang tersedia?');
    expect(reply).toContain('Buket');
    expect(reply).toContain('Hampers');
    expect(reply).toContain('Rp85.000');
    expect(reply).not.toContain('**');
  });

  it('menjawab tombol cepat cara Rakit Kadomu dengan 5 langkah', () => {
    const reply = generateFallbackReply('Bagaimana cara Rakit Kadomu?');
    expect(reply).toContain('Rakit Kadomu');
    expect(reply).toContain('kartu ucapan');
    expect(reply).toContain('Keranjang');
  });

  it('menjawab tombol cepat ongkos kirim dengan tarif per zona', () => {
    const reply = generateFallbackReply('Berapa ongkos kirimnya?');
    expect(reply).toContain('Zona A');
    expect(reply).toContain('Rp10.000');
    expect(reply).toContain('Zona B');
    expect(reply).toContain('Zona C');
    expect(reply).toContain('H+1');
  });

  it('menjawab tombol cepat lacak pesanan dengan panduan kode pesanan', () => {
    const reply = generateFallbackReply('Bagaimana cara lacak pesanan?');
    expect(reply).toContain('Profil');
    expect(reply).toContain('Lacak Pesanan');
    expect(reply).toContain('4 digit terakhir');
  });

  it('memberikan jawaban yang berbeda dan spesifik untuk berbagai pertanyaan pelanggan', () => {
    const questions = [
      'Ada bunga mawar merah?',
      'Ada kado boneka beruang?',
      'Bujet 150rb dapat apa?',
      'Kado buat pacar apa ya?',
      'Bisa bayar COD di tempat?',
      'Bisa bayar pakai QRIS?',
      'Bisa kirim hari ini same-day?',
      'Alamat tokonya dimana?',
      'Jam buka toko kapan?',
      'Kartu ucapan bayar atau gratis?',
      'Kenapa harus login dulu?',
      'Ukuran wadah Rakit Kadomu apa saja?',
    ];

    const replies = questions.map((q) => generateFallbackReply(q));
    const uniqueReplies = new Set(replies);
    expect(uniqueReplies.size).toBe(questions.length);

    // Pastikan kata "mawar" tidak salah ketangkap sebagai "wa" (admin)
    expect(replies[0]).toContain('Mawar');
    expect(replies[0]).not.toContain('[[ADMIN]]');

    // Pastikan bujet 150rb hanya merekomendasikan produk <= 150rb
    expect(replies[2]).toContain('Rp150.000');
    expect(replies[2]).toContain('Rp85.000');
    expect(replies[2]).not.toContain('Rp550.000');

    // Pastikan COD dijawab spesifik
    expect(replies[4]).toContain('COD');
    expect(replies[4]).toContain('Midtrans');
  });

  it('menyertakan tag [[ADMIN]] saat pelanggan komplain atau minta refund', () => {
    const reply = generateFallbackReply('Saya mau minta refund pesanan');
    expect(reply).toContain('[[ADMIN]]');
  });

  it('endpoint POST /api/chat mengembalikan balasan berbeda untuk 2 pertanyaan berurutan', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');

    const req1 = new Request('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '127.0.0.20',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Berapa ongkos kirimnya?' }],
      }),
    });
    const res1 = await POST(req1);
    expect(res1.status).toBe(200);
    const data1 = await res1.json();

    const req2 = new Request('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '127.0.0.20',
      },
      body: JSON.stringify({
        messages: [
          { role: 'user', content: 'Berapa ongkos kirimnya?' },
          { role: 'assistant', content: data1.reply },
          { role: 'user', content: 'Ada bunga mawar merah?' },
        ],
      }),
    });
    const res2 = await POST(req2);
    expect(res2.status).toBe(200);
    const data2 = await res2.json();

    expect(data1.reply).toContain('Zona A');
    expect(data2.reply).toContain('Mawar');
    expect(data1.reply).not.toBe(data2.reply);
  });
});
