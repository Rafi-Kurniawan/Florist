import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  hashUserPassword,
  verifyUserPassword,
  verifyDummyPassword,
  signUserSessionPayload,
  verifyUserSessionToken,
  getUserSessionSecret,
  checkLoginRateLimit,
  recordLoginFailure,
  resetLoginRateLimit,
} from '../lib/user-auth';

describe('User Auth, Validation, & Session (lib/user-auth.ts)', () => {
  const originalSecret = process.env.USER_SESSION_SECRET;

  beforeEach(() => {
    process.env.USER_SESSION_SECRET = 'test_user_session_secret_value_32_chars_min';
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.USER_SESSION_SECRET;
    } else {
      process.env.USER_SESSION_SECRET = originalSecret;
    }
  });

  it('memvalidasi registrasi dengan zod (lowercase email, min 8 & max 72 karakter password)', () => {
    const valid = registerSchema.safeParse({
      name: '  Siti Rahma  ',
      email: '  Siti.Rahma@Example.COM ',
      password: 'PasswordKuat123',
      phone: '081234567890',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe('siti.rahma@example.com');
      expect(valid.data.name).toBe('Siti Rahma');
    }

    // Password kurang dari 8 karakter
    const tooShort = registerSchema.safeParse({
      name: 'Siti',
      email: 'siti@example.com',
      password: '1234567',
    });
    expect(tooShort.success).toBe(false);

    // Password lebih dari 72 karakter
    const tooLong = registerSchema.safeParse({
      name: 'Siti',
      email: 'siti@example.com',
      password: 'a'.repeat(73),
    });
    expect(tooLong.success).toBe(false);

    // Tepat 72 karakter valid
    const exactMax = registerSchema.safeParse({
      name: 'Siti',
      email: 'siti@example.com',
      password: 'a'.repeat(72),
    });
    expect(exactMax.success).toBe(true);
  });

  it('memvalidasi loginSchema, updateProfileSchema, dan changePasswordSchema', () => {
    const loginOk = loginSchema.safeParse({
      email: 'USER@Test.com',
      password: 'Password123',
    });
    expect(loginOk.success).toBe(true);
    if (loginOk.success) {
      expect(loginOk.data.email).toBe('user@test.com');
    }

    const profileOk = updateProfileSchema.safeParse({
      name: 'Budi Santoso',
      phone: '08123456789',
      address: 'Jl. Mawar No. 10',
    });
    expect(profileOk.success).toBe(true);

    const changePwdInvalid = changePasswordSchema.safeParse({
      currentPassword: 'oldPassword',
      newPassword: 'short',
    });
    expect(changePwdInvalid.success).toBe(false);
  });

  it('melakukan hash dan verifikasi password dengan bcryptjs serta dummy password check', async () => {
    const hash = await hashUserPassword('RahasiaAman123');
    expect(hash).not.toBe('RahasiaAman123');
    expect(await verifyUserPassword('RahasiaAman123', hash)).toBe(true);
    expect(await verifyUserPassword('SalahPassword', hash)).toBe(false);

    // Pastikan verifikasi dummy tidak melempar error
    await expect(verifyDummyPassword('sembarang')).resolves.toBeUndefined();
  });

  it('gagal dengan error yang jelas jika USER_SESSION_SECRET tidak diatur (tanpa fallback)', () => {
    delete process.env.USER_SESSION_SECRET;
    expect(() => getUserSessionSecret()).toThrow(/USER_SESSION_SECRET/);
    expect(() =>
      signUserSessionPayload({
        userId: 'user-1',
        email: 'user@example.com',
        expiresAt: Date.now() + 60000,
      })
    ).toThrow(/USER_SESSION_SECRET/);
  });

  it('menandatangani dan memverifikasi token sesi dengan timingSafeEqual', () => {
    const token = signUserSessionPayload({
      userId: 'user-123',
      email: 'user@example.com',
      expiresAt: Date.now() + 60_000,
    });

    const verified = verifyUserSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe('user-123');
    expect(verified?.email).toBe('user@example.com');

    // Signature dimanipulasi (panjang sama maupun beda) harus ditolak
    const [payload, sig] = token.split('.');
    const tamperedSameLen = `${payload}.${sig.slice(0, -1)}${sig.endsWith('a') ? 'b' : 'a'}`;
    expect(verifyUserSessionToken(tamperedSameLen)).toBeNull();
    expect(verifyUserSessionToken(`${payload}.short`)).toBeNull();

    // Token kedaluwarsa harus ditolak
    const expiredToken = signUserSessionPayload({
      userId: 'user-123',
      email: 'user@example.com',
      expiresAt: Date.now() - 1000,
    });
    expect(verifyUserSessionToken(expiredToken)).toBeNull();
  });

  it('membatasi percobaan login per IP dan email setelah 5 kali gagal', () => {
    const ip = '192.168.1.99';
    const email = 'target@example.com';
    const baseTime = 1_700_000_000_000;

    resetLoginRateLimit(ip, email);

    for (let i = 0; i < 5; i++) {
      expect(checkLoginRateLimit(ip, email, baseTime + i * 1000).allowed).toBe(true);
      recordLoginFailure(ip, email, baseTime + i * 1000);
    }

    const blocked = checkLoginRateLimit(ip, email, baseTime + 6000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Reset saat login berhasil
    resetLoginRateLimit(ip, email);
    expect(checkLoginRateLimit(ip, email, baseTime + 7000).allowed).toBe(true);
  });
});
