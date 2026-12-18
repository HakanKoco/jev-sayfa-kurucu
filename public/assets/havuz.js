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
import { onizlemeKur, onizlemeCss, izle, birak } from "/assets/onizleme.js";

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
const CSS = await onizlemeCss();

/** Bileşeni tek bloklu bir sayfa olarak kurar (örnek içerik, seçili yön) */
async function sayfaHtml(oge, yon) {
  const icerik = validateContent(ornekIcerik(oge, ORNEK_ICERIK, ORNEK_GRAFIKLER));
  const { html } = await buildPage("", icerik, { yon, bloklar: [{ anahtar: oge.bolum, bolum: oge.bolum, id: oge.id, zemin: "a" }] }, CSS, {});
  return html;
}
function onizle(kutu, oge, kip) {
  const yon = DURUM.yon;
  return onizlemeKur(kutu, { baslik: oge.baslik, genislik: GENISLIK[oge.bolum] || 1280, html: () => sayfaHtml(oge, yon) }, kip);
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

function kart(oge) {
  const kucuk = h("div", { class: "kucuk" });
  const li = h("li", { class: "kart-b", "data-id": oge.id },
    h("button", { type: "button", onclick: () => detayAc(oge), "aria-label": `${oge.baslik}: büyük önizleme ve özellikler` },
      kucuk,
      h("div", { class: "bilgi" },
        h("b", {}, oge.baslik),
        h("small", {}, oge.alt),
        oge.rozetler.length ? h("div", { class: "rozetler" }, oge.rozetler.map((r) => h("span", { class: oge.bolum === "grafik" ? "grafik" : null }, r))) : null)));
  li._kurucu = () => (oge.desen ? desenKur(kucuk, oge) : onizle(kucuk, oge, "kucuk"));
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
  for (const el of $("kartlar").children) birak(el);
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
    izle(k, k._kurucu);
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
  else detayKaldir = onizle(kutu, oge, "buyuk");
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

$("ozet").textContent = `Jev'in seçebildiği ${OGELER.length} hazır parça: ${OGELER.filter((o) => o.kategori === "grafik").length} grafik, ${OGELER.filter((o) => o.kategori === "desen").length} desen ve sayfa bölümleri. Hepsi açık kaynak kütüphanelerden geldi; önizlemeler örnek bir kahveci sitesinin yazılarıyla, seçtiğin tasarım yönünde çizilir. Bir parçaya tıklayınca büyük hâlini ve Jev'in onu hangi bilgilerle seçtiğini görürsün.`;

const ilk = decodeURIComponent(location.hash.slice(1));
if (KATEGORILER.some((k) => k.id === ilk)) DURUM.kategori = ilk;
kategoriDugmeleri();
ciz();
const acilacak = OGELER.find((o) => o.id === ilk);
if (acilacak) detayAc(acilacak);
