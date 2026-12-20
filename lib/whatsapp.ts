export const DEFAULT_ADMIN_WHATSAPP = '628176746240';

export const DEFAULT_BOUQUET_WHATSAPP_MESSAGE =
  'Halo Admin Florist & Hampers, saya ingin bertanya terkait pemesanan buket. Mohon infonya ya.';

/**
 * Normalizes an Indonesian or international phone number into digits for wa.me links
 * (e.g. "0817-674-6240" -> "628176746240").
 */
export function normalizeWhatsappNumber(phone?: string | null): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return DEFAULT_ADMIN_WHATSAPP;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

/**
 * Builds a wa.me URL targeting the admin WhatsApp number with a pre-filled message.
 */
export function buildAdminWhatsappUrl(
  message: string = DEFAULT_BOUQUET_WHATSAPP_MESSAGE,
  phone?: string | null
): string {
  const number = normalizeWhatsappNumber(phone);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
