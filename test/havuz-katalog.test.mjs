// Bileşen havuzu sayfası: kataloğun her parçası örnek içerikle, sorun çıkarmadan kurulmalı.
// (Önizleme tarayıcıda aynı buildPage ile çizilir; burada linkedom ile sınanır.)
import assert from "node:assert/strict";
import fs from "node:fs";
import { DOMParser } from "linkedom";
import { validateContent } from "../public/shared/content.js";
import { YONLER } from "../public/shared/yonler.js";
import { HAVUZ } from "../public/shared/havuz.js";
import { EKLER } from "../public/shared/ekler.js";
import { GRAFIK_ADAY, tarif, uygun } from "../public/shared/secim.js";
import { contentStats } from "../public/shared/content.js";
import { DESENLER } from "../public/shared/desenler.js";
import { buildPage } from "../public/shared/render.js";
import { havuzOgeleri, KATEGORILER, ornekIcerik } from "../public/shared/havuz-katalog.js";
import { ORNEK_ICERIK, ORNEK_GRAFIKLER } from "../public/shared/ornek-icerik.js";

globalThis.DOMParser = DOMParser;
globalThis.fetch = async (url) => {
  const p = new URL(`../public${new URL(url).pathname}`, import.meta.url);
  return fs.existsSync(p) ? { ok: true, text: async () => fs.readFileSync(p, "utf8") } : { ok: false, status: 404, text: async () => "" };
};
const kisaKaynak = (k) => k;
const OGELER = havuzOgeleri({ HAVUZ, GRAFIK_ADAY, EKLER, DESENLER, tarif, kisaKaynak, YONLER });
const CSS = { tailwind: "/*tw*/", charts: "/*charts*/", cizim: "/*cizim*/" };

assert.equal(OGELER.length, HAVUZ.length + GRAFIK_ADAY.length + EKLER.length + Object.keys(DESENLER).length, "her parça katalogda");
assert.equal(new Set(OGELER.map((o) => o.id)).size, OGELER.length, "kimlikler benzersiz");
for (const o of OGELER) assert.ok(KATEGORILER.some((k) => k.id === o.kategori), `${o.id}: bilinmeyen kategori ${o.kategori}`);
for (const k of KATEGORILER) assert.ok(OGELER.some((o) => o.kategori === k.id), `${k.id}: boş kategori`);

let n = 0;
const sorunlu = [];
for (const o of OGELER) {
  if (o.desen) continue;
  const icerik = validateContent(ornekIcerik(o, ORNEK_ICERIK, ORNEK_GRAFIKLER));
  const u = uygun(o.c, o.bolum, icerik, contentStats(icerik));
  assert.equal(u, true, `${o.id}: örnek içerik bileşene uymuyor (${u})`);
  const { html, sorunlar } = await buildPage("http://test", icerik, { yon: "editoryal", bloklar: [{ anahtar: o.bolum, bolum: o.bolum, id: o.id, zemin: "a" }] }, CSS, {});
  if (Object.keys(sorunlar).length) sorunlu.push(`${o.id}: ${JSON.stringify(sorunlar)}`);
  assert.ok(!/⟦/.test(html), `${o.id}: doldurulmamış yuva`);
  if (o.c.grafik) assert.match(html, /data-grafik=/, `${o.id}: grafik verisi yok`);
  n++;
}
assert.deepEqual(sorunlu, [], "örnek içerikle sorunsuz kurulmalı");
console.log(`havuz kataloğu: ${OGELER.length} parça (${n} önizleme kuruldu, ${Object.keys(DESENLER).length} desen)`);
