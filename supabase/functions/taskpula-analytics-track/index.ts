import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGIN = "https://titang11.github.io";
const departments = new Set(["platform","research","campaigns","tasks","digital_growth","skillup","circle","wallet"]);
const eventTypes = new Set(["page_view","link_open","referral_open","task_view","campaign_view","research_view","skillup_view","cta_click"]);
const json = (body: unknown, status = 200, origin = ALLOWED_ORIGIN) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
      "Content-Type": "application/json"
    }
  });

async function hmacHex(secret: string, value: string) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature)).map(x => x.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", {
    headers: {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Headers": "apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin"
    }
  });
  if (req.method !== "POST") return json({ error: "POST required." }, 405);

  const userAgent = req.headers.get("user-agent") || "";
  if (!userAgent || /(bot|crawler|spider|headless|preview|facebookexternalhit|whatsapp|slackbot|discordbot|googlebot|bingbot)/i.test(userAgent)) {
    return json({ ok: true, ignored: true });
  }

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!serviceKey || !supabaseUrl) return json({ error: "Tracking service unavailable." }, 503);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON." }, 400); }

  const eventId = String(body.event_id || "");
  const department = String(body.department || "");
  const eventType = String(body.event_type || "");
  const entityType = body.entity_type == null ? null : String(body.entity_type);
  const entityId = body.entity_id == null ? null : String(body.entity_id);
  const nonce = String(body.session_nonce || "");

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(eventId) ||
      !departments.has(department) || !eventTypes.has(eventType) ||
      (entityType !== null && entityType.length > 40) ||
      (entityId !== null && entityId.length > 120) || nonce.length > 100) {
    return json({ error: "Invalid analytics event." }, 400);
  }

  const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const visitorHash = await hmacHex(serviceKey, ip + "|" + userAgent + "|" + nonce);
  const bucketMinutes = eventType === "link_open" || eventType === "referral_open" ? 5 : 30;
  const bucketMs = bucketMinutes * 60 * 1000;
  const bucket = new Date(Math.floor(Date.now() / bucketMs) * bucketMs).toISOString();

  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await db.from("analytics_events").insert({
    event_id: eventId,
    department,
    event_type: eventType,
    entity_type: entityType,
    entity_id: entityId,
    visitor_hash: visitorHash,
    dedup_bucket: bucket
  });

  if (error && error.code !== "23505") return json({ error: "Event could not be recorded." }, 503);
  return json({ ok: true, duplicate: error?.code === "23505" });
});
