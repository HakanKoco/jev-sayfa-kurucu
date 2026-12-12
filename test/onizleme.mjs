// Görsel denetim: örnek içeriklerle üç aday sayfayı kurar ve tam sayfa ekran görüntüsü alır.
// Ağ yoksa Google Fonts istekleri aynı yazı tiplerinin @fontsource paketlerine, Unsplash görselleri yerel bir fotoğrafa yönlendirilir.
// Kullanım: node test/onizleme.mjs [örnek adı ...]   → test/out/onizleme/<örnek>-<yön>.png
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { DOMParser } from "linkedom";
import { validateContent } from "../public/shared/content.js";
import { buildState, ucYon, bolumSorulari, sayfaKur, elestirmenSorusu, elestirmenOku, hazirla, listeler, yonSorusu } from "../public/shared/secim.js";
import { buildPage } from "../public/shared/render.js";
import { PRESETS } from "../public/shared/presets.js";
import { jevAnswer } from "./mocks.mjs";
import { yonlendir } from "./yonlendir.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "test/out/onizleme");
fs.mkdirSync(out, { recursive: true });
// Not: bu modül global fetch'i yerel dosya okuyucuyla değiştirir; başka testlerden içe aktarılmamalı (yonlendir.mjs kullanılmalı).
globalThis.DOMParser = DOMParser;
globalThis.fetch = async (url) => {
  const p = path.join(root, "public", new URL(url).pathname);
  return fs.existsSync(p) ? { ok: true, text: async () => fs.readFileSync(p, "utf8") } : { ok: false, status: 404, text: async () => "" };
};
const css = { tailwind: fs.readFileSync(path.join(root, "public/bilesen/bilesenler.css"), "utf8"), charts: fs.readFileSync(path.join(root, "public/bilesen/charts/charts.min.css"), "utf8") };

// sahte Jev: cevap biçimini taklit eder (gerçek Jev'in kararı değildir)
const jev = (state, questions) => {
  const a = jevAnswer({ state, questions }).answers;
  return Object.fromEntries(Object.entries(a).map(([k, v]) => [k, { type: "choice", value: v.choice, confidence: v.confidence, probabilities: v.probabilities }]));
};

export async function kur(icerik, { yonler: zorla } = {}) {
  const content = validateContent(icerik);
  const state = buildState(content);
  const { s, secs } = hazirla(content);
  const yon = zorla ? { yonler: zorla } : ucYon(jev(state, yonSorusu()).yon, content);
  const L = listeler(content, s, secs, yon.yonler);
  const cev = jev(state, bolumSorulari(content, yon.yonler, L));
  const sayfalar = yon.yonler.map((y, i) => sayfaKur(i, y, content, s, L, cev));
  const el = elestirmenOku(jev(state, elestirmenSorusu(sayfalar)).elestirmen, sayfalar);
  const html = [];
  for (const sf of sayfalar) html.push(await buildPage("http://yerel", content, sf, css));
  return { content, sayfalar, elestirmen: el, html };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
  const adlar = process.argv.slice(2).filter((a) => PRESETS[a]);
  const zorla = process.argv.find((a) => a.startsWith("--yon="))?.slice(6).split(",");
  const browser = await chromium.launch();
  for (const ad of adlar.length ? adlar : Object.keys(PRESETS)) {
    const r = await kur(PRESETS[ad].icerik, { yonler: zorla });
    console.log(`\n${ad}: eleştirmen → ${r.sayfalar[r.elestirmen.secim].yon} (${r.elestirmen.kaynak})`);
    for (const [i, sf] of r.sayfalar.entries()) {
      const { html, sorunlar } = r.html[i];
      const file = path.join(out, `${ad}-${sf.yon}`);
      fs.writeFileSync(`${file}.html`, html);
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await yonlendir(page);
      await page.setContent(html.replace(/(src|href)="\//g, '$1="http://yerel/'), { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${file}.png`, fullPage: true });
      const tasma = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await page.close();
      console.log(`  ${sf.yon}: özgünlük ${sf.ozgunluk.puan}, ${Object.entries(sf.picks).map(([k, p]) => `${k}=${p.id.replace(/-(giris|ust|alt|ozellikler|cagri|sss|fiyatlar|rakamlar|adimlar|yorumlar|ekip|galeri)-/, ":")}`).join(" ")}${Object.keys(sorunlar).length ? ` SORUN: ${JSON.stringify(sorunlar)}` : ""}${tasma > 1 ? ` TAŞMA ${tasma}px` : ""}`);
    }
  }
  await browser.close();
}
