// 감사 일기 번역 (2026-12-07 고침: 서버에서 구글 기본 번역기가 막혀서 번역이 한 번도 안 됐어요)
// 차례대로 시도해요: Claude(키가 있으면) → 구글 번역기 2가지 → MyMemory(무료). 하나라도 되면 그걸 써요.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

async function claude(text: string, to: "en" | "ko") {
  const ak = Deno.env.get("ANTHROPIC_API_KEY");
  if (!ak) throw new Error("no_key");
  const sys = to === "en"
    ? "You turn a Korean child's or parent's gratitude diary entry into natural, simple, warm English that a child learning English can read aloud. Keep the meaning and the first-person voice, fix nothing else, add nothing. Reply with the English text only."
    : "Translate this English gratitude diary entry into natural Korean for a child. Reply with the Korean text only.";
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": ak, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 800, system: sys, messages: [{ role: "user", content: text }] }),
  });
  if (!r.ok) throw new Error("claude " + r.status);
  const j = await r.json();
  return (j.content || []).map((c: any) => c.text || "").join("").trim();
}

async function gtx(text: string, to: "en" | "ko") {
  const sl = to === "en" ? "ko" : "en";
  const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error("gtx " + r.status);
  const j = await r.json();
  return (j[0] || []).map((x: any) => x[0]).join("").trim();
}

async function gdict(text: string, to: "en" | "ko") {
  const sl = to === "en" ? "ko" : "en";
  const r = await fetch(`https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${sl}&tl=${to}&q=${encodeURIComponent(text)}`, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error("gdict " + r.status);
  const j = await r.json();
  const pick = (v: any): string => (typeof v === "string" ? v : Array.isArray(v) ? pick(v[0]) : v?.trans || "");
  return (Array.isArray(j) ? j.map(pick).join(" ") : (j.sentences || []).map((s: any) => s.trans || "").join("")).trim();
}

async function mymemory(text: string, to: "en" | "ko") {
  const pair = to === "en" ? "ko|en" : "en|ko";
  // 한 번에 450자까지 → 문장으로 나눠서 보내요
  const parts: string[] = [];
  let cur = "";
  for (const s of text.split(/(?<=[.!?。\n])\s*/)) {
    if ((cur + " " + s).length > 450 && cur) { parts.push(cur); cur = s; } else cur = cur ? cur + " " + s : s;
  }
  if (cur) parts.push(cur);
  const out: string[] = [];
  for (const p of parts) {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(p.slice(0, 480))}&langpair=${pair}`);
    if (!r.ok) throw new Error("mymemory " + r.status);
    const j = await r.json();
    const t = j?.responseData?.translatedText;
    if (!t || j.responseStatus !== 200) throw new Error("mymemory " + (j.responseDetails || j.responseStatus));
    out.push(t);
  }
  return out.join(" ").trim();
}

export async function translate(text: string, to: "en" | "ko") {
  const errs: string[] = [];
  for (const f of [claude, gtx, gdict, mymemory]) {
    try {
      const t = await f(text, to);
      if (t) return t;
      errs.push(f.name + " empty");
    } catch (e) { errs.push(String((e as Error).message || e)); }
  }
  console.error("translate failed:", errs.join(" | "));
  throw new Error("tr_failed");
}
