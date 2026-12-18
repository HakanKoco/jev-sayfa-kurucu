// Bileşen havuzunun kataloğu: her parçanın türü, adı, rozetleri ve "Jev bunu hangi bilgilerle seçer" özellikleri.
// Havuz sayfası ve tuval aynı kataloğu gösterir. Bağımlılıklar parametreyle gelir (tarayıcıda da Node'da da çalışır).

const LISTELI = ["ozellikler", "adimlar", "rakamlar", "fiyatlar", "sss", "yorumlar", "ekip", "galeri"];

export const KATEGORILER = [
  { id: "grafik", ad: "Grafikler", aciklama: "Chart.js ile çizilen HyperUI grafik kartları ve JavaScript'siz Charts.css grafikleri. Veri her zaman ekran okuyucular için bir tabloda da durur." },
  { id: "ust", ad: "Üst menü" },
  { id: "giris", ad: "Giriş (hero)" },
  { id: "baslikBlok", ad: "Başlık blokları", aciklama: "Sayfanın ortasına konan, başlık ve düğmeli ara bloklar." },
  { id: "ozellikler", ad: "Özellikler" },
  { id: "adimlar", ad: "Adımlar" },
  { id: "rakamlar", ad: "Rakamlar" },
  { id: "ilerleme", ad: "İlerleme çubukları" },
  { id: "zaman", ad: "Zaman çizelgeleri" },
  { id: "galeri", ad: "Galeri" },
  { id: "yorumlar", ad: "Yorumlar" },
  { id: "ekip", ad: "Ekip" },
  { id: "fiyatlar", ad: "Fiyatlar" },
  { id: "sss", ad: "Sık sorulanlar" },
  { id: "duyuru", ad: "Duyuru şeritleri" },
  { id: "butonlar", ad: "Düğmeler" },
  { id: "ayirici", ad: "Ayırıcılar" },
  { id: "cagri", ad: "Çağrı" },
  { id: "alt", ad: "Alt bilgi" },
  { id: "desen", ad: "Desenler", aciklama: "Bölüm zeminlerine yönün rengiyle hafifçe basılan dokular (Hero Patterns)." },
];

/** Önizleme genişliği: küçük bloklar dar bir ekranda çizilir ki kartta okunur kalsın */
export const GENISLIK = { butonlar: 720, ayirici: 960, duyuru: 960, ilerleme: 960, baslikBlok: 1024, zaman: 1024, grafik: 960 };

export const GRAFIK_TUR_AD = { line: "Çizgi", bar: "Çubuk", combo: "Çubuk ve hedef çizgisi", doughnut: "Halka", pie: "Pasta", polarArea: "Kutup alanı", radar: "Radar", sparkline: "Kıvılcım çizgisi" };
const buyukHarf = (s) => (s ? s[0].toLocaleUpperCase("tr") + s.slice(1) : s);

export function grafikTurAdi(m) {
  if (!m) return "";
  const ek = m.secenek?.yatay ? ", yatay" : m.secenek?.yigin ? ", yığılmış" : m.secenek?.alan ? ", dolgulu alan" : "";
  return `${GRAFIK_TUR_AD[m.tur] || m.tur}${ek}`;
}

/** Bir grafiğin hangi veride öne çıktığı: seçim kurallarının (secim.js uygun/puan) okunur hâli */
export function grafikIpucu(c) {
  const m = c.grafik;
  if (!m) {
    return {
      grafik_sutun: "Kısa etiketli (en çok 14 harf) az sayıda değerde. JavaScript'siz, en sade seçenek.",
      grafik_cubuk: "Etiketler uzunsa. JavaScript'siz, en sade seçenek.",
      grafik_alan: "Yalnızca zaman sırasında (ay, yıl, gün, saat); en az 3 değer. JavaScript'siz.",
    }[c.id] || "";
  }
  const p = [];
  if (m.pay) p.push("Yalnızca değerler bir bütünün payıysa (toplamı 100); en çok 8 dilim");
  else if (m.tur === "line" || m.tur === "sparkline") p.push("Yalnızca etiketler zaman sırasıysa (ay, yıl, gün, saat)");
  else if (m.tur === "radar") p.push("Birkaç ölçütü karşılaştırırken; en az 3 ölçüt, zaman sırası olmamalı");
  else if (m.secenek?.yatay) p.push("Etiketler uzunsa (14 harften uzun)");
  else if (m.tur === "bar" || m.tur === "combo") p.push("Kısa etiketli değerleri karşılaştırırken");
  if (m.seri === 2) p.push(m.hedef ? "bir hedef serisi de verildiğinde" : "iki seri (ör. bu yıl ve geçen yıl) verildiğinde");
  if (m.kpi) p.push("başlıkta son değeri büyük gösterir");
  return `${buyukHarf(p.join("; "))}.`;
}

function rozetler(c, sec) {
  if (c.grafik) {
    const r = [grafikTurAdi(c.grafik)];
    if (c.grafik.seri === 2) r.push("2 seri");
    if (c.grafik.kpi) r.push("Büyük toplam");
    r.push(c.oz?.yerlesim === "yan" ? "Başlık yanında" : "Başlık üstünde");
    return r;
  }
  if (sec === "grafik") return ["JavaScript'siz"];
  const o = c.oz || {};
  if (!c.destek) return o.neo ? ["Neobrutalist"] : [];
  const r = [];
  if (o.hiza === "orta") r.push("Ortalanmış");
  if (o.sutun > 1) r.push(`${o.sutun} sütun`);
  if (o.arkaGorsel) r.push("Arka plan fotoğrafı");
  else if (o.gorsel) r.push("Fotoğraflı");
  if (o.kart) r.push("Kartlı");
  if (o.bolunmus) r.push("İki yana bölünmüş");
  if (o.koyu) r.push("Koyu zemin");
  if (o.numara) r.push("Numaralı");
  return r.slice(0, 4);
}

/**
 * Havuzun bütün parçalarını kart bilgisiyle döndürür.
 * @param {{HAVUZ:any[],GRAFIK_ADAY:any[],EKLER:any[],DESENLER:object,tarif:Function,kisaKaynak:Function,YONLER?:object}} k
 */
export function havuzOgeleri({ HAVUZ, GRAFIK_ADAY, EKLER, DESENLER, tarif, kisaKaynak, YONLER = {} }) {
  const katAd = Object.fromEntries(KATEGORILER.map((x) => [x.id, x.ad]));
  const sira = Object.fromEntries(KATEGORILER.map((x, i) => [x.id, i]));
  const ogeler = [];
  const ekle = (c, baslik, alt, ozellikler) => {
    const o = {
      id: c.id, bolum: c.bolum, kategori: c.bolum, kutuphane: c.kutuphane, c,
      baslik, alt, rozetler: rozetler(c, c.bolum), ozellikler,
    };
    o.aranan = [o.id, baslik, alt, katAd[o.kategori], ...o.rozetler, tarif(c)].join(" ").toLocaleLowerCase("tr");
    ogeler.push(o);
  };
  const ortak = (c) => [["Tür", katAd[c.bolum]], ["Kütüphane", `${c.kutuphane} (MIT)`], ["Kaynak dosya", c.kaynak]];
  for (const c of GRAFIK_ADAY) {
    ekle(c, c.ad, "Charts.css", [...ortak(c), ["Çizim", "Charts.css: veri bir HTML tablosu, CSS ile grafik olur; JavaScript yok"], ["Ne zaman öne çıkar", grafikIpucu(c)], ["Jev'e giden tarif", tarif(c)], ["Kimlik", c.id]]);
  }
  for (const c of EKLER) {
    const ozellikler = [...ortak(c)];
    if (c.grafik) {
      ozellikler.push(["Grafik türü", grafikTurAdi(c.grafik)], ["Seri", c.grafik.seri === 2 ? (c.grafik.hedef ? "2 (değer ve hedef)" : "2 (karşılaştırma)") : "1"],
        ["Çizim", "Chart.js 4.6.3 (MIT); veri ayrıca ekran okuyucular için tabloda"], ["Ne zaman öne çıkar", grafikIpucu(c)]);
    }
    if (c.kaynakAd) ozellikler.push(["Kütüphanedeki adı", c.kaynakAd]);
    ozellikler.push(["Jev'e giden tarif", tarif(c)], ["Kimlik", c.id]);
    ekle(c, c.ad, `${c.kutuphane}, ${kisaKaynak(c.kaynak).replace(/\.html$/, "")}`, ozellikler);
  }
  for (const c of HAVUZ) {
    const d = c.destek || {};
    const ozellikler = [...ortak(c)];
    if (LISTELI.includes(c.bolum) && d.sayilar?.length) ozellikler.push(["Sınandığı öğe sayısı", d.sayilar.join(", ")]);
    if (c.bolum === "giris" || c.bolum === "cagri") ozellikler.push(["Fotoğraf", c.oz.gorsel || c.oz.arkaGorsel ? "Fotoğraf gerekir" : d.gorselsiz ? "Fotoğrafsız çalışır" : "Fotoğraf gerekir"]);
    ozellikler.push(["Jev'e giden tarif", tarif(c)], ["Kimlik", c.id]);
    ekle(c, buyukHarf(tarif(c)), `${c.kutuphane}, ${kisaKaynak(c.kaynak).replace(/\.(html|astro|jsx|tsx|vue)$/, "")}`, ozellikler);
  }
  for (const [ad, d] of Object.entries(DESENLER)) {
    const c = { id: ad, bolum: "desen", kutuphane: "Hero Patterns", kaynak: `hero-patterns: ${ad}` };
    const yonler = d.yonler.map((y) => YONLER[y]?.ad || y);
    const o = {
      id: ad, bolum: "desen", kategori: "desen", kutuphane: "Hero Patterns", c, desen: true,
      baslik: d.ad, alt: "Hero Patterns", rozetler: yonler.slice(0, 3),
      ozellikler: [["Tür", "Desen"], ["Kaynak", "Hero Patterns, Steve Schoger (heropatterns.com), CC BY 4.0; npm paketi hero-patterns (MIT)"], ["Yakıştığı yönler", yonler.join(", ")], ["Nasıl kullanılır", "Bölüm zeminine, yönün marka rengiyle %8–12 saydamlıkta basılır"], ["Kimlik", ad]],
    };
    o.aranan = [ad, d.ad, "desen doku zemin şekil", ...yonler].join(" ").toLocaleLowerCase("tr");
    ogeler.push(o);
  }
  return ogeler.sort((a, b) => sira[a.kategori] - sira[b.kategori]);
}

/** Önizleme içeriği: örnek içeriği bileşenin sınandığı biçime uydurur (öğe sayısı, fotoğraf, grafik verisi) */
export function ornekIcerik(oge, ORNEK, GRAFIKLER) {
  const ic = structuredClone(ORNEK);
  const c = oge.c;
  const sec = oge.bolum;
  if (sec === "grafik") {
    const m = c.grafik;
    if (m?.pay) ic.grafik = structuredClone(GRAFIKLER.pay);
    else if (m?.tur === "radar") ic.grafik = structuredClone(GRAFIKLER.radar);
    return ic;
  }
  const o = c.oz || {};
  const d = c.destek;
  if (!d) return ic;
  if ((sec === "giris" || sec === "cagri") && !(o.gorsel || o.arkaGorsel) && d.gorselsiz !== false) {
    delete ic[sec].gorsel;
    delete ic[sec].gorsel_aciklama;
  }
  if (LISTELI.includes(sec) && ic[sec]?.liste && d.sayilar?.length) {
    const n = ic[sec].liste.length;
    const hedef = d.sayilar.includes(n) ? n : d.sayilar.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
    const kaynak = ic[sec].liste;
    ic[sec].liste = Array.from({ length: hedef }, (_, i) => structuredClone(kaynak[i % kaynak.length]));
  }
  if (LISTELI.includes(sec) && o.baslikYuva === false) delete ic[sec].baslik;
  if (sec === "alt" && !d.gorselli) { delete ic.alt.adres; delete ic.alt.saatler; delete ic.alt.eposta; }
  return ic;
}
