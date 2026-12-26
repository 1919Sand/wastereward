"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type Offer = {
  id: string; title: string; description: string; points_required: number; min_purchase: string | number;
  discount_amount: string | number; usage_limit_per_family: number; valid_from: string; valid_until: string | null;
  is_active: boolean; funding_source: string; approval_status: string;
};

const money = (v: string | number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(v));
const blankForm = { id: "", title: "", description: "", pointsRequired: "0", minPurchase: "0", discountAmount: "0", usageLimit: "1", validFrom: "", validUntil: "" };

export default function MerchantOffers() {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true);
  const [offers, setOffers] = useState<Offer[]>([]), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [form, setForm] = useState(blankForm), [showForm, setShowForm] = useState(false), [busy, setBusy] = useState(false);

  const apiFetch = useCallback(async (options?: RequestInit) => {
    const { data: { session } } = await supabase!.auth.getSession();
    if (!session) throw new Error("Please sign in again.");
    const response = await fetch("/api/merchant/offers", { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, ...options?.headers }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Request failed.");
    return result;
  }, []);
  const load = useCallback(async () => { setLoading(true); setError(""); try { const r = await apiFetch(); setOffers(r.offers ?? []); } catch (e) { setError(e instanceof Error ? e.message : "Unable to load offers."); } finally { setLoading(false); } }, [apiFetch]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); if (data.user) void load(); else setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => { setUser(session?.user ?? null); if (session?.user) void load(); });
    return () => listener.subscription.unsubscribe();
  }, [load]);

  function openCreate() { setForm(blankForm); setShowForm(true); setNotice(""); setError(""); }
  function openEdit(o: Offer) {
    setForm({ id: o.id, title: o.title, description: o.description, pointsRequired: String(o.points_required), minPurchase: String(o.min_purchase), discountAmount: String(o.discount_amount), usageLimit: String(o.usage_limit_per_family), validFrom: o.valid_from ?? "", validUntil: o.valid_until ?? "" });
    setShowForm(true); setNotice(""); setError("");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const payload = { title: form.title, description: form.description, pointsRequired: form.pointsRequired, minPurchase: form.minPurchase, discountAmount: form.discountAmount, usageLimit: form.usageLimit, validFrom: form.validFrom || undefined, validUntil: form.validUntil || undefined };
      if (form.id) await apiFetch({ method: "PATCH", body: JSON.stringify({ id: form.id, ...payload }) });
      else await apiFetch({ method: "POST", body: JSON.stringify(payload) });
      setShowForm(false); setNotice(form.id ? "Offer updated — sent for approval." : "Offer created — sent for approval.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save offer."); } finally { setBusy(false); }
  }
  async function togglePause(o: Offer) {
    setError("");
    try { await apiFetch({ method: "PATCH", body: JSON.stringify({ id: o.id, isActive: !o.is_active }) }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to update offer."); }
  }

  if (!supabaseConfigured) return <main className="merchant-login"><section className="login-card"><h1>Setup required</h1><p className="login-copy">Supabase credentials are not configured.</p></section></main>;
  if (loading && !user) return <div className="loading">Loading…</div>;
  if (!user) return <main className="merchant-login"><section className="login-card"><div className="logo-mark">♻</div><h1>Sign in required</h1><p className="login-copy">Open the partner dashboard to sign in.</p><Link className="button" href="/merchant">Go to dashboard</Link></section></main>;

  return <div className="partner-body" style={{ maxWidth: 1040, margin: "auto" }}>
    <div className="partner-welcome">
      <div><Link href="/merchant" className="text-link">← Back to dashboard</Link><h1 style={{ marginTop: 10 }}>My Offers</h1><p>Create and manage your store offers. New or edited offers are reviewed by WasteReward before going live.</p></div>
      <button className="button" onClick={openCreate}>Add New Offer <span>+</span></button>
    </div>

    {notice && <p className="admin-notice success" role="status">{notice}</p>}
    {error && <p className="admin-notice error" role="alert">{error}</p>}

    {showForm && <form className="partner-card offer-form" onSubmit={submit}>
      <div className="partner-card-head"><h2>{form.id ? "Edit offer" : "New offer"}</h2><button type="button" className="partner-signout" onClick={() => setShowForm(false)}>Cancel</button></div>
      <label className="offer-form-full">Offer title<input required maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="10% off on groceries" /></label>
      <label className="offer-form-full">Description<textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What the member gets and any conditions." /></label>
      <label>Discount ₹<input type="number" min="0" step="1" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} /></label>
      <label>Minimum bill ₹<input type="number" min="0" step="1" value={form.minPurchase} onChange={(e) => setForm({ ...form, minPurchase: e.target.value })} /></label>
      <label>Points required<input type="number" min="0" step="1" value={form.pointsRequired} onChange={(e) => setForm({ ...form, pointsRequired: e.target.value })} /></label>
      <label>Uses per family<input type="number" min="1" step="1" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} /></label>
      <label>Valid from<input type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} /></label>
      <label>Valid until<input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></label>
      <div className="offer-form-full"><button className="button" disabled={busy}>{busy ? "Saving…" : form.id ? "Save changes" : "Create offer"}</button></div>
    </form>}

    <div className="partner-card" style={{ marginTop: 20 }}>
      <div className="partner-card-head"><h2>Your offers ({offers.length})</h2></div>
      <div className="offer-table">
        <div className="offer-table-head"><span>Offer</span><span>Discount</span><span>Approval</span><span>Actions</span></div>
        {offers.length ? offers.map(o => (
          <div className="offer-row offers-manage-row" key={o.id}>
            <div><strong>{o.title}</strong><small>Min {money(o.min_purchase)} · {o.points_required} pts{o.funding_source === "sponsor" ? " · Sponsored" : ""}</small></div>
            <span className="offer-validity">{money(o.discount_amount)}</span>
            <span><span className={`status-badge ${o.approval_status === "approved" ? "redeemed" : o.approval_status === "pending" ? "issued" : "expired"}`}>{o.approval_status}</span>{!o.is_active && <span className="status-badge expired" style={{ marginLeft: 6 }}>paused</span>}</span>
            <span className="offer-actions">
              {o.funding_source === "merchant" ? <>
                <button className="link-btn" onClick={() => openEdit(o)}>Edit</button>
                <button className="link-btn" onClick={() => togglePause(o)}>{o.is_active ? "Pause" : "Resume"}</button>
              </> : <em className="muted-note">Managed by WasteReward</em>}
            </span>
          </div>
        )) : <p className="empty-state">No offers yet. Click “Add New Offer” to create your first one.</p>}
      </div>
    </div>
  </div>;
}
