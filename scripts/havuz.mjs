// Bileşen havuzunu üretir: topla → temizle → yuvaları işaretle → metni sil → kalite kapısı → yaz.
// Kalite kapısı: her bileşen farklı öğe sayılarında sınama içeriğiyle doldurulur. Doldurulamayan,
// örnek metni kalan ya da gerekli içeriği gösteremeyen bileşen havuza girmez.
// Çıktı: public/bilesen/havuz/<kütüphane>/<bölüm>-<n>.html ve public/shared/havuz.js
//
// Lisans metinlerini, Charts.css'i ve public/bilesen/KAYNAKLAR.md dosyasını da yazar.
// Kullanım: node scripts/havuz.mjs [vendor klasörü] [--red]
import fs from "node:fs";
import path from "node:path";
import { parseHTML } from "linkedom";
import { topla } from "./havuz/topla.mjs";
import { temizle } from "./havuz/temizle.mjs";
import { isaretle, metinleriSil, KATEGORI_BOLUM } from "./havuz/yuva.mjs";
import { doldur } from "../public/shared/doldur.js";
import { validateContent } from "../public/shared/content.js";
import { RED } from "./havuz/kurasyon.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const vendor = path.resolve(process.argv[2] || path.join(root, "../vendor"));
const out = path.join(root, "public/bilesen/havuz");
const slug = (s) => s.toLowerCase().replace(/ ui$/, "").replace(/[^a-z0-9]+/g, "-");

const bolumOf = (kategori) => Object.keys(KATEGORI_BOLUM).find((b) => KATEGORI_BOLUM[b].includes(kategori));

// ---------------------------------------------------------------- sınama içerikleri
const IMG = "https://images.example/foto.jpg";
const ogeler = (n, f) => Array.from({ length: n }, (_, i) => f(i));
function sinama(n, gorselli) {
  return validateContent({
    marka: "Sınama Markası",
    menu: ogeler(3, (i) => ({ etiket: `Menü ${i + 1}`, adres: `#m${i}` })),
    dugme: { etiket: "Menü düğmesi", adres: "#d" },
    giris: { baslik: "Giriş başlığı burada duruyor", metin: "Giriş açıklaması iki cümle sürüyor. Okunaklı olmalı.", birincil: { etiket: "Birinci düğme", adres: "#a" }, ikincil: { etiket: "İkinci düğme", adres: "#b" }, gorsel: gorselli ? IMG : "", gorsel_aciklama: "Sınama görseli" },
    ozellikler: { baslik: "Özellikler başlığı", metin: "Özellikler giriş metni.", liste: ogeler(n, (i) => ({ baslik: `Özellik ${i + 1}`, metin: `Özellik ${i + 1} açıklaması bir cümle.` })) },
    adimlar: { baslik: "Adımlar başlığı", liste: ogeler(n, (i) => ({ baslik: `Adım ${i + 1}`, metin: `Adım ${i + 1} açıklaması.` })) },
    rakamlar: { baslik: "Rakamlar başlığı", liste: ogeler(Math.min(n, 4), (i) => ({ deger: `${(i + 1) * 12}`, etiket: `Rakam ${i + 1}` })) },
    fiyatlar: { baslik: "Fiyatlar başlığı", liste: ogeler(Math.min(n, 4), (i) => ({ ad: `Paket ${i + 1}`, fiyat: `${(i + 1) * 100} TL`, donem: "/ay", aciklama: `Paket ${i + 1} açıklaması.`, ozellikler: [`Madde ${i + 1}a`, `Madde ${i + 1}b`], one_cikan: i === 1, dugme: { etiket: `Paket ${i + 1} seç`, adres: "#p" } })) },
    sss: { baslik: "SSS başlığı", liste: ogeler(n, (i) => ({ soru: `Soru ${i + 1}?`, cevap: `Cevap ${i + 1} kısa.` })) },
    yorumlar: { baslik: "Yorumlar başlığı", liste: ogeler(Math.min(n, 6), (i) => ({ alinti: `Yorum ${i + 1} metni birkaç kelime sürüyor.`, ad: `Kişi ${i + 1}`, unvan: `Unvan ${i + 1}`, gorsel: gorselli ? IMG : "" })) },
    ekip: { baslik: "Ekip başlığı", liste: ogeler(n, (i) => ({ ad: `Üye ${i + 1}`, unvan: `Görev ${i + 1}`, metin: gorselli ? `Üye ${i + 1} hakkında.` : "", gorsel: gorselli ? IMG : "" })) },
    galeri: { baslik: "Galeri başlığı", liste: ogeler(n, (i) => ({ gorsel: IMG, aciklama: `Fotoğraf ${i + 1}` })) },
    cagri: { baslik: "Çağrı başlığı", metin: "Çağrı metni.", birincil: { etiket: "Çağrı düğmesi", adres: "#c" }, gorsel: gorselli ? IMG : "", gorsel_aciklama: "Çağrı görseli" },
    alt: { metin: "© 2026 Sınama", baglantilar: ogeler(3, (i) => ({ etiket: `Bağlantı ${i + 1}`, adres: `#b${i}` })), adres: gorselli ? "Adres satırı" : "", eposta: gorselli ? "posta@ornek.example" : "" },
  });
}
// Her bölüm için içerikte mutlaka görünmesi gereken metinler
function gerekli(bolum, c) {
  const L = (s, f) => (c[s] ? c[s].liste.flatMap(f) : []);
  return {
    ust: [c.marka, ...c.menu.map((m) => m.etiket)],
    giris: [c.giris.baslik, c.giris.birincil?.etiket],
    ozellikler: L("ozellikler", (x) => [x.baslik, x.metin]),
    adimlar: L("adimlar", (x) => [x.baslik]),
    rakamlar: L("rakamlar", (x) => [x.deger, x.etiket]),
    fiyatlar: L("fiyatlar", (x) => [x.ad, x.fiyat, ...x.ozellikler]),
    sss: L("sss", (x) => [x.soru, x.cevap]),
    yorumlar: L("yorumlar", (x) => [x.alinti, x.ad]),
    ekip: L("ekip", (x) => [x.ad]),
    galeri: [],
    cagri: [c.cagri.baslik, c.cagri.birincil?.etiket],
    alt: [c.alt.metin, ...c.alt.baglantilar.map((b) => b.etiket)],
  }[bolum].filter(Boolean);
}
const SAYILAR = { ozellikler: [3, 4, 6], adimlar: [3, 4], rakamlar: [3, 4], fiyatlar: [2, 3], sss: [4, 6], yorumlar: [2, 3], ekip: [3, 4], galeri: [4, 6] };

function sina(html, bolum) {
  const destek = { sayilar: [], gorselli: false, gorselsiz: false, sorunlar: new Set() };
  const counts = SAYILAR[bolum] || [3];
  for (const gorselli of [false, true]) {
    for (const n of counts) {
      const c = sinama(n, gorselli);
      const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`);
      const el = document.body.firstElementChild;
      const r = doldur(el, bolum, c, { ikon: "numara" });
      const text = el.textContent.replace(/\s+/g, " ");
      // Alpine.js ile açılıp kapanan öğeler: betik atıldığı için "hidden" sınıfıyla sonsuza dek gizli kalır
      const gizli = [...el.querySelectorAll("*")].find((e) => {
        const k = ` ${e.getAttribute("class") || ""} `;
        return / hidden /.test(k) && !/ (sm|md|lg|xl):(block|flex|grid|inline|inline-flex|inline-block|table|contents) /.test(k) && !e.closest("details") && e.textContent.trim();
      });
      if (gizli) r.sorunlar.push("metin gizli kalıyor"), (r.ok = false);
      const eksik = gerekli(bolum, c).filter((t) => !text.includes(t));
      if (r.ok && !eksik.length) {
        if (!destek.sayilar.includes(n)) destek.sayilar.push(n);
        destek[gorselli ? "gorselli" : "gorselsiz"] = true;
      } else {
        r.sorunlar.forEach((s) => destek.sorunlar.add(s));
        if (eksik.length) destek.sorunlar.add(`eksik: ${eksik.slice(0, 2).join(", ")}`);
      }
    }
  }
  return destek;
}

// ---------------------------------------------------------------- çalıştır
const ham = await topla(vendor, path.join(root, "node_modules/.cache/tailblocks"));
fs.rmSync(out, { recursive: true, force: true });
const havuz = [];
const red = {};
const sayac = {};
for (const h of ham) {
  const bolum = bolumOf(h.kategori);
  if (!bolum) continue;
  if (RED.has(`${h.kutuphane}:${h.kaynak}`)) { (red[h.kutuphane] ||= []).push(`${h.kaynak}: küratörlük — ${RED.get(`${h.kutuphane}:${h.kaynak}`)}`); continue; }
  const { document } = parseHTML(`<!doctype html><html><body>${h.html}</body></html>`);
  const el = document.body.firstElementChild;
  if (!el) continue;
  temizle(el);
  const oz = isaretle(el, bolum);
  if (!oz) { (red[h.kutuphane] ||= []).push(`${h.kaynak}: yuva bulunamadı`); continue; }
  // Görsel alanı olmayan bölümlerde fotoğrafa dayanan yerleşimler ve yuvası olmayan büyük görseller hiçbir içerikte
  // iyi durmaz (görsel budanınca boşluk kalır); havuza alınmaz
  if (oz.gizliGorsel) { (red[h.kutuphane] ||= []).push(`${h.kaynak}: yuvası olmayan büyük görsel, budanınca yerleşim boş kalır`); continue; }
  if (oz.gorsel && bolum !== "giris" && bolum !== "cagri") { (red[h.kutuphane] ||= []).push(`${h.kaynak}: bu bölümde fotoğraf alanı yok`); continue; }
  metinleriSil(el);
  const html = el.outerHTML;
  const destek = sina(html, bolum);
  if (!destek.sayilar.length) { (red[h.kutuphane] ||= []).push(`${h.kaynak}: ${[...destek.sorunlar].join("; ")}`); continue; }
  const lib = slug(h.kutuphane);
  const key = `${lib}/${bolum}`;
  sayac[key] = (sayac[key] || 0) + 1;
  const id = `${lib}-${bolum}-${sayac[key]}`;
  const file = `havuz/${lib}/${bolum}-${sayac[key]}`;
  fs.mkdirSync(path.join(out, lib), { recursive: true });
  fs.writeFileSync(path.join(root, "public/bilesen", `${file}.html`), html + "\n");
  havuz.push({ id, bolum, kutuphane: h.kutuphane, kategori: h.kategori, kaynak: h.kaynak, file, oz, destek: { sayilar: destek.sayilar.sort((a, b) => a - b), gorselli: destek.gorselli, gorselsiz: destek.gorselsiz } });
}

fs.writeFileSync(path.join(root, "public/shared/havuz.js"),
  `// Otomatik üretildi: node scripts/havuz.mjs — elle değiştirmeyin.\n// Her bileşen: kimlik, bölüm, kaynak kütüphane, yerleşim özellikleri (oz) ve sınamada desteklenen içerik (destek).\nexport const HAVUZ = ${JSON.stringify(havuz, null, 0).replace(/\},\{/g, "},\n{")};\n`);

// ---------------------------------------------------------------- lisanslar, Charts.css ve kaynak listesi
const KAYNAK = [
  // [havuz klasörü, vendor klasörü, kütüphane, telif satırı, depo]
  ["hyperui", "hyperui", "HyperUI", "Copyright (c) Mark Mead", "github.com/markmead/hyperui"],
  ["meraki", "merakiui", "Meraki UI", "Copyright (c) 2021 Khatab Wedaa", "github.com/merakiuilabs/merakiui"],
  ["oxbow", "oxbow", "Oxbow UI", "Copyright (c) 2025 Unwrapped", "github.com/michael-andreuzza/oxbow"],
  ["tailblocks", "tailblocks", "Tailblocks", "Copyright (c) 2020 Mert Cukuren", "github.com/mertJF/tailblocks"],
  ["wicked-blocks", "wickedblocks", "Wicked Blocks", "Copyright (c) 2021 Michael Andreuzza", "github.com/benjaminforras/wickedblocks"],
  ["mamba", "mamba-ui", "Mamba UI", "Copyright (c) 2020 Mamba UI", "github.com/Microwawe/mamba-ui"],
];
const gitHead = (dir) => {
  try {
    const h = fs.readFileSync(path.join(dir, ".git/HEAD"), "utf8").trim();
    if (!h.startsWith("ref:")) return h;
    const ref = h.slice(5);
    const f = path.join(dir, ".git", ref);
    if (fs.existsSync(f)) return fs.readFileSync(f, "utf8").trim();
    const packed = fs.readFileSync(path.join(dir, ".git/packed-refs"), "utf8").split("\n").find((l) => l.endsWith(ref));
    return packed ? packed.split(" ")[0] : "?";
  } catch { return "?"; }
};
const lisans = (dir) => ["LICENSE", "LICENSE.md", "LICENSE.txt"].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
const satirlar = [];
for (const [klasor, kaynak, ad, telif, depo] of KAYNAK) {
  const dir = path.join(vendor, kaynak);
  const n = havuz.filter((x) => x.kutuphane === ad).length;
  if (!n) continue;
  fs.copyFileSync(lisans(dir), path.join(out, klasor, "LICENSE.txt"));
  satirlar.push(`- ${ad} (MIT, ${telif}), ${depo}, commit ${gitHead(dir)}: ${n} bileşen`);
}
const charts = path.join(root, "public/bilesen/charts");
fs.mkdirSync(charts, { recursive: true });
fs.copyFileSync(path.join(vendor, "charts.css/dist/charts.min.css"), path.join(charts, "charts.min.css"));
fs.copyFileSync(lisans(path.join(vendor, "charts.css")), path.join(charts, "LICENSE.txt"));
satirlar.push(`- Charts.css (MIT, Copyright (c) 2020 Rami Yushuvaev), github.com/ChartsCSS/charts.css, commit ${gitHead(path.join(vendor, "charts.css"))}: charts.min.css`);
fs.writeFileSync(path.join(root, "public/bilesen/KAYNAKLAR.md"), `# Bileşen kaynakları

\`havuz/\` klasöründeki ${havuz.length} bileşen aşağıdaki MIT lisanslı kütüphanelerden alındı; her kütüphanenin lisans metni kendi klasöründe \`LICENSE.txt\` olarak duruyor. Bileşenlerin hangi kaynak dosyadan geldiği \`public/shared/havuz.js\` içinde (\`kaynak\` alanı) ve oluşturulan her sayfada bir HTML yorumu olarak yazılı.

${satirlar.join("\n")}

## Bileşenlerde yapılan değişiklikler

- Yalnızca açık tema alındı: \`dark:\` sınıfları, betikler, Alpine.js ve Angular öznitelikleri, formlar ve dekoratif bulanık lekeler ile gradyanlar çıkarıldı.
- Tailblocks (React) ve Mamba UI (Angular) bileşenleri düz HTML'e çevrildi; Oxbow UI (Astro) derlenmiş çıktısından alındı.
- Tailwind v2/v3 sınıf adları v4 karşılıklarına çevrildi; \`w-screen\` sınıfı \`w-full\` yapıldı.
- İçeriğin gireceği yerler \`data-y\` öznitelikleriyle işaretlendi; bileşenlerin özgün örnek metinleri silindi (yer tutucu kalır).
- Her bileşen farklı öğe sayılarıyla doldurularak sınandı; doldurulunca bozulanlar ayrıca elle elendi (\`scripts/havuz/kurasyon.mjs\`).

Yeniden üretmek için, kütüphaneleri bir klasöre klonlayıp (Oxbow UI için \`npx astro build\` gerekir): \`npm run havuz -- <klasör>\` ve ardından \`npm run build:css\`.
`);

const ozet = {};
for (const x of havuz) { ozet[x.bolum] ||= {}; ozet[x.bolum][x.kutuphane] = (ozet[x.bolum][x.kutuphane] || 0) + 1; }
console.log(`havuz: ${havuz.length} bileşen (ham: ${ham.length})`);
console.table(Object.fromEntries(Object.entries(ozet).map(([b, o]) => [b, { toplam: Object.values(o).reduce((a, c) => a + c, 0), ...o }])));
if (process.argv.includes("--red")) for (const [k, v] of Object.entries(red)) console.log(`\n${k} (${v.length} elendi)\n  ${v.slice(0, 60).join("\n  ")}`);
else console.log(`elenen: ${Object.values(red).flat().length} (ayrıntı için --red)`);
