// Hero Patterns (heropatterns.com, Steve Schoger; npm "hero-patterns", MIT) desenlerinden seçilmiş bir takımı,
// tarayıcıda paketsiz kullanılmak üzere public/shared/desenler.js içine yazar. Renk ve saydamlık sonradan verilir.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const hp = require("hero-patterns");
const kok = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

// ad: [Türkçe ad, hangi yönlere yakışır]
const SECIM = {
  topography: ["Eş yükselti çizgileri", ["dogal", "editoryal", "zanaat"]],
  graphPaper: ["Milimetrik kâğıt", ["teknik", "kurumsal"]],
  circuitBoard: ["Devre kartı", ["teknik"]],
  pixelDots: ["Piksel noktalar", ["teknik", "oyunbaz"]],
  polkaDots: ["Puantiye", ["oyunbaz", "zanaat"]],
  bubbles: ["Baloncuklar", ["oyunbaz"]],
  wiggle: ["Dalgalı çizgiler", ["oyunbaz", "afis"]],
  diagonalLines: ["Çapraz çizgiler", ["afis", "teknik"]],
  zigZag: ["Zikzak", ["afis", "oyunbaz"]],
  overlappingCircles: ["Kesişen daireler", ["sakin", "dogal"]],
  endlessClouds: ["Bulutlar", ["sakin", "oyunbaz"]],
  tinyCheckers: ["Küçük damalı", ["editoryal", "kurumsal"]],
  plus: ["Artılar", ["editoryal", "teknik"]],
  squares: ["Kareler", ["kurumsal", "teknik"]],
  texture: ["Doku", ["zanaat", "dogal", "sakin"]],
  leaf: ["Yapraklar", ["dogal", "zanaat"]],
  autumn: ["Sonbahar", ["zanaat", "dogal"]],
  fourPointStars: ["Dört köşeli yıldızlar", ["sakin", "oyunbaz", "afis"]],
  moroccan: ["Fas karosu", ["zanaat", "sakin"]],
  hexagons: ["Altıgenler", ["teknik", "kurumsal"]],
};
const KIRMIZI = "#010203";
const OPAK = 0.123;
const out = {};
for (const [ad, [tr, yonler]] of Object.entries(SECIM)) {
  const url = hp[ad](KIRMIZI, OPAK);
  if (!url.includes("%23010203") || !url.includes("0.123")) throw new Error(`${ad}: renk ya da saydamlık bulunamadı`);
  out[ad] = { ad: tr, yonler, url };
}
fs.writeFileSync(path.join(kok, "public/shared/desenler.js"),
`// Otomatik üretildi: node scripts/desenler.mjs — elle değiştirmeyin.
// Hero Patterns (heropatterns.com, Steve Schoger), npm "hero-patterns" (MIT, Alec Lomas) aracılığıyla.
export const DESENLER = ${JSON.stringify(out)};
/** Desenin CSS background-image değeri: renk (#rrggbb) ve saydamlık (0–1) */
export function desenUrl(ad, renk, opaklik = 0.12) {
  const d = DESENLER[ad];
  if (!d) return "";
  return d.url.replace(/%23010203/g, encodeURIComponent(renk)).replace(/0\\.123/g, String(opaklik));
}
export const DESEN_ADLARI = Object.keys(DESENLER);
`);
console.log("desenler:", Object.keys(out).length);
