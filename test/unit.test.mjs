// İçerik doğrulama, bileşen havuzu, uygunluk kuralları, ritim, zemin, özgünlük ve Jev cevaplarının okunması.
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateContent, contentStats, safeHref, safeImage, parseNum, ContentError, SECTIONS } from "../public/shared/content.js";
import { HAVUZ } from "../public/shared/havuz.js";
import { YONLER, YON_ADLARI, yonCss, fontUrl, parlaklik } from "../public/shared/yonler.js";
import { byId, uygun, kisaListe, buildState, yonSorusu, bolumSorulari, ucYon, sayfaKur, ritimDuzelt, zeminDagit, ozgunlukPuani, elestirmenSorusu, elestirmenOku, kuralYonleri, hazirla, listeler, tarif, yerlesimImzasi } from "../public/shared/secim.js";
import { PRESETS } from "../public/shared/presets.js";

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

console.log(`\nbirim: ${n} test geçti`);
