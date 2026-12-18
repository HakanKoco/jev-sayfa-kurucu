// Tuval: kullanıcının serbest yazdığı niyeti ("girişin altına bir grafik ekle: Ocak 120, Şubat 150") anlamlı işlemlere
// çevirir. Önce sabit kurallar çalışır: kelimeler eylemi, bloğun türünü, yerini ve hedefini; tırnak içindeki yazılar
// metni; sayılar grafik verisini verir. Kuralların bulamadığını Jev sabit seçenekler arasından seçer
// ("kelimeler önce, Jev belirsizlikte"). Model metin yazmaz. Aynı yazı aynı sayfada hep aynı işleme dönüşür.
import { YONLER, YON_ADLARI } from "./yonler.js";
import { DESENLER } from "./desenler.js";
import { veriAyristir } from "./veri.js";

export const TURLER = {
  ust: { ad: "Üst menü", tarif: "Üst menü: logo, menü bağlantıları ve isteğe bağlı bir düğme", kok: "menü|navigasyon|navbar|üst bar|üst kısım|header|logo" },
  giris: { ad: "Giriş", tarif: "Giriş (hero): sayfanın en üstündeki büyük başlık, açıklama ve düğmeler", kok: "giriş|hero|karşılama|kapak|açılış|ana başlı[kğ]" },
  baslikBlok: { ad: "Başlık bloğu", tarif: "Başlık bloğu: sayfa arasında bir başlık, kısa açıklama ve düğme", kok: "başlı[kğ]|slogan|manşet" },
  ozellikler: { ad: "Özellikler", tarif: "Özellikler: işin sunduğu birkaç şeyi kısa başlık ve açıklamayla tanıtan liste", kok: "özelli[kğ]|hizmetler|avantaj|neden biz" },
  adimlar: { ad: "Adımlar", tarif: "Adımlar: nasıl başlanacağını sırayla anlatan bölüm", kok: "adım|nasıl çalışır|süreç|aşama" },
  rakamlar: { ad: "Rakamlar", tarif: "Rakamlar: büyük sayılarla birkaç istatisti[kğ]", kok: "rakam|sayılarla|istatisti[kğ]|sayaç|metri[kğ]" },
  grafik: { ad: "Grafik", tarif: "Grafik: verileri çizgi, çubuk ya da pasta gibi bir grafikle gösterir", kok: "grafi[kğ]|chart|diyagram|pasta|halka|radar" },
  ilerleme: { ad: "İlerleme çubukları", tarif: "İlerleme çubukları: yüzde dolulukları gösteren yatay çubuklar", kok: "ilerleme|progress|doluluk" },
  zaman: { ad: "Zaman çizelgesi", tarif: "Zaman çizelgesi: tarihli olayları sırayla gösterir (tarihçe)", kok: "zaman çizelge|zaman tüneli|tarihçe|kronoloji|timeline|kilometre taş" },
  galeri: { ad: "Galeri", tarif: "Galeri: fotoğraf ızgarası", kok: "galeri|fotoğraflar|resimler|görseller" },
  yorumlar: { ad: "Yorumlar", tarif: "Yorumlar: müşteri görüşleri", kok: "yorum|referans|müşteri görüş|testimonial" },
  ekip: { ad: "Ekip", tarif: "Ekip: kişilerin adı, görevi ve fotoğrafı", kok: "eki[pb]|takım|kadro|çalışanlar" },
  fiyatlar: { ad: "Fiyatlar", tarif: "Fiyatlar: paketleri ve fiyatlarını karşılaştırır", kok: "fiyat|paket|ücret|abonelik|tarife" },
  sss: { ad: "Sık sorulanlar", tarif: "Sık sorulanlar: soru ve cevaplar", kok: "sss|sık sorulan|merak edilen" },
  duyuru: { ad: "Duyuru şeridi", tarif: "Duyuru şeridi: kısa bir duyuru ve bağlantı içeren ince şerit", kok: "duyuru|banner|şerit" },
  butonlar: { ad: "Düğmeler", tarif: "Düğmeler: bir ya da iki bağlantı düğmesi", kok: "buton|düğme|button" },
  ayirici: { ad: "Ayırıcı", tarif: "Ayırıcı: bölümleri ayıran çizgi", kok: "ayırıcı|ayraç|bölücü|ayırma çizgi|divider" },
  cagri: { ad: "Çağrı", tarif: "Çağrı: ziyaretçiyi harekete geçiren kutu (iletişime geç, randevu al)", kok: "çağrı|harekete geç|iletişim kutusu|cta" },
  alt: { ad: "Alt bilgi", tarif: "Alt bilgi: sayfanın en altındaki telif, bağlantılar ve iletişim", kok: "alt bilgi|footer|sayfa sonu" },
  desen: { ad: "Desen", tarif: "Desen: bölüm zeminlerine basılan hafif doku", kok: "desen|doku|pattern" },
};
export const TUR_ADLARI = Object.keys(TURLER);
/** Sayfada blok olarak duran türler (desen sayfanın ayarıdır) */
export const BLOK_TURLERI = TUR_ADLARI.filter((t) => t !== "desen");

export const EYLEMLER = {
  ekle: "Sayfaya yeni bir blok ekle",
  sil: "Sayfadaki bir bloğu kaldır",
  degistir: "Sayfadaki bir bloğun görünüşünü değiştir: başka bir parça ya da başka bir grafik türü dene",
  tasi: "Sayfadaki bir bloğun yerini değiştir",
  metin: "Bir bloğun yazısını tırnak içinde verilen metinle değiştir",
  veri: "Grafiğin ya da ilerleme çubuklarının sayılarını değiştir",
  yon: "Sayfanın tasarım yönünü (genel havasını) değiştir",
};
const EYLEM_ANAHTAR = [
  ["sil", "sil|kaldır|çıkar|istemiyorum|olmasın|gerek yok"],
  ["tasi", "taşı|kaydır|yukarı al|aşağı al|yerini değiştir"],
  ["veri", "veri(?:si|leri|lerini|yi)?\\s*(?::|olarak|şöyle|şu)|değerleri|sayıları"],
  ["degistir", "değiştir|başka|farklı|yerine|dene|çevir|dönüştür"],
  ["ekle", "ekle|koy(?!u)|yerleştir|getir|oluştur"],
];
// zayıf fiiller: sayfada o türden blok varsa ve yalnızca biçim (grafik türü, stil) söylendiyse "değiştir", yoksa "ekle"
const ZAYIF = "istiyorum|istiyoruz|lazım|olsun|yap|gelsin";
export const GRAFIK_TURLERI = {
  otomatik: { ad: "Veriye göre", kok: "" },
  pie: { ad: "Pasta", kok: "pasta", m: (g) => g.tur === "pie" },
  doughnut: { ad: "Halka", kok: "halka|simit|donut", m: (g) => g.tur === "doughnut" },
  polarArea: { ad: "Kutup alanı", kok: "kutup", m: (g) => g.tur === "polarArea" },
  alan: { ad: "Dolgulu alan", kok: "alan grafi|dolgulu", m: (g) => g.tur === "line" && g.secenek?.alan },
  line: { ad: "Çizgi", kok: "çizgi", m: (g) => g.tur === "line" },
  sparkline: { ad: "Kıvılcım çizgisi", kok: "kıvılcım|mini grafi", m: (g) => g.tur === "sparkline" },
  yatay: { ad: "Yatay çubuk", kok: "yatay", m: (g) => g.tur === "bar" && g.secenek?.yatay },
  yigin: { ad: "Yığılmış çubuk", kok: "yığ", m: (g) => g.tur === "bar" && g.secenek?.yigin },
  combo: { ad: "Çubuk ve hedef", kok: "hedef çizgi|hedefli", m: (g) => g.tur === "combo" },
  radar: { ad: "Radar", kok: "radar|örümcek", m: (g) => g.tur === "radar" },
  bar: { ad: "Çubuk", kok: "çubuk|sütun(?:lu)? grafi|bar grafi", m: (g) => g.tur === "bar" && !g.secenek?.yatay },
};
const YON_ANAHTAR = {
  editoryal: "editoryal|dergi gibi|gazete gibi", zanaat: "zanaat|sıcak|el yapımı|samimi", teknik: "teknik|keskin|teknolojik",
  oyunbaz: "oyunbaz|eğlenceli|neşeli|çocuksu", sakin: "sakin|zarif|dingin|lüks", afis: "afiş|cesur|iddialı|çarpıcı",
  dogal: "doğal|yumuşak|organik", kurumsal: "kurumsal|güven veren|ciddi|resmi",
};
const STIL_ANAHTAR = [
  ["hiza", "orta", "ortala|ortada|ortalanmış"], ["hiza", "sol", "sola yaslı|sola hizalı|solda"],
  ["koyu", true, "koyu|karanlık|siyah zemin"], ["koyu", false, "açık zemin|beyaz zemin"],
  ["gorsel", true, "fotoğraflı|görselli|resimli"], ["gorsel", false, "fotoğrafsız|görselsiz|resimsiz"],
  ["kart", true, "kartlı|kart içinde"], ["kart", false, "kartsız"],
  ["neo", true, "neobrutal|brutal|kalın çerçeve"], ["buyuk", true, "büyük başlık|kocaman|dev başlık"],
  ["yerlesim", "yan", "başlık yanında|yan yana|yanında"], ["yerlesim", "ust", "başlık üstünde|başlığın altında"],
];

const L = "\\p{L}";
const re = (kok, bayrak = "iu") => new RegExp(`(?<![${L}])(?:${kok})[${L}]*`, bayrak);
const kucuk = (s) => s.toLocaleLowerCase("tr");
const TIRNAK = /["“”«»]([^"“”«»]{1,200})["“”«»]/g;

/** Bloğun kısa tarifi (Jev'e ve arayüze): "Grafik: “Aylık satış”" */
export function blokTarifi(b) {
  const bas = b.icerik?.baslik || b.icerik?.metin || b.icerik?.birincil?.etiket || "";
  return `${TURLER[b.bolum]?.ad || b.bolum}${bas ? `: “${String(bas).slice(0, 50)}”` : ""}`;
}

/** Yazıda geçen bir blok türüne en uygun sayfadaki blok (aynı türden birkaç varsa sonuncusu; "ilk" denmişse ilki) */
function blokBul(bloklar, tur, metin) {
  const ayni = bloklar.filter((b) => b.bolum === tur);
  if (!ayni.length) return null;
  if (/(?<![\p{L}])(ilk|birinci)(?![\p{L}])/iu.test(metin)) return ayni[0];
  if (/(?<![\p{L}])ikinci(?![\p{L}])/iu.test(metin) && ayni[1]) return ayni[1];
  return ayni[ayni.length - 1];
}
/** Metindeki ilk blok türü (en erken geçen); konum ifadesi önceden çıkarılmış olmalı */
function turlerSirali(metin) {
  const bulunan = [];
  for (const t of TUR_ADLARI) {
    const r = new RegExp(re(TURLER[t].kok).source, "giu");
    for (const m of metin.matchAll(r)) bulunan.push({ tur: t, i: m.index, kelime: m[0] });
  }
  // "ana başlık" hem giriş hem başlık bloğunu yakalar: aynı yerde başlayan daha uzun eşleşme kazanır
  bulunan.sort((a, b) => a.i - b.i || b.kelime.length - a.kelime.length);
  const sonuc = [];
  for (const x of bulunan) if (!sonuc.some((y) => x.i < y.i + y.kelime.length && y.i < x.i + x.kelime.length)) sonuc.push(x);
  // grafik türü adları (pasta, çizgi…) tek başına "grafik" demektir; "çizgi" ayırıcı da olabilir: grafik kelimesi yoksa ayırıcı
  return sonuc;
}

/**
 * Bir cümleyi kurallarla çözer.
 * @param {string} ham  tek bir komut
 * @param {object[]} bloklar  sayfadaki bloklar [{ anahtar, bolum, icerik }]
 * @param {string|null} sonEklenen  son eklenen bloğun anahtarı ("bunu", "onu" için)
 */
export function kuralCoz(ham, bloklar, sonEklenen = null) {
  const metin = kucuk(ham);
  const metinler = [...ham.matchAll(TIRNAK)].map((m) => m[1].trim()).filter(Boolean);
  const tirnaksiz = metin.replace(TIRNAK, " ");
  const [onKisim, ...veriKisimlari] = tirnaksiz.split(":");
  const veriMetni = veriKisimlari.join(":");
  const k = { ham, metinler, eylem: null, tur: null, konum: null, hedef: null, grafikTuru: null, yon: null, desen: undefined, stil: [], veri: null, alan: null, baska: false };

  // 1. konum: "girişin altına", "grafikten sonra", "en üste"
  let kalan = onKisim;
  const turKok = TUR_ADLARI.filter((t) => t !== "desen").map((t) => TURLER[t].kok).join("|");
  const ref = new RegExp(`(?<![${L}])((?:${turKok})[${L}]*)\\s+(?:hemen\\s+)?(altına|altında|sonrasına|ardına|arkasına|sonra|üstüne|üzerine|önüne|öncesine|önce)(?![${L}])`, "iu");
  const mRef = kalan.match(ref);
  if (mRef) {
    const t = turlerSirali(mRef[1])[0]?.tur;
    const b = t ? blokBul(bloklar, t, kalan) : null;
    const once = /üstüne|üzerine|önüne|öncesine|önce/.test(mRef[2]);
    if (b) k.konum = { deger: `${once ? "once" : "sonra"}:${b.anahtar}`, kanit: mRef[0] };
    else k.konum = { deger: once ? "bas" : "son", kanit: mRef[0], not: `Sayfada ${TURLER[t]?.ad?.toLocaleLowerCase("tr") || "o blok"} yok; ${once ? "başa" : "sona"} kondu.` };
    kalan = kalan.replace(mRef[0], " ");
  } else {
    const bas = kalan.match(re("en üst|en başa|en yukarı|sayfanın başına|başa|yukarıya|tepeye"));
    const son = kalan.match(re("en alt|en sona|en aşağı|sayfanın sonuna|sona|aşağıya"));
    if (bas) { k.konum = { deger: "bas", kanit: bas[0] }; kalan = kalan.replace(bas[0], " "); }
    else if (son) { k.konum = { deger: "son", kanit: son[0] }; kalan = kalan.replace(son[0], " "); }
  }

  // 2. grafik türü ve stil
  for (const [id, g] of Object.entries(GRAFIK_TURLERI)) {
    if (!g.kok) continue;
    const m = kalan.match(re(g.kok));
    if (m) { k.grafikTuru = { deger: id, kanit: m[0] }; break; }
  }
  if (/javascript'?siz|js'?siz|sade grafi/i.test(kalan)) k.grafikTuru = { deger: "chartscss", kanit: "JavaScript'siz" };
  for (const [alan, deger, kok] of STIL_ANAHTAR) {
    const m = kalan.match(re(kok));
    if (m && !k.stil.some((s) => s.alan === alan)) k.stil.push({ alan, deger, kelime: m[0] });
  }
  const sutun = kalan.match(/([2-4]|iki|üç|dört)\s*sütun/u);
  if (sutun) k.stil.push({ alan: "sutun", deger: { iki: 2, üç: 3, dört: 4 }[sutun[1]] || Number(sutun[1]), kelime: sutun[0] });
  k.baska = /(?<![\p{L}])(başka|farklı|diğer)/iu.test(kalan);

  // 3. tür ve hedef
  const turler = turlerSirali(kalan);
  const ilk = turler[0];
  if (ilk) k.tur = { deger: ilk.tur, kanit: ilk.kelime };
  else if (k.grafikTuru && k.grafikTuru.deger !== "otomatik") k.tur = { deger: "grafik", kanit: k.grafikTuru.kanit };
  // "bunu", "onu", "sonuncuyu": son eklenen blok
  const bunu = kalan.match(/(?<![\p{L}])(bunu|onu|bunun|onun|sonuncuyu|son ekleneni)(?![\p{L}])/iu);

  // 4. eylem
  for (const [e, kok] of EYLEM_ANAHTAR) {
    const m = kalan.match(re(kok));
    if (m) { k.eylem = { deger: e, kanit: m[0].trim() }; break; }
  }
  // tırnaklı metin + "yap/olsun/yaz" + sayfada o tür varsa: yazı değiştirme
  const yaziKelime = kalan.match(re("başlı[kğ]|açıklama|metin|yazı|alt yazı|düğme yazısı|etiket"));
  if (metinler.length && (k.eylem?.deger === "ekle" || k.eylem?.deger === "degistir" || !k.eylem) && /(?<![\p{L}])(yap|olsun|yaz|değiştir)/iu.test(kalan)) {
    const hedefTur = turler.find((x) => !/başlı/.test(x.kelime) && bloklar.some((b) => b.bolum === x.tur))?.tur;
    const hedefBlok = hedefTur ? blokBul(bloklar, hedefTur, kalan) : bunu && sonEklenen ? bloklar.find((b) => b.anahtar === sonEklenen) : null;
    if (yaziKelime && (hedefBlok || bloklar.length) && !/(?<![\p{L}])(ekle|koy)/iu.test(kalan)) {
      k.eylem = { deger: "metin", kanit: yaziKelime[0] };
      k.alan = /açıklama|metin|alt yazı/.test(yaziKelime[0]) ? "metin" : /düğme|etiket/.test(yaziKelime[0]) ? "etiket" : "baslik";
      // türü söylenmemiş "başlığı …" sayfanın ana başlığıdır: giriş, yoksa başlık bloğu, yoksa yazısı olan son blok
      const b = hedefBlok || bloklar.find((x) => x.bolum === "giris") || bloklar.find((x) => x.bolum === "baslikBlok") || [...bloklar].reverse().find((x) => x.icerik?.baslik != null || x.icerik?.metin != null);
      if (b) k.hedef = { deger: b.anahtar, kanit: hedefBlok ? (bunu ? bunu[0] : turler.find((x) => x.tur === b.bolum)?.kelime) : b.bolum === "giris" ? "ana başlık" : "son yazılı blok" };
      // "başlık" burada tür değil, alan
      if (k.tur?.deger === "baslikBlok" && b?.bolum !== "baslikBlok") k.tur = { deger: b.bolum, kanit: k.tur.kanit };
    }
  }
  // "çizgi" grafik kelimesi olmadan ve yeni bir şey eklenirken ayırıcıdır ("araya bir çizgi koy"); "grafiği çizgi yap" grafiktir
  if (k.grafikTuru?.deger === "line" && !/grafi/.test(kalan) && (!k.tur || k.tur.deger === "grafik") && (k.eylem?.deger === "ekle" || !bloklar.some((b) => b.bolum === "grafik"))) {
    k.tur = { deger: "ayirici", kanit: k.grafikTuru.kanit };
    k.grafikTuru = null;
  }
  // yön: tür yoksa ve bir yön adı geçiyorsa
  for (const y of YON_ADLARI) {
    const m = kalan.match(re(YON_ANAHTAR[y]));
    if (m) { k.yon = { deger: y, kanit: m[0] }; break; }
  }
  if (k.yon && (!k.tur || /tasarım|tarz|stil|hava|görünüm|yön/.test(kalan)) && k.eylem?.deger !== "metin") {
    k.eylem = { deger: "yon", kanit: k.yon.kanit };
    k.tur = null;
  }
  // desen: ad ya da "desen olmasın"
  if (k.tur?.deger === "desen") {
    const ad = Object.keys(DESENLER).find((d) => kalan.includes(kucuk(DESENLER[d].ad).split(" ")[0].slice(0, 5)));
    k.desen = k.eylem?.deger === "sil" ? null : ad || undefined;
  }
  // veri: iki nokta üst üsteden sonrası, yoksa tür kelimesinden sonraki sayılar
  const veriKaynagi = veriMetni || (k.tur?.deger === "grafik" || k.tur?.deger === "ilerleme" || /veri/.test(kalan) ? kalan : "");
  if (veriKaynagi && /\d/.test(veriKaynagi)) {
    const v = veriAyristir(veriKaynagi);
    if (v.veriler.length >= 2) k.veri = v;
  }
  // hedef (sil, taşı, değiştir, veri): sayfadaki o türden blok
  if (!k.hedef && k.eylem && ["sil", "tasi", "degistir", "veri"].includes(k.eylem.deger)) {
    const t = k.tur?.deger || (k.eylem.deger === "veri" ? "grafik" : null);
    const b = t && t !== "desen" ? blokBul(bloklar, t, kalan) : null;
    if (b) k.hedef = { deger: b.anahtar, kanit: turler.find((x) => x.tur === b.bolum)?.kelime || t };
    else if (bunu && sonEklenen) k.hedef = { deger: sonEklenen, kanit: bunu[0] };
  }
  // "grafiği en üste al": yer söylenmiş ve "al" denmişse taşı
  if (!k.eylem && k.konum && k.tur && /(?<![\p{L}])al(?![\p{L}])/iu.test(kalan) && bloklar.some((b) => b.bolum === k.tur.deger)) {
    k.eylem = { deger: "tasi", kanit: "al" };
    const b = blokBul(bloklar, k.tur.deger, kalan);
    if (b) k.hedef = { deger: b.anahtar, kanit: k.tur.kanit };
  }
  // varsayılan eylem: tür varsa ekle; sayfada o türden blok varken yalnızca grafik türü ya da stil söylendiyse değiştir
  if (!k.eylem && k.tur) {
    const zayif = kalan.match(re(ZAYIF));
    const var_ = bloklar.some((b) => b.bolum === k.tur.deger);
    const yalnizBicim = var_ && (k.grafikTuru || k.stil.length || k.baska) && !/(?<![\p{L}])(bir|yeni)(?![\p{L}])/iu.test(kalan);
    k.eylem = yalnizBicim ? { deger: "degistir", kanit: zayif?.[0] || k.grafikTuru?.kanit || k.stil[0]?.kelime || "başka" } : { deger: "ekle", kanit: zayif?.[0] || null };
    if (yalnizBicim) { const b = blokBul(bloklar, k.tur.deger, kalan); if (b) k.hedef = { deger: b.anahtar, kanit: k.tur.kanit }; }
  }
  if (k.eylem && !k.eylem.kanit) k.eylem = null; // fiil yoksa eylemi Jev seçer (cevap yoksa "ekle")
  // "grafiğin verisi: …": sayfada grafik varsa ve yeni bir şey eklenmiyorsa veri güncellemesi
  const veriTuru = k.tur?.deger === "ilerleme" ? "ilerleme" : "grafik";
  if (k.veri && (!k.eylem || k.eylem.deger === "ekle") && !/(?<![\p{L}])(ekle|koy|yeni|bir)(?![\p{L}])/iu.test(kalan) && bloklar.some((b) => b.bolum === veriTuru)) {
    k.eylem = { deger: "veri", kanit: onKisim.match(re("veri|değer|sayı"))?.[0] || "sayılar" };
  }
  if (k.eylem?.deger === "veri" && !k.hedef) {
    const b = blokBul(bloklar, veriTuru, kalan);
    if (b) k.hedef = { deger: b.anahtar, kanit: k.tur?.kanit || "grafik" };
  }
  if (k.eylem?.deger === "ekle" && !k.konum) k.konum = null; // Jev'e sorulur; cevap yoksa sona
  return k;
}

/**
 * Yazıyı komutlara böler: satırlar, cümle sonları ve "sonra"; bir cümlede birden çok tür "ve" ya da virgülle
 * sayılmışsa ("bir menü, bir giriş ve bir grafik ekle") her biri ayrı komut olur. İki noktadan sonrası (veri) bölünmez.
 */
export function komutlaraBol(metin) {
  const cumleler = String(metin || "").split(/\n+|(?<=[.!?])\s+(?=\p{Lu}|[a-zçğıöşü])|\s+(?:sonra|ardından|daha sonra)\s+/u)
    .map((s) => s.trim().replace(/^(?:sonra|ardından|daha sonra|ve)\s+/iu, "").replace(/[.!?]+$/, "")).filter(Boolean);
  const out = [];
  for (const c of cumleler) {
    const [on, ...arka] = c.split(":");
    const tirnaksiz = kucuk(on).replace(TIRNAK, " ");
    const turler = turlerSirali(tirnaksiz).filter((x) => x.tur !== "desen");
    const parcalar = on.split(/,\s*|\s+ve\s+/u);
    const turluParca = parcalar.filter((p) => turlerSirali(kucuk(p)).length).length;
    if (new Set(turler.map((x) => x.tur)).size > 1 && turluParca > 1 && !arka.length) {
      // fiil son parçadadır: "bir menü, bir giriş ve bir grafik ekle" → her parçaya fiil eklenir
      const fiil = kucuk(parcalar[parcalar.length - 1]).match(re(EYLEM_ANAHTAR.map(([, k]) => k).join("|")))?.[0] || "";
      let oncekiVar = false;
      for (const p of parcalar) {
        const t = turlerSirali(kucuk(p)).length;
        if (!t) continue;
        out.push({ ham: fiil && !kucuk(p).includes(fiil) ? `${p.trim()} ${fiil}` : p.trim(), zincir: oncekiVar });
        oncekiVar = true;
      }
    } else out.push({ ham: c, zincir: false });
  }
  return out.slice(0, 8);
}

// ---------------------------------------------------------------- Jev soruları (1. istek: anlama)
/** Konum seçenekleri: başa, sona ve sayfadaki her bloğun altı */
export function konumSecenekleri(bloklar) {
  return {
    son: "Sayfanın en sonuna (yer söylenmemişse bu)",
    bas: "Sayfanın en başına",
    ...Object.fromEntries(bloklar.map((b) => [`sonra:${b.anahtar}`, `${blokTarifi(b)} bloğunun hemen altına`])),
  };
}
export function anlamaSorulari(komutlar, bloklar) {
  const q = {};
  komutlar.forEach((k, i) => {
    const bas = `Kullanıcı bir web sayfası tuvaline şunu yazdı: "${k.ham}". `;
    if (!k.eylem) q[`eylem_${i}`] = { type: "choice", instructions: `${bas}Kullanıcı ne yapmak istiyor?`, criteria: { ...EYLEMLER } };
    const tursuz = !k.tur && !(k.eylem && ["yon", "metin"].includes(k.eylem.deger));
    if (tursuz) q[`tur_${i}`] = { type: "choice", instructions: `${bas}Hangi blok türünden söz ediyor? Doğrudan söylemiyorsa amacına en uygun bloğu seç.`, criteria: Object.fromEntries(TUR_ADLARI.map((t) => [t, TURLER[t].tarif])) };
    // yer yazıdan okunur; yer söylenmemişse sayfanın sonu. Kuralların çözemediği bir yer ifadesi varsa ("araya",
    // "yanına") Jev seçer.
    const yerIfadesi = /(?<![\p{L}])(alt[ıi]na|üst[üu]ne|arasına|araya|önüne|yanına|başına|sonuna|yukarı|aşağı|ortasına|altında|üstünde)/iu.test(k.ham);
    if (bloklar.length && !k.konum && yerIfadesi && (!k.eylem || k.eylem.deger === "ekle" || k.eylem.deger === "tasi"))
      q[`konum_${i}`] = { type: "choice", instructions: `${bas}Yeni blok sayfanın neresine konmalı? Yer söylemiyorsa "Sayfanın en sonuna"yı seç.`, criteria: konumSecenekleri(bloklar) };
    if (bloklar.length && !k.hedef && (!k.eylem || ["sil", "tasi", "degistir", "metin", "veri"].includes(k.eylem.deger)))
      q[`hedef_${i}`] = { type: "choice", instructions: `${bas}Sayfadaki hangi bloktan söz ediyor? Hiçbirinden söz etmiyorsa "yok"u seç.`, criteria: { yok: "Sayfadaki bir bloktan söz etmiyor", ...Object.fromEntries(bloklar.map((b) => [b.anahtar, blokTarifi(b)])) } };
    if (k.eylem?.deger === "yon" && !k.yon) q[`yon_${i}`] = { type: "choice", instructions: `${bas}Sayfa hangi tasarım yönüne geçmeli?`, criteria: Object.fromEntries(YON_ADLARI.map((y) => [y, `${YONLER[y].ad}: ${YONLER[y].kisa}`])) };
  });
  return q;
}

const cevap = (ans, keys) => (ans && ans.type === "choice" && keys.includes(ans.value)
  ? { deger: ans.value, olasilik: ans.probabilities ? Number(ans.probabilities[ans.value]) || null : typeof ans.confidence === "number" ? ans.confidence : null }
  : null);

/**
 * Kural çözümüyle Jev'in cevaplarını birleştirir. Kelimeyle bulunan her şey kesindir (kaynak "kelime");
 * bulunamayanı Jev seçer (kaynak "jev", olasılığıyla); Jev de yoksa varsayılan (kaynak "varsayilan").
 */
export function anlamaBirlestir(komutlar, bloklar, cevaplar = {}) {
  const anahtarlar = new Set(bloklar.map((b) => b.anahtar));
  return komutlar.map((k, i) => {
    const sec = (alan, keys, varsayilan) => {
      if (k[alan]?.deger != null) return { ...k[alan], kaynak: "kelime" };
      const c = cevap(cevaplar[`${alan}_${i}`], keys);
      if (c && !(alan === "hedef" && c.deger === "yok")) return { deger: c.deger, olasilik: c.olasilik, kaynak: "jev" };
      return varsayilan == null ? null : { deger: varsayilan, kaynak: "varsayilan" };
    };
    const eylem = sec("eylem", Object.keys(EYLEMLER), k.tur ? "ekle" : null);
    const tur = sec("tur", TUR_ADLARI, null);
    const konum = sec("konum", Object.keys(konumSecenekleri(bloklar)), "son");
    if (konum && /^(sonra|once):/.test(konum.deger) && !anahtarlar.has(konum.deger.split(":")[1])) konum.deger = "son";
    const hedef = sec("hedef", [...anahtarlar], null);
    const yon = sec("yon", YON_ADLARI, null);
    return { ...k, eylem, tur, konum, hedef, yon };
  });
}
