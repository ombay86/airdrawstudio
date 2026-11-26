'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoginPage } from '@/components/doorprize/LoginPage';
import { fetchServerSession, AuthSession } from '@/lib/doorprize-auth';

export default function StandaloneLoginPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    fetchServerSession().then((session) => {
      if (!active) return;
      if (session) {
        router.replace('/');
      } else {
        setChecked(true);
      }
    });
    return () => {
      active = false;
    };
  }, [router]);

  if (!checked) {
    return (
      <div className="w-screen h-screen bg-[#090d16] flex items-center justify-center text-sky-400 font-bold text-sm">
        Memeriksa sesi login...
      </div>
    );
  }

  const handleLoginSuccess = (_session: AuthSession) => {
    router.replace('/');
  };

  return <LoginPage onLoginSuccess={handleLoginSuccess} />;
}
