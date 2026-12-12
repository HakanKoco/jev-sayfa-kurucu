// Genel doldurucu: yuvaları işaretlenmiş (data-y) bir bileşeni içerikle doldurur, kullanılmayan her şeyi budar.
// Tarayıcıda (DOMParser) ve derleme sırasında (linkedom) aynı kodla çalışır.
// Sonuç: { ok, sorunlar: [] }. ok=false ise bu bileşen bu içerik için kullanılmamalı.

const TOKEN = /⟦[^⟧]*⟧/;
const STIL_ROLLERI = new Set(["baslik", "vurgu", "metin", "dugme1", "dugme2", "o-dugme", "logo", "o-baslik", "o-metin", "o-deger", "o-etiket", "o-fiyat", "o-donem", "o-alinti", "o-soru", "o-cevap", "o-aciklama", "o-ad", "o-unvan"]);
const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];
// Kök öğenin kendisi de bir rol taşıyabilir (ör. bileşenin tamamı bir liste)
const role = (r, y) => (r.getAttribute && r.getAttribute("data-y") === y ? r : $(r, `[data-y="${y}"]`));
const roles = (r, y) => [...(r.getAttribute && r.getAttribute("data-y") === y ? [r] : []), ...$$(r, `[data-y="${y}"]`)];

/** Rol öğesindeki belirteci metinle değiştirir; metin boşsa öğeyi siler. */
function setText(el, text) {
  if (!el) return false;
  if (!text) { el.remove(); return false; }
  const doc = el.ownerDocument;
  const walker = doc.createTreeWalker(el, 4);
  let done = false;
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (!done && TOKEN.test(n.nodeValue)) { n.nodeValue = text; done = true; }
    else if (TOKEN.test(n.nodeValue)) n.remove();
  }
  if (!done) el.append(doc.createTextNode(text));
  return true;
}
function setHeading(el, text, vurgu) {
  if (!el) return false;
  const v = role(el, "vurgu");
  if (v && vurgu && text.includes(vurgu)) {
    const [once, ...rest] = text.split(vurgu);
    const sonra = rest.join(vurgu);
    $$(el, "*").forEach((x) => { if (x !== v && !x.contains(v)) x.remove(); });
    // vurgu dışındaki metin düğümlerini temizle
    const walker = el.ownerDocument.createTreeWalker(el, 4);
    const ns = [];
    while (walker.nextNode()) ns.push(walker.currentNode);
    ns.forEach((n) => { if (!v.contains(n)) n.remove(); });
    v.textContent = vurgu;
    v.before(el.ownerDocument.createTextNode(once));
    v.after(el.ownerDocument.createTextNode(sonra));
    return true;
  }
  if (v) v.remove();
  return setText(el, text);
}
function asLink(el, link) {
  if (!el) return false;
  if (!link || !link.etiket) { el.remove(); return false; }
  let a = el;
  if (el.tagName !== "A") {
    a = el.ownerDocument.createElement("a");
    for (const at of el.attributes) a.setAttribute(at.name, at.value);
    a.append(...el.childNodes);
    el.replaceWith(a);
    if (!/\b(inline-flex|flex|block|inline-block)\b/.test(a.getAttribute("class") || "")) a.classList.add("inline-block");
  }
  a.setAttribute("href", link.adres || "#");
  $$(a, "svg, img").forEach((s) => s.remove()); // düğmeye eklenmiş ok simgeleri ve avatarlar: şablon süsü
  setText(a, link.etiket);
  return true;
}
function setImage(el, src, alt) {
  if (!el) return false;
  if (!src) { el.remove(); return false; }
  if (el.tagName === "IMG") {
    el.setAttribute("src", src);
    el.setAttribute("alt", alt || "");
    el.setAttribute("loading", "lazy");
  } else {
    el.setAttribute("style", `background-image:url("${encodeURI(src).replace(/"/g, "%22")}");background-size:cover;background-position:center`);
    if (alt) { el.setAttribute("role", "img"); el.setAttribute("aria-label", alt); }
  }
  return true;
}

// Tailwind'in derlemeye alması için kullanılan sınıflar (doldurucu bunları dinamik ekler):
// grid-cols-1 grid-cols-2 grid-cols-3 grid-cols-4 sm:grid-cols-2 md:grid-cols-2 md:grid-cols-3 md:grid-cols-4 lg:grid-cols-2 lg:grid-cols-3 lg:grid-cols-4 xl:grid-cols-3 xl:grid-cols-4 inline-block
/** Izgara sütunlarını öğe sayısına göre dengeler: 4 öğe 3 sütunda yarım satır bırakmasın. */
const BP = ["", "sm:", "md:", "lg:", "xl:", "2xl:"];

/** Öğenin dışına taşan konumlu bir işaret (zaman çizelgesi numarası gibi) varsa öğeler tek sırada durmalı */
const tekSira = (liste) => $$(liste, '[class*="-top-"]').some((e) => /(^|\s)((sm|md|lg):)?-top-\d/.test(e.getAttribute("class") || ""));

function balanceGrid(liste, n) {
  const c = liste.getAttribute("class") || "";
  if (!/grid-cols-\d/.test(c)) return;
  const max = Math.max(...[...c.matchAll(/grid-cols-(\d+)/g)].map((m) => +m[1]));
  const tek = tekSira(liste);
  let cols = max;
  if (tek) cols = Math.min(n, 4);
  else if (n === 3 && max === 2) cols = 3; // 3 öğe 2 sütunda bir öğe tek kalır
  else if (n <= max) cols = n;
  else if (n % max !== 0) cols = [4, 3, 2].find((k) => k <= Math.max(max, 2) && n % k === 0) || max;
  const out = c.replace(/(^|\s)((?:sm|md|lg|xl|2xl):)?grid-cols-(\d+)/g, (m, sp, bp, v) => {
    if (+v === 1) return m;
    const val = tek && bp ? cols : !bp ? Math.min(+v, cols) : bp === "sm:" || bp === "md:" ? Math.min(2, cols) : cols;
    return `${sp}${bp || ""}grid-cols-${val}`;
  });
  liste.setAttribute("class", out);
  // en geniş ekrandaki sütun sayısı hedefe ulaşmıyorsa lg ekle (ör. md:grid-cols-4 → md:2 olduysa masaüstü 2'de kalmasın)
  const son = [...out.matchAll(/(?:^|\s)((?:sm|md|lg|xl|2xl):)?grid-cols-(\d+)/g)].sort((a, b) => BP.indexOf(a[1] || "") - BP.indexOf(b[1] || "")).pop();
  if (son && +son[2] < cols && BP.indexOf(son[1] || "") < 3) liste.classList.add(`lg:grid-cols-${cols}`);
}

/**
 * Listeyi doldurur. fill(öğe, veri, sıra) her kopya için çağrılır.
 * pick(veri) → "one-cikan" kalıbı seçmek için true döndürebilir.
 */
function fillList(root, items, fill, pick) {
  const liste = role(root, "liste");
  if (!liste) return items.length === 0;
  const ogeler = $$(liste, ':scope > [data-y="oge"]');
  if (!ogeler.length) return false;
  const normal = (ogeler.find((o) => !o.hasAttribute("data-one-cikan")) || ogeler[0]).cloneNode(true);
  const featured = (ogeler.find((o) => o.hasAttribute("data-one-cikan")) || normal).cloneNode(true);
  $$(liste, ':scope > [data-y="oge"], :scope > [data-y="fazla"]').forEach((o) => o.remove());
  const anchor = liste.firstChild;
  items.forEach((it, i) => {
    const vurgulu = Boolean(pick && pick(it));
    const el = (vurgulu ? featured : normal).cloneNode(true);
    el.removeAttribute("data-one-cikan");
    if (vurgulu) el.setAttribute("data-vurgulu", "");
    fill(el, it, i);
    liste.insertBefore(el, anchor);
  });
  balanceGrid(liste, items.length);
  return true;
}

function iconFor(el, i, opts) {
  const slot = role(el, "o-ikon");
  if (!slot) return;
  let pol = opts.ikon || "kaldir";
  // numara yuvası zaten varsa ya da simge başlığın altında duruyorsa numara yazılmaz (01 metnin altına düşmesin)
  if (pol === "numara") {
    const t = role(el, "o-baslik");
    const sira = [...el.querySelectorAll("*")];
    if (role(el, "o-numara") || (t && sira.indexOf(slot) > sira.indexOf(t))) pol = "kaldir";
  }
  if (pol === "kaldir") { slot.remove(); return; }
  const doc = el.ownerDocument;
  if (pol === "numara") {
    const s = doc.createElement("span");
    s.setAttribute("class", "font-display text-sm tabular-nums");
    s.textContent = String(i + 1).padStart(2, "0");
    if (slot.tagName.toLowerCase() === "svg") slot.replaceWith(s);
    else slot.replaceChildren(s);
    return;
  }
  // "anlamli": Jev'in seçtiği simge (opts.ikonlar[i] bir svg metni)
  const svg = opts.ikonlar && opts.ikonlar[i];
  if (!svg) { slot.remove(); return; }
  const tmp = doc.createElement("div");
  tmp.innerHTML = svg;
  const node = tmp.firstElementChild;
  const oldCls = slot.tagName.toLowerCase() === "svg" ? slot.getAttribute("class") : $(slot, "svg")?.getAttribute("class");
  node.setAttribute("class", oldCls || "size-6");
  if (slot.tagName.toLowerCase() === "svg") slot.replaceWith(node);
  else { $$(slot, "svg").forEach((s) => s.remove()); slot.append(node); }
}

const FILL = {
  ust(root, c) {
    const logo = role(root, "logo");
    if (logo) {
      // logo bir svg/görsel olabilir: yerine marka adı yazılır (ekran okuyucu metni de atılır)
      $$(logo, "svg, img, .sr-only").forEach((x) => x.remove());
      logo.replaceChildren(logo.ownerDocument.createTextNode(c.marka));
      if (!/\b(flex|inline-flex|block)\b/.test(logo.getAttribute("class") || "")) logo.classList.add("inline-block");
    }
    const menu = role(root, "menu");
    if (menu) {
      const tpl = role(menu, "menu-oge");
      $$(menu, '[data-y="fazla"]').forEach((x) => x.remove());
      if (!c.menu.length) menu.remove();
      else if (tpl) {
        const t = tpl.cloneNode(true);
        tpl.remove();
        c.menu.forEach((l) => {
          const e = t.cloneNode(true);
          const a = e.tagName === "A" ? e : $(e, "a");
          a.setAttribute("href", l.adres);
          a.setAttribute("data-r", "menu-oge");
          setText(a, l.etiket);
          menu.append(e);
        });
      }
    }
    asLink(role(root, "dugme1"), c.dugme);
    return [];
  },
  giris(root, c) {
    const g = c.giris;
    setHeading(role(root, "baslik"), g.baslik, g.vurgu);
    setText(role(root, "metin"), g.metin);
    asLink(role(root, "dugme1"), g.birincil);
    asLink(role(root, "dugme2"), g.ikincil);
    setImage(role(root, "gorsel") || role(root, "gorsel-bg"), g.gorsel, g.gorsel_aciklama);
    return [];
  },
  cagri(root, c) {
    const k = c.cagri;
    setHeading(role(root, "baslik"), k.baslik, "");
    setText(role(root, "metin"), [k.metin, k.not].filter(Boolean).join(" "));
    asLink(role(root, "dugme1"), k.birincil);
    asLink(role(root, "dugme2"), k.ikincil);
    setImage(role(root, "gorsel") || role(root, "gorsel-bg"), k.gorsel, k.gorsel_aciklama);
    return [];
  },
  // Özellikler bir sıra değildir: 01/02/03 numarası yalnızca adımlarda anlam taşır, özelliklerde simge yuvası kaldırılır
  ozellikler(root, c, opts) { return liste(root, c.ozellikler, { ...opts, ikon: opts.ikon === "anlamli" ? "anlamli" : "kaldir" }, "o-baslik"); },
  adimlar(root, c, opts) { return liste(root, c.adimlar, { ...opts, ikon: opts.ikon === "anlamli" ? "anlamli" : "numara" }, "o-baslik"); },
  rakamlar(root, c) {
    const r = c.rakamlar;
    head(root, r);
    fillList(root, r.liste, (el, x) => { setText(role(el, "o-deger"), x.deger); setText(role(el, "o-etiket"), x.etiket); });
    return [];
  },
  fiyatlar(root, c) {
    const f = c.fiyatlar;
    head(root, f);
    fillList(root, f.liste, (el, t) => {
      setText(role(el, "o-ad"), t.ad);
      const fiyat = role(el, "o-fiyat");
      const donem = role(el, "o-donem");
      if (fiyat && donem && fiyat.contains(donem)) {
        setText(donem, t.donem);
        const walker = el.ownerDocument.createTreeWalker(fiyat, 4);
        let n;
        while ((n = walker.nextNode())) if (/⟦/.test(n.nodeValue) && !donem.contains(n)) { n.nodeValue = `${t.fiyat} `; break; }
      } else {
        setText(fiyat, t.fiyat);
        setText(donem, t.donem);
      }
      setText(role(el, "o-aciklama"), t.aciklama);
      setText(role(el, "o-rozet"), t.one_cikan ? "Önerilen" : "");
      const ul = role(el, "o-maddeler");
      if (ul) {
        const li = role(ul, "o-madde");
        $$(ul, '[data-y="o-madde-fazla"]').forEach((x) => x.remove());
        if (!t.ozellikler.length || !li) ul.remove();
        else {
          const tpl = li.cloneNode(true);
          li.remove();
          t.ozellikler.forEach((m) => { const e = tpl.cloneNode(true); setText(e, m); ul.append(e); });
        }
      }
      asLink(role(el, "o-dugme"), t.dugme || { etiket: "Seç", adres: "#" });
    }, (t) => t.one_cikan);
    return [];
  },
  sss(root, c) {
    head(root, c.sss);
    fillList(root, c.sss.liste, (el, x) => { setText(role(el, "o-soru"), x.soru); setText(role(el, "o-cevap"), x.cevap); });
    return [];
  },
  yorumlar(root, c) {
    head(root, c.yorumlar);
    fillList(root, c.yorumlar.liste, (el, x) => {
      setText(role(el, "o-alinti"), x.alinti);
      setText(role(el, "o-ad"), x.ad);
      setText(role(el, "o-unvan"), x.unvan);
      setImage(role(el, "o-gorsel"), x.gorsel, x.ad);
    });
    return [];
  },
  ekip(root, c) {
    head(root, c.ekip);
    fillList(root, c.ekip.liste, (el, x) => {
      setText(role(el, "o-ad"), x.ad);
      setText(role(el, "o-unvan"), x.unvan);
      setText(role(el, "o-metin"), x.metin);
      setImage(role(el, "o-gorsel"), x.gorsel, x.ad);
    });
    return [];
  },
  galeri(root, c) {
    head(root, c.galeri);
    fillList(root, c.galeri.liste, (el, x) => { setImage(role(el, "o-gorsel"), x.gorsel, x.aciklama); setText(role(el, "o-aciklama"), x.aciklama); });
    setImage(role(root, "gorsel") || role(root, "gorsel-bg"), "", "");
    return [];
  },
  alt(root, c) {
    const a = c.alt;
    setText(role(root, "logo"), c.marka);
    const iletisim = [a.adres, a.saatler, a.eposta].filter(Boolean);
    const metin = role(root, "metin");
    const sorun = [];
    if (iletisim.length) {
      if (!metin) sorun.push("iletişim bilgisi için yer yok");
      else {
        metin.replaceChildren();
        iletisim.forEach((t, i) => {
          if (i) metin.append(metin.ownerDocument.createElement("br"));
          if (t === a.eposta) {
            const l = metin.ownerDocument.createElement("a");
            l.setAttribute("href", `mailto:${t}`);
            l.setAttribute("class", "underline");
            l.textContent = t;
            metin.append(l);
          } else metin.append(metin.ownerDocument.createTextNode(t));
        });
      }
    } else if (metin) metin.remove();
    const grp = role(root, "baglantilar");
    if (grp) {
      const tpl = role(grp, "bag");
      $$(grp, '[data-y="fazla"]').forEach((x) => x.remove());
      if (!a.baglantilar.length || !tpl) grp.remove();
      else {
        const t = tpl.cloneNode(true);
        tpl.remove();
        a.baglantilar.forEach((l) => {
          const e = t.cloneNode(true);
          const link = e.tagName === "A" ? e : $(e, "a");
          link.setAttribute("href", l.adres);
          setText(link, l.etiket);
          grp.append(e);
        });
      }
    } else if (a.baglantilar.length) sorun.push("bağlantılar için yer yok");
    setText(role(root, "telif"), a.metin);
    return sorun;
  },
};
function head(root, s) {
  setHeading(role(root, "baslik"), s.baslik || "", "");
  setText(role(root, "metin"), s.metin);
}
function liste(root, s, opts, titleRole) {
  head(root, s);
  const sorun = [];
  fillList(root, s.liste, (el, x, i) => {
    setText(role(el, titleRole), x.baslik);
    setText(role(el, "o-metin"), x.metin);
    const num = role(el, "o-numara");
    if (num) setText(num, String(i + 1).padStart(2, "0"));
    iconFor(el, i, { ...opts, ikonlar: opts.ikonlar });
    const g = role(el, "o-gorsel");
    if (g) g.remove();
  });
  setImage(role(root, "gorsel") || role(root, "gorsel-bg"), s.gorsel || "", s.gorsel_aciklama);
  return sorun;
}

/** Budama: doldurulmamış her şeyi ve boş kalan kapları siler. */
function buda(root) {
  $$(root, '[data-y="fazla"], [data-y="o-madde-fazla"]').forEach((e) => e.remove());
  // ikon yuvası dışındaki bütün svg'ler (logolar, oklar, yıldızlar, süs desenleri)
  $$(root, "svg").forEach((s) => { if (!s.closest('[data-y="o-ikon"]') && !s.closest('[data-y="o-maddeler"]') && !s.closest("[data-keep]")) s.remove(); });
  // adresi verilmemiş görseller (kırık görsel simgesi gösterir)
  $$(root, "img").forEach((i) => { if (!i.getAttribute("src")) i.remove(); });
  const walker = root.ownerDocument.createTreeWalker(root, 4);
  const dead = [];
  while (walker.nextNode()) if (TOKEN.test(walker.currentNode.nodeValue)) dead.push(walker.currentNode);
  dead.forEach((n) => n.remove());
  // boş kapları sil (en içten dışa, birkaç tur)
  const keep = (e) => /^(IMG|BR|HR|INPUT|SVG|PATH|SOURCE|PICTURE|VIDEO)$/i.test(e.tagName) || e.hasAttribute("data-keep") || /background-image/.test(e.getAttribute("style") || "");
  for (let pass = 0; pass < 6; pass++) {
    let removed = 0;
    for (const e of $$(root, "*").reverse()) {
      if (keep(e)) continue;
      if (e.textContent.trim()) continue;
      if (e.querySelector("img, svg, br, hr, [style*='background-image'], [data-keep]")) continue;
      // yalnızca görsel süs için boş bırakılmış bölücü çizgiler (h-px / w-px) kalabilir
      if (/\b(h-px|w-px|h-0\.5|divide-)/.test(e.getAttribute("class") || "")) continue;
      e.remove();
      removed++;
    }
    if (!removed) break;
  }
  // Görsel ya da boş sütun budanınca tek çocuğu kalan ızgaralar tek sütuna iner (yarısı boş sayfa kalmasın)
  for (const g of $$(root, '[class*="grid-cols-"]')) {
    if (g.getAttribute("data-y") === "liste" || g.children.length !== 1) continue;
    const c = g.getAttribute("class").replace(/(^|\s)(?:(?:sm|md|lg|xl|2xl):)?grid-cols-\d+(?=\s|$)/g, "").trim();
    g.setAttribute("class", `${c} grid-cols-1`);
    const k = g.firstElementChild;
    if (k.getAttribute("class")) k.setAttribute("class", k.getAttribute("class").replace(/(^|\s)(?:(?:sm|md|lg|xl):)?col-(?:span|start|end)-\d+(?=\s|$)/g, "").trim());
  }
  // Alt boşluğu bir görselin kenara dayanması için sıfırlanmış kaplar: görsel kalmadıysa boşluğu geri ver
  for (const e of $$(root, '[class*="pb-0"], [class*="pt-0"]')) {
    if (e.querySelector("img, [style*='background-image']")) continue;
    const c = e.getAttribute("class");
    if (/(^|\s)py-\d/.test(c)) e.setAttribute("class", c.replace(/(^|\s)(?:(?:sm|md|lg):)?p[bt]-0(?=\s|$)/g, ""));
  }
}

/**
 * @param {Element} root    bileşen kökü (yerinde değiştirilir)
 * @param {string} bolum    bölüm anahtarı
 * @param {object} c        doğrulanmış içerik
 * @param {object} opts     { ikon: "kaldir" | "numara" | "anlamli", ikonlar: [svg...] }
 */
export function doldur(root, bolum, c, opts = {}) {
  const sorunlar = (FILL[bolum] ? FILL[bolum](root, c, opts) : ["bilinmeyen bölüm"]) || [];
  buda(root);
  // temizlik: işaret öznitelikleri. Biçim için gereken roller data-r olarak kalır (tasarım yönü bunlara uygulanır)
  for (const e of [root, ...$$(root, "*")]) {
    const y = e.getAttribute("data-y");
    if (y && STIL_ROLLERI.has(y)) e.setAttribute("data-r", y);
    e.removeAttribute("data-y");
    e.removeAttribute("data-one-cikan");
    e.removeAttribute("data-arka-gorsel");
  }
  if (TOKEN.test(root.textContent)) sorunlar.push("doldurulmamış metin kaldı");
  return { ok: sorunlar.length === 0, sorunlar };
}

export const _test = { balanceGrid };
