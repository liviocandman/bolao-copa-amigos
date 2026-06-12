"use client";

import { createBrowserClient } from "@supabase/ssr";
import { requireSupabaseEnv } from "./config";
import type { Database } from "@/types/database";

export function createClient() {
  const { url, publishableKey } = requireSupabaseEnv();

  return createBrowserClient<Database>(url, publishableKey);
}
