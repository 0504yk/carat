import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

// Default salted scrypt digest used ONLY outside Vercel when ADMIN_PASSCODE is unset.
// On Vercel, ADMIN_PASSCODE must be configured in Environment Variables.
const DEFAULT_PASSCODE_SALT = '9ffe421728c9b99d3f4ff8a89fc2c22c';
const DEFAULT_PASSCODE_HASH = '7894690ddcca385588ccbc2b53a37b14e8e52e3b7a80d8235c568743d9e6d00a';

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const LOGIN_WINDOW_MS = 1000 * 60 * 10; // 10 minutes
const MAX_LOGIN_ATTEMPTS = 10;

// Ephemeral fallback signing key when ADMIN_SESSION_SECRET is unset.
// Configure ADMIN_SESSION_SECRET on Vercel so sessions remain valid across all serverless instances.
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

const revokedTokenIds = new Map<string, number>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getSigningSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  return EPHEMERAL_SESSION_SECRET;
}

export function isPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE?.trim());
}

export function isSessionSecretPersistent(): boolean {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  return Boolean(envSecret && envSecret.length >= 16);
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export type PasscodeCheckResult =
  | { ok: true }
  | { ok: false; reason: 'invalid' | 'missing_env' };

export function verifyPasscode(candidate: string): PasscodeCheckResult {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 128) {
      return { ok: false, reason: 'invalid' };
    }
    const hashCandidate = crypto.createHash('sha256').update(candidate).digest('hex');
    const hashEnv = crypto.createHash('sha256').update(envPasscode).digest('hex');
    return safeEqualString(hashCandidate, hashEnv)
      ? { ok: true }
      : { ok: false, reason: 'invalid' };
  }

  // On Vercel deployments, require ADMIN_PASSCODE in server environment variables.
  if (process.env.VERCEL) {
    return { ok: false, reason: 'missing_env' };
  }

  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 128) {
    return { ok: false, reason: 'invalid' };
  }
  const derived = crypto.scryptSync(candidate, DEFAULT_PASSCODE_SALT, 32).toString('hex');
  return safeEqualString(derived, DEFAULT_PASSCODE_HASH)
    ? { ok: true }
    : { ok: false, reason: 'invalid' };
}

interface SignedPayload {
  role: 'admin';
  iat: number;
  exp: number;
  jti: string;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
}

function cleanupRevoked(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokenIds.entries()) {
    if (exp <= now) {
      revokedTokenIds.delete(jti);
    }
  }
}

export function createSessionToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payload: SignedPayload = {
    role: 'admin',
    iat: now,
    exp: expiresAt,
    jti: crypto.randomUUID()
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload);
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt
  };
}

export function verifySessionToken(token: string): SignedPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expected = signPayload(encodedPayload);
  if (!safeEqualString(signature, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as Partial<SignedPayload>;
    if (
      payload.role !== 'admin' ||
      typeof payload.exp !== 'number' ||
      typeof payload.jti !== 'string'
    ) {
      return null;
    }
    if (payload.exp <= Date.now()) {
      return null;
    }
    cleanupRevoked();
    if (revokedTokenIds.has(payload.jti)) {
      return null;
    }
    return payload as SignedPayload;
  } catch {
    return null;
  }
}

export function revokeSessionToken(token: string): void {
  const payload = verifySessionToken(token);
  if (payload) {
    revokedTokenIds.set(payload.jti, payload.exp);
  }
}

export function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

export function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(clientKey);
  return Boolean(record && record.resetAt > now && record.count >= MAX_LOGIN_ATTEMPTS);
}

export function recordFailedLogin(clientKey: string): void {
  const now = Date.now();
  const record = loginAttempts.get(clientKey);
  if (record && record.resetAt > now) {
    loginAttempts.set(clientKey, { count: record.count + 1, resetAt: record.resetAt });
  } else {
    loginAttempts.set(clientKey, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  }
}

export function clearFailedLogins(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '관리자 인증이 필요합니다.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: '세션이 만료되었거나 유효하지 않습니다. 다시 로그인해 주세요.' });
    return;
  }
  next();
}
