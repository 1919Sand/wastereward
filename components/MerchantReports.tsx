"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type Row = { id: string; code: string; status: string; offerTitle: string; billAmount: string | number | null; created_at: string; redeemed_at: string | null };
type Report = { range: string; summary: { total: number; redeemed: number; uniqueCustomers: number; returning: number; returnRate: number; revenue: number }; insight: string; rows: Row[] };

const money = (v: string | number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(v));
const dt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" }) : "—");

export default function MerchantReports() {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true);
  const [report, setReport] = useState<Report | null>(null), [error, setError] = useState(""), [range, setRange] = useState("30d"), [downloading, setDownloading] = useState(false);

  const token = useCallback(async () => { const { data: { session } } = await supabase!.auth.getSession(); if (!session) throw new Error("Please sign in again."); return session.access_token; }, []);
  const load = useCallback(async (r: string) => {
    setLoading(true); setError("");
    try {
      const t = await token();
      const response = await fetch(`/api/merchant/reports?range=${r}`, { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Request failed.");
      setReport(result);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load reports."); } finally { setLoading(false); }
  }, [token]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); if (data.user) void load(range); else setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => { setUser(session?.user ?? null); if (session?.user) void load(range); });
    return () => listener.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  function changeRange(r: string) { setRange(r); void load(r); }

  async function exportCsv() {
    setDownloading(true);
    try {
      const t = await token();
      const response = await fetch(`/api/merchant/reports?range=${range}&format=csv`, { headers: { Authorization: `Bearer ${t}` } });
      if (!response.ok) throw new Error("Export failed.");
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href; a.download = `wastereward-report-${range}.csv`; a.click();
      URL.revokeObjectURL(href);
    } catch (e) { setError(e instanceof Error ? e.message : "Export failed."); } finally { setDownloading(false); }
  }

  if (!supabaseConfigured) return <main className="merchant-login"><section className="login-card"><h1>Setup required</h1></section></main>;
  if (loading && !user) return <div className="loading">Loading…</div>;
  if (!user) return <main className="merchant-login"><section className="login-card"><div className="logo-mark">♻</div><h1>Sign in required</h1><Link className="button" href="/merchant">Go to dashboard</Link></section></main>;

  const s = report?.summary;
  return <div className="partner-body" style={{ maxWidth: 1040, margin: "auto" }}>
    <div className="partner-welcome">
      <div><Link href="/merchant" className="text-link">← Back to dashboard</Link><h1 style={{ marginTop: 10 }}>Reports</h1><p>Review redemptions and export your data.</p></div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <select className="range-select" value={range} onChange={(e) => changeRange(e.target.value)}><option value="7d">Last 7 Days</option><option value="30d">Last 30 Days</option><option value="90d">Last 90 Days</option><option value="365d">Last 12 Months</option></select>
        <button className="button" onClick={exportCsv} disabled={downloading || !report?.rows.length}>{downloading ? "Exporting…" : "Export CSV ↓"}</button>
      </div>
    </div>
    {error && <p className="admin-notice error" role="alert">{error}</p>}

    {s && <section className="partner-kpis report-kpis">
      {[["Total codes", s.total.toLocaleString("en-IN")], ["Redeemed", s.redeemed.toLocaleString("en-IN")], ["Unique customers", s.uniqueCustomers.toLocaleString("en-IN")], ["Revenue", money(s.revenue)]].map(([l, v]) => (
        <article className="kpi-card" key={l}><div><small>{l}</small><strong>{v}</strong></div></article>
      ))}
    </section>}

    {report?.insight && <div className={`report-insight ${s && s.returnRate < 20 ? "warn" : "ok"}`}><span aria-hidden="true">ℹ️</span><p>{report.insight}</p></div>}

    <div className="partner-card">
      <div className="partner-card-head"><h2>Detailed transactions</h2></div>
      <div className="report-table">
        <div className="report-head"><span>Issued</span><span>Redeemed</span><span>Offer</span><span>Code</span><span>Status</span><span>Bill</span></div>
        {report?.rows.length ? report.rows.map((r) => (
          <div className="report-row" key={r.id}><span>{dt(r.created_at)}</span><span>{dt(r.redeemed_at)}</span><span>{r.offerTitle}</span><span className="mono">{r.code}</span><span className={`status-badge ${r.status}`}>{r.status}</span><span>{r.billAmount != null ? money(r.billAmount) : "—"}</span></div>
        )) : <p className="empty-state">No transactions for this period.</p>}
      </div>
    </div>
  </div>;
}
