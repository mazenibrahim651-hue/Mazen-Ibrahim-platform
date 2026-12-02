#!/usr/bin/env node
/**
 * Create (or promote) a staff account.
 *   node scripts/create-staff.mjs <email> <owner|assistant> [full name]
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the environment.
 * Prompts for nothing and prints a temporary password only when it creates a new user.
 */
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

const [email, role = "assistant", ...nameParts] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !["owner", "assistant"].includes(role) || !url || !key) {
  console.error("Usage: NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/create-staff.mjs <email> <owner|assistant> [full name]");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const password = process.env.STAFF_PASSWORD || randomBytes(12).toString("base64url");

let userId;
const { data: created, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) {
  // Already exists: look it up.
  let page = 1;
  while (!userId) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (!data?.users?.length) break;
    userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
    page++;
  }
  if (!userId) {
    console.error("Could not create or find user:", error.message);
    process.exit(1);
  }
  console.log("User already exists; updating profile.");
} else {
  userId = created.user.id;
  if (!process.env.STAFF_PASSWORD) console.log(`Created user. Temporary password: ${password}  (change it after first login)`);
}
const { error: pe } = await db
  .from("profiles")
  .upsert({ id: userId, email, role, full_name: nameParts.join(" ") || null, is_active: true }, { onConflict: "id" });
if (pe) {
  console.error("Profile upsert failed:", pe.message);
  process.exit(1);
}
console.log(`OK: ${email} is now ${role}.`);
