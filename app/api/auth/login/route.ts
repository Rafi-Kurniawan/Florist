import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  loginSchema,
  verifyUserPassword,
  verifyDummyPassword,
  setUserSessionCookie,
  getUserSessionSecret,
  getClientIp,
  checkLoginRateLimit,
  recordLoginFailure,
  resetLoginRateLimit,
} from '@/lib/user-auth';

const GENERIC_LOGIN_ERROR = 'Email atau password salah';

export async function POST(req: NextRequest) {
  try {
    getUserSessionSecret();

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const clientIp = getClientIp(req);

    const rateCheck = checkLoginRateLimit(clientIp, email);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login. Silakan coba lagi dalam ${rateCheck.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateCheck.retryAfterSeconds ?? 60),
          },
        }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        address: true,
        passwordHash: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      // Tetap jalankan bcrypt.compare terhadap hash dummy agar timing respons seragam
      await verifyDummyPassword(password);
      recordLoginFailure(clientIp, email);
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    const isPasswordValid = await verifyUserPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      recordLoginFailure(clientIp, email);
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    resetLoginRateLimit(clientIp, email);
    await setUserSessionCookie({ id: user.id, email: user.email });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        address: user.address,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message.includes('USER_SESSION_SECRET')
        ? error.message
        : 'Gagal memproses login.';
    console.error('User login error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
