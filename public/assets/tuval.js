// Tuval istemcisi: kullanıcı ne istediğini yazar; /api/tuval yazıyı kurallarla ve Jev'le anlar, parçayı seçer.
// Sayfa canlı çizilir; her işlemin nasıl anlaşıldığı (kelime, Jev olasılığı ya da varsayılan) ve seçilen parçanın
// gerekçesi soldaki defterde, bütün havuz sağda görünür: seçilen parça işaretli, adaylar Jev'in olasılığıyla.
import { buildPage } from "/shared/render.js";
import { byId, tarif } from "/shared/secim.js";
import { HAVUZ } from "/shared/havuz.js";
import { GRAFIK_ADAY } from "/shared/secim.js";
import { EKLER } from "/shared/ekler.js";
import { YONLER } from "/shared/yonler.js";
import { validateContent } from "/shared/content.js";
import { DESENLER, desenUrl } from "/shared/desenler.js";
import { kuralSektor, yonDesenleri } from "/shared/otomatik.js";
import { havuzOgeleri, KATEGORILER, ornekIcerik, GENISLIK } from "/shared/havuz-katalog.js";
import { ORNEK_ICERIK, ORNEK_GRAFIKLER } from "/shared/ornek-icerik.js";
import { yeniDurum, tuvalPlan, tuvalUygula, tuvalBitir, tuvalSayfasi, elleSec, ortakIcerik } from "/shared/tuval-kur.js";
import { TURLER, blokTarifi } from "/shared/tuval-dil.js";
import { cerceveYerlesimi, kucult, mutlak, dosyaAdi, indir, sekmedeAc, cssYukle, kisaKaynak } from "/assets/sayfa-araclari.js";
import { onizlemeKur, onizlemeCss, izle, birak } from "/assets/onizleme.js";

const $ = (id) => document.getElementById(id);
const KEY = "jev-tuval-v1";
const kopya = (x) => JSON.parse(JSON.stringify(x));
const yuzde = (v) => `%${Math.round(v * 100)}`;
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
const oran = (v) => h("span", { class: "oran", title: `Jev'in olasılığı ${yuzde(v)}` },
  h("span", { class: "cubuk", "aria-hidden": "true" }, h("span", { style: `width:${Math.max(2, Math.round(v * 100))}%` })), yuzde(v));

const OGELER = havuzOgeleri({ HAVUZ, GRAFIK_ADAY, EKLER, DESENLER, tarif, kisaKaynak, YONLER });
const S = { durum: yeniDurum(), gecmis: [], geri: [], secili: null, cihaz: "masaustu", kategori: null };
let css = null;
let onizCss = null;

function kaydet() {
  try { localStorage.setItem(KEY, JSON.stringify({ durum: S.durum, gecmis: S.gecmis.slice(-40), geri: S.geri.slice(-15), secili: S.secili })); } catch { /* depolama yok */ }
}
function yukle() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!s?.durum?.bloklar) return;
    Object.assign(S, { durum: s.durum, gecmis: s.gecmis || [], geri: s.geri || [], secili: s.secili || null });
  } catch { /* bozuk kayıt: boş tuval */ }
}
const blok = (a) => S.durum.bloklar.find((b) => b.anahtar === a);

// ---------------------------------------------------------------- önizleme
let cizSayac = 0;
async function ciz() {
  const t = ++cizSayac;
  const dolu = S.durum.bloklar.some((b) => b.id);
  $("bosTuval").hidden = dolu;
  $("frameBox").hidden = !dolu;
  for (const id of ["ac", "indir"]) $(id).disabled = !dolu;
  $("geriAl").disabled = !S.geri.length;
  if (!dolu) return;
  css ||= await cssYukle();
  const { content, sayfa } = tuvalSayfasi(S.durum);
  const { html } = await buildPage("", content, sayfa, css, {});
  if (t !== cizSayac) return;
  const frame = $("frame");
  const y = frame.contentWindow?.scrollY || 0;
  await new Promise((r) => { frame.onload = r; frame.srcdoc = html; });
  const doc = frame.contentDocument;
  doc.defaultView.scrollTo(0, y);
  doc.head.append(Object.assign(doc.createElement("style"), { id: "tvSecim" }));
  doc.addEventListener("click", (e) => {
    const el = e.target.closest?.("[data-zemin][id]");
    if (e.target.closest?.("a")) e.preventDefault();
    if (el) { e.preventDefault(); sec(el.id, false); }
  }, true);
  vurgula(false);
  document.body.dataset.onizleme = String(Number(document.body.dataset.onizleme || 0) + 1);
  yerlesim();
}
function yerlesim() { cerceveYerlesimi($("viewport"), $("frameBox"), S.cihaz); }
function vurgula(kaydir) {
  const doc = $("frame").contentDocument;
  const st = doc?.getElementById("tvSecim");
  if (!st) return;
  st.textContent = S.secili ? `[id="${S.secili}"]{outline:3px solid #ffe36e;outline-offset:-3px;cursor:pointer}[data-zemin][id]:hover{outline:2px dashed rgba(28,34,48,.35);outline-offset:-2px;cursor:pointer}` : `[data-zemin][id]:hover{outline:2px dashed rgba(28,34,48,.35);outline-offset:-2px;cursor:pointer}`;
  if (kaydir && S.secili) doc.getElementById(S.secili)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
function sec(anahtar, kaydir = true) {
  if (!blok(anahtar)) return;
  S.secili = anahtar;
  S.kategori = blok(anahtar).bolum;
  kaydet();
  vurgula(kaydir);
  havuzCiz();
}

// ---------------------------------------------------------------- defter
const SONUC = { eklendi: "Eklendi", silindi: "Silindi", tasindi: "Taşındı", metin: "Yazı değişti", veri: "Veri değişti", degisti: "Parça değişti", yon: "Tasarım yönü değişti", desen: "Desen değişti", zaten: "Zaten var", anlasilmadi: "Anlaşılamadı", hata: "Yapılamadı" };
const EYLEM_AD = { ekle: "Ekle", sil: "Sil", degistir: "Değiştir", tasi: "Taşı", metin: "Yazıyı değiştir", veri: "Veriyi değiştir", yon: "Yön" };
function kaynakEtiketi(x) {
  if (!x) return null;
  if (x.kaynak === "kelime") return x.kanit ? h("mark", {}, `“${x.kanit}”`) : "kelime";
  if (x.kaynak === "jev") return x.olasilik != null ? `Jev ${yuzde(x.olasilik)}` : "Jev";
  return "varsayılan";
}
function islemKart(is) {
  const cip = (ad, deger, x) => (deger ? h("li", {}, `${ad}: `, h("b", {}, deger), x ? [" ← ", kaynakEtiketi(x)] : null) : null);
  const b = is.blok ? blok(is.blok) : null;
  return h("div", { class: `islem ${is.sonuc === "anlasilmadi" || is.sonuc === "hata" ? "anlasilmadi" : ""}` },
    h("div", { class: "islem-ust" }, `${SONUC[is.sonuc] || is.sonuc}${is.tur?.deger && TURLER[is.tur.deger] && !["yon"].includes(is.sonuc) ? `: ${TURLER[is.tur.deger].ad}` : ""}`),
    h("ul", { class: "cozum", "aria-label": "Nasıl anlaşıldı" },
      cip("Eylem", EYLEM_AD[is.eylem?.deger], is.eylem),
      // yazı ve veri değişikliğinde tür hedeften gelir; ayrıca gösterilmez
      ["metin", "veri"].includes(is.eylem?.deger) && is.hedef ? null : cip("Tür", TURLER[is.tur?.deger]?.ad, is.tur),
      cip("Yer", is.konum?.tarif, is.konum),
      cip("Hedef", is.hedef?.tarif, is.hedef),
      is.yon ? cip("Yön", YONLER[is.yon.deger]?.ad, is.yon) : null),
    is.secim ? [
      h("div", { class: "secim-satir" },
        h("button", { type: "button", onclick: () => b && sec(b.anahtar), disabled: !b, title: "Sayfada göster, havuzda adaylarını aç" }, `${is.secim.ad} · ${is.secim.kutuphane}`),
        is.secim.olasilik != null ? oran(is.secim.olasilik) : h("small", {}, is.secim.kaynak === "tek" ? "tek uygun parça" : "kurala göre")),
      h("details", {}, h("summary", {}, "Neden bu parça?"), h("ul", {}, is.secim.gerekce.map((g) => h("li", {}, g)))),
    ] : null,
    is.not?.length ? is.not.map((n) => h("p", { class: "not" }, n)) : null);
}
function gecmisCiz() {
  $("gecmis").replaceChildren(...S.gecmis.map((g) => h("li", {},
    h("p", { class: "istek" }, g.metin),
    g.islemler.map(islemKart),
    g.uyari ? h("p", { class: "uyari-satir" }, g.uyari) : null)));
  const l = $("gecmis");
  l.scrollTop = l.scrollHeight;
  const son = S.gecmis.at(-1);
  $("who").textContent = !son ? "Bir bloğa tıkla: parçası ve neden seçildiği sağda görünür."
    : son.uyari ? son.uyari : son.provider === "jev" ? `Anlama ve seçim: Jev (${son.model || "System One"}). Bir bloğa tıkla, gerekçesi sağda.`
    : son.provider === "gemini" ? `Anlama ve seçim: yedek model Gemini (${son.model}).` : "Yazdığın kelimelerle anlaşıldı; Jev'e soru gerekmedi.";
  ornekleriCiz();
}
function ornekleriCiz() {
  const dolu = S.durum.bloklar.length > 0;
  const liste = dolu
    ? ["girişin altına “Hemen ara” yazan bir buton ekle", "grafiği yatay çubuk yap", "sık sorulanlar ekle", "tasarım daha oyunbaz olsun", "en alta bir alt bilgi koy", "başka bir giriş dene"]
    : ["bir menü, bir giriş ve bir grafik ekle", "en üste “Hoş geldin” başlığı ekle", "kahve %40, çay %35, tatlı %25 olan bir halka grafik ekle"];
  $("ornekler").replaceChildren(...liste.map((m) => h("button", { type: "button", onclick: () => { $("komut").value = m; $("komut").focus(); } }, m)));
}

// ---------------------------------------------------------------- uygulama
const gonderilecek = (d) => ({ ...d, bloklar: d.bloklar.map(({ secim, ...b }) => b) });
async function uygula(metin) {
  const onceki = kopya(S.durum);
  $("uygula").disabled = true;
  $("uygula").textContent = "Jev anlıyor…";
  let j;
  try {
    try {
      const res = await fetch("/api/tuval", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ komut: metin, durum: gonderilecek(S.durum) }) });
      j = await res.json().catch(() => ({}));
      if (res.status === 400) throw Object.assign(new Error(j.error || "Girdi geçersiz."), { girdi: true });
      if (!res.ok) throw new Error(j.error || `Sunucu hatası (HTTP ${res.status}).`);
    } catch (e) {
      if (e.girdi) throw e;
      // sunucuya ulaşılamazsa aynı adımlar tarayıcıda kurallarla yapılır
      const plan = tuvalPlan(S.durum, metin);
      const son = tuvalBitir(tuvalUygula(S.durum, plan, {}), {});
      j = { durum: son.durum, islemler: son.islemler, provider: null, uyari: `Jev'e ulaşılamadı (${e.message}); kurallarla yapıldı.` };
    }
    // sunucu dokunmadığı blokların seçim gerekçesini göndermez: önceki durumdan korunur
    for (const b of j.durum.bloklar) {
      if (b.secim) continue;
      const o = S.durum.bloklar.find((x) => x.anahtar === b.anahtar && x.id === b.id);
      if (o?.secim) b.secim = o.secim;
    }
    S.geri.push(onceki);
    S.durum = j.durum;
    S.gecmis.push({ metin, islemler: j.islemler, provider: j.provider, model: j.model, uyari: j.uyari });
    const yeni = [...j.islemler].reverse().find((i) => i.blok && blok(i.blok) && ["eklendi", "degisti", "veri", "metin", "tasindi"].includes(i.sonuc));
    if (yeni) { S.secili = yeni.blok; S.kategori = blok(yeni.blok).bolum; }
    else if (S.secili && !blok(S.secili)) S.secili = null;
    kaydet();
    gecmisCiz();
    await ciz();
    vurgula(true);
    havuzCiz();
    $("komut").value = "";
  } catch (e) {
    $("gecmis").append(h("li", {}, h("p", { class: "istek" }, metin), h("p", { class: "uyari-satir" }, e.message)));
  } finally {
    $("uygula").disabled = false;
    $("uygula").textContent = "Uygula";
  }
}
$("komutForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const m = $("komut").value.trim();
  if (m.length >= 2) uygula(m);
});
$("komut").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("komutForm").requestSubmit(); }
});
$("geriAl").addEventListener("click", async () => {
  const d = S.geri.pop();
  if (!d) return;
  S.durum = d;
  S.gecmis.pop();
  if (S.secili && !blok(S.secili)) S.secili = null;
  kaydet();
  gecmisCiz();
  await ciz();
  havuzCiz();
});

// yeni tuval: iki tıklamayla (yanlışlıkla silinmesin)
let temizleOnay = false;
$("temizle").addEventListener("click", async (e) => {
  if (!temizleOnay) {
    temizleOnay = true;
    e.target.textContent = "Her şey silinsin mi? Tekrar tıkla";
    setTimeout(() => { temizleOnay = false; e.target.textContent = "Yeni tuval"; }, 5000);
    return;
  }
  temizleOnay = false;
  e.target.textContent = "Yeni tuval";
  Object.assign(S, { durum: yeniDurum({ marka: S.durum.marka, is: S.durum.is }), gecmis: [], geri: [], secili: null, kategori: null });
  kaydet();
  gecmisCiz();
  await ciz();
  havuzCiz();
});

// site bilgisi
function siteOzeti() { $("siteOzet").textContent = `Site: ${S.durum.marka}${S.durum.is ? ` · ${S.durum.is.slice(0, 40)}` : ""}`; }
$("sMarka").addEventListener("change", async (e) => { S.durum.marka = e.target.value.trim() || "Sitem"; siteOzeti(); kaydet(); await ciz(); });
$("sIs").addEventListener("change", async (e) => { S.durum.is = e.target.value.trim(); S.durum.sektor = kuralSektor(S.durum.is); siteOzeti(); kaydet(); await ciz(); });

// indirme ve sekme
async function sayfaHtmlIndir() {
  const { content, sayfa } = tuvalSayfasi(S.durum);
  const { html } = await buildPage("", content, sayfa, css, {});
  return mutlak(kucult(html, $("frame").contentDocument));
}
$("indir").addEventListener("click", async () => indir(await sayfaHtmlIndir(), dosyaAdi(S.durum.marka)));
$("ac").addEventListener("click", async () => sekmedeAc(await sayfaHtmlIndir()));
for (const r of document.querySelectorAll('input[name="device"]')) r.addEventListener("change", (e) => { S.cihaz = e.target.value; yerlesim(); });
new ResizeObserver(yerlesim).observe($("viewport"));

// ---------------------------------------------------------------- havuz paneli
function nedenCiz() {
  const b = S.secili ? blok(S.secili) : null;
  if (!b) { $("neden").replaceChildren(h("p", { class: "hint" }, "Sayfada bir bloğa ya da soldaki bir seçime tıkla: o bloğun parçası, adayları ve gerekçesi burada görünür.")); return; }
  const c = byId[b.id];
  const s = b.secim;
  $("neden").replaceChildren(...[
    h("h3", {}, blokTarifi(b)),
    c ? h("div", { class: "secilen" }, h("span", {}, `${c.ad || tarif(c).split(";")[0]} · ${c.kutuphane}`), s?.olasilik != null ? oran(s.olasilik) : h("small", {}, s?.kaynak === "sen" ? "sen seçtin" : s?.kaynak === "tek" ? "tek uygun" : "kurala göre")) : null,
    s?.gerekce?.length ? h("ul", {}, s.gerekce.map((g) => h("li", {}, g))) : null,
    b.ornekler?.length ? h("p", { class: "uyari-satir" }, "Bu blokta örnek yazı ya da veri var. Değiştirmek için ör. “başlığı “…” yap” ya da “grafiğin verisi: Ocak 10, Şubat 20” yaz.") : null,
  ].filter(Boolean));
}
function kategoriSecenekleri() {
  const kat = S.kategori || "grafik";
  $("hpKategori").replaceChildren(...KATEGORILER.map((k) => h("option", { value: k.id }, `${k.ad} (${OGELER.filter((o) => o.kategori === k.id).length})`)));
  $("hpKategori").value = kat;
}
$("hpKategori").addEventListener("change", (e) => { S.kategori = e.target.value; havuzCiz(); });

/** Seçili bloğun içeriğiyle bir parçanın önizlemesi (elenen parçalar ve başka türler örnek içerikle çizilir) */
async function kartHtml(oge, b, kendiIcerigi) {
  onizCss ||= await onizlemeCss();
  if (kendiIcerigi && b) {
    const content = validateContent(ortakIcerik(S.durum));
    return (await buildPage("", content, { yon: S.durum.yon, bloklar: [{ anahtar: b.anahtar, bolum: b.bolum, id: oge.id, icerik: b.icerik || undefined, zemin: "a" }] }, onizCss, {})).html;
  }
  const icerik = validateContent(ornekIcerik(oge, ORNEK_ICERIK, ORNEK_GRAFIKLER));
  return (await buildPage("", icerik, { yon: S.durum.yon, bloklar: [{ anahtar: oge.bolum, bolum: oge.bolum, id: oge.id, zemin: "a" }] }, onizCss, {})).html;
}
function havuzCiz() {
  nedenCiz();
  kategoriSecenekleri();
  const kat = $("hpKategori").value;
  const b = S.secili ? blok(S.secili) : null;
  const ayni = b && b.bolum === kat ? b : null;
  const s = ayni?.secim;
  const olas = new Map((s?.adaylar || []).map((x, i) => [x.id, { olasilik: x.olasilik, sira: i }]));
  const diger = new Set(s?.digerUygun || []);
  const elenen = new Map((s?.elenen || []).map((x) => [x.id, x.neden]));
  const durumu = (o) => (ayni && o.id === ayni.id ? 0 : olas.has(o.id) ? 1 : diger.has(o.id) ? 2 : elenen.has(o.id) ? 4 : 3);
  const liste = OGELER.filter((o) => o.kategori === kat).sort((a, c) => durumu(a) - durumu(c) || (olas.get(a.id)?.sira ?? 0) - (olas.get(c.id)?.sira ?? 0));
  const aktifDesen = S.durum.desen === undefined ? yonDesenleri(S.durum.yon)[0] : S.durum.desen;
  $("hpOzet").textContent = `${OGELER.length} parçanın ${liste.length} tanesi bu türde.${ayni ? " Sıra: seçilen, Jev'e sorulanlar, diğer uygunlar, elenenler." : ""}`;
  for (const el of $("hpListe").children) birak(el);
  $("hpListe").replaceChildren(...(liste.length ? liste.map((o) => {
    const dm = kat === "desen" ? (o.id === aktifDesen ? 0 : 3) : durumu(o);
    const kucuk = h("div", { class: "kucuk" });
    const x = olas.get(o.id);
    const kullanilabilir = ayni && (dm === 1 || dm === 2);
    const li = h("li", { class: `hp-kart ${dm === 0 ? "secili" : ""} ${dm === 4 ? "elenen" : ""}`, "data-id": o.id },
      kucuk,
      h("div", { class: "bilgi" },
        h("b", {}, o.baslik),
        h("small", {}, o.alt),
        h("div", { class: "durum" },
          h("span", {}, dm === 0 ? "Seçilen" : dm === 1 ? "Jev'e soruldu" : dm === 2 ? "Uygun; Jev'e sorulmadı" : dm === 4 ? `Elendi: ${elenen.get(o.id)}` : ""),
          x?.olasilik != null ? oran(x.olasilik) : null),
        kullanilabilir ? h("button", { type: "button", class: "btn kullan", onclick: () => elleKullan(o.id) }, "Bunu kullan") : null,
        kat === "desen" && dm !== 0 ? h("button", { type: "button", class: "btn kullan", onclick: () => desenKullan(o.id) }, "Bu deseni kullan") : null));
    izle(li, () => {
      if (o.desen) {
        const y = YONLER[S.durum.yon];
        kucuk.style.cssText = `background-color:${y.renk.zemin};background-image:${desenUrl(o.id, y.renk.varsayilanMarka, 0.32)}`;
        return () => {};
      }
      return onizlemeKur(kucuk, { baslik: o.baslik, genislik: GENISLIK[o.bolum] || 1280, html: () => kartHtml(o, ayni, Boolean(ayni) && dm !== 4) }, "kucuk");
    });
    return li;
  }) : [h("li", { class: "bos" }, "Bu türde parça yok.")]));
}
async function elleKullan(id) {
  const r = elleSec(S.durum, S.secili, id);
  if (r.hata) { $("neden").append(h("p", { class: "uyari-satir" }, r.hata)); return; }
  S.geri.push(kopya(S.durum));
  S.durum = r.durum;
  S.gecmis.push({ metin: `(havuzdan seçildi) ${blokTarifi(blok(S.secili))}`, islemler: [{ ham: "", sonuc: "degisti", tur: { deger: blok(S.secili).bolum }, blok: S.secili, not: [`Parçayı sen seçtin: ${byId[id].ad || tarif(byId[id]).split(";")[0]}.`] }] });
  kaydet();
  gecmisCiz();
  await ciz();
  vurgula(true);
  havuzCiz();
}
async function desenKullan(ad) {
  S.geri.push(kopya(S.durum));
  S.durum.desen = ad;
  S.gecmis.push({ metin: "(havuzdan seçildi) desen", islemler: [{ ham: "", sonuc: "desen", not: [`Desen: ${DESENLER[ad].ad}.`] }] });
  kaydet();
  gecmisCiz();
  await ciz();
  havuzCiz();
}

// ---------------------------------------------------------------- başlangıç
yukle();
$("sMarka").value = S.durum.marka === "Sitem" ? "" : S.durum.marka;
$("sIs").value = S.durum.is || "";
if (!S.gecmis.length) $("siteBilgi").open = true;
siteOzeti();
gecmisCiz();
havuzCiz();
await ciz();
if (S.secili) vurgula(true);
