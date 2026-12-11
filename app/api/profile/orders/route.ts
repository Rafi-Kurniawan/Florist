import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserSession } from '@/lib/user-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sessionUser = await getUserSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }

    // Hanya kembalikan pesanan dengan userId milik sesi aktif (bukan berdasarkan email/HP)
    const orders = await prisma.order.findMany({
      where: {
        userId: sessionUser.id,
      },
      orderBy: {
        created_at: 'desc',
      },
      select: {
        id: true,
        code: true,
        access_token: true,
        delivery_date: true,
        payment_status: true,
        fulfillment_status: true,
        total: true,
        created_at: true,
        items: {
          select: {
            id: true,
            name_snapshot: true,
            qty: true,
          },
        },
      },
    });

    return NextResponse.json({ orders });
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message.includes('USER_SESSION_SECRET')
        ? error.message
        : 'Gagal memuat riwayat pesanan.';
    console.error('Get profile orders error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
