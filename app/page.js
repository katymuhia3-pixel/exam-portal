'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabaseClient';

export default function Home() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function routeUser() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        router.replace('/login');
        return;
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (!isMounted) return;

      if (error || !profile) {
        router.replace('/login');
        return;
      }

      if (profile.role === 'admin') {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/teacher/dashboard');
      }
    }

    routeUser();

    return () => {
      isMounted = false;
    };
  }, [router]);

  return (
    <div className="page-shell">
      <div className="auth-wrap">
        <p className="loading-text">Loading&hellip;</p>
      </div>
    </div>
  );
}
