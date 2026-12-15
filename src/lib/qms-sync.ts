const envObj =
  typeof import.meta !== "undefined" && (import.meta as { env?: Record<string, string> }).env
    ? (import.meta as { env?: Record<string, string> }).env!
    : {};

const SUPABASE_URL =
  envObj.VITE_SUPABASE_URL || "https://bztpzotdhrjsencaspdg.supabase.co";
const SUPABASE_KEY =
  envObj.VITE_SUPABASE_ANON_KEY ||
  envObj.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_b88Jfn2FIrtpr-SRwDFi4w_SfB_0zkC";
const TABLE_NAME = envObj.VITE_SUPABASE_TABLE || "qms_store";

let lastSyncError: string | null = null;

export function getLastSyncError(): string | null {
  return lastSyncError;
}

const headers: Record<string, string> = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
  Prefer: "resolution=merge-duplicates,return=minimal",
};

export async function loadBucket<T>(id: string, fallback: T): Promise<T> {
  try {
    const url = `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?id=eq.${encodeURIComponent(
      id
    )}&select=data`;
    const res = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      const bodyText = await res.text();
      lastSyncError = `Load [${id}] HTTP ${res.status}: ${bodyText || "no body"}`;
      console.error("Supabase load failed:", lastSyncError);
      return fallback;
    }
    lastSyncError = null;
    const rows = (await res.json()) as Array<{ data?: T }>;
    if (!Array.isArray(rows) || rows.length === 0) return fallback;
    return rows[0]?.data !== undefined ? (rows[0].data as T) : fallback;
  } catch (err) {
    lastSyncError = `Load [${id}] error: ${
      err instanceof Error ? err.message : String(err)
    }`;
    console.error("Supabase load error:", lastSyncError);
    return fallback;
  }
}

export async function saveBucket<T>(id: string, data: T): Promise<boolean> {
  try {
    const url = `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?on_conflict=id`;
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify([{ id, data }]),
    });
    if (!res.ok) {
      const bodyText = await res.text();
      lastSyncError = `Save [${id}] HTTP ${res.status}: ${bodyText || "no body"}`;
      console.error("Supabase save failed:", lastSyncError);
      return false;
    }
    lastSyncError = null;
    return true;
  } catch (err) {
    lastSyncError = `Save [${id}] error: ${
      err instanceof Error ? err.message : String(err)
    }`;
    console.error("Supabase save error:", lastSyncError);
    return false;
  }
}

export async function saveBucketOrAlert<T>(
  id: string,
  data: T,
  onErrorUi?: (msg: string) => void
): Promise<boolean> {
  const ok = await saveBucket(id, data);
  if (!ok) {
    const msg = getLastSyncError() || `فشل حفظ [${id}] في قاعدة البيانات`;
    if (onErrorUi) onErrorUi(msg);
    if (typeof window !== "undefined") {
      window.alert(msg);
    }
  }
  return ok;
}

export function subscribeStoreChanges(onChange: () => void): {
  unsubscribe: () => void;
} {
  if (typeof window === "undefined") {
    return { unsubscribe: () => {} };
  }

  const interval = window.setInterval(() => {
    if (document.visibilityState === "visible") {
      onChange();
    }
  }, 5000);

  const handleFocus = () => onChange();
  const handleVisibility = () => {
    if (document.visibilityState === "visible") {
      onChange();
    }
  };

  window.addEventListener("focus", handleFocus);
  document.addEventListener("visibilitychange", handleVisibility);

  return {
    unsubscribe: () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    },
  };
}
