import { NextRequest, NextResponse } from "next/server";
import { merchantFor } from "@/lib/merchant-auth";

export const runtime = "nodejs";

type OfferInput = {
  title?: unknown; description?: unknown; pointsRequired?: unknown; minPurchase?: unknown;
  discountAmount?: unknown; usageLimit?: unknown; validFrom?: unknown; validUntil?: unknown;
};

function parseOffer(body: OfferInput) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const pointsRequired = Math.trunc(Number(body.pointsRequired ?? 0));
  const minPurchase = Number(body.minPurchase ?? 0);
  const discountAmount = Number(body.discountAmount ?? 0);
  const usageLimit = Math.trunc(Number(body.usageLimit ?? 1));
  const validFrom = typeof body.validFrom === "string" && body.validFrom ? body.validFrom : null;
  const validUntil = typeof body.validUntil === "string" && body.validUntil ? body.validUntil : null;
  if (!title || title.length > 180) throw new Error("Enter an offer title (up to 180 characters).");
  if (description.length > 2000) throw new Error("Description is too long.");
  if (![pointsRequired, minPurchase, discountAmount].every((n) => Number.isFinite(n) && n >= 0)) throw new Error("Points, minimum bill and discount must be zero or more.");
  if (!Number.isFinite(usageLimit) || usageLimit < 1) throw new Error("Usage limit must be at least 1.");
  if (validFrom && validUntil && validUntil < validFrom) throw new Error("The end date must be after the start date.");
  return {
    title, description,
    points_required: pointsRequired, min_purchase: minPurchase, discount_amount: discountAmount,
    usage_limit_per_family: usageLimit,
    ...(validFrom ? { valid_from: validFrom } : {}),
    valid_until: validUntil,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { admin, merchant } = await merchantFor(request);
    const { data, error } = await admin.from("merchant_offers")
      .select("id, title, description, points_required, min_purchase, discount_amount, usage_limit_per_family, valid_from, valid_until, is_active, funding_source, approval_status, sponsor_campaigns(title)")
      .eq("merchant_id", merchant.id).order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ offers: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load offers." }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { admin, merchant } = await merchantFor(request);
    const fields = parseOffer(await request.json());
    const { data, error } = await admin.from("merchant_offers").insert({
      ...fields,
      merchant_id: merchant.id,
      funding_source: "merchant",
      created_by: "merchant",
      approval_status: "pending",
      is_active: true,
    }).select("id").single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ id: data.id, approval_status: "pending" }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create offer." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { admin, merchant } = await merchantFor(request);
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "Missing offer id." }, { status: 400 });

    // Must be this merchant's own, merchant-funded offer.
    const { data: existing, error: lookupError } = await admin.from("merchant_offers").select("id, merchant_id, funding_source").eq("id", id).eq("merchant_id", merchant.id).maybeSingle();
    if (lookupError) throw new Error(lookupError.message);
    if (!existing) return NextResponse.json({ error: "Offer not found." }, { status: 404 });
    if (existing.funding_source !== "merchant") return NextResponse.json({ error: "Sponsor-funded offers are managed by WasteReward." }, { status: 403 });

    // Pause / resume only — no re-approval needed.
    if (typeof body.isActive === "boolean" && Object.keys(body).length === 2) {
      const { error } = await admin.from("merchant_offers").update({ is_active: body.isActive }).eq("id", id);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true });
    }

    // Content edit → back to pending for re-approval.
    const fields = parseOffer(body);
    const { error } = await admin.from("merchant_offers").update({ ...fields, approval_status: "pending" }).eq("id", id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, approval_status: "pending" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update offer." }, { status: 400 });
  }
}
