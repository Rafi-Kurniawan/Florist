import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { setAdminSessionCookie } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email dan password wajib diisi' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const admin = await prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    if (!admin || !admin.is_active) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[Admin Login 401] Email tidak ditemukan atau nonaktif:', normalizedEmail);
      }
      return NextResponse.json({ error: 'Email atau password salah' }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          '[Admin Login 401] Password tidak cocok untuk:',
          normalizedEmail,
          `(panjang karakter: ${password.length})`
        );
      }
      return NextResponse.json({ error: 'Email atau password salah' }, { status: 401 });
    }

    await setAdminSessionCookie({
      id: admin.id,
      email: admin.email,
      role: admin.role,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: admin.id,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Gagal melakukan login' }, { status: 500 });
  }
}
