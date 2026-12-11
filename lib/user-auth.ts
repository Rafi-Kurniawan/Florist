import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { prisma } from './prisma';

export const USER_SESSION_COOKIE_NAME = 'florist_user_session';
export const USER_SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 hari

// Hash bcrypt dummy valid (cost 10) untuk mencegah timing attack saat email tidak ditemukan
const DUMMY_PASSWORD_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Format email tidak valid')
    .max(254, 'Email terlalu panjang'),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password minimal ${MIN_PASSWORD_LENGTH} karakter`)
    .max(MAX_PASSWORD_LENGTH, `Password maksimal ${MAX_PASSWORD_LENGTH} karakter`),
  phone: z
    .string()
    .trim()
    .max(30, 'Nomor telepon maksimal 30 karakter')
    .optional()
    .or(z.literal('')),
  address: z
    .string()
    .trim()
    .max(500, 'Alamat maksimal 500 karakter')
    .optional()
    .or(z.literal('')),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Format email tidak valid')
    .max(254, 'Email terlalu panjang'),
  password: z
    .string()
    .min(1, 'Password wajib diisi')
    .max(MAX_PASSWORD_LENGTH, `Password maksimal ${MAX_PASSWORD_LENGTH} karakter`),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter'),
  phone: z
    .string()
    .trim()
    .max(30, 'Nomor telepon maksimal 30 karakter')
    .nullable()
    .optional(),
  address: z
    .string()
    .trim()
    .max(500, 'Alamat maksimal 500 karakter')
    .nullable()
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, 'Password lama wajib diisi')
    .max(MAX_PASSWORD_LENGTH, `Password maksimal ${MAX_PASSWORD_LENGTH} karakter`),
  newPassword: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password baru minimal ${MIN_PASSWORD_LENGTH} karakter`)
    .max(MAX_PASSWORD_LENGTH, `Password baru maksimal ${MAX_PASSWORD_LENGTH} karakter`),
});

export interface UserSessionPayload {
  userId: string;
  email: string;
  expiresAt: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  address: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function getUserSessionSecret(): string {
  const secret = process.env.USER_SESSION_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error('Konfigurasi USER_SESSION_SECRET belum diatur di environment.');
  }
  return secret;
}

export async function hashUserPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyUserPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function verifyDummyPassword(password: string): Promise<void> {
  await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
}

export function signUserSessionPayload(data: UserSessionPayload): string {
  const secret = getUserSessionSecret();
  const payloadBase64 = Buffer.from(JSON.stringify(data)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payloadBase64).digest('base64url');
  return `${payloadBase64}.${signature}`;
}

export function verifyUserSessionToken(token: string): UserSessionPayload | null {
  const secret = getUserSessionSecret();
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadBase64, signature] = parts;
    if (!payloadBase64 || !signature) return null;

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payloadBase64)
      .digest('base64url');

    const sigBuf = Buffer.from(signature, 'utf-8');
    const expectedBuf = Buffer.from(expectedSignature, 'utf-8');

    if (sigBuf.length !== expectedBuf.length) {
      return null;
    }

    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf-8'));
    if (
      !parsed ||
      typeof parsed.userId !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.expiresAt !== 'number'
    ) {
      return null;
    }

    if (Date.now() > parsed.expiresAt) {
      return null;
    }

    return parsed as UserSessionPayload;
  } catch {
    return null;
  }
}

export async function setUserSessionCookie(user: { id: string; email: string }): Promise<void> {
  const sessionData: UserSessionPayload = {
    userId: user.id,
    email: user.email,
    expiresAt: Date.now() + USER_SESSION_MAX_AGE_SECONDS * 1000,
  };

  const token = signUserSessionPayload(sessionData);
  const cookieStore = cookies();
  cookieStore.set(USER_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: USER_SESSION_MAX_AGE_SECONDS,
    path: '/',
  });
}

export async function clearUserSessionCookie(): Promise<void> {
  const cookieStore = cookies();
  cookieStore.delete(USER_SESSION_COOKIE_NAME);
}

export async function getUserSession(): Promise<AuthenticatedUser | null> {
  // Pastikan secret tersedia lebih dulu agar tidak gagal diam-diam
  getUserSessionSecret();

  const cookieStore = cookies();
  const token = cookieStore.get(USER_SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = verifyUserSessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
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

  if (!user) {
    return null;
  }

  return user;
}

// --- Pembatasan percobaan login sederhana (in-memory per IP / email) ---
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 menit
const MAX_ATTEMPTS_PER_IP_EMAIL = 5;
const MAX_ATTEMPTS_PER_IP = 20;

const rateLimitStore = new Map<string, RateLimitEntry>();

function pruneExpiredEntries(now: number) {
  if (rateLimitStore.size > 1000) {
    for (const [k, v] of Array.from(rateLimitStore.entries())) {
      if (v.resetAt <= now) {
        rateLimitStore.delete(k);
      }
    }
  }
}

export function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim() || 'unknown';
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return 'unknown';
}

export function checkLoginRateLimit(
  ip: string,
  email: string,
  now: number = Date.now()
): { allowed: boolean; retryAfterSeconds?: number } {
  pruneExpiredEntries(now);

  const checks: Array<{ key: string; limit: number }> = [
    { key: `ip_email:${ip}:${email.toLowerCase()}`, limit: MAX_ATTEMPTS_PER_IP_EMAIL },
    { key: `ip:${ip}`, limit: MAX_ATTEMPTS_PER_IP },
  ];

  for (const c of checks) {
    const entry = rateLimitStore.get(c.key);
    if (entry && entry.resetAt > now && entry.count >= c.limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }
  }

  return { allowed: true };
}

export function recordLoginFailure(ip: string, email: string, now: number = Date.now()): void {
  const keys = [`ip_email:${ip}:${email.toLowerCase()}`, `ip:${ip}`];
  for (const key of keys) {
    const existing = rateLimitStore.get(key);
    if (!existing || existing.resetAt <= now) {
      rateLimitStore.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    } else {
      existing.count += 1;
    }
  }
}

export function resetLoginRateLimit(ip: string, email: string): void {
  rateLimitStore.delete(`ip_email:${ip}:${email.toLowerCase()}`);
}
