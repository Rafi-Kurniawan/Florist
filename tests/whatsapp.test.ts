import { describe, it, expect } from 'vitest';
import {
  DEFAULT_ADMIN_WHATSAPP,
  normalizeWhatsAppNumber,
  resolveAdminWhatsApp,
  buildWhatsAppUrl,
} from '@/lib/whatsapp';

describe('WhatsApp admin link helpers', () => {
  it('normalizes local Indonesian number to international 62 format', () => {
    expect(normalizeWhatsAppNumber('085233749306')).toBe('6285233749306');
    expect(normalizeWhatsAppNumber('+62 852-3374-9306')).toBe('6285233749306');
    expect(normalizeWhatsAppNumber('6285233749306')).toBe('6285233749306');
    expect(normalizeWhatsAppNumber('85233749306')).toBe('6285233749306');
  });

  it('falls back to configured admin WhatsApp number', () => {
    expect(DEFAULT_ADMIN_WHATSAPP).toBe('6285233749306');
    expect(resolveAdminWhatsApp('')).toBe('6285233749306');
    expect(resolveAdminWhatsApp(null)).toBe('6285233749306');
  });

  it('builds valid wa.me URL with encoded text', () => {
    expect(buildWhatsAppUrl('Halo Admin')).toBe(
      'https://wa.me/6285233749306?text=Halo%20Admin'
    );
    expect(buildWhatsAppUrl('Halo Admin', '085233749306')).toBe(
      'https://wa.me/6285233749306?text=Halo%20Admin'
    );
  });
});
