import { PALETLER } from "./renkler.js";
// Tasarım yönleri: bir tasarımcının bir işe başlarken kurduğu "sanat yönü".
// Her yön, farklı kütüphanelerden gelen bileşenleri tek elden çıkmış gibi gösterecek kararları içerir:
// yazı tipi çifti, renk sistemi (nötr ton + marka rengi), köşe ve gölge dili, boşluk ritmi, düğme biçimi,
// bölüm zemini sırası ve simge kullanımı. Hepsi CSS değişkenleriyle uygulanır (Tailwind v4 renkleri,
// köşeleri, gölgeleri ve yazı boyutlarını değişkenlerle tanımlar).
//
// Yazı tipleri Google Fonts'tan (SIL Open Font License); hepsinde Türkçe karakterler (latin-ext) var.

export const YONLER = {
  editoryal: {
    ad: "Editoryal",
    kisa: "Dergi sayfası gibi: büyük serif başlıklar, köşesiz, çizgilerle ayrılan bölümler, bol beyaz alan.",
    olcut: "Uzun ve düşünülmüş metinler; yayın, mimarlık, tasarım stüdyosu, danışmanlık, kültür-sanat, kişisel marka. Fotoğraf varsa büyük ve sade kullanılır.",
    font: { baslik: "Newsreader", baslikAgirlik: 500, govde: "Instrument Sans", aralik: "-0.02em", satir: 1.05, olcek: 1.15, italikVurgu: true },
    renk: { ton: 75, doygunluk: 0.006, zemin: "oklch(0.992 0.003 85)", varsayilanMarka: "#1f2a44" },
    kose: 0, golge: "yok", bosluk: 0.27,
    dugme: { bicim: "kare", birincil: "murekkep", ikincil: "alti-cizgili" },
    ritim: ["a", "a", "b", "a", "a", "koyu"], ayirici: "cizgi",
    ikon: "numara", gorsel: { kose: 0, filtre: "none" },
    tercih: { hiza: { sol: 2, orta: -1 }, kart: -1.5, koyu: -0.5, bolunmus: 1.5, gorsel: 0.5, ikon: -1, kutuphane: { "Oxbow UI": 1 } },
  },
  zanaat: {
    ad: "Sıcak zanaat",
    kisa: "Elden çıkmış hissi: yumuşak serif başlıklar, sıcak kâğıt zemin, orta yuvarlak köşeler, fotoğrafa yer açan düzen.",
    olcut: "Yerel ve el emeği işler: kahveci, fırın, restoran, seramik, atölye, çiçekçi, butik dükkân. Mekân ve ürün fotoğrafı önemli.",
    font: { baslik: "Young Serif", baslikAgirlik: 400, govde: "Onest", aralik: "-0.01em", satir: 1.12, olcek: 1.05, italikVurgu: false },
    renk: { ton: 60, doygunluk: 0.018, zemin: "oklch(0.975 0.012 80)", varsayilanMarka: "#7a3b1d" },
    kose: 10, golge: "yumusak", bosluk: 0.26,
    dugme: { bicim: "yuvarlak", birincil: "marka", ikincil: "cerceve" },
    ritim: ["a", "b", "a", "b", "marka"], ayirici: "yok",
    ikon: "kaldir", gorsel: { kose: 10, filtre: "saturate(0.95) contrast(1.02)" },
    tercih: { hiza: { sol: 1, orta: 0.5 }, kart: 0, koyu: -1, gorsel: 1.5, ogeGorsel: 0.5, ikon: -1, kutuphane: { "Meraki UI": 0.5, "Tailblocks": 0.5 } },
  },
  teknik: {
    ad: "Teknik ve keskin",
    kisa: "Mühendislik çizimi gibi: grotesk başlıklar, ince çizgiler, küçük köşeler, sıkı ızgara, gölge yok.",
    olcut: "Yazılım, SaaS, fintech, veri, mühendislik, kodlama kursu, teknik hizmet. Rakamlar, adımlar ve fiyat karşılaştırması önemli.",
    font: { baslik: "Schibsted Grotesk", baslikAgirlik: 700, govde: "IBM Plex Sans", aralik: "-0.03em", satir: 1.05, olcek: 1, italikVurgu: false },
    renk: { ton: 250, doygunluk: 0.012, zemin: "oklch(0.995 0.002 250)", varsayilanMarka: "#1d4ed8" },
    kose: 4, golge: "yok", bosluk: 0.245,
    dugme: { bicim: "kare", birincil: "marka", ikincil: "cerceve" },
    ritim: ["a", "b", "a", "b", "koyu"], ayirici: "cizgi",
    ikon: "numara", gorsel: { kose: 4, filtre: "none" },
    tercih: { hiza: { sol: 1.5, orta: 0 }, kart: 0.5, koyu: 0.5, sutun: { 3: 0.5, 4: 1 }, ikon: 0, kutuphane: { "Oxbow UI": 1, "HyperUI": 0.5 } },
  },
  oyunbaz: {
    ad: "Oyunbaz",
    kisa: "Enerjik ve samimi: kalın ve yuvarlak hatlı başlıklar, çok yuvarlak köşeler, kalın çerçeve ve sert gölgeli kartlar.",
    olcut: "Çocuk, evcil hayvan, eğlence, etkinlik, oyun, genç ve renkli markalar, topluluklar. Kısa ve neşeli metinler.",
    font: { baslik: "Bricolage Grotesque", baslikAgirlik: 800, govde: "Figtree", aralik: "-0.035em", satir: 1, olcek: 1.12, italikVurgu: false },
    renk: { ton: 30, doygunluk: 0.02, zemin: "oklch(0.985 0.015 95)", varsayilanMarka: "#e2552d" },
    kose: 22, golge: "sert", bosluk: 0.25,
    dugme: { bicim: "hap", birincil: "marka-sert", ikincil: "cerceve-sert" },
    ritim: ["a", "b", "marka", "a", "b"], ayirici: "yok",
    ikon: "numara", gorsel: { kose: 22, filtre: "saturate(1.08)" },
    tercih: { hiza: { orta: 1, sol: 0 }, kart: 1.5, koyu: -1, ikon: 0.5, kutuphane: { "Meraki UI": 0.5, "Mamba UI": 0.5 } },
  },
  sakin: {
    ad: "Sakin ve zarif",
    kisa: "Butik otel kataloğu gibi: ince ve büyük serif başlıklar, hafif gövde yazısı, çok boşluk, köşesiz, alçak sesli.",
    olcut: "Otel, spa, güzellik salonu, mücevher, moda, düğün, şarap, lüks hizmet. Az ama özenli metin ve güçlü fotoğraf.",
    font: { baslik: "Cormorant Garamond", baslikAgirlik: 500, govde: "Jost", aralik: "-0.01em", satir: 1.02, olcek: 1.25, italikVurgu: true },
    renk: { ton: 50, doygunluk: 0.008, zemin: "oklch(0.97 0.006 70)", varsayilanMarka: "#3f3a33" },
    kose: 0, golge: "yok", bosluk: 0.31,
    dugme: { bicim: "kare", birincil: "murekkep", ikincil: "alti-cizgili" },
    ritim: ["a", "a", "b", "a", "koyu"], ayirici: "yok",
    ikon: "kaldir", gorsel: { kose: 0, filtre: "saturate(0.85) contrast(1.03)" },
    tercih: { hiza: { orta: 1.5, sol: 0.5 }, kart: -1.5, koyu: 0.5, gorsel: 1.5, sutun: { 4: -1 }, ikon: -1.5, kutuphane: { "Oxbow UI": 0.5 } },
  },
  afis: {
    ad: "Cesur afiş",
    kisa: "Sokak afişi gibi: dar ve çok kalın dev başlıklar, renk blokları, yüksek kontrast, köşesiz.",
    olcut: "Festival, konser, spor kulübü, salon, kampanya, gece hayatı, sokak yemeği, sezonluk duyuru. Kısa ve güçlü başlıklar.",
    font: { baslik: "Anton", baslikAgirlik: 400, govde: "Archivo", aralik: "0em", satir: 0.98, olcek: 1.35, italikVurgu: false },
    renk: { ton: 30, doygunluk: 0.005, zemin: "oklch(0.98 0.004 90)", varsayilanMarka: "#d62828" },
    kose: 0, golge: "yok", bosluk: 0.25,
    dugme: { bicim: "kare", birincil: "marka", ikincil: "murekkep" },
    ritim: ["a", "marka", "a", "koyu", "a"], ayirici: "yok",
    ikon: "numara", gorsel: { kose: 0, filtre: "contrast(1.08) saturate(1.1)" },
    tercih: { hiza: { orta: 0.5, sol: 1 }, kart: -0.5, koyu: 1.5, gorsel: 1, ikon: -1, kutuphane: { "Wicked Blocks": 0.5, "Tailblocks": 0.5 } },
  },
  dogal: {
    ad: "Doğal ve yumuşak",
    kisa: "İyi hissettiren: yumuşak serif başlıklar, ferah ve yuvarlak kartlar, toprak tonlu nötrler, hafif gölgeler.",
    olcut: "Sağlık, bakım, terapi dışı iyi yaşam, yoga, organik ürün, bahçe, aile, veteriner, eğitim atölyesi.",
    font: { baslik: "Fraunces", baslikAgirlik: 600, govde: "Outfit", aralik: "-0.02em", satir: 1.08, olcek: 1.05, italikVurgu: true },
    renk: { ton: 140, doygunluk: 0.012, zemin: "oklch(0.985 0.006 120)", varsayilanMarka: "#2f6b4f" },
    kose: 18, golge: "yumusak", bosluk: 0.27,
    dugme: { bicim: "hap", birincil: "marka", ikincil: "yumusak" },
    ritim: ["a", "b", "a", "b", "marka"], ayirici: "yok",
    ikon: "kaldir", gorsel: { kose: 18, filtre: "none" },
    tercih: { hiza: { orta: 1, sol: 0.5 }, kart: 1, koyu: -1, gorsel: 0.5, kutuphane: { "Meraki UI": 0.5 } },
  },
  kurumsal: {
    ad: "Güven veren kurumsal",
    kisa: "Ölçülü ve net: klasik serif başlıklar, sakin grotesk gövde, küçük köşeler, düzenli hizalar, belirgin iletişim.",
    olcut: "Klinik, hukuk bürosu, muhasebe, sigorta, danışmanlık, okul, belediye ya da kurum hizmeti. Güven ve açık bilgi önemli.",
    font: { baslik: "Source Serif 4", baslikAgirlik: 600, govde: "Hanken Grotesk", aralik: "-0.015em", satir: 1.1, olcek: 1, italikVurgu: false },
    renk: { ton: 240, doygunluk: 0.01, zemin: "oklch(0.995 0.002 240)", varsayilanMarka: "#14385c" },
    kose: 6, golge: "ince", bosluk: 0.26,
    dugme: { bicim: "kare", birincil: "marka", ikincil: "cerceve" },
    ritim: ["a", "b", "a", "b", "koyu"], ayirici: "yok",
    ikon: "kaldir", gorsel: { kose: 6, filtre: "none" },
    tercih: { hiza: { sol: 1.5, orta: 0 }, kart: 0.5, koyu: 0, ikon: -0.5, kutuphane: { "HyperUI": 0.5, "Oxbow UI": 0.5 } },
  },
};
export const YON_ADLARI = Object.keys(YONLER);

// ---------------------------------------------------------------- CSS üretimi
// Bileşenlerin kullandığı paletler: nötrler yönün tonuna, renkliler marka rengine bağlanır
const NOTR = PALETLER.filter((p) => ["gray", "slate", "zinc", "neutral", "stone"].includes(p));
const RENKLI = PALETLER.filter((p) => !NOTR.includes(p));
const KADEME = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const ACIKLIK = [0.985, 0.967, 0.928, 0.872, 0.707, 0.556, 0.446, 0.373, 0.269, 0.205, 0.145];
const KARIS = { 50: ["white", 92], 100: ["white", 84], 200: ["white", 68], 300: ["white", 48], 400: ["white", 24], 500: [null, 0], 600: ["black", 12], 700: ["black", 26], 800: ["black", 40], 900: ["black", 52], 950: ["black", 66] };

const notrOlcek = (y, ters) => KADEME.map((k, i) => {
  const L = ters ? ACIKLIK[KADEME.length - 1 - i] : ACIKLIK[i];
  const C = y.renk.doygunluk * (L > 0.9 || L < 0.2 ? 0.6 : 1);
  return `oklch(${L} ${C.toFixed(4)} ${y.renk.ton})`;
});
const markaOlcek = (hex, ters) => KADEME.map((k, i) => {
  const kk = ters ? KADEME[KADEME.length - 1 - i] : k;
  const [m, p] = KARIS[kk];
  return m ? `color-mix(in oklab, ${hex}, ${m} ${p}%)` : hex;
});
/** WCAG göreli parlaklık (0–1) */
export function parlaklik(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const vars = (names, scale) => names.flatMap((n) => KADEME.map((k, i) => `--color-${n}-${k}:${scale[i]};`)).join("");

const GOLGE = {
  yok: { xs: "none", sm: "none", md: "none", lg: "none", xl: "none", "2xl": "none" },
  ince: { xs: "0 1px 0 0 var(--y-cizgi)", sm: "0 1px 2px 0 rgb(0 0 0 / .05)", md: "0 2px 6px -1px rgb(0 0 0 / .08)", lg: "0 6px 16px -4px rgb(0 0 0 / .10)", xl: "0 10px 24px -6px rgb(0 0 0 / .12)", "2xl": "0 18px 40px -12px rgb(0 0 0 / .18)" },
  yumusak: { xs: "0 1px 2px rgb(60 40 20 / .06)", sm: "0 2px 6px rgb(60 40 20 / .07)", md: "0 6px 18px -4px rgb(60 40 20 / .10)", lg: "0 12px 30px -8px rgb(60 40 20 / .14)", xl: "0 18px 44px -12px rgb(60 40 20 / .16)", "2xl": "0 28px 60px -18px rgb(60 40 20 / .22)" },
  sert: { xs: "2px 2px 0 0 var(--y-metin)", sm: "3px 3px 0 0 var(--y-metin)", md: "4px 4px 0 0 var(--y-metin)", lg: "5px 5px 0 0 var(--y-metin)", xl: "6px 6px 0 0 var(--y-metin)", "2xl": "8px 8px 0 0 var(--y-metin)" },
};
const YAZI = { "2xl": 1.5, "3xl": 1.875, "4xl": 2.25, "5xl": 3, "6xl": 3.75, "7xl": 4.5, "8xl": 6, "9xl": 8 };

export function fontUrl(y) {
  const fam = (f, w) => `family=${f.replace(/ /g, "+")}:${w}`;
  const g = y.font;
  const govdeAg = g.govde === "Jost" ? "wght@300;400;500;600" : "wght@400;500;600;700";
  const baslikAg = g.baslik === "Anton" || g.baslik === "Young Serif" ? "wght@400" : g.italikVurgu ? `ital,wght@0,${g.baslikAgirlik};1,${g.baslikAgirlik}` : `wght@${g.baslikAgirlik}`;
  return `https://fonts.googleapis.com/css2?${fam(g.baslik, baslikAg)}&${fam(g.govde, govdeAg)}&display=swap`;
}

function dugmeCss(y) {
  const d = y.dugme;
  const r = d.bicim === "hap" ? "999px" : d.bicim === "yuvarlak" ? `${Math.max(8, y.kose)}px` : `${Math.min(y.kose, 4)}px`;
  const temel = `display:inline-flex;align-items:center;justify-content:center;gap:.5em;border-radius:${r};font-family:var(--font-sans);font-weight:600;font-size:.95rem;line-height:1.2;letter-spacing:0;text-transform:none;padding:.8em 1.35em;text-decoration:none;transition:background-color .15s,color .15s,box-shadow .15s,transform .15s;`;
  const bicim = {
    marka: "background:var(--y-marka);color:var(--y-marka-ustu);border:1px solid var(--y-marka);",
    "marka-sert": "background:var(--y-marka);color:var(--y-marka-ustu);border:2px solid var(--y-metin);box-shadow:3px 3px 0 0 var(--y-metin);",
    murekkep: "background:var(--y-metin);color:var(--y-zemin);border:1px solid var(--y-metin);",
    cerceve: "background:transparent;color:var(--y-metin);border:1px solid color-mix(in oklab, var(--y-metin), transparent 70%);",
    "cerceve-sert": "background:var(--y-zemin);color:var(--y-metin);border:2px solid var(--y-metin);box-shadow:3px 3px 0 0 var(--y-metin);",
    yumusak: "background:color-mix(in oklab, var(--y-marka), transparent 88%);color:var(--y-metin);border:1px solid transparent;",
    "alti-cizgili": "background:transparent;color:var(--y-metin);border:0;border-bottom:1px solid currentColor;border-radius:0;padding:.35em 0;",
  };
  // fiyat kartlarındaki düğmeler: alt çizgili biçim kart içinde düğme gibi durmaz, çerçeveye döner; öne çıkan planda birincil biçim
  const kartIkincil = d.ikincil === "alti-cizgili" ? "cerceve" : d.ikincil;
  const kart = "outline:0;height:auto;min-height:2.6rem;";
  return `[data-r="dugme1"]{${temel}${bicim[d.birincil]}}` +
    `[data-r="dugme2"]{${temel}${bicim[d.ikincil]}}` +
    `[data-r="o-dugme"]{${temel}${bicim[kartIkincil]}${kart}}` +
    `[data-vurgulu] [data-r="o-dugme"]{${bicim[d.birincil]}}` +
    // renkli bant (bileşenin zemini marka rengi): birincil düğme zemin renginde, vurgu metin renginde
    `[data-renkli] [data-r="dugme1"]{background:var(--y-zemin);color:var(--y-marka);border-color:var(--y-zemin)}` +
    `[data-renkli] [data-r="dugme2"]{background:transparent;color:inherit;border-color:currentColor;text-decoration:none}[data-renkli] [data-r="vurgu"]{color:inherit}` +
    `[data-r="dugme1"]:hover,[data-vurgulu] [data-r="o-dugme"]:hover{filter:brightness(1.08)}[data-r="dugme2"]:hover,[data-r="o-dugme"]:hover{opacity:.8}` +
    `[data-r="dugme1"]:focus-visible,[data-r="dugme2"]:focus-visible,[data-r="o-dugme"]:focus-visible,[data-r="menu-oge"]:focus-visible{outline:2px solid var(--y-marka);outline-offset:3px}`;
}

/**
 * Tasarım yönünü bir CSS metnine çevirir.
 * @param {string} ad       yön anahtarı
 * @param {string|null} marka  kullanıcının marka rengi (#rrggbb) ya da null (yönün kendi rengi)
 */
export function yonCss(ad, marka) {
  const y = YONLER[ad];
  const hex = /^#[0-9a-f]{6}$/i.test(marka || "") ? marka : y.renk.varsayilanMarka;
  const N = notrOlcek(y, false);
  const NT = notrOlcek(y, true);
  const M = markaOlcek(hex, false);
  const MT = markaOlcek(hex, true);
  const radius = (k) => (k === 0 ? "0px" : `${k}px`);
  const r = y.kose;
  const g = GOLGE[y.golge];
  const f = y.font;
  const stack = (n, serif) => `"${n}", ${serif ? "ui-serif, Georgia, serif" : "ui-sans-serif, system-ui, sans-serif"}`;
  const serifBaslik = /Serif|Newsreader|Cormorant|Fraunces|Garamond/.test(f.baslik);
  const markaUstu = parlaklik(hex) > 0.45 ? N[10] : "#ffffff"; // marka zemini üstünde okunur metin

  const kok = [
    `--y-zemin:${y.renk.zemin};--y-yuzey:${N[1]};--y-metin:${N[10]};--y-soluk:${N[6]};--y-cizgi:${N[2]};`,
    `--y-marka:${hex};--y-marka-ustu:${markaUstu};`,
    `--color-white:var(--y-zemin);--color-black:${N[10]};`,
    vars(NOTR, N), vars(RENKLI, M),
    `--font-sans:${stack(f.govde, false)};--y-font-baslik:${stack(f.baslik, serifBaslik)};`,
    `--radius-xs:${radius(Math.min(r, 2))};--radius-sm:${radius(Math.round(r * 0.5))};--radius-md:${radius(Math.round(r * 0.75))};--radius-lg:${radius(r)};--radius-xl:${radius(Math.round(r * 1.25))};--radius-2xl:${radius(Math.round(r * 1.5))};--radius-3xl:${radius(Math.round(r * 1.8))};`,
    Object.entries(g).map(([k, v]) => `--shadow-${k}:${v};`).join(""),
    `--spacing:${y.bosluk}rem;`,
    Object.entries(YAZI).map(([k, v]) => `--text-${k}:${(v * f.olcek).toFixed(3)}rem;`).join(""),
  ].join("");
  // Koyu ve marka zeminlerinde nötr ölçek tersine döner: açık tonlar (kart zeminleri) zeminden biraz açık,
  // koyu tonlar (metin) açık olur. Böylece açık tasarlanmış bir bileşen koyu zeminde de okunur kalır.
  const tersOlcek = (zemin, metin) => KADEME.map((k, i) => {
    if (i <= 3) return `color-mix(in oklab, ${zemin}, white ${[5, 8, 13, 20][i]}%)`;
    if (i <= 6) return `color-mix(in oklab, ${zemin}, ${metin} ${[38, 55, 68][i - 4]}%)`;
    return `color-mix(in oklab, ${zemin}, ${metin} ${[80, 90, 96, 100][i - 7]}%)`;
  });
  const kz = N[10];
  const kMetin = `oklch(0.97 0.006 ${y.renk.ton})`;
  const koyu = [
    `--y-zemin:${kz};--y-yuzey:color-mix(in oklab, ${kz}, white 6%);--y-metin:${kMetin};--y-soluk:color-mix(in oklab, ${kz}, ${kMetin} 68%);--y-cizgi:color-mix(in oklab, ${kz}, white 16%);`,
    `--color-white:var(--y-zemin);--color-black:${kMetin};`,
    vars(NOTR, tersOlcek(kz, kMetin)), vars(RENKLI, MT),
  ].join("");
  const mz = `color-mix(in oklab, ${hex}, black 22%)`;
  const markaZemin = [
    `--y-zemin:${mz};--y-yuzey:color-mix(in oklab, ${hex}, black 10%);--y-metin:${kMetin};--y-soluk:color-mix(in oklab, ${hex}, white 72%);--y-cizgi:color-mix(in oklab, ${hex}, white 25%);`,
    `--y-marka:${kMetin};--y-marka-ustu:color-mix(in oklab, ${hex}, black 35%);`,
    `--color-white:var(--y-zemin);--color-black:${kMetin};`,
    vars(NOTR, tersOlcek(mz, kMetin)), vars(RENKLI, MT),
  ].join("");

  const baslik = `font-family:var(--y-font-baslik);font-weight:${f.baslikAgirlik};letter-spacing:${f.aralik};line-height:${f.satir};text-wrap:balance;font-optical-sizing:auto;`;
  return [
    `:root{${kok}}`,
    `body{margin:0;font-family:var(--font-sans);background:var(--y-zemin);color:var(--y-metin);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}`,
    `[data-zemin]{background-color:var(--y-zemin);color:var(--y-metin)}`,
    `[data-zemin="b"]{--y-zemin:var(--y-yuzey);--color-white:var(--y-yuzey);--y-yuzey:${N[2]}}`,
    `[data-zemin="koyu"]{${koyu}}`,
    `[data-zemin="marka"]{${markaZemin}}`,
    y.ayirici === "cizgi" ? `[data-zemin]+[data-zemin]{border-top:1px solid var(--y-cizgi)}` : "",
    // tipografi: hangi kütüphaneden gelirse gelsin başlıklar aynı elden
    `h1,h2,h3,[data-r="baslik"],[data-r="o-deger"],[data-r="o-fiyat"],[data-r="logo"]{${baslik}}`,
    `[data-r="o-baslik"],h4,h5{font-family:${serifBaslik && y.font.olcek >= 1.1 ? "var(--y-font-baslik)" : "var(--font-sans)"};font-weight:${serifBaslik && y.font.olcek >= 1.1 ? f.baslikAgirlik : 600};letter-spacing:${serifBaslik ? "-0.01em" : "-0.005em"};text-wrap:balance}`,
    `[data-r="metin"],[data-r="o-metin"],[data-r="o-cevap"],[data-r="o-aciklama"]{text-wrap:pretty;max-width:68ch}`,
    `[data-r="logo"]{font-size:1.25rem;letter-spacing:${f.aralik};color:var(--y-metin);text-decoration:none}`,
    `[data-r="menu-oge"]{font-weight:500;color:var(--y-metin);text-decoration:none}[data-r="menu-oge"]:hover{color:var(--y-marka)}`,
    `[data-r="vurgu"]{color:${f.italikVurgu ? "inherit" : "var(--y-marka)"};font-style:${f.italikVurgu ? "italic" : "normal"};text-decoration:none;background:none}`,
    `[data-r="o-alinti"]{font-family:${serifBaslik ? "var(--y-font-baslik)" : "var(--font-sans)"};${serifBaslik ? "font-size:1.15em;line-height:1.45;" : ""}}`,
    `[data-r="o-deger"],[data-r="o-fiyat"]{font-variant-numeric:lining-nums proportional-nums}`,
    `[data-r="o-fiyat"]{font-size:clamp(1.9rem,3.2vw,2.6rem);line-height:1.05;color:inherit;white-space:nowrap}[data-r="o-donem"]{font-family:var(--font-sans);font-size:.95rem;font-weight:400;opacity:.7;letter-spacing:0}`,
    `[data-r="o-deger"]{font-size:clamp(2.2rem,4vw,3.25rem);line-height:1}`,
    dugmeCss(y),
    `img{border-radius:${radius(y.gorsel.kose)};filter:${y.gorsel.filtre}}`,
    `[style*="background-image"]{border-radius:${radius(y.gorsel.kose)}}`,
    y.golge === "sert" ? `[data-zemin] [class*="shadow"]:not([data-r]){border:2px solid var(--y-metin)}` : "",
    `a{text-underline-offset:.2em}`,
    `::selection{background:color-mix(in oklab, var(--y-marka), transparent 70%)}`,
    `@media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}`,
  ].filter(Boolean).join("\n");
}
