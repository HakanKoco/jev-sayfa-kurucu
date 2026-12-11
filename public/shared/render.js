// Jev Sayfa Kurucu: seçilen bileşenleri (HyperUI, Meraki UI, Charts.css) içerikle doldurup tek bir HTML sayfası kurar.
// Tarayıcıda çalışır.
// Bileşenlerin işaretlemesi ve sınıfları olduğu gibi kalır; yalnızca metinler, bağlantılar, görseller ve
// tekrar eden öğelerin sayısı değişir. Metinler her zaman textContent ile yazılır (HTML enjeksiyonu yok).
import { byId } from "./catalog.js";

const cache = new Map();
export async function loadTemplate(base, file) {
  const key = `${base}|${file}`;
  if (!cache.has(key)) {
    cache.set(key, fetch(`${base}/bilesen/${file}.html`).then((r) => {
      if (!r.ok) throw new Error(`Bileşen yüklenemedi: ${file}`);
      return r.text();
    }));
  }
  return cache.get(key);
}

// ---------- küçük yardımcılar ----------
const $ = (root, sel) => root.querySelector(sel);
const $$ = (root, sel) => [...root.querySelectorAll(sel)];
const rm = (el) => el && el.remove();

function setText(el, v) {
  if (!el) return;
  if (!v) return el.remove();
  el.textContent = v;
}

/** Başlık; varsa vurgulanan kelime bileşenin kendi <strong> stilini korur. */
function setHeading(el, text, vurgu) {
  if (!el) return;
  const strong = $(el, "strong") || $(el, 'span[class*="text-"], span[class*="decoration-"]');
  if (strong && vurgu && text.includes(vurgu)) {
    const [a, ...rest] = text.split(vurgu);
    const s = strong.cloneNode(false);
    s.textContent = vurgu;
    el.replaceChildren(a, s, rest.join(vurgu));
  } else {
    el.textContent = text;
  }
}

function setLink(a, l) {
  if (!a) return;
  if (!l) return a.remove();
  a.textContent = l.etiket;
  a.setAttribute("href", l.adres || "#");
}

/** Tekrar eden öğeler: ilk öğe şablon olur, diğerleri silinir, veri kadar kopya eklenir. */
function repeat(items, data, fill) {
  if (!items.length) return;
  const parent = items[0].parentNode;
  const anchor = items.at(-1).nextSibling;
  const templates = items.map((x) => x.cloneNode(true));
  items.forEach(rm);
  data.forEach((d, i) => {
    const el = templates[0].cloneNode(true);
    fill(el, d, i, templates);
    parent.insertBefore(el, anchor);
  });
}

/** Etiketi değiştirir (ör. Meraki'nin bölüm içi h1'lerini h2/h3 yapar), sınıflar ve içerik korunur. */
function retag(el, tag) {
  if (!el || el.tagName.toLowerCase() === tag) return el;
  const n = el.ownerDocument.createElement(tag);
  for (const a of el.attributes) n.setAttribute(a.name, a.value);
  n.append(...el.childNodes);
  el.replaceWith(n);
  return n;
}
/** <button> → <a>: bileşenin düğme görünümü korunur, bağlantı çalışır. */
function buttonToLink(btn, l) {
  if (!btn) return;
  if (!l) return btn.remove();
  const a = btn.ownerDocument.createElement("a");
  a.className = `${btn.className} inline-block text-center`;
  a.textContent = l.etiket;
  a.setAttribute("href", l.adres || "#");
  btn.replaceWith(a);
}
function setBackground(el, src) {
  if (!el) return;
  el.style.backgroundImage = `url("${encodeURI(src).replace(/"/g, "%22")}")`;
}

function setLogo(a, marka) {
  if (!a) return;
  const span = a.ownerDocument.createElement("span");
  span.className = "text-xl font-bold";
  span.textContent = marka;
  a.replaceChildren(span);
  a.setAttribute("href", "#top");
}

function setImage(img, src, alt) {
  if (!img) return;
  img.setAttribute("src", src);
  img.setAttribute("alt", alt || "");
  img.setAttribute("loading", "lazy");
}

/** Başlığı olmayan bileşenlere, HyperUI'nin kendi başlık sınıflarıyla bir bölüm başlığı ekler. */
function headingBlock(doc, baslik, metin, { center = true } = {}) {
  if (!baslik && !metin) return null;
  const d = doc.createElement("div");
  d.className = center ? "mx-auto max-w-lg text-center" : "max-w-lg";
  if (baslik) {
    const h = doc.createElement("h2");
    h.className = "text-3xl/tight font-bold text-gray-900 sm:text-4xl";
    h.textContent = baslik;
    d.append(h);
  }
  if (metin) {
    const p = doc.createElement("p");
    p.className = "mt-4 text-lg text-pretty text-gray-700";
    p.textContent = metin;
    d.append(p);
  }
  return d;
}

const ICON_FALLBACK = null;
function cycleIcons(items) {
  return items.map((it) => $(it, "svg")?.cloneNode(true) || ICON_FALLBACK);
}

// ---------- bölüm doldurucular ----------
const FILL = {
  ust(root, c) {
    setLogo($(root, "header a"), c.marka);
    const desk = $$(root, 'nav[aria-label="Global"] li');
    const mob = $$(root, "#mobile-menu li");
    if (c.menu.length) {
      repeat(desk, c.menu, (li, l) => setLink($(li, "a"), l));
      repeat(mob, c.menu, (li, l) => setLink($(li, "a"), l));
    } else {
      rm($(root, 'nav[aria-label="Global"]'));
      rm($(root, "#mobile-menu"));
      rm($(root, "button[popovertarget]"));
    }
    const btns = $$(root, "header a").filter((a) => /px-5/.test(a.className));
    setLink(btns[0], c.dugme);
    btns.slice(1).forEach((a) => {
      const wrap = a.parentElement;
      a.remove();
      if (wrap && !wrap.children.length && wrap.tagName === "DIV") wrap.remove();
    });
    $$(root, ".sr-only").forEach((s) => { if (/toggle menu/i.test(s.textContent)) s.textContent = "Menüyü aç ya da kapat"; });
  },

  giris(root, c, id) {
    const g = c.giris;
    if (id === "giris_arka") {
      const box = root.firstElementChild;
      setBackground(box, g.gorsel);
      if (g.gorsel_aciklama) { box.setAttribute("role", "img"); box.setAttribute("aria-label", g.gorsel_aciklama); }
      const h1 = $(root, "h1");
      setHeading(h1, g.baslik, g.vurgu);
      if (g.metin) {
        const p = root.ownerDocument.createElement("p");
        p.className = "mx-auto mt-4 max-w-xl px-6 text-base text-white/90 lg:text-lg";
        p.textContent = g.metin;
        h1.after(p);
      }
      buttonToLink($(root, "button"), g.birincil);
      return;
    }
    setHeading($(root, "h1"), g.baslik, g.vurgu);
    setText($(root, "h1 + p"), g.metin);
    const links = $$(root, "a");
    setLink(links[0], g.birincil);
    if (id === "giris_gorsel") links.slice(1).forEach(rm);
    else setLink(links[1], g.ikincil);
    if (id === "giris_gorsel") setImage($(root, "img"), g.gorsel, g.gorsel_aciklama);
    if (id === "giris_cizim" && g.gorsel) {
      const svg = [...root.querySelectorAll("section svg")].at(-1);
      if (svg) {
        const img = root.ownerDocument.createElement("img");
        img.className = "w-full rounded-lg object-cover";
        setImage(img, g.gorsel, g.gorsel_aciklama);
        svg.replaceWith(img);
      }
    }
  },

  ozellikler(root, c, id) {
    const o = c.ozellikler;
    const doc = root.ownerDocument;
    if (id === "oz_kart_cerceve" || id === "oz_sade") {
      const grid = $(root, ".grid");
      const items = [...grid.children];
      const icons = cycleIcons(items);
      if (id === "oz_kart_cerceve") {
        const h = retag($(root, ".container > h1"), "h2");
        setText(h, o.baslik);
        setText(h && h.nextElementSibling?.tagName === "P" ? h.nextElementSibling : null, o.metin);
        if (!o.baslik) rm(h);
      } else {
        const hb = headingBlock(doc, o.baslik, o.metin, { center: false });
        if (hb) { grid.before(hb); grid.classList.add("mt-8"); }
      }
      repeat(items, o.liste, (el, d, i) => {
        setText(retag($(el, "h1"), "h3"), d.baslik);
        setText($(el, "p"), d.metin);
        rm($(el, "a"));
        const old = $(el, "svg");
        if (old && icons.length) old.replaceWith(icons[i % icons.length].cloneNode(true));
      });
      return;
    }
    const h2 = $(root, "h2");
    let items;
    if (id === "oz_kart3") items = $$(root, ".grid > div");
    else if (id === "oz_liste") items = $$(root, ".space-y-6 > div");
    else items = $$(root, ".grid > div");
    const icons = cycleIcons(items);
    if (h2) {
      setText(h2, o.baslik);
      setText($(root, "h2 + p"), o.metin);
    } else {
      const grid = $(root, ".grid");
      const hb = headingBlock(doc, o.baslik, o.metin);
      if (hb) {
        grid.before(hb);
        grid.classList.add("mt-8");
      }
    }
    repeat(items, o.liste, (el, d, i) => {
      setText($(el, "h3"), d.baslik);
      setText($(el, "h3 + p") || $(el, "p"), d.metin);
      const old = $(el, "svg");
      if (old && icons.length) old.replaceWith(icons[i % icons.length].cloneNode(true));
    });
  },

  adimlar(root, c) {
    const a = c.adimlar;
    setText($(root, "h2"), a.baslik || "Nasıl çalışır?");
    setText($(root, "h2 + p"), a.metin);
    repeat($$(root, "ol > li"), a.liste, (li, d, i) => {
      $(li, "span").textContent = String(i + 1);
      setText($(li, "h3"), d.baslik);
      setText($(li, "p"), d.metin);
    });
    const ol = $(root, "ol");
    if (ol && a.liste.length === 4) ol.className = ol.className.replace("md:grid-cols-3", "md:grid-cols-2");
  },

  rakamlar(root, c) {
    const r = c.rakamlar;
    setText($(root, "h2"), r.baslik);
    setText($(root, "h2 + p"), r.metin);
    repeat($$(root, "dl > div"), r.liste, (el, d) => {
      $(el, "dd").textContent = d.deger;
      $(el, "dt").textContent = d.etiket;
    });
  },

  fiyatlar(root, c, id) {
    const f = c.fiyatlar;
    const doc = root.ownerDocument;
    if (id === "fiyat_sutun") {
      setText($(root, "h2"), f.baslik || "Fiyatlar");
      setText($(root, "h2 + p"), f.metin);
      rm($(root, "div.overflow-hidden")); // aylık/yıllık düğmeleri: içerikte karşılığı yok
      const grid = $(root, ".grid");
      const tiles = [...grid.children];
      const normal = tiles[0].cloneNode(true);
      const featured = (tiles.find((t) => t.className.includes("bg-gray-700")) || tiles[0]).cloneNode(true);
      tiles.forEach(rm);
      for (const t of f.liste) {
        const el = (t.one_cikan ? featured : normal).cloneNode(true);
        const [name, desc] = $$(el, ":scope > p");
        name.textContent = t.ad;
        const h4 = $(el, "h4");
        const per = $(h4, "span");
        h4.replaceChildren(`${t.fiyat} `, ...(t.donem && per ? [Object.assign(per, { textContent: t.donem })] : []));
        setText(desc, t.aciklama);
        const rows = $$(el, ".space-y-8 > div");
        if (t.ozellikler.length) repeat(rows.slice(0, 1), t.ozellikler, (r, txt) => { $(r, "span").textContent = txt; });
        else rm($(el, ".space-y-8"));
        rows.slice(1).forEach(rm);
        buttonToLink($(el, "button"), t.dugme || { etiket: "Seç", adres: "#" });
        grid.append(el);
      }
      const n = f.liste.length;
      if (n < 4) grid.className = grid.className.replace("xl:grid-cols-4", "");
      if (n === 2) grid.className = grid.className.replace("lg:grid-cols-3", "");
      return;
    }
    const grid = $(root, ".grid");
    const tiles = [...grid.children];
    const fillTier = (el, t) => {
      const h = $(el, "h2");
      h.replaceChildren(t.ad);
      setText($(el, "h2 + p.text-pretty"), t.aciklama);
      $(el, "strong").textContent = t.fiyat;
      setText($(el, "strong + span"), t.donem);
      const lis = $$(el, "ul li");
      if (t.ozellikler.length) {
        repeat(lis.slice(0, 1), t.ozellikler, (li, txt) => {
          const span = $(li, "span");
          span.replaceChildren(txt);
        });
        lis.slice(1).forEach(rm);
      } else {
        rm($(el, "ul")?.parentElement?.matches("div.p-6") ? $(el, "ul").parentElement : $(el, "ul"));
      }
      const p = $$(el, "p").find((x) => /included/i.test(x.textContent));
      if (p) p.textContent = "Neler dahil:";
      setLink($(el, "a"), t.dugme || { etiket: "Seç", adres: "#" });
    };
    if (id === "fiyat_iki") {
      // HyperUI'de ilk kart öne çıkan (çerçeveli), ikincisi normal
      const [featured, normal] = tiles.map((t) => t.cloneNode(true));
      tiles.forEach(rm);
      const list = [...f.liste].sort((a, b) => Number(a.one_cikan) - Number(b.one_cikan));
      for (const t of list) {
        const el = (t.one_cikan ? featured : normal).cloneNode(true);
        fillTier(el, t);
        grid.append(el);
      }
    } else {
      repeat(tiles, f.liste, (el, t) => {
        fillTier(el, t);
        if (t.one_cikan) el.classList.add("ring-1", "ring-indigo-600", "border-indigo-600");
      });
      // Sütun sayısını paket sayısına göre ayarla (HyperUI'nin derlenmiş CSS'inde bulunan sınıflarla)
      const n = f.liste.length;
      if (n === 4) grid.className = grid.className.replace("md:grid-cols-3", "lg:grid-cols-4");
      if (n === 2) grid.className = grid.className.replace("md:grid-cols-3", "");
      root.firstElementChild?.classList.add("mx-auto");
      if (n === 2) root.firstElementChild?.classList.replace("max-w-7xl", "max-w-3xl");
    }
    const hb = headingBlock(doc, f.baslik || "Fiyatlar", f.metin);
    const wrap = doc.createElement("section");
    wrap.className = "mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8";
    wrap.append(hb);
    root.prepend(wrap);
  },

  sss(root, c, id) {
    const s = c.sss;
    const doc = root.ownerDocument;
    if (id === "sss_izgara") {
      setText(retag($(root, ".container > h1"), "h2"), s.baslik || "Sık sorulanlar");
      repeat([...$(root, ".grid").children], s.liste, (el, x) => {
        retag($(el, "h1"), "h3").textContent = x.soru;
        $(el, "p").textContent = x.cevap;
      });
      return;
    }
    repeat($$(root, "details"), s.liste, (d, x, i) => {
      if (i === 0) d.setAttribute("open", "");
      else d.removeAttribute("open");
      $(d, "summary h2").textContent = x.soru;
      $(d, "p").textContent = x.cevap;
    });
    const inner = [...root.childNodes];
    const sec = doc.createElement("section");
    sec.className = "mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8";
    const hb = headingBlock(doc, s.baslik || "Sık sorulanlar", s.metin);
    const box = doc.createElement("div");
    box.className = "mt-8";
    box.append(...inner);
    sec.append(hb, box);
    root.replaceChildren(sec);
  },

  cagri(root, c, id) {
    const k = c.cagri;
    if (id === "cagri_orta" || id === "cagri_kart") {
      setHeading($(root, "h2"), k.baslik, "");
      setText($(root, "h2 + p"), k.metin);
      setLink($(root, "a"), k.birincil || { etiket: "Başla", adres: "#" });
      if (id === "cagri_kart") {
        const bg = $(root, ".bg-cover");
        setBackground(bg, k.gorsel);
        if (k.gorsel_aciklama) { bg.setAttribute("role", "img"); bg.setAttribute("aria-label", k.gorsel_aciklama); }
      }
      if (k.not) {
        const p = root.ownerDocument.createElement("p");
        p.className = "mt-3 text-sm text-gray-500";
        p.textContent = k.not;
        $(root, "a").parentElement.after(p);
      }
      return;
    }
    setText($(root, "h2"), k.baslik);
    setText($(root, "h2 + p"), k.metin);
    const links = $$(root, "a");
    setLink(links[0], k.birincil || { etiket: "Başla", adres: "#" });
    if (id === "cagri_serit") links.slice(1).forEach(rm);
    else setLink(links[1], k.ikincil);
    const note = $$(root, "p").find((p) => p.className.includes("text-sm"));
    setText(note, k.not);
    if (id === "cagri_gorsel") setImage($(root, "img"), k.gorsel, k.gorsel_aciklama);
  },

  alt(root, c, id) {
    const a = c.alt;
    $$(root, "a").filter((x) => $(x, "svg.h-8")).forEach((x) => setLogo(x, c.marka));
    // Sosyal medya ikonları: içerikte yok, kaldır
    $$(root, "ul").filter((ul) => $(ul, 'a[target="_blank"]')).forEach((ul) => {
      const p = ul.parentElement;
      ul.remove();
      if (p && !p.children.length) p.remove();
    });
    const navs = $$(root, "nav");
    const main = navs[0];
    if (main) {
      if (a.baglantilar.length) repeat($$(main, "li"), a.baglantilar, (li, l) => setLink($(li, "a"), l));
      else main.remove();
      const hid = main.getAttribute("aria-labelledby");
      if (hid) {
        const h = root.querySelector(`#${hid}`);
        if (h) h.textContent = "Bağlantılar";
      }
    }
    navs.slice(1).forEach(rm);
    const copy = $$(root, "p").find((p) => p.textContent.includes("©"));
    if (copy) copy.textContent = a.metin;
    else {
      const p = root.ownerDocument.createElement("p");
      p.className = "mt-8 text-sm text-gray-500";
      p.textContent = a.metin;
      $(root, "footer > div")?.append(p);
    }
    const back = $$(root, "a").find((x) => /back to top/i.test(x.textContent));
    if (back) {
      const svg = $(back, "svg");
      back.replaceChildren("Başa dön", ...(svg ? [svg] : []));
      back.setAttribute("href", "#top");
    }
    if (id === "alt_iletisim") {
      setText($(root, "address"), a.adres);
      const rows = $$(root, "dl > div");
      const [hours, contact] = rows;
      if (hours) {
        if (a.saatler) { $(hours, "dt").textContent = "Çalışma saatleri"; $(hours, "dd").textContent = a.saatler; } else hours.remove();
      }
      if (contact) {
        if (a.eposta) { $(contact, "dt").textContent = "İletişim"; setLink($(contact, "a"), { etiket: a.eposta, adres: `mailto:${a.eposta}` }); } else contact.remove();
      }
      $$(root, "h2, h3").forEach((h) => { if (/legal|company|resources/i.test(h.textContent)) h.textContent = "Bağlantılar"; });
    }
    $$(root, "nav[aria-label]").forEach((n) => n.setAttribute("aria-label", "Alt bilgi"));
  },
};

/** Charts.css grafiği: veri, gerçek bir <table> olarak yazılır (ekran okuyucular tabloyu okur). */
function chartHtml(doc, g, id) {
  const max = Math.max(...g.veriler.map((v) => v.deger)) || 1;
  const fmt = (v) => `${v.toLocaleString("tr-TR")}${g.birim ? ` ${g.birim}` : ""}`;
  const sec = doc.createElement("section");
  sec.className = "mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8";
  const hb = headingBlock(doc, g.baslik, g.metin);
  if (hb) sec.append(hb);
  const table = doc.createElement("table");
  const kind = { grafik_sutun: "column", grafik_cubuk: "bar", grafik_alan: "area" }[id];
  table.className = `charts-css ${kind} show-labels show-primary-axis data-spacing-4${kind === "bar" ? "" : " show-data-axes"}`;
  table.style.height = kind === "bar" ? `${Math.max(160, g.veriler.length * 44)}px` : "280px";
  const cap = doc.createElement("caption");
  cap.className = "sr-only";
  cap.textContent = g.baslik || "Grafik";
  const tbody = doc.createElement("tbody");
  g.veriler.forEach((v, i) => {
    const tr = doc.createElement("tr");
    const th = doc.createElement("th");
    th.setAttribute("scope", "row");
    th.textContent = v.etiket;
    const td = doc.createElement("td");
    if (kind === "area") {
      const prev = g.veriler[Math.max(0, i - 1)].deger;
      td.style.setProperty("--start", (prev / max).toFixed(3));
      td.style.setProperty("--end", (v.deger / max).toFixed(3));
    } else {
      td.style.setProperty("--size", (v.deger / max).toFixed(3));
    }
    const span = doc.createElement("span");
    span.className = "data";
    span.textContent = fmt(v.deger);
    td.append(span);
    tr.append(th, td);
    tbody.append(tr);
  });
  table.append(cap, tbody);
  const wrap = doc.createElement("div");
  wrap.className = "mt-8 pb-10"; // etiketler tablonun altına taşar; sonraki bölümle çakışmasın
  wrap.append(table);
  sec.append(wrap);
  return sec;
}

/** Tek bir bölümü doldurur ve HTML'ini döndürür. */
export async function renderSection(base, section, id, content) {
  const comp = byId[id];
  if (!comp || comp.section !== section) throw new Error(`Bilinmeyen bileşen: ${id}`);
  const html = comp.file ? await loadTemplate(base, comp.file) : "";
  const doc = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
  const root = doc.body;
  if (section === "grafik") root.replaceChildren(chartHtml(doc, content.grafik, id));
  else FILL[section](root, content, id);
  // Bileşen kaynağını sayfada bir yorum olarak bırak (lisans ve geri izlenebilirlik)
  return `<!-- ${section}: ${comp.kutuphane} · ${comp.kaynak} (MIT) -->\n<div id="${section}">\n${root.innerHTML.trim()}\n</div>`;
}

/** Marka rengi: HyperUI'nin kullandığı indigo ve teal ölçeklerini tek bir marka rengine bağlar. */
export function brandCss(hex) {
  const mix = { 50: "white 92%", 100: "white 85%", 200: "white 70%", 300: "white 50%", 400: "white 25%", 500: "white 10%", 600: null, 700: "black 15%", 800: "black 30%", 900: "black 45%", 950: "black 60%" };
  const lines = [];
  for (const scale of ["indigo", "teal", "blue"]) {
    for (const [k, m] of Object.entries(mix)) lines.push(`--color-${scale}-${k}:${m ? `color-mix(in oklab, ${hex}, ${m})` : hex};`);
  }
  return `:root{${lines.join("")}--font-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;}` +
    `.charts-css{--color:color-mix(in oklab, ${hex}, white 15%);--labels-size:7rem}.charts-css .data{font-size:.8rem;padding:0 .3rem}` +
    // Alan grafiğinde değer etiketleri nokta üstüne ortalanır; sondaki etiket kenardan taşmasın
    `.charts-css.area tbody tr:last-child td .data{transform:none!important}`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

/**
 * Bütün sayfayı kurar.
 * @param {string} base      bileşenlerin sunulduğu site adresi ('' = aynı site)
 * @param {object} content   doğrulanmış içerik
 * @param {object} picks     {bölüm: {id}}
 * @param {{tailwind:string, charts?:string}} css  derlenmiş CSS metinleri (tek dosyalık indirme için gömülür)
 */
export async function buildPage(base, content, picks, css) {
  const order = ["ust", "giris", "ozellikler", "adimlar", "rakamlar", "grafik", "fiyatlar", "sss", "cagri", "alt"];
  const parts = [];
  for (const sec of order) {
    if (!picks[sec]) continue;
    parts.push(await renderSection(base, sec, picks[sec].id, content));
  }
  return `<!doctype html>
<html lang="tr" id="top">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(content.marka)}</title>
<meta name="description" content="${esc(content.giris.metin || content.giris.baslik)}">
<!-- Bu sayfa Jev Sayfa Kurucu ile oluşturuldu; bileşen seçimi: Jev (System One).
     Bileşenler: HyperUI (MIT, Copyright (c) Mark Mead, github.com/markmead/hyperui),
     Meraki UI (MIT, Copyright (c) 2021 Khatab Wedaa, github.com/merakiuilabs/merakiui),
     Charts.css (MIT, Copyright (c) 2020 Rami Yushuvaev, github.com/ChartsCSS/charts.css). CSS: Tailwind CSS (MIT). -->
<style>${css.tailwind}</style>${picks.grafik && css.charts ? `\n<style>${css.charts}</style>` : ""}
<style>${brandCss(content.renk)}</style>
</head>
<body class="font-sans antialiased bg-white">
${parts.join("\n\n")}
</body>
</html>
`;
}
