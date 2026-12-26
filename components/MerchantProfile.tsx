"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";

const F = (v: unknown) => (typeof v === "string" ? v : "");

export default function MerchantProfile() {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [name, setName] = useState(""), [category, setCategory] = useState(""), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [form, setForm] = useState({ description: "", websiteUrl: "", logoUrl: "", coverUrl: "", contactName: "", contactEmail: "", contactPhone: "", address: "", locality: "", city: "", pinCode: "" });

  const apiFetch = useCallback(async (options?: RequestInit) => {
    const { data: { session } } = await supabase!.auth.getSession();
    if (!session) throw new Error("Please sign in again.");
    const response = await fetch("/api/merchant/profile", { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, ...options?.headers }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Request failed.");
    return result;
  }, []);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { merchant: m } = await apiFetch();
      setName(F(m.name)); setCategory(F(m.category));
      setForm({ description: F(m.description), websiteUrl: F(m.website_url), logoUrl: F(m.logo_url), coverUrl: F(m.cover_url), contactName: F(m.contact_name), contactEmail: F(m.contact_email), contactPhone: F(m.contact_phone), address: F(m.address), locality: F(m.locality), city: F(m.city), pinCode: F(m.pin_code) });
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load profile."); } finally { setLoading(false); }
  }, [apiFetch]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); if (data.user) void load(); else setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => { setUser(session?.user ?? null); if (session?.user) void load(); });
    return () => listener.subscription.unsubscribe();
  }, [load]);

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { await apiFetch({ method: "PATCH", body: JSON.stringify(form) }); setNotice("Store profile saved."); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to save profile."); } finally { setBusy(false); }
  }

  if (!supabaseConfigured) return <main className="merchant-login"><section className="login-card"><h1>Setup required</h1></section></main>;
  if (loading && !user) return <div className="loading">Loading…</div>;
  if (!user) return <main className="merchant-login"><section className="login-card"><div className="logo-mark">♻</div><h1>Sign in required</h1><Link className="button" href="/merchant">Go to dashboard</Link></section></main>;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return <div className="partner-body" style={{ maxWidth: 820, margin: "auto" }}>
    <div className="partner-welcome"><div><Link href="/merchant" className="text-link">← Back to dashboard</Link><h1 style={{ marginTop: 10 }}>Store Profile</h1><p>{name}{category ? ` · ${category}` : ""} — update how your store appears to Green Families.</p></div></div>
    {notice && <p className="admin-notice success" role="status">{notice}</p>}
    {error && <p className="admin-notice error" role="alert">{error}</p>}
    <form className="partner-card offer-form" onSubmit={save}>
      <label className="offer-form-full">About your store<textarea rows={3} value={form.description} onChange={set("description")} placeholder="A short description shown to members." /></label>
      <label>Website<input value={form.websiteUrl} onChange={set("websiteUrl")} placeholder="https://" /></label>
      <label>Logo URL<input value={form.logoUrl} onChange={set("logoUrl")} placeholder="https://…/logo.png" /></label>
      <label>Contact name<input value={form.contactName} onChange={set("contactName")} /></label>
      <label>Contact email<input type="email" value={form.contactEmail} onChange={set("contactEmail")} /></label>
      <label>Contact phone<input value={form.contactPhone} onChange={set("contactPhone")} /></label>
      <label>PIN code<input value={form.pinCode} onChange={set("pinCode")} /></label>
      <label className="offer-form-full">Address<input value={form.address} onChange={set("address")} /></label>
      <label>Locality<input value={form.locality} onChange={set("locality")} /></label>
      <label>City<input value={form.city} onChange={set("city")} /></label>
      <div className="offer-form-full"><button className="button" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div>
    </form>
  </div>;
}
