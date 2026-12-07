import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { code, phoneLast4 } = await req.json();

    if (!code || !phoneLast4) {
      return NextResponse.json({ error: 'Kode pesanan dan 4 digit terakhir HP wajib diisi' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { code: code.trim().toUpperCase() },
      select: {
        code: true,
        access_token: true,
        buyer_phone: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Pesanan dengan kode tersebut tidak ditemukan' }, { status: 404 });
    }

    if (!order.buyer_phone.endsWith(phoneLast4.trim())) {
      return NextResponse.json({ error: '4 digit terakhir nomor HP tidak cocok dengan data pesanan' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      code: order.code,
      accessToken: order.access_token,
    });
  } catch (error: any) {
    console.error('Error tracking order:', error);
    return NextResponse.json({ error: 'Gagal melakukan pelacakan pesanan' }, { status: 500 });
  }
}
