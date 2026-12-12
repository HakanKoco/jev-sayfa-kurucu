// Yuva işaretleme: temizlenmiş bir bileşende içeriğin gireceği yerleri data-y özniteliğiyle işaretler,
// sonra bileşenin bütün özgün metnini siler (yerine ⟦rol⟧ belirteci koyar). İşaretlenemeyen metin ⟦x⟧ olur
// ve doldurma sırasında budanır. Ayrıca bileşenin yerleşim özelliklerini (hizalama, sütun, kart, koyu zemin…) çıkarır.
//
// Bölüm-düzeyi roller:  baslik, vurgu, metin, dugme1, dugme2, gorsel, gorsel-bg, logo, menu, menu-oge, telif, baglantilar, bag
// Liste: liste (kapsayıcı), oge (her öğe; ilk öğe kalıp olur)
// Öğe rolleri: o-baslik, o-metin, o-ikon, o-gorsel, o-numara, o-deger, o-etiket, o-ad, o-fiyat, o-donem, o-aciklama,
//              o-maddeler, o-madde, o-dugme, o-rozet, o-soru, o-cevap, o-alinti, o-unvan

const TEXT_SKIP = new Set(["SVG", "PATH", "G", "CIRCLE", "RECT", "LINE", "POLYLINE", "POLYGON", "DEFS", "USE", "ELLIPSE", "STOP", "LINEARGRADIENT", "CLIPPATH", "MASK"]);
const tag = (e) => e.tagName.toUpperCase();
const cls = (e) => e.getAttribute("class") || "";
const directText = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(" ").replace(/\s+/g, " ").trim();
const allText = (e) => (e.textContent || "").replace(/\s+/g, " ").trim();
const inSvg = (e) => Boolean(e.closest && e.closest("svg"));
const leaves = (root) => [root, ...root.querySelectorAll("*")].filter((e) => !TEXT_SKIP.has(tag(e)) && !inSvg(e) && directText(e));
const depth = (e) => { let d = 0; while (e.parentElement) { d++; e = e.parentElement; } return d; };
const isHeading = (e) => /^H[1-6]$/.test(tag(e));
const BIG = /\b(?:[a-z]+:)?text-(lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl|\[)/;
const BOLD = /\bfont-(medium|semibold|bold|extrabold|black)\b/;
const titleish = (e) => isHeading(e) || ["DT", "STRONG", "B", "SUMMARY"].includes(tag(e)) || ((BOLD.test(cls(e)) || BIG.test(cls(e))) && allText(e).length <= 80);
// Belge sırası. linkedom'un belge sırası karşılaştırması öncekileri de "sonra" sayıyor; bu yüzden sıra elle bulunur.
const _sira = new WeakMap();
const sirasi = (e) => {
  const doc = e.ownerDocument;
  let m = _sira.get(doc);
  if (!m || !m.has(e)) { m = new Map([...doc.querySelectorAll("*")].map((x, i) => [x, i])); _sira.set(doc, m); }
  return m.get(e);
};
/** b, a'dan sonra mı geliyor (a'nın içindekiler de sonra sayılır, DOM'daki gibi) */
const sonraGelir = (a, b) => sirasi(b) > sirasi(a);
/** b, a'dan önce mi geliyor (a'yı içerenler de önce sayılır) */
const onceGelir = (a, b) => sirasi(b) < sirasi(a);
const buttonish = (e) => (tag(e) === "A" || tag(e) === "BUTTON") && allText(e).length > 0 && allText(e).length <= 40;
const iconOnly = (e) => (tag(e) === "A" || tag(e) === "BUTTON") && !allText(e) && e.querySelector("svg, img");
const priceish = (t) => /(\$|€|£|₺|\bUSD\b|\bTL\b)\s?\d|\d\s?(\$|€|£|₺)|^\s*\d{1,5}([.,]\d+)?\s*$|\/\s?(mo|month|yr|year|ay|yıl)/i.test(t);
const numberish = (t) => /^[\s$€£₺+~<>#]*[\d.,]+\s*[%+kKmMbB×x]*\+?\s*$/.test(t) || /^\d+(\.\d+)?[kKmMbB%+]+$/.test(t);
const isImg = (e) => tag(e) === "IMG" || e.hasAttribute("data-arka-gorsel");

function mark(e, role) {
  if (e && !e.hasAttribute("data-y")) e.setAttribute("data-y", role);
  return e;
}
const marked = (root, role) => (root.getAttribute("data-y") === role ? root : root.querySelector(`[data-y="${role}"]`));
const outside = (e, container) => !container || !container.contains(e);

/** Tekrarlanan öğe grubunu bulur. itemOk(öğe) → bool. En çok geçerli öğeye sahip, eşitlikte en sığ grup seçilir. */
function findListe(root, itemOk, min = 2) {
  let best = null;
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (TEXT_SKIP.has(tag(el)) || inSvg(el)) continue;
    const kids = [...el.children].filter((k) => !TEXT_SKIP.has(tag(k)));
    const byTag = {};
    for (const k of kids) (byTag[tag(k)] ||= []).push(k);
    for (const group of Object.values(byTag)) {
      if (group.length < min) continue;
      const ok = group.filter(itemOk);
      if (ok.length < min || ok.length < group.length * 0.6) continue;
      // gerçek liste öğeleri genelde aynı sınıfları taşır; başlık bloğu + ızgara gibi ikililer taşımaz
      const same = new Set(group.map((g) => cls(g))).size === 1 ? 50 : 0;
      const score = ok.length * 100 + same - depth(el);
      if (!best || score > best.score) best = { score, container: el, items: ok, all: group };
    }
  }
  return best;
}

// ---------------------------------------------------------------- öğe doğrulayıcıları (özgün metinle çalışır)
const T = (e) => leaves(e);
const OK = {
  ozellik: (e) => {
    const L = T(e);
    const titles = L.filter(titleish);
    return L.length >= 1 && L.length <= 5 && titles.length >= 1 && titles.length <= 2 && e.querySelectorAll("h1,h2,h3,h4").length <= 1 && e.querySelectorAll("img").length <= 1 && e.querySelectorAll("li").length < 3;
  },
  adim: (e) => OK.ozellik(e),
  rakam: (e) => { const L = T(e); return L.length >= 1 && L.length <= 4 && L.some((l) => numberish(directText(l))) && !e.querySelector("img") && e.querySelectorAll("h1,h2,h3").length <= 1; },
  fiyat: (e) => { const L = T(e); return L.filter((l) => priceish(directText(l)) || priceish(allText(l))).length >= 1 && L.length >= 2 && !e.querySelector("h1"); },
  sss: (e) => {
    const L = T(e);
    if (tag(e) === "DETAILS") return Boolean(e.querySelector("summary"));
    return L.length >= 2 && L.length <= 4 && L.some(titleish) && !e.querySelector("img") && e.querySelectorAll("h1,h2,h3,h4").length <= 1;
  },
  yorum: (e) => { const L = T(e); return L.length >= 2 && L.length <= 6 && L.some((l) => directText(l).length >= 40) && !e.querySelector("h1"); },
  ekip: (e) => { const L = T(e); return L.length >= 1 && L.length <= 5 && e.querySelectorAll("img").length <= 1 && e.querySelectorAll("h1,h2,h3,h4").length <= 1 && L.every((l) => directText(l).length < 200); },
  galeri: (e) => e.querySelectorAll("img, [data-arka-gorsel]").length === 1 && T(e).length <= 3,
  link: (e) => { const n = (tag(e) === "A" ? 1 : 0) + e.querySelectorAll("a").length; return n === 1 && allText(e).length > 0 && allText(e).length < 40; },
};

// ---------------------------------------------------------------- öğe içi roller
function itemRoles(item, kind) {
  const L = T(item);
  const titles = L.filter(titleish);
  const taken = new Set();
  const take = (e, role) => { if (e && !taken.has(e)) { taken.add(e); mark(e, role); } return e; };
  const img = item.querySelector("img, [data-arka-gorsel]");
  if (kind === "ozellik" || kind === "adim") {
    const num = L.find((l) => /^(0?\d{1,2}|step\s*\d+|adım\s*\d+)\.?$/i.test(directText(l)));
    if (num) take(num, "o-numara");
    const tt = take(titles.find((t) => !taken.has(t)), "o-baslik");
    // açıklama: başlıktan sonra gelen, küçük büyük-harf etiketi olmayan en uzun metin
    const etiket = (l) => /\b(uppercase|tracking-wide|tracking-wider|text-xs)\b/.test(cls(l));
    const sonra = L.filter((l) => !taken.has(l) && (!tt || sonraGelir(tt, l)) && !etiket(l));
    const aday = (sonra.length ? sonra : L.filter((l) => !taken.has(l) && !etiket(l))).sort((a, b) => directText(b).length - directText(a).length)[0];
    take(aday, "o-metin");
    const svg = item.querySelector("svg");
    if (svg) mark(svg.parentElement && svg.parentElement !== item && !allText(svg.parentElement) ? svg.parentElement : svg, "o-ikon");
    if (img) mark(img, "o-gorsel");
    return Boolean(marked(item, "o-baslik"));
  }
  if (kind === "rakam") {
    take(L.find((l) => numberish(directText(l))), "o-deger");
    take(L.find((l) => !taken.has(l)), "o-etiket");
    return Boolean(marked(item, "o-deger"));
  }
  if (kind === "fiyat") {
    const price = L.find((l) => priceish(directText(l))) || L.find((l) => priceish(allText(l)));
    take(price, "o-fiyat");
    // dönem: fiyat öğesinin içinde ya da hemen yanında "/month"
    const per = L.find((l) => l !== price && /^\/?\s*(per\s+)?(mo|month|monthly|yr|year|yearly|user|ay|yıl)\b/i.test(directText(l).replace(/^\//, "")) );
    take(per, "o-donem");
    // paket özellik listesi: ul/li ya da tek satırlık metinlerden oluşan tekrar eden satırlar
    let rows = null;
    for (const el of [item, ...item.querySelectorAll("*")]) {
      if (TEXT_SKIP.has(tag(el)) || inSvg(el)) continue;
      const byTag = {};
      for (const k of el.children) (byTag[tag(k)] ||= []).push(k);
      for (const grp of Object.values(byTag)) {
        const good = grp.filter((k) => leaves(k).length === 1 && allText(k).length > 0 && allText(k).length < 90 && !priceish(allText(k)) && !k.querySelector("a,button"));
        if (good.length >= 2 && good.length === grp.length && (!rows || good.length > rows.items.length)) rows = { el, items: good };
      }
    }
    if (rows) {
      mark(rows.el, "o-maddeler");
      mark(rows.items[0], "o-madde");
      rows.items.slice(1).forEach((x) => x.setAttribute("data-y", "o-madde-fazla"));
      L.filter((l) => rows.el.contains(l)).forEach((l) => taken.add(l));
    }
    const btn = [...item.querySelectorAll("a, button")].find(buttonish);
    if (btn) { mark(btn, "o-dugme"); L.filter((l) => btn.contains(l)).forEach((l) => taken.add(l)); }
    const badge = L.find((l) => !taken.has(l) && /\b(rounded-full|uppercase|absolute|badge)\b/.test(cls(l)) && directText(l).length < 20 && l !== price);
    if (badge) { take(badge, "o-rozet"); }
    take(titles.find((t) => !taken.has(t) && !(price && (price.contains(t) || t.contains(price)))), "o-ad");
    if (!marked(item, "o-ad")) take(L.find((l) => !taken.has(l) && !(price && price.contains(l))), "o-ad");
    take(L.find((l) => !taken.has(l) && !(price && price.contains(l)) && directText(l).length > 20), "o-aciklama");
    return Boolean(marked(item, "o-fiyat") && marked(item, "o-ad"));
  }
  if (kind === "sss") {
    const q = item.querySelector("summary") ? leaves(item.querySelector("summary"))[0] || item.querySelector("summary") : titles[0] || L[0];
    take(q, "o-soru");
    take(L.find((l) => !taken.has(l) && !(q && q.contains(l))), "o-cevap");
    return Boolean(marked(item, "o-soru") && marked(item, "o-cevap"));
  }
  if (kind === "yorum") {
    const quote = [...L].sort((a, b) => directText(b).length - directText(a).length)[0];
    take(quote, "o-alinti");
    const rest = L.filter((l) => l !== quote);
    take(rest.find((l) => titleish(l) || BOLD.test(cls(l))) || rest[0], "o-ad");
    take(rest.find((l) => !taken.has(l)), "o-unvan");
    if (img && tag(img) === "IMG") mark(img, "o-gorsel");
    return Boolean(marked(item, "o-alinti") && marked(item, "o-ad"));
  }
  if (kind === "ekip") {
    take(titles[0] || L[0], "o-ad");
    take(L.find((l) => !taken.has(l)), "o-unvan");
    take(L.find((l) => !taken.has(l)), "o-metin");
    if (img) mark(img, "o-gorsel");
    return Boolean(marked(item, "o-ad"));
  }
  if (kind === "galeri") {
    mark(img, "o-gorsel");
    take(L[0], "o-aciklama");
    return Boolean(img);
  }
  return false;
}

// ---------------------------------------------------------------- bölüm düzeyi
function headingRoles(root, liste) {
  const hs = [...root.querySelectorAll("h1,h2,h3")].filter((h) => outside(h, liste));
  const h = hs.find((x) => tag(x) === "H1") || hs.find((x) => tag(x) === "H2") || hs[0] || [...root.querySelectorAll("p,span,div")].find((x) => outside(x, liste) && BIG.test(cls(x)) && directText(x));
  if (!h) return null;
  mark(h, "baslik");
  // başlıktaki renkli/kalın parça → vurgu
  const v = [...h.querySelectorAll("span,strong,em,b,mark")].find((s) => directText(s) && s.children.length === 0);
  if (v) mark(v, "vurgu");
  // başlığın üstündeki küçük etiket (eyebrow/kicker) işaretlenmez: budanır
  // başlıktan sonraki ilk paragraf → metin
  const after = leaves(root).filter((l) => outside(l, liste) && !h.contains(l) && !l.hasAttribute("data-y") && sonraGelir(h, l) && !buttonish(l) && !l.closest("a,button") && directText(l).length > 25);
  if (after[0]) mark(after[0], "metin");
  return h;
}
function buttonRoles(root, liste, max = 2) {
  const h = marked(root, "baslik");
  // düğmeler başlıktan sonra gelir; başlığın üstündeki hap biçimli bağlantılar rozettir (budanır)
  // uygulama mağazası rozetleri (simge + "GET IT ON" + "Google Play" gibi iki satır) düğme sayılmaz
  const rozet = (b) => b.querySelector("svg, img") && [...b.querySelectorAll("span, p, div")].filter((x) => directText(x)).length >= 2;
  const btns = [...root.querySelectorAll("a, button")].filter((b) => outside(b, liste) && !b.hasAttribute("data-y") && !b.closest("[data-y]") && buttonish(b) && !rozet(b) && (!h || sonraGelir(h, b)));
  if (!btns.length) return 0;
  // ikinci düğme birincinin yanında durmalı (aynı ya da bir üst kap); başka bir köşedeki bağlantı ikinci düğme değildir
  const yakin = (a, b) => a.parentElement === b.parentElement || a.parentElement?.parentElement === b.parentElement?.parentElement;
  const secilen = [btns[0], ...btns.slice(1).filter((b) => yakin(btns[0], b))].slice(0, max);
  secilen.forEach((b, i) => mark(b, `dugme${i + 1}`));
  return secilen.length;
}
// Görselin büyüklük tahmini: avatar ve logo gibi küçük görseller ana görsel sayılmaz
function gorselBoyu(i) {
  const c = cls(i);
  if (/\b(rounded-full|size-(\d|1[0-6])\b|w-(\d|1[0-6])\b|h-(\d|1[0-6])\b|max-h-(\d|1[0-2])\b)/.test(c)) return 0;
  let p = 1;
  if (/\b(w-full|h-full|size-full|object-cover|aspect-|min-h-)/.test(c)) p += 2;
  const w = +i.getAttribute("width") || 0;
  if (w >= 400) p += 2;
  if (w && w < 120) return 0;
  return p;
}
/** Yerleşimde yer kaplayan görsel mi? Yuvarlak da olsa sabit büyük ölçülü ya da kesirli genişlikli görseller büyüktür. */
function buyukGorsel(i) {
  const c = cls(i);
  if (/(?:^|\s)(?:[a-z]+:)?(?:w|h|size)-(?:\[(?:[1-9]\d+)rem\]|[4-9]\d|\d{3})(?=\s|$)/.test(c)) return true;
  if (/(?:^|\s)(?:[a-z]+:)?w-\d\/\d(?=\s|$)/.test(c)) return true;
  return gorselBoyu(i) >= 3;
}
function imageRole(root, liste) {
  const im = [...root.querySelectorAll("img, [data-arka-gorsel]")].filter((i) => outside(i, liste) && !i.hasAttribute("data-y"));
  if (!im.length) return null;
  const bg = im.find((i) => i.hasAttribute("data-arka-gorsel"));
  if (bg) return mark(bg, "gorsel-bg");
  const best = im.map((i) => [i, gorselBoyu(i)]).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1])[0];
  return best ? mark(best[0], "gorsel") : null;
}
// Görünen metin: ekran okuyucuya özel (sr-only) metin sayılmaz
const visText = (e) => {
  const c = e.cloneNode(true);
  c.querySelectorAll(".sr-only, svg").forEach((x) => x.remove());
  return (c.textContent || "").replace(/\s+/g, " ").trim();
};
function linkGroups(root) {
  const groups = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (TEXT_SKIP.has(tag(el)) || inSvg(el)) continue;
    const kids = [...el.children];
    const links = kids.filter((k) => OK.link(k) && visText(k));
    if (links.length >= 2 && links.length >= kids.length * 0.7) groups.push({ el, links });
  }
  // iç içe gruplarda en içtekini tut
  return groups.filter((g) => !groups.some((o) => o !== g && g.el.contains(o.el) && o.links.length >= 2));
}
function navRoles(root) {
  // yalnızca simgeden ya da ekran okuyucu metninden oluşan düğmeler (hamburger menü) atılır
  root.querySelectorAll("button, a").forEach((b) => { if (!visText(b) && !b.querySelector("img")) { if (tag(b) === "BUTTON") b.remove(); } });
  const groups = linkGroups(root);
  if (!groups.length) return false;
  const g = groups[0]; // belge sırasında ilk grup: masaüstü menüsü
  const texts = new Set(g.links.map(visText));
  // mobil menü kopyalarını at
  groups.slice(1).forEach((o) => { if (o.links.filter((l) => texts.has(visText(l))).length >= o.links.length / 2) o.el.remove(); });
  mark(g.el, "menu");
  mark(g.links[0], "menu-oge");
  g.links.slice(1).forEach((x) => x.setAttribute("data-y", "fazla"));
  const before = [...root.querySelectorAll("a, span, p, div, strong")].filter((e) => !g.el.contains(e) && onceGelir(g.el, e) && !e.querySelector("ul, nav"));
  const logo = before.find((e) => tag(e) === "A" || (directText(e) && directText(e).length < 40) || (e.querySelector("svg, img") && !e.querySelector("a")));
  if (!logo) return false;
  mark(logo, "logo");
  const btn = [...root.querySelectorAll("a, button")].find((b) => !g.el.contains(b) && b !== logo && !b.contains(logo) && !logo.contains(b) && visText(b) && visText(b).length <= 30);
  if (btn) mark(btn, "dugme1");
  return true;
}
function footerRoles(root) {
  root.querySelectorAll("a").forEach((a) => { if (!allText(a)) a.remove(); }); // sosyal medya simgeleri
  const inner = linkGroups(root);
  if (inner.length) {
    const g = inner[0];
    mark(g.el, "baglantilar");
    mark(g.links[0], "bag");
    g.links.slice(1).forEach((x) => x.setAttribute("data-y", "fazla"));
  }
  const L = leaves(root).filter((l) => !l.closest("[data-y='baglantilar']"));
  const copy = L.find((l) => /©|&copy;|copyright|all rights|\b20\d\d\b/i.test(directText(l)));
  if (copy) mark(copy, "telif");
  const logo = [...root.querySelectorAll("a, span, p, div")].find((e) => !e.closest("[data-y]") && (e.querySelector("svg, img") || (directText(e) && directText(e).length < 30 && BOLD.test(cls(e)))) && !(e.closest("ul,nav")));
  if (logo) mark(logo, "logo");
  const desc = L.find((l) => !l.hasAttribute("data-y") && !l.closest("[data-y]") && directText(l).length > 30 && !isHeading(l) && !BIG.test(cls(l)));
  if (desc) mark(desc, "metin");
  return Boolean(copy || desc || inner.length);
}

// ---------------------------------------------------------------- bölüm türleri
export const KATEGORI_BOLUM = {
  ust: ["headers", "navbars", "header", "navigation"],
  giris: ["banners", "heros", "marketing-heros", "hero", "headers-left", "headers-right", "headers-center"],
  ozellikler: ["feature-grids", "features", "bento-grids", "feature", "content", "grids", "sections"],
  adimlar: ["steps", "timeline", "step"],
  rakamlar: ["stats", "statistic"],
  fiyatlar: ["pricing"],
  sss: ["faqs", "faq"],
  cagri: ["ctas", "cta", "call-to-action"],
  alt: ["footers", "footer"],
  yorumlar: ["testimonials", "testimonial"],
  ekip: ["team-sections", "teams", "team"],
  galeri: ["gallery", "portfolio"],
};
const LISTE_TURU = { ozellikler: "ozellik", adimlar: "adim", rakamlar: "rakam", fiyatlar: "fiyat", sss: "sss", yorumlar: "yorum", ekip: "ekip", galeri: "galeri" };

/** Bileşeni yerinde işaretler. Başarısızsa null, başarılıysa yerleşim özellikleri döner. */
export function isaretle(root, bolum) {
  if (bolum === "ust") {
    if (!navRoles(root)) return null;
  } else if (bolum === "alt") {
    if (!footerRoles(root)) return null;
  } else if (bolum === "giris" || bolum === "cagri") {
    // giriş içine gömülü gezinme menüsünü at (ayrı "ust" bölümümüz var)
    root.querySelectorAll("nav, header").forEach((n) => { if (n !== root && n.querySelectorAll("a").length >= 2) n.remove(); });
    // giriş içindeki logo/istatistik listeleri budanır (işaretlenmez)
    if (!headingRoles(root, null)) return null;
    buttonRoles(root, null, 2);
    imageRole(root, null);
  } else {
    const kind = LISTE_TURU[bolum];
    const L = findListe(root, OK[kind], bolum === "fiyatlar" ? 1 : 2);
    if (!L) return null;
    mark(L.container, "liste");
    let okCount = 0;
    for (const it of L.all) {
      mark(it, "oge");
      if (itemRoles(it, kind)) okCount++;
    }
    if (okCount < Math.min(2, L.all.length)) return null;
    // öne çıkan fiyat paketi: sınıfları ötekilerden belirgin farklı olan öğe
    if (bolum === "fiyatlar" && L.all.length >= 2) {
      const sig = (e) => cls(e).split(/\s+/).filter((c) => /^(bg|border|ring|shadow|scale|text)-/.test(c)).sort().join(" ");
      const counts = {};
      L.all.forEach((e) => (counts[sig(e)] = (counts[sig(e)] || 0) + 1));
      const odd = L.all.find((e) => counts[sig(e)] === 1 && L.all.length > 2);
      if (odd) odd.setAttribute("data-one-cikan", "");
    }
    headingRoles(root, L.container);
    if (bolum === "galeri" || bolum === "ozellikler") imageRole(root, L.container);
  }
  return ozellikler(root, bolum);
}

/** Yerleşim özellikleri: hizalama, sütun sayısı, kartlı mı, koyu zemin mi, görsel ister mi, kaç öğe vardı */
export function ozellikler(root, bolum) {
  const all = [root, ...root.querySelectorAll("*")];
  const c = all.map(cls).join(" ");
  const h = marked(root, "baslik");
  const centered = h ? Boolean(h.closest(".text-center") || /\btext-center\b/.test(cls(h))) && !/(md|lg):text-left/.test(cls(h.closest(".text-center") || h)) : /\btext-center\b/.test(cls(root));
  const liste = marked(root, "liste");
  const cols = liste ? Math.max(1, ...[...cls(liste).matchAll(/(?:^|\s)(?:(?:sm|md|lg|xl):)?grid-cols-(\d+)/g)].map((m) => +m[1])) : 1;
  const oge = liste ? marked(liste, "oge") : null;
  const card = oge ? /\b(border|shadow|rounded|bg-white|bg-gray-50|bg-gray-100|ring-1|outline)\b/.test(cls(oge)) : false;
  const dark = /\bbg-(gray|slate|zinc|neutral|stone)-(800|900|950)\b|\bbg-black\b|\bbg-(indigo|blue|violet|purple|teal|emerald|brand|foreground)(-[6-9]00)?\b/.test(cls(root)) || /\btext-white\b/.test(cls(root));
  const items = liste ? liste.querySelectorAll(':scope > [data-y="oge"]').length : 0;
  const split = Boolean(h && liste && !liste.contains(h) && /\b(lg|md):(grid-cols-[23]|flex-row)\b/.test(cls(h.parentElement?.parentElement || root)));
  return {
    hiza: centered ? "orta" : "sol",
    sutun: Math.min(cols, 4),
    kart: card,
    koyu: dark,
    gorsel: Boolean(marked(root, "gorsel") || marked(root, "gorsel-bg")),
    arkaGorsel: Boolean(marked(root, "gorsel-bg")),
    ogeGorsel: Boolean(oge && marked(oge, "o-gorsel")),
    ikon: Boolean(oge && marked(oge, "o-ikon")),
    numara: Boolean(oge && marked(oge, "o-numara")),
    madde: items,
    dugme: [1, 2].filter((i) => marked(root, `dugme${i}`)).length,
    bolunmus: split,
    oneCikan: Boolean(root.querySelector("[data-one-cikan]")),
    dolgu: (c.match(/\bpy-(\d+)/) || [0, 0])[1] | 0,
    baslikYuva: Boolean(h),
    // öğe dışına taşan konumlu işaret (zaman çizelgesi numarası): öğeler tek sırada durmalı
    tekSira: Boolean(oge && [...oge.querySelectorAll("*")].some((e) => /(^|\s)((sm|md|lg):)?-top-\d/.test(cls(e)))),
    // yuvası olmayan büyük görsel: doldururken budanır ve yerleşimde boşluk bırakır (avatar ve logolar sayılmaz)
    gizliGorsel: [...root.querySelectorAll("img")].some((i) => !i.hasAttribute("data-y") && buyukGorsel(i)),
    ...gorunus(root, bolum, { h, liste, oge, c }),
  };
}

/**
 * Jev'in adayları birbirinden ayırabilmesi için görünüşe dair ek özellikler: başlık boyu, içerik genişliği,
 * çizgi ve gölge kullanımı, ekranı doldurma; üst menüde menünün yeri, alt bilgide dizilişi.
 */
function gorunus(root, bolum, { h, liste, oge, c }) {
  const boy = (e) => (e ? Math.max(0, ...[...cls(e).matchAll(/(?:^|\s)(?:[a-z0-9]+:)?text-(\d)xl\b/g)].map((m) => +m[1])) : 0);
  // içeriği taşıyan kabın en yakın max-w sınıfı
  const hedef = liste || h || marked(root, "menu") || marked(root, "baglantilar") || root;
  let maxW = "";
  for (let e = hedef; e && !maxW; e = e === root ? null : e.parentElement) {
    const m = cls(e).match(/(?:^|\s)max-w-(xl|2xl|3xl|4xl|5xl|6xl|7xl|screen-[a-z0-9]+|prose|container)\b/);
    if (m) maxW = m[1];
  }
  const genislik = /^(xl|2xl|3xl|prose)$/.test(maxW) ? "dar" : /^(4xl|5xl)$/.test(maxW) ? "orta" : "genis";
  const tekKenar = /(?:^|\s)(?:[a-z]+:)?(border-[tblrxy]|divide-[xy])(?:-\d)?(?=\s|$)/;
  const cizgi = Boolean((liste && tekKenar.test(cls(liste))) || (oge && tekKenar.test(cls(oge))) || /(?:^|\s)border-[tb](?=\s|$)/.test(cls(root)));
  const golge = Boolean(oge && /(?:^|\s)shadow(?:-(?!none)\w+)?(?=\s|$)/.test(cls(oge)));
  const tamEkran = /(?:^|\s)(?:[a-z]+:)?(min-h-screen|h-screen|min-h-\[\d+(?:vh|svh|dvh)\])(?=\s|$)/.test(c);
  const o = { baslikBoyu: boy(h), genislik, cizgi, golge, tamEkran };
  if (bolum === "ust") {
    const menu = marked(root, "menu");
    const logo = marked(root, "logo");
    const kap = (e, re) => e && (re.test(cls(e)) || re.test(cls(e.parentElement || e)));
    o.menuYeri = logo && menu && onceGelir(logo, menu) ? "logo-orta" : kap(menu, /(?:^|\s)(?:[a-z]+:)?(justify-center|mx-auto|left-1\/2)(?=\s|$)/) ? "orta" : kap(menu, /(?:^|\s)(?:[a-z]+:)?(ml-auto|justify-end)(?=\s|$)/) ? "sag" : "yan";
    o.serit = /(?:^|\s)border-b(?=\s|$)/.test(c) ? "cizgi" : /(?:^|\s)shadow(?:-\w+)?(?=\s|$)/.test(cls(root)) ? "golge" : "";
  }
  if (bolum === "alt") {
    const bag = marked(root, "baglantilar");
    o.logo = Boolean(marked(root, "logo"));
    o.aciklama = Boolean(marked(root, "metin"));
    o.dizilis = bag && /(?:^|\s)(?:[a-z]+:)?(flex-col|space-y-\d+|grid)(?=\s|$)/.test(cls(bag)) && !/(?:^|\s)(?:sm|md|lg):flex-row(?=\s|$)/.test(cls(bag)) ? "alt-alta" : "yan-yana";
    const ortali = bag && (/(?:^|\s)justify-center(?=\s|$)/.test(cls(bag)) || bag.closest(".text-center"));
    o.yerlesim = ortali ? "orta" : /(?:^|\s)(?:[a-z]+:)?justify-between(?=\s|$)/.test(c) ? "iki-yan" : "sol";
  }
  return o;
}

/** Özgün metinleri siler: işaretli roller ⟦rol⟧, geri kalan her metin ⟦x⟧ olur. */
export function metinleriSil(root) {
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const seen = new Set();
  for (const n of nodes) {
    if (!n.nodeValue.trim()) continue;
    const host = n.parentElement;
    if (!host || inSvg(host)) continue;
    const r = host.closest("[data-y]");
    const role = r && r.getAttribute("data-y");
    const textRole = role && !["liste", "oge", "menu", "baglantilar", "o-maddeler", "fazla", "o-madde-fazla", "gorsel-bg"].includes(role);
    if (textRole && host === r) {
      // aynı roldeki ilk metin düğümü belirteç olur, ötekiler silinir
      if (seen.has(r)) { n.remove(); continue; }
      seen.add(r);
      n.nodeValue = `⟦${role}⟧`;
    } else if (textRole && host !== r && host.closest("[data-y]") === r) {
      // rol öğesinin içindeki alt öğe (ör. düğme içi span) → rolün metni buraya
      if (seen.has(r)) { n.remove(); continue; }
      seen.add(r);
      n.nodeValue = `⟦${role}⟧`;
    } else {
      n.nodeValue = "⟦x⟧";
    }
  }
}
