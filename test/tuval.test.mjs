// Tuval: kural çözümü, Jev cevaplarıyla birleştirme, işlemler ve parça seçimi (ağsız, sahte cevaplarla).
import assert from "node:assert/strict";
import fs from "node:fs";
import { DOMParser } from "linkedom";
import { kuralCoz, komutlaraBol, anlamaSorulari, anlamaBirlestir, TURLER } from "../public/shared/tuval-dil.js";
import { yeniDurum, tuvalPlan, tuvalUygula, tuvalBitir, tuvalSayfasi, durumDogrula, elleSec } from "../public/shared/tuval-kur.js";
import { byId } from "../public/shared/secim.js";
import { buildPage } from "../public/shared/render.js";

globalThis.DOMParser = DOMParser;
globalThis.fetch = async (url) => {
  const p = new URL(`../public${new URL(url).pathname}`, import.meta.url);
  return fs.existsSync(p) ? { ok: true, text: async () => fs.readFileSync(p, "utf8") } : { ok: false, status: 404, text: async () => "" };
};
let n = 0;
const t = async (ad, fn) => { await fn(); n++; console.log(`  ✓ ${ad}`); };
const uygula = (d, metin, c1 = {}, c2 = {}) => { const plan = tuvalPlan(d, metin); const ara = tuvalUygula(d, plan, c1); return { plan, ara, ...tuvalBitir(ara, c2) }; };
const B = [
  { anahtar: "b1", bolum: "ust", icerik: null },
  { anahtar: "b2", bolum: "giris", icerik: { baslik: "Mahallenin kahvesi" } },
  { anahtar: "b3", bolum: "grafik", icerik: { baslik: "Aylık satış" } },
  { anahtar: "b4", bolum: "butonlar", icerik: { birincil: { etiket: "Ara" } } },
];
const coz = (m) => kuralCoz(m, B, "b4");

await t("kelimeler: eylem, tür, yer, hedef, grafik türü, tırnaklı metin, veri", () => {
  let k = coz("girişin altına “Hemen ara” yazan bir buton ekle");
  assert.equal(k.eylem.deger, "ekle"); assert.equal(k.tur.deger, "butonlar"); assert.equal(k.konum.deger, "sonra:b2"); assert.deepEqual(k.metinler, ["Hemen ara"]);
  k = coz("grafiği pasta yap");
  assert.equal(k.eylem.deger, "degistir"); assert.equal(k.hedef.deger, "b3"); assert.equal(k.grafikTuru.deger, "pie");
  k = coz("grafiği en üste al");
  assert.equal(k.eylem.deger, "tasi"); assert.equal(k.konum.deger, "bas");
  k = coz("başlığı \"Yeni\" yap");
  assert.equal(k.eylem.deger, "metin"); assert.equal(k.hedef.deger, "b2", "türsüz başlık: ana başlık"); assert.equal(k.alan, "baslik");
  k = coz("grafiğin verisi: Nisan 10, Mayıs 20, Haziran 30");
  assert.equal(k.eylem.deger, "veri"); assert.equal(k.hedef.deger, "b3"); assert.equal(k.veri.veriler.length, 3);
  k = coz("kahve %40, çay %35, tatlı %25 olan bir halka grafik ekle");
  assert.equal(k.eylem.deger, "ekle"); assert.equal(k.grafikTuru.deger, "doughnut"); assert.equal(k.veri.yuzde, true); assert.equal(k.veri.veriler.length, 3);
  k = coz("araya bir çizgi koy");
  assert.equal(k.tur.deger, "ayirici", "grafik kelimesi olmadan çizgi ayırıcıdır");
  k = coz("başka bir buton dene");
  assert.equal(k.eylem.deger, "degistir"); assert.equal(k.baska, true); assert.equal(k.hedef.deger, "b4");
  k = coz("tasarım daha oyunbaz olsun");
  assert.equal(k.eylem.deger, "yon"); assert.equal(k.yon.deger, "oyunbaz");
  k = coz("en alta koyu bir alt bilgi koy");
  assert.equal(k.eylem.deger, "ekle", "“koyu” fiil sanılmaz"); assert.equal(k.tur.deger, "alt"); assert.deepEqual(k.stil.map((s) => s.alan), ["koyu"]);
  k = coz("iki sütunlu fotoğraflı özellikler istiyorum");
  assert.equal(k.grafikTuru, null, "sütunlu grafik türü değil"); assert.ok(k.stil.some((s) => s.alan === "sutun" && s.deger === 2));
  k = coz("zemine yaprak deseni koy");
  assert.equal(k.tur.deger, "desen"); assert.equal(k.desen, "leaf");
  k = coz("butonu sil");
  assert.equal(k.eylem.deger, "sil"); assert.equal(k.hedef.deger, "b4");
});

await t("bölme: “bir menü, bir giriş ve bir grafik ekle” üç komut; veri virgülleri bölünmez", () => {
  assert.deepEqual(komutlaraBol("bir menü, bir giriş ve bir grafik ekle").map((x) => x.ham), ["bir menü ekle", "bir giriş ekle", "bir grafik ekle"]);
  assert.equal(komutlaraBol("grafik ekle: Ocak 120, Şubat 150").length, 1);
  assert.equal(komutlaraBol("kahve %40, çay %35 olan bir halka grafik ekle").length, 1, "tek tür: bölünmez");
  assert.deepEqual(komutlaraBol("bir duyuru ekle. Sonra en alta bir alt bilgi").map((x) => x.ham), ["bir duyuru ekle", "en alta bir alt bilgi"]);
});

await t("Jev yalnızca kelimelerin bulamadığını seçer; kelime kesindir", () => {
  const k = [coz("ziyaretçiler bize kolayca ulaşabilsin"), coz("buton ekle"), coz("araya bir çizgi koy")];
  const q = anlamaSorulari(k, B);
  assert.ok(q.tur_0 && q.eylem_0, "belirsiz cümlede tür ve eylem sorulur");
  assert.ok(!q.tur_1 && !q.eylem_1 && !q.konum_1, "kelimeyle bulunan sorulmaz; yer söylenmemişse sona");
  assert.ok(q.konum_2, "“araya” kuralların çözemediği bir yer: Jev seçer");
  assert.equal(Object.keys(q.konum_2.criteria)[0], "son");
  const ch = (v, p) => ({ type: "choice", value: v, confidence: p, probabilities: { [v]: p } });
  const b = anlamaBirlestir(k, B, { tur_0: ch("cagri", 0.81), eylem_0: ch("ekle", 0.9), tur_1: ch("grafik", 0.99), konum_2: ch("sonra:b2", 0.7) });
  assert.deepEqual([b[0].tur.deger, b[0].tur.kaynak, b[0].tur.olasilik], ["cagri", "jev", 0.81]);
  assert.equal(b[1].tur.deger, "butonlar", "kelime Jev'in cevabından önce gelir");
  assert.equal(b[1].konum.kaynak, "varsayilan");
  assert.equal(b[2].konum.deger, "sonra:b2");
});

await t("işlemler: ekleme yeri, menü başta, alt bilgi sonda; silme, taşıma, yazı ve veri", async () => {
  let d = yeniDurum({ marka: "Moda Kahve", is: "Kadıköy'de kahve dükkânı" });
  assert.equal(d.sektor, "kafe");
  d = uygula(d, "bir grafik ekle").durum;
  d = uygula(d, "en alta bir alt bilgi koy").durum;
  d = uygula(d, "bir menü ekle").durum;
  d = uygula(d, "sık sorulanlar ekle").durum;
  assert.deepEqual(d.bloklar.map((b) => b.bolum), ["ust", "grafik", "sss", "alt"]);
  const r = uygula(d, "grafiğin altına “Hemen ara” yazan bir buton ekle");
  d = r.durum;
  assert.deepEqual(d.bloklar.map((b) => b.bolum), ["ust", "grafik", "butonlar", "sss", "alt"]);
  assert.equal(d.bloklar[2].icerik.birincil.etiket, "Hemen ara");
  assert.match(r.islemler[0].konum.tarif, /Grafik: .* bloğunun altına/);
  d = uygula(d, "butonu en üste taşı").durum;
  assert.deepEqual(d.bloklar.map((b) => b.bolum), ["ust", "butonlar", "grafik", "sss", "alt"]);
  d = uygula(d, "grafiğin başlığını “Aylık misafir” yap").durum;
  assert.equal(d.bloklar[2].icerik.baslik, "Aylık misafir");
  assert.ok(!d.bloklar[2].ornekler.includes("baslik"));
  const v = uygula(d, "grafiğin verisi: Ocak 120, Şubat 150, Mart 170");
  d = v.durum;
  assert.deepEqual(d.bloklar[2].icerik.veriler.map((x) => x.deger), [120, 150, 170]);
  assert.ok(!d.bloklar[2].ornekler.includes("veriler"));
  d = uygula(d, "butonu sil").durum;
  assert.ok(!d.bloklar.some((b) => b.bolum === "butonlar"));
  const z = uygula(d, "bir menü daha ekle");
  assert.equal(z.islemler[0].sonuc, "zaten", "ikinci üst menü eklenmez");
  const a = uygula(d, "ziyaretçiler bize kolayca ulaşabilsin");
  assert.equal(a.islemler[0].sonuc, "anlasilmadi", "Jev yokken belirsiz istek anlaşılmadı der");
  // sayfa kurulur
  const { content, sayfa } = tuvalSayfasi(d);
  const { html, sorunlar } = await buildPage("http://t", content, sayfa, { tailwind: "", charts: "", cizim: "/*c*/" }, {});
  assert.deepEqual(sorunlar, {});
  assert.match(html, /chart\.umd/);
  assert.match(html, /data-desen=/, "yönün deseni giriş/başlık/çağrı yoksa ilk bloğa");
});

await t("parça seçimi: veri biçimi ve istenen tür; Jev olasılığı ve gerekçe; örnek veri istenen türe uyar", () => {
  let d = yeniDurum({ marka: "Moda", is: "kahve dükkânı" });
  const r = uygula(d, "kahve %40, çay %35, tatlı %25 olan bir halka grafik ekle");
  const g = r.durum.bloklar[0];
  assert.equal(byId[g.id].grafik.tur, "doughnut");
  assert.ok(g.secim.gerekce.some((x) => /“halka” dediğin için/.test(x)));
  assert.ok(g.secim.gerekce.some((x) => /toplamı 100/.test(x)));
  // Jev'in cevabı: olasılıklar sıralamayı belirler
  const plan = tuvalPlan(yeniDurum({ marka: "Moda" }), "bir grafik ekle");
  const ara = tuvalUygula(yeniDurum({ marka: "Moda" }), plan, {});
  const q = ara.sorular.p_b1;
  assert.ok(q && Object.keys(q.criteria).length > 1);
  const ids = Object.keys(q.criteria);
  const probs = Object.fromEntries(ids.map((id, i) => [id, i === ids.length - 1 ? 0.6 : 0.4 / (ids.length - 1)]));
  const son = tuvalBitir(ara, { p_b1: { type: "choice", value: ids.at(-1), confidence: 0.6, probabilities: probs } });
  assert.equal(son.durum.bloklar[0].id, ids.at(-1));
  assert.equal(son.durum.bloklar[0].secim.kaynak, "jev");
  assert.ok(son.islemler[0].secim.gerekce.some((x) => /Jev, sorulan \d+ parça arasından bunu %60 ile seçti/.test(x)));
  // zaman sırası örnek verisinde “pasta yap”: örnek veri pay örneğiyle değişir
  d = uygula(yeniDurum({ marka: "Moda", is: "kahve dükkânı" }), "bir grafik ekle").durum;
  const p = uygula(d, "grafiği pasta yap");
  assert.equal(byId[p.durum.bloklar[0].id].grafik.tur, "pie");
  assert.ok(p.islemler[0].not.some((x) => /Örnek veri/.test(x)));
  // kullanıcının verisi değişmez: zaman sırasında pasta istenirse uyan türden seçilir ve söylenir
  d = uygula(yeniDurum({ marka: "Moda" }), "grafik ekle: Ocak 10, Şubat 20, Mart 30").durum;
  const p2 = uygula(d, "grafiği pasta yap");
  assert.notEqual(byId[p2.durum.bloklar[0].id].grafik?.tur, "pie");
  assert.ok(p2.durum.bloklar[0].secim.gerekce.some((x) => /bu veriye uymuyor/.test(x)));
});

await t("elle seçim ve durum doğrulama", () => {
  let d = uygula(yeniDurum({ marka: "Moda" }), "bir buton ekle").durum;
  const b = d.bloklar[0];
  const baska = b.secim.adaylar.find((x) => x.id !== b.id).id;
  const e = elleSec(d, b.anahtar, baska);
  assert.equal(e.durum.bloklar[0].id, baska);
  assert.equal(e.durum.bloklar[0].secim.kaynak, "sen");
  assert.match(elleSec(d, b.anahtar, "hyperui-grafik-1").hata, /konamaz/);
  // sunucuya gelen bozuk durum temizlenir
  const temiz = durumDogrula({ marka: "X", yon: "uydurma", bloklar: [{ anahtar: "b1", bolum: "butonlar", id: "hyperui-butonlar-1", icerik: { birincil: { etiket: "A", adres: "javascript:alert(1)" } } }, { anahtar: "kötü", bolum: "grafik" }, { anahtar: "b2", bolum: "zararli" }] });
  assert.equal(temiz.bloklar.length, 1);
  assert.equal(temiz.yon, "editoryal");
  assert.notEqual(temiz.bloklar[0].icerik.birincil?.adres, "javascript:alert(1)");
  assert.equal(Object.keys(TURLER).length, 20);
});

console.log(`tuval: ${n} test geçti`);
