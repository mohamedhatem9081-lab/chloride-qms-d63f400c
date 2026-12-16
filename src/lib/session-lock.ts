
import { loadBucket, saveBucket } from "./qms-sync";

const LOCAL_SESSION_KEY = "chloride_qms_session_token";
const LOCAL_USER_KEY = "chloride_qms_session_user";

interface ActiveSessionRecord {
  token: string;
  updatedAt: number;
  deviceInfo?: string;
}

function generateToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function sessionBucketId(username: string): string {
  const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_");
  return `active_session__${cleanUser}`;
}

/**
 * تُستدعى فور نجاح تسجيل الدخول لتثبيت الجلسة الحالية وطرد أي جهاز آخر
 */
export async function claimSingleSession(username: string): Promise<string> {
  const token = generateToken();
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LOCAL_SESSION_KEY, token);
    window.localStorage.setItem(LOCAL_USER_KEY, username);
  }

  const record: ActiveSessionRecord = {
    token,
    updatedAt: Date.now(),
    deviceInfo:
      typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 80) : "",
  };

  await saveBucket<ActiveSessionRecord>(sessionBucketId(username), record);
  return token;
}

/**
 * تتحقق هل الجلسة الحالية ما زالت هي الوحيدة النشطة أم تم الدخول من جهاز آخر
 * ترجع true لو الجلسة سليمة، و false لو تم طردها
 */
export async function verifySingleSession(username: string): Promise<boolean> {
  if (typeof window === "undefined") return true;

  const localToken = window.localStorage.getItem(LOCAL_SESSION_KEY);
  if (!localToken) return false;

  const remote = await loadBucket<ActiveSessionRecord | null>(
    sessionBucketId(username),
    null
  );

  // لو السيرفر لسه فاضي أو في مشكلة شبكة مؤقتة، ما نطردش اليوزر بالخطأ
  if (!remote || !remote.token) return true;

  return remote.token === localToken;
}

/**
 * تُستدعى عند الضغط على زر "خروج" يدوياً
 */
export async function releaseSingleSession(username: string): Promise<void> {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
    window.localStorage.removeItem(LOCAL_USER_KEY);
  }
  await saveBucket<ActiveSessionRecord | null>(sessionBucketId(username), null);
}
