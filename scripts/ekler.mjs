// HyperUI'den (MIT) ek bileşenler: Chart.js grafik kartları, düğmeler, ayırıcılar, başlıklar, duyuru şeritleri,
// ilerleme çubukları ve zaman çizelgeleri. Ham örnekler yuvaları işaretlenmiş (data-y + ⟦belirteç⟧) şablonlara çevrilir:
//   public/bilesen/havuz/hyperui-ek/<kimlik>.html  ve  public/shared/ekler.js (kimlikler ve özellikler)
// Kullanım: node scripts/ekler.mjs <hyperui-klonu>   (README: "Bileşen havuzunu yeniden üretmek")
// Bileşenlerin kendi yazıları silinir; dark: sınıfları, betikler, kapatma düğmeleri ve sabit konumlandırma çıkarılır.
import fs from "node:fs";
import path from "node:path";
import { parseHTML } from "linkedom";

const kok = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const kaynak = process.argv[2] || "/home/claude/vendor/hyperui";
const ornekler = path.join(kaynak, "public/examples");
const cikti = path.join(kok, "public/bilesen/havuz/hyperui-ek");
fs.mkdirSync(cikti, { recursive: true });

function govde(dosya) {
  const html = fs.readFileSync(path.join(ornekler, dosya), "utf8");
  const { document } = parseHTML(html);
  document.querySelectorAll("script, style, link, meta").forEach((e) => e.remove());
  return document;
}
const $$ = (r, s) => [...r.querySelectorAll(s)];
/** dark: sınıfları ve sabit/yapışkan konumlandırma (duyuru şeritleri sayfanın akışında durmalı) çıkarılır */
function sinifTemizle(root) {
  for (const e of [root, ...$$(root, "*")]) {
    const c = e.getAttribute?.("class");
    if (!c) continue;
    const yeni = c.split(/\s+/).filter((k) => k && !k.startsWith("dark:") && !/^(fixed|sticky|inset-x-0|inset-0|bottom-0|top-0|z-\d+|bottom-4|top-4|inset-x-4|max-w-lg)$/.test(k)).join(" ");
    e.setAttribute("class", yeni);
  }
  return root;
}
/** Öğenin metnini belirteçle değiştirir (alt öğeler, ör. ok simgesi, kalır) */
function belirtec(el, ad) {
  const metinler = [];
  const w = el.ownerDocument.createTreeWalker(el, 4);
  while (w.nextNode()) if (w.currentNode.nodeValue.trim()) metinler.push(w.currentNode);
  if (!metinler.length) el.append(el.ownerDocument.createTextNode(`⟦${ad}⟧`));
  metinler.forEach((n, i) => { if (i === 0) n.nodeValue = `⟦${ad}⟧`; else n.remove(); });
}
function yuva(el, ad, token = ad) {
  if (!el) return null;
  el.setAttribute("data-y", ad);
  belirtec(el, token);
  return el;
}
const ust = (id, html) => ({ id, html: `${html.trim()}\n` });

// ---------------------------------------------------------------- grafikler (Chart.js)
// Her kart: Chart.js'in bir türü. "tur" ve "secenek" tarayıcıdaki çizim betiğine (public/shared/grafik-cizim.js) gider.
const GRAFIK = [
  { n: 1, ad: "Çizgi ve dolgulu alan", tur: "line", secenek: { alan: true }, seri: 1, zaman: true },
  { n: 2, ad: "Sütun", tur: "bar", secenek: {}, seri: 1 },
  { n: 2, son: "y", ad: "Yatay çubuk", tur: "bar", secenek: { yatay: true }, seri: 1, uzunEtiket: true },
  { n: 3, ad: "Halka (pay dağılımı)", tur: "doughnut", secenek: {}, seri: 1, pay: true },
  { n: 3, son: "p", ad: "Pasta (pay dağılımı)", tur: "pie", secenek: {}, seri: 1, pay: true },
  { n: 4, ad: "Değer ve küçük eğilim çizgisi (KPI)", tur: "sparkline", secenek: {}, seri: 1, kpi: true, zaman: true },
  { n: 5, ad: "Yığılmış sütun (iki seri)", tur: "bar", secenek: { yigin: true }, seri: 2 },
  { n: 6, ad: "Sütun ve hedef çizgisi", tur: "combo", secenek: {}, seri: 2, hedef: true },
  { n: 7, ad: "İki dönemi karşılaştıran çizgi", tur: "line", secenek: {}, seri: 2, zaman: true },
  { n: 8, ad: "Radar (iki seri)", tur: "radar", secenek: {}, seri: 2 },
  { n: 8, son: "t", ad: "Radar (tek seri)", tur: "radar", secenek: {}, seri: 1 },
  { n: 9, ad: "Kutupsal alan", tur: "polarArea", secenek: {}, seri: 1, pay: true },
];
function grafikKarti(g) {
  const doc = govde(`application/charts/${g.n}.html`);
  const kart = sinifTemizle(doc.body.firstElementChild);
  // aralık düğmeleri (6A / 12A) ve benzeri etkileşimler betik ister: çıkarılır
  $$(kart, "button").forEach((b) => (b.closest("div.inline-flex") || b).remove());
  const kb = kart.querySelector("h2, strong");
  if (kb) {
    const h3 = doc.createElement(kb.tagName === "STRONG" ? "strong" : "h3");
    h3.setAttribute("class", kb.getAttribute("class") || "");
    kb.replaceWith(h3);
    yuva(h3, "kart-baslik");
  }
  const deger = kart.querySelector("p.text-2xl, p.text-3xl");
  if (deger) yuva(deger, "kpi-deger");
  const tuval = kart.querySelector("canvas");
  tuval.removeAttribute("id");
  tuval.setAttribute("data-y", "tuval");
  tuval.setAttribute("data-keep", "");
  tuval.setAttribute("aria-label", "⟦aria⟧");
  // Chart.js duyarlı çizim için tuvalin kabı göreli konumlu olmalı (Chart.js belgesi)
  tuval.parentElement.classList.add("relative");
  const tablo = kart.querySelector("table");
  tablo.removeAttribute("id");
  tablo.setAttribute("data-y", "tablo");
  tablo.setAttribute("data-keep", "");
  tablo.replaceChildren(doc.createElement("caption"), doc.createElement("thead"), doc.createElement("tbody"));
  // tuvalden önceki küçük açıklamalar (ör. "Son 6 ay") kart başlığıyla aynı satırdaysa kalmaz
  $$(kart, "p, span").forEach((e) => { if (!e.closest("[data-y]") && !e.querySelector("[data-y]") && e.textContent.trim()) e.remove(); });
  return kart.outerHTML;
}
const grafikBolumu = (kart, yan) => yan
  ? `<section class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
  <div class="grid items-center gap-10 md:grid-cols-5">
    <div class="min-w-0 md:col-span-2">
      <h2 data-y="baslik" class="text-3xl sm:text-4xl">⟦baslik⟧</h2>
      <p data-y="metin" class="mt-4">⟦metin⟧</p>
    </div>
    <div class="min-w-0 md:col-span-3">${kart}</div>
  </div>
</section>`
  : `<section class="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
  <div class="max-w-2xl">
    <h2 data-y="baslik" class="text-3xl sm:text-4xl">⟦baslik⟧</h2>
    <p data-y="metin" class="mt-4">⟦metin⟧</p>
  </div>
  <div class="mt-10">${kart}</div>
</section>`;

// ---------------------------------------------------------------- düğmeler
function dugmeler(dosya) {
  const doc = govde(dosya);
  const a = $$(doc.body, "a").slice(0, 2);
  if (a.length < 1) return null;
  a.forEach((x, i) => {
    sinifTemizle(x);
    x.setAttribute("href", "#");
    $$(x, "svg").forEach((s) => s.setAttribute("data-keep", ""));
    const span = x.querySelector("span");
    yuva(span || x, `buton${i + 1}`);
    if (span) { span.removeAttribute("data-y"); x.setAttribute("data-y", `buton${i + 1}`); }
  });
  return `<div class="flex flex-wrap items-center justify-center gap-4 px-4 py-10">\n${a.map((x) => x.outerHTML).join("\n")}\n</div>`;
}

// ---------------------------------------------------------------- ayırıcılar
function ayirici(dosya) {
  const doc = govde(dosya);
  const kok = sinifTemizle(doc.body.firstElementChild);
  const metinli = $$(kok, "*").find((e) => !e.children.length && e.textContent.trim());
  if (metinli) yuva(metinli, "baslik");
  $$(kok, "*").forEach((e) => { if (!e.children.length && !e.textContent.trim()) e.setAttribute("data-keep", ""); });
  return `<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">\n${kok.outerHTML}\n</div>`;
}

// ---------------------------------------------------------------- başlık blokları (page headers)
function baslikBlok(dosya) {
  const doc = govde(dosya);
  const kok = sinifTemizle(doc.body.firstElementChild);
  $$(kok, "nav").forEach((e) => e.remove()); // sayfa yolu (breadcrumb) bir ana sayfada anlamsız
  const h1 = kok.querySelector("h1");
  const h2 = doc.createElement("h2");
  h2.setAttribute("class", (h1.getAttribute("class") || "").replace(/text-(lg|xl)\b/, "text-2xl"));
  h1.replaceWith(h2);
  yuva(h2, "baslik");
  yuva(kok.querySelector("p"), "metin");
  $$(kok, "a").forEach((x, i) => { if (i < 2) { x.setAttribute("href", "#"); yuva(x, `dugme${i + 1}`); } else x.remove(); });
  $$(kok, "button").forEach((b) => b.remove());
  // işaretlenmemiş kalan yazılar (rozet, tarih) kaldırılır
  $$(kok, "*").forEach((e) => { if (e.isConnected && !e.closest("[data-y]") && !e.children.length && e.textContent.trim()) e.remove(); });
  return `<div class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">\n${kok.outerHTML}\n</div>`;
}

// ---------------------------------------------------------------- duyuru şeritleri
function duyuru(dosya) {
  const doc = govde(dosya);
  const kok = sinifTemizle(doc.body.firstElementChild);
  kok.removeAttribute("data-announcement");
  $$(kok, "button").forEach((b) => b.remove());
  const p = kok.querySelector("p") || kok;
  const a = p.querySelector("a");
  // baştaki yazı kendi yuvasına alınır
  const ilk = [...p.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim());
  if (ilk) {
    const s = doc.createElement("span");
    s.setAttribute("data-y", "metin");
    s.textContent = "⟦metin⟧";
    ilk.replaceWith(s);
  }
  [...p.childNodes].forEach((n) => { if (n.nodeType === 3 && n.nodeValue.trim()) n.remove(); });
  if (a) { a.setAttribute("href", "#"); yuva(a, "baglanti"); }
  $$(kok, "a").forEach((x) => { if (x !== a) x.remove(); });
  $$(kok, "*").forEach((e) => { if (e.isConnected && !e.closest("[data-y]") && !e.querySelector("[data-y]") && e.textContent.trim()) e.remove(); });
  return kok.outerHTML;
}

// ---------------------------------------------------------------- ilerleme çubukları
function ilerleme(dosya) {
  const doc = govde(dosya);
  const oge = sinifTemizle(doc.body.firstElementChild);
  oge.setAttribute("data-y", "oge");
  const cubuk = oge.matches("[role=progressbar]") ? oge : oge.querySelector("[role=progressbar]");
  if (!cubuk) return null;
  cubuk.setAttribute("data-y", cubuk === oge ? "oge" : "o-cubuk");
  if (cubuk === oge) oge.setAttribute("data-cubuk", "");
  cubuk.removeAttribute("aria-labelledby");
  cubuk.setAttribute("aria-label", "⟦aria⟧");
  const yuzde = $$(oge, "*").find((e) => !e.children.length && /\d+%/.test(e.textContent));
  if (yuzde) yuva(yuzde, "o-deger");
  const etiket = $$(oge, "*").find((e) => !e.children.length && e.textContent.trim() && !/\d+%/.test(e.textContent) && !e.closest("[data-y=o-deger]"));
  if (etiket) { etiket.removeAttribute("id"); yuva(etiket, "o-etiket"); }
  const dolu = $$(oge, "[style*='width']")[0];
  if (dolu) { dolu.setAttribute("data-y", "o-dolu"); dolu.setAttribute("data-keep", ""); }
  const halka = $$(oge, "circle[stroke-dasharray]")[0];
  if (halka) { halka.setAttribute("data-y", "o-halka"); halka.closest("svg").setAttribute("data-keep", ""); }
  if (!dolu && !halka) return null;
  $$(oge, "*").forEach((e) => { if (!e.children.length && !e.textContent.trim() && !e.closest("svg")) e.setAttribute("data-keep", ""); });
  // örnekteki diğer yazılar
  $$(oge, "*").forEach((e) => { if (e.isConnected && !e.closest("[data-y^=o-]") && !e.children.length && e.textContent.trim() && !/⟦/.test(e.textContent)) e.remove(); });
  const sutun = halka ? "sm:grid-cols-3" : "sm:grid-cols-2";
  return `<section class="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
  <div class="max-w-2xl">
    <h2 data-y="baslik" class="text-3xl sm:text-4xl">⟦baslik⟧</h2>
    <p data-y="metin" class="mt-4">⟦metin⟧</p>
  </div>
  <div data-y="liste" class="mt-10 grid gap-8 ${sutun}">
${oge.outerHTML}
  </div>
</section>`;
}

// ---------------------------------------------------------------- zaman çizelgeleri
function zaman(dosya) {
  const doc = govde(dosya);
  const ol = sinifTemizle(doc.body.firstElementChild);
  const ilk = ol.querySelector("li");
  $$(ol, "li").forEach((li) => { if (li !== ilk) li.remove(); });
  ol.setAttribute("data-y", "liste");
  ilk.setAttribute("data-y", "oge");
  yuva(ilk.querySelector("time"), "o-tarih");
  yuva(ilk.querySelector("h3"), "o-baslik");
  yuva(ilk.querySelector("p"), "o-metin");
  $$(ilk, "*").forEach((e) => { if (!e.children.length && !e.textContent.trim()) e.setAttribute("data-keep", ""); });
  return `<section class="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
  <h2 data-y="baslik" class="text-3xl sm:text-4xl">⟦baslik⟧</h2>
  <p data-y="metin" class="mt-4">⟦metin⟧</p>
  <div class="mt-10">
${ol.outerHTML}
  </div>
</section>`;
}

// Arayüzde ve Jev'e giden tariflerde Türkçe ad (kütüphanedeki özgün ad kaynak alanında kalır)
const TR_AD = {
  "buttons/1": "Dolu ve çerçeveli iki düğme", "buttons/2": "Oklu, dolu ve çerçeveli düğmeler", "buttons/3": "Yalnız simgeli düğmeler",
  "buttons/4": "Simge kabarcıklı çağrı düğmesi", "buttons/5": "Sade yazı ve altı çizili düğmeler",
  "neobrutalism/buttons/1": "Kalın çerçeveli, sert gölgeli düğme", "neobrutalism/buttons/2": "Basılı görünen düğme",
  "neobrutalism/buttons/3": "İçe basık düğme", "neobrutalism/buttons/4": "Altı kalın çizgili düğme", "neobrutalism/buttons/5": "Çift çerçeveli düğme",
  "dividers/1": "Ortada başlıklı ince çizgi", "dividers/2": "Ortada başlıklı geçişli çizgi", "dividers/3": "Solda başlıklı çizgi",
  "dividers/4": "Solda başlıklı geçişli çizgi", "dividers/5": "Sağda başlıklı çizgi", "dividers/6": "Sağda başlıklı geçişli çizgi",
  "page-headers/1": "Başlık ve sağda düğme", "page-headers/2": "Başlık ve tek düğme", "page-headers/3": "Başlık, açıklama ve iki düğme",
  "page-headers/4": "Başlık, açıklama ve düğmeler (sekmeli)",
  "announcements/1": "Renkli duyuru şeridi", "announcements/2": "Kapatılabilir duyuru şeridi", "announcements/3": "Alt kenar duyuru şeridi",
  "announcements/4": "Kart biçiminde duyuru", "announcements/5": "Kampanya duyurusu", "announcements/6": "Hap biçiminde duyuru",
  "progress-bars/1": "Yüzdeli ince çubuk", "progress-bars/2": "Etiketli ve durum renkli çubuk", "progress-bars/3": "Etiketli ince çubuk",
  "progress-bars/4": "Dairesel ilerleme",
  "timelines/1": "Dikey zaman çizelgesi", "timelines/2": "Ortadan çizgili zaman çizelgesi", "timelines/3": "Yatay zaman çizelgesi",
};
const trAd = (dizin, f, yedek) => TR_AD[`${dizin.replace(/^(marketing|application)\//, "")}/${parseInt(f)}`] || yedek;

// ---------------------------------------------------------------- topla
const EKLER = [];
const yaz = (id, html, meta) => {
  fs.writeFileSync(path.join(cikti, `${id}.html`), `${html.trim()}\n`);
  EKLER.push({ id, file: `havuz/hyperui-ek/${id}`, kutuphane: "HyperUI", ...meta });
};
const sirala = (d) => fs.readdirSync(path.join(ornekler, d)).filter((f) => /^\d+\.html$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));

for (const g of GRAFIK) {
  const kart = grafikKarti(g);
  for (const yan of [false, true]) {
    if (g.kpi && !yan) continue; // küçük KPI kartı geniş bölümde tek başına boş durur
    const id = `hyperui-grafik-${g.n}${g.son || ""}${yan ? "-yan" : ""}`;
    yaz(id, grafikBolumu(kart, yan), {
      bolum: "grafik", kategori: "charts", kaynak: `application/charts/${g.n}.html`, ad: g.ad,
      grafik: { tur: g.tur, secenek: g.secenek, seri: g.seri, pay: Boolean(g.pay), kpi: Boolean(g.kpi), hedef: Boolean(g.hedef), zaman: Boolean(g.zaman), uzunEtiket: Boolean(g.uzunEtiket) },
      oz: { hiza: "sol", yerlesim: yan ? "yan" : "ust" },
    });
  }
}
const KAT = [
  ["butonlar", "marketing/buttons", dugmeler],
  ["butonlar", "neobrutalism/buttons", dugmeler],
  ["ayirici", "application/dividers", ayirici],
  ["baslikBlok", "application/page-headers", baslikBlok],
  ["duyuru", "marketing/announcements", duyuru],
  ["ilerleme", "application/progress-bars", ilerleme],
  ["zaman", "application/timelines", zaman],
];
const sayac = {};
for (const [bolum, dizin, fn] of KAT) {
  for (const f of sirala(dizin)) {
    let html;
    try { html = fn(`${dizin}/${f}`); } catch (e) { console.warn(`atlandı: ${dizin}/${f} (${e.message})`); continue; }
    if (!html) { console.warn(`atlandı: ${dizin}/${f}`); continue; }
    sayac[bolum] = (sayac[bolum] || 0) + 1;
    const doc = govde(`${dizin}/${f}`);
    const baslik = (fs.readFileSync(path.join(ornekler, dizin, f), "utf8").match(/<title>([^<]*)<\/title>/) || [])[1]?.replace(/ - .*$/, "") || "";
    yaz(`hyperui-${bolum}-${sayac[bolum]}`, html, { bolum, kategori: dizin.split("/")[1], kaynak: `${dizin}/${f}`, ad: trAd(dizin, f, baslik), kaynakAd: baslik, oz: { neo: dizin.startsWith("neobrutalism") } });
  }
}
fs.writeFileSync(path.join(kok, "public/shared/ekler.js"),
  `// Otomatik üretildi: node scripts/ekler.mjs — elle değiştirmeyin.\n// HyperUI (MIT) ek bileşenleri: grafik kartları (Chart.js), düğmeler, ayırıcılar, başlıklar, duyurular, ilerleme çubukları, zaman çizelgeleri.\nexport const EKLER = ${JSON.stringify(EKLER, null, 0).replace(/\},\{/g, "},\n{")};\n`);
const say = EKLER.reduce((o, e) => ((o[e.bolum] = (o[e.bolum] || 0) + 1), o), {});
console.log("ek bileşenler:", EKLER.length, say);
