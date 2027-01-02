'use client';

import type { CSSProperties, FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coffee,
  ExternalLink,
  Gift,
  Home,
  Loader2,
  LogOut,
  Megaphone,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  QrCode,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import type {
  Cafe,
  CampaignTriggerType,
  Offer,
  OfferType,
  ReviewRoute,
} from '@/lib/types';
import {
  MONTHS_SHORT,
  buildWhatsAppUrl,
  personalizeGuestMessage,
} from '@/lib/utils';

type TabKey = 'home' | 'campaigns' | 'qr';

interface CustomerRow {
  id: number;
  name: string;
  phone: string;
  dob_day: number;
  dob_month: number;
  dob_year: number | null;
  visit_count: number;
  last_visit_at: string;
  whatsapp_opt_in: number;
  days_since_last_visit: number;
}

interface CampaignTarget extends CustomerRow {
  days_until_birthday: number;
  is_upcoming_birthday: boolean;
}

interface RecentMessageRow {
  id: number;
  trigger_type: string;
  message_body: string;
  channel: string;
  status: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
}

interface OverviewResponse {
  cafe: Cafe;
  kpis: {
    totalCustomers: number;
    offersRedeemed: number;
    messagesSentThisMonth: number;
    monthlyMsgLimit: number;
    repeatVisitors: number;
  };
  customers: CustomerRow[];
  offers: Offer[];
  recentMessages: RecentMessageRow[];
}

interface OwnerReviewRow {
  id: number;
  rating: number;
  feedback_text: string | null;
  routed_to: ReviewRoute;
  created_at: string;
  customer_name: string | null;
  customer_phone: string | null;
}

interface OwnerReviewsResponse {
  avgRating: number;
  totalReviews: number;
  googleRedirects: number;
  privateFeedbackCount: number;
  reviews: OwnerReviewRow[];
}

interface QrSticker {
  tableNumber: number;
  url: string;
  dataUrl: string;
}

export default function OwnerDashboardClient({
  userEmail,
  initialAccentColor = '#b45309',
}: {
  userEmail: string;
  initialAccentColor?: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [reviewsData, setReviewsData] = useState<OwnerReviewsResponse | null>(
    null
  );
  const [reviewFilter, setReviewFilter] = useState<'private' | 'all'>('private');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Campaigns state
  const [triggerType, setTriggerType] = useState<CampaignTriggerType>('BIRTHDAY');
  const [targets, setTargets] = useState<CampaignTarget[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [festivalName, setFestivalName] = useState('Diwali Special');
  const [messageDraft, setMessageDraft] = useState('');
  const [previewMeta, setPreviewMeta] = useState<{
    source: string;
    model: string;
  } | null>(null);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignBanner, setCampaignBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [openedWhatsAppKeys, setOpenedWhatsAppKeys] = useState<
    Record<string, boolean>
  >({});
  const [testPhone, setTestPhone] = useState('');

  // Offers state
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDiscount, setOfferDiscount] = useState('15');
  const [offerType, setOfferType] = useState<OfferType>('FESTIVAL');
  const [offerTone, setOfferTone] = useState('');
  const [creatingOffer, setCreatingOffer] = useState(false);
  const [offerError, setOfferError] = useState('');

  // Google Review Shield settings state
  const [googleUrlDraft, setGoogleUrlDraft] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsBanner, setSettingsBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // QR generator state
  const [startTable, setStartTable] = useState('1');
  const [endTable, setEndTable] = useState('6');
  const [qrStickers, setQrStickers] = useState<QrSticker[]>([]);
  const [generatingQr, setGeneratingQr] = useState(false);
  const [qrError, setQrError] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const [overviewRes, reviewsRes] = await Promise.all([
        fetch('/api/owner/overview', { cache: 'no-store' }),
        fetch('/api/owner/reviews', { cache: 'no-store' }),
      ]);

      if (overviewRes.status === 401 || reviewsRes.status === 401) {
        router.push('/login');
        return;
      }

      const overviewJson: OverviewResponse = await overviewRes.json();
      setOverview(overviewJson);
      setGoogleUrlDraft(overviewJson.cafe.google_review_url || '');

      if (reviewsRes.ok) {
        const reviewsJson: OwnerReviewsResponse = await reviewsRes.json();
        setReviewsData(reviewsJson);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadCampaignTargets = useCallback(async (type: CampaignTriggerType) => {
    setTargetsLoading(true);
    setCampaignBanner(null);
    setPreviewMeta(null);
    setMessageDraft('');
    try {
      const res = await fetch(`/api/owner/campaigns/targets?type=${type}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      const list: CampaignTarget[] = data.targets || [];
      setTargets(list);
      setSelectedIds(list.map((t) => t.id));
    } finally {
      setTargetsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === 'campaigns') {
      loadCampaignTargets(triggerType);
    }
  }, [activeTab, triggerType, loadCampaignTargets]);

  const filteredCustomers = useMemo(() => {
    if (!overview) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return overview.customers;
    return overview.customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [overview, searchQuery]);

  const displayedReviews = useMemo(() => {
    const list = reviewsData?.reviews || [];
    if (reviewFilter === 'private') {
      return list.filter((r) => r.routed_to === 'PRIVATE');
    }
    return list;
  }, [reviewsData, reviewFilter]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  async function handleGeneratePreview() {
    setGeneratingPreview(true);
    setCampaignBanner(null);
    try {
      const res = await fetch('/api/owner/campaigns/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          triggerType,
          festivalName: triggerType === 'FESTIVAL' ? festivalName : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCampaignBanner({
          type: 'error',
          text: data.error || 'Failed to generate preview.',
        });
        return;
      }
      setMessageDraft(data.message);
      setPreviewMeta({ source: data.source, model: data.model });
    } catch {
      setCampaignBanner({
        type: 'error',
        text: 'Network error while generating preview.',
      });
    } finally {
      setGeneratingPreview(false);
    }
  }

  async function handleSendCampaign() {
    setSendingCampaign(true);
    setCampaignBanner(null);
    try {
      const res = await fetch('/api/owner/campaigns/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          triggerType,
          messageBody: messageDraft,
          customerIds: selectedIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCampaignBanner({
          type: 'error',
          text: data.error || 'Failed to send campaign.',
        });
        return;
      }
      setCampaignBanner({
        type: 'success',
        text: `Campaign logged (SIMULATED WhatsApp) to ${data.sentCount} guest${
          data.sentCount === 1 ? '' : 's'
        }. Remaining monthly quota: ${data.remainingQuota}.`,
      });
      await loadOverview();
    } catch {
      setCampaignBanner({
        type: 'error',
        text: 'Network error while sending campaign.',
      });
    } finally {
      setSendingCampaign(false);
    }
  }

  async function handleCreateOffer(e: FormEvent) {
    e.preventDefault();
    setOfferError('');
    setCreatingOffer(true);
    try {
      const res = await fetch('/api/owner/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: offerTitle,
          discountPercent: Number(offerDiscount),
          type: offerType,
          toneNotes: offerTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOfferError(data.error || 'Could not create offer.');
        return;
      }
      setOfferTitle('');
      setOfferTone('');
      await loadOverview();
    } finally {
      setCreatingOffer(false);
    }
  }

  async function handleToggleOffer(offer: Offer) {
    await fetch('/api/owner/offers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: offer.id, isActive: offer.is_active ? 0 : 1 }),
    });
    await loadOverview();
  }

  async function handleSaveReviewSettings(e: FormEvent) {
    e.preventDefault();
    setSettingsBanner(null);
    setSavingSettings(true);
    try {
      const res = await fetch('/api/owner/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleReviewUrl: googleUrlDraft }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSettingsBanner({
          type: 'error',
          text: data.error || 'Could not save Google review link.',
        });
        return;
      }
      setGoogleUrlDraft(data.googleReviewUrl || '');
      setSettingsBanner({
        type: 'success',
        text: data.googleReviewUrl
          ? 'Google Review Shield link saved! 4–5★ guests will now be guided here.'
          : 'Google review link cleared. 4–5★ guests will see a warm thank-you card.',
      });
      await loadOverview();
    } catch {
      setSettingsBanner({
        type: 'error',
        text: 'Network error while saving settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleGenerateQr(e?: FormEvent) {
    if (e) e.preventDefault();
    setQrError('');
    setGeneratingQr(true);
    try {
      const res = await fetch('/api/owner/qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startTable: Number(startTable),
          endTable: Number(endTable),
          origin: typeof window !== 'undefined' ? window.location.origin : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQrError(data.error || 'Failed to generate QR stickers.');
        return;
      }
      setQrStickers(data.stickers || []);
    } finally {
      setGeneratingQr(false);
    }
  }

  function toggleRecipient(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const accent =
    overview?.cafe?.accent_color?.trim() || initialAccentColor || '#b45309';

  if (loading || !overview) {
    return (
      <div
        className="cafe-ambient-mesh flex min-h-screen items-center justify-center"
        style={{ '--cafe-accent': accent } as CSSProperties}
      >
        <div className="liquid-glass-pill flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold text-stone-700">
          <Loader2
            className="h-4 w-4 animate-spin"
            style={{ color: accent }}
          />
          Loading cafe command center...
        </div>
      </div>
    );
  }

  const { cafe, kpis } = overview;
  const quotaPct = Math.min(
    100,
    Math.round((kpis.messagesSentThisMonth / Math.max(1, kpis.monthlyMsgLimit)) * 100)
  );
  const sampleFirstName =
    targets.find((t) => selectedIds.includes(t.id))?.name.split(' ')[0] || 'Aarav';

  function getDefaultCampaignTemplate(): string {
    if (triggerType === 'BIRTHDAY') {
      return `Hey {name}! Wishing you a very happy birthday in advance from all of us at ${cafe.name}. Drop by this week with your friends for a special birthday treat — just show this message at the counter!`;
    }
    if (triggerType === 'WINBACK') {
      return `Hey {name}, we've missed seeing you at ${cafe.name}! Swing by this week for a fresh brew and enjoy a special welcome-back offer on your table. Just show this message while billing.`;
    }
    const occasion = festivalName.trim() || 'this festive season';
    return `Hey {name}! Warm wishes for ${occasion} from everyone at ${cafe.name}. Drop in with your favourites for a festive treat on us — just show this message at the counter!`;
  }

  function getPersonalizedOfferForGuest(guestName: string): string {
    const baseTemplate = messageDraft.trim() || getDefaultCampaignTemplate();
    return personalizeGuestMessage(baseTemplate, guestName, sampleFirstName);
  }

  const cleanedTestDigits = testPhone.replace(/\D/g, '');
  const canSendTestPhone = cleanedTestDigits.length >= 10;
  const testPhoneMessage = getPersonalizedOfferForGuest(sampleFirstName);

  const navItems: { key: TabKey; label: string; icon: typeof Home }[] = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'campaigns', label: 'Campaigns', icon: Megaphone },
    { key: 'qr', label: 'QR & Offers', icon: QrCode },
  ];

  return (
    <div
      className="cafe-ambient-mesh min-h-screen text-stone-900"
      style={{ '--cafe-accent': accent } as CSSProperties}
    >
      {/* Floating Frosted Pill Header & Navigation */}
      <header className="no-print sticky top-0 z-30 px-4 pt-3.5 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-2.5">
          <div className="liquid-glass-pill flex items-center justify-between gap-3 rounded-full px-3.5 py-2 sm:px-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
                style={{ backgroundColor: accent }}
              >
                <Coffee className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-sm font-bold leading-none text-stone-950 sm:text-base">
                    {cafe.name}
                  </h1>
                  <span
                    className={
                      cafe.status === 'active'
                        ? 'rounded-full bg-emerald-100/90 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-900'
                        : cafe.status === 'trial'
                        ? 'rounded-full bg-amber-100/90 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900'
                        : 'rounded-full bg-rose-100/90 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-900'
                    }
                  >
                    {cafe.status}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-stone-600">
                  {userEmail} • PIN:{' '}
                  <span className="font-mono font-bold text-stone-800">
                    {cafe.staff_pin}
                  </span>
                </p>
              </div>
            </div>

            {/* Desktop inline pill tabs */}
            <nav
              aria-label="Dashboard sections"
              className="hidden items-center gap-1 rounded-full bg-stone-900/5 p-1 md:flex"
            >
              {navItems.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    style={
                      isActive
                        ? { backgroundColor: accent, color: '#ffffff' }
                        : undefined
                    }
                    className={
                      isActive
                        ? 'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition active:scale-[0.97]'
                        : 'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white/70 hover:text-stone-950 active:scale-[0.97]'
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href={`/c/${cafe.slug}?table=1`}
                target="_blank"
                className="hidden items-center gap-1 rounded-full border border-stone-300/70 bg-white/80 px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-white active:scale-[0.97] sm:inline-flex"
              >
                Preview QR
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-full border border-stone-300/70 bg-white/80 px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-white active:scale-[0.97]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>

          {/* Mobile floating pill tab switcher */}
          <nav
            aria-label="Mobile dashboard sections"
            className="liquid-glass-pill flex items-center gap-1 rounded-full p-1 md:hidden"
          >
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  style={
                    isActive
                      ? { backgroundColor: accent, color: '#ffffff' }
                      : undefined
                  }
                  className={
                    isActive
                      ? 'flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-white shadow-sm transition active:scale-[0.97]'
                      : 'flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-white/60 active:scale-[0.97]'
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* TAB 1: HOME */}
        {activeTab === 'home' && (
          <div className="no-print space-y-6">
            {/* 4 Liquid Glass KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="liquid-glass liquid-glass-interactive rounded-[24px] p-5">
                <div className="flex items-center justify-between text-stone-600">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Total Customers
                  </span>
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 shadow-sm"
                    style={{ color: accent }}
                  >
                    <Users className="h-3.5 w-3.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums text-stone-950">
                  {kpis.totalCustomers}
                </p>
                <p className="mt-1 text-xs font-medium text-stone-600">
                  Captured via table QR
                </p>
              </div>

              <div className="liquid-glass liquid-glass-interactive rounded-[24px] p-5">
                <div className="flex items-center justify-between text-stone-600">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Offers Redeemed
                  </span>
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 shadow-sm"
                    style={{ color: accent }}
                  >
                    <Ticket className="h-3.5 w-3.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums text-stone-950">
                  {kpis.offersRedeemed}
                </p>
                <p className="mt-1 text-xs font-medium text-stone-600">
                  Verified with staff PIN
                </p>
              </div>

              <div className="liquid-glass liquid-glass-interactive rounded-[24px] p-5">
                <div className="flex items-center justify-between text-stone-600">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    AI Messages (Mo)
                  </span>
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 shadow-sm"
                    style={{ color: accent }}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums text-stone-950">
                  {kpis.messagesSentThisMonth}
                  <span className="text-base font-semibold text-stone-500">
                    /{kpis.monthlyMsgLimit}
                  </span>
                </p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-900/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${quotaPct}%`, backgroundColor: accent }}
                  />
                </div>
              </div>

              <div className="liquid-glass liquid-glass-interactive rounded-[24px] p-5">
                <div className="flex items-center justify-between text-stone-600">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Repeat Visitors
                  </span>
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 shadow-sm"
                    style={{ color: accent }}
                  >
                    <Gift className="h-3.5 w-3.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums text-stone-950">
                  {kpis.repeatVisitors}
                </p>
                <p className="mt-1 text-xs font-medium text-stone-600">
                  Guests with 2+ visits
                </p>
              </div>
            </div>

            {/* V2: Reviews & Private Feedback Shield Card (Crisp Solid White) */}
            <div className="overflow-hidden rounded-[24px] border border-stone-200/90 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-stone-100 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-stone-200 bg-stone-50"
                    style={{ color: accent }}
                  >
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-stone-950">
                      Reviews &amp; Private Feedback
                    </h2>
                    <p className="text-xs text-stone-500">
                      4–5★ guests route to Google Maps • 1–3★ alerts come
                      privately to you
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-900">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    <span className="tabular-nums">
                      {reviewsData && reviewsData.totalReviews > 0
                        ? reviewsData.avgRating.toFixed(1)
                        : '—'}
                    </span>
                    <span className="font-medium text-stone-500">Avg</span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
                    <span className="tabular-nums">
                      {reviewsData?.googleRedirects ?? 0}
                    </span>
                    <span className="font-medium text-emerald-700">
                      Google (4–5★)
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-900">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                    <span className="tabular-nums">
                      {reviewsData?.privateFeedbackCount ?? 0}
                    </span>
                    <span className="font-medium text-rose-700">
                      Private Alerts
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/70 px-5 py-2.5">
                <div className="inline-flex gap-1 rounded-full bg-stone-200/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => setReviewFilter('private')}
                    className={
                      reviewFilter === 'private'
                        ? 'rounded-full bg-white px-3 py-1 text-xs font-bold text-stone-950 shadow-sm'
                        : 'rounded-full px-3 py-1 text-xs font-semibold text-stone-600 hover:text-stone-900'
                    }
                  >
                    Private Alerts (1–3★)
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewFilter('all')}
                    className={
                      reviewFilter === 'all'
                        ? 'rounded-full bg-white px-3 py-1 text-xs font-bold text-stone-950 shadow-sm'
                        : 'rounded-full px-3 py-1 text-xs font-semibold text-stone-600 hover:text-stone-900'
                    }
                  >
                    All Recent ({reviewsData?.reviews.length ?? 0})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('qr')}
                  style={{ color: accent }}
                  className="text-xs font-semibold hover:underline"
                >
                  Configure Google Link →
                </button>
              </div>

              <div className="divide-y divide-stone-100">
                {displayedReviews.length === 0 ? (
                  <div className="px-5 py-8 text-center text-xs text-stone-500">
                    {reviewFilter === 'private'
                      ? 'No private 1–3★ alerts yet — all quiet! When a guest submits private feedback after redeeming a pass, it will appear right here with their phone number.'
                      : 'No ratings recorded yet. Ratings appear automatically right after staff redeems a guest pass.'}
                  </div>
                ) : (
                  displayedReviews.map((rev) => {
                    const isPrivate = rev.routed_to === 'PRIVATE';
                    const guestFirstName =
                      (rev.customer_name || 'there').trim().split(/\s+/)[0] ||
                      'there';
                    const apologyMessage = `Hi ${guestFirstName}, thank you for letting us know about your visit at ${cafe.name}. We're truly sorry we fell short today and would love to make it right on your next cup — please ask for me when you drop by!`;

                    return (
                      <div
                        key={rev.id}
                        className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-start"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={
                                isPrivate
                                  ? 'inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-800'
                                  : 'inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800'
                              }
                            >
                              <Star className="h-3 w-3 fill-current" />
                              {rev.rating}/5
                            </span>

                            <span className="text-sm font-bold text-stone-950">
                              {rev.customer_name || 'Walk-in Guest'}
                            </span>

                            {rev.customer_phone && (
                              <a
                                href={`tel:+91${rev.customer_phone}`}
                                className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-stone-800 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
                              >
                                <Phone className="h-3 w-3 text-emerald-700" />
                                +91 {rev.customer_phone}
                              </a>
                            )}

                            {isPrivate && rev.customer_phone && (
                              <a
                                href={buildWhatsAppUrl(
                                  rev.customer_phone,
                                  apologyMessage
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full bg-[#16a34a] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#15803d] active:scale-[0.97]"
                              >
                                <MessageCircle className="h-3 w-3" />
                                WhatsApp Apology
                              </a>
                            )}

                            <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                              {isPrivate ? 'PRIVATE' : 'GOOGLE'}
                            </span>
                          </div>

                          {rev.feedback_text ? (
                            <p className="text-sm leading-relaxed text-stone-700">
                              &ldquo;{rev.feedback_text}&rdquo;
                            </p>
                          ) : (
                            <p className="text-xs italic text-stone-400">
                              {isPrivate
                                ? 'No written comment left.'
                                : 'Routed to Google Maps review page.'}
                            </p>
                          )}
                        </div>

                        <span className="shrink-0 font-mono text-[11px] text-stone-400">
                          {rev.created_at}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Razor-Sharp Solid White Customer Table (No Glass-on-Glass) */}
            <div className="overflow-hidden rounded-[24px] border border-stone-200/90 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-stone-100 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-stone-950">
                    Walk-In Customer Directory
                  </h2>
                  <p className="text-xs text-stone-500">
                    Track visit frequency and spot regulars ready for a win-back
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name or phone..."
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm text-stone-950 outline-none transition focus:border-stone-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-100 bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      <th className="px-5 py-3">Guest</th>
                      <th className="px-5 py-3">Phone</th>
                      <th className="px-5 py-3">Birthday</th>
                      <th className="px-5 py-3">Visits</th>
                      <th className="px-5 py-3">Last Visit</th>
                      <th className="px-5 py-3">WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-8 text-center text-sm text-stone-500"
                        >
                          No matching customers found.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((c) => {
                        const d = c.days_since_last_visit;
                        const recencyClass =
                          d >= 30
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : d >= 14
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200';
                        return (
                          <tr key={c.id} className="transition hover:bg-stone-50/80">
                            <td className="px-5 py-3.5 font-semibold text-stone-950">
                              {c.name}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-stone-700">
                              +91 {c.phone}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-stone-600">
                              {c.dob_day} {MONTHS_SHORT[c.dob_month - 1]}
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-stone-800">
                                {c.visit_count}x
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${recencyClass}`}
                              >
                                {d === 0
                                  ? 'Today'
                                  : d === 1
                                  ? '1 day ago'
                                  : `${d} days ago`}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs">
                              {c.whatsapp_opt_in ? (
                                <span className="font-semibold text-emerald-700">
                                  Opted-In
                                </span>
                              ) : (
                                <span className="text-stone-400">No</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CAMPAIGNS */}
        {activeTab === 'campaigns' && (
          <div className="no-print space-y-6">
            {/* Floating Frosted Sub-Trigger Pill Switcher */}
            <div className="liquid-glass-pill inline-flex flex-wrap gap-1 rounded-full p-1.5">
              {[
                {
                  key: 'BIRTHDAY' as CampaignTriggerType,
                  label: 'Birthdays (Next 3 Days)',
                },
                {
                  key: 'WINBACK' as CampaignTriggerType,
                  label: '30-Day Win-Back',
                },
                {
                  key: 'FESTIVAL' as CampaignTriggerType,
                  label: 'Festival Broadcast',
                },
              ].map((sub) => {
                const isSubActive = triggerType === sub.key;
                return (
                  <button
                    key={sub.key}
                    type="button"
                    onClick={() => setTriggerType(sub.key)}
                    style={
                      isSubActive
                        ? { backgroundColor: accent, color: '#ffffff' }
                        : undefined
                    }
                    className={
                      isSubActive
                        ? 'rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-sm transition active:scale-[0.97] sm:text-sm'
                        : 'rounded-full px-4 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white/70 hover:text-stone-950 active:scale-[0.97] sm:text-sm'
                    }
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-6 lg:grid-cols-5">
              {/* Left: Crisp Solid White Eligible Audience with 1-Tap WhatsApp */}
              <div className="rounded-[24px] border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-stone-950">
                      Eligible Guests ({targets.length})
                    </h2>
                    <p className="text-xs text-stone-500">
                      {selectedIds.length} selected • 1-tap WhatsApp ready
                    </p>
                  </div>
                  {targets.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds(
                          selectedIds.length === targets.length
                            ? []
                            : targets.map((t) => t.id)
                        )
                      }
                      style={{ color: accent }}
                      className="text-xs font-semibold hover:underline"
                    >
                      {selectedIds.length === targets.length
                        ? 'Clear all'
                        : 'Select all'}
                    </button>
                  )}
                </div>

                {targetsLoading ? (
                  <div className="flex items-center justify-center py-12 text-xs text-stone-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Finding matching guests...
                  </div>
                ) : targets.length === 0 ? (
                  <div className="mt-4 rounded-xl bg-stone-50 p-6 text-center text-xs text-stone-500">
                    No opted-in guests currently match this trigger.
                  </div>
                ) : (
                  <div className="mt-4 max-h-[28rem] space-y-2.5 overflow-y-auto pr-1">
                    {targets.map((t) => {
                      const checked = selectedIds.includes(t.id);
                      const waKey = `${triggerType}:${t.id}`;
                      const wasOpened = Boolean(openedWhatsAppKeys[waKey]);
                      const personalizedText = getPersonalizedOfferForGuest(
                        t.name
                      );

                      return (
                        <div
                          key={t.id}
                          className={
                            checked
                              ? 'rounded-xl border border-stone-300 bg-stone-50/90 p-3 transition'
                              : 'rounded-xl border border-stone-200 bg-white p-3 transition hover:bg-stone-50/60'
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <label className="flex min-w-0 cursor-pointer items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleRecipient(t.id)}
                                style={{ accentColor: accent }}
                                className="h-4 w-4 shrink-0 rounded"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-stone-950">
                                  {t.name}
                                </div>
                                <div className="font-mono text-[11px] text-stone-500">
                                  +91 {t.phone}
                                </div>
                              </div>
                            </label>

                            <div className="shrink-0 text-right">
                              {triggerType === 'BIRTHDAY' ? (
                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                                  {t.days_until_birthday === 0
                                    ? 'Today!'
                                    : `In ${t.days_until_birthday}d`}
                                </span>
                              ) : (
                                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
                                  {t.days_since_last_visit}d ago
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center justify-end border-t border-stone-200/70 pt-2">
                            <a
                              href={buildWhatsAppUrl(t.phone, personalizedText)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() =>
                                setOpenedWhatsAppKeys((prev) => ({
                                  ...prev,
                                  [waKey]: true,
                                }))
                              }
                              className={
                                wasOpened
                                  ? 'inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.97]'
                                  : 'inline-flex items-center gap-1.5 rounded-full bg-[#16a34a] px-3 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#15803d] active:scale-[0.97]'
                              }
                            >
                              {wasOpened ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  Opened ✓
                                </>
                              ) : (
                                <>
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  Send on WhatsApp
                                </>
                              )}
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Crisp Solid White AI Composer, Live Pitch Test & Simulated Log */}
              <div className="rounded-[24px] border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-stone-950">
                      AI Offer Message Composer
                    </h2>
                    <p className="text-xs text-stone-500">
                      Quota: {kpis.messagesSentThisMonth} / {kpis.monthlyMsgLimit}{' '}
                      used this month
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGeneratePreview}
                    disabled={generatingPreview}
                    style={{ backgroundColor: accent, color: '#ffffff' }}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-95 active:scale-[0.97] disabled:opacity-60"
                  >
                    {generatingPreview ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Writing with AI...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Generate AI Preview
                      </>
                    )}
                  </button>
                </div>

                {triggerType === 'FESTIVAL' && (
                  <div className="mt-4">
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Festival / Occasion Name
                    </label>
                    <input
                      type="text"
                      value={festivalName}
                      onChange={(e) => setFestivalName(e.target.value)}
                      placeholder="e.g. Diwali, Holi, Monsoon Chai Fest"
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-sm text-stone-950 outline-none focus:border-stone-600 focus:bg-white"
                    />
                  </div>
                )}

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Editable WhatsApp Message ({'{name}'} auto-personalizes)
                    </label>
                    {previewMeta && (
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                        {previewMeta.source === 'gemini'
                          ? `AI: ${previewMeta.model}`
                          : 'Fallback Template'}
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={5}
                    value={messageDraft}
                    onChange={(e) => setMessageDraft(e.target.value)}
                    placeholder='Click "Generate AI Preview" or type your custom offer message using {name}...'
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 p-3.5 text-sm leading-relaxed text-stone-950 outline-none focus:border-stone-600 focus:bg-white"
                  />
                </div>

                {messageDraft.trim() && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                      Live Guest Preview ({sampleFirstName})
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-900">
                      {personalizeGuestMessage(
                        messageDraft,
                        sampleFirstName,
                        sampleFirstName
                      )}
                    </p>
                  </div>
                )}

                {/* Quick Live Pitch Box: Test on My Phone */}
                <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-50/80 p-3.5">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold text-stone-900">
                        Test on My Phone (Live WhatsApp Demo)
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Enter any 10-digit number to fire this exact offer on
                        WhatsApp in one tap.
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex flex-1 overflow-hidden rounded-xl border border-stone-300 bg-white focus-within:border-stone-600">
                      <span className="flex items-center border-r border-stone-200 bg-stone-100 px-3 text-xs font-bold text-stone-600">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={12}
                        value={testPhone}
                        onChange={(e) =>
                          setTestPhone(
                            e.target.value.replace(/[^0-9]/g, '').slice(0, 12)
                          )
                        }
                        placeholder="9876543210"
                        className="w-full bg-white px-3 py-2 font-mono text-xs text-stone-950 outline-none placeholder:text-stone-400"
                      />
                    </div>

                    {canSendTestPhone ? (
                      <a
                        href={buildWhatsAppUrl(testPhone, testPhoneMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#16a34a] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#15803d] active:scale-[0.97]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Test on WhatsApp
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-full bg-[#16a34a]/45 px-4 py-2 text-xs font-bold text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Test on WhatsApp
                      </button>
                    )}
                  </div>
                </div>

                {campaignBanner && (
                  <div
                    className={
                      campaignBanner.type === 'success'
                        ? 'mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800'
                        : 'mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700'
                    }
                  >
                    {campaignBanner.type === 'success' && (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    <span>{campaignBanner.text}</span>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
                  <span className="text-xs text-stone-500">
                    Audit Log: <strong>WhatsApp (Simulated + 1-Tap wa.me)</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleSendCampaign}
                    disabled={
                      sendingCampaign ||
                      selectedIds.length === 0 ||
                      messageDraft.trim().length < 10
                    }
                    style={{ backgroundColor: accent, color: '#ffffff' }}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-95 active:scale-[0.97] disabled:opacity-50 sm:text-sm"
                  >
                    {sendingCampaign ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Logging Campaign...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Send Campaign ({selectedIds.length})
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Sent Messages Log (Solid White) */}
            <div className="rounded-[24px] border border-stone-200/90 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-stone-950">
                Recent Campaign History
              </h3>
              <div className="mt-3 divide-y divide-stone-100">
                {overview.recentMessages.length === 0 ? (
                  <p className="py-4 text-xs text-stone-500">
                    No messages logged yet.
                  </p>
                ) : (
                  overview.recentMessages.slice(0, 8).map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="max-w-2xl">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-stone-950">
                            {m.customer_name}
                          </span>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                            {m.trigger_type}
                          </span>
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                            {m.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-stone-600">
                          {m.message_body}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-stone-400">
                        {m.created_at}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: QR & OFFERS */}
        {activeTab === 'qr' && (
          <div className="space-y-6">
            {/* V2: Google Review Shield Settings Card (hidden when printing) */}
            <form
              onSubmit={handleSaveReviewSettings}
              className="no-print rounded-[24px] border border-stone-200/90 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-stone-200 bg-stone-50"
                    style={{ color: accent }}
                  >
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-stone-950">
                      Google Review Shield Settings
                    </h2>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Guests who rate 4–5★ after redeeming their pass are sent
                      straight to your Google Maps review link. 1–3★ ratings
                      stay private in your dashboard.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <input
                  type="url"
                  value={googleUrlDraft}
                  onChange={(e) => setGoogleUrlDraft(e.target.value)}
                  placeholder="https://g.page/r/your-cafe-id/review"
                  className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-950 outline-none transition placeholder:text-stone-400 focus:border-stone-600 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={savingSettings}
                  style={{ backgroundColor: accent, color: '#ffffff' }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-95 active:scale-[0.97] disabled:opacity-60"
                >
                  {savingSettings ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      Save Review Link
                    </>
                  )}
                </button>
              </div>

              {settingsBanner && (
                <div
                  className={
                    settingsBanner.type === 'success'
                      ? 'mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800'
                      : 'mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700'
                  }
                >
                  {settingsBanner.type === 'success' && (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  )}
                  <span>{settingsBanner.text}</span>
                </div>
              )}
            </form>

            {/* Offers Section (hidden when printing, solid crisp white surfaces) */}
            <div className="no-print grid gap-6 lg:grid-cols-5">
              <form
                onSubmit={handleCreateOffer}
                className="space-y-3 rounded-[24px] border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-2"
              >
                <h2 className="text-sm font-bold text-stone-950">
                  Create New Offer
                </h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Offer Title
                  </label>
                  <input
                    type="text"
                    required
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                    placeholder="e.g. Diwali 20% Festive Treat"
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-950 outline-none focus:border-stone-600 focus:bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-600">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={offerDiscount}
                      onChange={(e) => setOfferDiscount(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-950 outline-none focus:border-stone-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-600">
                      Type
                    </label>
                    <select
                      value={offerType}
                      onChange={(e) => setOfferType(e.target.value as OfferType)}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-950 outline-none focus:border-stone-600 focus:bg-white"
                    >
                      <option value="WELCOME">WELCOME</option>
                      <option value="BIRTHDAY">BIRTHDAY</option>
                      <option value="WINBACK">WINBACK</option>
                      <option value="FESTIVAL">FESTIVAL</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    AI Tone Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={offerTone}
                    onChange={(e) => setOfferTone(e.target.value)}
                    placeholder="e.g. Mention ginger chai and bun maska"
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-950 outline-none focus:border-stone-600 focus:bg-white"
                  />
                </div>
                {offerError && (
                  <p className="text-xs font-medium text-rose-600">{offerError}</p>
                )}
                <button
                  type="submit"
                  disabled={creatingOffer}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-stone-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-stone-800 active:scale-[0.98] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {creatingOffer ? 'Saving...' : 'Add Offer'}
                </button>
              </form>

              <div className="rounded-[24px] border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-3">
                <h2 className="text-sm font-bold text-stone-950">
                  Configured Cafe Offers ({overview.offers.length})
                </h2>
                <div className="mt-3 space-y-2.5">
                  {overview.offers.map((offer) => (
                    <div
                      key={offer.id}
                      className="flex items-center justify-between rounded-2xl border border-stone-200 p-3.5 transition hover:border-stone-300"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-bold text-white"
                            style={{ backgroundColor: accent }}
                          >
                            {offer.discount_percent}% OFF
                          </span>
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                            {offer.type}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-stone-950">
                          {offer.title}
                        </p>
                        {offer.tone_notes && (
                          <p className="text-xs text-stone-500">
                            Tone: {offer.tone_notes}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleOffer(offer)}
                        className={
                          offer.is_active
                            ? 'rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 transition hover:bg-emerald-200 active:scale-[0.97]'
                            : 'rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-500 transition hover:bg-stone-200 active:scale-[0.97]'
                        }
                      >
                        {offer.is_active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Printable Table QR Sticker Generator (Solid White for Crisp Print) */}
            <div className="print-only-container rounded-[24px] border border-stone-200/90 bg-white p-5 shadow-sm">
              <div className="no-print flex flex-col justify-between gap-4 border-b border-stone-100 pb-5 sm:flex-row sm:items-end">
                <div>
                  <h2 className="text-base font-bold text-stone-950">
                    Printable Table QR Sticker Generator
                  </h2>
                  <p className="text-xs text-stone-500">
                    Generate crisp A4 cards labeled &ldquo;Scan for Instant Offers&rdquo;
                  </p>
                </div>

                <form
                  onSubmit={handleGenerateQr}
                  className="flex flex-wrap items-end gap-2.5"
                >
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                      From Table
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={startTable}
                      onChange={(e) => setStartTable(e.target.value)}
                      className="w-20 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                      To Table
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={endTable}
                      onChange={(e) => setEndTable(e.target.value)}
                      className="w-20 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-950"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={generatingQr}
                    className="inline-flex items-center gap-1.5 rounded-full bg-stone-950 px-4 py-2 text-xs font-bold text-white transition hover:bg-stone-800 active:scale-[0.97] disabled:opacity-60"
                  >
                    {generatingQr ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <QrCode className="h-4 w-4" />
                    )}
                    Generate Stickers
                  </button>
                  {qrStickers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => window.print()}
                      style={{ backgroundColor: accent, color: '#ffffff' }}
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-95 active:scale-[0.97]"
                    >
                      <Printer className="h-4 w-4" />
                      Print A4
                    </button>
                  )}
                </form>
              </div>

              {qrError && (
                <p className="no-print mt-3 text-xs font-medium text-rose-600">
                  {qrError}
                </p>
              )}

              {qrStickers.length === 0 ? (
                <div className="no-print py-12 text-center text-xs text-stone-500">
                  Choose a table range (e.g. 1 to 6) and click{' '}
                  <strong>Generate Stickers</strong> to preview and print.
                </div>
              ) : (
                <div className="qr-print-grid mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {qrStickers.map((sticker) => (
                    <div
                      key={sticker.tableNumber}
                      className="qr-sticker-card flex flex-col items-center rounded-2xl border-2 border-stone-900 bg-white p-5 text-center"
                    >
                      <span
                        className="rounded-full px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white"
                        style={{ backgroundColor: accent }}
                      >
                        Table {sticker.tableNumber}
                      </span>
                      <h3 className="mt-2.5 text-lg font-extrabold text-stone-900">
                        {cafe.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-stone-700">
                        Scan for Instant Offers
                      </p>
                      <div className="my-4 rounded-xl border border-stone-200 bg-white p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={sticker.dataUrl}
                          alt={`QR Code for Table ${sticker.tableNumber}`}
                          className="h-44 w-44"
                        />
                      </div>
                      <p className="text-[11px] font-medium text-stone-600">
                        Point your phone camera • Unlock welcome discount in 15s
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
