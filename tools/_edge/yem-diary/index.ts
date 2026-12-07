// YEM 감사 일기장 서버 함수 (2026-12-07)
// 윤희쌤: "오늘만이 아니라 어제 · 지난 날도 쓰게, 일기장 제목, 골라서 저장 · 프린트, 한국말 일기를 영어로 다듬어 읽고 듣기"
// 아이 토큰(mt)은 yem 함수와 같은 HMAC 비밀키로 확인해요. 표는 RLS로 잠겨 있고 이 함수만 서비스 키로 읽고 써요.
// 영어 번역: translate.ts (Claude 키가 있으면 Claude → 구글 번역기 2가지 → MyMemory). 한 번 번역하면 저장해 둬요.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { tts } from "./tts.ts";
import { translate as trAny } from "./translate.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const enc = new TextEncoder();
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
class Err extends Error { constructor(public code: string, public status = 400) { super(code); } }
const kstDate = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);
const MOODS = ["😊", "🥰", "😆", "😌", "🙏", "😢", "😴", "🤒", ""];

let secretKey: CryptoKey | null = null;
async function key() {
  if (secretKey) return secretKey;
  const { data } = await db.from("settings").select("value").eq("key", "hmac_secret").single();
  secretKey = await crypto.subtle.importKey("raw", enc.encode(data!.value), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return secretKey;
}
async function kid(tok: unknown) {
  try {
    if (typeof tok !== "string" || !tok.includes(".")) throw 0;
    const [body, sig] = tok.split(".");
    if (!(await crypto.subtle.verify("HMAC", await key(), fromB64u(sig), enc.encode(body)))) throw 0;
    const p = JSON.parse(new TextDecoder().decode(fromB64u(body)));
    if (p.k !== "m" || p.exp < Date.now()) throw 0;
    const { data: m } = await db.from("members").select("id,active,diary_title,name_ko").eq("id", p.mid).maybeSingle();
    if (!m || !m.active) throw 0;
    return m;
  } catch (_) { throw new Err("auth", 401); }
}

async function list(m: any) {
  const { data } = await db.from("journals").select("id,day,body,lang,tr,mood,star,feedback,feedback_by,feedback_at").eq("member_id", m.id).order("day", { ascending: false }).limit(800);
  return { journals: data || [], today: kstDate(), title: m.diary_title || "", name: m.name_ko };
}

async function giveJournalBadge(mid: string) {
  const { count } = await db.from("journals").select("id", { count: "exact", head: true }).eq("member_id", mid);
  if ((count || 0) < 7) return;
  const { data } = await db.from("member_badges").select("badge").eq("member_id", mid).eq("badge", "journal7").maybeSingle();
  if (data) return;
  await db.from("member_badges").insert({ member_id: mid, badge: "journal7" });
  await db.from("messages").insert({ member_id: mid, kind: "badge", body: "🏅 감사 일기 배지를 받았어요! 감사 일기를 7번 썼어요", sender: "YEM" });
}

async function translate(text: string, to: "en" | "ko") {
  try { return await trAny(text, to); } catch (_) { throw new Err("tr_failed", 502); }
}

async function adminKey(b: Record<string, any>) {
  // 관리자 점검용: settings.upload_key 가 있을 때만 (점검 뒤 지워요)
  const { data } = await db.from("settings").select("value").eq("key", "upload_key").maybeSingle();
  if (!data?.value || b.key !== data.value) throw new Err("forbidden", 403);
}

async function handle(a: string, b: Record<string, any>) {
  if (a === "sys_tts_check") {
    await adminKey(b);
    const mp3 = await tts(String(b.text || "Thank you, God!"), String(b.voice || "en-US-AnaNeural"));
    return { bytes: mp3.length };
  }
  if (a === "sys_tr_check") {
    await adminKey(b);
    return { tr: await translate(String(b.text || "오늘도 감사해요."), b.to === "ko" ? "ko" : "en") };
  }
  const m = await kid(b.mt);
  const today = kstDate();
  if (a === "d_list") return list(m);
  if (a === "d_save") {
    // 지난 날 · 오늘 · 앞으로 30일까지 쓸 수 있어요
    const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.day || "")) ? b.day : today;
    if (day < "2025-01-01" || day > addDays(today, 30)) throw new Err("bad_day");
    const body = clip(b.body, 1000);
    if (!body) throw new Err("weak");
    const mood = MOODS.includes(b.mood) ? b.mood : null;
    const lang = /[가-힣]/.test(body) ? "ko" : "en";
    const { data: had } = await db.from("journals").select("id,feedback,body").eq("member_id", m.id).eq("day", day).maybeSingle();
    if (had) {
      if (had.feedback) throw new Err("already");
      await db.from("journals").update({ body, lang, mood, ...(had.body !== body ? { tr: null } : {}), updated_at: new Date().toISOString() }).eq("id", had.id);
    } else await db.from("journals").insert({ member_id: m.id, day, body, lang, mood });
    await giveJournalBadge(m.id);
    return { first: !had, day, ...(await list(m)) };
  }
  if (a === "d_del") {
    const { data: j } = await db.from("journals").select("id,feedback").eq("member_id", m.id).eq("id", b.id).maybeSingle();
    if (!j) throw new Err("not_found", 404);
    if (j.feedback) throw new Err("already");
    await db.from("journals").delete().eq("id", j.id);
    return list(m);
  }
  if (a === "d_star") {
    await db.from("journals").update({ star: !!b.star }).eq("member_id", m.id).eq("id", b.id);
    return { ok: true };
  }
  if (a === "d_title") {
    await db.from("members").update({ diary_title: clip(b.title, 40) || null }).eq("id", m.id);
    return { ok: true, title: clip(b.title, 40) };
  }
  if (a === "d_tr") {
    const { data: j } = await db.from("journals").select("id,body,lang,tr").eq("member_id", m.id).eq("id", b.id).maybeSingle();
    if (!j) throw new Err("not_found", 404);
    if (j.tr && !b.again) return { id: j.id, tr: j.tr, to: j.lang === "ko" ? "en" : "ko" };
    const to = j.lang === "ko" ? "en" : "ko";
    const tr = clip(await translate(j.body, to), 2000);
    await db.from("journals").update({ tr }).eq("id", j.id);
    return { id: j.id, tr, to };
  }
  if (a === "d_say") {
    // 따뜻한 원어민 음성: 영어 = en-US-AnaNeural (기도문과 같은 아이 목소리), 한국어 = ko-KR-SunHiNeural
    const { data: j } = await db.from("journals").select("id,body,lang,tr").eq("member_id", m.id).eq("id", b.id).maybeSingle();
    if (!j) throw new Err("not_found", 404);
    const text = clip(b.which === "body" ? j.body : j.tr, 1200);
    if (!text) throw new Err("weak");
    const en = !/[가-힣]/.test(text);
    let mp3: Uint8Array;
    try { mp3 = await tts(text, en ? "en-US-AnaNeural" : "ko-KR-SunHiNeural", en ? "-8%" : "-4%"); } catch (e) { console.error(e); throw new Err("tts_failed", 502); }
    let bin = ""; for (let i = 0; i < mp3.length; i += 0x8000) bin += String.fromCharCode(...mp3.subarray(i, i + 0x8000));
    return { audio: `data:audio/mpeg;base64,${btoa(bin)}`, lang: en ? "en" : "ko" };
  }
  throw new Err("unknown", 404);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json();
    const out = await handle(String(b.a || ""), b);
    return new Response(JSON.stringify(out), { headers: { ...CORS, "Content-Type": "application/json" } });
  } catch (e) {
    const err = e instanceof Err ? e : new Err("server", 500);
    if (!(e instanceof Err)) console.error(e);
    return new Response(JSON.stringify({ error: err.code }), { status: err.status, headers: { ...CORS, "Content-Type": "application/json" } });
  }
});
