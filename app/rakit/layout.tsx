import { redirect } from 'next/navigation';
import { getUserSession } from '@/lib/user-auth';

export const dynamic = 'force-dynamic';

export default async function RakitLayout({ children }: { children: React.ReactNode }) {
  let sessionUser = null;
  try {
    sessionUser = await getUserSession();
  } catch {
    sessionUser = null;
  }

  if (!sessionUser) {
    redirect('/masuk?next=/rakit');
  }

  return <>{children}</>;
}
