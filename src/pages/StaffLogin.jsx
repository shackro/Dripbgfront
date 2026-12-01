import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, Mail, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginStaff } from '@/api/operations';

export default function StaffLogin() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const user = await loginStaff(identifier, password);
      const landingPath = user.role === 'manager'
        ? '/admin'
        : user.role === 'admin'
          ? '/cms-settings'
          : user.workScreens?.includes('staff')
          ? '/staff'
          : user.workScreens?.includes('kitchen') ? '/kitchen' : '/staff/login';
      navigate(landingPath, { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4 py-10 text-stone-900 dark:bg-neutral-950 dark:text-neutral-100">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-stone-500 transition hover:text-amber-600 dark:text-neutral-400 dark:hover:text-amber-400">
          <ArrowLeft className="h-4 w-4" /> Back to Drip Burgers
        </Link>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 sm:p-8">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10">
              <ShieldCheck className="h-7 w-7 text-amber-500" />
            </div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-pink-600 dark:text-pink-400">Drip Burgers</p>
            <h1 className="mt-2 text-2xl font-black tracking-tight">Staff sign in</h1>
            <p className="mt-2 text-sm text-stone-500 dark:text-neutral-400">
              Sign in with a manager-created username or email.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-neutral-400">Username or email</span>
              <span className="relative block">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="Your staff username or email"
                  required
                  className="w-full rounded-xl border border-stone-200 bg-stone-100 py-3 pl-10 pr-4 text-sm text-stone-500 disabled:cursor-not-allowed dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-500"
                />
              </span>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-neutral-400">Password</span>
              <span className="relative block">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  required
                  className="w-full rounded-xl border border-stone-200 bg-stone-100 py-3 pl-10 pr-4 text-sm text-stone-500 disabled:cursor-not-allowed dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-500"
                />
              </span>
            </label>

            {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-neutral-950 transition hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60">
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed text-stone-600 dark:text-neutral-400">
            Staff access is verified by the operations API. The session token stays in this browser session.
          </div>

          <Link
            to="/staff"
            className="mt-5 flex w-full items-center justify-center rounded-xl border border-stone-200 px-4 py-3 text-sm font-bold transition hover:border-amber-500 hover:text-amber-700 dark:border-neutral-700 dark:hover:text-amber-400"
          >
            Open staff dashboard
          </Link>
        </div>
      </motion.section>
    </main>
  );
}
