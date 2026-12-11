'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogIn, User } from 'lucide-react';

interface NavbarUserButtonProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

export default function NavbarUserButton({
  variant = 'desktop',
  onNavigate,
}: NavbarUserButtonProps) {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInitial, setUserInitial] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!cancelled && res.ok) {
          const data = await res.json().catch(() => null);
          const name: string = data?.user?.name || '';
          setIsLoggedIn(true);
          setUserInitial(name.trim().charAt(0).toUpperCase());
        } else if (!cancelled) {
          setIsLoggedIn(false);
          setUserInitial('');
        }
      } catch {
        if (!cancelled) {
          setIsLoggedIn(false);
          setUserInitial('');
        }
      }
    }

    checkAuth();

    const handleAuthChange = () => {
      checkAuth();
    };

    window.addEventListener('florist-auth-change', handleAuthChange);
    return () => {
      cancelled = true;
      window.removeEventListener('florist-auth-change', handleAuthChange);
    };
  }, [pathname]);

  const href = isLoggedIn ? '/profil' : '/masuk';
  const label = isLoggedIn ? 'Profil' : 'Masuk';
  const isActive = pathname === '/profil' || pathname === '/masuk' || pathname === '/daftar';

  if (variant === 'mobile') {
    return (
      <Link
        href={href}
        onClick={onNavigate}
        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
          isLoggedIn
            ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
            : 'bg-slate-900 text-white hover:bg-rose-600 shadow-xs'
        }`}
      >
        {isLoggedIn ? (
          <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-rose-600 to-pink-500 text-white text-xs font-bold flex items-center justify-center">
            {userInitial || <User className="w-3.5 h-3.5" />}
          </span>
        ) : (
          <LogIn className="w-4 h-4" />
        )}
        {label}
      </Link>
    );
  }

  if (isLoggedIn) {
    return (
      <Link
        href="/profil"
        className={`hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${
          isActive
            ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
            : 'bg-rose-50/80 text-rose-700 border-rose-200 hover:bg-rose-100 hover:border-rose-300'
        }`}
      >
        <span
          className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
            isActive
              ? 'bg-white/20 text-white'
              : 'bg-gradient-to-tr from-rose-600 to-pink-500 text-white shadow-xs'
          }`}
        >
          {userInitial || <User className="w-3.5 h-3.5" />}
        </span>
        <span>Profil</span>
      </Link>
    );
  }

  return (
    <Link
      href="/masuk"
      className={`hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all shadow-xs ${
        isActive
          ? 'bg-rose-600 text-white'
          : 'bg-slate-900 text-white hover:bg-rose-600'
      }`}
    >
      <LogIn className="w-3.5 h-3.5" />
      <span>Masuk</span>
    </Link>
  );
}
