// 무료 Microsoft 신경망 음성(edge 소리 내어 읽기)으로 mp3 만들기 — 기도문 음성과 같은 목소리 (en-US-AnaNeural)
import WS from "npm:ws@8.18.0";
const TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
const VER = "2-143.0.3650.75";
async function gec() {
  let t = Math.floor(Date.now() / 1000) + 11644473600;
  t -= t % 300;
  const ticks = BigInt(t) * 10000000n;
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${ticks}${TOKEN}`));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function tts(text: string, voice: string, rate = "-6%", pitch = "+0Hz"): Promise<Uint8Array> {
  const id = crypto.randomUUID().replace(/-/g, "");
  const url = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TOKEN}&Sec-MS-GEC=${await gec()}&Sec-MS-GEC-Version=${VER}&ConnectionId=${id}`;
  const ws = new WS(url, { headers: { Origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0", Pragma: "no-cache", "Cache-Control": "no-cache" } });
  const chunks: Uint8Array[] = [];
  return await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { try { ws.close(); } catch (_) { /* */ } reject(new Error("tts_timeout")); }, 20000);
    ws.on("open", () => {
      const ts = new Date().toString();
      ws.send(`X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n`);
      const lang = voice.slice(0, 5);
      ws.send(`X-RequestId:${id}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}Z\r\nPath:ssml\r\n\r\n<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${lang}'><voice name='${voice}'><prosody pitch='${pitch}' rate='${rate}' volume='+0%'>${xml(text)}</prosody></voice></speak>`);
    });
    ws.on("message", (data: any, isBinary: boolean) => {
      if (!isBinary) {
        if (String(data).includes("Path:turn.end")) {
          clearTimeout(timer); ws.close();
          const n = chunks.reduce((a, c) => a + c.length, 0), out = new Uint8Array(n);
          let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
          n ? resolve(out) : reject(new Error("tts_empty"));
        }
        return;
      }
      const b = new Uint8Array(data.buffer ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : data);
      const hl = (b[0] << 8) | b[1];
      const head = new TextDecoder().decode(b.slice(2, 2 + hl));
      if (head.includes("Path:audio")) chunks.push(b.slice(2 + hl));
    });
    ws.on("error", (e: any) => { clearTimeout(timer); reject(new Error("tts_ws " + (e && e.message))); });
    ws.on("unexpected-response", (_r: any, res: any) => { clearTimeout(timer); reject(new Error("tts_http " + res.statusCode)); });
  });
}
