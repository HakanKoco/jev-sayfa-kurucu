// Bileşen havuzu sayfası: Jev'in seçebildiği bütün hazır parçalar, örnek bir içerikle ve seçilen tasarım yönünde canlı çizilir.
// Önizlemeler görünür olunca kurulur, uzaklaşınca kaldırılır (yüzlerce iframe aynı anda açık kalmaz).
import { HAVUZ } from "/shared/havuz.js";
import { GRAFIK_ADAY, tarif } from "/shared/secim.js";
import { EKLER } from "/shared/ekler.js";
import { DESENLER, desenUrl } from "/shared/desenler.js";
import { validateContent } from "/shared/content.js";
import { YONLER, YON_ADLARI } from "/shared/yonler.js";
import { buildPage } from "/shared/render.js";
import { ORNEK_ICERIK, ORNEK_GRAFIKLER } from "/shared/ornek-icerik.js";
import { kisaKaynak } from "/assets/sayfa-araclari.js";
import { havuzOgeleri, KATEGORILER, ornekIcerik, GENISLIK } from "/shared/havuz-katalog.js";

const $ = (id) => document.getElementById(id);
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

const OGELER = havuzOgeleri({ HAVUZ, GRAFIK_ADAY, EKLER, DESENLER, tarif, kisaKaynak, YONLER });
const DURUM = { kategori: "hepsi", ara: "", kutuphane: "", yon: "editoryal" };
// Tailwind dosyası her önizlemeye bağlantıyla gelir (tarayıcı bir kez indirir); Charts.css ve Chart.js çizim betiği metin olarak gömülür
const [charts, cizim] = await Promise.all(["/bilesen/charts/charts.min.css", "/shared/grafik-cizim.js"].map((u) => fetch(u).then((r) => (r.ok ? r.text() : ""))));
const CSS = { tailwind: "", tailwindHref: "/bilesen/bilesenler.css", charts, cizim };

// ---------------------------------------------------------------- önizleme kurma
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

/** Bileşeni tek bloklu bir sayfa olarak kurar; sayfa kendi yüksekliğini bildirir */
async function sayfaHtml(oge, yon) {
  const ham = ornekIcerik(oge, ORNEK_ICERIK, ORNEK_GRAFIKLER);
  const icerik = validateContent(ham);
  const { html } = await buildPage("", icerik, { yon, bloklar: [{ anahtar: oge.bolum, bolum: oge.bolum, id: oge.id, zemin: "a" }] }, CSS, {});
  return html;
}
function olcer(belirtec) {
  return `<script>(function(){var t=${belirtec};function s(){parent.postMessage({havuz:t,h:Math.ceil(document.documentElement.getBoundingClientRect().height)},"*")}addEventListener("load",function(){s();setTimeout(s,700)});if(window.ResizeObserver)new ResizeObserver(s).observe(document.documentElement);document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a");if(a)e.preventDefault()},true)})()</script>`;
}

/** Bir kutuya bileşenin önizlemesini kurar. kip: "kucuk" (kart) ya da "buyuk" (ayrıntı penceresi) */
function onizlemeKur(kutu, oge, kip) {
  kutu.replaceChildren(h("span", { class: "yukleniyor" }, "Çiziliyor…"));
  const belirtec = ++sayac;
  const V = GENISLIK[oge.bolum] || 1280;
  const iframe = h("iframe", { title: `${oge.baslik} önizlemesi`, sandbox: "allow-scripts", loading: "eager", tabindex: kip === "kucuk" ? "-1" : null });
  iframe.style.width = `${V}px`;
  const yerlestir = (yukseklik) => {
    const W = kutu.clientWidth;
    if (!W) return;
    const olcek = W / V;
    iframe.style.height = `${yukseklik}px`;
    iframe.style.transform = `scale(${olcek})`;
    if (kip === "kucuk") {
      const H = kutu.clientHeight;
      iframe.style.top = `${Math.max(0, (H - yukseklik * olcek) / 2)}px`;
    } else {
      kutu.style.height = `${Math.ceil(yukseklik * olcek)}px`;
    }
  };
  cerceveler.set(belirtec, { iframe, yerlestir });
  iframe.style.height = "1100px";
  const yon = DURUM.yon;
  let iptal = false; // kart görünümden çıktıysa sıradaki çizim yapılmaz
  sirayaKoy(async () => {
    if (iptal || !kutu.isConnected) return;
    const html = await sayfaHtml(oge, yon);
    if (iptal || !kutu.isConnected) return;
    iframe.srcdoc = html.replace("</body>", `${olcer(belirtec)}\n</body>`);
    kutu.replaceChildren(iframe);
    yerlestir(1100);
  });
  return () => { iptal = true; cerceveler.delete(belirtec); kutu.replaceChildren(); };
}

function desenKur(kutu, oge, olcek = 1) {
  const y = YONLER[DURUM.yon];
  kutu.replaceChildren();
  kutu.classList.add("desen");
  kutu.style.backgroundColor = y.renk.zemin;
  kutu.style.backgroundImage = desenUrl(oge.id, y.renk.varsayilanMarka, 0.32);
  kutu.style.backgroundSize = olcek === 1 ? "" : "auto";
  return () => {};
}

// ---------------------------------------------------------------- kartlar
const gozcu = new IntersectionObserver((girdiler) => {
  for (const g of girdiler) {
    const kart = g.target;
    if (g.isIntersecting && !kart._kaldir) kart._kaldir = kart._kur();
    else if (!g.isIntersecting && kart._kaldir) { kart._kaldir(); kart._kaldir = null; }
  }
}, { rootMargin: "700px 0px" });

function kart(oge) {
  const kucuk = h("div", { class: "kucuk" });
  const li = h("li", { class: "kart-b", "data-id": oge.id },
    h("button", { type: "button", onclick: () => detayAc(oge), "aria-label": `${oge.baslik}: büyük önizleme ve özellikler` },
      kucuk,
      h("div", { class: "bilgi" },
        h("b", {}, oge.baslik),
        h("small", {}, oge.alt),
        oge.rozetler.length ? h("div", { class: "rozetler" }, oge.rozetler.map((r) => h("span", { class: oge.bolum === "grafik" ? "grafik" : null }, r))) : null)));
  li._kur = () => (oge.desen ? desenKur(kucuk, oge) : onizlemeKur(kucuk, oge, "kucuk"));
  return li;
}

function suz() {
  const q = DURUM.ara.trim().toLocaleLowerCase("tr");
  return OGELER.filter((o) =>
    (DURUM.kategori === "hepsi" || o.kategori === DURUM.kategori) &&
    (!DURUM.kutuphane || o.kutuphane === DURUM.kutuphane) &&
    (!q || o.aranan.includes(q)));
}

function ciz() {
  for (const el of $("kartlar").children) { gozcu.unobserve(el); el._kaldir?.(); }
  const liste = suz();
  const ul = $("kartlar");
  ul.replaceChildren();
  $("sayi").textContent = `${liste.length} parça gösteriliyor`;
  if (!liste.length) {
    ul.append(h("li", { class: "bos" }, "Bu süzgeçle eşleşen parça yok. Aramayı kısaltmayı ya da kütüphane süzgecini kaldırmayı dene."));
    return;
  }
  const gruplu = DURUM.kategori === "hepsi";
  let son = null;
  for (const o of liste) {
    if (gruplu && o.kategori !== son) {
      son = o.kategori;
      const kat = KATEGORILER.find((k) => k.id === o.kategori);
      ul.append(h("li", { class: "grup" }, h("h2", {}, kat.ad, " ", h("small", {}, String(liste.filter((x) => x.kategori === son).length))), kat.aciklama ? h("p", {}, kat.aciklama) : null));
    }
    const k = kart(o);
    ul.append(k);
    gozcu.observe(k);
  }
}

function kategoriDugmeleri() {
  const say = (id) => (id === "hepsi" ? OGELER.length : OGELER.filter((o) => o.kategori === id).length);
  $("kategoriler").replaceChildren(...[{ id: "hepsi", ad: "Hepsi" }, ...KATEGORILER].map((k) =>
    h("button", { type: "button", "aria-pressed": String(DURUM.kategori === k.id), onclick: () => { DURUM.kategori = k.id; history.replaceState(null, "", k.id === "hepsi" ? location.pathname : `#${k.id}`); kategoriDugmeleri(); ciz(); } },
      k.ad, h("small", {}, String(say(k.id))))));
}

// ---------------------------------------------------------------- ayrıntı penceresi
let detayKaldir = null;
function detayAc(oge) {
  $("detayBaslik").textContent = oge.baslik;
  $("detayAlt").textContent = oge.alt;
  const oz = $("detayOz");
  oz.replaceChildren(...oge.ozellikler.flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]));
  const kutu = $("detayOnizleme");
  detayKaldir?.();
  $("detay").showModal();
  kutu.style.height = "";
  kutu.className = "detay-onizleme";
  kutu.style.backgroundImage = "";
  if (oge.desen) { kutu.style.height = "420px"; detayKaldir = desenKur(kutu, oge); }
  else detayKaldir = onizlemeKur(kutu, oge, "buyuk");
  history.replaceState(null, "", `#${oge.id}`);
}
$("detayKapat").addEventListener("click", () => $("detay").close());
$("detay").addEventListener("close", () => {
  detayKaldir?.();
  detayKaldir = null;
  history.replaceState(null, "", DURUM.kategori === "hepsi" ? location.pathname : `#${DURUM.kategori}`);
});
$("detay").addEventListener("click", (e) => { if (e.target === $("detay")) $("detay").close(); });

// ---------------------------------------------------------------- süzgeçler
const kutuphaneler = [...new Set(OGELER.map((o) => o.kutuphane))].sort((a, b) => a.localeCompare(b, "tr"));
$("kutuphane").replaceChildren(h("option", { value: "" }, "Hepsi"), ...kutuphaneler.map((k) => h("option", { value: k }, k)));
$("yon").replaceChildren(...YON_ADLARI.map((y) => h("option", { value: y }, YONLER[y].ad)));
$("yon").value = DURUM.yon;
let araZaman = 0;
$("ara").addEventListener("input", (e) => { clearTimeout(araZaman); araZaman = setTimeout(() => { DURUM.ara = e.target.value; ciz(); }, 160); });
$("kutuphane").addEventListener("change", (e) => { DURUM.kutuphane = e.target.value; ciz(); });
$("yon").addEventListener("change", (e) => { DURUM.yon = e.target.value; ciz(); });
window.addEventListener("resize", () => { for (const c of cerceveler.values()) c.yerlestir(parseFloat(c.iframe.style.height) || 1100); });

$("ozet").textContent = `Jev'in seçebildiği ${OGELER.length} hazır parça: ${OGELER.filter((o) => o.kategori === "grafik").length} grafik, ${OGELER.filter((o) => o.kategori === "desen").length} desen ve sayfa bölümleri. Hepsi açık kaynak kütüphanelerden geldi; önizlemeler örnek bir kahveci sitesinin yazılarıyla, seçtiğin tasarım yönünde çizilir. Bir parçaya tıklayınca büyük hâlini ve Jev'in onu hangi bilgilerle seçtiğini görürsün.`;

const ilk = decodeURIComponent(location.hash.slice(1));
if (KATEGORILER.some((k) => k.id === ilk)) DURUM.kategori = ilk;
kategoriDugmeleri();
ciz();
const acilacak = OGELER.find((o) => o.id === ilk);
if (acilacak) detayAc(acilacak);
