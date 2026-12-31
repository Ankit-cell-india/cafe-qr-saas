'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Coffee, KeyRound, Loader2, Shield, Store } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed.');
        return;
      }
      router.push(data.redirectTo || '/app');
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Showcase
        </Link>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-700 text-white">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-stone-900">
                Sign in to TableBrew
              </h1>
              <p className="text-xs text-stone-500">
                Cafe Owner Dashboard &amp; Founder HQ
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@cafe.local"
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-amber-600 focus:bg-white focus:ring-2 focus:ring-amber-600/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-amber-600 focus:bg-white focus:ring-2 focus:ring-amber-600/15"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-stone-200 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Seeded Demo Credentials (One-Click Fill)
            </p>
            <div className="mt-3 space-y-2.5">
              <button
                type="button"
                onClick={() => fillDemo('owner@chaicraft.local', 'owner123')}
                className="flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-left transition hover:bg-emerald-50"
              >
                <div className="flex items-center gap-2.5">
                  <Store className="h-4 w-4 text-emerald-700" />
                  <div>
                    <div className="text-xs font-bold text-stone-900">
                      Cafe Owner (Chai Craft Cafe)
                    </div>
                    <div className="font-mono text-[11px] text-stone-600">
                      owner@chaicraft.local / owner123
                    </div>
                  </div>
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800 shadow-sm">
                  Use
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillDemo('admin@hq.local', 'admin123')}
                className="flex w-full items-center justify-between rounded-xl border border-zinc-300 bg-zinc-100/80 px-3.5 py-2.5 text-left transition hover:bg-zinc-200/70"
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 text-zinc-800" />
                  <div>
                    <div className="text-xs font-bold text-stone-900">
                      Founder HQ (Super Admin)
                    </div>
                    <div className="font-mono text-[11px] text-stone-600">
                      admin@hq.local / admin123
                    </div>
                  </div>
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-800 shadow-sm">
                  Use
                </span>
              </button>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-stone-500">
          Testing the customer experience?{' '}
          <Link
            href="/c/chai-craft?table=3"
            className="font-semibold text-amber-800 underline underline-offset-2"
          >
            Open Table 3 QR Page
          </Link>
        </p>
      </div>
    </div>
  );
}
