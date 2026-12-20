import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { normalizeWhatsAppNumber } from '@/lib/whatsapp';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const settings = await prisma.setting.findMany();
  const settingsMap: Record<string, string> = {};
  for (const s of settings) {
    settingsMap[s.key] = s.value;
  }

  return NextResponse.json(settingsMap);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const updates: Record<string, string> = await req.json();

    for (const [key, value] of Object.entries(updates)) {
      const normalizedValue =
        key === 'admin_whatsapp'
          ? normalizeWhatsAppNumber(String(value)) || String(value).trim()
          : String(value);

      await prisma.setting.upsert({
        where: { key },
        update: { value: normalizedValue },
        create: { key, value: normalizedValue },
      });
    }

    revalidateTag('settings');
    revalidatePath('/', 'layout');

    return NextResponse.json({ success: true, updated: Object.keys(updates).length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Gagal menyimpan pengaturan' }, { status: 400 });
  }
}
