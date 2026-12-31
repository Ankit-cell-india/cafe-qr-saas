import Link from 'next/link';
import {
  ArrowRight,
  Coffee,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Terminal,
} from 'lucide-react';

export default function ShowcasePage() {
  return (
    <div className="cafe-ambient-mesh min-h-screen text-stone-900">
      <header className="sticky top-0 z-20 px-4 pt-4 sm:px-6">
        <div className="liquid-glass-pill mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-700 to-amber-900 text-white shadow-sm">
              <Coffee className="h-4.5 w-4.5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-stone-900 sm:text-lg">
                TableBrew
              </span>
              <span className="rounded-full border border-amber-300/70 bg-amber-100/80 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                MVP v1
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/c/chai-craft?table=3"
              className="hidden rounded-full px-3.5 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-white/60 hover:text-stone-950 sm:inline-block"
            >
              Live QR Demo
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-stone-800 active:scale-[0.98] sm:text-sm"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-18">
        <div className="mx-auto max-w-3xl text-center">
          <div className="liquid-glass-pill mb-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-amber-950">
            <Sparkles className="h-3.5 w-3.5 text-amber-700" />
            Built for Indian Cafes, Chai Bars &amp; Neighbourhood Kitchens
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-stone-950 sm:text-5xl">
            Turn every walk-in table into a repeat regular.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-stone-700 sm:text-lg">
            Guests scan a table QR code, unlock an instant discount pass in 15
            seconds, and get warm AI-crafted WhatsApp offers on birthdays,
            festivals, and 30-day win-backs.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Link
            href="/c/chai-craft?table=3"
            className="liquid-glass liquid-glass-interactive group flex flex-col justify-between rounded-[28px] p-6"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-600/15 text-amber-900 ring-1 ring-amber-700/20">
                <QrCode className="h-5 w-5" />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <h2 className="text-lg font-bold text-stone-950">
                  1. Customer Table QR
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">
                Experience the zero-friction mobile check-in for{' '}
                <span className="font-semibold text-stone-900">
                  Chai Craft Cafe (Table 3)
                </span>
                . Unlock an instant 15% pass and test staff PIN redemption
                (PIN: <span className="font-mono font-semibold">1234</span>).
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-amber-900">
              Open /c/chai-craft?table=3
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/login"
            className="liquid-glass liquid-glass-interactive group flex flex-col justify-between rounded-[28px] p-6"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600/15 text-emerald-900 ring-1 ring-emerald-700/20">
                <Store className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-stone-950">
                2. Cafe Owner Dashboard
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-700">
                Calm mobile-first command center with customer CRM, Gemini AI
                birthday &amp; 30-day win-back campaigns, and printable A4 table
                QR stickers.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-emerald-900">
              Login as Cafe Owner
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>

          {/* Crisp high-contrast Founder HQ dark preview card */}
          <Link
            href="/login"
            className="group flex flex-col justify-between rounded-[28px] border border-zinc-800 bg-zinc-950 p-6 text-zinc-100 shadow-xl shadow-zinc-950/20 transition duration-200 hover:-translate-y-0.5 hover:border-zinc-600 active:scale-[0.99]"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-500/25 bg-zinc-900 text-emerald-400">
                <Terminal className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-white">
                3. Founder / Coder HQ
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                High-contrast dark mission control for multi-tenant oversight:
                onboard cafes in one click, manage quotas, pause accounts, and
                audit messages.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-emerald-400">
              Login to Founder HQ
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>
        </div>

        <div className="liquid-glass mt-12 rounded-[28px] p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-950">
                  Zero-App Table Capture
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  No app download or OTP friction. Guests enter name, 10-digit
                  number, and birthday right at the table.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-950">
                  Gemini AI Retention Copy
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  Warm Indian-cafe tone tailored for upcoming birthdays, 30-day
                  lapsed regulars, and festival broadcasts.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-950">
                  Strict Multi-Tenant SQLite
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  Single-file SQLite database with tenant isolation, monthly
                  quota enforcement, and ready-to-wire WhatsApp gateway.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
