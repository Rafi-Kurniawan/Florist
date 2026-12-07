import crypto from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const SESSION_COOKIE_NAME = 'florist_admin_session';
const AUTH_SECRET = process.env.AUTH_SECRET || 'dev-auth-secret-change-in-env';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 hari

export interface AdminSessionData {
  userId: string;
  email: string;
  role: 'ADMIN' | 'STAFF';
  expiresAt: number;
}

export function signSessionPayload(data: AdminSessionData): string {
  const payloadBase64 = Buffer.from(JSON.stringify(data)).toString('base64url');
  const signature = crypto.createHmac('sha256', AUTH_SECRET).update(payloadBase64).digest('base64url');
  return `${payloadBase64}.${signature}`;
}

export function verifySessionToken(token: string): AdminSessionData | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadBase64, signature] = parts;
    const expectedSignature = crypto.createHmac('sha256', AUTH_SECRET).update(payloadBase64).digest('base64url');

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return null;
    }

    const data: AdminSessionData = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf-8'));
    if (Date.now() > data.expiresAt) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(user: { id: string; email: string; role: 'ADMIN' | 'STAFF' }) {
  const sessionData: AdminSessionData = {
    userId: user.id,
    email: user.email,
    role: user.role,
    expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };

  const token = signSessionPayload(sessionData);
  const cookieStore = cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: '/',
  });
}

export async function clearAdminSessionCookie() {
  const cookieStore = cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getAdminSession(): Promise<AdminSessionData | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = verifySessionToken(token);
  if (!session) return null;

  // Verifikasi keaktifan user di database
  const user = await prisma.adminUser.findUnique({
    where: { id: session.userId },
    select: { id: true, is_active: true, role: true },
  });

  if (!user || !user.is_active) {
    return null;
  }

  return session;
}
