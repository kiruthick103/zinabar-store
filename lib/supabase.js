import { createClient } from "@supabase/supabase-js";

export function supabaseUrl() {
  return (process.env.SUPABASE_URL || "").trim();
}

export function supabaseAnonKey() {
  return (process.env.SUPABASE_ANON_KEY || "").trim();
}

export function supabaseServiceKey() {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
}

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl() && supabaseAnonKey());
}

export function hasServiceRole() {
  return Boolean(supabaseUrl() && supabaseServiceKey());
}

export function getSupabaseAdmin() {
  if (!hasServiceRole()) return null;
  return createClient(supabaseUrl(), supabaseServiceKey(), {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function getSupabaseAnon(accessToken = "") {
  if (!isSupabaseConfigured()) return null;
  return createClient(supabaseUrl(), supabaseAnonKey(), {
    global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function getDb(accessToken = "") {
  return getSupabaseAdmin() || getSupabaseAnon(accessToken);
}
