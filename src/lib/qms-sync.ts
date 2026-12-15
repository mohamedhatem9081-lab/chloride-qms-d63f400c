
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

export async function loadBucket<T>(
  key: "attendance" | "reports",
  fallback: T
): Promise<T> {
  if (!supabase) return fallback;
  const { data, error } = await supabase
    .from("qms_store")
    .select("data")
    .eq("id", key)
    .maybeSingle();

  if (error || !data) return fallback;
  return (data.data as T) ?? fallback;
}

export async function saveBucket<T>(
  key: "attendance" | "reports",
  value: T
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from("qms_store")
    .upsert({ id: key, data: value }, { onConflict: "id" });
  return !error;
}

export function subscribeStoreChanges(
  onChange: () => void
): RealtimeChannel | null {
  if (!supabase) return null;
  return supabase
    .channel("qms-store-realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "qms_store" },
      () => onChange()
    )
    .subscribe();
}
