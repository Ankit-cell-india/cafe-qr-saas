'use client';

import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Coffee,
  ExternalLink,
  Gift,
  KeyRound,
  Loader2,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { MONTHS_SHORT } from '@/lib/utils';

interface CafePublicInfo {
  name: string;
  slug: string;
  accentColor: string;
  status: 'trial' | 'active' | 'paused';
  googleReviewUrl: string | null;
}

interface DiscountPass {
  redemptionId: number;
  code: string;
  discountPercent: number;
  offerTitle: string;
  visitCount: number;
  customerName: string;
  tableNumber: string | null;
  validDate: string;
  cafeName: string;
  accentColor: string;
  googleReviewUrl: string | null;
  status: 'ISSUED' | 'REDEEMED';
}

export default function CustomerQrClient({
  cafe,
  welcomeOffer,
  tableNumber,
}: {
  cafe: CafePublicInfo;
  welcomeOffer: { title: string; discountPercent: number } | null;
  tableNumber: string | null;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dobDay, setDobDay] = useState('15');
  const [dobMonth, setDobMonth] = useState('6');
  const [dobYear, setDobYear] = useState('');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pass, setPass] = useState<DiscountPass | null>(null);

  // Staff PIN redemption state
  const [showPinPad, setShowPinPad] = useState(false);
  const [pin, setPin] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState('');

  async function handleCheckin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: cafe.slug,
          tableNumber,
          name,
          phone,
          dobDay: Number(dobDay),
          dobMonth: Number(dobMonth),
          dobYear: dobYear ? Number(dobYear) : null,
          whatsappOptIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not unlock your offer.');
        return;
      }
      setPass(data.pass);
    } catch {
      setError('Connection hiccup — please tap again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStaffRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!pass) return;
    setRedeemError('');
    setRedeeming(true);
    try {
      const res = await fetch('/api/public/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: pass.code, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRedeemError(data.error || 'Invalid staff PIN.');
        return;
      }
      setPass({ ...pass, status: 'REDEEMED' });
      setShowPinPad(false);
      setPin('');
    } catch {
      setRedeemError('Unable to verify PIN right now.');
    } finally {
      setRedeeming(false);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-6"
      style={{
        background: `radial-gradient(circle at top, ${cafe.accentColor}1c 0%, #FAF6F0 45%, #F5EFE6 100%)`,
      }}
    >
      <div className="w-full max-w-md">
        {!pass ? (
          <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xl shadow-stone-900/5">
            <div
              className="px-6 pb-5 pt-6 text-white"
              style={{ backgroundColor: cafe.accentColor }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                    <Coffee className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-lg font-bold tracking-tight">
                    {cafe.name}
                  </span>
                </div>
                {tableNumber && (
                  <span className="rounded-full bg-black/20 px-3 py-1 text-xs font-semibold tracking-wide text-white">
                    Table {tableNumber}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-white/90" />
                <p className="text-sm font-medium text-white/95">
                  {welcomeOffer
                    ? `Unlock ${welcomeOffer.discountPercent}% OFF right now — takes 15 seconds`
                    : 'Join our table club for instant treats'}
                </p>
              </div>
            </div>

            {cafe.status === 'paused' || !welcomeOffer ? (
              <div className="p-6 text-center">
                <p className="text-sm font-medium text-stone-600">
                  Instant table offers are currently unavailable for {cafe.name}.
                  Please ask your server for today&apos;s specials!
                </p>
              </div>
            ) : (
              <form onSubmit={handleCheckin} className="space-y-4 p-6">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/60 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                    Mobile Number (10 digits)
                  </label>
                  <div className="flex overflow-hidden rounded-xl border border-stone-300 bg-stone-50/60 focus-within:border-stone-500 focus-within:bg-white">
                    <span className="flex items-center border-r border-stone-200 bg-stone-100 px-3 text-sm font-semibold text-stone-600">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))
                      }
                      placeholder="9876543210"
                      className="w-full bg-transparent px-3.5 py-2.5 text-sm tracking-wide text-stone-900 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-stone-600">
                    <Gift className="h-3.5 w-3.5 text-stone-500" />
                    Birthday (for free birthday treats)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      aria-label="Birth Day"
                      value={dobDay}
                      onChange={(e) => setDobDay(e.target.value)}
                      className="rounded-xl border border-stone-300 bg-stone-50/60 px-2.5 py-2.5 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Birth Month"
                      value={dobMonth}
                      onChange={(e) => setDobMonth(e.target.value)}
                      className="rounded-xl border border-stone-300 bg-stone-50/60 px-2.5 py-2.5 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
                    >
                      {MONTHS_SHORT.map((m, idx) => (
                        <option key={m} value={idx + 1}>
                          {m}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      inputMode="numeric"
                      min={1930}
                      max={new Date().getFullYear()}
                      value={dobYear}
                      onChange={(e) => setDobYear(e.target.value.slice(0, 4))}
                      placeholder="Year (opt)"
                      className="rounded-xl border border-stone-300 bg-stone-50/60 px-2.5 py-2.5 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-stone-600">
                  <input
                    type="checkbox"
                    checked={whatsappOptIn}
                    onChange={(e) => setWhatsappOptIn(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-stone-900"
                  />
                  <span>
                    Send me exclusive birthday &amp; festive treats from{' '}
                    <strong className="text-stone-800">{cafe.name}</strong> on
                    WhatsApp. No spam, opt out anytime.
                  </span>
                </label>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: cafe.accentColor }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Unlocking Pass...
                    </>
                  ) : (
                    <>
                      <Ticket className="h-4 w-4" />
                      Unlock {welcomeOffer.discountPercent}% Instant Discount
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl shadow-stone-900/10">
            <div
              className="relative px-6 pb-7 pt-6 text-white"
              style={{
                backgroundColor:
                  pass.status === 'REDEEMED' ? '#15803d' : pass.accentColor,
              }}
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-white/90">
                <span>{pass.cafeName}</span>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5">
                  Visit #{pass.visitCount}
                </span>
              </div>

              <div className="mt-5 text-center">
                <div className="inline-flex items-baseline gap-1">
                  <span className="text-6xl font-black tracking-tight">
                    {pass.discountPercent}%
                  </span>
                  <span className="text-2xl font-extrabold uppercase">OFF</span>
                </div>
                <p className="mt-1 text-sm font-medium text-white/95">
                  {pass.offerTitle}
                </p>
              </div>
            </div>

            {/* Ticket perforated divider */}
            <div className="relative flex items-center justify-between bg-white px-4">
              <div className="-ml-7 h-6 w-6 rounded-full bg-[#F7F2EA]" />
              <div className="w-full border-t-2 border-dashed border-stone-200" />
              <div className="-mr-7 h-6 w-6 rounded-full bg-[#F7F2EA]" />
            </div>

            <div className="space-y-5 p-6">
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
                  Instant Pass Code
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-stone-900">
                  {pass.code}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Guest: <strong className="text-stone-800">{pass.customerName}</strong>
                  {pass.tableNumber ? ` • Table ${pass.tableNumber}` : ''}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="h-3.5 w-3.5 text-stone-400" />
                  Valid Today
                </span>
                <span className="font-semibold text-stone-900">
                  {pass.validDate}
                </span>
              </div>

              {pass.status === 'REDEEMED' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" />
                    Pass Redeemed — Enjoy your meal!
                  </div>

                  {pass.googleReviewUrl && (
                    <a
                      href={pass.googleReviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                    >
                      Loved the vibe? Leave a quick Google Review
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ) : !showPinPad ? (
                <div className="space-y-2">
                  <p className="text-center text-xs text-stone-500">
                    Show this screen to your server while billing.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPinPad(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-stone-800"
                  >
                    <KeyRound className="h-4 w-4" />
                    Staff: Tap to Redeem
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleStaffRedeem}
                  className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-stone-700">
                      Enter 4-Digit Staff PIN
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPinPad(false);
                        setRedeemError('');
                      }}
                      className="text-xs font-medium text-stone-500 hover:text-stone-800"
                    >
                      Cancel
                    </button>
                  </div>

                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    autoFocus
                    value={pin}
                    onChange={(e) =>
                      setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))
                    }
                    placeholder="••••"
                    className="w-full rounded-xl border border-stone-300 bg-white py-2.5 text-center font-mono text-2xl tracking-[0.5em] text-stone-900 outline-none focus:border-stone-900"
                  />

                  {redeemError && (
                    <p className="text-center text-xs font-medium text-rose-600">
                      {redeemError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={redeeming || pin.length < 4}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {redeeming ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Confirm Redemption'
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-[11px] text-stone-400">
          Powered by TableBrew
        </p>
      </div>
    </div>
  );
}
