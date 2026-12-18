// Jev Sayfa Kurucu: seçilen bileşenleri içerikle doldurur, tasarım yönünü uygular ve tek bir HTML sayfası kurar.
// Tarayıcıda (DOMParser) ve testlerde (linkedom) çalışır.
import { doldur } from "./doldur.js";
import { YONLER, yonCss, fontUrl } from "./yonler.js";
import { byId } from "./secim.js";
import { desenUrl, DESENLER } from "./desenler.js";

// Chart.js (MIT): önizlemede sitenin kendi kopyası, indirilen sayfada sabit sürümlü CDN (bütünlük özetiyle)
export const CHARTJS = {
  yerel: "/bilesen/chartjs/chart.umd.min.js",
  cdn: "https://cdn.jsdelivr.net/npm/chart.js@4.6.3/dist/chart.umd.min.js",
  sri: "sha384-15+MaZPOQzB6LgzespevqKOM2SRE6r5627BhWsFOtm0OQQS0adbw35Gsmt3mxPVE",
};

/** Sayfa deseninin basıldığı bölümler: sayfanın başı ve sonu */
export const DESENLI = ["giris", "cagri"];

const cache = new Map();
/** Bileşen şablonunu getirir (bir kez indirilir, sonra önbellekten). */
export async function loadTemplate(base, file) {
  const key = `${base}|${file}`;
  if (!cache.has(key)) {
    cache.set(key, fetch(`${base}/bilesen/${file}.html`).then((r) => {
      if (!r.ok) throw new Error(`Bileşen yüklenemedi: ${file} (HTTP ${r.status})`);
      return r.text();
    }));
  }
  return cache.get(key);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

/** Grafik bölümü: Charts.css ile, veri gerçek bir <table> olarak (ekran okuyucular tabloyu okur). */
function chartHtml(doc, g, id) {
  const max = Math.max(...g.veriler.map((v) => v.deger)) || 1;
  const fmt = (v) => `${v.toLocaleString("tr-TR")}${g.birim ? ` ${g.birim}` : ""}`;
  const sec = doc.createElement("section");
  sec.className = "mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8";
  if (g.baslik || g.metin) {
    const hb = doc.createElement("div");
    hb.className = "max-w-2xl";
    if (g.baslik) { const h = doc.createElement("h2"); h.className = "text-3xl sm:text-4xl"; h.setAttribute("data-r", "baslik"); h.textContent = g.baslik; hb.append(h); }
    if (g.metin) { const p = doc.createElement("p"); p.className = "mt-4"; p.setAttribute("data-r", "metin"); p.textContent = g.metin; hb.append(p); }
    sec.append(hb);
  }
  const table = doc.createElement("table");
  const kind = { grafik_sutun: "column", grafik_cubuk: "bar", grafik_alan: "area" }[id];
  table.className = `charts-css ${kind} show-labels show-primary-axis data-spacing-4${kind === "bar" ? "" : " show-data-axes"}`;
  table.style.height = kind === "bar" ? `${Math.max(180, g.veriler.length * 52)}px` : "300px";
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
  wrap.className = "mt-10 pb-10"; // etiketler tablonun altına taşar; sonraki bölümle çakışmasın
  wrap.append(table);
  sec.append(wrap);
  return sec;
}
const GRAFIK = { grafik_sutun: "Dikey sütunlar", grafik_cubuk: "Yatay çubuklar", grafik_alan: "Alan grafiği" };
export const GRAFIK_ADAYLARI = GRAFIK;

const chartCss = (hex) =>
  `.charts-css{--color:var(--y-marka,${hex});--primary-axis-color:var(--y-cizgi);--data-axes-color:var(--y-cizgi)}` +
  // Charts.css etiket genişliğini .charts-css.bar ile verir; üstüne çıkmak için seçici daha özgül olmalı
  `.charts-css.show-labels.bar{--labels-size:9.5rem}.charts-css.show-labels.column,.charts-css.show-labels.area{--labels-size:2.75rem}` +
  `.charts-css .data{font-size:.8rem;padding:0 .4rem;color:var(--y-marka-ustu)}` +
  `.charts-css th{font-weight:500;font-size:.85rem;line-height:1.15;color:var(--y-metin);font-family:var(--font-sans)}` +
  `.charts-css.bar th{justify-content:flex-end;text-align:end;padding-inline-end:.75rem}` +
  `.charts-css.area .data{color:var(--y-metin)}.charts-css.area tbody tr:last-child td .data{transform:none!important}`;

/**
 * Tek bir bölümü doldurur; { html, ok, sorunlar } döner.
 * @param {object} secim  { id } — havuzdaki bileşen kimliği ya da grafik_* kimliği
 */
export async function renderSection(base, section, secim, content, yon, opts = {}) {
  const doc = new DOMParser().parseFromString("<!doctype html><html><body></body></html>", "text/html");
  const comp = byId[secim.id];
  if (section === "grafik" && !comp?.file) {
    doc.body.append(chartHtml(doc, content.grafik, secim.id));
    return { html: doc.body.innerHTML, ok: true, sorunlar: [] };
  }
  if (!comp) return { html: "", ok: false, sorunlar: [`bilinmeyen bileşen: ${secim.id}`] };
  doc.body.innerHTML = await loadTemplate(base, comp.file);
  const root = doc.body.firstElementChild;
  // HyperUI grafik kartları Chart.js ile çizilir; yazılar ve veri tablosu doldurucuda
  const r = doldur(root, comp.grafik ? "grafikJs" : section, content, { ikon: YONLER[yon]?.ikon || "kaldir", duzenle: Boolean(opts.duzenle), grafik: comp.grafik ? { ...comp.grafik, ad: comp.ad } : undefined });
  // Bileşenin kendi zemini marka rengindeyse (renkli bant) düğmeler ters renkle çizilir; yoksa kırmızı zeminde kırmızı düğme kalır
  const renkli = /(?:^|\s)bg-(?:amber|blue|emerald|indigo|teal|violet)-[4-9]00(?=\s|$)/;
  for (const e of [root, ...root.children]) if (renkli.test(e.getAttribute("class") || "")) { e.setAttribute("data-renkli", ""); break; }
  return { html: `<!-- ${section}: ${comp.kutuphane}, ${comp.kaynak} (MIT) -->\n${root.outerHTML}`, ok: r.ok, sorunlar: r.sorunlar };
}

/**
 * Sayfanın tamamını kurar.
 * @param {string} base       bileşen dosyalarının adres kökü ("" = aynı site)
 * @param {object} content    doğrulanmış içerik
 * @param {object} sayfa      { yon, picks: { bolum: { id } }, zeminler: { bolum: "a"|"b"|"koyu"|"marka" } }
 * @param {{tailwind:string, charts?:string}} css
 * @param {{duzenle?:boolean, garaj?:boolean, jevSecti?:boolean}} opts  duzenle: yazılara içerik yolu (data-alan) yazılır; garaj ve jevSecti: kaynak notu
 */
export async function buildPage(base, content, sayfa, css, opts = {}) {
  const order = ["ust", "giris", "ozellikler", "adimlar", "rakamlar", "grafik", "galeri", "yorumlar", "ekip", "fiyatlar", "sss", "cagri", "alt"];
  // Tek sayfalık içerik modeli (garaj, gelişmiş) bölüm sırasıyla; tuval kendi blok listesini verir (aynı türden birden çok blok, istenen sırada)
  // Sayfanın deseni (sayfa.desen) giriş ve çağrı bölümlerinin zeminine basılır; arka planı fotoğraf olan parçaya basılmaz
  const desenli = (s, id) => (sayfa.desen && DESENLI.includes(s) && !byId[id]?.oz?.arkaGorsel ? sayfa.desen : undefined);
  const bloklar = sayfa.bloklar || order.filter((s) => sayfa.picks[s]).map((s) => ({ anahtar: s, bolum: s, id: sayfa.picks[s].id, zemin: sayfa.zeminler?.[s], desen: desenli(s, sayfa.picks[s].id) }));
  const parts = [];
  const sorunlar = {};
  const y = YONLER[sayfa.yon];
  const marka = content.renkOzel ? content.renk : y.renk.varsayilanMarka;
  const desenKurallari = new Set();
  for (const b of bloklar) {
    const icerik = b.icerik ? { ...content, [b.bolum]: b.icerik } : content;
    const r = await renderSection(base, b.bolum, { id: b.id }, icerik, sayfa.yon, opts);
    if (!r.ok) sorunlar[b.anahtar] = r.sorunlar;
    const zemin = b.zemin || "a";
    // Hero Patterns deseni: blok zemininin üstüne yönün rengiyle hafif bir doku (CSS kuralı sayfada bir kez yazılır)
    const desen = b.desen && DESENLER[b.desen] ? b.desen : "";
    if (desen) desenKurallari.add(`${desen}|${zemin === "koyu" || zemin === "marka" ? "koyu" : "acik"}`);
    parts.push(`<div id="${esc(b.anahtar)}" data-zemin="${zemin}"${desen ? ` data-desen="${desen}"` : ""}>\n${r.html}\n</div>`);
  }
  const kullanilan = bloklar.map((b) => byId[b.id]).filter(Boolean);
  const kutuphaneler = [...new Set(kullanilan.map((c) => c.kutuphane).filter((k) => k && k !== "Charts.css"))];
  const chartsCss = kullanilan.some((c) => c.bolum === "grafik" && !c.file);
  const chartJs = kullanilan.some((c) => c.grafik);
  const desenVar = desenKurallari.size > 0;
  const desenCss = [...desenKurallari].map((k) => {
    const [ad, ton] = k.split("|");
    const sec = ton === "koyu" ? `[data-desen="${ad}"]:is([data-zemin="koyu"],[data-zemin="marka"])` : `[data-desen="${ad}"]:not([data-zemin="koyu"]):not([data-zemin="marka"])`;
    return `${sec}{background-image:${ton === "koyu" ? desenUrl(ad, "#ffffff", 0.08) : desenUrl(ad, marka, 0.12)}}`;
  }).join("") + (desenKurallari.size
    // desenin görünmesi için bileşenin kendi açık renkli düz zemini saydam olur (koyu ve renkli zeminlere dokunulmaz)
    ? `[data-desen]>:is(.bg-white,.bg-background,.bg-gray-50,.bg-gray-100,.bg-slate-50),[data-desen]>*>.bg-background{background-color:transparent}`
    : "");
  const chartJsEtiketi = opts.indir
    ? `<script src="${CHARTJS.cdn}" integrity="${CHARTJS.sri}" crossorigin="anonymous"></script>`
    : `<script src="${base}${CHARTJS.yerel}"></script>`;
  const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(content.marka)}</title>
<meta name="description" content="${esc(content.giris.metin || content.giris.baslik)}">
<!-- Bu sayfa Jev Sayfa Kurucu ile kuruldu. Tasarım yönü: ${esc(y.ad)}. ${opts.jevSecti ? "Bütün seçimleri Jev (System One) yaptı." : opts.garaj ? "Seçenekleri Jev (System One) sıraladı, son seçimi kullanıcı yaptı." : "Bileşen ve yön seçimi: Jev (System One)."}
     Bileşen kütüphaneleri (hepsi MIT): ${kutuphaneler.join(", ")}${chartsCss ? ", Charts.css" : ""}${chartJs ? ", Chart.js" : ""}. CSS: Tailwind CSS (MIT).${desenVar ? "\n     Desenler: Hero Patterns (heropatterns.com, Steve Schoger), CC BY 4.0." : ""}
     Yazı tipleri: ${esc(y.font.baslik)} ve ${esc(y.font.govde)} (SIL Open Font License, Google Fonts). -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fontUrl(y)}">
${css.tailwindHref ? `<link rel="stylesheet" href="${css.tailwindHref}">` : `<style>${css.tailwind}</style>`}
<style>${yonCss(sayfa.yon, content.renkOzel ? content.renk : null)}${desenCss}</style>${chartsCss && css.charts ? `\n<style>${css.charts}${chartCss(content.renk)}</style>` : ""}
</head>
<body data-yon="${sayfa.yon}">
${parts.join("\n")}${chartJs && css.cizim ? `\n${chartJsEtiketi}\n<script>${css.cizim}</script>` : ""}
</body>
</html>`;
  return { html, sorunlar };
}
