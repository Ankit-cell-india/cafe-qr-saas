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
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900">
      <header className="border-b border-stone-200/80 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-stone-900">
                TableBrew
              </span>
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                MVP v1
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/c/chai-craft?table=3"
              className="hidden text-sm font-medium text-stone-600 transition hover:text-stone-900 sm:inline-block"
            >
              Live QR Demo
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-semibold text-amber-800">
            <Sparkles className="h-3.5 w-3.5" />
            Built for Indian Cafes, Chai Bars & Neighbourhood Kitchens
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
            Turn every walk-in table into a repeat regular.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-stone-600">
            Guests scan a table QR code, unlock an instant discount pass in 15
            seconds, and get warm AI-crafted WhatsApp offers on birthdays,
            festivals, and 30-day win-backs.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Link
            href="/c/chai-craft?table=3"
            className="group flex flex-col justify-between rounded-2xl border border-amber-200/90 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <QrCode className="h-5 w-5" />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <h2 className="text-lg font-bold text-stone-900">
                  1. Customer Table QR
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Experience the zero-friction mobile check-in for{' '}
                <span className="font-semibold text-stone-800">
                  Chai Craft Cafe (Table 3)
                </span>
                . Unlock an instant 15% pass and test staff PIN redemption
                (PIN: <span className="font-mono font-semibold">1234</span>).
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-amber-800">
              Open /c/chai-craft?table=3
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/login"
            className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-stone-400 hover:shadow-md"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                <Store className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-stone-900">
                2. Cafe Owner Dashboard
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Calm mobile-first command center with customer CRM, Gemini AI
                birthday &amp; 30-day win-back campaigns, and printable A4 table
                QR stickers.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
              Login as Cafe Owner
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/login"
            className="group flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-zinc-100 shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-600 hover:shadow-md"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 text-emerald-400">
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
            <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
              Login to Founder HQ
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
          </Link>
        </div>

        <div className="mt-14 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Zero-App Table Capture
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  No app download or OTP friction. Guests enter name, 10-digit
                  number, and birthday right at the table.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Gemini AI Retention Copy
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  Warm Indian-cafe tone tailored for upcoming birthdays, 30-day
                  lapsed regulars, and festival broadcasts.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Strict Multi-Tenant SQLite
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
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
