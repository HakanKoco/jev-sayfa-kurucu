// Bileşen doldurma: her örnek içerik × o bölüm için uygun her aday tek tek doldurulur (tarayıcısız, linkedom ile).
// Bileşenlerin İngilizce örnek metinleri kalmamalı, içerikteki metinler sayfada görünmeli.
import assert from "node:assert/strict";
import fs from "node:fs";
import { DOMParser } from "linkedom";
import { validateContent } from "../public/shared/content.js";
import { eligibility } from "../public/shared/secim.js";
import { renderSection, buildPage } from "../public/shared/render.js";
import { PRESETS } from "../public/shared/presets.js";

globalThis.DOMParser = DOMParser;
globalThis.fetch = async (url) => {
  const p = new URL(`../public${new URL(url).pathname}`, import.meta.url);
  return fs.existsSync(p) ? { ok: true, text: async () => fs.readFileSync(p, "utf8") } : { ok: false, status: 404, text: async () => "" };
};
const BASE = "http://test";

// Bileşenlerden kalabilecek örnek metinler (HyperUI, Meraki UI)
const LEFTOVER = /Northwind|Lorem|ipsum|Get Started|Learn More|Login|Register|Opening hours|Back to top|What's included|Toggle menu|Teams onboarded|Choose plan|Monthly|Yearly|Saas|Start project|Brand|Meraki|Exterprise|Intro\b|Base\b|Popular\b|Dolor|Sign up|Contact us|Read more|Subscribe/i;
const textOf = (html) => new DOMParser().parseFromString(`<html><body>${html}</body></html>`, "text/html").body.textContent.replace(/\s+/g, " ");

let n = 0;
for (const [key, { icerik }] of Object.entries(PRESETS)) {
  const content = validateContent(icerik);
  const elig = eligibility(content);
  for (const [sec, { adaylar }] of Object.entries(elig)) {
    for (const c of adaylar) {
      const html = await renderSection(BASE, sec, c.id, content);
      const text = textOf(html);
      const hit = text.match(LEFTOVER);
      assert.ok(!hit, `${key}/${c.id}: örnek metin kaldı: "${hit?.[0]}" … ${text.slice(Math.max(0, hit?.index - 60), hit?.index + 60)}`);
      assert.match(html, new RegExp(`^<!-- ${sec}: ${c.kutuphane.replace(".", "\\.")}`), `${c.id}: kaynak yorumu`);
      assert.doesNotMatch(html, /<script|\son\w+=|javascript:/i, `${c.id}: betik ya da olay özniteliği kalmamalı`);
      assert.doesNotMatch(html, /\bw-screen\b/, `${c.id}: w-screen (100vw) kaydırma çubuklu tarayıcıda yatay taşırır`);
      // İçerikteki her başlık sayfada olmalı
      const must = {
        giris: [content.giris.baslik],
        ozellikler: content.ozellikler?.liste.map((x) => x.baslik),
        fiyatlar: content.fiyatlar?.liste.flatMap((x) => [x.ad, x.fiyat]),
        sss: content.sss?.liste.map((x) => x.soru),
        grafik: content.grafik?.veriler.map((x) => x.etiket),
        adimlar: content.adimlar?.liste.map((x) => x.baslik),
        rakamlar: content.rakamlar?.liste.map((x) => x.etiket),
        cagri: [content.cagri?.baslik],
        ust: [content.marka],
      }[sec] || [];
      const squash = (x) => x.replace(/\s+/g, "");
      for (const m of must.filter(Boolean)) assert.ok(squash(text).includes(squash(m)), `${key}/${c.id}: "${m}" sayfada yok`);
      if (sec === "fiyatlar") {
        const n1 = content.fiyatlar.liste.length;
        const tiers = (html.match(/<a [^>]*class="[^"]*"[^>]*>/g) || []).length;
        assert.ok(tiers >= n1, `${c.id}: ${n1} paketin düğmesi olmalı`);
      }
      if (["giris_gorsel", "giris_arka", "cagri_gorsel", "cagri_kart"].includes(c.id) || (c.id === "giris_cizim" && content.giris.gorsel)) {
        const src = (sec === "giris" ? content.giris.gorsel : content.cagri.gorsel).split("?")[0];
        assert.ok(html.includes(src), `${c.id}: görsel sayfada yok`);
      }
      n++;
    }
  }
  // Grafik: değerler oranlanır, tablo erişilebilir
  if (content.grafik) {
    for (const id of ["grafik_sutun", "grafik_cubuk", "grafik_alan"]) {
      const html = await renderSection(BASE, "grafik", id, content);
      assert.match(html, /<table [^>]*class="charts-css/);
      assert.match(html, /<caption class="sr-only">/);
      assert.match(html, /scope="row"/);
      assert.match(html, id === "grafik_alan" ? /--end:\s*1(\.0+)?\b/ : /--size:\s*1(\.0+)?\b/, `${id}: en büyük değer tam boy olmalı`);
    }
  }
}

// Sayfanın tamamı
const content = validateContent(PRESETS.fatura.icerik);
const picks = Object.fromEntries(Object.entries(eligibility(content)).map(([s, e]) => [s, { id: e.adaylar[0].id }]));
const page = await buildPage(BASE, content, picks, { tailwind: "/*tw*/", charts: "/*charts*/" });
assert.match(page, /<html lang="tr"/);
assert.match(page, /HyperUI \(MIT/);
assert.match(page, /\/\*charts\*\//, "grafik varsa Charts.css gömülür");
assert.match(page, /--color-blue-600/, "Meraki için mavi ölçek de marka rengine bağlanır");
const noChart = await buildPage(BASE, content, { ...picks, grafik: undefined }, { tailwind: "", charts: "/*charts*/" });
assert.doesNotMatch(noChart, /\/\*charts\*\//, "grafik yoksa Charts.css eklenmez");
for (const s of ["ust", "giris", "ozellikler", "rakamlar", "grafik", "fiyatlar", "sss", "cagri", "alt"]) assert.match(page, new RegExp(`<div id="${s}">`));

console.log(`doldurma: ${n} bileşen × içerik birleşimi ve sayfa testi geçti`);
