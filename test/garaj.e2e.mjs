// Garajın tarayıcı testi: ad + tek cümle → Jev sayfayı kendisi kurar (sektör, bölümler, yön, parçalar) → indirme →
// garajda düzeltme: yön ve parça seçimi canlı değişir → önizlemede yazı düzeltme → örnek metin uyarısı → indirme →
// Gelişmiş'e aktarma. Sahte Jev ile, ağsız çalışır.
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
const tmp = path.join(root, "test/out");
fs.mkdirSync(tmp, { recursive: true });
Object.assign(process.env, { JEV_URL: "http://127.0.0.1:8796/v1/systemone", JEV_API_KEY: "test-jev", JEV_MODEL: "mock-jev", GEMINI_API_KEY: "" });
const jev = await startJev(8796);
const web = await startDevServer(3016);
const B = "http://127.0.0.1:3016";
const browser = await chromium.launch();
const errors = [];
const sayac = (p) => p.evaluate(() => Number(document.body.dataset.onizleme || 0));
async function yenilendi(p, eylem) {
  const n0 = await sayac(p);
  await eylem();
  await p.waitForFunction((n) => Number(document.body.dataset.onizleme || 0) > n, n0, { timeout: 15000 });
}
const cerceve = (p) => p.frameLocator("#frame");
const yonu = async (p) => (await p.waitForFunction(() => document.querySelector("#frame").contentDocument?.body?.dataset.yon)).jsonValue();

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await yonlendir(p);
  await p.goto(B);

  // 1. Ad + tek cümle: eksik bırakınca anlaşılır uyarı
  await p.click("#bGir");
  assert.match(await p.textContent("#bHata"), /Sitenin adını yaz/);
  await p.fill("#bMarka", "Mavi Çizgi Futbol Okulu");
  await p.fill("#bCumle", "kısa");
  await p.click("#bGir");
  assert.match(await p.textContent("#bHata"), /bir cümleyle anlat/);
  const CUMLE = "Samsun'da 6–14 yaş çocuklara lisanslı antrenörlerle futbol eğitimi veren spor kulübüyüz.";
  await p.fill("#bCumle", CUMLE);
  await yenilendi(p, () => p.click("#bGir"));
  await cerceve(p).getByText(CUMLE).waitFor();
  assert.equal(jev.requests.length, 3, "karar soruları, grafik ve desen, parçalar için üç Jev isteği");
  assert.deepEqual(jev.requests[0].state, { marka: "Mavi Çizgi Futbol Okulu", is: CUMLE });
  console.log("  ✓ ad ve tek cümleyle Jev sayfayı kurar");

  // 2. Jev'in sayfası: kararlar ve olasılıklar; sayfa hiçbir seçim yapılmadan indirilebilir
  assert.match(await p.textContent(".adim h2"), /Jev sayfanı kurdu/);
  assert.match(await p.textContent("#ray"), /Jev'in sayfası/);
  const ozet = await p.textContent("#adim");
  assert.match(ozet, /Spor kulübü, salon ya da okul/, "sektörü Jev seçti");
  assert.match(ozet, /Jev seçti/);
  assert.match(ozet, /Tasarım yönü/);
  assert.match(ozet, /Özellikler/);
  assert.ok(await p.locator(".kararlar .oran").count() >= 4, "olasılıklar görünür");
  assert.match(ozet, /yazı örnek metin/);
  assert.match(ozet, /Grafik/);
  assert.match(ozet, /Zemin deseni/);
  // otomatik sayfada grafik (Chart.js ya da Charts.css) ve desen var; Chart.js gerçekten çizer
  await p.waitForFunction(() => { const d = document.querySelector("#frame").contentDocument; const c = d.querySelector("canvas[data-grafik]"); return d.querySelector("table.charts-css") || (c && d.defaultView.Chart?.getChart(c)); }, null, { timeout: 10000 });
  assert.ok(await p.evaluate(() => Boolean(document.querySelector("#frame").contentDocument.querySelector("#giris[data-desen], #cagri[data-desen]"))), "giriş ya da çağrıda desen");
  const yonJev = await yonu(p);
  const kayit0 = await p.evaluate(() => JSON.parse(localStorage.getItem("jev-garaj-v1")));
  assert.equal(kayit0.otomatik.sektor.secilen, "spor");
  assert.equal(kayit0.yon, kayit0.yonSirasi.siralama[0].yon, "Jev'in ilk yönü");
  // Jev'in aldığı bölümler sayfada, almadıkları yok
  const sayfadaki = await p.evaluate(() => [...document.querySelector("#frame").contentDocument.querySelectorAll("body > section[id], body > header[id], body > footer[id], body > *[id]")].map((e) => e.id));
  for (const [sec, k] of Object.entries(kayit0.otomatik.bolumKarar)) assert.equal(sayfadaki.includes(sec), k.girsin, `${sec}: ${JSON.stringify(k)}`);
  const kirik = await p.evaluate(() => { const d = document.querySelector("#frame").contentDocument; return [...d.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")).filter((h) => h !== "#" && !d.getElementById(h.slice(1))); });
  assert.deepEqual(kirik, [], "sayfada olmayan bölüme bağlantı kalmamalı");
  await p.screenshot({ path: path.join(out, "garaj-otomatik.png") });
  const [dl0] = await Promise.all([p.waitForEvent("download"), p.locator("#adim").getByRole("button", { name: "HTML indir" }).click()]);
  const file0 = fs.readFileSync(await dl0.path(), "utf8");
  assert.match(file0, /Bütün seçimleri Jev \(System One\) yaptı/);
  assert.match(file0, new RegExp(`<body data-yon="${yonJev}">`));
  console.log("  ✓ Jev'in sayfası: kararlar, olasılıklar, doğrudan indirme");

  // garajda düzelt → yön adımı
  await p.click("#ileri");
  assert.match(await p.textContent(".adim h2"), /Tasarım yönü/);

  // 3. Yön adımı: sekiz yön, Jev'in olasılığıyla sıralı; tıklayınca sayfa değişir
  assert.equal(await p.locator(".yon-kart").count(), 8);
  assert.equal(await p.locator('.yon-kart[aria-pressed="true"]').count(), 1);
  assert.equal(await p.locator(".yon-kart").first().getAttribute("aria-pressed"), "true", "Jev'in ilk tercihi seçili gelir");
  assert.match(await p.locator(".yon-kart").first().textContent(), /Jev'in ilk tercihi/);
  const oranlar = await p.$$eval(".yon-kart .oran", (l) => l.map((x) => Number(x.textContent.replace(/\D/g, ""))));
  assert.deepEqual(oranlar, [...oranlar].sort((a, b) => b - a), "yönler olasılığa göre sıralı");
  const y0 = await yonu(p);
  await yenilendi(p, () => p.locator(".yon-kart").nth(2).click());
  await p.waitForFunction(() => !/sıralıyor/.test(document.getElementById("durum").textContent));
  assert.notEqual(await yonu(p), y0, "yön değişti");
  const yeniYon = await yonu(p);
  // renk
  await yenilendi(p, () => p.locator(".renk").nth(3).click());
  const marka = await p.evaluate(() => getComputedStyle(document.querySelector("#frame").contentDocument.body).getPropertyValue("--y-marka").trim());
  assert.equal(marka, await p.locator(".renk").nth(3).getAttribute("title"));
  console.log("  ✓ yön ve renk canlı değişir");

  // 4. Bölüm adımı: ilk 6 parça, olasılık sıralı; tıklayınca önizleme değişir; daha fazla
  await p.click("#ileri"); // üst menü
  await p.click("#ileri"); // giriş
  assert.match(await p.textContent(".adim h2"), /Giriş/);
  await p.click("#ileri"); // özellikler
  assert.match(await p.textContent(".adim h2"), /Özellikler/);
  assert.ok((await p.locator(".parcalar .parca").count()) <= 6);
  const secili = await p.locator('.parca[aria-pressed="true"]').getAttribute("data-id");
  const baska = p.locator('.parca[aria-pressed="false"]').first();
  const baskaId = await baska.getAttribute("data-id");
  await yenilendi(p, () => baska.click());
  assert.notEqual(baskaId, secili);
  const yorum = await p.evaluate(() => document.querySelector("#frame").contentDocument.getElementById("ozellikler").innerHTML.slice(0, 200));
  assert.match(yorum, /ozellikler: /);
  if (await p.locator(".btn.daha").count()) {
    await p.click(".btn.daha");
    assert.ok((await p.locator(".parcalar .parca").count()) > 6);
  }
  console.log("  ✓ parça seçimi canlı değişir");

  // 5. Önizlemede yazıya tıklayıp düzeltme; örnek işareti kalkar
  const ilkOzellik = cerceve(p).locator('[data-alan="ozellikler.liste.0.baslik"]');
  assert.equal(await ilkOzellik.getAttribute("data-ornek"), "", "örnek metin işaretli");
  await ilkOzellik.click();
  await p.keyboard.press("Control+A");
  await p.keyboard.type("Minikler (6–8)");
  await p.keyboard.press("Enter");
  assert.equal(await ilkOzellik.getAttribute("data-ornek"), null, "düzeltilince örnek işareti kalkar");
  const kayit = await p.evaluate(() => JSON.parse(localStorage.getItem("jev-garaj-v1")));
  await p.waitForFunction(() => JSON.parse(localStorage.getItem("jev-garaj-v1")).icerik.ozellikler.liste[0].baslik === "Minikler (6–8)");
  assert.ok(kayit);
  // bağlantı düğmesindeki yazı da düzeltilir, tıklayınca sayfa gitmez
  const dugme = cerceve(p).locator('[data-alan="giris.birincil.etiket"]').first();
  await dugme.click();
  await p.keyboard.press("Control+A");
  await p.keyboard.type("Deneme antrenmanı ayırt");
  await p.keyboard.press("Enter");
  assert.equal(await dugme.textContent(), "Deneme antrenmanı ayırt");
  console.log("  ✓ önizlemede yazı düzeltme");

  // 6. Bölüm aç-kapa: Jev'in kararı yazar; kullanıcı değiştirebilir
  const fiyatAdimi = await p.evaluate(() => [...document.querySelectorAll("#ray button")].findIndex((b) => /Fiyatlar/.test(b.textContent)));
  await p.locator("#ray button").nth(fiyatAdimi).click();
  assert.match(await p.textContent("#adim"), /Jev bu bölümü sayfaya (aldı|almadı) \(girsin olasılığı %\d+\)/);
  const fiyatVar = () => p.evaluate(() => Boolean(document.querySelector("#frame").contentDocument.getElementById("fiyatlar")));
  const once = await fiyatVar();
  await yenilendi(p, () => (once ? p.getByLabel("Bu bölüm sayfada olsun").uncheck() : p.getByLabel("Bu bölüm sayfada olsun").check()));
  assert.equal(await fiyatVar(), !once);
  if (once) await yenilendi(p, () => p.getByLabel("Bu bölüm sayfada olsun").check());
  assert.ok(await fiyatVar());
  // Adımlar kapatılınca ona giden düğme de kalkar
  const adimAdimi = await p.evaluate(() => [...document.querySelectorAll("#ray button")].findIndex((b) => /Adımlar/.test(b.textContent)));
  await p.locator("#ray button").nth(adimAdimi).click();
  if (await p.getByLabel("Bu bölüm sayfada olsun").isChecked()) await yenilendi(p, () => p.getByLabel("Bu bölüm sayfada olsun").uncheck());
  const kirik2 = await p.evaluate(() => { const d = document.querySelector("#frame").contentDocument; return [...d.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")).filter((h) => h !== "#" && !d.getElementById(h.slice(1))); });
  assert.deepEqual(kirik2, [], "kapatılan bölüme bağlantı kalmamalı");
  await yenilendi(p, () => p.getByLabel("Bu bölüm sayfada olsun").check());
  console.log("  ✓ bölüm aç-kapa");

  // 6b. Grafik: kendi verini yaz → örnek işareti kalkar, grafik yeni veriyle çizilir; konu değişince örnek veri gelir
  const grafikAdimi = await p.evaluate(() => [...document.querySelectorAll("#ray button")].findIndex((b) => /Grafik/.test(b.textContent)));
  await p.locator("#ray button").nth(grafikAdimi).click();
  assert.match(await p.textContent("#adim"), /Grafiğin verisi/);
  await p.fill("#gVeri", "Oca: 40\nŞub: 55\nMar: 61\nNis: 78");
  await p.fill("#gBirim", "sporcu");
  await yenilendi(p, () => p.getByRole("button", { name: "Uygula" }).click());
  await p.waitForFunction(() => !/sıralıyor/.test(document.getElementById("durum").textContent));
  const kg = await p.evaluate(() => JSON.parse(localStorage.getItem("jev-garaj-v1")));
  assert.deepEqual(kg.icerik.grafik.veriler.map((x) => x.deger), [40, 55, 61, 78]);
  assert.ok(!kg.ornekler.includes("grafik.veriler"), "kendi verisi örnek sayılmaz");
  await p.waitForFunction(() => /"degerler":\[40,55,61,78\]/.test(document.querySelector("#frame").contentDocument.querySelector("[data-grafik]")?.getAttribute("data-grafik") || "") || /78 sporcu/.test(document.querySelector("#frame").contentDocument.body.textContent));
  // hatalı satır anlaşılır uyarı verir
  await p.fill("#gVeri", "Oca: 40\nyalnızca yazı");
  await p.getByRole("button", { name: "Uygula" }).click();
  assert.match(await p.textContent("#gVeriHata"), /sayı bulunamadı/);
  // konu değişince o konunun örnek verisi gelir
  const konular = await p.$$eval("#gKonu option", (l) => l.map((o) => o.value));
  const yeniKonu = konular.find((k) => k !== kg.icerik.grafik.konu);
  await yenilendi(p, () => p.selectOption("#gKonu", yeniKonu));
  await p.waitForFunction(() => !/sıralıyor/.test(document.getElementById("durum").textContent));
  const kg2 = await p.evaluate(() => JSON.parse(localStorage.getItem("jev-garaj-v1")));
  assert.equal(kg2.icerik.grafik.konu, yeniKonu);
  assert.ok(kg2.ornekler.includes("grafik.veriler"));
  await p.screenshot({ path: path.join(out, "garaj-grafik.png") });
  console.log("  ✓ grafik: kendi verisi, konu değiştirme");

  // 7. Bitir: örnek metin uyarısı, tıklayınca önizlemede o yazıya gider; indirme
  const bitir = await p.locator("#ray button").count();
  await p.locator("#ray button").nth(bitir - 1).click();
  assert.match(await p.textContent("#ornekler"), /yazı hâlâ örnek metin/);
  await p.locator(".ornek-listesi .btn").first().click();
  assert.ok(await p.evaluate(() => document.querySelector("#frame").contentDocument.activeElement?.hasAttribute("data-alan")));
  await p.screenshot({ path: path.join(out, "garaj-bitir.png") });
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "HTML indir" }).first().click()]);
  assert.equal(dl.suggestedFilename(), "mavi-cizgi-futbol-okulu-ana-sayfa.html");
  const file = fs.readFileSync(await dl.path(), "utf8");
  assert.match(file, /Minikler \(6–8\)/);
  assert.match(file, /Deneme antrenmanı ayırt/);
  assert.match(file, new RegExp(`<body data-yon="${yeniYon}">`));
  assert.doesNotMatch(file, /data-alan|contenteditable|data-ornek/, "indirilen sayfada düzenleme izi olmamalı");
  assert.match(file, /son seçimi kullanıcı yaptı/, "kullanıcı değiştirince kaynak notu da değişir");
  if (file.length >= 140_000) fs.writeFileSync(path.join(tmp, "buyuk.html"), file);
  assert.ok(file.length < 140_000, `kullanılmayan CSS atılmalı (${file.length})`);
  console.log("  ✓ bitir: örnek uyarısı ve indirme");

  // 8. Sayfa yenilenince garaj kaldığı yerden açılır
  await p.reload();
  await p.waitForFunction(() => Number(document.body.dataset.onizleme || 0) > 0);
  assert.equal(await p.locator("#baslangic").isHidden(), true);
  assert.equal(await yonu(p), yeniYon);
  assert.match(await p.evaluate(() => document.querySelector("#frame").contentDocument.body.innerText), /Minikler \(6–8\)/);
  console.log("  ✓ kaldığı yerden devam");

  // 9. Ekran görüntüleri: yön adımı ve bir bölüm adımı
  await p.locator("#ray button").nth(1).click();
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, "garaj-yon.png") });
  await p.locator("#ray button").nth(4).click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, "garaj-parca.png") });

  // 10. Gelişmiş'e aktarma: aynı içerik formda
  await p.click("#gelismisLink");
  await p.waitForURL(/\/gelismis$/);
  assert.equal(await p.inputValue("#preset"), "kendi");
  assert.equal(await p.locator('input[placeholder="Örn. Köşe Kahve"]').inputValue(), "Mavi Çizgi Futbol Okulu");
  console.log("  ✓ Gelişmiş'e aktarma");

  // 11. Dar ekran: önizleme üstte, taşma yok
  const m = await ctx.newPage(); // aynı tarayıcı: garaj kaydı yerinde
  await m.setViewportSize({ width: 390, height: 844 });
  await yonlendir(m);
  await m.goto(B);
  await m.waitForFunction(() => Number(document.body.dataset.onizleme || 0) > 0);
  const tasma = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(tasma <= 0, `mobilde yatay taşma: ${tasma}px`);
  const [st, pn] = await m.evaluate(() => [document.querySelector(".garaj .stage").getBoundingClientRect().top, document.querySelector(".garaj .panel").getBoundingClientRect().top]);
  assert.ok(st < pn, "mobilde önizleme üstte");
  await m.screenshot({ path: path.join(tmp, "garaj-mobil.png") });
  console.log("  ✓ dar ekran");

  assert.deepEqual(errors, [], "konsolda hata olmamalı");
  console.log("\ngaraj e2e: geçti");
} finally {
  await browser.close();
  jev.close();
  web.close();
}
