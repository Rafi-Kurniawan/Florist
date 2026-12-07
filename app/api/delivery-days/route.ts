import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get('month'); // format YYYY-MM

    // Ambil default settings
    const [leadTimeSetting, capacitySetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: 'lead_time_days' } }),
      prisma.setting.findUnique({ where: { key: 'default_daily_capacity' } }),
    ]);

    const leadTimeDays = leadTimeSetting ? parseInt(leadTimeSetting.value, 10) : 1;
    const defaultCapacity = capacitySetting ? parseInt(capacitySetting.value, 10) : 10;

    // Ambil baris delivery_day yang sudah ada di database
    let deliveryDays;
    if (month) {
      deliveryDays = await prisma.deliveryDay.findMany({
        where: {
          date: {
            startsWith: month,
          },
        },
      });
    } else {
      deliveryDays = await prisma.deliveryDay.findMany();
    }

    // Hitung tanggal minimal order (Asia/Jakarta WIB)
    // Sekarang + lead_time_days
    const now = new Date();
    // Offset UTC+7 untuk WIB
    const wibOffset = 7 * 60;
    const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
    const wibNow = new Date(utcTime + wibOffset * 60000);

    const minDateObj = new Date(wibNow);
    minDateObj.setDate(minDateObj.getDate() + leadTimeDays);
    const minDateStr = minDateObj.toISOString().split('T')[0];

    return NextResponse.json({
      minDate: minDateStr,
      leadTimeDays,
      defaultCapacity,
      deliveryDays,
    });
  } catch (error: any) {
    console.error('Error fetching delivery days:', error);
    return NextResponse.json({ error: 'Gagal memeriksa ketersediaan tanggal' }, { status: 500 });
  }
}
