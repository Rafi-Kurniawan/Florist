import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUserSession, updateProfileSchema } from '@/lib/user-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getUserSession();
    if (!user) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message.includes('USER_SESSION_SECRET')
        ? error.message
        : 'Gagal memuat profil pengguna.';
    console.error('Get profile error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const sessionUser = await getUserSession();
    if (!sessionUser) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
    }

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || 'Data profil tidak valid.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, phone, address } = parsed.data;
    const normalizedPhone = phone && phone.trim().length > 0 ? phone.trim() : null;
    const normalizedAddress = address && address.trim().length > 0 ? address.trim() : null;

    const updatedUser = await prisma.user.update({
      where: { id: sessionUser.id },
      data: {
        name,
        phone: normalizedPhone,
        address: normalizedAddress,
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

    return NextResponse.json({
      success: true,
      message: 'Profil berhasil diperbarui.',
      user: updatedUser,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message.includes('USER_SESSION_SECRET')
        ? error.message
        : 'Gagal memperbarui profil.';
    console.error('Update profile error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
