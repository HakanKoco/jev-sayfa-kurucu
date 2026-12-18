// Sayfa kurma: her örnek içerik × her tasarım yönü için sayfa kurulur (tarayıcısız, linkedom ile).
// Doldurulmamış yuva, bileşenlerden kalan örnek metin ya da eksik içerik olmamalı.
import assert from "node:assert/strict";
import fs from "node:fs";
import { DOMParser } from "linkedom";
import { validateContent } from "../public/shared/content.js";
import { YON_ADLARI, YONLER } from "../public/shared/yonler.js";
import { sayfaKur, hazirla, listeler, byId } from "../public/shared/secim.js";
import { buildPage } from "../public/shared/render.js";
import { PRESETS } from "../public/shared/presets.js";

globalThis.DOMParser = DOMParser;
globalThis.fetch = async (url) => {
  const p = new URL(`../public${new URL(url).pathname}`, import.meta.url);
  return fs.existsSync(p) ? { ok: true, text: async () => fs.readFileSync(p, "utf8") } : { ok: false, status: 404, text: async () => "" };
};
const BASE = "http://test";
const CSS = { tailwind: "/*tw*/", charts: "/*charts*/", cizim: "/*cizim*/" };
const LEFTOVER = /Lorem|ipsum|Get Started|Learn More|Sign up|Subscribe|Contact us|Read more|Choose plan|Monthly|Yearly|Copyright|All rights reserved/;
const textOf = (html) => new DOMParser().parseFromString(html, "text/html").body.textContent.replace(/\s+/g, " ");
const squash = (x) => x.replace(/\s+/g, "");

/** Arayüzdeki gibi: doldurulamayan bölümde sıradaki adaya geçer */
async function kur(content, sf) {
  let r = await buildPage(BASE, content, sf, CSS);
  for (let i = 0; i < 3 && Object.keys(r.sorunlar).length; i++) {
    for (const sec of Object.keys(r.sorunlar)) {
      const p = sf.picks[sec];
      const den = [...(p.denenen || []), p.id];
      const yeni = p.adaylar.find((id) => !den.includes(id));
      if (yeni) sf.picks[sec] = { ...p, id: yeni, denenen: den };
    }
    r = await buildPage(BASE, content, sf, CSS);
  }
  return r;
}

let n = 0;
let yedek = 0;
for (const [ad, { icerik }] of Object.entries(PRESETS)) {
  const content = validateContent(icerik);
  const { s, secs } = hazirla(content);
  for (const yon of YON_ADLARI) {
    const L = listeler(content, s, secs, [yon]);
    const sf = sayfaKur(0, yon, content, s, L, {});
    const ids = () => JSON.stringify(Object.fromEntries(Object.entries(sf.picks).map(([k, v]) => [k, v.id])));
    const ilk = ids();
    const { html, sorunlar } = await kur(content, sf);
    if (ids() !== ilk) yedek++;
    assert.deepEqual(sorunlar, {}, `${ad}/${yon}: doldurulamayan bölüm`);
    const body = html.slice(html.indexOf("<body"));
    const text = textOf(html);
    assert.doesNotMatch(html, /⟦/, `${ad}/${yon}: doldurulmamış yuva`);
    const hit = text.match(LEFTOVER);
    assert.ok(!hit, `${ad}/${yon}: örnek metin kaldı: "${hit?.[0]}"`);
    // Tek betik Chart.js grafiğiyle gelir (kütüphane + çizim); bileşenlerin kendi betikleri ve olay öznitelikleri yok
    const grafikJs = Object.values(sf.picks).some((p) => byId[p.id]?.grafik);
    const betiksiz = body.replace(/<script src="[^"]*chart\.umd\.min\.js"><\/script>\s*<script>[\s\S]*?<\/script>/, "");
    assert.doesNotMatch(betiksiz, /<script|\son(click|load|error)=|javascript:/i, `${ad}/${yon}: betik`);
    const must = [content.marka, content.giris.baslik, ...(content.ozellikler?.liste.map((x) => x.baslik) || []), ...(content.fiyatlar?.liste.flatMap((x) => [x.ad, x.fiyat]) || []), ...(content.sss?.liste.map((x) => x.soru) || []), ...(content.grafik?.veriler.map((x) => x.etiket) || []), content.cagri?.baslik].filter(Boolean);
    for (const m of must) assert.ok(squash(text).includes(squash(m)), `${ad}/${yon}: "${m}" sayfada yok`);
    for (const sec of secs) if (L[0][sec]) assert.match(html, new RegExp(`<div id="${sec}" data-zemin="(a|b|koyu|marka)">`), `${ad}/${yon}: ${sec} sarmalayıcısı`);
    assert.match(html, new RegExp(`fonts\\.googleapis\\.com/css2\\?family=${YONLER[yon].font.baslik.replace(/ /g, "\\+")}`));
    assert.match(html, /<body data-yon="/);
    assert.equal(/\/\*charts\*\//.test(html), Boolean(content.grafik) && !grafikJs, `${ad}/${yon}: Charts.css yalnızca Charts.css grafiği varsa`);
    assert.equal(/chart\.umd\.min\.js/.test(html), grafikJs, `${ad}/${yon}: Chart.js yalnızca Chart.js grafiği varsa`);
    for (const p of Object.values(sf.picks)) if (byId[p.id]?.kutuphane) assert.ok(html.includes(byId[p.id].kutuphane), "kaynak yorumu");
    n++;
  }
}
console.log(`sayfa: ${n} örnek × yön birleşimi kuruldu (${yedek} sayfada bir bölüm sıradaki adaya geçti)`);
