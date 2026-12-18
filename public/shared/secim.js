// Jev Sayfa Kurucu: seçim mantığı.
// Akış: (1) Jev içeriğe göre bir tasarım yönü seçer; en olası üç yön alınır.
//       (2) Her yön için her bölümde kod, uygun olmayan bileşenleri eler ve yöne en yakın 5 adayı sıralar; Jev birini seçer.
//       (3) Kod sayfa ritmini kurar (aynı düzen arka arkaya gelmez, en fazla bir "ortalanmış kart ızgarası"),
//           bölüm zeminlerini yönün ritmine göre dağıtır ve bir özgünlük puanı hesaplar.
//       (4) Jev eleştirmen olarak üç aday sayfadan birini seçer.
// Model metin yazmaz; her soru kodun hazırladığı sabit seçenekler arasında bir seçimdir.
import { HAVUZ } from "./havuz.js";
import { YONLER, YON_ADLARI } from "./yonler.js";
import { contentStats, presentSections, SECTION_LABEL, EK_BOLUMLER } from "./content.js";
import { EKLER } from "./ekler.js";

export const GRAFIK_ADAY = [
  { id: "grafik_sutun", bolum: "grafik", kutuphane: "Charts.css", kaynak: "Column chart", ad: "Dikey sütunlar" },
  { id: "grafik_cubuk", bolum: "grafik", kutuphane: "Charts.css", kaynak: "Bar chart", ad: "Yatay çubuklar" },
  { id: "grafik_alan", bolum: "grafik", kutuphane: "Charts.css", kaynak: "Area chart", ad: "Alan grafiği" },
];
export const byId = Object.fromEntries([...HAVUZ, ...GRAFIK_ADAY, ...EKLER].map((c) => [c.id, c]));
/** Bir bölümün bütün bileşenleri: grafikte Charts.css ve HyperUI'nin Chart.js kartları, ek bloklarda HyperUI */
export function havuzu(sec) {
  if (sec === "grafik") return [...GRAFIK_ADAY, ...EKLER.filter((c) => c.bolum === "grafik")];
  if (EK_BOLUMLER.includes(sec)) return EKLER.filter((c) => c.bolum === sec);
  return HAVUZ.filter((c) => c.bolum === sec);
}
const LISTELI = ["ozellikler", "adimlar", "rakamlar", "fiyatlar", "sss", "yorumlar", "ekip", "galeri"];
export const MIN_GUVEN = 0.4;

// ---------------------------------------------------------------- bileşenin kısa tarifi (Jev'e ve arayüze)
export function tarif(c) {
  if (c.bolum === "grafik") return `${c.ad}${c.oz?.yerlesim === "yan" ? ", başlık yanında" : c.oz?.yerlesim === "ust" ? ", başlık üstünde" : ""}${c.kutuphane === "Charts.css" ? ", JavaScript'siz sade çizim" : ""}`;
  if (EK_BOLUMLER.includes(c.bolum)) return c.ad;
  const o = c.oz;
  const p = [];
  const boy = o.baslikBoyu >= 6 ? "çok büyük başlık" : o.baslikBoyu === 5 ? "büyük başlık" : "";
  if (c.bolum === "ust") {
    p.push(o.dugme ? "logo, menü ve düğme" : "logo ve menü");
    p.push({ "logo-orta": "menü solda, logo ortada", orta: "menü ortada", sag: "menü sağa yaslı", yan: "menü logonun hemen yanında" }[o.menuYeri] || "");
    p.push({ cizgi: "altında ince çizgi", golge: "hafif gölgeli şerit" }[o.serit] || "");
    if (o.koyu) p.push("koyu zemin");
  } else if (c.bolum === "alt") {
    p.push(o.koyu ? "koyu zeminli alt bilgi" : "açık zeminli alt bilgi");
    p.push({ orta: "her şey ortalanmış", "iki-yan": "iki yana yaslı", sol: "sola yaslı" }[o.yerlesim] || "");
    p.push(o.dizilis === "alt-alta" ? "bağlantılar alt alta" : "bağlantılar yan yana");
    if (o.logo) p.push("logolu");
    if (o.aciklama) p.push("kısa açıklama yeri");
    if (o.cizgi) p.push("üstünde ince çizgi");
  } else {
    p.push(o.hiza === "orta" ? "ortalanmış başlık" : "sola hizalı başlık");
    if (boy) p.push(boy);
    if (o.tamEkran) p.push("ekranı dolduran");
    if (o.bolunmus) p.push("başlık bir yanda, içerik öbür yanda");
    if (o.arkaGorsel) p.push("arka planı kaplayan fotoğraf");
    else if (o.gorsel) p.push("yanında fotoğraf");
    if (LISTELI.includes(c.bolum)) {
      p.push(o.sutun > 1 ? `${o.sutun} sütunlu ızgara` : "alt alta liste");
      p.push(o.kart ? (o.golge ? "öğeler gölgeli kartlarda" : "öğeler kart içinde") : "kartsız, açık öğeler");
      if (o.cizgi && !o.kart) p.push("öğeler ince çizgilerle ayrılmış");
      if (o.numara) p.push("numaralı");
      if (o.oneCikan) p.push("öne çıkan paket ayrı biçimde");
    } else if (o.dugme) p.push(o.dugme > 1 ? "iki düğme" : "tek düğme");
    if (o.genislik === "dar") p.push("dar metin sütunu");
    if (o.koyu) p.push("koyu zemin");
  }
  return p.filter(Boolean).join("; ");
}
export const yerlesimImzasi = (c) => (c.bolum === "grafik" ? "grafik" : `${c.oz.hiza}|${c.oz.kart ? "kart" : "acik"}|${c.oz.sutun > 1 ? "izgara" : "tek"}|${c.oz.bolunmus ? "bol" : "-"}`);
const kartIzgara = (c) => c.oz && c.oz.kart && c.oz.sutun >= 3 && c.oz.hiza === "orta";

// ---------------------------------------------------------------- uygunluk ve puan
const sayiOf = (s, sec) => (s[sec] && s[sec].sayi) || 0;

/** Bileşen bu içerik için kullanılabilir mi? (kesin engeller) → true ya da neden */
export function uygun(c, sec, content, s) {
  if (sec === "grafik") {
    if (c.id === "grafik_sutun" && s.grafik.enUzunEtiket > 14) return "etiketler sütun altına sığmayacak kadar uzun";
    if (c.id === "grafik_alan" && s.grafik.sayi < 3) return "alan grafiği için en az 3 değer gerekiyor";
    if (c.id === "grafik_alan" && !s.grafik.zamanSerisi) return "alan grafiği zaman sırası (ay, yıl, gün, saat) ister";
    const m = c.grafik;
    if (m) {
      // Grafik türünü verinin biçimi belirler: pay dağılımı halka/pasta, zaman sırası çizgi; uymayan tür hiç aday olmaz
      if (m.pay && !s.grafik.payGibi) return "pay grafiği değerlerin bir bütünün payı olmasını ister (toplam 100)";
      if ((m.tur === "line" || m.tur === "sparkline") && !s.grafik.zamanSerisi) return "çizgi grafiği zaman sırası (ay, yıl, gün, saat) ister";
      if (m.tur === "radar" && s.grafik.zamanSerisi) return "radar ölçütleri karşılaştırır, zaman sırası için uygun değil";
      if (m.seri === 2 && !s.grafik.ikiSeri) return "iki seri (karşılaştırma ya da hedef) gerekiyor";
      if (m.pay && s.grafik.sayi > 8) return "8'den fazla dilim okunmaz";
      if (m.tur === "radar" && s.grafik.sayi < 3) return "radar için en az 3 değer gerekiyor";
      if (m.tur === "line" && s.grafik.sayi < 3) return "çizgi için en az 3 değer gerekiyor";
      if (m.tur === "bar" && !m.secenek?.yatay && s.grafik.enUzunEtiket > 14) return "etiketler sütun altına sığmayacak kadar uzun";
    }
    return true;
  }
  if (EK_BOLUMLER.includes(sec)) {
    // "iki düğme" diye tarif edilen parça tek düğmeyle yarım kalır
    if (/iki düğme/.test(c.ad || "") && !content[sec]?.ikincil) return "iki düğme ister; tek düğme var";
    return true;
  }
  const o = c.oz;
  const d = c.destek;
  const gorselVar = sec === "giris" ? Boolean(content.giris.gorsel) : sec === "cagri" ? Boolean(content.cagri?.gorsel) : false;
  if ((sec === "giris" || sec === "cagri") && o.gorsel && !gorselVar) return "fotoğraf gerekiyor";
  if (sec === "giris" && gorselVar && !o.gorsel) return "verilen fotoğrafı gösteremiyor";
  if (!d.gorselsiz && !gorselVar && (sec === "giris" || sec === "cagri")) return "fotoğraf gerekiyor";
  if (LISTELI.includes(sec) && content[sec]?.baslik && o.baslikYuva === false) return "bölüm başlığı için yer yok";
  // Bu bölümlerde ana görsel alanı yok: "yanında fotoğraf" diye tarif edilen bileşen fotoğrafsız kalır, Jev'e de olmayan bir şey anlatılmış olur
  if (o.gorsel && sec !== "giris" && sec !== "cagri") return "bu bölümde fotoğraf alanı yok";
  if (o.gizliGorsel) return "budanacak büyük bir görseli var; yerleşimde boşluk kalır";
  if (LISTELI.includes(sec)) {
    const n = sayiOf(s, sec);
    const min = Math.min(...d.sayilar);
    const max = Math.max(...d.sayilar);
    if (n < Math.max(1, min - 1) || n > max + 2) return `${n} öğe için sınanmadı`;
    if (sec === "ekip" && o.ogeGorsel && !s.ekip.gorsel) return "her kişi için fotoğraf gerekiyor";
    if (o.tekSira && n > 4) return "zaman çizelgesi en fazla 4 öğeyi tek sırada gösterebilir";
  }
  if (sec === "alt" && s.alt.iletisim && !d.gorselli) return "iletişim bilgisi için yer yok";
  return true;
}

/** Yön tercihlerine ve içeriğe uyum puanı (kural; Jev cevap veremezse ve aday sıralamada kullanılır) */
export function puan(c, sec, yonAd, content, s) {
  if (sec === "grafik") {
    const g = s.grafik;
    const m = c.grafik;
    if (!m) { // Charts.css: JavaScript'siz, sade
      if (c.id === "grafik_alan") return g.zamanSerisi ? 2.5 : 0.5;
      if (c.id === "grafik_cubuk") return g.enUzunEtiket > 12 ? 2 : 0.5;
      return 1;
    }
    let p = 1.5;
    if (g.zamanSerisi && (m.tur === "line" || m.tur === "sparkline")) p += 2;
    if (g.payGibi && m.pay) p += 2.5;
    if (!g.payGibi && m.pay) p -= 1.5; // toplamı anlamsız sayılar pasta dilimi olmaz
    if (g.enUzunEtiket > 12 && m.secenek?.yatay) p += 2;
    if (g.ikiSeri && m.seri === 2) p += 2;
    if (m.kpi) p -= 0.5;
    const t = YONLER[yonAd]?.tercih || {};
    if (c.oz?.yerlesim === "yan" && t.bolunmus) p += 0.4;
    return Math.round(p * 100) / 100;
  }
  if (EK_BOLUMLER.includes(sec)) return c.oz?.neo ? (yonAd === "oyunbaz" || yonAd === "afis" ? 1.5 : -1) : 1;
  const t = YONLER[yonAd].tercih;
  const o = c.oz;
  let p = 0;
  p += (t.hiza && t.hiza[o.hiza]) || 0;
  if (t.kart) p += o.kart ? t.kart : -t.kart / 2;
  if (t.koyu && o.koyu) p += t.koyu;
  if (t.bolunmus && o.bolunmus) p += t.bolunmus;
  if (t.gorsel && o.gorsel) p += t.gorsel;
  if (t.ogeGorsel && o.ogeGorsel) p += t.ogeGorsel;
  if (t.ikon && (o.ikon || o.numara)) p += t.ikon;
  if (t.sutun && t.sutun[o.sutun]) p += t.sutun[o.sutun];
  if (t.kutuphane && t.kutuphane[c.kutuphane]) p += t.kutuphane[c.kutuphane];
  if (LISTELI.includes(sec)) {
    const n = sayiOf(s, sec);
    if (c.destek.sayilar.includes(n)) p += 1;
    if (o.sutun > 1 && n % o.sutun !== 0 && !(n < o.sutun)) p -= 1.5; // yarım satır
  }
  if (sec === "giris" && content.giris.gorsel && o.arkaGorsel) p += 0.5;
  if (kartIzgara(c)) p -= 1; // her sitede görülen kart ızgarası
  return Math.round(p * 100) / 100;
}

/** Bir yön için bir bölümün aday kısa listesi: uygunlar puana göre, farklı yerleşimler öne çıkacak şekilde */
export function kisaListe(sec, yonAd, content, s, k = 5) {
  const havuz = havuzu(sec);
  const elenen = [];
  const uygunlar = [];
  for (const c of havuz) {
    const u = uygun(c, sec, content, s);
    if (u === true) uygunlar.push({ c, p: puan(c, sec, yonAd, content, s) });
    else elenen.push({ id: c.id, neden: u });
  }
  uygunlar.sort((a, b) => b.p - a.p || a.c.id.localeCompare(b.c.id));
  // çeşitlilik: önce her yerleşim imzasından en iyisi, sonra kalanlar. Jev'e aynı tarifle iki aday gitmez:
  // aynı cümleler arasında seçim yapılamaz, güven düşer ve seçim kurala kalır.
  const secilen = [];
  const imzalar = new Set();
  const tarifler = new Set();
  const ekle = (x) => { secilen.push(x); tarifler.add(tarif(x.c)); };
  for (const x of uygunlar) if (secilen.length < k && !imzalar.has(yerlesimImzasi(x.c)) && !tarifler.has(tarif(x.c))) { ekle(x); imzalar.add(yerlesimImzasi(x.c)); }
  for (const x of uygunlar) if (secilen.length < k && !secilen.includes(x) && !tarifler.has(tarif(x.c))) ekle(x);
  return { adaylar: secilen.map((x) => ({ id: x.c.id, puan: x.p })), toplam: havuz.length, uygun: uygunlar.length, elenen };
}

// ---------------------------------------------------------------- Jev'e gidecek durum ve sorular
export function buildState(c) {
  const s = contentStats(c);
  return {
    marka: c.marka,
    giris: { baslik: c.giris.baslik, metin: c.giris.metin || undefined, gorsel: c.giris.gorsel ? c.giris.gorsel_aciklama || "fotoğraf var" : undefined },
    ozellikler: c.ozellikler ? c.ozellikler.liste.map((x) => x.baslik) : undefined,
    adimlar: c.adimlar ? c.adimlar.liste.map((x) => x.baslik) : undefined,
    rakamlar: c.rakamlar ? c.rakamlar.liste.map((x) => `${x.deger} ${x.etiket}`) : undefined,
    grafik: c.grafik ? { baslik: c.grafik.baslik, birim: c.grafik.birim || undefined, seriler: c.grafik.seriler?.length ? c.grafik.seriler : undefined, veriler: c.grafik.veriler.map((x) => `${x.etiket}: ${x.deger}${Number.isFinite(x.deger2) ? ` / ${x.deger2}` : ""}`) } : undefined,
    fiyatlar: c.fiyatlar ? c.fiyatlar.liste.map((x) => `${x.ad} ${x.fiyat}${x.donem}`) : undefined,
    sss: c.sss ? c.sss.liste.map((x) => x.soru) : undefined,
    galeri: c.galeri ? c.galeri.liste.map((x) => x.aciklama || "fotoğraf") : undefined,
    yorumlar: c.yorumlar ? c.yorumlar.liste.length : undefined,
    ekip: c.ekip ? c.ekip.liste.map((x) => x.unvan || x.ad) : undefined,
    cagri: c.cagri ? c.cagri.baslik : undefined,
    olculer: s,
  };
}

export function yonSorusu() {
  return {
    yon: {
      type: "choice",
      instructions:
        "Bu sitenin içeriğine, sektörüne ve tonuna en uygun tasarım yönünü seç. Bir tasarım stüdyosu bu işletme için hangi sanat yönünü kurardı? " +
        "Her sitede görülen genel görünüm yerine işin karakterini yansıtan yönü tercih et.",
      criteria: Object.fromEntries(YON_ADLARI.map((k) => [k, `${YONLER[k].kisa} Uygun olduğu işler: ${YONLER[k].olcut}`])),
    },
  };
}

/** Üç yön için bölüm soruları: anahtar s{sayfa}_{bölüm} */
export function bolumSorulari(content, yonler, listeler) {
  const q = {};
  yonler.forEach((yon, i) => {
    const y = YONLER[yon];
    for (const [sec, L] of Object.entries(listeler[i])) {
      if (L.adaylar.length < 2) continue;
      q[`s${i}_${sec}`] = {
        type: "choice",
        instructions:
          `Tasarım yönü: ${y.ad} (${y.kisa}). "${SECTION_LABEL[sec]}" bölümü için bu yöne ve içeriğe en uygun bileşeni seç. ` +
          "Yazı tipi, renk ve köşeler yöne göre ayrıca ayarlanacak; sen yerleşimi seç. Her sitede görülen kalıp düzenlerden kaçın.",
        criteria: Object.fromEntries(L.adaylar.map((a) => [a.id, tarif(byId[a.id])])),
      };
    }
  });
  return q;
}

// ---------------------------------------------------------------- Jev cevaplarını sayfaya çevirme
function cevapOku(ans, keys, min = MIN_GUVEN) {
  if (!ans || ans.type !== "choice" || !keys.includes(ans.value)) return null;
  const guven = typeof ans.confidence === "number" ? ans.confidence : null;
  return { value: ans.value, guven, olasiliklar: ans.probabilities || null, yeterli: guven == null || guven >= min };
}

/** Yön cevabından en olası üç yönü çıkarır; cevap yoksa içerik kelimelerine göre kural */
export function ucYon(ans, content) {
  const r = cevapOku(ans, YON_ADLARI, 0);
  if (r && r.olasiliklar) {
    const sirali = Object.entries(r.olasiliklar).filter(([k]) => YONLER[k]).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const ilk = [r.value, ...sirali.filter((k) => k !== r.value)];
    return { yonler: ilk.slice(0, 3), kaynak: "jev", olasiliklar: r.olasiliklar, guven: r.guven };
  }
  if (r) return { yonler: [r.value, ...kuralYonleri(content).filter((k) => k !== r.value)].slice(0, 3), kaynak: "jev", olasiliklar: null, guven: r.guven };
  return { yonler: kuralYonleri(content).slice(0, 3), kaynak: "kural", olasiliklar: null, guven: null };
}
const ANAHTAR = {
  editoryal: /dergi|yayın|mimar|stüdyo|tasarım|ajans|sanat|kültür|yazar|fotoğraf|danışman/i,
  zanaat: /kahve|kafe|fırın|pastane|restoran|lokanta|seramik|atölye|el yapımı|çiçek|dükkân|butik|zeytin|bal/i,
  teknik: /yazılım|uygulama|saas|api|kod|veri|fatura|bulut|platform|teknoloji|kurs|mühendis|otomasyon/i,
  oyunbaz: /çocuk|oyun|evcil|kedi|köpek|pati|eğlence|parti|etkinlik|şeker|oyuncak/i,
  sakin: /otel|spa|güzellik|mücevher|düğün|moda|şarap|lüks|butik otel|masaj/i,
  afis: /festival|konser|spor|kulüp|maç|gece|kampanya|sokak|burger|salon|dövüş/i,
  dogal: /sağlık|organik|yoga|bahçe|doğa|kamp|bakım|aile|veteriner|bitki|nefes/i,
  kurumsal: /klinik|hukuk|avukat|muhasebe|sigorta|okul|kurum|belediye|diş|hastane|finans/i,
};
export function kuralYonleri(content) {
  const metin = JSON.stringify(content);
  const p = YON_ADLARI.map((k) => [k, (metin.match(new RegExp(ANAHTAR[k], "gi")) || []).length]);
  return p.sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

export const ZEMIN_ALT = { editoryal: "a", zanaat: "b", teknik: "koyu", oyunbaz: "b", sakin: "b", afis: "koyu", dogal: "b", kurumsal: "koyu" };

/** Bir yön için sayfa kurar: Jev'in seçimleri + ritim kuralları + zeminler + özgünlük puanı */
export function sayfaKur(i, yon, content, s, listeler, answers) {
  const picks = {};
  const L = listeler[i];
  for (const [sec, l] of Object.entries(L)) {
    const keys = l.adaylar.map((a) => a.id);
    const base = { adaylar: keys, elenen: l.elenen, toplam: l.toplam, uygun: l.uygun, puanlar: Object.fromEntries(l.adaylar.map((a) => [a.id, a.puan])) };
    if (keys.length === 1) { picks[sec] = { ...base, id: keys[0], kaynak: "tek", guven: null, olasiliklar: null }; continue; }
    const r = cevapOku(answers[`s${i}_${sec}`], keys);
    if (r && r.yeterli) picks[sec] = { ...base, id: r.value, kaynak: "jev", guven: r.guven, olasiliklar: r.olasiliklar };
    else picks[sec] = { ...base, id: keys[0], kaynak: "kural", guven: r ? r.guven : null, olasiliklar: r ? r.olasiliklar : null };
  }
  const notlar = ritimDuzelt(picks, s);
  const zeminler = zeminDagit(yon, picks);
  const ozgunluk = ozgunlukPuani(yon, picks, zeminler);
  return { yon, picks, zeminler, ozgunluk, notlar };
}

/** Aynı yerleşim arka arkaya gelmesin; en fazla bir ortalanmış kart ızgarası olsun. Değişiklikleri not eder. */
export function ritimDuzelt(picks) {
  const order = ["ust", "giris", "ozellikler", "adimlar", "rakamlar", "grafik", "galeri", "yorumlar", "ekip", "fiyatlar", "sss", "cagri", "alt"].filter((x) => picks[x]);
  const notlar = [];
  let kartIzgaraSayisi = 0;
  for (let i = 0; i < order.length; i++) {
    const sec = order[i];
    const p = picks[sec];
    const onceki = i > 0 ? picks[order[i - 1]] : null;
    const cakisma = (id) => (onceki && LISTELI.includes(sec) && byId[onceki.id] && yerlesimImzasi(byId[id]) === yerlesimImzasi(byId[onceki.id])) || (kartIzgara(byId[id] || {}) && kartIzgaraSayisi >= 1);
    if (cakisma(p.id)) {
      const sira = p.olasiliklar ? [...p.adaylar].sort((a, b) => (p.olasiliklar[b] || 0) - (p.olasiliklar[a] || 0)) : p.adaylar;
      const yeni = sira.find((id) => id !== p.id && !cakisma(id));
      if (yeni) {
        notlar.push(`${SECTION_LABEL[sec]}: önceki bölümle aynı düzen ya da ikinci kart ızgarası olacaktı, farklı bir aday kullanıldı`);
        picks[sec] = { ...p, onceki: p.id, id: yeni, kaynak: "ritim" };
      }
    }
    if (kartIzgara(byId[picks[sec].id] || {})) kartIzgaraSayisi++;
  }
  return notlar;
}

export function zeminDagit(yon, picks) {
  const y = YONLER[yon];
  const icerik = ["ozellikler", "adimlar", "rakamlar", "grafik", "galeri", "yorumlar", "ekip", "fiyatlar", "sss", "cagri"].filter((x) => picks[x]);
  const z = { ust: "a", giris: "a", alt: ZEMIN_ALT[yon] };
  let onceki = "a";
  icerik.forEach((sec, i) => {
    let t = y.ritim[i % y.ritim.length];
    if (sec === "cagri" && (y.ritim.includes("marka") || y.ritim.includes("koyu"))) t = y.ritim.includes("marka") ? "marka" : "koyu";
    const comp = byId[picks[sec].id];
    if (comp?.oz?.koyu) t = "a"; // bileşen zaten koyu
    if ((t === "koyu" || t === "marka") && (onceki === "koyu" || onceki === "marka")) t = "a";
    if (sec === "grafik" && (t === "koyu" || t === "marka")) t = "b";
    z[sec] = t;
    onceki = t;
  });
  if ((z.alt === "koyu") && (onceki === "koyu" || onceki === "marka")) z.alt = "b";
  return z;
}

/** Kodla ölçülen özgünlük: her sitede görülen kalıplar puan düşürür. Nedenleri de döner. */
export function ozgunlukPuani(yon, picks, zeminler) {
  let p = 100;
  const nedenler = [];
  const comps = Object.entries(picks).filter(([s]) => s !== "grafik").map(([s, v]) => [s, byId[v.id]]).filter(([, c]) => c && c.oz);
  const icerik = comps.filter(([s]) => !["ust", "alt"].includes(s));
  const orta = icerik.filter(([, c]) => c.oz.hiza === "orta").length;
  if (icerik.length && orta / icerik.length > 0.7) { p -= 12; nedenler.push("bölümlerin çoğu ortalanmış"); }
  const kz = icerik.filter(([, c]) => kartIzgara(c)).length;
  if (kz > 1) { p -= 10 * (kz - 1); nedenler.push(`${kz} ortalanmış kart ızgarası`); }
  const g = picks.giris && byId[picks.giris.id];
  if (g && g.oz.hiza === "orta" && !g.oz.gorsel && !g.oz.bolunmus) { p -= 8; nedenler.push("görselsiz, ortalanmış klasik giriş"); }
  const ikonlu = icerik.filter(([, c]) => c.oz.ikon).length;
  if (ikonlu > 1 && YONLER[yon].ikon !== "kaldir") { p -= 4; nedenler.push("birden çok simgeli ızgara"); }
  const z = Object.values(zeminler);
  if (!z.includes("koyu") && !z.includes("marka") && !z.includes("b")) { p -= 8; nedenler.push("bütün bölümler aynı zeminde"); }
  if (icerik.some(([, c]) => c.oz.bolunmus)) { p += 4; nedenler.push("bölünmüş (asimetrik) yerleşim var"); }
  const libs = new Set(comps.map(([, c]) => c.kutuphane)).size;
  if (libs >= 3) nedenler.push(`${libs} kütüphaneden bileşen, tek tasarım yönüyle birleştirildi`);
  return { puan: Math.max(0, Math.min(100, p)), nedenler };
}

/** Eleştirmen sorusu: üç aday sayfa arasından */
export function elestirmenSorusu(sayfalar) {
  const criteria = {};
  sayfalar.forEach((sf, i) => {
    const y = YONLER[sf.yon];
    const bolumler = Object.entries(sf.picks).filter(([s]) => !["ust", "alt"].includes(s)).map(([s, p]) => `${SECTION_LABEL[s]}: ${tarif(byId[p.id])}`).join(" | ");
    criteria[String.fromCharCode(97 + i)] = `${y.ad}: ${y.kisa} Yazı tipleri ${y.font.baslik} ve ${y.font.govde}. ${bolumler}. Özgünlük ${sf.ozgunluk.puan}/100${sf.ozgunluk.nedenler.length ? ` (${sf.ozgunluk.nedenler.join(", ")})` : ""}.`;
  });
  return {
    elestirmen: {
      type: "choice",
      instructions:
        "Sen deneyimli bir tasarım yönetmenisin. Aşağıdaki aday ana sayfalardan hangisi bu içerik için bir tasarımcının elinden çıkmış gibi durur ve işin karakterine en uygundur? " +
        "Her sitede görülen kalıpları (ortalanmış başlık + üç kartlı ızgara, her bölümün aynı zeminde olması, rastgele simgeler) cezalandır; içerikle uyumlu, tutarlı ve kendine özgü olanı seç.",
      criteria,
    },
  };
}
export function elestirmenOku(ans, sayfalar) {
  const keys = sayfalar.map((_, i) => String.fromCharCode(97 + i));
  const r = cevapOku(ans, keys, 0);
  if (r) return { secim: keys.indexOf(r.value), kaynak: "jev", guven: r.guven, olasiliklar: r.olasiliklar };
  const best = sayfalar.map((s, i) => [i, s.ozgunluk.puan - i * 2]).sort((a, b) => b[1] - a[1])[0][0];
  return { secim: best, kaynak: "kural", guven: null, olasiliklar: null };
}

/** Bütün akışın kural tarafı (Jev çağrıları dışarıda yapılır) */
export function hazirla(content) {
  const s = contentStats(content);
  const secs = presentSections(content);
  return { s, secs };
}
export function listeler(content, s, secs, yonler) {
  return yonler.map((yon) => Object.fromEntries(secs.map((sec) => [sec, kisaListe(sec, yon, content, s)]).filter(([, l]) => l.adaylar.length)));
}

// ---------------------------------------------------------------- garaj: kullanıcı seçer, Jev sıralar
/**
 * Garajda bir bölümün parçaları. Jev'e en fazla k farklı tarifli aday sorulur (aynı cümleler arasında seçim yapılamaz);
 * bölüme uyan diğer parçalar "daha fazla" listesinde kural puanına göre durur.
 */
export function garajAdaylari(sec, yonAd, content, s, k = 12) {
  const havuz = havuzu(sec);
  const uygunlar = havuz
    .filter((c) => uygun(c, sec, content, s) === true)
    .map((c) => ({ id: c.id, puan: puan(c, sec, yonAd, content, s), tarif: tarif(c) }))
    .sort((a, b) => b.puan - a.puan || a.id.localeCompare(b.id));
  const sor = [];
  const gorulen = new Set();
  for (const x of uygunlar) if (sor.length < k && !gorulen.has(x.tarif)) { sor.push(x); gorulen.add(x.tarif); }
  return { sor: sor.map(({ id, puan: p }) => ({ id, puan: p })), tum: uygunlar.map(({ id, puan: p }) => ({ id, puan: p })) };
}
export function garajListeleri(content, s, secs, yon, k = 12) {
  return Object.fromEntries(secs.map((sec) => [sec, garajAdaylari(sec, yon, content, s, k)]).filter(([, g]) => g.tum.length));
}
export function garajSorulari(yon, G) {
  const y = YONLER[yon];
  const q = {};
  for (const [sec, g] of Object.entries(G)) {
    if (g.sor.length < 2) continue;
    q[`g_${sec}`] = {
      type: "choice",
      instructions:
        `Tasarım yönü: ${y.ad} (${y.kisa}). "${SECTION_LABEL[sec]}" bölümü için bu yöne ve içeriğe en uygun bileşeni seç. ` +
        "Yazı tipi, renk ve köşeler yöne göre ayrıca ayarlanacak; sen yerleşimi seç. Her sitede görülen kalıp düzenlerden kaçın.",
      criteria: Object.fromEntries(g.sor.map((a) => [a.id, tarif(byId[a.id])])),
    };
  }
  return q;
}
/** Jev'in cevaplarından her bölüm için sıralı parça listesi: önce Jev'e sorulanlar olasılığa göre, sonra diğerleri kurala göre */
export function garajSirala(G, cevaplar) {
  return Object.fromEntries(Object.entries(G).map(([sec, g]) => {
    const keys = g.sor.map((x) => x.id);
    const r = keys.length > 1 ? cevapOku(cevaplar?.[`g_${sec}`], keys, 0) : null;
    const olas = r?.olasiliklar || null;
    const p = (id) => (olas ? Number(olas[id]) || 0 : id === r?.value ? 1 : 0);
    const sorulan = [...g.sor].sort((a, b) => (r ? p(b.id) - p(a.id) : 0) || b.puan - a.puan).map((x) => ({ id: x.id, olasilik: olas ? p(x.id) : null }));
    const diger = g.tum.filter((x) => !keys.includes(x.id)).map((x) => ({ id: x.id, olasilik: null }));
    const kaynak = keys.length < 2 ? "tek" : r ? "jev" : "kural";
    return [sec, { siralama: [...sorulan, ...diger], kaynak, guven: r?.guven ?? null }];
  }));
}
/** Yön cevabından sekiz yönün sıralaması; cevap yoksa içerikteki anahtar kelimelere göre */
export function yonSiralamasi(ans, content) {
  const r = cevapOku(ans, YON_ADLARI, 0);
  if (r?.olasiliklar) {
    const siralama = YON_ADLARI.map((yon) => ({ yon, olasilik: Number(r.olasiliklar[yon]) || 0 })).sort((a, b) => b.olasilik - a.olasilik);
    return { siralama, kaynak: "jev" };
  }
  const kural = kuralYonleri(content);
  const sira = r ? [r.value, ...kural.filter((k) => k !== r.value)] : kural;
  return { siralama: sira.map((yon) => ({ yon, olasilik: null })), kaynak: r ? "jev" : "kural" };
}
/** Garajdaki seçimlerden sayfa: zeminler yönün ritmine göre dağıtılır */
export function garajSayfasi(yon, secimler, desen = null) {
  const picks = Object.fromEntries(Object.entries(secimler).map(([sec, id]) => [sec, { id }]));
  return { yon, picks, zeminler: zeminDagit(yon, picks), desen };
}
/** Garajın ilk seçimleri: her bölümde Jev'in ilk sırası; aynı düzen arka arkaya gelirse sıradaki aday */
export function garajVarsayilan(siralar) {
  const picks = Object.fromEntries(Object.entries(siralar).map(([sec, b]) => {
    const adaylar = b.siralama.slice(0, 6).map((x) => x.id);
    const olasiliklar = b.siralama.some((x) => x.olasilik != null) ? Object.fromEntries(b.siralama.map((x) => [x.id, x.olasilik || 0])) : null;
    return [sec, { id: adaylar[0], adaylar, olasiliklar }];
  }));
  ritimDuzelt(picks);
  return Object.fromEntries(Object.entries(picks).map(([sec, p]) => [sec, p.id]));
}
