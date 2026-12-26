import { NextRequest, NextResponse } from "next/server";
import { merchantFor } from "@/lib/merchant-auth";

export const runtime = "nodejs";

const RANGES: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };
const DAY = 86400000;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export async function GET(request: NextRequest) {
  try {
    const { admin, merchant } = await merchantFor(request);
    const days = RANGES[new URL(request.url).searchParams.get("range") ?? "30d"] ?? 30;
    const now = new Date();
    const windowStart = new Date(now.getTime() - days * DAY);
    const prevStart = new Date(now.getTime() - 2 * days * DAY);

    // Housekeeping: expire stale issued codes (mirrors the main merchant route).
    await admin.from("green_pass_redemptions").update({ status: "expired" }).eq("merchant_id", merchant.id).eq("status", "issued").lt("expires_at", now.toISOString());

    // Refresh tier + Green Rating. No-op if the migration/function isn't present yet.
    let standing: { tier: string; green_rating: number | null } = { tier: merchant.tier ?? "green", green_rating: merchant.green_rating ?? null };
    try {
      await admin.rpc("recompute_merchant_standing", { p_merchant_id: merchant.id });
      const { data: refreshed } = await admin.from("merchant_partners").select("tier, green_rating").eq("id", merchant.id).maybeSingle();
      if (refreshed) standing = refreshed as typeof standing;
    } catch { /* standing stays at defaults pre-migration */ }

    // All-time redeemed history → first-seen timestamp per family (new vs returning).
    const { data: history } = await admin.from("green_pass_redemptions").select("family_id, redeemed_at").eq("merchant_id", merchant.id).eq("status", "redeemed").not("redeemed_at", "is", null);
    const firstSeen = new Map<string, number>();
    for (const r of history ?? []) {
      const t = new Date(r.redeemed_at as string).getTime();
      const prev = firstSeen.get(r.family_id as string);
      if (prev === undefined || t < prev) firstSeen.set(r.family_id as string, t);
    }

    // Redemptions across the previous + current window (all statuses).
    const { data: redemptions } = await admin.from("green_pass_redemptions").select("family_id, offer_id, status, bill_amount, redeemed_at, created_at").eq("merchant_id", merchant.id).gte("created_at", prevStart.toISOString());
    const reds = redemptions ?? [];

    // Impressions across the window (graceful if the table isn't present yet).
    let impressions: { family_id: string | null; offer_id: string; created_at: string }[] = [];
    try {
      const { data, error } = await admin.from("offer_impressions").select("family_id, offer_id, created_at").eq("merchant_id", merchant.id).gte("created_at", prevStart.toISOString());
      if (!error && data) impressions = data as typeof impressions;
    } catch { /* no impressions captured yet */ }

    const { data: offers } = await admin.from("merchant_offers").select("id, title, discount_amount, min_purchase, valid_until, is_active, approval_status").eq("merchant_id", merchant.id).order("created_at", { ascending: false });

    function windowMetrics(start: Date, end: Date) {
      const s = start.getTime(), e = end.getTime();
      const red = reds.filter(r => r.status === "redeemed" && r.redeemed_at && new Date(r.redeemed_at).getTime() >= s && new Date(r.redeemed_at).getTime() < e);
      const issued = reds.filter(r => new Date(r.created_at).getTime() >= s && new Date(r.created_at).getTime() < e);
      const imp = impressions.filter(i => new Date(i.created_at).getTime() >= s && new Date(i.created_at).getTime() < e);
      const redeemFamilies = new Set(red.map(r => r.family_id as string));
      let newCustomers = 0;
      for (const fam of redeemFamilies) { const fs = firstSeen.get(fam); if (fs !== undefined && fs >= s && fs < e) newCustomers++; }
      return {
        views: imp.length,
        uniqueVisitors: new Set(imp.map(i => i.family_id).filter(Boolean)).size,
        redemptions: red.length,
        issued: issued.length,
        revenue: red.reduce((sum, r) => sum + Number(r.bill_amount ?? 0), 0),
        uniqueCustomers: redeemFamilies.size,
        newCustomers,
        returningCustomers: redeemFamilies.size - newCustomers,
      };
    }

    const current = windowMetrics(windowStart, now);
    const previous = windowMetrics(prevStart, windowStart);
    const pct = (a: number, b: number) => (b === 0 ? (a > 0 ? 100 : 0) : Math.round(((a - b) / b) * 100));

    const trend: { date: string; views: number; redemptions: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const key = dayKey(new Date(now.getTime() - i * DAY));
      trend.push({
        date: key,
        views: impressions.filter(x => dayKey(new Date(x.created_at)) === key).length,
        redemptions: reds.filter(r => r.status === "redeemed" && r.redeemed_at && dayKey(new Date(r.redeemed_at)) === key).length,
      });
    }

    const winStartMs = windowStart.getTime();
    const activeOffers = (offers ?? []).filter(o => o.is_active && o.approval_status === "approved").map(o => ({
      id: o.id, title: o.title, discount_amount: o.discount_amount, min_purchase: o.min_purchase, valid_until: o.valid_until,
      views: impressions.filter(i => i.offer_id === o.id && new Date(i.created_at).getTime() >= winStartMs).length,
      redemptions: reds.filter(r => r.offer_id === o.id && r.status === "redeemed" && r.redeemed_at && new Date(r.redeemed_at).getTime() >= winStartMs).length,
    }));

    const funnel = {
      issued: current.issued,
      redeemed: current.redemptions,
      expired: reds.filter(r => r.status === "expired" && new Date(r.created_at).getTime() >= winStartMs).length,
    };

    const { data: recentRows } = await admin.from("green_pass_redemptions").select("id, redemption_code, status, created_at, bill_amount, merchant_offers(title)").eq("merchant_id", merchant.id).order("created_at", { ascending: false }).limit(8);
    const recent = (recentRows ?? []).map(r => {
      const offer = Array.isArray(r.merchant_offers) ? r.merchant_offers[0] : r.merchant_offers;
      return { id: r.id, code: r.redemption_code, status: r.status, created_at: r.created_at, bill_amount: r.bill_amount, offerTitle: offer?.title ?? "Offer" };
    });

    return NextResponse.json({
      merchant: { id: merchant.id, name: merchant.name, category: merchant.category, locality: merchant.locality, city: merchant.city, tier: standing.tier, green_rating: standing.green_rating },
      range: `${days}d`,
      kpis: {
        uniqueVisitors: { value: current.uniqueVisitors, delta: pct(current.uniqueVisitors, previous.uniqueVisitors) },
        views: { value: current.views, delta: pct(current.views, previous.views) },
        redemptions: { value: current.redemptions, delta: pct(current.redemptions, previous.redemptions) },
        newCustomers: { value: current.newCustomers, delta: pct(current.newCustomers, previous.newCustomers) },
      },
      revenue: current.revenue,
      funnel,
      donut: { views: current.views, redemptions: current.redemptions, repeatCustomers: current.returningCustomers, newCustomers: current.newCustomers },
      trend,
      activeOffers,
      recent,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load analytics." }, { status: 401 });
  }
}
