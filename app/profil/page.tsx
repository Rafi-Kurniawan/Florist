import { redirect } from 'next/navigation';
import { getUserSession, AuthenticatedUser } from '@/lib/user-auth';
import ProfileClient from './ProfileClient';
import OrderHistorySection from '@/components/OrderHistorySection';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  let user: AuthenticatedUser | null = null;
  let configError: string | null = null;

  try {
    user = await getUserSession();
  } catch (error: unknown) {
    configError =
      error instanceof Error ? error.message : 'Konfigurasi sesi pengguna belum siap.';
  }

  if (configError) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">Konfigurasi Server Belum Lengkap</h1>
        <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-4">
          {configError}
        </p>
      </div>
    );
  }

  if (!user) {
    redirect('/masuk?next=/profil');
  }

  return (
    <ProfileClient
      initialUser={{
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        address: user.address,
        createdAt: user.createdAt.toISOString(),
      }}
    >
      <OrderHistorySection />
    </ProfileClient>
  );
}
