import { NextResponse } from 'next/server';
import { getUserSession } from '@/lib/user-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getUserSession();
    if (!user) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }
    return NextResponse.json({ authenticated: true, user });
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message.includes('USER_SESSION_SECRET')
        ? error.message
        : 'Gagal memeriksa sesi pengguna.';
    console.error('Auth me error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
