// İçerik doğrulama, uygunluk kuralları ve Jev cevaplarının bileşen seçimine çevrilmesi.
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateContent, contentStats, safeHref, safeImage, parseNum, ContentError, SECTIONS } from "../public/shared/content.js";
import { CATALOG } from "../public/shared/catalog.js";
import { eligibility, buildComposeQuestions, buildComposeState, interpretPicks } from "../public/shared/secim.js";
import { PRESETS } from "../public/shared/presets.js";

let n = 0;
const t = (name, fn) => { fn(); n++; console.log(`  ✓ ${name}`); };
const ch = (value, confidence = 0.8, probabilities = null) => ({ type: "choice", value, confidence, probabilities });
const ids = (list) => list.map((c) => c.id);

t("katalog: her dosya var, her bölümde aday var, kimlikler tekil, üç kütüphane de kullanılıyor", () => {
  for (const c of CATALOG) if (c.file) assert.ok(fs.existsSync(new URL(`../public/bilesen/${c.file}.html`, import.meta.url)), c.file);
  for (const s of SECTIONS) assert.ok(CATALOG.some((c) => c.section === s), s);
  assert.equal(new Set(ids(CATALOG)).size, CATALOG.length);
  assert.deepEqual([...new Set(CATALOG.map((c) => c.kutuphane))].sort(), ["Charts.css", "HyperUI", "Meraki UI"]);
  for (const c of CATALOG) assert.ok(c.olcut.length > 20 && typeof c.uygun === "function" && typeof c.kural === "function", c.id);
});

t("doğrulama: zorunlu alanlar, güvenli bağlantılar, sınırlar", () => {
  assert.throws(() => validateContent(null), ContentError);
  assert.throws(() => validateContent({ marka: "X" }), /giris\.baslik/);
  assert.equal(safeHref("javascript:alert(1)"), "#");
  assert.equal(safeHref("//kotu.example"), "#");
  assert.equal(safeHref("/iletisim"), "/iletisim");
  assert.equal(safeHref("mailto:a@b.co"), "mailto:a@b.co");
  assert.equal(safeImage("http://duz.example/a.jpg"), "", "yalnızca https görsel");
  assert.equal(safeImage("javascript:alert(1)"), "");
  const c = validateContent({ marka: "A", renk: "kırmızı", giris: { baslik: "Merhaba dünya", vurgu: "yok böyle" }, ozellikler: { liste: Array.from({ length: 20 }, (_, i) => ({ baslik: `Ö${i}`, metin: "x" })) } });
  assert.equal(c.renk, "#4f46e5", "geçersiz renk varsayılana döner");
  assert.equal(c.giris.vurgu, "", "başlıkta olmayan vurgu atılır");
  assert.equal(c.ozellikler.liste.length, 8, "en fazla 8 özellik");
  assert.equal(c.fiyatlar, null);
  assert.match(c.alt.metin, /© \d{4} A/);
});

t("grafik: en az iki değer, negatif değer yok, zaman serisi tanınır", () => {
  const base = { marka: "A", giris: { baslik: "B" } };
  assert.equal(validateContent({ ...base, grafik: { veriler: [{ etiket: "Tek", deger: 3 }] } }).grafik, null);
  assert.throws(() => validateContent({ ...base, grafik: { veriler: [{ etiket: "a", deger: 1 }, { etiket: "b", deger: -2 }] } }), /negatif/);
  assert.throws(() => validateContent({ ...base, grafik: { veriler: [{ etiket: "Tavşanlar", deger: "yüz" }, { etiket: "y", deger: 2 }] } }), /"Tavşanlar" için değer sayı olmalı/);
  assert.throws(() => validateContent({ ...base, grafik: { veriler: [{ etiket: "", deger: 3 }, { etiket: "y", deger: 2 }] } }), /etiketi olmalı/);
  const g = validateContent({ ...base, grafik: { veriler: [{ etiket: "", deger: "" }, { etiket: "y", deger: 2 }, { etiket: "z", deger: "1.250" }] } }).grafik;
  assert.deepEqual(g.veriler.map((v) => v.deger), [2, 1250], "boş satır atlanır, Türkçe sayı okunur");
  assert.equal(parseNum("1.200"), 1200);
  assert.equal(parseNum("1.200,5"), 1200.5);
  assert.equal(parseNum("12,5"), 12.5);
  assert.equal(parseNum("%40"), 40);
  assert.ok(Number.isNaN(parseNum("çok")));
  const aylar = contentStats(validateContent(PRESETS.fatura.icerik)).grafik;
  assert.equal(aylar.zamanSerisi, true);
  const urunler = contentStats(validateContent(PRESETS.kafe.icerik)).grafik;
  assert.equal(urunler.zamanSerisi, false);
  assert.ok(urunler.enUzunEtiket > 12);
});

t("uygunluk: görsel ve yerleşim kuralları adayları eler", () => {
  const fatura = eligibility(validateContent(PRESETS.fatura.icerik));
  assert.ok(fatura.giris.elenen.some((x) => x.id === "giris_gorsel"), "görsel yokken fotoğraflı giriş elenmeli");
  assert.ok(!ids(fatura.ozellikler.adaylar).includes("oz_kart3"), "8 özellik 3 sütuna dengeli sığmaz");
  assert.ok(ids(fatura.ozellikler.adaylar).includes("oz_ikon4"));
  const kafe = eligibility(validateContent(PRESETS.kafe.icerik));
  assert.deepEqual(ids(kafe.giris.adaylar).sort(), ["giris_arka", "giris_cizim", "giris_gorsel"], "görsel verilince görselsiz girişler elenir");
  assert.deepEqual(ids(kafe.cagri.adaylar).sort(), ["cagri_gorsel", "cagri_kart"]);
  const guven = eligibility(validateContent(PRESETS.guven.icerik));
  assert.ok(!ids(guven.ozellikler.adaylar).includes("oz_ikon4"), "uzun açıklamalar 4 sütuna sığmaz");
  assert.deepEqual(ids(guven.fiyatlar.adaylar), ["fiyat_coklu", "fiyat_sutun"], "4 paket: iki paketlik bileşen elenir");
  assert.ok(ids(eligibility(validateContent(PRESETS.kamp.icerik)).alt.adaylar).includes("alt_iletisim"));
});

t("sorular: yalnızca birden çok adayı olan bölümler sorulur; seçenekler adaylarla aynı", () => {
  for (const { icerik } of Object.values(PRESETS)) {
    const c = validateContent(icerik);
    const e = eligibility(c);
    const q = buildComposeQuestions(c, e);
    assert.ok(!q.bolum_adimlar, "tek adaylı bölüm sorulmaz");
    for (const [k, v] of Object.entries(q)) {
      assert.equal(v.type, "choice");
      assert.deepEqual(Object.keys(v.criteria), ids(e[k.slice(6)].adaylar));
      assert.ok(Object.keys(v.criteria).length >= 2);
    }
  }
  const st = buildComposeState(validateContent(PRESETS.fatura.icerik));
  assert.equal(st.grafik.veriler.length, 6);
  assert.ok(JSON.stringify(st).length < 6000, "Jev'e giden özet kısa kalmalı");
});

t("seçim: Jev'in güvenli cevabı kullanılır; düşük güven ya da geçersiz cevapta kural devreye girer", () => {
  const c = validateContent(PRESETS.fatura.icerik);
  const p = interpretPicks(c, {
    bolum_giris: ch("giris_sol", 0.9, { giris_sol: 0.9, giris_orta: 0.08, giris_cizim: 0.02 }),
    bolum_sss: ch("sss_serit", 0.2),
    bolum_alt: ch("alt_iletisim", 0.99),
    bolum_grafik: ch("grafik_cubuk", 0.55),
  });
  assert.equal(p.giris.id, "giris_sol");
  assert.equal(p.giris.kaynak, "jev");
  assert.equal(p.giris.olasiliklar.giris_sol, 0.9);
  assert.equal(p.grafik.id, "grafik_cubuk");
  assert.equal(p.sss.kaynak, "kural", "güveni 0.2 olan cevap kullanılmaz");
  assert.equal(p.sss.id, "sss_izgara", "6 kısa cevap için kural: açık ızgara");
  assert.equal(p.alt.kaynak, "kural", "uygun olmayan aday (adres yok) seçilemez");
  assert.equal(p.rakamlar.kaynak, "tek");
  const none = interpretPicks(c, {});
  assert.ok(Object.values(none).every((x) => x.kaynak !== "jev"));
  assert.equal(none.grafik.id, "grafik_alan", "aylık veri için kural: alan grafiği");
  assert.equal(interpretPicks(validateContent(PRESETS.kafe.icerik), {}).grafik.id, "grafik_cubuk", "uzun ürün adları için kural: yatay çubuk");
});

t("ölçümler", () => {
  const s = contentStats(validateContent(PRESETS.kamp.icerik));
  assert.equal(s.giris.gorsel, true);
  assert.equal(s.ozellikler.sayi, 3);
  assert.equal(s.alt.iletisim, true);
});

console.log(`\nbirim: ${n} test geçti`);
