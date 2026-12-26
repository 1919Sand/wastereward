import { NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

/**
 * Resolves the Green Partner behind a bearer token.
 * Links the merchant_users row to the Supabase auth user on first sign-in,
 * then returns the service-role client plus the active merchant_partners row.
 */
export async function merchantFor(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("Sign in is required.");
  const admin = getSupabaseAdmin();
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user?.email) throw new Error("Your sign-in session has expired.");
  let { data: access, error } = await admin.from("merchant_users").select("id, merchant_id, merchant_partners(*)").eq("user_id", auth.user.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!access) {
    const lookup = await admin.from("merchant_users").select("id, merchant_id, merchant_partners(*)").eq("email", auth.user.email.toLowerCase()).is("user_id", null).maybeSingle();
    if (lookup.error) throw new Error(lookup.error.message);
    if (lookup.data) {
      const linked = await admin.from("merchant_users").update({ user_id: auth.user.id }).eq("id", lookup.data.id).is("user_id", null);
      if (linked.error) throw new Error(linked.error.message);
      access = lookup.data;
    }
  }
  if (!access) throw new Error("This Google account is not assigned to a Green Partner.");
  const merchant = Array.isArray(access.merchant_partners) ? access.merchant_partners[0] : access.merchant_partners;
  if (!merchant || !merchant.is_active || merchant.partnership_status !== "active") throw new Error("This Green Partner account is not active.");
  return { admin, merchant };
}
