import { NextRequest, NextResponse } from "next/server";
import { merchantFor } from "@/lib/merchant-auth";

export const runtime = "nodejs";

const RANGES: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 };
const DAY = 86400000;
const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET(request: NextRequest) {
  try {
    const { admin, merchant } = await merchantFor(request);
    const url = new URL(request.url);
    const days = RANGES[url.searchParams.get("range") ?? "30d"] ?? 30;
    const format = url.searchParams.get("format") ?? "json";
    const start = new Date(Date.now() - days * DAY);

    const { data, error } = await admin.from("green_pass_redemptions")
      .select("id, redemption_code, status, bill_amount, funding_amount, created_at, redeemed_at, family_id, merchant_offers(title)")
      .eq("merchant_id", merchant.id)
      .gte("created_at", start.toISOString())
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const rows = (data ?? []).map((r) => {
      const offer = Array.isArray(r.merchant_offers) ? r.merchant_offers[0] : r.merchant_offers;
      return {
        id: r.id, code: r.redemption_code, status: r.status, offerTitle: offer?.title ?? "Offer",
        billAmount: r.bill_amount, created_at: r.created_at, redeemed_at: r.redeemed_at, family_id: r.family_id,
      };
    });

    if (format === "csv") {
      const header = ["Date issued", "Date redeemed", "Offer", "Code", "Status", "Bill amount"].map(csvCell).join(",");
      const lines = rows.map((r) => [new Date(r.created_at).toISOString(), r.redeemed_at ? new Date(r.redeemed_at).toISOString() : "", r.offerTitle, r.code, r.status, r.billAmount ?? ""].map(csvCell).join(","));
      const csv = [header, ...lines].join("\n");
      return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="wastereward-report-${days}d.csv"`, "Cache-Control": "no-store" } });
    }

    const redeemed = rows.filter((r) => r.status === "redeemed");
    const uniqueFamilies = new Set(redeemed.map((r) => r.family_id));
    const counts = new Map<string, number>();
    for (const r of redeemed) counts.set(r.family_id, (counts.get(r.family_id) ?? 0) + 1);
    const returning = [...counts.values()].filter((c) => c >= 2).length;
    const returnRate = uniqueFamilies.size ? Math.round((returning / uniqueFamilies.size) * 100) : 0;
    const revenue = redeemed.reduce((s, r) => s + Number(r.billAmount ?? 0), 0);

    const insight = uniqueFamilies.size === 0
      ? "No redemptions in this period yet. Publish a fresh offer or promote your store to nearby Green Families."
      : returnRate < 20
        ? `Low return rate. Only ${returnRate}% of customers came back. Consider a repeat-visit offer to convert them into loyal customers.`
        : `Healthy loyalty. ${returnRate}% of your customers returned — keep the momentum with a seasonal challenge.`;

    return NextResponse.json({
      range: `${days}d`,
      summary: { total: rows.length, redeemed: redeemed.length, uniqueCustomers: uniqueFamilies.size, returning, returnRate, revenue },
      insight,
      rows: rows.slice(0, 200),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load reports." }, { status: 401 });
  }
}
