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

const LOCAL_PREFIX = "chloride_qms_local_bucket_v1__";
const PENDING_PREFIX = "chloride_qms_pending_cloud_v1__";

const memoryFallback: Record<string, unknown> = {};
const pendingMemory: Record<string, boolean> = {};
let lastSyncError: string | null = null;

export function getLastSyncError(): string | null {
  return lastSyncError;
}

function readStorage(storage: Storage | undefined, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(
  storage: Storage | undefined,
  key: string,
  value: string
): void {
  if (!storage) return;
  try {
    storage.setItem(key, value);
  } catch {
    // تجاهل قيود التخزين
  }
}

function removeStorage(storage: Storage | undefined, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // تجاهل
  }
}

function markPendingCloud(id: string, pending: boolean): void {
  pendingMemory[id] = pending;
  if (typeof window === "undefined") return;
  const key = `${PENDING_PREFIX}${id}`;
  if (pending) {
    writeStorage(window.localStorage, key, "1");
  } else {
    removeStorage(window.localStorage, key);
  }
}

export function hasPendingCloudSync(id: string): boolean {
  if (pendingMemory[id]) return true;
  if (typeof window === "undefined") return false;
  return readStorage(window.localStorage, `${PENDING_PREFIX}${id}`) === "1";
}

function readLocalBucket<T>(id: string, fallback: T): T {
  const key = `${LOCAL_PREFIX}${id}`;
  if (typeof window !== "undefined") {
    for (const area of [window.localStorage, window.sessionStorage]) {
      const raw = readStorage(area, key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as T;
          memoryFallback[id] = parsed;
          return parsed;
        } catch {
          // تجاهل
        }
      }
    }
  }
  if (id in memoryFallback) {
    return memoryFallback[id] as T;
  }
  return fallback;
}

function writeLocalBucket<T>(id: string, data: T): void {
  memoryFallback[id] = data;
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(data);
  const key = `${LOCAL_PREFIX}${id}`;
  writeStorage(window.localStorage, key, serialized);
  writeStorage(window.sessionStorage, key, serialized);
}

const headers: Record<string, string> = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
  Prefer: "resolution=merge-duplicates,return=minimal",
};

async function pushToSupabase<T>(id: string, data: T): Promise<boolean> {
  const url = `${SUPABASE_URL}/rest/v1/${TABLE_NAME}?on_conflict=id`;
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify([{ id, data }]),
  });
  if (!res.ok) {
    const bodyText = await res.text();
    lastSyncError = `Cloud [${id}] HTTP ${res.status}: ${bodyText || "no body"}`;
    return false;
  }
  lastSyncError = null;
  markPendingCloud(id, false);
  return true;
}

export async function flushPendingCloudSync<T>(id: string): Promise<boolean> {
  if (!hasPendingCloudSync(id)) return true;
  const localData = readLocalBucket<T | null>(id, null);
  if (localData === null) return false;
  try {
    return await pushToSupabase(id, localData);
  } catch {
    return false;
  }
}

export async function loadBucket<T>(id: string, fallback: T): Promise<T> {
  const localData = readLocalBucket<T>(id, fallback);

  // لو في بيانات محلية لسه متزامنتش على السحابة، نحاول نرفعها أولاً قبل التحميل
  if (hasPendingCloudSync(id)) {
    try {
      const pushed = await pushToSupabase(id, localData);
      if (pushed) return localData;
    } catch {
      // نكمل ونحاول القراءة
    }
  }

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
      return localData;
    }
    lastSyncError = null;
    const rows = (await res.json()) as Array<{ data?: T }>;
    if (!Array.isArray(rows) || rows.length === 0) return localData;
    const remoteData =
      rows[0]?.data !== undefined ? (rows[0].data as T) : localData;
    if (!hasPendingCloudSync(id)) {
      writeLocalBucket(id, remoteData);
      return remoteData;
    }
    return localData;
  } catch (err) {
    lastSyncError = `Load [${id}] error: ${
      err instanceof Error ? err.message : String(err)
    }`;
    return localData;
  }
}

export async function saveBucket<T>(id: string, data: T): Promise<boolean> {
  writeLocalBucket(id, data);
  markPendingCloud(id, true);

  try {
    return await pushToSupabase(id, data);
  } catch (err) {
    lastSyncError = `Save [${id}] error: ${
      err instanceof Error ? err.message : String(err)
    }`;
    return false;
  }
}

export async function saveBucketOrAlert<T>(
  id: string,
  data: T,
  onErrorUi?: (msg: string) => void
): Promise<boolean> {
  const cloudOk = await saveBucket(id, data);
  if (!cloudOk) {
    if (onErrorUi) {
      onErrorUi(
        lastSyncError ||
          "تعذر الحفظ على السحابة حالياً — تم الحفظ محلياً وسيعاد الإرسال تلقائياً"
      );
    }
    return false;
  }
  return true;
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
