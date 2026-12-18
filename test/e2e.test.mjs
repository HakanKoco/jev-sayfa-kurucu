// Uçtan uca (tarayıcıda): form → /api/compose (sahte Jev) → bileşenler → önizleme, elle değiştirme, indirme.
// Ekran görüntüleri: docs/ekran/ (README için) ve test/out/ (oluşturulan sayfaların tamamı).
// Çalıştırma: npm run test:e2e   (Playwright gerekir; yolu PW_PATH ile verilebilir)
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { startJev } from "./mocks.mjs";
import { startDevServer } from "../dev-server.mjs";
import { yonlendir } from "./yonlendir.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "docs/ekran");
const tmp = path.join(root, "test/out");
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(tmp, { recursive: true });
Object.assign(process.env, { JEV_URL: "http://127.0.0.1:8797/v1/systemone", JEV_API_KEY: "test-jev", JEV_MODEL: "mock-jev", GEMINI_API_KEY: "" });
// Ağ yok: Google Fonts istekleri @fontsource paketlerine, görseller yerel fotoğrafa yönlendirilir (test/onizleme.mjs)
const jev = await startJev(8797);
const web = await startDevServer(3017);
const B = "http://127.0.0.1:3017";

const LEFTOVER = /Northwind|Lorem|ipsum|Get Started|Learn More|Login|Register|Opening hours|Back to top|Toggle menu|Choose plan|Monthly|Start project/i;
const offline = (pg) => yonlendir(pg);
const browser = await chromium.launch();
const errors = [];
// Bir eylemden sonra önizlemenin yeniden yüklenmesini bekler (uygulama her yüklemede body[data-onizleme] sayacını artırır).
const count = (p) => p.evaluate(() => Number(document.body.dataset.onizleme || 0));
async function rebuilt(p, action) {
  const n0 = await count(p);
  await action();
  await p.waitForFunction((n) => Number(document.body.dataset.onizleme || 0) > n && !document.querySelector("#build").disabled, n0, { timeout: 15000 });
}
const frameText = (p) => p.evaluate(() => document.querySelector("#frame").contentDocument.body.innerText);

try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await offline(p);
  await rebuilt(p, () => p.goto(`${B}/gelismis`));

  for (const preset of ["kafe", "fatura", "kamp", "guven"]) {
    if ((await p.inputValue("#preset")) !== preset) await rebuilt(p, () => p.selectOption("#preset", preset));
    const html = await p.evaluate(() => document.querySelector("#frame").srcdoc);
    const text = await frameText(p);
    assert.doesNotMatch(text, LEFTOVER, `${preset}: bileşen örnek metni kaldı: ${text.match(LEFTOVER)?.[0]}`);
    const marka = { guven: "Güven Katmanı", kamp: "Yayla Kamp", fatura: "Defterim", kafe: "Köşe Kahve" }[preset];
    assert.match(text, new RegExp(marka));
    assert.equal(await p.inputValue('#form input[required]'), marka, `${preset}: form doldu`);
    const secs = await p.$$eval("#picks .cat > li", (l) => l.map((x) => x.dataset.sec));
    assert.ok(secs.length >= 7, `${preset}: ${secs.length} bölüm`);
    assert.equal(await p.locator("#picks .aday").count(), 3, `${preset}: üç aday sayfa`);
    assert.doesNotMatch(await p.textContent("#picks"), /cevap veremedi|cevap vermediği/, `${preset}: sahte Jev cevap vermeli`);
    assert.equal(await p.locator("#picks .aday .rozet").count(), 1, `${preset}: Jev'in önerisi işaretli`);
    assert.doesNotMatch(await p.textContent("#picks"), /\bnull\b|undefined|NaN/);
    assert.doesNotMatch(await p.evaluate(() => document.querySelector("#form").innerText), /\bnull\b|undefined|NaN/, `${preset}: formda boş değer yazısı`);
    if (preset === "fatura" || preset === "kafe") assert.match(html, /class="charts-css|data-grafik=/, `${preset}: grafik (Charts.css ya da Chart.js)`);
    assert.match(html, /<body data-yon="(editoryal|zanaat|teknik|oyunbaz|sakin|afis|dogal|kurumsal)">/);
    // Oluşturulan sayfa: tamamının ekran görüntüsü ve taşma kontrolü (ayrı sekmede, gerçek genişlikte)
    const g = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await offline(g);
    await g.setContent(html.replaceAll('src="/', `src="${B}/`), { waitUntil: "load" });
    await g.screenshot({ path: path.join(tmp, `sayfa-${preset}.png`), fullPage: true });
    const ov = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(ov <= 1, `${preset}: masaüstünde ${ov}px yatay taşma`);
    await g.setViewportSize({ width: 390, height: 844 });
    const ovm = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(ovm <= 1, `${preset}: mobilde ${ovm}px yatay taşma`);
    await g.screenshot({ path: path.join(tmp, `sayfa-${preset}-mobil.png`), fullPage: true });
    await g.close();
    console.log(`  ✓ ${preset}: ${secs.length} bölüm`);
  }

  // Boş sayfa: seçince hemen kurmaya çalışıp hata göstermemeli
  await p.selectOption("#preset", "bos");
  await p.waitForTimeout(300);
  assert.equal((await p.textContent("#formErr")).trim(), "", "boş sayfada hemen hata çıkmamalı");
  assert.equal(await p.inputValue("#form input[required]"), "");
  // Grafikte sayı olmayan değer anlaşılır bir hata vermeli
  await p.getByLabel("Site adı").fill("Pati Bakımevi");
  await p.getByLabel("Ana başlık").fill("Sen tatildeyken o da tatilde");
  await p.locator('details[data-sec="grafik"] > summary').click();
  await p.locator('details[data-sec="grafik"] .include input').check();
  const gItems = p.locator('details[data-sec="grafik"] .item');
  await gItems.nth(0).getByLabel("Değer 1: Etiket").fill("Kediler");
  await gItems.nth(0).getByLabel("Değer 1: Değer").fill("146");
  await gItems.nth(1).getByLabel("Değer 2: Etiket").fill("Tavşanlar");
  await gItems.nth(1).getByLabel("Değer 2: Değer").fill("yüz");
  await p.click("#build");
  await p.waitForSelector("#formErr .notice");
  assert.match(await p.textContent("#formErr"), /"Tavşanlar" için değer sayı olmalı/);
  await gItems.nth(1).getByLabel("Değer 2: Değer").fill("100");
  await rebuilt(p, () => p.click("#build"));
  assert.match(await frameText(p), /Pati Bakımevi/);
  console.log("  ✓ boş sayfadan başlama ve grafik değer hatası");
  await p.click("#t-icerik");

  // Formdan düzenleme: başlığı değiştir, yeni özellik ekle, sayfayı kur → önizlemede görünür
  await rebuilt(p, () => p.selectOption("#preset", "kafe"));
  const baslik = p.getByLabel("Ana başlık");
  await baslik.fill("Mahallenin en sakin kahvecisi");
  assert.match(await p.textContent("#dirty"), /yansımadı/);
  assert.equal(await p.inputValue("#preset"), "kendi");
  await p.locator('details[data-sec="ozellikler"] > summary').click();
  await p.getByRole("button", { name: "Özellik ekle" }).click();
  const yeni = p.locator('details[data-sec="ozellikler"] .item').last();
  await yeni.getByLabel("Başlık").fill("Sessiz saatler");
  await yeni.getByLabel("Açıklama").fill("Sabah 10'a kadar müzik yok, telefon görüşmeleri dışarıda.");
  await rebuilt(p, () => p.click("#build"));
  const t2 = await frameText(p);
  assert.match(t2, /Mahallenin en sakin kahvecisi/);
  assert.match(t2, /Sessiz saatler/);
  assert.equal(await p.getAttribute("#t-secim", "aria-selected"), "true", "kurunca aday sayfalar sekmesi açılır");
  assert.equal(await p.textContent("#dirty"), "");
  console.log("  ✓ formdan düzenleme");

  // Bölümü kaldırma
  await p.click("#t-icerik");
  await p.locator('details[data-sec="sss"] > summary').click();
  await p.locator('details[data-sec="sss"] .include input').uncheck();
  await rebuilt(p, () => p.click("#build"));
  assert.equal(await p.evaluate(() => Boolean(document.querySelector("#frame").contentDocument.getElementById("sss"))), false);
  console.log("  ✓ bölüm kaldırma");

  // Marka rengi: kutu işaretsizken rengi yön belirler, işaretlenince formdaki renk kullanılır
  const markaRengi = () => p.evaluate(() => getComputedStyle(document.querySelector("#frame").contentDocument.body).getPropertyValue("--y-marka").trim());
  const formRengi = await p.evaluate(() => document.querySelector('input[type="color"]')?.value);
  assert.notEqual(await markaRengi(), formRengi, "kutu işaretsizken formdaki renk kullanılmamalı");
  await p.click("#t-icerik");
  await rebuilt(p, async () => { await p.getByLabel("Kendi marka rengimi kullan").check(); await p.click("#build"); });
  assert.equal(await markaRengi(), formRengi, "kutu işaretliyken formdaki renk kullanılmalı");
  await p.click("#t-icerik"); // kurunca aday sayfalar sekmesine geçilir
  await rebuilt(p, async () => { await p.getByLabel("Kendi marka rengimi kullan").uncheck(); await p.click("#build"); });
  await p.click("#t-secim");
  console.log("  ✓ marka rengi kutusu");

  // Aday sayfalar arasında geçiş ve tasarım yönünü elle değiştirme
  const yonOf = () => p.evaluate(() => document.querySelector("#frame").contentDocument.body.dataset.yon);
  const y0 = await yonOf();
  const diger = p.locator('#picks .aday[aria-checked="false"]').first();
  await rebuilt(p, () => diger.click());
  assert.notEqual(await yonOf(), y0, "başka aday sayfa başka yönde");
  const hedefYon = (await p.$$eval("#yonSec option", (o) => o.map((x) => x.value))).find((v) => v !== y0);
  await rebuilt(p, () => p.selectOption("#yonSec", hedefYon));
  assert.equal(await yonOf(), hedefYon);
  assert.match(await p.textContent("#who"), /yönü sen değiştirdin/);
  assert.match(await p.textContent('#picks .aday[aria-checked="true"]'), /yönü sen değiştirdin/);
  assert.match(await p.textContent("#picks"), /Yön değişince kurala göre|Tek uygun aday/);
  console.log("  ✓ aday sayfa ve tasarım yönü değiştirme");

  // Elle değiştirme: grafik bölümünde seçili olmayan bir adaya tıkla
  const other = p.locator('#picks li[data-sec="grafik"] .cand[aria-checked="false"]').first();
  const name = (await other.locator(".nm").innerText()).split("\n")[0];
  await rebuilt(p, () => other.click());
  assert.match(await p.textContent('#picks li[data-sec="grafik"] .how'), /Sen seçtin/);
  assert.equal((await p.locator('#picks li[data-sec="grafik"] .cand[aria-checked="true"] .nm').innerText()).split("\n")[0], name);
  console.log("  ✓ elle bileşen değiştirme");

  // Hata: başlık boş
  await p.click("#t-icerik");
  await baslik.fill("");
  await p.click("#build");
  await p.waitForSelector("#formErr .notice");
  assert.match(await p.textContent("#formErr"), /ana başlık/);
  await baslik.fill("Mahallenin kahvesi");
  console.log("  ✓ hata mesajı");

  // İndirme: tek dosya, CSS gömülü, görsel adresleri mutlak
  await rebuilt(p, () => p.click("#build"));
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#download")]);
  assert.equal(dl.suggestedFilename(), "kose-kahve-ana-sayfa.html");
  const file = fs.readFileSync(await dl.path(), "utf8");
  assert.match(file, /<style>/);
  assert.match(file, /\(MIT\)/);
  assert.match(file, /--y-font-baslik/, "tasarım yönü CSS'i gömülü");
  assert.ok(file.length < 140_000, `kullanılmayan CSS atılmalı (${file.length} bayt)`);
  assert.doesNotMatch(file, /src="\/(?!\/)/);
  console.log("  ✓ HTML indirme");

  // Kurucunun ekran görüntüleri ve mobil yerleşimi
  await p.click("#t-icerik");
  await rebuilt(p, () => p.selectOption("#preset", "kafe"));
  await p.click("#t-secim");
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, "kurucu-secimler.png") });
  await p.locator("#frameBox").screenshot({ path: path.join(out, "ornek-sayfa.png") });
  await p.click("#t-icerik");
  await p.screenshot({ path: path.join(out, "kurucu-form.png") });
  await p.setViewportSize({ width: 390, height: 844 });
  for (const tab of ["icerik", "secim", "onizleme"]) {
    await p.click(`#t-${tab}`);
    await p.waitForTimeout(150);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(ov <= 1, `kurucu mobilde (${tab}) ${ov}px taşıyor`);
    await p.screenshot({ path: path.join(tmp, `kurucu-mobil-${tab}.png`) });
  }
  console.log("  ✓ kurucu mobil yerleşim");

  // Nasıl çalışır sayfası
  const n = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await offline(n);
  await n.goto(`${B}/nasil-calisir`);
  await n.waitForSelector("#havuz table");
  assert.equal(await n.locator("#havuz tbody tr").count(), 12);
  assert.match(await n.textContent("#havuz"), /Toplam \d{3} bileşen/);
  assert.equal(await n.locator("#yonler dt").count(), 8);
  const ovn = await n.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(ovn <= 1, `nasıl çalışır mobilde ${ovn}px taşıyor`);
  await n.close();
  console.log("  ✓ nasıl çalışır sayfası");

  assert.deepEqual(errors, []);
  console.log("\ne2e: geçti");
} finally {
  await browser.close();
  web.close();
  jev.close();
}
