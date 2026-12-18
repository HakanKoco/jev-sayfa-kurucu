// Tuval: anlaşılan komutları sayfaya uygular ve her yeni ya da değişen blok için parçayı seçer.
// Akış (sunucuda ve Jev'e ulaşılamazsa tarayıcıda aynı fonksiyonlar):
//   tuvalPlan(durum, yazı)            → kurallarla çözülmüş komutlar + Jev'e anlama soruları (1. istek)
//   tuvalUygula(durum, plan, cevap1)  → işlemler uygulanır; parça seçilecek bloklar için adaylar + sorular (2. istek)
//   tuvalBitir(ara, cevap2)           → Jev'in olasılıklarıyla parçalar seçilir; her seçimin gerekçesi yazılır
// Model metin yazmaz: yazılar kullanıcının tırnak içinde verdiği metinlerden ya da sabit örneklerden gelir (örnek
// olanlar işaretlenir); sayılar kullanıcının yazdığı veriden ya da sektörün örnek grafiklerinden gelir.
import { validateContent, contentStats, ContentError } from "./content.js";
import { havuzu, uygun, puan, tarif, byId, ZEMIN_ALT, kuralYonleri } from "./secim.js";
import { YONLER, YON_ADLARI } from "./yonler.js";
import { SEKTOR, sablonIcerik } from "./sablonlar.js";
import { kuralSektor, grafikKonulari, yonDesenleri } from "./otomatik.js";
import { DESENLER } from "./desenler.js";
import { TURLER, BLOK_TURLERI, GRAFIK_TURLERI, kuralCoz, komutlaraBol, anlamaSorulari, anlamaBirlestir, blokTarifi } from "./tuval-dil.js";

const kopya = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
const yuzde = (v) => `%${Math.round(v * 100)}`;
const bag = (etiket, adres = "#") => ({ etiket, adres });
const MENU_AD = { ozellikler: "Özellikler", adimlar: "Nasıl çalışır", rakamlar: "Rakamlar", grafik: "Veriler", galeri: "Galeri", yorumlar: "Yorumlar", ekip: "Ekip", fiyatlar: "Fiyatlar", sss: "SSS", zaman: "Hikâye", ilerleme: "Hedefler", cagri: "İletişim" };
/** Sayfa deseninin basıldığı bloklar */
const DESENLI = ["giris", "baslikBlok", "cagri"];

// ---------------------------------------------------------------- durum
export function yeniDurum({ marka = "Sitem", is = "" } = {}) {
  return { marka: String(marka).slice(0, 60) || "Sitem", is: String(is).slice(0, 240), sektor: kuralSektor(is), yon: kuralYonleri({ is }).at(0) || "editoryal", desen: undefined, bloklar: [], sayac: 0, sonEklenen: null };
}
const sektorSablonu = (d) => SEKTOR[d.sektor] || SEKTOR.diger;

/** Sayfanın ortak içeriği: menü bloklardan, giriş giriş bloğundan (yoksa örnek), alt bilgi markadan */
export function ortakIcerik(d) {
  const t = sektorSablonu(d);
  const menu = d.bloklar.filter((b) => MENU_AD[b.bolum]).slice(0, 5).map((b) => bag(MENU_AD[b.bolum], `#${b.anahtar}`));
  const cagri = d.bloklar.find((b) => b.bolum === "cagri");
  const giris = d.bloklar.find((b) => b.bolum === "giris")?.icerik || { baslik: t.ornekBaslik, metin: d.is || t.metin };
  return {
    marka: d.marka || "Sitem",
    renk: "#2b44b8",
    renkOzel: false,
    menu,
    dugme: cagri ? bag(t.birincil.etiket, `#${cagri.anahtar}`) : null,
    giris,
    alt: { metin: `© ${new Date().getFullYear()} ${d.marka || "Sitem"}`, baglantilar: menu },
  };
}
/** Bloğun içeriğini doğrular (bölüm şemasına göre); geçersizse ContentError */
export function blokIcerikDogrula(d, bolum, icerik) {
  if (bolum === "ust" || bolum === "alt") return null;
  const c = validateContent({ ...ortakIcerik(d), [bolum]: icerik });
  if (!c[bolum]) throw new ContentError(`${TURLER[bolum].ad} için içerik eksik.`);
  return c[bolum];
}
/** Bir bloğun parça seçiminde kullanılan tam içerik ve ölçüler */
function blokBaglami(d, b) {
  const raw = { ...ortakIcerik(d) };
  if (b.icerik && b.bolum !== "ust" && b.bolum !== "alt") raw[b.bolum] = b.icerik;
  const content = validateContent(raw);
  return { content, s: contentStats(content) };
}

// ---------------------------------------------------------------- örnek içerik
const GRAFIK_ISTEGI = { pie: "pay", doughnut: "pay", polarArea: "pay", line: "zaman", alan: "zaman", sparkline: "zaman", combo: "iki", yigin: "iki", radar: "kategori", yatay: "kategori", bar: "zaman" };
/** Sektörün grafik konularından istenen türe uyan örnek (pasta isteniyorsa pay dağılımı, çizgi isteniyorsa zaman sırası) */
function grafikOrnegi(d, grafikTuru) {
  const konular = grafikKonulari(d.sektor);
  const ister = GRAFIK_ISTEGI[grafikTuru];
  const olc = (k) => contentStats(validateContent({ marka: "a", giris: { baslik: "b" }, grafik: k.grafik })).grafik;
  const uyan = konular.find((k) => {
    const s = olc(k);
    return ister === "pay" ? s.payGibi : ister === "zaman" ? s.zamanSerisi : ister === "iki" ? s.ikiSeri : ister === "kategori" ? !s.zamanSerisi && !s.payGibi : true;
  });
  return kopya((uyan || konular[0]).grafik);
}
/**
 * Yeni bloğun içeriği: tırnak içindeki yazılar ve yazılan sayılar kullanıcınındır; geri kalanı sabit örnektir.
 * @returns {{ icerik: object|null, ornekler: string[] }}  ornekler: örnek kalan alanlar (arayüzde uyarılır)
 */
export function yeniIcerik(d, bolum, k = {}) {
  const t = sektorSablonu(d);
  const sab = sablonIcerik({ marka: d.marka, sektor: t.id, baslik: t.ornekBaslik }).icerik;
  const q = k.metinler || [];
  const ornek = [];
  const yaz = (deger, alan, yedek) => { if (deger) return deger; ornek.push(alan); return yedek; };
  let ic = null;
  switch (bolum) {
    case "ust": case "alt": break;
    case "giris":
      ic = { baslik: yaz(q[0], "baslik", t.ornekBaslik), metin: q[1] || d.is || (ornek.push("metin"), t.metin), birincil: bag(q[2] || t.birincil.etiket), ikincil: null };
      break;
    case "baslikBlok":
      ic = { baslik: yaz(q[0], "baslik", "Bu bölümün başlığı"), metin: yaz(q[1], "metin", "Burada ne anlatacağını bir iki cümleyle yaz."), birincil: bag(q[2] || t.birincil.etiket), ikincil: null };
      break;
    case "ozellikler": case "adimlar": case "rakamlar": case "fiyatlar": case "sss":
      ic = kopya(sab[bolum]);
      if (q[0]) ic.baslik = q[0]; else ornek.push("baslik");
      ornek.push("liste");
      break;
    case "cagri":
      ic = kopya(sab.cagri);
      if (q[0]) ic.baslik = q[0]; else ornek.push("baslik");
      if (q[1]) ic.metin = q[1]; else ornek.push("metin");
      break;
    case "grafik":
      if (k.veri?.veriler?.length >= 2) {
        ic = { baslik: yaz(q[0], "baslik", "Grafik başlığı"), metin: q[1] || "", birim: k.veri.yuzde ? "%" : "", seriler: k.veri.ikiSeri ? ["Birinci seri", "İkinci seri"] : [], veriler: k.veri.veriler.slice(0, 12) };
      } else {
        ic = grafikOrnegi(d, k.grafikTuru?.deger);
        if (q[0]) ic.baslik = q[0]; else ornek.push("baslik");
        ornek.push("veriler");
      }
      break;
    case "ilerleme":
      ic = k.veri?.veriler?.length
        ? { baslik: yaz(q[0], "baslik", "Hedeflerimiz"), metin: "", liste: k.veri.veriler.slice(0, 6).map((v) => ({ etiket: v.etiket, deger: v.deger })) }
        : { baslik: yaz(q[0], "baslik", "Hedeflerimiz"), metin: "", liste: [{ etiket: "Birinci hedef", deger: 72 }, { etiket: "İkinci hedef", deger: 45 }, { etiket: "Üçüncü hedef", deger: 20 }] };
      if (!k.veri?.veriler?.length) ornek.push("liste");
      break;
    case "zaman":
      ic = { baslik: yaz(q[0], "baslik", "Hikâyemiz"), metin: "", liste: [
        { tarih: "2021", baslik: "İlk adım", metin: "Buraya kuruluş hikâyeni yaz." },
        { tarih: "2023", baslik: "Büyüme", metin: "Buraya önemli bir gelişmeyi yaz." },
        { tarih: "2025", baslik: "Bugün", metin: "Buraya bugün nerede olduğunu yaz." }] };
      ornek.push("liste");
      break;
    case "galeri":
      ic = { baslik: yaz(q[0], "baslik", "Fotoğraflar"), metin: "", liste: [1, 2, 3, 4, 5, 6].map((i) => ({ gorsel: `/ornek/foto-${i}.jpg`, aciklama: "Örnek fotoğraf" })) };
      ornek.push("liste");
      break;
    case "yorumlar":
      // örnek yorum uydurulmaz: yer tutucu, gerçek yorumla değiştirilmesi için açıkça yazar
      ic = { baslik: yaz(q[0], "baslik", "Müşterilerimiz ne diyor?"), metin: "", liste: [1, 2, 3].map((i) => ({ alinti: "Buraya gerçek bir müşteri yorumunu, izniyle yaz.", ad: "Müşterinin adı", unvan: "", gorsel: `/ornek/kisi-${i}.jpg` })) };
      ornek.push("liste");
      break;
    case "ekip":
      ic = { baslik: yaz(q[0], "baslik", "Ekibimiz"), metin: "", liste: [1, 2, 3, 4].map((i) => ({ ad: "Ekip üyesinin adı", unvan: "Görevi", metin: "Kısa bir tanıtım.", gorsel: `/ornek/kisi-${i}.jpg` })) };
      ornek.push("liste");
      break;
    case "duyuru":
      ic = { metin: yaz(q[0], "metin", "Kısa bir duyuru yaz: kampanya, yeni ürün ya da etkinlik."), baglanti: bag(q[1] || "Ayrıntılar") };
      break;
    case "butonlar":
      ic = { birincil: bag(q[0] || t.birincil.etiket), ikincil: q[1] ? bag(q[1]) : /(?<![\p{L}])iki(?![\p{L}])/iu.test(k.ham || "") ? bag(t.ikincil?.etiket || "Daha fazla bilgi") : null };
      break;
    case "ayirici":
      ic = { baslik: q[0] || "" };
      break;
    default: break;
  }
  return { icerik: ic, ornekler: ornek };
}

// ---------------------------------------------------------------- parça adayları
const STIL_UYAR = {
  hiza: (c, v) => c.oz?.hiza === v,
  koyu: (c, v) => Boolean(c.oz?.koyu) === v,
  gorsel: (c, v) => Boolean(c.oz?.gorsel || c.oz?.arkaGorsel || c.oz?.ogeGorsel) === v,
  kart: (c, v) => Boolean(c.oz?.kart) === v,
  neo: (c, v) => Boolean(c.oz?.neo) === v,
  buyuk: (c) => (c.oz?.baslikBoyu || 0) >= 5,
  sutun: (c, v) => c.oz?.sutun === v,
  yerlesim: (c, v) => c.oz?.yerlesim === v,
};
const turPredikati = (gt) => (gt === "chartscss" ? (c) => !c.grafik : (c) => Boolean(c.grafik) && GRAFIK_TURLERI[gt]?.m?.(c.grafik));

/** Bloğun aday parçaları: uygunluk kuralları, istenen grafik türü ve stil süzgeçleri, yönün puanı */
export function adaylar(d, b, k = {}) {
  const { content, s } = blokBaglami(d, b);
  const havuz = havuzu(b.bolum);
  const elenen = [];
  let uygunlar = [];
  for (const c of havuz) {
    const u = uygun(c, b.bolum, content, s);
    if (u === true) uygunlar.push(c); else elenen.push({ id: c.id, neden: u });
  }
  const notlar = [];
  const gt = b.bolum === "grafik" && k.grafikTuru?.deger && k.grafikTuru.deger !== "otomatik" ? k.grafikTuru : null;
  if (gt) {
    const p = turPredikati(gt.deger);
    const f = uygunlar.filter(p);
    const ad = gt.deger === "chartscss" ? "JavaScript'siz" : GRAFIK_TURLERI[gt.deger].ad.toLocaleLowerCase("tr");
    if (f.length) {
      if (f.length < uygunlar.length) notlar.push(`“${gt.kanit}” dediğin için yalnızca ${ad} grafikleri aday oldu (${f.length} parça).`);
      for (const c of uygunlar) if (!p(c)) elenen.push({ id: c.id, neden: `“${gt.kanit}” istendi` });
      uygunlar = f;
    } else {
      const ornekParca = havuz.find(p);
      const neden = ornekParca ? uygun(ornekParca, "grafik", content, s) : "havuzda yok";
      notlar.push(`İstediğin ${ad} grafiği bu veriye uymuyor (${neden}); veriye uyan türlerden seçildi.`);
    }
  }
  for (const st of k.stil || []) {
    const p = (c) => STIL_UYAR[st.alan]?.(c, st.deger);
    const f = uygunlar.filter(p);
    if (f.length && f.length < uygunlar.length) {
      notlar.push(`“${st.kelime}” dediğin için yalnızca buna uyan parçalar aday oldu (${f.length} parça).`);
      for (const c of uygunlar) if (!p(c)) elenen.push({ id: c.id, neden: `“${st.kelime}” istendi` });
      uygunlar = f;
    } else if (!f.length) notlar.push(`“${st.kelime}” isteğine uyan parça yok; bu istek dikkate alınmadı.`);
  }
  if (k.baska && b.id && uygunlar.length > 1) {
    uygunlar = uygunlar.filter((c) => c.id !== b.id);
    elenen.push({ id: b.id, neden: "şimdiki parça; “başka” istendi" });
    notlar.push("“Başka” dediğin için şimdiki parça aday olmadı.");
  }
  const puanli = uygunlar.map((c) => ({ id: c.id, puan: puan(c, b.bolum, d.yon, content, s), tarif: tarif(c) }))
    .sort((a, b2) => b2.puan - a.puan || a.id.localeCompare(b2.id));
  const sor = [];
  const gorulen = new Set();
  for (const x of puanli) if (sor.length < 12 && !gorulen.has(x.tarif)) { sor.push(x); gorulen.add(x.tarif); }
  return { sor: sor.map(({ id, puan: p }) => ({ id, puan: p })), tum: puanli.map(({ id, puan: p }) => ({ id, puan: p })), elenen, notlar, olculer: s[b.bolum] || null };
}

/** Grafik verisinin seçimi yönlendiren özellikleri (gerekçede yazılır) */
function veriGercekleri(o) {
  if (!o) return [];
  const r = [];
  if (o.zamanSerisi) r.push("Etiketler bir zaman sırası (ay, yıl, gün ya da saat): çizgi ve çubuk türleri uygun.");
  else r.push("Etiketler zaman sırası değil: çizgi grafiği aday olmadı.");
  if (o.payGibi) r.push("Değerlerin toplamı 100: bir bütünün payı, pasta ve halka da uygun.");
  if (o.enUzunEtiket > 12) r.push("Etiketler uzun: yatay çubuk öne çıkar.");
  if (o.ikiSeri) r.push("İki seri var: karşılaştırmalı grafikler de uygun.");
  return r;
}

// ---------------------------------------------------------------- plan, uygulama, bitiş
export function tuvalPlan(d, metin) {
  const parcalar = komutlaraBol(metin);
  const komutlar = parcalar.map((p) => ({ ...kuralCoz(p.ham, d.bloklar, d.sonEklenen), zincir: p.zincir }));
  return { komutlar, sorular: anlamaSorulari(komutlar, d.bloklar) };
}

/** Konuma göre ekleme sırası: üst menü hep başta, alt bilgi hep sonda kalır */
function yerlestir(bloklar, b, konum, oncekiYeni) {
  const i = (a) => bloklar.findIndex((x) => x.anahtar === a);
  let at;
  const ustVar = bloklar[0]?.bolum === "ust";
  const altVar = bloklar.at(-1)?.bolum === "alt";
  if (b.bolum === "ust") at = 0;
  else if (b.bolum === "alt") at = bloklar.length;
  else if (oncekiYeni && konum.kaynak === "varsayilan") at = i(oncekiYeni) + 1;
  else if (konum.deger === "bas") at = ustVar ? 1 : 0;
  else if (konum.deger.startsWith("sonra:")) at = i(konum.deger.slice(6)) + 1;
  else if (konum.deger.startsWith("once:")) at = Math.max(ustVar ? 1 : 0, i(konum.deger.slice(5)));
  else if (b.bolum === "giris" && konum.kaynak === "varsayilan") at = ustVar ? 1 : 0;
  else at = altVar ? bloklar.length - 1 : bloklar.length;
  if (at < 0) at = altVar ? bloklar.length - 1 : bloklar.length;
  if (altVar && b.bolum !== "alt" && at > bloklar.length - 1) at = bloklar.length - 1;
  bloklar.splice(at, 0, b);
}

const METIN_ALANI = (b, alan) => {
  if (b.bolum === "butonlar") return ["birincil", "etiket"];
  if (b.bolum === "duyuru") return [alan === "etiket" ? "baglanti" : "metin", ...(alan === "etiket" ? ["etiket"] : [])];
  if (alan === "etiket") return b.icerik?.birincil ? ["birincil", "etiket"] : ["baslik"];
  return [alan === "metin" ? "metin" : "baslik"];
};

/**
 * Komutları sırayla uygular. Parça seçilecek bloklar için adayları ve Jev'e sorulacak soruları hazırlar.
 * @returns {{ durum, islemler, secilecek: {anahtar, k, aday}[], sorular }}
 */
export function tuvalUygula(d0, plan, cevaplar = {}) {
  const d = kopya(d0);
  const komutlar = anlamaBirlestir(plan.komutlar, d.bloklar, cevaplar);
  const islemler = [];
  const secilecek = new Map();
  let oncekiYeni = null;
  for (const k of komutlar) {
    const is = { ham: k.ham, eylem: k.eylem, tur: k.tur, konum: null, hedef: null, sonuc: null, not: [], blok: null };
    const hedef = k.hedef ? d.bloklar.find((b) => b.anahtar === k.hedef.deger) : null;
    if (hedef) is.hedef = { ...k.hedef, tarif: blokTarifi(hedef) };
    const e = k.eylem?.deger;
    const tur = k.tur?.deger;
    if (!e) { is.sonuc = "anlasilmadi"; is.not.push("Ne yapmak istediğini anlayamadım. Örneğin “bir grafik ekle” ya da “butonu sil” yaz."); islemler.push(is); continue; }

    if (e === "yon") {
      const y = k.yon?.deger;
      if (y && YONLER[y]) { d.yon = y; is.sonuc = "yon"; is.yon = k.yon; is.not.push(`Tasarım yönü: ${YONLER[y].ad}. Parçalar aynı kaldı; yazı tipi, renk ve köşeler değişti.`); if (d.desen === undefined) is.not.push(`Desen yönün ilk deseni oldu: ${DESENLER[yonDesenleri(y)[0]]?.ad || "yok"}.`); }
      else { is.sonuc = "anlasilmadi"; is.not.push("Hangi tasarım yönünü istediğini anlayamadım."); }
      islemler.push(is); continue;
    }
    if (tur === "desen") {
      if (e === "sil") { d.desen = null; is.sonuc = "desen"; is.not.push("Desen kaldırıldı."); }
      else {
        const liste = yonDesenleri(d.yon);
        const simdiki = d.desen === undefined ? liste[0] : d.desen;
        const ad = k.desen && DESENLER[k.desen] ? k.desen : liste[(liste.indexOf(simdiki) + 1) % liste.length] || liste[0];
        d.desen = ad;
        is.sonuc = "desen";
        is.not.push(`Desen: ${DESENLER[ad].ad}${k.desen ? " (adını yazdın)" : ` (${YONLER[d.yon].ad} yönüne yakışanlardan sıradaki)`}. Giriş, başlık ve çağrı zemininde.`);
      }
      islemler.push(is); continue;
    }

    if (e === "ekle") {
      if (!tur || !BLOK_TURLERI.includes(tur)) { is.sonuc = "anlasilmadi"; is.not.push("Ne eklemek istediğini anlayamadım. Örneğin “buton”, “grafik”, “sık sorulanlar” yaz."); islemler.push(is); continue; }
      if ((tur === "ust" || tur === "alt" || tur === "giris") && d.bloklar.some((b) => b.bolum === tur)) {
        is.sonuc = "zaten"; is.not.push(`Sayfada zaten bir ${TURLER[tur].ad.toLocaleLowerCase("tr")} var; görünüşünü değiştirmek için “${TURLER[tur].ad.toLocaleLowerCase("tr")} başka olsun” yaz.`); islemler.push(is); continue;
      }
      const { icerik, ornekler } = yeniIcerik(d, tur, k);
      const b = { anahtar: `b${++d.sayac}`, bolum: tur, id: null, icerik, ornekler };
      try { b.icerik = blokIcerikDogrula(d, tur, icerik); } catch (err) { is.sonuc = "hata"; is.not.push(err.message); islemler.push(is); continue; }
      const konum = k.zincir && oncekiYeni && k.konum?.kaynak === "varsayilan" ? k.konum : k.konum || { deger: "son", kaynak: "varsayilan" };
      yerlestir(d.bloklar, b, konum, k.zincir ? oncekiYeni : null);
      is.konum = { ...konum, tarif: yerTarifi(d.bloklar, b.anahtar) };
      is.sonuc = "eklendi";
      is.blok = b.anahtar;
      if (ornekler.length) is.not.push(ornekNotu(tur, ornekler));
      secilecek.set(b.anahtar, { anahtar: b.anahtar, k });
      d.sonEklenen = b.anahtar;
      oncekiYeni = b.anahtar;
      islemler.push(is); continue;
    }

    if (!hedef) { is.sonuc = "anlasilmadi"; is.not.push(tur ? `Sayfada ${TURLER[tur]?.ad?.toLocaleLowerCase("tr") || "o blok"} yok.` : "Hangi bloktan söz ettiğini anlayamadım."); islemler.push(is); continue; }
    is.blok = hedef.anahtar;
    if (e === "sil") {
      d.bloklar = d.bloklar.filter((b) => b.anahtar !== hedef.anahtar);
      secilecek.delete(hedef.anahtar);
      if (d.sonEklenen === hedef.anahtar) d.sonEklenen = null;
      is.sonuc = "silindi";
    } else if (e === "tasi") {
      const konum = k.konum || { deger: "son", kaynak: "varsayilan" };
      if (konum.deger === `sonra:${hedef.anahtar}` || konum.deger === `once:${hedef.anahtar}`) { is.sonuc = "anlasilmadi"; is.not.push("Blok kendi yanına taşınamaz."); islemler.push(is); continue; }
      d.bloklar = d.bloklar.filter((b) => b.anahtar !== hedef.anahtar);
      yerlestir(d.bloklar, hedef, konum, null);
      is.konum = { ...konum, tarif: yerTarifi(d.bloklar, hedef.anahtar) };
      is.sonuc = "tasindi";
    } else if (e === "metin") {
      const yeni = k.metinler?.[0];
      if (!yeni) { is.sonuc = "anlasilmadi"; is.not.push("Yeni yazıyı tırnak içinde yaz: başlığı “Yeni başlık” yap."); islemler.push(is); continue; }
      const yol = METIN_ALANI(hedef, k.alan);
      const ic = kopya(hedef.icerik) || {};
      let x = ic;
      for (const p of yol.slice(0, -1)) x = x[p] ??= { adres: "#" };
      x[yol.at(-1)] = yeni;
      try { hedef.icerik = blokIcerikDogrula(d, hedef.bolum, ic); } catch (err) { is.sonuc = "hata"; is.not.push(err.message); islemler.push(is); continue; }
      hedef.ornekler = (hedef.ornekler || []).filter((o) => o !== yol[0]);
      is.sonuc = "metin";
      is.not.push(`${TURLER[hedef.bolum].ad} bloğunun ${yol[0] === "baslik" ? "başlığı" : yol[0] === "metin" ? "yazısı" : "düğme yazısı"}: “${yeni}”.`);
    } else if (e === "veri") {
      if (!k.veri?.veriler?.length || k.veri.veriler.length < 2) { is.sonuc = "anlasilmadi"; is.not.push("Veriyi “Ocak 120, Şubat 150” gibi yaz."); islemler.push(is); continue; }
      const ic = kopya(hedef.icerik);
      if (hedef.bolum === "ilerleme") ic.liste = k.veri.veriler.slice(0, 6).map((v) => ({ etiket: v.etiket, deger: v.deger }));
      else if (hedef.bolum === "grafik") { ic.veriler = k.veri.veriler.slice(0, 12); ic.birim = k.veri.yuzde ? "%" : ic.birim === "%" ? "" : ic.birim; ic.seriler = k.veri.ikiSeri ? (ic.seriler?.length === 2 ? ic.seriler : ["Birinci seri", "İkinci seri"]) : (ic.seriler || []).slice(0, 1); }
      else { is.sonuc = "anlasilmadi"; is.not.push("Veri yalnızca grafiğe ve ilerleme çubuklarına yazılır."); islemler.push(is); continue; }
      try { hedef.icerik = blokIcerikDogrula(d, hedef.bolum, ic); } catch (err) { is.sonuc = "hata"; is.not.push(err.message); islemler.push(is); continue; }
      hedef.ornekler = (hedef.ornekler || []).filter((o) => o !== "veriler" && o !== "liste");
      is.sonuc = "veri";
      // parça yeni veriye uymuyorsa yeniden seçilir
      const { content, s } = blokBaglami(d, hedef);
      const u = hedef.id && byId[hedef.id] ? uygun(byId[hedef.id], hedef.bolum, content, s) : "parça yok";
      if (u !== true) { secilecek.set(hedef.anahtar, { anahtar: hedef.anahtar, k }); is.not.push(`Şimdiki parça yeni veriye uymuyor (${u}); yeniden seçildi.`); }
      else is.not.push("Şimdiki parça yeni veriye de uyuyor; aynı kaldı.");
    } else if (e === "degistir") {
      // istenen grafik türü örnek veriye uymuyorsa örnek veri o türe uyan örnekle değişir (kullanıcının verisine dokunulmaz)
      if (hedef.bolum === "grafik" && k.grafikTuru?.deger && (hedef.ornekler || []).includes("veriler")) {
        const p = turPredikati(k.grafikTuru.deger);
        const { content, s } = blokBaglami(d, hedef);
        if (!havuzu("grafik").some((c) => p(c) && uygun(c, "grafik", content, s) === true)) {
          const ic = grafikOrnegi(d, k.grafikTuru.deger);
          ic.baslik = (hedef.ornekler || []).includes("baslik") ? ic.baslik : hedef.icerik.baslik;
          hedef.icerik = blokIcerikDogrula(d, "grafik", ic);
          is.not.push("Örnek veri istediğin türe uyan bir örnekle değişti.");
        }
      }
      secilecek.set(hedef.anahtar, { anahtar: hedef.anahtar, k });
      is.sonuc = "degisti";
    }
    islemler.push(is);
  }
  // seçilecek bloklar: adaylar ve Jev soruları
  const sorular = {};
  const liste = [];
  for (const x of secilecek.values()) {
    const b = d.bloklar.find((y) => y.anahtar === x.anahtar);
    if (!b) continue;
    const aday = adaylar(d, b, x.k);
    liste.push({ ...x, aday });
    if (aday.sor.length > 1) {
      const y = YONLER[d.yon];
      sorular[`p_${b.anahtar}`] = {
        type: "choice",
        instructions: `Kullanıcı tuvale şunu yazdı: "${x.k.ham}". Tasarım yönü: ${y.ad} (${y.kisa}). Sayfaya konacak "${TURLER[b.bolum].ad}" için bu isteğe, içeriğe ve yöne en uygun parçayı seç. Her sitede görülen kalıp düzenlerden kaçın.`,
        criteria: Object.fromEntries(aday.sor.map((a) => [a.id, tarif(byId[a.id])])),
      };
    }
  }
  return { durum: d, islemler, secilecek: liste, sorular };
}

/** Jev'in olasılıklarıyla parçaları seçer, gerekçeleri yazar */
export function tuvalBitir(ara, cevaplar = {}) {
  const d = ara.durum;
  const islemler = ara.islemler;
  for (const x of ara.secilecek) {
    const b = d.bloklar.find((y) => y.anahtar === x.anahtar);
    if (!b) continue;
    const { sor, tum, elenen, notlar, olculer } = x.aday;
    if (!tum.length) { b.id = b.id || null; b.secim = { kaynak: "yok", gerekce: ["Bu içerik için uygun parça bulunamadı."] }; continue; }
    const keys = sor.map((a) => a.id);
    const ans = cevaplar[`p_${b.anahtar}`];
    const r = keys.length > 1 && ans && ans.type === "choice" && keys.includes(ans.value) ? ans : null;
    const olas = r?.probabilities ? Object.fromEntries(keys.map((id) => [id, Number(r.probabilities[id]) || 0])) : null;
    const sira = [...sor].sort((a, c) => (olas ? olas[c.id] - olas[a.id] : r ? (c.id === r.value) - (a.id === r.value) : 0) || c.puan - a.puan);
    const secilen = sira[0].id;
    const kaynak = keys.length < 2 ? "tek" : r ? "jev" : "kural";
    const c = byId[secilen];
    const gerekce = [];
    gerekce.push(`${tum.length} uygun parça vardı${elenen.length ? `; ${elenen.length} parça elendi${elenmeOzeti(elenen)}` : ""}.`);
    gerekce.push(...notlar);
    if (b.bolum === "grafik") gerekce.push(...veriGercekleri(olculer));
    if (kaynak === "jev") {
      const p = olas ? olas[secilen] : typeof r.confidence === "number" ? r.confidence : null;
      const ikinci = olas && sira[1] ? sira[1] : null;
      gerekce.push(`Jev, sorulan ${keys.length} parça arasından bunu ${p != null ? yuzde(p) : "en yüksek olasılıkla"} ile seçti${ikinci ? `; ikinci sırada “${byId[ikinci.id].ad || tarif(byId[ikinci.id]).split(";")[0]}” ${yuzde(olas[ikinci.id])}` : ""}.`);
    } else if (kaynak === "tek") gerekce.push("Bu istek için uygun tek parça buydu.");
    else gerekce.push(`Jev'e ulaşılamadı; ${YONLER[d.yon].ad} yönünün tercihlerine göre en yüksek puanlı parça seçildi.`);
    b.id = secilen;
    b.secim = {
      kaynak,
      olasilik: olas ? olas[secilen] : null,
      adaylar: sira.map((a) => ({ id: a.id, olasilik: olas ? olas[a.id] : null })),
      digerUygun: tum.filter((a) => !keys.includes(a.id)).map((a) => a.id),
      elenen: elenen.slice(0, 120),
      gerekce,
      tarif: tarif(c),
    };
    const is = [...islemler].reverse().find((i) => i.blok === b.anahtar && (i.sonuc === "eklendi" || i.sonuc === "degisti" || i.sonuc === "veri"));
    if (is) is.secim = { id: secilen, ad: c.ad || tarif(c).split(";")[0], kutuphane: c.kutuphane, kaynak, olasilik: b.secim.olasilik, gerekce };
  }
  return { durum: d, islemler };
}

function elenmeOzeti(elenen) {
  const say = new Map();
  for (const e of elenen) say.set(e.neden, (say.get(e.neden) || 0) + 1);
  const en = [...say.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
  return en.length ? ` (${en.map(([n, s]) => `${s} tanesi: ${n}`).join("; ")})` : "";
}
function ornekNotu(tur, ornekler) {
  if (tur === "yorumlar") return "Yorumlar yer tutucu: gerçek müşteri yorumlarını izinleriyle yaz.";
  const ne = ornekler.map((o) => ({ baslik: "başlık", metin: "yazı", liste: "öğeler", veriler: "veriler" }[o] || o));
  return `Örnek ${ne.join(", ")} kondu; kendi bilgini yazınca örnek işareti kalkar.`;
}
/** Bloğun sayfadaki gerçek yeri: "en başa" ya da "<önceki blok> bloğunun altına" */
export function yerTarifi(bloklar, anahtar) {
  const i = bloklar.findIndex((b) => b.anahtar === anahtar);
  if (i <= 0) return "sayfanın en başına";
  return `${blokTarifi(bloklar[i - 1])} bloğunun altına`;
}
export function konumTarifi(k, bloklar) {
  if (!k) return "";
  if (k.deger === "bas") return "sayfanın başına";
  if (k.deger === "son") return "sayfanın sonuna";
  const [yon, a] = k.deger.split(":");
  const b = bloklar.find((x) => x.anahtar === a);
  return b ? `${blokTarifi(b)} bloğunun ${yon === "once" ? "üstüne" : "altına"}` : "sayfanın sonuna";
}

// ---------------------------------------------------------------- elle seçim ve sayfa
/** Kullanıcı havuzdan bir parçayı kendisi seçti (uygunsa) */
export function elleSec(d0, anahtar, id) {
  const d = kopya(d0);
  const b = d.bloklar.find((x) => x.anahtar === anahtar);
  const c = byId[id];
  if (!b || !c || c.bolum !== b.bolum) return { durum: d0, hata: "Bu parça bu bloğa konamaz." };
  const { content, s } = blokBaglami(d, b);
  const u = uygun(c, b.bolum, content, s);
  if (u !== true) return { durum: d0, hata: `Bu parça bu içeriğe uymuyor: ${u}.` };
  b.id = id;
  b.secim = { ...(b.secim || {}), kaynak: "sen", olasilik: b.secim?.adaylar?.find((x) => x.id === id)?.olasilik ?? null, tarif: tarif(c), gerekce: ["Bu parçayı havuzdan sen seçtin.", ...(b.secim?.gerekce || []).filter((g) => !/^Jev|^Bu parçayı/.test(g))] };
  return { durum: d };
}

/** buildPage için: doğrulanmış ortak içerik + bloklar (zemin ve desenle) */
export function tuvalSayfasi(d) {
  const content = validateContent(ortakIcerik(d));
  const y = YONLER[d.yon];
  const cagri = d.bloklar.find((b) => b.bolum === "cagri");
  const desen = d.desen === undefined ? yonDesenleri(d.yon)[0] || null : d.desen;
  const desenli = d.bloklar.some((b) => DESENLI.includes(b.bolum));
  let sayac = 0;
  let onceki = "a";
  const gorunen = d.bloklar.filter((b) => b.id && byId[b.id]);
  const ilkIcerik = gorunen.find((b) => b.bolum !== "ust" && b.bolum !== "alt")?.anahtar;
  const bloklar = gorunen.map((b) => {
    let zemin;
    const c = byId[b.id];
    if (b.bolum === "ust" || b.bolum === "giris") zemin = "a";
    else if (b.bolum === "alt") zemin = ZEMIN_ALT[d.yon] === "koyu" && (onceki === "koyu" || onceki === "marka") ? "b" : ZEMIN_ALT[d.yon];
    else if (["ayirici", "duyuru", "butonlar"].includes(b.bolum)) zemin = onceki; // küçük bloklar komşusunun zemininde durur
    else {
      zemin = y.ritim[sayac++ % y.ritim.length];
      if (b.bolum === "cagri" && (y.ritim.includes("marka") || y.ritim.includes("koyu"))) zemin = y.ritim.includes("marka") ? "marka" : "koyu";
      if (c?.oz?.koyu) zemin = "a";
      if ((zemin === "koyu" || zemin === "marka") && (onceki === "koyu" || onceki === "marka")) zemin = "a";
      if (b.bolum === "grafik" && (zemin === "koyu" || zemin === "marka")) zemin = "b";
    }
    onceki = zemin;
    // düğme adresleri: "#" olanlar çağrı bloğuna gider
    let icerik = b.icerik ? kopya(b.icerik) : undefined;
    if (icerik && cagri && b.bolum !== "cagri") for (const k of ["birincil", "ikincil", "baglanti"]) if (icerik[k]?.adres === "#") icerik[k].adres = `#${cagri.anahtar}`;
    // desen giriş, başlık ve çağrı bloklarına; bunlar yoksa ilk içerik bloğuna basılır
    const desenVar = desen && !c?.oz?.arkaGorsel && (desenli ? DESENLI.includes(b.bolum) : b.anahtar === ilkIcerik);
    return { anahtar: b.anahtar, bolum: b.bolum, id: b.id, icerik, zemin, desen: desenVar ? desen : undefined };
  });
  return { content, sayfa: { yon: d.yon, bloklar } };
}

/** Sunucuya gelen durumu temizler: bilinmeyen alanlar atılır, her bloğun içeriği yeniden doğrulanır */
export function durumDogrula(raw) {
  const d = yeniDurum({ marka: typeof raw?.marka === "string" ? raw.marka.trim() : "Sitem", is: typeof raw?.is === "string" ? raw.is.trim() : "" });
  if (typeof raw?.sektor === "string" && SEKTOR[raw.sektor]) d.sektor = raw.sektor;
  if (YONLER[raw?.yon]) d.yon = raw.yon;
  d.desen = raw?.desen === null ? null : DESENLER[raw?.desen] ? raw.desen : undefined;
  d.sayac = Number.isInteger(raw?.sayac) && raw.sayac >= 0 && raw.sayac < 100000 ? raw.sayac : 0;
  const goruldu = new Set();
  for (const b of Array.isArray(raw?.bloklar) ? raw.bloklar.slice(0, 30) : []) {
    if (!b || !/^b\d{1,5}$/.test(b.anahtar) || goruldu.has(b.anahtar) || !BLOK_TURLERI.includes(b.bolum)) continue;
    let icerik = null;
    try { icerik = blokIcerikDogrula(d, b.bolum, b.icerik); } catch { if (b.bolum !== "ust" && b.bolum !== "alt") continue; }
    const id = byId[b.id]?.bolum === b.bolum ? b.id : null;
    const ornekler = Array.isArray(b.ornekler) ? b.ornekler.filter((o) => typeof o === "string" && o.length < 20).slice(0, 8) : [];
    goruldu.add(b.anahtar);
    d.bloklar.push({ anahtar: b.anahtar, bolum: b.bolum, id, icerik, ornekler });
    const n = Number(b.anahtar.slice(1));
    if (n > d.sayac) d.sayac = n;
  }
  d.sonEklenen = goruldu.has(raw?.sonEklenen) ? raw.sonEklenen : null;
  return d;
}
export { YON_ADLARI };
