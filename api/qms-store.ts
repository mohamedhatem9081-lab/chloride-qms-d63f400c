function cleanEnvString(raw: string | undefined, fallback: string): string {
  const cleaned = (raw || "")
    .replace(/[\r\n]+/g, "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .trim();
  return cleaned || fallback;
}

function cleanUrl(raw: string | undefined, fallback: string): string {
  const cleaned = cleanEnvString(raw, fallback).replace(/\/+$/, "");
  if (cleaned.startsWith("https://") || cleaned.startsWith("http://")) {
    return cleaned;
  }
  return fallback;
}

const SUPABASE_URL = cleanUrl(
  process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  "https://bztpzotdhrjsencaspdg.supabase.co"
);

const SUPABASE_KEY = cleanEnvString(
  process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  "sb_publishable_b88Jfn2FIrtpr-SRwDFi4w_SfB_0zkC"
);

const TABLE_NAME = cleanEnvString(
  process.env.VITE_SUPABASE_TABLE,
  "qms_store"
).replace(/^\/+|\/+$/g, "");

function supaHeaders(): Record<string, string> {
  const isJwt = SUPABASE_KEY.startsWith("eyJ");
  return {
    apikey: SUPABASE_KEY,
    ...(isJwt ? { Authorization: `Bearer ${SUPABASE_KEY}` } : {}),
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  };
}

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    if (req.method === "GET") {
      const id = String(req.query?.id || "").trim();
      if (!id) {
        return res.status(400).json({ error: "Missing id" });
      }

      const targetUrl = new URL(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}`);
      targetUrl.searchParams.set("id", `eq.${id}`);
      targetUrl.searchParams.set("select", "data");

      const upstream = await fetch(targetUrl.toString(), {
        method: "GET",
        headers: supaHeaders(),
        cache: "no-store",
      });

      const text = await upstream.text();
      if (!upstream.ok) {
        return res.status(upstream.status).send(text);
      }

      return res
        .status(200)
        .setHeader("Content-Type", "application/json")
        .send(text);
    }

    if (req.method === "POST") {
      const body =
        typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
      const id = String(body?.id || "").trim();
      const data = body?.data;

      if (!id) {
        return res.status(400).json({ error: "Missing id" });
      }

      const targetUrl = new URL(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}`);
      targetUrl.searchParams.set("on_conflict", "id");

      const upstream = await fetch(targetUrl.toString(), {
        method: "POST",
        headers: supaHeaders(),
        body: JSON.stringify([{ id, data }]),
      });

      const text = await upstream.text();
      if (!upstream.ok) {
        return res.status(upstream.status).send(text);
      }

      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err: any) {
    return res.status(502).json({
      error: err?.message || "Upstream Supabase connection failed",
      debugUrl: `${SUPABASE_URL}/rest/v1/${TABLE_NAME}`,
    });
  }
}
