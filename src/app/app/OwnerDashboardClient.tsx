'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Coffee,
  ExternalLink,
  Gift,
  Home,
  Loader2,
  LogOut,
  Megaphone,
  Plus,
  Printer,
  QrCode,
  Search,
  Send,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import type { Cafe, CampaignTriggerType, Offer, OfferType } from '@/lib/types';
import { MONTHS_SHORT } from '@/lib/utils';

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

interface QrSticker {
  tableNumber: number;
  url: string;
  dataUrl: string;
}

export default function OwnerDashboardClient({
  userEmail,
}: {
  userEmail: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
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

  // Offers state
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDiscount, setOfferDiscount] = useState('15');
  const [offerType, setOfferType] = useState<OfferType>('FESTIVAL');
  const [offerTone, setOfferTone] = useState('');
  const [creatingOffer, setCreatingOffer] = useState(false);
  const [offerError, setOfferError] = useState('');

  // QR generator state
  const [startTable, setStartTable] = useState('1');
  const [endTable, setEndTable] = useState('6');
  const [qrStickers, setQrStickers] = useState<QrSticker[]>([]);
  const [generatingQr, setGeneratingQr] = useState(false);
  const [qrError, setQrError] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/owner/overview', { cache: 'no-store' });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setOverview(data);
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

  async function handleCreateOffer(e: React.FormEvent) {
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

  async function handleGenerateQr(e?: React.FormEvent) {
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

  if (loading || !overview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6F2]">
        <div className="flex items-center gap-2 text-sm font-medium text-stone-600">
          <Loader2 className="h-4 w-4 animate-spin" />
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

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-stone-900">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-20 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: cafe.accent_color }}
            >
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold leading-none text-stone-900">
                  {cafe.name}
                </h1>
                <span
                  className={
                    cafe.status === 'active'
                      ? 'rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800'
                      : cafe.status === 'trial'
                      ? 'rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800'
                      : 'rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-800'
                  }
                >
                  {cafe.status}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-stone-500">
                {userEmail} • Staff PIN:{' '}
                <span className="font-mono font-semibold text-stone-700">
                  {cafe.staff_pin}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/c/${cafe.slug}?table=1`}
              target="_blank"
              className="hidden items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 sm:inline-flex"
            >
              Preview QR
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* 3 Clear Navigation Tabs */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="flex gap-1 border-t border-stone-100 py-2">
            {[
              { key: 'home' as TabKey, label: 'Home', icon: Home },
              { key: 'campaigns' as TabKey, label: 'Campaigns', icon: Megaphone },
              { key: 'qr' as TabKey, label: 'QR & Offers', icon: QrCode },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={
                    isActive
                      ? 'flex flex-1 items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-sm sm:flex-none sm:text-sm'
                      : 'flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 sm:flex-none sm:text-sm'
                  }
                >
                  <Icon className="h-4 w-4" />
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
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Total Customers
                  </span>
                  <Users className="h-4 w-4" />
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900">
                  {kpis.totalCustomers}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Captured via table QR
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Offers Redeemed
                  </span>
                  <Ticket className="h-4 w-4" />
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900">
                  {kpis.offersRedeemed}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Verified with staff PIN
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    AI Messages (Month)
                  </span>
                  <Sparkles className="h-4 w-4" />
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900">
                  {kpis.messagesSentThisMonth}
                  <span className="text-base font-semibold text-stone-400">
                    /{kpis.monthlyMsgLimit}
                  </span>
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${quotaPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Repeat Visitors
                  </span>
                  <Gift className="h-4 w-4" />
                </div>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900">
                  {kpis.repeatVisitors}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Guests with 2+ visits
                </p>
              </div>
            </div>

            {/* Searchable Customer Table */}
            <div className="rounded-2xl border border-stone-200/90 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-stone-100 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-stone-900">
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
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-stone-400 focus:bg-white"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-100 bg-stone-50/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      <th className="px-5 py-3">Guest</th>
                      <th className="px-5 py-3">Phone</th>
                      <th className="px-5 py-3">Birthday</th>
                      <th className="px-5 py-3">Visits</th>
                      <th className="px-5 py-3">Last Visit</th>
                      <th className="px-5 py-3">WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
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
                          <tr key={c.id} className="hover:bg-stone-50/60">
                            <td className="px-5 py-3.5 font-semibold text-stone-900">
                              {c.name}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-stone-600">
                              +91 {c.phone}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-stone-600">
                              {c.dob_day} {MONTHS_SHORT[c.dob_month - 1]}
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-800">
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
            <div className="flex flex-wrap gap-2">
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
              ].map((sub) => (
                <button
                  key={sub.key}
                  type="button"
                  onClick={() => setTriggerType(sub.key)}
                  className={
                    triggerType === sub.key
                      ? 'rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white shadow-sm sm:text-sm'
                      : 'rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 sm:text-sm'
                  }
                >
                  {sub.label}
                </button>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-5">
              {/* Left: Eligible Audience */}
              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-stone-900">
                      Eligible Guests ({targets.length})
                    </h2>
                    <p className="text-xs text-stone-500">
                      {selectedIds.length} selected for dispatch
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
                      className="text-xs font-semibold text-amber-800 hover:underline"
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
                  <div className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
                    {targets.map((t) => {
                      const checked = selectedIds.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          className={
                            checked
                              ? 'flex cursor-pointer items-center justify-between rounded-xl border border-amber-200 bg-amber-50/50 p-3'
                              : 'flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-white p-3 hover:bg-stone-50'
                          }
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRecipient(t.id)}
                              className="h-4 w-4 rounded accent-amber-700"
                            />
                            <div>
                              <div className="text-sm font-semibold text-stone-900">
                                {t.name}
                              </div>
                              <div className="font-mono text-[11px] text-stone-500">
                                +91 {t.phone}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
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
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: AI Composer & Send */}
              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-stone-900">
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-stone-800 disabled:opacity-60"
                  >
                    {generatingPreview ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Writing with AI...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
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
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-sm outline-none focus:border-amber-600 focus:bg-white"
                    />
                  </div>
                )}

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Editable WhatsApp Message ({'{name}'} auto-personalizes)
                    </label>
                    {previewMeta && (
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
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
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 p-3.5 text-sm leading-relaxed text-stone-900 outline-none focus:border-amber-600 focus:bg-white"
                  />
                </div>

                {messageDraft.trim() && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                      Live Guest Preview ({sampleFirstName})
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-800">
                      {messageDraft.replace(/\{name\}/gi, sampleFirstName)}
                    </p>
                  </div>
                )}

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

                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
                  <span className="text-xs text-stone-500">
                    Channel: <strong>WhatsApp (V1 Simulated Log)</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleSendCampaign}
                    disabled={
                      sendingCampaign ||
                      selectedIds.length === 0 ||
                      messageDraft.trim().length < 10
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50 sm:text-sm"
                  >
                    {sendingCampaign ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Dispatching...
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

            {/* Recent Sent Messages Log */}
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-stone-900">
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
                          <span className="text-xs font-bold text-stone-900">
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
            {/* Offers Section (hidden when printing) */}
            <div className="no-print grid gap-6 lg:grid-cols-5">
              <form
                onSubmit={handleCreateOffer}
                className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-2"
              >
                <h2 className="text-sm font-bold text-stone-900">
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
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-amber-600 focus:bg-white"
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
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-amber-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-600">
                      Type
                    </label>
                    <select
                      value={offerType}
                      onChange={(e) => setOfferType(e.target.value as OfferType)}
                      className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-amber-600 focus:bg-white"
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
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-amber-600 focus:bg-white"
                  />
                </div>
                {offerError && (
                  <p className="text-xs font-medium text-rose-600">{offerError}</p>
                )}
                <button
                  type="submit"
                  disabled={creatingOffer}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {creatingOffer ? 'Saving...' : 'Add Offer'}
                </button>
              </form>

              <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm lg:col-span-3">
                <h2 className="text-sm font-bold text-stone-900">
                  Configured Cafe Offers ({overview.offers.length})
                </h2>
                <div className="mt-3 space-y-2.5">
                  {overview.offers.map((offer) => (
                    <div
                      key={offer.id}
                      className="flex items-center justify-between rounded-xl border border-stone-200 p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                            {offer.discount_percent}% OFF
                          </span>
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                            {offer.type}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-stone-900">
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
                            ? 'rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 transition hover:bg-emerald-200'
                            : 'rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-500 transition hover:bg-stone-200'
                        }
                      >
                        {offer.is_active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Printable Table QR Sticker Generator */}
            <div className="print-only-container rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
              <div className="no-print flex flex-col justify-between gap-4 border-b border-stone-100 pb-5 sm:flex-row sm:items-end">
                <div>
                  <h2 className="text-base font-bold text-stone-900">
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
                      className="w-20 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-semibold"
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
                      className="w-20 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={generatingQr}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-60"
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
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800"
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
                        style={{ backgroundColor: cafe.accent_color }}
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
