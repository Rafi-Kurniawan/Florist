import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  registerSchema,
  hashUserPassword,
  setUserSessionCookie,
  getUserSessionSecret,
} from '@/lib/user-auth';

export async function POST(req: NextRequest) {
  try {
    getUserSessionSecret();

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || 'Data pendaftaran tidak valid.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, password, phone, address } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            'Pendaftaran tidak dapat diproses. Silakan periksa data Anda atau masuk menggunakan akun yang ada.',
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashUserPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        address: address || null,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        address: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await setUserSessionCookie({ id: user.id, email: user.email });

    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    ) {
      return NextResponse.json(
        {
          error:
            'Pendaftaran tidak dapat diproses. Silakan periksa data Anda atau masuk menggunakan akun yang ada.',
        },
        { status: 409 }
      );
    }

    const message =
      error instanceof Error && error.message.includes('USER_SESSION_SECRET')
        ? error.message
        : 'Gagal memproses pendaftaran akun.';
    console.error('Register error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
