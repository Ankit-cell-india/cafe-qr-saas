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
  Send,
  ShieldCheck,
  Sparkles,
  Star,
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
  customerId?: number;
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

  // V2: Google Review Shield (1-5 Star Rating Router) state
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewStep, setReviewStep] = useState<
    'idle' | 'google_ready' | 'private_form' | 'private_sent'
  >('idle');
  const [feedbackText, setFeedbackText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [resolvedGoogleUrl, setResolvedGoogleUrl] = useState<string | null>(
    cafe.googleReviewUrl
  );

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
      setResolvedGoogleUrl(data.pass?.googleReviewUrl ?? cafe.googleReviewUrl);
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

  async function handleStarTap(star: number) {
    if (!pass || reviewSubmitting) return;
    setSelectedRating(star);
    setReviewError('');

    if (star >= 4) {
      setReviewSubmitting(true);
      try {
        const res = await fetch('/api/public/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cafeSlug: cafe.slug,
            customerId: pass.customerId ?? null,
            redemptionId: pass.redemptionId,
            rating: star,
            feedbackText: null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setReviewError(data.error || 'Could not record your rating.');
          return;
        }
        setResolvedGoogleUrl(data.googleReviewUrl ?? pass.googleReviewUrl ?? null);
        setReviewStep('google_ready');
      } catch {
        setReviewError('Connection hiccup — please tap again.');
      } finally {
        setReviewSubmitting(false);
      }
    } else {
      setReviewStep('private_form');
    }
  }

  async function handlePrivateFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pass || selectedRating < 1 || selectedRating > 3) return;
    setReviewError('');
    setReviewSubmitting(true);
    try {
      const res = await fetch('/api/public/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cafeSlug: cafe.slug,
          customerId: pass.customerId ?? null,
          redemptionId: pass.redemptionId,
          rating: selectedRating,
          feedbackText: feedbackText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || 'Could not send your feedback.');
        return;
      }
      setReviewStep('private_sent');
    } catch {
      setReviewError('Connection hiccup — please try sending again.');
    } finally {
      setReviewSubmitting(false);
    }
  }

  const activeStarDisplay = hoverRating || selectedRating;

  return (
    <div className="cafe-ambient-mesh relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-6">
      {/* Cafe-tinted refractive ambient depth orbs behind glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
        style={{ backgroundColor: cafe.accentColor }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-24 -right-20 h-72 w-72 rounded-full opacity-25 blur-3xl"
        style={{ backgroundColor: cafe.accentColor }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-24 top-1/3 h-64 w-64 rounded-full bg-amber-300/30 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md space-y-4">
        {!pass ? (
          <div className="liquid-glass overflow-hidden rounded-[32px]">
            <div
              className="relative px-6 pb-5 pt-6 text-white"
              style={{
                background: `linear-gradient(145deg, ${cafe.accentColor}f0 0%, ${cafe.accentColor}cc 100%)`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/50"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/30 bg-white/20 shadow-inner backdrop-blur-md">
                    <Coffee className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-lg font-bold tracking-tight drop-shadow-sm">
                    {cafe.name}
                  </span>
                </div>
                {tableNumber && (
                  <span className="rounded-full border border-white/30 bg-black/20 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-md">
                    Table {tableNumber}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/20 bg-black/10 px-3.5 py-2 backdrop-blur-sm">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-100" />
                <p className="text-xs font-semibold text-white sm:text-sm">
                  {welcomeOffer
                    ? `Unlock ${welcomeOffer.discountPercent}% OFF right now — takes 15 seconds`
                    : 'Join our table club for instant treats'}
                </p>
              </div>
            </div>

            {cafe.status === 'paused' || !welcomeOffer ? (
              <div className="p-6 text-center">
                <p className="rounded-2xl bg-white/90 p-4 text-sm font-medium text-stone-700 shadow-sm">
                  Instant table offers are currently unavailable for {cafe.name}.
                  Please ask your server for today&apos;s specials!
                </p>
              </div>
            ) : (
              <form onSubmit={handleCheckin} className="space-y-4 p-6">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-800">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-2xl border border-stone-300/90 bg-white px-4 py-3 text-sm font-medium text-stone-950 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-900/10"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-800">
                    Mobile Number (10 digits)
                  </label>
                  <div className="flex overflow-hidden rounded-2xl border border-stone-300/90 bg-white shadow-sm focus-within:border-stone-700 focus-within:ring-2 focus-within:ring-stone-900/10">
                    <span className="flex items-center border-r border-stone-200 bg-stone-100 px-3.5 text-sm font-bold text-stone-700">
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
                      className="w-full bg-white px-3.5 py-3 text-sm font-medium tracking-wide text-stone-950 outline-none placeholder:text-stone-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-800">
                    <Gift className="h-3.5 w-3.5 text-stone-600" />
                    Birthday (for free birthday treats)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      aria-label="Birth Day"
                      value={dobDay}
                      onChange={(e) => setDobDay(e.target.value)}
                      className="rounded-2xl border border-stone-300/90 bg-white px-3 py-3 text-sm font-medium text-stone-950 shadow-sm outline-none focus:border-stone-700 focus:ring-2 focus:ring-stone-900/10"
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
                      className="rounded-2xl border border-stone-300/90 bg-white px-3 py-3 text-sm font-medium text-stone-950 shadow-sm outline-none focus:border-stone-700 focus:ring-2 focus:ring-stone-900/10"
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
                      className="rounded-2xl border border-stone-300/90 bg-white px-3 py-3 text-sm font-medium text-stone-950 shadow-sm outline-none placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-900/10"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-stone-200/90 bg-white/95 p-3.5 text-xs leading-relaxed text-stone-700 shadow-sm">
                  <input
                    type="checkbox"
                    checked={whatsappOptIn}
                    onChange={(e) => setWhatsappOptIn(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-stone-900"
                  />
                  <span>
                    Send me exclusive birthday &amp; festive treats from{' '}
                    <strong className="text-stone-950">{cafe.name}</strong> on
                    WhatsApp. No spam, opt out anytime.
                  </span>
                </label>

                {error && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: cafe.accentColor }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-stone-900/15 transition duration-200 hover:brightness-105 active:scale-[0.985] disabled:opacity-60"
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
          <>
            <div className="liquid-glass pass-reveal overflow-hidden rounded-[32px]">
              <div
                className="relative overflow-hidden px-6 pb-8 pt-6 text-white"
                style={{
                  background:
                    pass.status === 'REDEEMED'
                      ? 'linear-gradient(145deg, #15803d 0%, #166534 100%)'
                      : `linear-gradient(145deg, ${pass.accentColor}f2 0%, ${pass.accentColor}cc 100%)`,
                }}
              >
                <div className="pass-shimmer-overlay" aria-hidden="true" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/60"
                />

                <div className="relative z-10 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-white/95">
                  <span className="drop-shadow-sm">{pass.cafeName}</span>
                  <span className="rounded-full border border-white/35 bg-white/20 px-3 py-0.5 backdrop-blur-md">
                    Visit #{pass.visitCount}
                  </span>
                </div>

                <div className="relative z-10 mt-6 text-center">
                  <div className="inline-flex items-baseline gap-1.5 drop-shadow-sm">
                    <span className="text-6xl font-black tracking-tight tabular-nums">
                      {pass.discountPercent}%
                    </span>
                    <span className="text-2xl font-extrabold uppercase">OFF</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white/95">
                    {pass.offerTitle}
                  </p>
                </div>
              </div>

              {/* Ticket perforated divider */}
              <div className="relative flex items-center justify-between px-4">
                <div className="-ml-7 h-6 w-6 rounded-full bg-stone-900/10 shadow-inner" />
                <div className="w-full border-t-2 border-dashed border-stone-400/40" />
                <div className="-mr-7 h-6 w-6 rounded-full bg-stone-900/10 shadow-inner" />
              </div>

              <div className="space-y-4 p-6">
                {/* Crisp solid white pass code card (no glass-on-glass) */}
                <div className="rounded-2xl border border-stone-200/90 bg-white p-4 text-center shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-stone-500">
                    Instant Pass Code
                  </p>
                  <p className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-stone-950">
                    {pass.code}
                  </p>
                  <p className="mt-1 text-xs text-stone-600">
                    Guest:{' '}
                    <strong className="text-stone-950">{pass.customerName}</strong>
                    {pass.tableNumber ? ` • Table ${pass.tableNumber}` : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-stone-200/80 bg-white/95 px-4 py-3 text-xs text-stone-700 shadow-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Calendar className="h-3.5 w-3.5 text-stone-500" />
                    Valid Today
                  </span>
                  <span className="font-bold text-stone-950">
                    {pass.validDate}
                  </span>
                </div>

                {pass.status === 'REDEEMED' ? (
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-bold text-emerald-900 shadow-sm">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    Pass Redeemed — Enjoy your meal!
                  </div>
                ) : !showPinPad ? (
                  <div className="space-y-2.5">
                    <p className="text-center text-xs font-medium text-stone-700">
                      Show this screen to your server while billing.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowPinPad(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-950 px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-stone-800 active:scale-[0.985]"
                    >
                      <KeyRound className="h-4 w-4" />
                      Staff: Tap to Redeem
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleStaffRedeem}
                    className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide text-stone-800">
                        Enter 4-Digit Staff PIN
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPinPad(false);
                          setRedeemError('');
                        }}
                        className="text-xs font-semibold text-stone-500 hover:text-stone-900"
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
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 text-center font-mono text-2xl tracking-[0.5em] text-stone-950 outline-none focus:border-stone-900 focus:bg-white"
                    />

                    {redeemError && (
                      <p className="text-center text-xs font-semibold text-rose-600">
                        {redeemError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={redeeming || pin.length < 4}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.985] disabled:opacity-50"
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

            {/* V2: Post-Redemption Liquid Glass Rating Card (Google Review Shield) */}
            {pass.status === 'REDEEMED' && (
              <div className="liquid-glass pass-reveal rounded-[28px] p-5">
                {reviewStep === 'idle' && (
                  <div className="text-center">
                    <p className="text-sm font-bold text-stone-950">
                      How was your experience today?
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Tap a star to share quick feedback with {pass.cafeName}
                    </p>

                    <div
                      className="mt-4 flex items-center justify-center gap-2"
                      onMouseLeave={() => setHoverRating(0)}
                    >
                      {[1, 2, 3, 4, 5].map((star) => {
                        const lit = star <= activeStarDisplay;
                        return (
                          <button
                            key={star}
                            type="button"
                            disabled={reviewSubmitting}
                            aria-label={`Rate ${star} out of 5 stars`}
                            onMouseEnter={() => setHoverRating(star)}
                            onClick={() => handleStarTap(star)}
                            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-stone-200/90 bg-white shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-amber-300 active:scale-95 disabled:opacity-60"
                          >
                            <Star
                              className={
                                lit
                                  ? 'h-6 w-6 fill-amber-400 text-amber-500'
                                  : 'h-6 w-6 text-stone-300'
                              }
                            />
                          </button>
                        );
                      })}
                    </div>

                    {reviewSubmitting && (
                      <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving your rating...
                      </div>
                    )}

                    {reviewError && (
                      <p className="mt-3 text-xs font-semibold text-rose-600">
                        {reviewError}
                      </p>
                    )}
                  </div>
                )}

                {reviewStep === 'google_ready' && (
                  <div className="space-y-3 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-stone-950">
                        Thank you for the {selectedRating}-star love!
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-stone-700">
                        {resolvedGoogleUrl
                          ? `We're thrilled you enjoyed ${pass.cafeName}. A quick 10-second Google review helps our local cafe hugely!`
                          : `We're so glad you had a great time at ${pass.cafeName}. Hope to see you back at your favourite table soon!`}
                      </p>
                    </div>

                    {resolvedGoogleUrl && (
                      <a
                        href={resolvedGoogleUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ backgroundColor: pass.accentColor }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-105 active:scale-[0.985]"
                      >
                        Leave a Quick Google Review ⭐
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                )}

                {reviewStep === 'private_form' && (
                  <form
                    onSubmit={handlePrivateFeedbackSubmit}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            aria-label={`Change rating to ${star} stars`}
                            onClick={() => handleStarTap(star)}
                            className="p-0.5 transition active:scale-90"
                          >
                            <Star
                              className={
                                star <= selectedRating
                                  ? 'h-5 w-5 fill-amber-400 text-amber-500'
                                  : 'h-5 w-5 text-stone-300'
                              }
                            />
                          </button>
                        ))}
                      </div>
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
                        Direct to Owner
                      </span>
                    </div>

                    <p className="text-xs font-medium leading-relaxed text-stone-800">
                      We&apos;re sorry we missed the mark. Tell the owner
                      directly so we can fix it.
                    </p>

                    <textarea
                      rows={3}
                      required
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="What could we have done better today? (food, service, seating...)"
                      className="w-full rounded-2xl border border-stone-300/90 bg-white p-3 text-sm text-stone-950 shadow-sm outline-none placeholder:text-stone-400 focus:border-stone-700 focus:ring-2 focus:ring-stone-900/10"
                    />

                    {reviewError && (
                      <p className="text-xs font-semibold text-rose-600">
                        {reviewError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={reviewSubmitting || feedbackText.trim().length < 2}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-950 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-stone-800 active:scale-[0.985] disabled:opacity-50"
                    >
                      {reviewSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Sending Privately...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          Send Private Note to Manager
                        </>
                      )}
                    </button>
                  </form>
                )}

                {reviewStep === 'private_sent' && (
                  <div className="space-y-2 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-bold text-stone-950">
                      Sent privately to the manager
                    </p>
                    <p className="text-xs leading-relaxed text-stone-700">
                      Thank you for speaking up honestly. The owner of{' '}
                      {pass.cafeName} has received your note so we can make your
                      next visit much better.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        <p className="text-center text-[11px] font-medium text-stone-500">
          Powered by TableBrew
        </p>
      </div>
    </div>
  );
}
