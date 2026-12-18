// Tuvalin tarayıcı testi: yazılan niyet sayfaya dönüşür; nasıl anlaşıldığı (kelime / Jev / varsayılan) ve seçilen
// parçanın gerekçesi görünür; havuz panelinde seçilen işaretli, adaylar olasılıkla; elle seçim, geri alma, indirme.
// Sahte Jev ile, ağsız çalışır.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { startJev } from "./mocks.mjs";
import { startDevServer } from "../dev-server.mjs";
import { yonlendir } from "./yonlendir.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "docs/ekran");
fs.mkdirSync(out, { recursive: true });
Object.assign(process.env, { JEV_URL: "http://127.0.0.1:8797/v1/systemone", JEV_API_KEY: "test-jev", JEV_MODEL: "mock-jev", GEMINI_API_KEY: "" });
const jev = await startJev(8797);
const web = await startDevServer(3018);
const B = "http://127.0.0.1:3018";
const browser = await chromium.launch();
const errors = [];
const sayac = (p) => p.evaluate(() => Number(document.body.dataset.onizleme || 0));
async function yaz(p, metin) {
  const n0 = await sayac(p);
  await p.fill("#komut", metin);
  await p.keyboard.press("Enter");
  await p.waitForFunction((n) => Number(document.body.dataset.onizleme || 0) > n && !document.getElementById("uygula").disabled, n0, { timeout: 20000 });
}
const cerceve = (p) => p.frameLocator("#frame");
const bloklar = (p) => p.evaluate(() => [...document.querySelector("#frame").contentDocument.querySelectorAll("body > [data-zemin][id]")].map((e) => e.id));
const kayit = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("jev-tuval-v1")));
try {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 920 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await yonlendir(p);
  await p.goto(`${B}/tuval`);
  assert.match(await p.textContent("#bosTuval"), /Tuval boş/);
  await p.fill("#sMarka", "Moda Kahve");
  await p.fill("#sIs", "Kadıköy'de kahve dükkânı");
  await p.locator("#sIs").blur();

  // 1. Birden çok blok tek cümlede
  jev.requests = [];
  await yaz(p, "bir menü, bir giriş ve bir grafik ekle");
  const b1 = await bloklar(p);
  assert.equal(b1.length, 3, `üç blok: ${b1}`);
  const k1 = await kayit(p);
  assert.deepEqual(k1.durum.bloklar.map((b) => b.bolum), ["ust", "giris", "grafik"]);
  assert.ok(k1.durum.bloklar.every((b) => b.id), "her bloğa parça seçildi");
  assert.equal(jev.requests.length, 1, "kelimelerle anlaşıldı: yalnızca parça seçimi için Jev'e soruldu");
  assert.ok(Object.keys(jev.requests[0].questions).every((k) => k.startsWith("p_")));
  const defter = await p.textContent("#gecmis");
  assert.match(defter, /Eklendi: Üst menü/);
  assert.match(defter, /Eylem: Ekle ← “ekle”/);
  assert.match(defter, /Tür: Grafik ← “grafik”/);
  assert.ok(await p.locator(".islem .oran").count() >= 2, "Jev olasılıkları görünür");
  // grafik Chart.js ile çizildi
  await p.waitForFunction(() => { const d = document.querySelector("#frame").contentDocument; const c = d.querySelector("canvas[data-grafik]"); return d.querySelector("table.charts-css") || (c && d.defaultView.Chart?.getChart(c)); }, null, { timeout: 10000 });
  console.log("  ✓ üç blok tek cümleyle; kelimeler ve Jev'in seçimi görünür");

  // 2. Yer ve tırnaklı metin: buton girişin altına, yazısı aynen
  await yaz(p, "girişin altına “Hemen ara” yazan bir buton ekle");
  const k2 = await kayit(p);
  const sira = k2.durum.bloklar.map((b) => b.bolum);
  assert.equal(sira[sira.indexOf("giris") + 1], "butonlar", `buton girişin altında: ${sira}`);
  assert.match(await cerceve(p).locator(`[id="${k2.durum.bloklar.find((b) => b.bolum === "butonlar").anahtar}"]`).innerText(), /Hemen ara/);
  assert.match(await p.locator("#gecmis > li").last().textContent(), /Yer: Giriş: “.*” bloğunun altına ← “girişin altına”/);
  console.log("  ✓ yer ve tırnaklı metin");

  // 3. Veriyle grafik: pay dağılımı → halka; havuz panelinde seçilen işaretli, adaylar olasılıkla, elenenler nedenleriyle
  await yaz(p, "kahve %40, çay %35, tatlı %25 olan bir halka grafik ekle");
  const k3 = await kayit(p);
  const g2 = k3.durum.bloklar.filter((b) => b.bolum === "grafik").at(-1);
  assert.deepEqual(g2.icerik.veriler.map((v) => v.deger), [40, 35, 25]);
  assert.equal(k3.durum.bloklar.find((b) => b.anahtar === g2.anahtar).id.includes("grafik-3"), true, `halka seçildi: ${g2.id}`);
  assert.equal(await p.inputValue("#hpKategori"), "grafik");
  await p.waitForSelector(".hp-kart.secili");
  assert.equal(await p.locator(".hp-kart.secili").getAttribute("data-id"), g2.id);
  assert.match(await p.textContent("#neden"), /“halka” dediğin için yalnızca halka grafikleri/);
  assert.match(await p.textContent("#neden"), /Değerlerin toplamı 100/);
  assert.ok(await p.locator(".hp-kart.elenen").count() > 3, "elenenler görünür");
  await p.screenshot({ path: path.join(out, "tuval.png") });
  console.log("  ✓ veriyle halka grafik; havuzda seçilen ve gerekçe");

  // 4. Grafik türünü değiştir: örnek değil kullanıcının verisi; pay verisinde çizgi aday olmaz
  await yaz(p, "ilk grafiği pasta yap");
  const k4 = await kayit(p);
  assert.match(k4.durum.bloklar.find((b) => b.bolum === "grafik").id, /grafik-3p/);
  console.log("  ✓ grafik türü değişir");

  // 5. Belirsiz istek: kelime yok → Jev seçer (tür olasılığıyla)
  jev.requests = [];
  await yaz(p, "ziyaretçiler bize kolayca ulaşabilsin");
  assert.ok(jev.requests[0].questions.tur_0, "tür Jev'e soruldu");
  assert.match(await p.locator("#gecmis > li").last().textContent(), /Tür: .* ← Jev %\d+/);
  console.log("  ✓ belirsiz istekte Jev tür seçer");

  // 6. Yazı ve veri değiştirme, taşıma, silme
  await yaz(p, "başlığı “Her sabah taze kahve” yap");
  assert.match(await cerceve(p).locator("body").innerText(), /Her sabah taze kahve/);
  await yaz(p, "grafiğin verisi: Ocak 120, Şubat 150, Mart 170, Nisan 160");
  const k6 = await kayit(p);
  assert.deepEqual(k6.durum.bloklar.filter((b) => b.bolum === "grafik").at(-1).icerik.veriler.map((v) => v.deger), [120, 150, 170, 160]);
  await yaz(p, "butonu sil");
  assert.ok(!(await kayit(p)).durum.bloklar.some((b) => b.bolum === "butonlar"));
  await yaz(p, "en alta bir alt bilgi koy");
  await yaz(p, "grafiği en üste taşı");
  const k7 = await kayit(p);
  assert.equal(k7.durum.bloklar[0].bolum, "ust", "menü başta kalır");
  assert.equal(k7.durum.bloklar[1].bolum, "grafik", "grafik menünün hemen altında");
  assert.equal(k7.durum.bloklar.at(-1).bolum, "alt", "alt bilgi sonda");
  console.log("  ✓ yazı, veri, silme, taşıma");

  // 7. Elle seçim: havuzdan "Bunu kullan"
  await p.locator(".islem .secim-satir button").first().click();
  const secili = (await kayit(p)).secili;
  const once = (await kayit(p)).durum.bloklar.find((b) => b.anahtar === secili).id;
  const kullan = p.locator(".hp-kart .kullan").first();
  const yeniId = await kullan.evaluate((b) => b.closest(".hp-kart").dataset.id);
  const n0 = await sayac(p);
  await kullan.click();
  await p.waitForFunction((n) => Number(document.body.dataset.onizleme || 0) > n, n0);
  const sonra = (await kayit(p)).durum.bloklar.find((b) => b.anahtar === secili).id;
  assert.notEqual(sonra, once);
  assert.equal(sonra, yeniId);
  assert.match(await p.textContent("#neden"), /sen seçtin/);
  console.log("  ✓ havuzdan elle seçim");

  // 8. Geri al
  const n1 = await sayac(p);
  await p.click("#geriAl");
  await p.waitForFunction((n) => Number(document.body.dataset.onizleme || 0) > n, n1);
  assert.equal((await kayit(p)).durum.bloklar.find((b) => b.anahtar === secili).id, once);
  console.log("  ✓ geri al");

  // 9. İndirme: Chart.js CDN'den, düzenleme izi yok
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#indir")]);
  assert.equal(dl.suggestedFilename(), "moda-kahve-ana-sayfa.html");
  const file = fs.readFileSync(await dl.path(), "utf8");
  assert.match(file, /cdn\.jsdelivr\.net\/npm\/chart\.js@4\.6\.3/);
  assert.match(file, /Her sabah taze kahve/);
  assert.doesNotMatch(file, /tvSecim|data-alan/);
  assert.ok(file.length < 160_000, `indirilen dosya küçük (${file.length})`);
  console.log("  ✓ indirme");

  // 10. Jev'e ulaşılamazsa kurallar ve uyarı
  jev.mode = "down";
  await yaz(p, "sık sorulanlar ekle");
  assert.match(await p.locator("#gecmis > li").last().textContent(), /kurallara göre|cevap veremedi/);
  assert.ok((await kayit(p)).durum.bloklar.some((b) => b.bolum === "sss"));
  jev.mode = "ok";
  console.log("  ✓ Jev yokken kurallar");

  // 11. Kaldığı yerden devam ve dar ekran
  await p.reload();
  await p.waitForFunction(() => Number(document.body.dataset.onizleme || 0) > 0);
  assert.ok((await bloklar(p)).length >= 5);
  const m = await ctx.newPage();
  await m.setViewportSize({ width: 390, height: 844 });
  await yonlendir(m);
  await m.goto(`${B}/tuval`);
  await m.waitForFunction(() => Number(document.body.dataset.onizleme || 0) > 0);
  const tasma = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(tasma <= 0, `mobilde yatay taşma: ${tasma}px`);
  assert.ok(await m.locator(".sahne").isVisible(), "mobilde önizleme görünür");
  assert.ok((await m.locator(".sahne").boundingBox()).height > 300);
  assert.doesNotMatch(await p.textContent("#neden"), /null|undefined/);
  await m.setViewportSize({ width: 950, height: 900 });
  assert.ok(await m.locator(".sahne").isVisible(), "orta genişlikte önizleme görünür");
  console.log("  ✓ kaldığı yerden devam, dar ekran");
  // yeni tuval: iki tıklamayla boşalır, site bilgisi kalır
  await p.click("#temizle");
  assert.match(await p.textContent("#temizle"), /Tekrar tıkla/);
  await p.click("#temizle");
  await p.waitForFunction(() => !document.getElementById("bosTuval").hidden);
  const bos = await kayit(p);
  assert.equal(bos.durum.bloklar.length, 0);
  assert.equal(bos.durum.marka, "Moda Kahve");
  console.log("  ✓ yeni tuval");
  assert.deepEqual(errors, [], "konsol hatası yok");
  console.log("tuval e2e: geçti");
} finally {
  await browser.close();
  web.close();
  jev.close();
}
