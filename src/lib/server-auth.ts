import crypto from 'crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'airdraw_session_v1';

export interface ServerSessionPayload {
  username: string;
  name: string;
  role: string;
  loginTime: string;
  exp: number;
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || 'airdraw-fallback-dev-secret-change-in-prod';
}

function signData(data: string): string {
  return crypto
    .createHmac('sha256', getAuthSecret())
    .update(data)
    .digest('base64url');
}

export function createSessionToken(payload: Omit<ServerSessionPayload, 'exp'>): string {
  const fullPayload: ServerSessionPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 hari
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const signature = signData(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): ServerSessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = signData(encoded);

  try {
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as ServerSessionPayload;
    if (!decoded || !decoded.username || (decoded.exp && Date.now() > decoded.exp)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function getServerSession(): ServerSessionPayload | null {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

function cleanEnvValue(val: string | undefined, fallback: string): string {
  if (!val) return fallback;
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim() || fallback;
  }
  return trimmed || fallback;
}

export function verifyOperatorCredentials(username: string, password: string): {
  valid: boolean;
  user?: { username: string; name: string; role: string };
} {
  const envUser = cleanEnvValue(process.env.OPERATOR_USERNAME, 'gmsco').toLowerCase();
  const envPass = cleanEnvValue(process.env.OPERATOR_PASSWORD, '@Gmsgandul210478');
  const envName = cleanEnvValue(process.env.OPERATOR_NAME, 'Operator GMSCO');
  const envRole = cleanEnvValue(process.env.OPERATOR_ROLE, 'Master Operator');

  const cleanInputUser = username.trim().toLowerCase();
  if (cleanInputUser === envUser && password === envPass) {
    return {
      valid: true,
      user: {
        username: envUser,
        name: envName,
        role: envRole,
      },
    };
  }

  return { valid: false };
}
