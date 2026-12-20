import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { DEFAULT_ADMIN_WHATSAPP, resolveAdminWhatsApp } from '@/lib/whatsapp';

const getCachedAdminWhatsApp = unstable_cache(
  async () => {
    const setting = await prisma.setting.findUnique({
      where: { key: 'admin_whatsapp' },
    });
    return resolveAdminWhatsApp(setting?.value);
  },
  ['admin_whatsapp'],
  { revalidate: 60, tags: ['settings'] }
);

export async function getAdminWhatsApp(): Promise<string> {
  try {
    return await getCachedAdminWhatsApp();
  } catch {
    return DEFAULT_ADMIN_WHATSAPP;
  }
}
