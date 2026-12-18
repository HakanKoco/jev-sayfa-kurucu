// Jev Sayfa Kurucu: içerik şeması, doğrulama ve içerik ölçümleri.
// İçerik Türkçe anahtarlarla yazılır; model metin yazmaz, yalnızca bileşen seçer. Metnin tamamı kullanıcıdan gelir.

export const SECTIONS = ["ust", "giris", "ozellikler", "adimlar", "rakamlar", "grafik", "galeri", "yorumlar", "ekip", "fiyatlar", "sss", "cagri", "alt"];

export const SECTION_LABEL = {
  ust: "Üst menü",
  giris: "Giriş (hero)",
  ozellikler: "Özellikler",
  adimlar: "Adımlar",
  rakamlar: "Rakamlar",
  grafik: "Grafik",
  galeri: "Galeri",
  yorumlar: "Yorumlar",
  ekip: "Ekip",
  fiyatlar: "Fiyatlar",
  sss: "Sık sorulanlar",
  cagri: "Çağrı",
  alt: "Alt bilgi",
  // tuvalde kullanılan ek bloklar (HyperUI)
  butonlar: "Düğmeler",
  ayirici: "Ayırıcı",
  baslikBlok: "Başlık",
  duyuru: "Duyuru şeridi",
  ilerleme: "İlerleme çubukları",
  zaman: "Zaman çizelgesi",
};
/** Tuvalin ek blokları (tek sayfalık içerik modelinde yoklar; tuvalde blok başına içerikle kullanılır) */
export const EK_BOLUMLER = ["butonlar", "ayirici", "baslikBlok", "duyuru", "ilerleme", "zaman"];

const LIMITS = { short: 80, title: 140, text: 600, list: 12, links: 8, features: 8, tierFeatures: 10 };

export class ContentError extends Error {}

const str = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

/** Yalnızca güvenli bağlantılar: http(s), site içi yol, çapa, e-posta, telefon. */
export function safeHref(v) {
  const s = str(v, 300);
  if (!s) return "#";
  if (/^(https?:\/\/|\/(?!\/)|#|mailto:|tel:)/i.test(s)) return s;
  return "#";
}
export function safeImage(v) {
  const s = str(v, 500);
  return /^(https:\/\/|\/(?!\/))/i.test(s) ? s : "";
}
/** Sayı: 1200, "1.200", "1.200,5", "%12" ya da "12,5" yazılabilir (Türkçe yazımla). */
export function parseNum(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  if (typeof v !== "string") return NaN;
  let t = v.replace(/[%\s]/g, "");
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else t = t.replace(",", ".");
  return t === "" ? NaN : Number(t);
}
const link = (l) => (l && str(l.etiket, LIMITS.short) ? { etiket: str(l.etiket, LIMITS.short), adres: safeHref(l.adres) } : null);
const links = (v, max = LIMITS.links) => arr(v, max).map(link).filter(Boolean);

export function validateContent(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new ContentError("İçerik bir JSON nesnesi olmalı.");
  const c = {};
  c.marka = str(raw.marka, 60);
  if (!c.marka) throw new ContentError('"marka" alanı boş olamaz.');
  // Marka rengi isteğe bağlı: verilmezse (ya da renkOzel=false ise) rengi tasarım yönü belirler
  const renkVar = /^#[0-9a-f]{6}$/i.test(raw.renk || "");
  c.renk = renkVar ? raw.renk.toLowerCase() : "#2b44b8";
  c.renkOzel = renkVar && raw.renkOzel !== false;
  c.menu = links(raw.menu, 7);
  c.dugme = link(raw.dugme);

  const g = raw.giris || {};
  c.giris = {
    baslik: str(g.baslik, LIMITS.title),
    vurgu: str(g.vurgu, 40),
    metin: str(g.metin, LIMITS.text),
    birincil: link(g.birincil),
    ikincil: link(g.ikincil),
    gorsel: safeImage(g.gorsel),
    gorsel_aciklama: str(g.gorsel_aciklama, 160),
  };
  if (!c.giris.baslik) throw new ContentError('"giris.baslik" alanı boş olamaz; sayfanın ana başlığı bu.');
  if (c.giris.vurgu && !c.giris.baslik.includes(c.giris.vurgu)) c.giris.vurgu = "";

  const block = (b, itemFn, max) => {
    if (!b || typeof b !== "object") return null;
    const liste = arr(b.liste, max).map(itemFn).filter(Boolean);
    return liste.length ? { baslik: str(b.baslik, LIMITS.title), metin: str(b.metin, LIMITS.text), liste } : null;
  };
  const titled = (x) => (x && str(x.baslik, LIMITS.short) ? { baslik: str(x.baslik, LIMITS.short), metin: str(x.metin, 400) } : null);

  c.ozellikler = block(raw.ozellikler, titled, LIMITS.features);
  c.adimlar = block(raw.adimlar, titled, 6);
  c.rakamlar = block(raw.rakamlar, (x) => (x && str(x.deger, 20) && str(x.etiket, 60) ? { deger: str(x.deger, 20), etiket: str(x.etiket, 60) } : null), 4);
  c.grafik = (() => {
    const g = raw.grafik;
    if (!g || typeof g !== "object") return null;
    const veriler = arr(g.veriler, 12)
      .filter((x) => x && (str(x.etiket, 40) || String(x.deger ?? "").trim())) // tamamen boş satırlar atlanır
      .map((x) => {
        const etiket = str(x.etiket, 40);
        const deger = parseNum(x.deger);
        if (!etiket) throw new ContentError("Grafikteki her değerin bir etiketi olmalı.");
        if (!Number.isFinite(deger)) throw new ContentError(`Grafikte "${etiket}" için değer sayı olmalı (ör. 120, 1.250 ya da 12,5).`);
        // ikinci seri (karşılaştırma ya da hedef) isteğe bağlı
        const d2 = x.deger2 == null || x.deger2 === "" ? null : parseNum(x.deger2);
        return Number.isFinite(d2) ? { etiket, deger, deger2: d2 } : { etiket, deger };
      });
    if (veriler.length < 2) return null;
    if (veriler.some((x) => x.deger < 0)) throw new ContentError("Grafik değerleri negatif olamaz.");
    if (veriler.some((x) => x.deger2 < 0)) throw new ContentError("Grafik değerleri negatif olamaz.");
    const seriler = arr(g.seriler, 2).map((x) => str(x, 40));
    return { baslik: str(g.baslik, LIMITS.title), metin: str(g.metin, 300), birim: str(g.birim, 12), kartBaslik: str(g.kartBaslik, 80), seriler, veriler };
  })();
  c.fiyatlar = block(raw.fiyatlar, (x) => {
    if (!x || !str(x.ad, 40) || !str(x.fiyat, 30)) return null;
    return {
      ad: str(x.ad, 40),
      fiyat: str(x.fiyat, 30),
      donem: str(x.donem, 30),
      aciklama: str(x.aciklama, 200),
      ozellikler: arr(x.ozellikler, LIMITS.tierFeatures).map((f) => str(f, 90)).filter(Boolean),
      one_cikan: x.one_cikan === true,
      dugme: link(x.dugme),
    };
  }, 4);
  c.galeri = block(raw.galeri, (x) => (x && safeImage(x.gorsel) ? { gorsel: safeImage(x.gorsel), aciklama: str(x.aciklama, 80) } : null), 12);
  c.yorumlar = block(raw.yorumlar, (x) => (x && str(x.alinti, 400) && str(x.ad, 60) ? { alinti: str(x.alinti, 400), ad: str(x.ad, 60), unvan: str(x.unvan, 80), gorsel: safeImage(x.gorsel) } : null), 6);
  c.ekip = block(raw.ekip, (x) => (x && str(x.ad, 60) ? { ad: str(x.ad, 60), unvan: str(x.unvan, 80), metin: str(x.metin, 240), gorsel: safeImage(x.gorsel) } : null), 8);
  c.sss = block(raw.sss, (x) => (x && str(x.soru, 160) && str(x.cevap, 600) ? { soru: str(x.soru, 160), cevap: str(x.cevap, 600) } : null), 10);

  const k = raw.cagri;
  c.cagri = k && str(k.baslik, LIMITS.title)
    ? { baslik: str(k.baslik, LIMITS.title), metin: str(k.metin, 300), birincil: link(k.birincil), ikincil: link(k.ikincil), not: str(k.not, 120), gorsel: safeImage(k.gorsel), gorsel_aciklama: str(k.gorsel_aciklama, 160) }
    : null;

  // ---- tuvalin ek blokları
  const bt = raw.butonlar;
  c.butonlar = bt && link(bt.birincil) ? { birincil: link(bt.birincil), ikincil: link(bt.ikincil) } : null;
  c.ayirici = raw.ayirici && typeof raw.ayirici === "object" ? { baslik: str(raw.ayirici.baslik, 80) } : null;
  const bb = raw.baslikBlok;
  c.baslikBlok = bb && str(bb.baslik, LIMITS.title) ? { baslik: str(bb.baslik, LIMITS.title), metin: str(bb.metin, 300), birincil: link(bb.birincil), ikincil: link(bb.ikincil) } : null;
  const du = raw.duyuru;
  c.duyuru = du && str(du.metin, 200) ? { metin: str(du.metin, 200), baglanti: link(du.baglanti) } : null;
  c.ilerleme = block(raw.ilerleme, (x) => {
    const d = parseNum(x?.deger);
    return x && str(x.etiket, 60) && Number.isFinite(d) ? { etiket: str(x.etiket, 60), deger: Math.max(0, Math.min(100, Math.round(d))) } : null;
  }, 6);
  c.zaman = block(raw.zaman, (x) => (x && str(x.baslik, 80) ? { tarih: str(x.tarih, 30), baslik: str(x.baslik, 80), metin: str(x.metin, 300) } : null), 8);

  const a = raw.alt || {};
  c.alt = {
    metin: str(a.metin, 160) || `© ${new Date().getFullYear()} ${c.marka}`,
    baglantilar: links(a.baglantilar, 10),
    adres: str(a.adres, 200),
    saatler: str(a.saatler, 120),
    eposta: /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(str(a.eposta, 120)) ? str(a.eposta, 120) : "",
  };
  return c;
}

/** Bölüm var mı? Üst menü, giriş ve alt bilgi her zaman var. */
export function presentSections(c) {
  return SECTIONS.filter((s) => (["ust", "giris", "alt"].includes(s) ? true : Boolean(c[s])));
}

// Etiketlerin çoğu ay, gün, yıl, çeyrek ya da tarihse veriler zaman serisidir.
const ZAMAN = /^((19|20)\d{2}|q[1-4]|[1-4]\.?\s*çeyrek|oca|şub|mar|nis|may|haz|tem|ağu|eyl|eki|kas|ara|pzt|sal|çar|per|cum|cmt|paz|jan|feb|apr|jun|jul|aug|sep|oct|nov|dec|\d{1,2}[./-]\d{1,2}|\d{1,2}:\d{2}|\d{1,2}\.?\s*hafta|hafta\s*\d)/i;
const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

/** Bileşen seçimini etkileyen, kodla ölçülebilen özellikler. */
export function contentStats(c) {
  const s = {};
  s.ust = { menu: c.menu.length, dugme: Boolean(c.dugme) };
  s.giris = {
    baslikUzunluk: c.giris.baslik.length,
    metinUzunluk: c.giris.metin.length,
    dugme: [c.giris.birincil, c.giris.ikincil].filter(Boolean).length,
    gorsel: Boolean(c.giris.gorsel),
    vurgu: Boolean(c.giris.vurgu),
  };
  if (c.ozellikler) {
    const l = c.ozellikler.liste;
    s.ozellikler = { sayi: l.length, ortMetin: avg(l.map((x) => x.metin.length)), enUzunMetin: Math.max(...l.map((x) => x.metin.length)), girisMetni: Boolean(c.ozellikler.metin), baslik: Boolean(c.ozellikler.baslik) };
  }
  if (c.adimlar) s.adimlar = { sayi: c.adimlar.liste.length };
  if (c.rakamlar) s.rakamlar = { sayi: c.rakamlar.liste.length };
  if (c.grafik) {
    const v = c.grafik.veriler;
    s.grafik = {
      sayi: v.length,
      enUzunEtiket: Math.max(...v.map((x) => x.etiket.length)),
      zamanSerisi: v.filter((x) => ZAMAN.test(x.etiket)).length >= Math.ceil(v.length * 0.7),
      ikiSeri: v.every((x) => Number.isFinite(x.deger2)),
      // pay dağılımı gibi mi? toplam 100'e yakın (birim yüzdeyse biraz daha esnek); zaman sırası pay değildir
      payGibi: (() => {
        const fark = Math.abs(v.reduce((a, x) => a + x.deger, 0) - 100);
        const zamanli = v.filter((x) => ZAMAN.test(x.etiket)).length >= Math.ceil(v.length * 0.7);
        return !zamanli && v.length >= 2 && (fark <= 2 || (c.grafik.birim === "%" && fark <= 5));
      })(),
    };
  }
  if (c.fiyatlar) {
    const l = c.fiyatlar.liste;
    s.fiyatlar = { sayi: l.length, oneCikan: l.some((x) => x.one_cikan), aciklama: l.some((x) => x.aciklama), ortOzellik: avg(l.map((x) => x.ozellikler.length)) };
  }
  if (c.galeri) s.galeri = { sayi: c.galeri.liste.length, aciklama: c.galeri.liste.some((x) => x.aciklama) };
  if (c.yorumlar) s.yorumlar = { sayi: c.yorumlar.liste.length, ortAlinti: avg(c.yorumlar.liste.map((x) => x.alinti.length)), gorsel: c.yorumlar.liste.every((x) => x.gorsel) };
  if (c.ekip) s.ekip = { sayi: c.ekip.liste.length, gorsel: c.ekip.liste.every((x) => x.gorsel), metin: c.ekip.liste.some((x) => x.metin) };
  if (c.sss) s.sss = { sayi: c.sss.liste.length, ortCevap: avg(c.sss.liste.map((x) => x.cevap.length)) };
  if (c.cagri) s.cagri = { metinUzunluk: c.cagri.metin.length, dugme: [c.cagri.birincil, c.cagri.ikincil].filter(Boolean).length, gorsel: Boolean(c.cagri.gorsel), not: Boolean(c.cagri.not) };
  s.alt = { baglanti: c.alt.baglantilar.length, iletisim: Boolean(c.alt.adres || c.alt.saatler || c.alt.eposta) };
  return s;
}
