// İçerik doğrulama, bileşen havuzu, uygunluk kuralları, ritim, zemin, özgünlük ve Jev cevaplarının okunması.
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateContent, contentStats, safeHref, safeImage, parseNum, ContentError, SECTIONS } from "../public/shared/content.js";
import { HAVUZ } from "../public/shared/havuz.js";
import { YONLER, YON_ADLARI, yonCss, fontUrl, parlaklik } from "../public/shared/yonler.js";
import { byId, uygun, havuzu, kisaListe, buildState, yonSorusu, bolumSorulari, ucYon, sayfaKur, ritimDuzelt, zeminDagit, ozgunlukPuani, elestirmenSorusu, elestirmenOku, kuralYonleri, hazirla, listeler, tarif, yerlesimImzasi, garajAdaylari, garajListeleri, garajSorulari, garajSirala, yonSiralamasi, garajVarsayilan, garajSayfasi } from "../public/shared/secim.js";
import { SEKTORLER, sablonIcerik, ornekYollari, BASTA_KAPALI, baglantilariOnar } from "../public/shared/sablonlar.js";
import { doldur } from "../public/shared/doldur.js";
import { parseHTML } from "linkedom";
import { PRESETS } from "../public/shared/presets.js";
import { KARAR_BOLUMLERI, sektorSorusu, bolumKararSorulari, sektorOku, kuralSektor, bolumKararlari, otomatikIcerik, otomatikGirdi, grafikKonulari, grafikKonuSorusu, grafikKonuOku, yonDesenleri, desenSorusu, desenOku } from "../public/shared/otomatik.js";
import { veriAyristir, veriYaz } from "../public/shared/veri.js";

let n = 0;
const t = (name, fn) => { fn(); n++; console.log(`  ✓ ${name}`); };
const ch = (value, confidence = 0.8, probabilities = null) => ({ type: "choice", value, confidence, probabilities });

t("havuz: her dosya var, kimlikler tekil, altı kütüphane de var, her bileşen sınanmış", () => {
  for (const c of HAVUZ) {
    assert.ok(fs.existsSync(new URL(`../public/bilesen/${c.file}.html`, import.meta.url)), c.file);
    assert.ok(c.destek.sayilar.length >= 1 && c.oz && typeof c.oz.hiza === "string", c.id);
  }
  assert.equal(new Set(HAVUZ.map((c) => c.id)).size, HAVUZ.length);
  assert.deepEqual([...new Set(HAVUZ.map((c) => c.kutuphane))].sort(), ["HyperUI", "Mamba UI", "Meraki UI", "Oxbow UI", "Tailblocks", "Wicked Blocks"]);
  for (const s of SECTIONS.filter((x) => x !== "grafik")) assert.ok(HAVUZ.filter((c) => c.bolum === s).length >= 5, `${s} için en az 5 bileşen`);
  assert.ok(HAVUZ.length >= 200);
});

t("havuz dosyalarında bileşenlerin özgün metni ve betik yok", () => {
  for (const c of HAVUZ) {
    const html = fs.readFileSync(new URL(`../public/bilesen/${c.file}.html`, import.meta.url), "utf8");
    const metin = html.replace(/<[^>]+>/g, " ").replace(/⟦[^⟧]*⟧/g, "").replace(/&(#\d+|[a-z]+);/g, "").trim();
    assert.equal(metin.replace(/\s+/g, ""), "", `${c.id}: silinmemiş metin: ${metin.slice(0, 60)}`);
    assert.doesNotMatch(html, /<script|\son[a-z]+=|x-data|@click|javascript:/i, c.id);
  }
});

t("doğrulama: zorunlu alanlar, güvenli bağlantılar, sayılar, yeni bölümler", () => {
  assert.throws(() => validateContent(null), ContentError);
  assert.throws(() => validateContent({ marka: "X" }), /giris\.baslik/);
  assert.equal(safeHref("javascript:alert(1)"), "#");
  assert.equal(safeHref("//kotu.example"), "#");
  assert.equal(safeImage("http://duz.example/a.jpg"), "");
  assert.equal(parseNum("1.200"), 1200);
  assert.equal(parseNum("1.200,5"), 1200.5);
  assert.equal(parseNum("%40"), 40);
  assert.throws(() => validateContent({ marka: "A", giris: { baslik: "B" }, grafik: { veriler: [{ etiket: "Tavşanlar", deger: "yüz" }, { etiket: "y", deger: 2 }] } }), /"Tavşanlar" için değer sayı olmalı/);
  const c = validateContent({ marka: "A", giris: { baslik: "B" }, galeri: { liste: [{ gorsel: "https://x.example/a.jpg" }, { gorsel: "javascript:1" }] }, yorumlar: { liste: [{ alinti: "İyi", ad: "Ali" }, { ad: "Boş" }] }, ekip: { liste: [{ ad: "Ayşe" }] } });
  assert.equal(c.galeri.liste.length, 1, "güvensiz görsel atılır");
  assert.equal(c.yorumlar.liste.length, 1, "alıntısız yorum atılır");
  assert.equal(c.ekip.liste[0].ad, "Ayşe");
  assert.equal(c.renkOzel, false, "renk verilmezse yön seçer");
  assert.equal(validateContent({ marka: "A", giris: { baslik: "B" }, renk: "#112233" }).renkOzel, true);
});

t("tasarım yönleri: 8 yön, CSS ve yazı tipi adresi, okunur marka üstü metin", () => {
  assert.equal(YON_ADLARI.length, 8);
  for (const k of YON_ADLARI) {
    const css = yonCss(k, null);
    assert.match(css, /--y-font-baslik:/);
    assert.match(css, /\[data-zemin="koyu"\]/);
    assert.match(css, /\[data-r="dugme1"\]/);
    assert.doesNotMatch(css, /undefined|NaN/);
    assert.match(fontUrl(YONLER[k]), /^https:\/\/fonts\.googleapis\.com\/css2\?family=/);
  }
  assert.match(yonCss("teknik", "#ffcc00"), /--y-marka-ustu:oklch/, "açık marka renginde koyu metin");
  assert.match(yonCss("teknik", "#14385c"), /--y-marka-ustu:#ffffff/);
  assert.ok(parlaklik("#ffffff") > 0.99 && parlaklik("#000000") < 0.01);
});

t("uygunluk: fotoğraf, öğe sayısı, başlık yuvası ve grafik kuralları", () => {
  const kafe = validateContent(PRESETS.kafe.icerik);
  const s = contentStats(kafe);
  const girisler = HAVUZ.filter((c) => c.bolum === "giris");
  assert.ok(girisler.filter((c) => !c.oz.gorsel).every((c) => uygun(c, "giris", kafe, s) !== true), "fotoğraf verilince görselsiz girişler elenir");
  const fatura = validateContent(PRESETS.fatura.icerik);
  const sf = contentStats(fatura);
  assert.ok(girisler.filter((c) => c.oz.gorsel).every((c) => uygun(c, "giris", fatura, sf) !== true), "fotoğraf yokken fotoğraflı girişler elenir");
  const basliksiz = HAVUZ.find((c) => c.bolum === "ozellikler" && c.oz.baslikYuva === false);
  if (basliksiz) assert.match(String(uygun(basliksiz, "ozellikler", fatura, sf)), /başlığı için yer yok/);
  const uzun = validateContent({ marka: "A", giris: { baslik: "B" }, grafik: { veriler: [{ etiket: "Çok uzun bir ürün adı", deger: 3 }, { etiket: "Kısa", deger: 2 }] } });
  assert.match(String(uygun(byId.grafik_sutun, "grafik", uzun, contentStats(uzun))), /uzun/);
  assert.equal(uygun(byId.grafik_cubuk, "grafik", kafe, s), true);
});

t("kısa liste: en fazla 5 aday, yerleşimler çeşitli, yön değişince değişir", () => {
  const c = validateContent(PRESETS.fatura.icerik);
  const s = contentStats(c);
  for (const yon of YON_ADLARI) {
    const L = kisaListe("ozellikler", yon, c, s);
    assert.ok(L.adaylar.length >= 2 && L.adaylar.length <= 5);
    const imza = new Set(L.adaylar.map((a) => yerlesimImzasi(byId[a.id])));
    assert.ok(imza.size >= Math.min(3, L.adaylar.length), `${yon}: farklı yerleşimler öne alınır`);
    assert.equal(L.uygun + L.elenen.length, L.toplam);
  }
  const ids = (y) => kisaListe("ozellikler", y, c, s).adaylar.map((a) => a.id).join();
  assert.notEqual(ids("editoryal"), ids("oyunbaz"));
});

t("Jev soruları: yön sorusu 8 seçenekli, bölüm soruları adaylarla aynı, durum kısa", () => {
  const c = validateContent(PRESETS.kafe.icerik);
  assert.deepEqual(Object.keys(yonSorusu().yon.criteria), YON_ADLARI);
  const { s, secs } = hazirla(c);
  const yonler = ["zanaat", "editoryal", "sakin"];
  const L = listeler(c, s, secs, yonler);
  for (const [k, v] of Object.entries(bolumSorulari(c, yonler, L))) {
    const [, i, sec] = k.match(/^s(\d)_(\w+)$/);
    assert.deepEqual(Object.keys(v.criteria), L[+i][sec].adaylar.map((a) => a.id));
    for (const d of Object.values(v.criteria)) assert.ok(d.length > 5);
  }
  assert.ok(JSON.stringify(buildState(c)).length < 6000);
});

t("yön cevabı: en olası üç yön; cevap yoksa içerik kelimeleri", () => {
  const c = validateContent(PRESETS.kafe.icerik);
  const r = ucYon(ch("sakin", 0.5, { sakin: 0.5, zanaat: 0.3, teknik: 0.1, afis: 0.1 }), c);
  assert.deepEqual(r.yonler, ["sakin", "zanaat", "teknik"]);
  assert.equal(r.kaynak, "jev");
  const k = ucYon(undefined, c);
  assert.equal(k.kaynak, "kural");
  assert.equal(k.yonler[0], "zanaat", "kahve, kek, çekirdek → sıcak zanaat");
  assert.equal(kuralYonleri(validateContent(PRESETS.fatura.icerik))[0], "teknik");
  assert.equal(ucYon(ch("yok-boyle"), c).kaynak, "kural", "seçeneklerde olmayan cevap kullanılmaz");
});

t("sayfa: Jev'in güvenli cevabı kullanılır, düşük güvende kural; ritim aynı düzeni tekrarlatmaz", () => {
  const c = validateContent(PRESETS.fatura.icerik);
  const { s, secs } = hazirla(c);
  const L = listeler(c, s, secs, ["teknik"]);
  const g = L[0].giris.adaylar;
  const sf = sayfaKur(0, "teknik", c, s, L, { s0_giris: ch(g[1].id, 0.9), s0_sss: ch(L[0].sss.adaylar[1].id, 0.1) });
  assert.equal(sf.picks.giris.id, g[1].id);
  assert.equal(sf.picks.giris.kaynak, "jev");
  assert.ok(["kural", "ritim"].includes(sf.picks.sss.kaynak));
  const oz = HAVUZ.filter((x) => x.bolum === "ozellikler");
  for (const a of oz) {
    const ayni = HAVUZ.filter((x) => x.bolum === "adimlar" && yerlesimImzasi(x) === yerlesimImzasi(a));
    const farkli = HAVUZ.filter((x) => x.bolum === "adimlar" && yerlesimImzasi(x) !== yerlesimImzasi(a));
    if (!ayni.length || !farkli.length) continue;
    const picks = { ozellikler: { id: a.id, adaylar: [a.id] }, adimlar: { id: ayni[0].id, adaylar: [ayni[0].id, farkli[0].id] } };
    const notlar = ritimDuzelt(picks);
    assert.equal(picks.adimlar.id, farkli[0].id);
    assert.equal(notlar.length, 1);
    break;
  }
});

t("zemin ritmi ve özgünlük puanı", () => {
  const c = validateContent(PRESETS.fatura.icerik);
  const { s, secs } = hazirla(c);
  for (const yon of YON_ADLARI) {
    const sf = sayfaKur(0, yon, c, s, listeler(c, s, secs, [yon]), {});
    const z = ["ozellikler", "adimlar", "rakamlar", "grafik", "galeri", "yorumlar", "ekip", "fiyatlar", "sss", "cagri"].filter((k) => sf.zeminler[k]).map((k) => sf.zeminler[k]);
    for (let i = 1; i < z.length; i++) assert.ok(!(["koyu", "marka"].includes(z[i]) && ["koyu", "marka"].includes(z[i - 1])), `${yon}: iki koyu bölüm arka arkaya`);
    assert.ok(sf.ozgunluk.puan >= 0 && sf.ozgunluk.puan <= 100);
  }
  assert.ok(ozgunlukPuani("teknik", {}, { ust: "a", giris: "a", alt: "a" }).nedenler.includes("bütün bölümler aynı zeminde"));
  const z = zeminDagit("afis", { ozellikler: { id: HAVUZ.find((x) => x.bolum === "ozellikler" && !x.oz.koyu).id }, cagri: { id: HAVUZ.find((x) => x.bolum === "cagri" && !x.oz.koyu).id } });
  assert.ok(["marka", "koyu"].includes(z.cagri), "afişte çağrı renk bloğu olur");
});

t("eleştirmen: üç sayfa tarif edilir; cevap yoksa en özgün sayfa", () => {
  const c = validateContent(PRESETS.kamp.icerik);
  const { s, secs } = hazirla(c);
  const yonler = ["dogal", "editoryal", "sakin"];
  const L = listeler(c, s, secs, yonler);
  const sayfalar = yonler.map((y, i) => sayfaKur(i, y, c, s, L, {}));
  const q = elestirmenSorusu(sayfalar);
  assert.deepEqual(Object.keys(q.elestirmen.criteria), ["a", "b", "c"]);
  assert.match(q.elestirmen.criteria.a, /Doğal ve yumuşak/);
  assert.equal(elestirmenOku(ch("b", 0.7), sayfalar).secim, 1);
  const k = elestirmenOku(undefined, sayfalar);
  assert.equal(k.kaynak, "kural");
  assert.ok(k.secim >= 0 && k.secim < 3);
  assert.ok(tarif(byId[sayfalar[0].picks.giris.id]).length > 5);
});

t("garaj şablonları: her sektör geçerli içerik verir; sayı ve fiyat bölümleri başta kapalı, örnek yazılar listelenir", () => {
  assert.ok(SEKTORLER.length >= 8);
  for (const sk of SEKTORLER) {
    const { icerik, ornekler } = sablonIcerik({ marka: "Deneme", sektor: sk.id, baslik: sk.ornekBaslik });
    const c = validateContent(icerik);
    for (const b of ["ozellikler", "adimlar", "sss", "cagri", ...BASTA_KAPALI]) assert.ok(c[b], `${sk.id}: ${b}`);
    assert.equal(c.renkOzel, false, "renk yönden gelir");
    assert.ok(!ornekler.includes("giris.baslik") && !ornekler.includes("marka"), "kullanıcının yazdıkları örnek sayılmaz");
    assert.ok(ornekler.includes("ozellikler.liste.0.metin") && ornekler.includes("fiyatlar.liste.0.fiyat"));
    assert.ok(!ornekler.some((y) => /^menu\.|\.birincil\./.test(y)), "menü ve düğme yazıları uyarı listesinde değil");
    assert.doesNotMatch(JSON.stringify(icerik), /yorumlar|lorem/i, "şablonda uydurma müşteri yorumu yok");
  }
  assert.deepEqual(ornekYollari({ giris: { baslik: "a", metin: "b", birincil: { etiket: "c", adres: "#x" } } }), ["giris.metin"]);
});

t("garaj: önizlemedeki her düzeltilebilir yazı içerikte doğru alanı gösterir (bütün havuz)", () => {
  const c = validateContent(sablonIcerik({ marka: "Mavi Çizgi", sektor: "spor", baslik: "Sahaya çıkmak için hiç geç değil" }).icerik);
  const getIn = (o, yol) => yol.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);
  let toplam = 0;
  for (const comp of HAVUZ) {
    if (!c[comp.bolum] && !["ust", "giris", "alt"].includes(comp.bolum)) continue;
    const { document } = parseHTML(`<!doctype html><html><body>${fs.readFileSync(new URL(`../public/bilesen/${comp.file}.html`, import.meta.url), "utf8")}</body></html>`);
    const el = document.body.firstElementChild;
    if (!doldur(el, comp.bolum, c, { duzenle: true }).ok) continue;
    for (const a of el.querySelectorAll("[data-alan]")) {
      const yol = a.getAttribute("data-alan");
      assert.equal(a.textContent.replace(/\s+/g, " ").trim(), String(getIn(c, yol)).replace(/\s+/g, " ").trim(), `${comp.id}: ${yol}`);
      toplam++;
    }
    // düzenleme kapalıyken iz kalmaz
    const { document: d2 } = parseHTML(`<!doctype html><html><body>${fs.readFileSync(new URL(`../public/bilesen/${comp.file}.html`, import.meta.url), "utf8")}</body></html>`);
    const e2 = d2.body.firstElementChild;
    doldur(e2, comp.bolum, c, {});
    assert.equal(e2.querySelectorAll("[data-alan]").length, 0, comp.id);
  }
  assert.ok(toplam > 800, `${toplam} yazı işaretlendi`);
});

t("garaj sıralaması: Jev'e farklı tarifli en fazla 12 aday; cevaba göre sıralı, kalanlar kurala göre; cevap yoksa kural", () => {
  const c = validateContent(sablonIcerik({ marka: "X", sektor: "yazilim", baslik: "Faturanı otuz saniyede kes" }).icerik);
  const { s, secs } = hazirla(c);
  const g = garajAdaylari("alt", "teknik", c, s);
  assert.ok(g.sor.length <= 12 && g.tum.length >= g.sor.length);
  assert.equal(new Set(g.sor.map((x) => tarif(byId[x.id]))).size, g.sor.length, "Jev'e aynı tarifle iki aday gitmez");
  const G = garajListeleri(c, s, secs, "teknik");
  const q = garajSorulari("teknik", G);
  assert.ok(Object.keys(q).every((k) => k.startsWith("g_")));
  const ids = G.ozellikler.sor.map((x) => x.id);
  const olas = Object.fromEntries(ids.map((id, i) => [id, i === ids.length - 1 ? 0.6 : 0.4 / (ids.length - 1)]));
  const r = garajSirala(G, { g_ozellikler: ch(ids.at(-1), 0.6, olas) });
  assert.equal(r.ozellikler.siralama[0].id, ids.at(-1), "Jev'in en olası gördüğü başa geçer");
  assert.equal(r.ozellikler.kaynak, "jev");
  assert.ok(r.ozellikler.siralama.slice(ids.length).every((x) => x.olasilik === null), "Jev'e sorulmayanların olasılığı yok");
  assert.equal(r.ozellikler.siralama.length, G.ozellikler.tum.length);
  assert.equal(r.sss.kaynak, "kural");
  const y = yonSiralamasi(ch("sakin", 0.5, { sakin: 0.5, teknik: 0.3, editoryal: 0.2 }), c);
  assert.deepEqual(y.siralama.slice(0, 3).map((x) => x.yon), ["sakin", "teknik", "editoryal"]);
  assert.equal(y.siralama.length, 8);
  assert.equal(yonSiralamasi(undefined, c).kaynak, "kural");
  const v = garajVarsayilan(r);
  assert.equal(Object.keys(v).length, Object.keys(r).length);
  const sf = garajSayfasi("teknik", v);
  assert.equal(sf.zeminler.ust, "a");
});

t("otomatik: sektör, bölüm ve girdi soruları; cevaplar okunur, yoksa kurallar", () => {
  const sq = sektorSorusu().sektor;
  assert.equal(sq.type, "choice");
  assert.deepEqual(Object.keys(sq.criteria), SEKTORLER.map((s) => s.id));
  const bq = bolumKararSorulari();
  assert.deepEqual(Object.keys(bq), KARAR_BOLUMLERI.map((s) => `b_${s}`));
  assert.ok(Object.values(bq).every((q) => Object.keys(q.criteria).join() === "girsin,girmesin"));
  // Jev'in olasılıkları sektör sırasını belirler
  const so = sektorOku(ch("spor", 0.7, { spor: 0.7, egitim: 0.2, diger: 0.1 }), "x");
  assert.equal(so.secilen, "spor");
  assert.equal(so.kaynak, "jev");
  assert.deepEqual(so.siralama.slice(0, 2).map((x) => x.id), ["spor", "egitim"]);
  assert.equal(so.siralama.length, SEKTORLER.length);
  // cevap yoksa cümledeki kelimeler; hiçbiri uymazsa "diger"
  assert.equal(sektorOku(null, "Kadıköy'de üçüncü dalga kahve dükkânı ve fırın").secilen, "kafe");
  assert.equal(kuralSektor("Samsun'da çocuklara futbol antrenmanı veren spor kulübü"), "spor");
  assert.equal(kuralSektor("Çok güzel şeyler yapıyoruz"), "diger");
  assert.equal(sektorOku(ch("yok-boyle"), "kahve").kaynak, "kural", "geçersiz seçenek okunmaz");
  // bölüm kararları: girsin olasılığı 0.5 ve üstü
  const bk = bolumKararlari({ b_fiyatlar: ch("girmesin", 0.8, { girsin: 0.2, girmesin: 0.8 }), b_sss: ch("girsin", 0.6, { girsin: 0.6, girmesin: 0.4 }), b_rakamlar: ch("girsin", 0.9) });
  assert.deepEqual(bk.fiyatlar, { girsin: false, olasilik: 0.2, kaynak: "jev" });
  assert.deepEqual(bk.sss, { girsin: true, olasilik: 0.6, kaynak: "jev" });
  assert.deepEqual(bk.rakamlar, { girsin: true, olasilik: null, kaynak: "jev" }, "olasılıksız cevapta seçilen değer");
  assert.deepEqual(bk.adimlar, { girsin: true, olasilik: null, kaynak: "kural" });
  const kural = bolumKararlari({});
  assert.deepEqual(KARAR_BOLUMLERI.filter((s) => !kural[s].girsin), BASTA_KAPALI, "kural: sayı ve fiyat bölümleri kapalı");
  // içerik: kullanıcının cümlesi giriş açıklaması, başlık sektörün örneği ve örnek olarak işaretli
  const { icerik, ornekler } = otomatikIcerik({ marka: "Mavi Çizgi", cumle: "Samsun'da çocuklara futbol eğitimi veriyoruz.", sektor: "spor" });
  assert.equal(icerik.giris.metin, "Samsun'da çocuklara futbol eğitimi veriyoruz.");
  assert.equal(icerik.giris.baslik, SEKTORLER.find((s) => s.id === "spor").ornekBaslik);
  assert.ok(ornekler.includes("giris.baslik"));
  assert.ok(!ornekler.includes("giris.metin"), "kullanıcının cümlesi örnek sayılmaz");
  assert.equal(icerik.marka, "Mavi Çizgi");
  assert.doesNotThrow(() => validateContent({ ...icerik, renk: "#2b44b8" }));
  // girdi
  assert.match(otomatikGirdi({ marka: "", cumle: "uzun bir cümle" }).hata, /adı/);
  assert.match(otomatikGirdi({ marka: "Ad", cumle: "kısa" }).hata, /cümleyle/);
  assert.deepEqual(otomatikGirdi({ marka: "  Mavi   Çizgi ", cumle: "Futbol   okulu işletiyoruz.", sektor: "spor" }), { marka: "Mavi Çizgi", cumle: "Futbol okulu işletiyoruz.", sektor: "spor", grafik: null });
  assert.equal(otomatikGirdi({ marka: "Ad", cumle: "Futbol okulu işletiyoruz.", sektor: "uydurma" }).sektor, null);
  assert.equal(otomatikGirdi({ marka: "Ad", cumle: "Futbol okulu işletiyoruz.", sektor: "spor", grafik: "yas_gruplari" }).grafik, "yas_gruplari");
  assert.equal(otomatikGirdi({ marka: "Ad", cumle: "Futbol okulu işletiyoruz.", sektor: "spor", grafik: "satis_payi" }).grafik, null, "başka sektörün konusu okunmaz");
});

t("otomatik grafik ve desen: sektörün konuları, yönün desenleri; cevap yoksa kural; grafik verisi örnek olarak işaretli", () => {
  for (const sek of SEKTORLER) {
    const konular = grafikKonulari(sek.id);
    assert.ok(konular.length >= 3, `${sek.id}: en az üç grafik konusu`);
    const q = grafikKonuSorusu(sek.id).grafik;
    assert.deepEqual(Object.keys(q.criteria), konular.map((k) => k.id));
    for (const k of konular) {
      const { icerik, ornekler } = otomatikIcerik({ marka: "A", cumle: "Bir cümle yazdık.", sektor: sek.id, grafikKonu: k.id });
      const c = validateContent({ ...icerik, renk: "#2b44b8" });
      assert.ok(c.grafik && c.grafik.veriler.length >= 3, `${sek.id}/${k.id}: grafik geçerli`);
      assert.ok(ornekler.includes("grafik.veriler") && ornekler.includes("grafik.baslik"), `${sek.id}/${k.id}: örnek işaretli`);
      // her konu için en az bir Chart.js grafiği uygun
      const s = contentStats(c);
      assert.ok(havuzu("grafik").some((g) => g.grafik && uygun(g, "grafik", c, s) === true), `${sek.id}/${k.id}: uygun grafik var`);
    }
  }
  const ch2 = (choice, probabilities) => ({ type: "choice", value: choice, confidence: 0.7, probabilities });
  const gk = grafikKonuOku(ch2("yas_gruplari", { uye_artisi: 0.2, yas_gruplari: 0.7, haftalik_ders: 0.1 }), "spor");
  assert.equal(gk.secilen, "yas_gruplari");
  assert.equal(gk.kaynak, "jev");
  assert.equal(grafikKonuOku(null, "spor").secilen, grafikKonulari("spor")[0].id, "cevap yoksa ilk konu");
  assert.equal(grafikKonuOku(null, "spor").kaynak, "kural");
  for (const yon of YON_ADLARI) {
    const d = yonDesenleri(yon);
    assert.ok(d.length >= 3, `${yon}: en az üç desen`);
    assert.deepEqual(Object.keys(desenSorusu(yon).desen.criteria), d);
    assert.equal(desenOku(null, yon).secilen, d[0]);
  }
  assert.equal(desenOku(ch2("leaf", { leaf: 0.6, linesInMotion: 0.4 }), "dogal").secilen, "leaf");
  // pay gibi: toplamı 100 olan kategoriler evet; yüzde birimli zaman sırası hayır
  const pay = (veriler, birim) => contentStats(validateContent({ marka: "A", giris: { baslik: "B" }, grafik: { birim, veriler } })).grafik.payGibi;
  assert.equal(pay([{ etiket: "Kahve", deger: 60 }, { etiket: "Çay", deger: 40 }], ""), true);
  assert.equal(pay([{ etiket: "2021", deger: 88 }, { etiket: "2022", deger: 90 }], "%"), false);
  assert.equal(pay([{ etiket: "A kursu", deger: 85 }, { etiket: "B kursu", deger: 70 }], "%"), false);
});

t("serbest veri: Türkçe sayılar, iki seri, satır ve virgül ayracı", () => {
  const v = (m, o) => veriAyristir(m, o).veriler;
  assert.deepEqual(v("Ocak 120, Şubat 1.500, Mart 0,5"), [{ etiket: "Ocak", deger: 120 }, { etiket: "Şubat", deger: 1500 }, { etiket: "Mart", deger: 0.5 }]);
  assert.deepEqual(v("ocakta 120 şubatta 150"), [{ etiket: "ocakta", deger: 120 }, { etiket: "şubatta", deger: 150 }]);
  assert.deepEqual(v("2021 88 2022 90"), [{ etiket: "2021", deger: 88 }, { etiket: "2022", deger: 90 }]);
  assert.deepEqual(v("Oca: 2100 / 1800\nŞub: 2300 / 1900", { satir: true }), [{ etiket: "Oca", deger: 2100, deger2: 1800 }, { etiket: "Şub", deger: 2300, deger2: 1900 }]);
  assert.deepEqual(v("Kâğıt üzerinde, elle: 12\n08:00: 14", { satir: true }), [{ etiket: "Kâğıt üzerinde, elle", deger: 12 }, { etiket: "08:00", deger: 14 }]);
  assert.equal(veriAyristir("Kahve %34; Çay %66").yuzde, true);
  assert.equal(veriAyristir("kahve yüzde 40 çay yüzde 60").yuzde, true);
  assert.deepEqual(veriAyristir("sadece yazı").atlanan, ["sadece yazı"]);
  const geri = veriYaz([{ etiket: "Oca", deger: 2100.5, deger2: 1800 }], "");
  assert.deepEqual(v(geri, { satir: true }), [{ etiket: "Oca", deger: 2100.5, deger2: 1800 }], "yazılan veri geri okunur");
});

t("kapalı bölüme giden bağlantılar onarılır", () => {
  const { icerik } = sablonIcerik({ marka: "Moda", sektor: "kafe", baslik: "B" });
  const raw = structuredClone(icerik);
  raw.adimlar = null; // "Paket sipariş" → #adimlar
  raw.sss = null; // menüde "Sık sorulanlar"
  baglantilariOnar(raw);
  assert.equal(raw.giris.ikincil, null, "kapalı bölüme giden ikincil düğme kalkar");
  assert.equal(raw.giris.birincil.adres, "#ozellikler", "açık bölüme gidenler aynı kalır");
  assert.ok(!raw.menu.some((b) => b.adres === "#sss"));
  assert.ok(!raw.alt.baglantilar.some((b) => b.adres === "#sss"));
  const c = validateContent({ ...raw, renk: "#2b44b8" });
  const hedefler = JSON.stringify(c).match(/"#[a-z]+"/g).map((x) => x.slice(2, -1));
  assert.ok(hedefler.every((h) => ["ust", "giris", "alt"].includes(h) || c[h]), hedefler.join());
  // çağrı kapalıysa düğmeler "#"e gider
  const r2 = structuredClone(icerik);
  r2.ozellikler = null;
  r2.cagri = null;
  baglantilariOnar(r2);
  assert.equal(r2.giris.birincil.adres, "#");
  assert.equal(r2.dugme.adres, "#");
});

console.log(`\nbirim: ${n} test geçti`);
