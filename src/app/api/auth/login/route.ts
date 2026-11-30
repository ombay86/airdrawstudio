import { NextRequest, NextResponse } from 'next/server';
import {
  verifyOperatorCredentials,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = typeof body?.username === 'string' ? body.username : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username.trim() || !password) {
      return NextResponse.json(
        { success: false, message: 'Mohon masukkan username dan password!' },
        { status: 400 }
      );
    }

    const result = verifyOperatorCredentials(username, password);
    if (!result.valid || !result.user) {
      return NextResponse.json(
        { success: false, message: 'Username atau password yang Anda masukkan salah. Silakan coba lagi!' },
        { status: 401 }
      );
    }

    const sessionPayload = {
      username: result.user.username,
      name: result.user.name,
      role: result.user.role,
      loginTime: new Date().toISOString(),
    };

    const token = createSessionToken(sessionPayload);
    const res = NextResponse.json({
      success: true,
      session: sessionPayload,
    });

    const isHttps =
      req.nextUrl.protocol === 'https:' ||
      req.headers.get('x-forwarded-proto') === 'https';

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production' && isHttps,
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 hari
    });

    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Gagal memproses login' },
      { status: 500 }
    );
  }
}
