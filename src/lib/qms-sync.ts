const envObj =
  typeof import.meta !== "undefined" &&
  (import.meta as { env?: Record<string, string> }).env
    ? (import.meta as { env?: Record<string, string> }).env!
    : {};

const SUPABASE_URL =
  envObj.VITE_SUPABASE_URL || "https://bztpzotdhrjsencaspdg.supabase.co";
const SUPABASE_KEY =
  envObj.VITE_SUPABASE_ANON_KEY ||
  envObj.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_b88Jfn2FIrtpr-SRwDFi4w_SfB_0zkC";
const TABLE_NAME = envObj.VITE_SUPABASE_TABLE || "qms_store";

const LOCAL_PREFIX = "chloride_qms_bucket__";
const memoryStore: Record<string, unknown> = {};
let lastSyncError: string | null = null;

export function getLastSyncError(): string | null {
  return lastSyncError;
}

export function hasPendingCloudSync(_id: string): boolean {
  return false;
}

export async function flushPendingCloudSync<T>(id: string): Promise<boolean> {
  const local = readLocal<T | null>(id, null);
  if (local === null) return true;
  return saveBucket(id, local);
}

function keyName(id: string): string {
  return `${LOCAL_PREFIX}${id}`;
}

function readLocal<T>(id: string, fallback: T): T {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(keyName(id));
      if (raw !== null) {
        const parsed = JSON.parse(raw) as T;
        memoryStore[id] = parsed;
        return parsed;
      }
    } catch {
      // تجاهل
    }
  }
  if (id in memoryStore) {
    return memoryStore[id] as T;
  }
  return fallback;
}

function writeLocal<T>(id: string, data: T): void {
  memoryStore[id] = data;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(keyName(id), JSON.stringify(data));
  } catch {
    // تجاهل
  }
}

function buildHeaders(): Record<string, string> {
  const isJwt = SUPABASE_KEY.startsWith("eyJ");
  return {
    apikey: SUPABASE_KEY,
    ...(isJwt ? { Authorization: `Bearer ${SUPABASE_KEY}` } : {}),
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  };
}

export async function loadBucket<T>(id: string, fallback: T): Promise<T> {
  const localData = readLocal<T>(id, fallback);

  try {
    const url = `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?id=eq.${encodeURIComponent(
      id
    )}&select=data`;
    const res = await fetch(url, {
      method: "GET",
      headers: buildHeaders(),
      cache: "no-store",
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      lastSyncError = `LOAD HTTP ${res.status}: ${body || res.statusText}`;
      return localData;
    }

    const rows = (await res.json()) as Array<{ data?: T }>;
    if (!Array.isArray(rows) || rows.length === 0) {
      lastSyncError = null;
      return localData;
    }

    const remoteData =
      rows[0]?.data !== undefined ? (rows[0].data as T) : localData;
    lastSyncError = null;
    writeLocal(id, remoteData);
    return remoteData;
  } catch (err) {
    lastSyncError = `LOAD FETCH ERROR: ${err instanceof Error ? err.message : String(err)}`;
    return localData;
  }
}

export async function saveBucket<T>(id: string, data: T): Promise<boolean> {
  writeLocal(id, data);

  try {
    const url = `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?on_conflict=id`;
    const res = await fetch(url, {
      method: "POST",
      headers: buildHeaders(),
      body: JSON.stringify([{ id, data }]),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      lastSyncError = `SAVE HTTP ${res.status}: ${body || res.statusText}`;
      return false;
    }

    lastSyncError = null;
    return true;
  } catch (err) {
    lastSyncError = `SAVE FETCH ERROR: ${err instanceof Error ? err.message : String(err)}`;
    return false;
  }
}

export async function saveBucketOrAlert<T>(
  id: string,
  data: T,
  onErrorUi?: (msg: string) => void
): Promise<boolean> {
  const ok = await saveBucket(id, data);
  if (!ok && onErrorUi) {
    onErrorUi(lastSyncError || "فشل الحفظ في Supabase");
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
