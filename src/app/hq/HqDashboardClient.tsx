'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Building2,
  ExternalLink,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  Save,
  Terminal,
  Users,
  X,
} from 'lucide-react';
import type { CafeStatus } from '@/lib/types';

interface HqCafeRow {
  id: number;
  name: string;
  slug: string;
  accent_color: string;
  staff_pin: string;
  status: CafeStatus;
  monthly_msg_limit: number;
  owner_email: string | null;
  customer_count: number;
  messages_this_month: number;
  total_messages: number;
  created_at: string;
}

interface GlobalMessageRow {
  id: number;
  trigger_type: string;
  message_body: string;
  channel: string;
  status: string;
  created_at: string;
  cafe_name: string;
  cafe_slug: string;
  customer_name: string;
  customer_phone: string;
}

interface HqOverview {
  kpis: {
    totalCafes: number;
    totalCustomers: number;
    totalMessagesSent: number;
    totalRedemptions: number;
  };
  cafes: HqCafeRow[];
  recentMessages: GlobalMessageRow[];
}

export default function HqDashboardClient({
  adminEmail,
}: {
  adminEmail: string;
}) {
  const router = useRouter();
  const [data, setData] = useState<HqOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [quotaDrafts, setQuotaDrafts] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  // Create Cafe Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [cafeName, setCafeName] = useState('');
  const [cafeSlug, setCafeSlug] = useState('');
  const [accentColor, setAccentColor] = useState('#C26D2D');
  const [staffPin, setStaffPin] = useState('1234');
  const [monthlyLimit, setMonthlyLimit] = useState('500');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/hq/overview', { cache: 'no-store' });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const json: HqOverview = await res.json();
      setData(json);
      const drafts: Record<number, string> = {};
      for (const c of json.cafes) {
        drafts[c.id] = String(c.monthly_msg_limit);
      }
      setQuotaDrafts(drafts);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  async function handleStatusChange(cafeId: number, status: CafeStatus) {
    setSavingId(cafeId);
    try {
      await fetch(`/api/hq/cafes/${cafeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      await loadData();
    } finally {
      setSavingId(null);
    }
  }

  async function handleQuotaSave(cafeId: number) {
    setSavingId(cafeId);
    try {
      await fetch(`/api/hq/cafes/${cafeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthlyMsgLimit: Number(quotaDrafts[cafeId] || 0),
        }),
      });
      await loadData();
    } finally {
      setSavingId(null);
    }
  }

  async function handleCreateCafe(e: React.FormEvent) {
    e.preventDefault();
    setCreateError('');
    setCreating(true);
    try {
      const res = await fetch('/api/hq/cafes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cafeName,
          slug: cafeSlug,
          accentColor,
          staffPin,
          monthlyMsgLimit: Number(monthlyLimit),
          ownerEmail,
          ownerPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCreateError(json.error || 'Failed to create cafe.');
        return;
      }
      setModalOpen(false);
      setCafeName('');
      setCafeSlug('');
      setOwnerEmail('');
      setOwnerPassword('');
      await loadData();
    } finally {
      setCreating(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-400" />
        <span className="font-mono text-xs">BOOTING FOUNDER HQ...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top Bar */}
      <header className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-mono text-sm font-bold tracking-wider text-white">
                  TABLEBREW // FOUNDER HQ
                </h1>
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                  SUPER_ADMIN
                </span>
              </div>
              <p className="font-mono text-[11px] text-zinc-500">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Create New Cafe + Owner Login
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Global KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono text-[11px] uppercase">Total Cafes</span>
              <Building2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-white">
              {data.kpis.totalCafes}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono text-[11px] uppercase">
                Total End Customers
              </span>
              <Users className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-white">
              {data.kpis.totalCustomers}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono text-[11px] uppercase">
                Total Messages Sent
              </span>
              <MessageSquare className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-white">
              {data.kpis.totalMessagesSent}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-zinc-500">
              <span className="font-mono text-[11px] uppercase">
                Passes Redeemed
              </span>
              <Activity className="h-4 w-4 text-purple-400" />
            </div>
            <p className="mt-2 font-mono text-3xl font-bold text-white">
              {data.kpis.totalRedemptions}
            </p>
          </div>
        </div>

        {/* Cafe Tenants Table */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-300">
              Cafe Tenants ({data.cafes.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/60 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3">Cafe / Slug</th>
                  <th className="px-4 py-3">Owner Login</th>
                  <th className="px-4 py-3">Customers</th>
                  <th className="px-4 py-3">Msgs (Mo / Total)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Monthly Quota</th>
                  <th className="px-4 py-3">QR Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {data.cafes.map((cafe) => (
                  <tr key={cafe.id} className="hover:bg-zinc-900/80">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-white/20"
                          style={{ backgroundColor: cafe.accent_color }}
                        />
                        <div>
                          <div className="font-semibold text-white">
                            {cafe.name}
                          </div>
                          <div className="font-mono text-[11px] text-zinc-500">
                            /{cafe.slug} • PIN {cafe.staff_pin}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-zinc-400">
                      {cafe.owner_email || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-bold text-zinc-200">
                      {cafe.customer_count}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                      {cafe.messages_this_month} / {cafe.total_messages}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={cafe.status}
                        disabled={savingId === cafe.id}
                        onChange={(e) =>
                          handleStatusChange(cafe.id, e.target.value as CafeStatus)
                        }
                        className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-zinc-200 outline-none focus:border-emerald-500"
                      >
                        <option value="trial">trial</option>
                        <option value="active">active</option>
                        <option value="paused">paused</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          value={quotaDrafts[cafe.id] ?? ''}
                          onChange={(e) =>
                            setQuotaDrafts((prev) => ({
                              ...prev,
                              [cafe.id]: e.target.value,
                            }))
                          }
                          className="w-20 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-white outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          disabled={savingId === cafe.id}
                          onClick={() => handleQuotaSave(cafe.id)}
                          title="Save monthly quota"
                          className="rounded-lg border border-zinc-700 bg-zinc-800 p-1.5 text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
                        >
                          <Save className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/c/${cafe.slug}?table=1`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-400 hover:border-emerald-500/60"
                      >
                        /c/{cafe.slug}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Global messages_log Audit Table */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50">
          <div className="border-b border-zinc-800 px-5 py-3.5">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-300">
              Global Messages Audit Log (Latest {data.recentMessages.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/60 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3">Time (UTC)</th>
                  <th className="px-4 py-3">Tenant</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Trigger</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Message Body</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {data.recentMessages.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center font-mono text-zinc-500"
                    >
                      No global message events recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.recentMessages.map((msg) => (
                    <tr key={msg.id} className="hover:bg-zinc-900/80">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-zinc-500">
                        {msg.created_at}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-zinc-200">
                        {msg.cafe_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="text-zinc-200">{msg.customer_name}</div>
                        <div className="font-mono text-[10px] text-zinc-500">
                          +91 {msg.customer_phone}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-cyan-400">
                          {msg.trigger_type}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                          {msg.channel}:{msg.status}
                        </span>
                      </td>
                      <td className="max-w-md truncate px-4 py-3 text-zinc-400">
                        {msg.message_body}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Create New Cafe + Owner Login Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h3 className="font-mono text-sm font-bold text-white">
                  ONBOARD NEW CAFE TENANT
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Creates cafe, owner login &amp; default 15% Welcome Offer in one
                  transaction.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCafe} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-zinc-400">
                    Cafe Name
                  </label>
                  <input
                    type="text"
                    required
                    value={cafeName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCafeName(val);
                      setCafeSlug(
                        val
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-+|-+$/g, '')
                      );
                    }}
                    placeholder="Filter Kaapi Co."
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-zinc-400">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    required
                    value={cafeSlug}
                    onChange={(e) => setCafeSlug(e.target.value)}
                    placeholder="filter-kaapi"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-zinc-400">
                    Accent Color
                  </label>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-10 w-full cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 p-1"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-zinc-400">
                    Staff PIN
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    required
                    value={staffPin}
                    onChange={(e) =>
                      setStaffPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-zinc-400">
                    Msg Limit/Mo
                  </label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={monthlyLimit}
                    onChange={(e) => setMonthlyLimit(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-zinc-400">
                    Owner Email
                  </label>
                  <input
                    type="email"
                    required
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@kaapi.local"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase text-zinc-400">
                    Owner Password
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    required
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {createError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-400 hover:bg-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Provisioning...
                    </>
                  ) : (
                    'Create Tenant'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
