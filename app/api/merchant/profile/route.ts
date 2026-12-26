import { NextRequest, NextResponse } from "next/server";
import { merchantFor } from "@/lib/merchant-auth";

export const runtime = "nodejs";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function GET(request: NextRequest) {
  try {
    const { merchant } = await merchantFor(request);
    return NextResponse.json({ merchant }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load profile." }, { status: 401 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { admin, merchant } = await merchantFor(request);
    const body = await request.json();
    const updates: Record<string, string | object> = {
      description: str(body.description, 2000),
      website_url: str(body.websiteUrl, 300),
      logo_url: str(body.logoUrl, 500),
      cover_url: str(body.coverUrl, 500),
      contact_name: str(body.contactName, 120),
      contact_email: str(body.contactEmail, 254).toLowerCase(),
      contact_phone: str(body.contactPhone, 20),
      address: str(body.address, 300),
      locality: str(body.locality, 120),
      city: str(body.city, 120),
      pin_code: str(body.pinCode, 12),
    };
    if (updates.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.contact_email as string)) {
      return NextResponse.json({ error: "Enter a valid contact email." }, { status: 400 });
    }
    if (body.hours && typeof body.hours === "object") updates.hours = body.hours;
    const { error } = await admin.from("merchant_partners").update(updates).eq("id", merchant.id);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update profile." }, { status: 400 });
  }
}
