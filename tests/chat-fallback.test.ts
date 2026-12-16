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

  it('menyertakan tag [[ADMIN]] saat pelanggan komplain atau minta refund', () => {
    const reply = generateFallbackReply('Saya mau minta refund pesanan');
    expect(reply).toContain('[[ADMIN]]');
  });

  it('endpoint POST /api/chat mengembalikan 200 dengan balasan saat GEMINI_API_KEY kosong', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const req = new Request('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '127.0.0.10',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Berapa ongkos kirimnya?' }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.reply).toContain('Zona A');
    expect(data.reply).toContain('Rp10.000');
  });
});
