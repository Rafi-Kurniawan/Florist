const FALLBACK_ADMIN_WHATSAPP = '6285233749306';

export const DEFAULT_BOUQUET_WHATSAPP_MESSAGE =
  'Halo Admin Florist & Hampers, saya ingin bertanya terkait pemesanan buket. Mohon infonya ya.';

export function normalizeWhatsAppNumber(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export const DEFAULT_ADMIN_WHATSAPP =
  normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_WA_NUMBER) || FALLBACK_ADMIN_WHATSAPP;

export function resolveAdminWhatsApp(raw?: string | null): string {
  return normalizeWhatsAppNumber(raw) || DEFAULT_ADMIN_WHATSAPP;
}

export function normalizeWhatsappNumber(phone?: string | null): string {
  return resolveAdminWhatsApp(phone);
}

export function buildWhatsAppUrl(message?: string, rawNumber?: string | null): string {
  const number = resolveAdminWhatsApp(rawNumber);
  if (!message) {
    return `https://wa.me/${number}`;
  }
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildAdminWhatsappUrl(
  message: string = DEFAULT_BOUQUET_WHATSAPP_MESSAGE,
  phone?: string | null
): string {
  return buildWhatsAppUrl(message, phone);
}
