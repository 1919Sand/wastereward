"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";

const TrafficTrendChart = dynamic(() => import("./partner/TrafficTrendChart"), { ssr: false, loading: () => <div className="chart-skeleton" /> });
const CustomerDonut = dynamic(() => import("./partner/CustomerDonut"), { ssr: false, loading: () => <div className="chart-skeleton" /> });

type Kpi = { value: number; delta: number };
type Overview = {
  merchant: { id: string; name: string; category: string; locality: string; city: string; tier: string; green_rating: number | null };
  range: string;
  kpis: { uniqueVisitors: Kpi; views: Kpi; redemptions: Kpi; newCustomers: Kpi };
  revenue: number;
  funnel: { issued: number; redeemed: number; expired: number };
  donut: { views: number; redemptions: number; repeatCustomers: number; newCustomers: number };
  trend: { date: string; views: number; redemptions: number }[];
  activeOffers: { id: string; title: string; discount_amount: string | number; min_purchase: string | number; valid_until: string | null; views: number; redemptions: number }[];
  recent: { id: string; code: string; status: string; created_at: string; bill_amount: string | number | null; offerTitle: string }[];
};

const money = (value: string | number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value));
const TIER_LABEL: Record<string, string> = { green: "Green Partner", silver: "Silver Partner", gold: "Gold Partner", champion: "Champion Partner" };

const NAV = [
  ["Dashboard", "🏠", "dashboard"],
  ["My Offers", "🏷️", "offers"],
  ["Engagement", "📊", "engagement"],
  ["Redemptions", "🎟️", "redemptions"],
  ["Store Profile", "🏪", "profile"],
  ["Reports", "📄", "reports"],
  ["Support", "🎧", "support"],
] as const;

function Delta({ value }: { value: number }) {
  const up = value >= 0;
  return <span className={`kpi-delta ${up ? "up" : "down"}`}>{up ? "↑" : "↓"} {up ? "+" : ""}{value}%</span>;
}

export default function MerchantPortal() {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [data, setData] = useState<Overview | null>(null), [error, setError] = useState(""), [success, setSuccess] = useState("");
  const [code, setCode] = useState(""), [billAmount, setBillAmount] = useState(""), [range, setRange] = useState("30d");

  const apiFetch = useCallback(async (path: string, options?: RequestInit) => {
    const { data: { session } } = await supabase!.auth.getSession();
    if (!session) throw new Error("Please sign in again.");
    const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, ...options?.headers }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Request failed.");
    return result;
  }, []);
  const load = useCallback(async (r: string) => { setLoading(true); setError(""); try { setData(await apiFetch(`/api/merchant/overview?range=${r}`)); } catch (e) { setError(e instanceof Error ? e.message : "Unable to load account."); } finally { setLoading(false); } }, [apiFetch]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getUser().then(({ data: auth }) => { setUser(auth.user); if (auth.user) void load(range); else setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { setUser(session?.user ?? null); if (session?.user) void load(range); else setData(null); });
    return () => listener.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  function changeRange(r: string) { setRange(r); void load(r); }

  async function redeem(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try { const result = await apiFetch("/api/merchant", { method: "POST", body: JSON.stringify({ code, billAmount }) }); setSuccess(`${result.offer.title} redeemed. Apply ${money(result.offer.discountAmount)} to the bill.`); setCode(""); setBillAmount(""); await load(range); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to redeem code."); }
    finally { setBusy(false); }
  }

  if (!supabaseConfigured) return <main className="merchant-login"><section className="login-card"><h1>Setup required</h1><p className="login-copy">Supabase credentials are not configured.</p></section></main>;
  if (!user) return <main className="merchant-login"><section className="login-card"><div className="logo-mark">♻</div><p className="eyebrow">WASTEREWARD GREEN PARTNER</p><h1>Retail Partner Portal</h1><p className="login-copy">Sign in with the Google email registered by WasteReward to manage your offers and track engagement.</p><button className="google-btn" onClick={() => supabase!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/merchant` } })}><span className="google-g">G</span>Continue with Google</button><Link className="login-home-link" href="/">← WasteReward website</Link></section></main>;
  if (loading && !data) return <div className="loading">Opening Retail Partner Portal…</div>;
  if (!data) return <main className="merchant-login"><section className="login-card"><div className="logo-mark">!</div><p className="eyebrow">PARTNER ACCESS</p><h1>Account not ready</h1><p className="login-copy">{error}</p><button className="google-btn" onClick={() => supabase!.auth.signOut()}>Use another Google account</button></section></main>;

  const m = data.merchant;
  const rating = m.green_rating ?? null;
  const tier = m.tier ?? "green";
  const donutSegments = [
    { label: "Offer Views", value: data.donut.views, color: "#0d3525" },
    { label: "Redemptions", value: data.donut.redemptions, color: "#4fae4b" },
    { label: "Repeat Customers", value: data.donut.repeatCustomers, color: "#9fd27a" },
    { label: "New Customers", value: data.donut.newCustomers, color: "#f0b43a" },
  ];

  return <div className="partner-shell">
    <aside className="partner-sidebar">
      <div className="partner-brand"><span className="partner-brand-mark">WR</span><div><strong>WasteReward</strong><small>Partner Portal</small></div></div>
      <nav className="partner-nav">
        {NAV.map(([label, icon, key]) => {
          const href = key === "offers" ? "/merchant/offers" : key === "profile" ? "/merchant/profile" : key === "reports" ? "/merchant/reports" : key === "support" ? "/contact" : key === "dashboard" ? "/merchant" : `#${key}`;
          return <Link key={key} href={href} className={`partner-nav-item ${key === "dashboard" ? "active" : ""}`}><span aria-hidden="true">{icon}</span>{label}</Link>;
        })}
      </nav>
      <div className="partner-cta-card"><span aria-hidden="true">🛍️</span><strong>Grow your store with Green Customers</strong><Link href="/merchant/offers" className="button button-small">Add New Offer <span>→</span></Link></div>
    </aside>

    <div className="partner-main">
      <header className="partner-topbar">
        <span className="partner-portal-chip">🏪 Retail Partner Portal</span>
        <div className="partner-account"><div className="partner-account-copy"><strong>{m.name}</strong><small>{m.locality ? `${m.locality}, ` : ""}{m.city}</small></div><button className="partner-signout" onClick={() => supabase!.auth.signOut()}>Sign out</button></div>
      </header>

      <main className="partner-body">
        <div className="partner-welcome">
          <div><h1>Welcome, {m.name}! <span aria-hidden="true">👋</span></h1><p>Manage your offers, track customer engagement and grow your business with WasteReward.</p></div>
          <div className="partner-standing">
            <div className="green-rating"><span className="green-rating-leaf" aria-hidden="true">🌿</span><div><small>Green Rating</small><strong>{rating != null ? rating.toFixed(1) : "—"}<i>/5</i></strong></div></div>
            <span className={`partner-tier tier-${tier}`}>{(tier === "gold" || tier === "champion") ? "👑 " : ""}{TIER_LABEL[tier] ?? "Green Partner"}</span>
          </div>
        </div>

        <section className="partner-kpis">
          {([["Unique Visitors", data.kpis.uniqueVisitors, "👥", "vs last period"], ["Offer Views", data.kpis.views, "🎫", "vs last period"], ["Offer Redemptions", data.kpis.redemptions, "🎁", "vs last period"], ["New Customers", data.kpis.newCustomers, "🧑‍🤝‍🧑", "vs last period"]] as const).map(([label, kpi, icon, sub]) => (
            <article className="kpi-card" key={label}><span className="kpi-icon" aria-hidden="true">{icon}</span><div><small>{label}</small><strong>{kpi.value.toLocaleString("en-IN")}</strong><div className="kpi-foot"><Delta value={kpi.delta} /><em>{sub}</em></div></div></article>
          ))}
        </section>

        <section className="partner-grid-2">
          <div className="partner-card" id="engagement">
            <div className="partner-card-head"><h2>📈 Traffic &amp; Engagement Trend</h2><select value={range} onChange={(e) => changeRange(e.target.value)} className="range-select"><option value="7d">Last 7 Days</option><option value="30d">Last 30 Days</option><option value="90d">Last 90 Days</option></select></div>
            <TrafficTrendChart data={data.trend} />
            <div className="chart-legend"><span><i style={{ background: "#16a34a" }} />Offer Views</span><span><i style={{ background: "#e5a21f" }} />Redemptions</span></div>
          </div>
          <div className="partner-card">
            <div className="partner-card-head"><h2>⚡ Quick Actions</h2></div>
            <Link href="/merchant/offers?new=1" className="quick-action"><span className="qa-icon qa-green" aria-hidden="true">🏷️</span><div><strong>Add New Offer</strong><small>Create a discount, cashback or special benefit</small></div><b>›</b></Link>
            <Link href="/merchant/offers" className="quick-action"><span className="qa-icon qa-purple" aria-hidden="true">✏️</span><div><strong>Update Existing Offer</strong><small>Edit, extend or pause your live offers</small></div><b>›</b></Link>
            <Link href="/merchant/reports" className="quick-action"><span className="qa-icon qa-blue" aria-hidden="true">📣</span><div><strong>View Reports</strong><small>Export redemptions and spot engagement trends</small></div><b>›</b></Link>
          </div>
        </section>

        <section className="partner-grid-2">
          <div className="partner-card" id="redemptions">
            <div className="partner-card-head"><h2>🏷️ My Active Offers ({data.activeOffers.length})</h2><Link href="/merchant/offers" className="text-link">View All <span>→</span></Link></div>
            <div className="offer-table">
              <div className="offer-table-head"><span>Offer</span><span>Validity</span><span>Engagement</span><span>Status</span></div>
              {data.activeOffers.length ? data.activeOffers.map(o => (
                <div className="offer-row" key={o.id}>
                  <div><strong>{o.title}</strong><small>Save {money(o.discount_amount)} · Min. {money(o.min_purchase)}</small></div>
                  <span className="offer-validity">{o.valid_until ? `Till ${new Date(o.valid_until).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Ongoing"}</span>
                  <span className="offer-engagement">👁 {o.views.toLocaleString("en-IN")} views<br />🔁 {o.redemptions.toLocaleString("en-IN")} redemptions</span>
                  <span className="status-badge active">Active</span>
                </div>
              )) : <p className="empty-state">No active offers yet. <Link href="/merchant/offers?new=1" className="text-link">Create one →</Link></p>}
            </div>
          </div>
          <div className="partner-card">
            <div className="partner-card-head"><h2>👥 Customer Engagement</h2></div>
            <CustomerDonut segments={donutSegments} centerValue={data.kpis.uniqueVisitors.value.toLocaleString("en-IN")} centerLabel="Unique Visitors" />
          </div>
        </section>

        <section className="partner-grid-2">
          <form className="partner-card merchant-redeem-card" onSubmit={redeem}>
            <div className="partner-card-head"><h2>🎟️ Redeem a Green Pass</h2></div>
            <p className="redeem-hint">Ask the member to unlock the offer in their app. The code is valid for 15 minutes.</p>
            <div className="redeem-fields">
              <label>6-character code<input required maxLength={6} pattern="[A-Fa-f0-9]{6}" placeholder="A1B2C3" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, ""))} /></label>
              <label>Bill amount ₹<input required type="number" min="0" step="0.01" placeholder="250" value={billAmount} onChange={(e) => setBillAmount(e.target.value)} /></label>
            </div>
            {error && <p className="admin-notice error" role="alert">{error}</p>}{success && <p className="admin-notice success" role="status">{success}</p>}
            <button className="button" disabled={busy}>{busy ? "Checking…" : "Verify & redeem"}</button>
          </form>
          <div className="partner-card">
            <div className="partner-card-head"><h2>🕑 Recent Activity</h2></div>
            <div className="recent-list">
              {data.recent.length ? data.recent.map(r => (
                <div className="recent-row" key={r.id}><span className={`recent-dot ${r.status}`}>{r.status === "redeemed" ? "✓" : r.status === "issued" ? "↗" : "×"}</span><div><strong>{r.offerTitle}</strong><small>{r.code} · {new Date(r.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</small></div><b className={`status-badge ${r.status}`}>{r.status}</b></div>
              )) : <p className="empty-state">No member codes yet.</p>}
            </div>
          </div>
        </section>
      </main>
    </div>
  </div>;
}
