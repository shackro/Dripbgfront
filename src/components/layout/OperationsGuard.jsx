import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { getCurrentStaff } from '@/api/operations';

function landingPath(user) {
  if (user.role === 'owner' || user.role === 'manager') return '/admin';
  if (user.role === 'admin') return '/admin/catalog';
  if (user.workScreens?.includes('staff')) return '/staff';
  if (user.workScreens?.includes('kitchen')) return '/kitchen';
  return '/staff/login';
}

export default function OperationsGuard({ roles, screen, children }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentStaff({ signal: controller.signal })
      .then(setUser)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-sm text-neutral-300">Checking staff session…</main>;
  }
  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 text-white">
        <section className="max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-center">
          <h1 className="text-xl font-black">Staff access required</h1>
          <p className="mt-2 text-sm text-neutral-400">{error}</p>
          <Link to="/staff/login" className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-neutral-950">
            Sign in
          </Link>
        </section>
      </main>
    );
  }
  if (
    !roles.includes(user.role)
    || (screen && !['owner', 'manager'].includes(user.role) && !user.workScreens?.includes(screen))
  ) {
    return <Navigate to={landingPath(user)} replace />;
  }
  return children;
}
