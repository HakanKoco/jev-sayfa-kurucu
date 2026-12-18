// Hero Patterns (heropatterns.com, Steve Schoger; npm "hero-patterns", MIT) desenlerinden seçilmiş bir takımı,
// tarayıcıda paketsiz kullanılmak üzere public/shared/desenler.js içine yazar. Renk ve saydamlık sonradan verilir.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const hp = require("hero-patterns");
const kok = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

// ad: [Türkçe ad, hangi yönlere yakışır, Jev'e giden kısa tarif]
const SECIM = {
  linesInMotion: ["Akan çizgiler", ["dogal", "editoryal", "zanaat"], "yumuşakça akan ince çizgiler; doğal, sakin ve hareketli his"],
  graphPaper: ["Milimetrik kâğıt", ["teknik", "kurumsal"], "ince kareli milimetrik kâğıt; ölçü, mühendislik ve düzen hissi"],
  circuitBoard: ["Devre kartı", ["teknik"], "devre kartı yolları; teknoloji ve yazılım hissi"],
  pixelDots: ["Piksel noktalar", ["teknik", "oyunbaz"], "küçük kare noktalar; dijital ve oyun hissi"],
  polkaDots: ["Puantiye", ["oyunbaz", "zanaat"], "düzenli puantiye; neşeli, el yapımı ve sıcak his"],
  bubbles: ["Baloncuklar", ["oyunbaz"], "farklı boyda baloncuklar; çocuksu, eğlenceli his"],
  wiggle: ["Dalgalı çizgiler", ["oyunbaz", "afis"], "dalgalı kısa çizgiler; hareketli, enerjik his"],
  diagonalLines: ["Çapraz çizgiler", ["afis", "teknik"], "ince çapraz çizgiler; dinamik, cesur ve keskin his"],
  zigZag: ["Zikzak", ["afis", "oyunbaz"], "zikzak şeritler; enerjik, afiş gibi his"],
  overlappingCircles: ["Kesişen daireler", ["sakin", "dogal"], "iç içe geçen daireler; yumuşak, dingin ve zarif his"],
  endlessClouds: ["Bulutlar", ["sakin", "oyunbaz"], "bulut kıvrımları; hafif, sakin ve sevimli his"],
  tinyCheckers: ["Küçük damalı", ["editoryal", "kurumsal"], "çok küçük dama; ölçülü, klasik ve kurumsal his"],
  plus: ["Artılar", ["editoryal", "teknik"], "seyrek artı işaretleri; sade, düzenli ve modern his"],
  squares: ["Kareler", ["kurumsal", "teknik"], "iç içe kareler; sağlam, düzenli ve kurumsal his"],
  texture: ["Doku", ["zanaat", "dogal", "sakin"], "kâğıt dokusu gibi ince noktalar; doğal, el yapımı his"],
  leaf: ["Yapraklar", ["dogal", "zanaat"], "yaprak motifleri; doğa, bitki ve tazelik hissi"],
  autumn: ["Sonbahar", ["zanaat", "dogal"], "sonbahar yaprakları; sıcak, mevsimlik ve el yapımı his"],
  fourPointStars: ["Dört köşeli yıldızlar", ["sakin", "oyunbaz", "afis"], "küçük dört köşeli yıldızlar; parıltılı, kutlama ve zarafet hissi"],
  moroccan: ["Fas karosu", ["zanaat", "sakin"], "Fas karosu kemerleri; geleneksel, zanaat ve sıcak his"],
  hexagons: ["Altıgenler", ["teknik", "kurumsal"], "bal peteği altıgenleri; bilim, teknoloji ve düzen hissi"],
};
const KIRMIZI = "#010203";
const OPAK = 0.123;
const out = {};
// Sayfaya gömülen desen küçük kalmalı (Hero Patterns'taki bazı desenler 100 KB'ı aşıyor)
const EN_FAZLA = 16_000;
for (const [ad, [tr, yonler, tarif]] of Object.entries(SECIM)) {
  const url = hp[ad](KIRMIZI, OPAK);
  if (!url.includes("%23010203") || !url.includes("0.123")) throw new Error(`${ad}: renk ya da saydamlık bulunamadı`);
  if (url.length > EN_FAZLA) throw new Error(`${ad}: desen çok büyük (${url.length} karakter)`);
  out[ad] = { ad: tr, yonler, tarif, url };
}
fs.writeFileSync(path.join(kok, "public/shared/desenler.js"),
`// Otomatik üretildi: node scripts/desenler.mjs — elle değiştirmeyin.
// Hero Patterns (heropatterns.com, Steve Schoger, CC BY 4.0), npm "hero-patterns" (MIT, Alec Lomas) aracılığıyla.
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
