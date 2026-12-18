// Bileşen havuzu sayfasının tarayıcı testi: kartlar görünür oldukça çizilir, grafikler Chart.js ile canvas'a çizilir,
// süzgeçler ve ayrıntı penceresi çalışır, uzaktaki önizlemeler kaldırılır. Ağsız çalışır.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { startDevServer } from "../dev-server.mjs";
import { yonlendir } from "./yonlendir.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "docs/ekran");
fs.mkdirSync(out, { recursive: true });
const web = await startDevServer(3017);
const B = "http://127.0.0.1:3017";
const browser = await chromium.launch();
const errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  await yonlendir(p);
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await p.goto(`${B}/havuz`);
  await p.waitForSelector(".kart-b iframe");
  const toplam = await p.locator(".kart-b").count();
  assert.ok(toplam > 250, `bütün parçalar listelenir (${toplam})`);
  const cerceve = await p.locator(".kart-b iframe").count();
  assert.ok(cerceve < 60, `yalnızca görünenler çizilir (${cerceve})`);

  // Grafikler: Chart.js canvas'a çizer (boş değil)
  await p.locator(".kategoriler button", { hasText: "Grafikler" }).click();
  await p.waitForTimeout(2500);
  let dolu = 0;
  for (const f of p.frames().filter((f) => f !== p.mainFrame())) {
    dolu += await f.evaluate(() => {
      const c = document.querySelector("canvas[data-grafik]");
      if (!c || !window.Chart) return 0;
      const ch = window.Chart.getChart(c);
      return ch && ch.data.datasets[0].data.length > 0 ? 1 : 0;
    }).catch(() => 0);
  }
  assert.ok(dolu >= 6, `Chart.js grafikleri çizdi (${dolu})`);
  await p.screenshot({ path: path.join(out, "havuz-grafikler.png") });

  // Arama ve kütüphane süzgeci
  await p.fill("#ara", "halka");
  await p.waitForTimeout(400);
  const halka = await p.locator(".kart-b").count();
  assert.ok(halka >= 1 && halka < 10, `arama süzer (${halka})`);
  await p.fill("#ara", "");
  await p.locator(".kategoriler button", { hasText: "Hepsi" }).click();
  await p.selectOption("#kutuphane", "Hero Patterns");
  await p.waitForTimeout(300);
  assert.equal(await p.locator(".kart-b").count(), 20, "desenler");
  assert.ok(await p.locator(".kart-b .kucuk.desen").count() >= 8, "görünen desenler çizildi");
  assert.equal(await p.locator(".kart-b iframe").count(), 0, "desenler iframe'siz çizilir");
  await p.screenshot({ path: path.join(out, "havuz-desenler.png") });
  await p.selectOption("#kutuphane", "");

  // Ayrıntı penceresi: büyük önizleme ve özellikler
  await p.goto("about:blank");
  await p.goto(`${B}/havuz#hyperui-grafik-3p`);
  await p.waitForSelector("#detay[open] .detay-onizleme iframe");
  await p.waitForTimeout(1500);
  const oz = await p.locator("#detayOz").innerText();
  assert.match(oz, /Ne zaman öne çıkar/);
  assert.match(oz, /Chart\.js/);
  const yuk = await p.locator(".detay-onizleme").evaluate((e) => e.getBoundingClientRect().height);
  assert.ok(yuk > 150, `büyük önizleme yüksekliği bildirilen yüksekliğe göre (${yuk})`);
  await p.screenshot({ path: path.join(out, "havuz-ayrinti.png") });
  await p.keyboard.press("Escape");

  // Tasarım yönü değişince önizlemeler o yönde yeniden çizilir
  await p.goto("about:blank");
  await p.goto(`${B}/havuz#giris`);
  await p.waitForSelector(".kart-b iframe");
  await p.selectOption("#yon", "oyunbaz");
  await p.waitForTimeout(2000);
  const yon = await p.frames().find((f) => f.url() === "about:srcdoc").evaluate(() => document.body.dataset.yon);
  assert.equal(yon, "oyunbaz");
  await p.screenshot({ path: path.join(out, "havuz-giris-oyunbaz.png") });

  // Aşağı kaydırınca uzaktaki önizlemeler kaldırılır
  await p.locator(".kategoriler button", { hasText: "Hepsi" }).click();
  for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 2500); await p.waitForTimeout(150); }
  await p.waitForTimeout(800);
  const sonra = await p.locator(".kart-b iframe").count();
  assert.ok(sonra < 60, `kaydırınca açık önizleme sayısı sınırlı (${sonra})`);
  assert.deepEqual(errors.filter((e) => !/favicon/.test(e)), [], "konsol hatası yok");
  console.log(`havuz sayfası: ${toplam} parça; görünür çerçeve ${cerceve}, kaydırma sonrası ${sonra}; Chart.js çizdi`);
} finally {
  await browser.close();
  web.close();
}
