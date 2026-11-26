import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null });
  }
  return NextResponse.json({
    authenticated: true,
    session: {
      username: session.username,
      name: session.name,
      role: session.role,
      loginTime: session.loginTime,
    },
  });
}
