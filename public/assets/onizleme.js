// Küçük canlı önizlemeler (bileşen havuzu ve tuval): bir parça tek bloklu bir sayfa olarak, gerçek ekran genişliğinde
// bir iframe'de çizilir ve kutuya sığacak kadar küçültülür. Sayfa kendi yüksekliğini bildirir. Aynı anda en fazla üç
// önizleme kurulur; kutu görünümden çıkınca kurulum iptal edilir.

const kuyruk = [];
let calisan = 0;
const ESZAMAN = 3;
function sirayaKoy(is) {
  kuyruk.push(is);
  pompa();
}
function pompa() {
  while (calisan < ESZAMAN && kuyruk.length) {
    const is = kuyruk.shift();
    calisan++;
    is().catch((e) => console.warn(e)).finally(() => { calisan--; pompa(); });
  }
}

let sayac = 0;
const cerceveler = new Map(); // belirteç → { iframe, yerlestir }
window.addEventListener("message", (e) => {
  const d = e.data;
  if (!d || typeof d.havuz !== "number") return;
  const c = cerceveler.get(d.havuz);
  if (!c || e.source !== c.iframe.contentWindow) return;
  c.yerlestir(Math.max(40, Math.min(4000, Number(d.h) || 0)));
});
window.addEventListener("resize", () => { for (const c of cerceveler.values()) c.yerlestir(parseFloat(c.iframe.style.height) || 1100); });

function olcer(belirtec) {
  return `<script>(function(){var t=${belirtec};function s(){parent.postMessage({havuz:t,h:Math.ceil(document.documentElement.getBoundingClientRect().height)},"*")}addEventListener("load",function(){s();setTimeout(s,700)});if(window.ResizeObserver)new ResizeObserver(s).observe(document.documentElement);document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a");if(a)e.preventDefault()},true)})()</script>`;
}

/**
 * @param {HTMLElement} kutu  önizlemenin çizileceği kutu
 * @param {{ baslik: string, genislik?: number, html: () => Promise<string> }} oge
 * @param {"kucuk"|"buyuk"} kip  küçük: kutunun yüksekliği sabit, kısa içerik ortalanır; büyük: kutu içerik kadar uzar
 * @returns {() => void} kaldırma fonksiyonu
 */
export function onizlemeKur(kutu, oge, kip = "kucuk") {
  const yukleniyor = document.createElement("span");
  yukleniyor.className = "yukleniyor";
  yukleniyor.textContent = "Çiziliyor…";
  kutu.replaceChildren(yukleniyor);
  const belirtec = ++sayac;
  const V = oge.genislik || 1280;
  const iframe = document.createElement("iframe");
  iframe.title = `${oge.baslik} önizlemesi`;
  iframe.setAttribute("sandbox", "allow-scripts");
  if (kip === "kucuk") iframe.tabIndex = -1;
  iframe.style.width = `${V}px`;
  iframe.style.height = "1100px";
  const yerlestir = (yukseklik) => {
    const W = kutu.clientWidth;
    if (!W) return;
    const olcek = W / V;
    iframe.style.height = `${yukseklik}px`;
    iframe.style.transform = `scale(${olcek})`;
    if (kip === "kucuk") iframe.style.top = `${Math.max(0, (kutu.clientHeight - yukseklik * olcek) / 2)}px`;
    else kutu.style.height = `${Math.ceil(yukseklik * olcek)}px`;
  };
  cerceveler.set(belirtec, { iframe, yerlestir });
  let iptal = false;
  sirayaKoy(async () => {
    if (iptal || !kutu.isConnected) return;
    const html = await oge.html();
    if (iptal || !kutu.isConnected) return;
    iframe.srcdoc = html.replace("</body>", `${olcer(belirtec)}\n</body>`);
    kutu.replaceChildren(iframe);
    yerlestir(1100);
  });
  return () => { iptal = true; cerceveler.delete(belirtec); kutu.replaceChildren(); };
}

/** Görünür olunca kurar, uzaklaşınca kaldırır: el._kur() bir kaldırma fonksiyonu döner */
export const gozcu = new IntersectionObserver((girdiler) => {
  for (const g of girdiler) {
    const el = g.target;
    if (g.isIntersecting && !el._kaldir) el._kaldir = el._kur();
    else if (!g.isIntersecting && el._kaldir) { el._kaldir(); el._kaldir = null; }
  }
}, { rootMargin: "700px 0px" });
export function izle(el, kur) {
  el._kur = kur;
  gozcu.observe(el);
}
export function birak(el) {
  gozcu.unobserve(el);
  el._kaldir?.();
  el._kaldir = null;
}

/** Önizleme sayfaları için CSS: Tailwind bağlantıyla, Charts.css ve Chart.js çizim betiği metin olarak */
let cssSoz = null;
export function onizlemeCss() {
  cssSoz ||= Promise.all(["/bilesen/charts/charts.min.css", "/shared/grafik-cizim.js"].map((u) => fetch(u).then((r) => (r.ok ? r.text() : ""))))
    .then(([charts, cizim]) => ({ tailwind: "", tailwindHref: "/bilesen/bilesenler.css", charts, cizim }));
  return cssSoz;
}
