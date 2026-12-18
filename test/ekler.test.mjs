// Ek bileşenler (HyperUI): her grafik kartı ve her yeni blok, her tasarım yönünde doldurulur.
// Doldurulmamış yuva, kütüphaneden kalan örnek metin olmamalı; grafik verisi tuvale ve ekran okuyucu tablosuna yazılmalı.
import assert from "node:assert/strict";
import fs from "node:fs";
import { DOMParser } from "linkedom";
import { validateContent, EK_BOLUMLER } from "../public/shared/content.js";
import { YON_ADLARI } from "../public/shared/yonler.js";
import { EKLER } from "../public/shared/ekler.js";
import { havuzu, uygun, puan, byId, tarif } from "../public/shared/secim.js";
import { contentStats } from "../public/shared/content.js";
import { buildPage } from "../public/shared/render.js";
import { DESENLER, desenUrl } from "../public/shared/desenler.js";

globalThis.DOMParser = DOMParser;
globalThis.fetch = async (url) => {
  const p = new URL(`../public${new URL(url).pathname}`, import.meta.url);
  return fs.existsSync(p) ? { ok: true, text: async () => fs.readFileSync(p, "utf8") } : { ok: false, status: 404, text: async () => "" };
};
const BASE = "http://test";
const CSS = { tailwind: "/*tw*/", charts: "/*charts*/", cizim: "/*cizim*/" };
const ARTIK = /Lorem|ipsum|Get started|Title goes here|Monthly revenue|Orders by status|Spring sale|Kickoff|Overview|Revenue|Laszlo|Shop the sale|Got it|Loading|⟦/i;
const metin = (html) => new DOMParser().parseFromString(html, "text/html").body.textContent.replace(/\s+/g, " ");

const temel = {
  marka: "Moda Kahve", giris: { baslik: "Mahallenin kahvesi" },
  grafik: { baslik: "Haftalık satış", metin: "Son altı haftada satılan fincan sayısı.", birim: "fincan", seriler: ["Bu yıl", "Geçen yıl"],
    veriler: [["Oca", 120, 100], ["Şub", 180, 130], ["Mar", 160, 150], ["Nis", 210, 170], ["May", 240, 190], ["Haz", 260, 200]].map(([etiket, deger, deger2]) => ({ etiket, deger, deger2 })) },
  butonlar: { birincil: { etiket: "Menüye bak", adres: "#menu" }, ikincil: { etiket: "Yol tarifi", adres: "#" } },
  ayirici: { baslik: "Menümüz" },
  baslikBlok: { baslik: "Bu haftanın çekirdeği", metin: "Etiyopya Yirgacheffe, açık kavrum.", birincil: { etiket: "Sipariş ver", adres: "#" } },
  duyuru: { metin: "Cumartesi atölyesi için yer kaldı.", baglanti: { etiket: "Yerini ayırt", adres: "#" } },
  ilerleme: { baslik: "Bağış hedefi", liste: [{ etiket: "Toplanan", deger: 68 }, { etiket: "Gönüllü", deger: 40 }] },
  zaman: { baslik: "Hikâyemiz", liste: [{ tarih: "2019", baslik: "İlk dükkân", metin: "Moda'da küçük bir köşe." }, { tarih: "2022", baslik: "Kavurma atölyesi", metin: "Kendi çekirdeğimizi kavurmaya başladık." }] },
};
const c = validateContent(temel);
const s = contentStats(c);
assert.equal(s.grafik.ikiSeri, true);

let n = 0;
// 1. her ek bileşen her yönde
for (const yon of YON_ADLARI) {
  const bloklar = EKLER.map((e, i) => ({ anahtar: `b${i}`, bolum: e.bolum, id: e.id }));
  const r = await buildPage(BASE, c, { yon, bloklar }, CSS);
  assert.deepEqual(r.sorunlar, {}, `${yon}: ${JSON.stringify(r.sorunlar)}`);
  const t = metin(r.html);
  assert.doesNotMatch(t, ARTIK, `${yon}: örnek metin kaldı: ${(t.match(ARTIK) || [])[0]}`);
  n++;
}
// 2. grafik kartları: veri tuvale ve tabloya yazılır, sayfaya Chart.js ve çizim betiği girer
const grafikler = EKLER.filter((e) => e.bolum === "grafik");
for (const e of grafikler) {
  const r = await buildPage(BASE, c, { yon: "teknik", bloklar: [{ anahtar: "g", bolum: "grafik", id: e.id }] }, CSS);
  const doc = new DOMParser().parseFromString(r.html, "text/html");
  const tuval = doc.querySelector("canvas[data-grafik]");
  assert.ok(tuval, e.id);
  const veri = JSON.parse(tuval.getAttribute("data-grafik"));
  assert.equal(veri.tur, e.grafik.tur);
  assert.deepEqual(veri.etiketler, ["Oca", "Şub", "Mar", "Nis", "May", "Haz"]);
  assert.equal(veri.seriler.length, e.grafik.seri, `${e.id}: seri sayısı`);
  assert.equal(veri.seriler[0].ad, "Bu yıl");
  assert.equal(doc.querySelectorAll("table tbody tr").length, 6, `${e.id}: ekran okuyucu tablosu`);
  assert.match(r.html, /chart\.umd\.min\.js/);
  assert.match(r.html, /\/\*cizim\*\//);
  assert.match(r.html, /Chart\.js/, "kaynak notunda Chart.js");
  if (e.grafik.kpi) assert.match(doc.body.textContent, /260 fincan/);
}
// grafik yoksa Chart.js de yok
const r0 = await buildPage(BASE, c, { yon: "teknik", bloklar: [{ anahtar: "b", bolum: "butonlar", id: "hyperui-butonlar-1" }] }, CSS);
assert.doesNotMatch(r0.html, /chart\.umd/);
n++;

// 3. uygunluk: iki seri isteyenler tek seride elenir; pay grafikleri pay gibi olmayan veride geride kalır
const tek = validateContent({ ...temel, grafik: { ...temel.grafik, veriler: temel.grafik.veriler.map(({ etiket, deger }) => ({ etiket, deger })) } });
const st = contentStats(tek);
const ikili = grafikler.filter((e) => e.grafik.seri === 2);
assert.ok(ikili.every((e) => uygun(e, "grafik", tek, st) !== true));
// tek serili zaman sırası: pay grafikleri ve radar elenir (tür verinin biçimine uymalı), diğer tek serililer uygun
for (const e of grafikler.filter((x) => x.grafik.seri === 1)) {
  const beklenen = !(e.grafik.pay || e.grafik.tur === "radar");
  assert.equal(uygun(e, "grafik", tek, st) === true, beklenen, `${e.id}: ${uygun(e, "grafik", tek, st)}`);
}
const pay = validateContent({ ...temel, grafik: { baslik: "Satış payı", birim: "%", veriler: [{ etiket: "Filtre", deger: 45 }, { etiket: "Espresso", deger: 35 }, { etiket: "Çay", deger: 20 }] } });
const sp = contentStats(pay);
assert.equal(sp.grafik.payGibi, true);
const enIyi = havuzu("grafik").filter((x) => uygun(x, "grafik", pay, sp) === true).sort((a, b) => puan(b, "grafik", "sakin", pay, sp) - puan(a, "grafik", "sakin", pay, sp))[0];
assert.ok(enIyi.grafik?.pay, `pay verisinde en iyi aday pasta/halka olmalı: ${enIyi.id}`);
assert.ok(havuzu("grafik").filter((x) => uygun(x, "grafik", pay, sp) === true).every((x) => !["line", "sparkline"].includes(x.grafik?.tur)), "pay verisinde çizgi aday olmaz");
const zamanEnIyi = havuzu("grafik").filter((x) => uygun(x, "grafik", tek, st) === true).sort((a, b) => puan(b, "grafik", "teknik", tek, st) - puan(a, "grafik", "teknik", tek, st))[0];
assert.ok(["line", "sparkline"].includes(zamanEnIyi.grafik?.tur), `zaman serisinde çizgi: ${zamanEnIyi.id}`);
// tarifler Jev'e farklı gitmeli
const tarifler = havuzu("grafik").map(tarif);
assert.equal(new Set(tarifler).size, tarifler.length, "grafik tarifleri birbirinden farklı");
for (const b of EK_BOLUMLER) assert.ok(havuzu(b).length >= 3, `${b} havuzu`);
n++;

// 4. desenler
assert.ok(Object.keys(DESENLER).length >= 16);
const d = desenUrl("leaf", "#2b44b8", 0.2);
assert.match(d, /%232b44b8/);
assert.match(d, /0\.2/);
const rd = await buildPage(BASE, c, { yon: "dogal", bloklar: [{ anahtar: "a", bolum: "ayirici", id: "hyperui-ayirici-1", desen: "leaf" }] }, CSS);
assert.match(rd.html, /data-desen="leaf"/);
assert.match(rd.html, /\[data-desen="leaf"\][^{]*\{background-image:url\(/, "desen CSS kuralı bir kez yazılır");
assert.equal(rd.html.split("data:image/svg+xml").length - 1, 1, "desen sayfada bir kez");
assert.match(rd.html, /Hero Patterns/);
n++;

console.log(`ek bileşenler: ${EKLER.length} bileşen × ${YON_ADLARI.length} yön kuruldu; ${grafikler.length} grafik kartı, ${n} kontrol geçti`);
