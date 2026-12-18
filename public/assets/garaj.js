// Garaj: kullanıcı sitenin adını ve ne iş yaptığını tek cümleyle yazar; Jev sektörü, girecek bölümleri, tasarım yönünü
// ve her bölümün parçasını seçip sayfayı kendisi kurar ("Jev'in sayfası" adımı). Kullanıcı isterse garajda devam eder:
// Jev'in olasılık sırasına dizdiği yönleri ve parçaları tıkladıkça önizleme canlı değişir. Yazılar önizlemede tıklanarak
// değiştirilir. Model metin yazmaz: metinler kullanıcıdan ya da sektör şablonlarındaki sabit örneklerden gelir; örnek
// kalan yazılar işaretlenir.
import { validateContent, ContentError, SECTION_LABEL } from "/shared/content.js";
import { byId, tarif, garajSayfasi, garajVarsayilan, garajListeleri, garajSirala, yonSiralamasi, hazirla } from "/shared/secim.js";
import { YONLER, YON_ADLARI } from "/shared/yonler.js";
import { buildPage } from "/shared/render.js";
import { SEKTORLER, SEKTOR, BASTA_KAPALI, GARAJ_BOLUMLERI, baglantilariOnar } from "/shared/sablonlar.js";
import { KARAR_BOLUMLERI, sektorOku, bolumKararlari, otomatikIcerik, otomatikGirdi, grafikKonulari, grafikKonuOku, yonDesenleri, desenOku } from "/shared/otomatik.js";
import { DESENLER } from "/shared/desenler.js";
import { veriAyristir, veriYaz } from "/shared/veri.js";
import { cerceveYerlesimi, kucult, mutlak, dosyaAdi, indir, sekmedeAc, cssYukle, kisaKaynak } from "/assets/sayfa-araclari.js";

const $ = (id) => document.getElementById(id);
const KEY = "jev-garaj-v1";
const GELISMIS_KEY = "jev-sayfa-kurucu-v1";
const CEKIRDEK = ["ust", "giris", "alt"]; // her sayfada olan bölümler
const ILK = 6; // her bölümde önce gösterilen parça sayısı
const RENKLER = ["#1f2a44", "#7a3b1d", "#1d4ed8", "#0f766e", "#3f6212", "#b45309", "#d62828", "#be185d", "#6d28d9"];
const ZORUNLU = new Set(["marka", "giris.baslik"]);
const ETIKET = { ...SECTION_LABEL, giris: "Giriş", marka: "Site adı", menu: "Menü", dugme: "Menü düğmesi" };

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const getIn = (o, yol) => yol.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);
function setIn(o, yol, v) {
  const p = yol.split(".");
  let x = o;
  for (const k of p.slice(0, -1)) x = x[k] ??= {};
  x[p.at(-1)] = v;
}
const yuzde = (v) => `%${Math.round(v * 100)}`;

// ---------------------------------------------------------------- durum
const G = {
  bilgi: null, // { marka, sektor, baslik }
  otomatik: null, // { marka, cumle, sektor, bolumKarar, grafik, desen }: Jev'in otomatik kurulum kararları ({ secilen, siralama, kaynak })
  desenSecim: undefined, // undefined: Jev'in (ya da yönün) deseni; null: desen yok; ad: kullanıcının seçtiği desen
  icerik: null, // ham içerik: şablondaki bütün bölümler (kapalılar dahil)
  ornekler: new Set(), // hâlâ örnek metin olan alanların yolları
  kapali: new Set(),
  yon: null,
  yonSirasi: null, // { siralama: [{ yon, olasilik }], kaynak }
  siralar: {}, // yön → { bolumler, provider, model, uyari }
  secimler: {}, // bölüm → bileşen kimliği
  elle: new Set(), // kullanıcının kendi seçtiği bölümler (yön değişince korunur)
  renk: null, // null: yönün kendi rengi
  adim: 0,
  cihaz: "masaustu",
};
const acik = new Set(); // "daha fazla" listesi açık bölümler
let css = null;
let yonSayac = 0;

function kaydet() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...G, ornekler: [...G.ornekler], kapali: [...G.kapali], elle: [...G.elle] }));
  } catch { /* gizli mod ya da dolu depolama: garaj yine çalışır */ }
}
let kayitZamanlayici;
const kaydetBirazSonra = () => { clearTimeout(kayitZamanlayici); kayitZamanlayici = setTimeout(kaydet, 400); };
function yukle() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!s || !s.icerik || !s.yon || !YONLER[s.yon]) return false;
    Object.assign(G, s, { ornekler: new Set(s.ornekler), kapali: new Set(s.kapali), elle: new Set(s.elle) });
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- içerik
/** Bütün bölümleriyle doğrulanmış içerik (Jev'e giden) */
const tamIcerik = () => validateContent({ ...G.icerik, renk: G.renk || "#2b44b8", renkOzel: Boolean(G.renk) });
/** Sayfada görünen içerik: kapatılan bölümler çıkarılır */
function sayfaIcerigi() {
  const raw = structuredClone({ ...G.icerik, renk: G.renk || "#2b44b8", renkOzel: Boolean(G.renk) });
  for (const s of G.kapali) raw[s] = null;
  return validateContent(baglantilariOnar(raw)); // kapalı bölüme giden bağlantı kalmasın
}
const varMi = (sec) => CEKIRDEK.includes(sec) || Boolean(G.icerik?.[sec]);
const acikMi = (sec) => varMi(sec) && !G.kapali.has(sec);
const aktifSecimler = () => Object.fromEntries(Object.entries(G.secimler).filter(([sec]) => acikMi(sec)));
const siralama = (sec) => G.siralar[G.yon]?.bolumler?.[sec]?.siralama || [];
/** Sayfanın deseni: kullanıcının seçimi; yoksa Jev'in bu yön için seçtiği; o da yoksa yönün ilk deseni (kural) */
function aktifDesen() {
  if (G.desenSecim !== undefined) return G.desenSecim;
  const d = G.otomatik?.desen;
  if (d && d.yon === G.yon && d.secilen) return d.secilen;
  return yonDesenleri(G.yon)[0] || null;
}
/** Sayfada görünen bölümlerdeki örnek yazılar */
const kalanOrnekler = () => [...G.ornekler].filter((y) => { const k = y.split(".")[0]; return !GARAJ_BOLUMLERI.includes(k) || acikMi(k); });

function yolEtiketi(yol) {
  const p = yol.split(".");
  const alan = { baslik: "başlık", metin: "açıklama", soru: "soru", cevap: "cevap", deger: "değer", etiket: "etiket", ad: "ad", fiyat: "fiyat", donem: "dönem", aciklama: "açıklama", ozellikler: "madde" };
  const bolum = ETIKET[p[0]] || p[0];
  if (p[1] === "liste") return `${bolum}, ${Number(p[2]) + 1}. öğe, ${alan[p[3]] || p[3]}${p[3] === "ozellikler" ? ` ${Number(p[4]) + 1}` : ""}`;
  return `${bolum}, ${alan[p[1]] || p[1]}`;
}

// ---------------------------------------------------------------- Jev sıralaması
async function sirala(yon) {
  const govde = { garaj: true, sektor: G.bilgi.sektor, content: tamIcerik() };
  if (yon) govde.yon = yon;
  try {
    const res = await fetch("/api/compose", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `Sunucu hatası (HTTP ${res.status}).`);
    if (j.yon) G.yonSirasi = j.yon;
    G.siralar[j.secilen] = { bolumler: j.bolumler, provider: j.provider, model: j.model, uyari: j.uyari };
    return j.secilen;
  } catch (e) {
    // Sunucuya ulaşılamazsa sıralama tarayıcıda kurallarla yapılır; arayüz bunu söyler
    const c = tamIcerik();
    if (!yon) G.yonSirasi = yonSiralamasi(null, c);
    const secilen = yon || G.yonSirasi.siralama[0].yon;
    const { s, secs } = hazirla(c);
    G.siralar[secilen] = { bolumler: garajSirala(garajListeleri(c, s, secs, secilen), {}), provider: null, model: null, uyari: `Jev'e ulaşılamadı (${e.message}); parçalar kurallara göre sıralandı.` };
    return secilen;
  }
}
/** Kullanıcının kendi seçmediği bölümlere bu yönde Jev'in ilk sıradaki parçasını koyar */
function varsayilanlariUygula() {
  const b = G.siralar[G.yon]?.bolumler || {};
  const acikBolumler = Object.fromEntries(Object.entries(b).filter(([sec]) => acikMi(sec)));
  const v = garajVarsayilan(acikBolumler);
  for (const [sec, l] of Object.entries(b)) {
    const ids = l.siralama.map((x) => x.id);
    if (G.elle.has(sec) && ids.includes(G.secimler[sec])) continue;
    G.secimler[sec] = v[sec] || ids[0];
  }
}

// ---------------------------------------------------------------- önizleme ve yerinde düzeltme
const DUZENLE_CSS = `
[data-alan]{cursor:text;border-radius:2px;transition:outline-color .1s}
[data-alan]:hover{outline:2px dashed rgba(43,68,184,.6);outline-offset:3px}
[data-alan]:focus{outline:2px solid #2b44b8;outline-offset:3px}
[data-ornek]{text-decoration-line:underline;text-decoration-color:rgba(255,215,64,.9);text-decoration-thickness:.32em;text-underline-offset:-.12em;text-decoration-skip-ink:none}
[data-parlat]{animation:parlat 1.2s ease-out}
@keyframes parlat{0%{box-shadow:0 0 0 6px rgba(255,227,110,.95)}100%{box-shadow:0 0 0 6px rgba(255,227,110,0)}}
@media (prefers-reduced-motion: reduce){[data-parlat]{animation:none;outline:3px solid #ffe36e}}`;

let sonHtml = "";
async function ciz(odak) {
  if (!css) css = await cssYukle();
  let c;
  try {
    c = sayfaIcerigi();
  } catch (e) {
    if (e instanceof ContentError) return durum(e.message);
    throw e;
  }
  let r = await buildPage("", c, garajSayfasi(G.yon, aktifSecimler(), aktifDesen()), css, { duzenle: true, garaj: true });
  // Bir parça bu içerikle doldurulamadıysa sıradakine geçilir (en fazla iki deneme)
  for (let deneme = 0; deneme < 2 && Object.keys(r.sorunlar).length; deneme++) {
    for (const sec of Object.keys(r.sorunlar)) {
      const ids = siralama(sec).map((x) => x.id);
      const yeni = ids[ids.indexOf(G.secimler[sec]) + 1];
      if (yeni) G.secimler[sec] = yeni;
    }
    r = await buildPage("", c, garajSayfasi(G.yon, aktifSecimler(), aktifDesen()), css, { duzenle: true, garaj: true });
  }
  sonHtml = r.html;
  const frame = $("frame");
  const eskiKaydirma = frame.contentWindow?.scrollY || 0;
  frame.addEventListener("load", () => {
    duzenlemeyiKur(frame.contentDocument);
    const hedef = odak && frame.contentDocument.getElementById(odak);
    if (hedef) hedef.scrollIntoView({ block: "start" });
    else frame.contentWindow.scrollTo(0, eskiKaydirma);
    document.body.dataset.onizleme = String(Number(document.body.dataset.onizleme || 0) + 1);
  }, { once: true });
  frame.srcdoc = sonHtml;
  $("frameBox").hidden = false;
  $("frameEmpty").hidden = true;
  yerlesim();
}

function duzenlemeyiKur(doc) {
  if (!doc) return;
  doc.head.append(Object.assign(doc.createElement("style"), { textContent: DUZENLE_CSS }));
  for (const e of doc.querySelectorAll("[data-alan]")) {
    e.setAttribute("contenteditable", "plaintext-only");
    if (e.contentEditable !== "plaintext-only") e.setAttribute("contenteditable", "true");
    e.setAttribute("spellcheck", "true");
    const ornek = G.ornekler.has(e.dataset.alan);
    if (ornek) e.dataset.ornek = "";
    e.title = ornek ? "Örnek metin: tıklayıp kendi yazını yaz" : "Tıklayıp değiştir";
  }
  // Düzeltirken bağlantılar açılmasın
  doc.addEventListener("click", (ev) => { if (ev.target.closest?.("a")) ev.preventDefault(); }, true);
  doc.addEventListener("keydown", (ev) => {
    const e = ev.target.closest?.("[data-alan]");
    if (e && ev.key === "Enter") { ev.preventDefault(); e.blur(); }
  });
  doc.addEventListener("input", (ev) => { const e = ev.target.closest?.("[data-alan]"); if (e) yaziDegisti(doc, e); });
  doc.addEventListener("focusout", (ev) => {
    const e = ev.target.closest?.("[data-alan]");
    // zorunlu alan boş bırakılırsa son değer geri gelir
    if (e && ZORUNLU.has(e.dataset.alan) && !e.textContent.trim()) e.textContent = getIn(G.icerik, e.dataset.alan);
  });
}

function yaziDegisti(doc, e) {
  const yol = e.dataset.alan;
  const t = e.textContent.replace(/\s+/g, " ").trim();
  if (!t && ZORUNLU.has(yol)) return;
  setIn(G.icerik, yol, t);
  if (yol === "marka") setIn(G.icerik, "alt.metin", `© ${new Date().getFullYear()} ${t}`);
  if (yol === "giris.baslik" || yol === "marka") G.bilgi[yol === "marka" ? "marka" : "baslik"] = t;
  const ayni = doc.querySelectorAll(`[data-alan="${CSS.escape(yol)}"]`);
  if (G.ornekler.delete(yol)) ayni.forEach((x) => { delete x.dataset.ornek; x.title = "Tıklayıp değiştir"; });
  ayni.forEach((x) => { if (x !== e) x.textContent = t; });
  kaydetBirazSonra();
  if (adimlar()[G.adim] === "bitir") ornekListesiniYenile();
}

function odakla(sec) {
  const doc = $("frame").contentDocument;
  doc?.getElementById(sec)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
function yolaGit(yol) {
  const doc = $("frame").contentDocument;
  const e = doc?.querySelector(`[data-alan="${CSS.escape(yol)}"]`);
  if (!e) return;
  e.scrollIntoView({ block: "center" });
  e.removeAttribute("data-parlat");
  void e.offsetWidth;
  e.setAttribute("data-parlat", "");
  e.focus();
}
const yerlesim = () => cerceveYerlesimi($("viewport"), $("frameBox"), G.cihaz);
new ResizeObserver(yerlesim).observe($("viewport"));

// ---------------------------------------------------------------- adımlar
function adimlar() {
  return [...(G.otomatik ? ["ozet"] : []), "yon", ...GARAJ_BOLUMLERI.filter(varMi), "bitir"];
}
const OZEL = new Set(["ozet", "yon", "bitir"]);
const adimAdi = (a) => (a === "ozet" ? "Jev'in sayfası" : a === "yon" ? "Tasarım yönü" : a === "bitir" ? "Bitir" : ETIKET[a]);

function rayCiz() {
  const liste = adimlar();
  $("ray").replaceChildren(...liste.map((a, i) => h("li", { class: [i === G.adim ? "simdi" : "", !OZEL.has(a) && !acikMi(a) ? "kapali" : ""].join(" ") },
    h("button", { type: "button", "aria-current": i === G.adim ? "step" : null, onclick: () => adimGit(i) },
      h("span", { class: "no", "aria-hidden": "true" }, String(i + 1)), adimAdi(a)))));
}

function adimGit(i) {
  const liste = adimlar();
  G.adim = Math.max(0, Math.min(liste.length - 1, i));
  kaydet();
  adimCiz();
  const a = liste[G.adim];
  if (!OZEL.has(a)) odakla(a);
  $("adim").scrollTop = 0;
  $("adim").querySelector("h2")?.focus({ preventScroll: true });
}

function adimCiz() {
  rayCiz();
  const liste = adimlar();
  const a = liste[G.adim];
  $("geri").disabled = G.adim === 0;
  $("ileri").hidden = a === "bitir";
  $("ileri").textContent = a === "ozet" ? "Garajda düzelt" : liste[G.adim + 1] === "bitir" ? "Bunu bırak, bitir" : "Bunu bırak, sıradaki";
  $("adim").replaceChildren(...(a === "ozet" ? ozetAdimi() : a === "yon" ? yonAdimi() : a === "bitir" ? bitirAdimi() : bolumAdimi(a)).flat(Infinity).filter(Boolean));
  jevDurumu();
}

function jevDurumu() {
  const s = G.siralar[G.yon];
  if (!s) return durum("");
  durum(s.uyari || (s.provider === "jev" ? `Sıralama: Jev (${s.model || "System One"})` : s.provider === "gemini" ? `Sıralama: yedek model Gemini (${s.model})` : "Sıralama: kurallar"));
}
function durum(t) { $("durum").textContent = t; }

// ---- yön ve renk
function yonAdimi() {
  const sira = G.yonSirasi?.siralama || YON_ADLARI.map((yon) => ({ yon, olasilik: null }));
  const jev = G.yonSirasi?.kaynak === "jev";
  return [
    h("h2", { tabindex: "-1" }, "Tasarım yönü"),
    h("p", { class: "hint" }, jev ? "Jev, işine göre sekiz yönü sıraladı. Birine tıkla, sayfa hemen değişsin." : "Yönler içerikteki anahtar kelimelere göre sıralandı. Birine tıkla, sayfa hemen değişsin."),
    h("div", { class: "yonler", role: "group", "aria-label": "Tasarım yönleri" }, sira.map(({ yon, olasilik }, i) => {
      const y = YONLER[yon];
      return h("button", { type: "button", class: "yon-kart", "aria-pressed": String(yon === G.yon), onclick: () => yonSec(yon) },
        h("span", { class: "yon-ust" },
          h("span", { class: "yon-ad", style: `font-family:"${y.font.baslik}",serif;font-weight:${y.font.baslikAgirlik}` }, y.ad),
          i === 0 && olasilik != null ? h("span", { class: "rozet" }, "Jev'in ilk tercihi") : null),
        h("span", { class: "yon-kisa" }, y.kisa),
        h("span", { class: "yon-alt" },
          h("span", { class: "yon-font" }, `${y.font.baslik} ve ${y.font.govde}`),
          olasilik != null ? oran(olasilik) : null));
    })),
    h("h3", {}, "Renk"),
    h("p", { class: "hint" }, "Yönün kendi rengi sayfanın geri kalanıyla uyumlu seçildi. İstersen markanın rengini koy."),
    h("div", { class: "renkler", role: "group", "aria-label": "Marka rengi" },
      h("button", { type: "button", class: "renk yonun", "aria-pressed": String(!G.renk), onclick: () => renkSec(null), title: "Yönün kendi rengi" },
        h("span", { class: "nokta", style: `background:${YONLER[G.yon].renk.varsayilanMarka}` }), "Yönün rengi"),
      RENKLER.map((r) => h("button", { type: "button", class: "renk", "aria-pressed": String(G.renk === r), "aria-label": `Renk ${r}`, title: r, onclick: () => renkSec(r) },
        h("span", { class: "nokta", style: `background:${r}` }))),
      h("label", { class: "renk ozel" },
        h("input", { type: "color", value: G.renk && !RENKLER.includes(G.renk) ? G.renk : "#2b44b8", onchange: (e) => renkSec(e.target.value) }),
        "Kendi rengin")),
    h("h3", {}, "Zemin deseni"),
    h("p", { class: "hint" }, "Giriş ve çağrı bölümlerinin zeminine yönün rengiyle hafifçe basılır (Hero Patterns)."),
    h("div", { class: "sektor-degis" }, h("label", { for: "yDesen" }, "Desen"), desenSecici("yDesen")),
  ];
}
/** Zemin deseni seçici: yöne yakışan desenler önce (Jev'in olasılıklarıyla), sonra diğerleri, en sonda "desen yok" */
function desenSecici(id) {
  const yonun = yonDesenleri(G.yon);
  const d = G.otomatik?.desen;
  const olas = (ad) => (d && d.yon === G.yon ? d.siralama.find((x) => x.id === ad)?.olasilik : null);
  const etiket = (ad) => `${DESENLER[ad].ad}${olas(ad) != null ? ` (Jev ${yuzde(olas(ad))})` : ""}`;
  const simdiki = aktifDesen();
  const sec = h("select", { id, onchange: (e) => desenSec(e.target.value) },
    h("optgroup", { label: `${YONLER[G.yon].ad} yönüne yakışanlar` }, yonun.map((ad) => h("option", { value: ad }, etiket(ad)))),
    h("optgroup", { label: "Diğer desenler" }, Object.keys(DESENLER).filter((ad) => !yonun.includes(ad)).map((ad) => h("option", { value: ad }, DESENLER[ad].ad))),
    h("option", { value: "" }, "Desen yok"));
  sec.value = simdiki || "";
  return sec;
}
async function desenSec(ad) {
  G.desenSecim = ad || null;
  kaydet();
  await ciz(aktifSecimler().giris ? "giris" : null);
}
async function grafikKonuSec(id) {
  const k = grafikKonulari(G.bilgi.sektor).find((x) => x.id === id);
  if (!k) return;
  // konu değişince örnek veri de değişir; grafik türü verinin biçimine göre yeniden sıralanır
  G.icerik.grafik = { ...structuredClone(k.grafik), konu: k.id };
  for (const y of [...G.ornekler]) if (y.startsWith("grafik.")) G.ornekler.delete(y);
  for (const y of ["grafik.baslik", "grafik.metin", "grafik.veriler"]) G.ornekler.add(y);
  if (G.otomatik) G.otomatik.grafik = { ...(G.otomatik.grafik || {}), secilen: id, kaynak: "kullanici" };
  await yenidenSirala("grafik");
}
/** İçerik, parçaların uygunluğunu değiştirdi: Jev bütün bölümleri bu yönde yeniden sıralar (elle seçilenler korunur) */
async function yenidenSirala(odak) {
  G.siralar = {};
  G.elle.delete(odak);
  durum("Jev parçaları yeniden sıralıyor…");
  await sirala(G.yon);
  varsayilanlariUygula();
  kaydet();
  adimCiz();
  await ciz(odak);
}
function oran(v) {
  return h("span", { class: "oran", title: `Jev'in olasılığı ${yuzde(v)}` },
    h("span", { class: "cubuk", "aria-hidden": "true" }, h("span", { style: `width:${Math.max(2, Math.round(v * 100))}%` })), yuzde(v));
}

async function yonSec(yon) {
  if (yon === G.yon && G.siralar[yon]) return;
  const t = ++yonSayac;
  G.yon = yon;
  adimCiz();
  await ciz(); // yazı tipi ve renk hemen değişir; parçalar aynı kalır
  if (!G.siralar[yon]) {
    durum("Jev bu yön için parçaları sıralıyor…");
    await sirala(yon);
    if (t !== yonSayac) return; // bu arada başka bir yön seçildi
  }
  varsayilanlariUygula();
  kaydet();
  adimCiz();
  await ciz();
}
async function renkSec(r) {
  G.renk = r;
  kaydet();
  adimCiz();
  await ciz();
}

// ---- bölüm adımı
function bolumAdimi(sec) {
  const parcalar = [];
  const secenekli = !CEKIRDEK.includes(sec);
  if (secenekli) {
    parcalar.push(h("label", { class: "anahtar" },
      h("input", { type: "checkbox", checked: !G.kapali.has(sec), onchange: (e) => bolumAcKapa(sec, e.target.checked) }),
      h("span", {}, "Bu bölüm sayfada olsun")));
    const k = G.otomatik?.bolumKarar?.[sec];
    if (k) parcalar.push(h("p", { class: "hint" }, k.kaynak === "jev"
      ? `Jev bu bölümü sayfaya ${k.girsin ? "aldı" : "almadı"}${k.olasilik != null ? ` (girsin olasılığı ${yuzde(k.olasilik)})` : ""}.`
      : `Bu bölüm kurala göre ${k.girsin ? "açık" : "kapalı"} geldi.`));
    if (G.kapali.has(sec)) {
      if (BASTA_KAPALI.includes(sec)) parcalar.push(h("p", { class: "not" }, sec === "fiyatlar" ? "Bu bölüm örnek fiyatlarla gelir. Açarsan fiyatlara önizlemede tıklayıp kendi fiyatlarını yaz." : "Bu bölüm örnek sayılarla gelir. Açarsan sayılara önizlemede tıklayıp kendi rakamlarını yaz."));
      else parcalar.push(h("p", { class: "hint" }, "Bu bölüm şu an sayfada yok."));
      return [h("h2", { tabindex: "-1" }, ETIKET[sec]), ...parcalar];
    }
  }
  const b = G.siralar[G.yon]?.bolumler?.[sec];
  const l = b?.siralama || [];
  const aciklama = !b ? "Bu bölüm için uygun parça bulunamadı."
    : b.kaynak === "jev" ? `Jev bu bölümün ${l.filter((x) => x.olasilik != null).length} parçasını olasılığa göre sıraladı. Tıkla, önizlemede dene.`
    : b.kaynak === "tek" ? "Bu içerik için uygun tek parça var."
    : "Parçalar kurallara göre sıralandı. Tıkla, önizlemede dene.";
  const ilk = l.slice(0, ILK);
  const kalan = l.slice(ILK);
  const parcaDugmesi = (x, i) => {
    const c = byId[x.id];
    const [bas, ...diger] = parcaTarifi(c);
    return h("li", {}, h("button", { type: "button", class: "parca", "aria-pressed": String(G.secimler[sec] === x.id), "data-id": x.id, onclick: () => parcaSec(sec, x.id) },
      h("span", { class: "p-ust" }, h("b", {}, bas), i === 0 && x.olasilik != null ? h("span", { class: "rozet" }, "Jev'in ilk tercihi") : null),
      diger.length ? h("span", { class: "p-tarif" }, diger.join(", ")) : null,
      h("span", { class: "p-alt" }, h("small", {}, `${c.kutuphane}, ${kisaKaynak(c.kaynak || c.ad)}`), x.olasilik != null ? oran(x.olasilik) : null)));
  };
  return [
    h("h2", { tabindex: "-1" }, ETIKET[sec]),
    ...parcalar,
    h("p", { class: "hint" }, aciklama),
    h("ul", { class: "parcalar" }, ilk.map(parcaDugmesi)),
    kalan.length
      ? acik.has(sec)
        ? [h("h3", {}, "Diğer uygun parçalar"), h("p", { class: "hint" }, "Bunlar Jev'e sorulmadı; yönün kurallarına göre sıralandı."), h("ul", { class: "parcalar" }, kalan.map((x, i) => parcaDugmesi(x, i + ILK)))]
        : h("button", { type: "button", class: "btn ghost daha", onclick: () => { acik.add(sec); adimCiz(); } }, `Daha fazla göster (${kalan.length})`)
      : null,
    ekAlanlar(sec),
    h("p", { class: "hint ipucu" }, "Yazıları değiştirmek için önizlemede üzerine tıkla. Sarı çizgili yazılar örnek metin."),
  ];
}

/** Parçanın tarifi, ayırt edici özellik başta: hizalama ve zemin gibi genel özellikler sona alınır */
function parcaTarifi(c) {
  const parca = tarif(c).split("; ");
  const genel = (t) => /hizalı başlık|ortalanmış başlık|zeminli alt bilgi/.test(t);
  return [...parca.filter((t) => !genel(t)), ...parca.filter(genel)];
}

/** Bazı bölümlerin önizlemede tıklanarak değiştirilemeyen ayarları */
function ekAlanlar(sec) {
  if (sec === "giris") {
    return h("details", { class: "ek", open: G.icerik.giris.gorsel ? true : null },
      h("summary", {}, "Fotoğraf ekle (isteğe bağlı)"),
      h("p", { class: "hint" }, "Bir fotoğraf adresi verirsen yalnızca fotoğraf gösterebilen parçalar sıralanır."),
      h("label", { for: "gGorsel" }, "Fotoğraf adresi"),
      h("input", { id: "gGorsel", type: "url", placeholder: "https://…", value: G.icerik.giris.gorsel || "" }),
      h("label", { for: "gGorselAlt" }, "Fotoğrafta ne var?"),
      h("input", { id: "gGorselAlt", value: G.icerik.giris.gorsel_aciklama || "", placeholder: "Ekran okuyucular için kısa bir açıklama" }),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", onclick: () => gorselUygula($("gGorsel").value.trim(), $("gGorselAlt").value.trim()) }, "Uygula"),
        G.icerik.giris.gorsel ? h("button", { type: "button", class: "btn link", onclick: () => gorselUygula("", "") }, "Fotoğrafı kaldır") : null),
      h("div", { id: "gGorselHata", role: "alert" }));
  }
  if (sec === "cagri") {
    return h("div", { class: "ek" },
      h("label", { for: "gCagri" }, "Düğme nereye gitsin?"),
      h("input", { id: "gCagri", value: G.icerik.cagri?.birincil?.adres && G.icerik.cagri.birincil.adres !== "#" ? G.icerik.cagri.birincil.adres.replace(/^mailto:|^tel:/, "") : "", placeholder: "E-posta, telefon ya da web adresi", onchange: (e) => cagriAdresi(e.target.value) }),
      h("p", { class: "hint" }, "Örn. merhaba@ornek.com, 0555 123 45 67 ya da https://…"));
  }
  if (sec === "grafik" && G.icerik.grafik) {
    const g = G.icerik.grafik;
    const konular = G.bilgi?.sektor ? grafikKonulari(G.bilgi.sektor) : [];
    const ornek = G.ornekler.has("grafik.veriler");
    return h("details", { class: "ek", open: true },
      h("summary", {}, "Grafiğin verisi"),
      ornek ? h("p", { class: "not" }, "Bu sayılar örnek. Kendi sayılarını yaz; grafik türü verinin biçimine göre yeniden seçilir.") : null,
      konular.length ? [
        h("label", { for: "gKonu" }, "Grafiğin konusu"),
        (() => {
          const k = G.otomatik?.grafik;
          const olas = (id) => k?.siralama?.find((x) => x.id === id)?.olasilik;
          const sel = h("select", { id: "gKonu", onchange: (e) => grafikKonuSec(e.target.value) },
            konular.map((x) => h("option", { value: x.id }, `${x.ad}${olas(x.id) != null ? ` (Jev ${yuzde(olas(x.id))})` : ""}`)));
          sel.value = g.konu || konular[0].id;
          return sel;
        })(),
        h("p", { class: "hint" }, "Konu değişirse örnek veri de değişir."),
      ] : null,
      h("label", { for: "gVeri" }, "Veriler"),
      h("textarea", { id: "gVeri", rows: "8", spellcheck: "false" }, veriYaz(g.veriler, g.birim)),
      h("p", { class: "hint" }, "Her satıra bir etiket ve sayı yaz, ör. \"Ocak: 120\". İki seri için iki sayı: \"Ocak: 120 / 95\"."),
      h("label", { for: "gBirim" }, "Birim"),
      h("input", { id: "gBirim", value: g.birim || "", placeholder: "Örn. kişi, TL, % (pay grafiği için %)" }),
      h("label", { for: "gSeri" }, "Seri adları (iki seri varsa)"),
      h("input", { id: "gSeri", value: (g.seriler || []).join(", "), placeholder: "Örn. Bu yıl, Geçen yıl" }),
      h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: grafikVeriUygula }, "Uygula")),
      h("div", { id: "gVeriHata", role: "alert" }));
  }
  if (sec === "alt") {
    const a = G.icerik.alt;
    const alan = (k, label, ph) => [h("label", { for: `gAlt-${k}` }, label), h("input", { id: `gAlt-${k}`, value: a[k] || "", placeholder: ph, onchange: (e) => { a[k] = e.target.value.trim(); kaydet(); ciz("alt"); } })];
    return h("div", { class: "ek" },
      h("p", { class: "hint" }, "İletişim bilgileri alt bilgide görünür. Boş bıraktığın görünmez."),
      alan("adres", "Adres", "Örn. Atakum, Samsun"),
      alan("saatler", "Çalışma saatleri", "Örn. Hafta içi 09:00–18:00"),
      alan("eposta", "E-posta", "Örn. merhaba@ornek.com"));
  }
  return null;
}
async function grafikVeriUygula() {
  const { veriler, yuzde: yuzdeli, ikiSeri, atlanan } = veriAyristir($("gVeri").value, { satir: true });
  const hata = (t) => $("gVeriHata").replaceChildren(h("p", { class: "notice err" }, t));
  if (atlanan.length) return hata(`Şu satırlarda sayı bulunamadı: ${atlanan.slice(0, 3).join(" | ")}`);
  if (veriler.length < 2) return hata("Grafik için en az iki satır gerekiyor.");
  if (veriler.length > 12) return hata("En fazla 12 satır yazabilirsin.");
  const seriler = $("gSeri").value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 2);
  const birim = $("gBirim").value.trim() || (yuzdeli ? "%" : "");
  G.icerik.grafik = { ...G.icerik.grafik, veriler, birim, seriler: ikiSeri ? seriler : seriler.slice(0, 1) };
  G.ornekler.delete("grafik.veriler");
  await yenidenSirala("grafik");
}
async function gorselUygula(url, alt) {
  if (url && !/^https:\/\/\S+$/i.test(url)) { $("gGorselHata").replaceChildren(h("p", { class: "notice err" }, "Fotoğraf adresi https:// ile başlamalı.")); return; }
  G.icerik.giris.gorsel = url;
  G.icerik.giris.gorsel_aciklama = alt;
  // fotoğraf hangi parçaların uygun olduğunu değiştirir: bütün yönlerin sıralaması yeniden alınır
  G.siralar = {};
  G.elle.delete("giris");
  durum("Jev parçaları yeniden sıralıyor…");
  await sirala(G.yon);
  varsayilanlariUygula();
  kaydet();
  adimCiz();
  await ciz("giris");
}
function cagriAdresi(v) {
  const t = v.trim();
  const adres = !t ? "#" : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? `mailto:${t}` : /^[+\d][\d\s()-]{6,}$/.test(t) ? `tel:${t.replace(/[\s()-]/g, "")}` : /^https?:\/\//i.test(t) ? t : `https://${t}`;
  G.icerik.cagri.birincil = { ...(G.icerik.cagri.birincil || { etiket: "Bize ulaş" }), adres };
  kaydet();
  ciz("cagri");
}
async function parcaSec(sec, id) {
  G.secimler[sec] = id;
  G.elle.add(sec);
  kaydet();
  for (const b of $("adim").querySelectorAll(".parca")) b.setAttribute("aria-pressed", String(b.dataset.id === id));
  await ciz(sec);
}
async function bolumAcKapa(sec, ac) {
  if (ac) G.kapali.delete(sec);
  else G.kapali.add(sec);
  G.elle.add(`bolum:${sec}`); // bölüm kararını kullanıcı değiştirdi
  if (ac && !G.secimler[sec]) G.secimler[sec] = siralama(sec)[0]?.id;
  kaydet();
  adimCiz();
  await ciz(ac ? sec : null);
}

// ---- Jev'in sayfası: otomatik kurulumun kararları
function ozetAdimi() {
  const o = G.otomatik;
  const y = YONLER[G.yon];
  const sekOlas = o.sektor.siralama.find((x) => x.id === o.sektor.secilen)?.olasilik;
  const yonOlas = G.yonSirasi?.siralama?.find((x) => x.yon === G.yon)?.olasilik;
  const kim = (kaynak) => (kaynak === "jev" ? "Jev seçti" : kaynak === "kullanici" ? "Sen seçtin" : "Kurala göre");
  const satir = (ad, alt, olas, yok = false) => h("li", { class: yok ? "yok" : null },
    h("span", { class: "ne" }, h("b", {}, ad), alt ? h("small", {}, alt) : null), olas != null ? oran(olas) : h("span", {}, ""));
  const parcaAdi = (sec) => {
    const c = byId[G.secimler[sec]];
    return c ? `${parcaTarifi(c)[0]} · ${c.kutuphane}` : "";
  };
  const parcaOlas = (sec) => siralama(sec).find((x) => x.id === G.secimler[sec])?.olasilik ?? null;
  const satirlar = GARAJ_BOLUMLERI.filter(varMi).map((sec) => {
    const k = o.bolumKarar[sec];
    if (k && !acikMi(sec)) return satir(ETIKET[sec], k.kaynak === "jev" ? `Jev sayfaya almadı${k.olasilik != null ? ` (girsin ${yuzde(k.olasilik)})` : ""}` : "Kapalı", null, true);
    return satir(ETIKET[sec], parcaAdi(sec), parcaOlas(sec));
  });
  const kalan = kalanOrnekler().length;
  return [
    h("h2", { tabindex: "-1" }, "Jev sayfanı kurdu"),
    h("p", { class: "hint" }, `"${o.cumle}" cümlesinden yola çıkarak bütün seçimleri Jev yaptı. Yüzdeler Jev'in o seçime verdiği olasılık.`),
    h("h3", {}, "İşin türü"),
    h("ul", { class: "kararlar" }, satir(SEKTOR[o.sektor.secilen].ad, kim(o.sektor.kaynak), sekOlas ?? null)),
    h("div", { class: "sektor-degis" },
      h("label", { for: "oSektor" }, "Yanlışsa değiştir"),
      h("select", { id: "oSektor", onchange: (e) => e.target.value && sektorDegistir(e.target.value) },
        h("option", { value: "" }, "İş türünü seç…"),
        SEKTORLER.filter((s) => s.id !== o.sektor.secilen).map((s) => h("option", { value: s.id }, s.ad))),
      h("p", { class: "hint" }, "İş türü değişirse örnek yazılar ve Jev'in diğer seçimleri yeniden yapılır.")),
    h("h3", {}, "Tasarım yönü"),
    h("ul", { class: "kararlar" }, satir(y.ad, `${y.font.baslik} ve ${y.font.govde}`, yonOlas ?? null)),
    o.grafik && G.icerik.grafik ? [
      h("h3", {}, "Grafik"),
      h("ul", { class: "kararlar" }, (() => {
        const k = grafikKonulari(o.sektor.secilen).find((x) => x.id === (G.icerik.grafik.konu || o.grafik.secilen));
        const olas = o.grafik.siralama?.find((x) => x.id === k?.id)?.olasilik;
        return satir(k ? k.ad : "Kendi verin", `Konu: ${kim(o.grafik.kaynak)}. Türü veriye göre: ${parcaAdi("grafik") || "kapalı"}`, olas ?? null, !acikMi("grafik"));
      })()),
    ] : null,
    h("h3", {}, "Zemin deseni"),
    h("ul", { class: "kararlar" }, (() => {
      const ad = aktifDesen();
      const d = o.desen;
      const jevin = d && d.yon === G.yon && d.secilen === ad && G.desenSecim === undefined;
      const olas = jevin ? d.siralama?.find((x) => x.id === ad)?.olasilik : null;
      return satir(ad ? DESENLER[ad].ad : "Desen yok", ad ? `${jevin ? kim(d.kaynak) : G.desenSecim !== undefined ? "Sen seçtin" : "Yönün deseni"}. Giriş ve çağrı zemininde` : "Sen kapattın", olas ?? null, !ad);
    })()),
    h("div", { class: "sektor-degis" }, h("label", { for: "oDesen" }, "Değiştir"), desenSecici("oDesen")),
    h("h3", {}, "Bölümler ve parçalar"),
    h("ul", { class: "kararlar" }, satirlar),
    kalan ? h("p", { class: "notice uyari" }, h("b", {}, `${kalan} yazı örnek metin.`), " Önizlemede sarı çizgili yazılara tıklayıp kendi bilgini yaz.") : null,
    h("div", { class: "bitir-dugmeler ozet" },
      h("button", { type: "button", class: "btn primary buyuk", onclick: indirTikla }, "HTML indir"),
      h("button", { type: "button", class: "btn", onclick: async () => sekmedeAc(await sayfaHtml()) }, "Yeni sekmede aç"),
      h("button", { type: "button", class: "btn ghost", onclick: () => adimGit(1) }, "Garajda düzelt")),
    h("p", { class: "hint" }, "Garajda Jev'in sıradaki yönlerini ve parçalarını tek tek deneyebilir, bölüm ekleyip çıkarabilirsin."),
    h("hr"),
    h("button", { type: "button", class: "btn link", id: "bastan", onclick: bastanTikla }, "Baştan başla"),
  ];
}
async function sektorDegistir(sektor) {
  const o = G.otomatik;
  $("oSektor").disabled = true;
  try {
    await otomatikKur({ marka: o.marka, cumle: o.cumle, sektor });
  } catch (e) {
    durum(e.message);
  }
}

// ---- bitir
function bitirAdimi() {
  const y = YONLER[G.yon];
  const bolumSayisi = adimlar().filter((a) => !OZEL.has(a) && acikMi(a)).length;
  return [
    h("h2", { tabindex: "-1" }, "Sayfan hazır"),
    h("p", {}, `${y.ad} yönünde, ${bolumSayisi} bölümlük bir ana sayfa. Yazı tipleri ${y.font.baslik} ve ${y.font.govde}.`),
    h("div", { id: "ornekler" }),
    h("div", { class: "bitir-dugmeler" },
      h("button", { type: "button", class: "btn primary buyuk", onclick: indirTikla }, "HTML indir"),
      h("button", { type: "button", class: "btn", onclick: async () => sekmedeAc(await sayfaHtml()) }, "Yeni sekmede aç"),
      h("button", { type: "button", class: "btn ghost", onclick: gelismiseGec }, "Gelişmiş'te aç")),
    h("p", { class: "hint" }, "Gelişmiş'te bütün yazıları formda görebilir; galeri, yorum ve ekip gibi bölümler ekleyebilirsin."),
    h("hr"),
    h("button", { type: "button", class: "btn link", id: "bastan", onclick: bastanTikla }, "Baştan başla"),
  ];
}
function ornekListesiniYenile() {
  const kutu = $("ornekler");
  if (!kutu) return;
  const kalan = kalanOrnekler();
  if (!kalan.length) { kutu.replaceChildren(h("p", { class: "notice tamam" }, "Bütün yazılar senin. İndirmeye hazır.")); return; }
  kutu.replaceChildren(h("div", { class: "notice uyari" },
    h("p", {}, h("b", {}, `${kalan.length} yazı hâlâ örnek metin.`), " Bunlar senin işini anlatmıyor; yayımlamadan önce değiştir. Birine tıkla, önizlemede açılsın."),
    h("ul", { class: "ornek-listesi" }, kalan.slice(0, 12).map((yol) => h("li", {}, h("button", { type: "button", class: "btn link", onclick: () => yolaGit(yol) }, yolEtiketi(yol))))),
    kalan.length > 12 ? h("p", { class: "hint" }, `ve ${kalan.length - 12} yazı daha.`) : null));
}
/** Kullanıcı Jev'in otomatik kurduğu sayfada hiçbir seçimi değiştirmediyse kaynak notu bunu söyler */
const jevSecti = () => Boolean(G.otomatik) && !G.elle.size && !G.renk && G.desenSecim === undefined && G.yon === G.yonSirasi?.siralama?.[0]?.yon;
async function sayfaHtml() {
  const r = await buildPage("", sayfaIcerigi(), garajSayfasi(G.yon, aktifSecimler(), aktifDesen()), css, { garaj: true, jevSecti: jevSecti() });
  return mutlak(kucult(r.html, $("frame").contentDocument));
}
async function indirTikla() {
  indir(await sayfaHtml(), dosyaAdi(G.icerik.marka));
}
function gelismisIcerigi() {
  const raw = structuredClone({ ...G.icerik, renk: G.renk || "#2b44b8", renkOzel: Boolean(G.renk) });
  for (const s of G.kapali) delete raw[s];
  return baglantilariOnar(raw);
}
function gelismiseGec(ev) {
  ev?.preventDefault?.();
  if (G.icerik) {
    try { localStorage.setItem(GELISMIS_KEY, JSON.stringify({ preset: "kendi", custom: gelismisIcerigi() })); } catch { /* depolama yok */ }
  }
  location.href = "/gelismis";
}
let bastanOnay = false;
function bastanTikla(ev) {
  if (!bastanOnay) {
    bastanOnay = true;
    ev.target.textContent = "Emin misin? Garajdaki her şey silinir. Silmek için tekrar tıkla.";
    setTimeout(() => { bastanOnay = false; if (ev.target.isConnected) ev.target.textContent = "Baştan başla"; }, 5000);
    return;
  }
  try { localStorage.removeItem(KEY); } catch { /* yok */ }
  location.reload();
}

// ---------------------------------------------------------------- başlangıç
function baslangiciGoster() {
  $("baslangic").hidden = false;
  $("garajAlani").hidden = true;
  $("bMarka").focus();
}

/** Jev'in otomatik kurulumu; sunucuya ulaşılamazsa aynı adımlar tarayıcıda kurallarla yapılır ve arayüz bunu söyler */
async function otomatikSor(girdi) {
  try {
    const res = await fetch("/api/compose", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ otomatik: true, ...girdi }) });
    const j = await res.json().catch(() => ({}));
    if (res.status === 400) throw Object.assign(new Error(j.error || "Girdi geçersiz."), { girdiHatasi: true });
    if (!res.ok) throw new Error(j.error || `Sunucu hatası (HTTP ${res.status}).`);
    return j;
  } catch (e) {
    if (e.girdiHatasi) throw e;
    const sektor = girdi.sektor ? { secilen: girdi.sektor, siralama: [], kaynak: "kullanici" } : sektorOku(null, girdi.cumle);
    const grafik = girdi.grafik ? { secilen: girdi.grafik, siralama: [], kaynak: "kullanici" } : grafikKonuOku(null, sektor.secilen);
    const { icerik, ornekler } = otomatikIcerik({ marka: girdi.marka, cumle: girdi.cumle, sektor: sektor.secilen, grafikKonu: grafik.secilen });
    const c = validateContent({ ...icerik, renk: "#2b44b8", renkOzel: false });
    const yon = yonSiralamasi(null, c);
    const secilen = yon.siralama[0].yon;
    const { s, secs } = hazirla(c);
    return {
      otomatik: { marka: girdi.marka, cumle: girdi.cumle, sektor, bolumKarar: bolumKararlari({}), grafik, desen: desenOku(null, secilen) },
      icerik, ornekler, yon, secilen, bolumler: garajSirala(garajListeleri(c, s, secs, secilen), {}),
      provider: null, model: null, uyari: `Jev'e ulaşılamadı (${e.message}); seçimler kurallara göre yapıldı.`,
    };
  }
}

async function otomatikKur(girdi) {
  const g = otomatikGirdi(girdi);
  if (g.hata) throw Object.assign(new Error(g.hata), { girdiHatasi: true });
  durum("Jev sayfanı kuruyor…");
  const j = await otomatikSor(g);
  const kapali = new Set(KARAR_BOLUMLERI.filter((sec) => j.otomatik.bolumKarar[sec] && !j.otomatik.bolumKarar[sec].girsin));
  if (j.otomatik.desen) j.otomatik.desen.yon = j.secilen; // Jev deseni bu yön için seçti
  Object.assign(G, {
    bilgi: { marka: g.marka, sektor: j.otomatik.sektor.secilen, baslik: j.icerik.giris.baslik },
    otomatik: j.otomatik,
    icerik: j.icerik,
    ornekler: new Set(j.ornekler),
    kapali,
    yon: j.secilen,
    yonSirasi: j.yon,
    siralar: { [j.secilen]: { bolumler: j.bolumler, provider: j.provider, model: j.model, uyari: j.uyari } },
    secimler: {},
    elle: new Set(),
    renk: null,
    desenSecim: undefined,
    adim: 0,
  });
  if (!css) css = await cssYukle();
  varsayilanlariUygula();
  kaydet();
  garajiAc();
}

$("baslaForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const girdi = { marka: $("bMarka").value.trim(), cumle: $("bCumle").value.trim() };
  const hata = !girdi.marka ? "Sitenin adını yaz." : !girdi.cumle ? "Ne iş yaptığını bir cümleyle yaz." : otomatikGirdi(girdi).hata;
  if (hata) { $("bHata").replaceChildren(h("p", { class: "notice err" }, hata)); return; }
  $("bHata").replaceChildren();
  $("bGir").disabled = true;
  $("bGir").textContent = "Jev sayfanı kuruyor…";
  // dar ekranda önizleme telefon genişliğinde başlar
  G.cihaz = matchMedia("(max-width: 960px)").matches ? "mobil" : "masaustu";
  document.querySelector(`input[name="device"][value="${G.cihaz}"]`).checked = true;
  try {
    await otomatikKur(girdi);
  } catch (e) {
    $("bHata").replaceChildren(h("p", { class: "notice err" }, e.message));
  } finally {
    $("bGir").disabled = false;
    $("bGir").textContent = "Jev sayfamı kursun";
  }
});

function garajiAc() {
  $("baslangic").hidden = true;
  $("garajAlani").hidden = false;
  yonFontlariniYukle();
  adimCiz();
  ciz();
}
/** Yön kartlarındaki adlar kendi başlık yazı tipleriyle görünsün (yalnızca gereken harfler indirilir) */
function yonFontlariniYukle() {
  if (document.getElementById("yonFontlari")) return;
  const aileler = new Map();
  for (const k of YON_ADLARI) aileler.set(YONLER[k].font.baslik, YONLER[k].font.baslikAgirlik);
  const harfler = [...new Set(YON_ADLARI.map((k) => YONLER[k].ad).join(""))].join("");
  const q = [...aileler].map(([f, w]) => `family=${f.replace(/ /g, "+")}:wght@${w}`).join("&");
  document.head.append(h("link", { id: "yonFontlari", rel: "stylesheet", href: `https://fonts.googleapis.com/css2?${q}&text=${encodeURIComponent(harfler)}&display=swap` }));
}

$("geri").addEventListener("click", () => adimGit(G.adim - 1));
$("ileri").addEventListener("click", () => adimGit(G.adim + 1));
$("download").addEventListener("click", indirTikla);
$("open").addEventListener("click", async () => sekmedeAc(await sayfaHtml()));
$("gelismisLink").addEventListener("click", (ev) => { if (G.icerik) gelismiseGec(ev); });
for (const r of document.querySelectorAll('input[name="device"]')) r.addEventListener("change", () => { G.cihaz = r.value; yerlesim(); kaydet(); });
// bitir adımı çizilince örnek listesi doldurulur
new MutationObserver(() => { if ($("ornekler") && !$("ornekler").childElementCount) ornekListesiniYenile(); }).observe($("adim"), { childList: true });

if (yukle()) {
  document.querySelector(`input[name="device"][value="${G.cihaz}"]`)?.click();
  garajiAc();
} else baslangiciGoster();
