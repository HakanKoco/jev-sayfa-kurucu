// Jev Sayfa Kurucu: üç açık kaynak kütüphaneden (HyperUI, Meraki UI, Charts.css) elle seçilmiş aday havuzu.
// Her aday için: uygunluk kuralı (kesin engeller: görsel var mı, sütunlara dengeli sığıyor mu),
// Jev'e verilen ölçüt (anlamca ne zaman uygun) ve Jev cevap veremezse kullanılan kural puanı.
// Bileşen dosyaları public/bilesen/ altında; kaynakları ve lisansları public/bilesen/KAYNAKLAR.md içinde.

const ok = true;

export const CATALOG = [
  // ---- Üst menü
  { id: "ust_sol", section: "ust", file: "hyperui/headers-1", kutuphane: "HyperUI", ad: "Bağlantılar solda, düğme sağda", kaynak: "Headers: Icon and links on the left",
    olcut: "Menüde 3–6 bağlantı ve sağda bir eylem düğmesi var; bilgi veren, birkaç sayfalı siteler.",
    uygun: () => ok, kural: (s) => (s.menu >= 3 && s.dugme ? 2 : 1) },
  { id: "ust_orta", section: "ust", file: "hyperui/headers-2", kutuphane: "HyperUI", ad: "Bağlantılar ortada", kaynak: "Headers: Links in the middle",
    olcut: "Menüde 3–5 bağlantı var; marka solda, düğme sağda dengeli dursun isteniyor; ürün tanıtımı ya da yazılım sitesi.",
    uygun: (s) => (s.menu >= 2 ? ok : "en az 2 menü bağlantısı gerekiyor"), kural: (s) => (s.menu >= 3 && s.menu <= 5 ? 1.5 : 0.5) },
  { id: "ust_sag", section: "ust", file: "hyperui/headers-3", kutuphane: "HyperUI", ad: "Bağlantılar ve düğme sağda", kaynak: "Headers: Links and CTAs on the right",
    olcut: "Az bağlantı (0–3) var ya da sade bir görünüm isteniyor; yerel işletme, kişisel ya da tek sayfalık site.",
    uygun: () => ok, kural: (s) => (s.menu <= 3 ? 2 : 0.8) },

  // ---- Giriş
  { id: "giris_orta", section: "giris", file: "hyperui/banners-1", kutuphane: "HyperUI", ad: "Ortalanmış başlık", kaynak: "Banners: Center",
    olcut: "Başlık kısa ve güçlü (yaklaşık 60 karakterden kısa), görsel yok; tek mesajlı ürün ya da kampanya.",
    uygun: (s) => (s.gorsel ? "görsel verildi ama bu bileşen görsel gösteremiyor" : ok), kural: (s) => (!s.gorsel && s.baslikUzunluk < 60 ? 2 : 1) },
  { id: "giris_sol", section: "giris", file: "hyperui/banners-2", kutuphane: "HyperUI", ad: "Sola hizalı başlık", kaynak: "Banners: Left",
    olcut: "Başlık ya da açıklama uzun ve açıklayıcı, görsel yok; metin ağırlıklı, ciddi ya da kurumsal ton.",
    uygun: (s) => (s.gorsel ? "görsel verildi ama bu bileşen görsel gösteremiyor" : ok), kural: (s) => (!s.gorsel && (s.baslikUzunluk >= 60 || s.metinUzunluk > 160) ? 2 : 1) },
  { id: "giris_cizim", section: "giris", file: "hyperui/banners-3", kutuphane: "HyperUI", ad: "Metin ve yanında görsel", kaynak: "Banners: Left with image",
    olcut: "Ürünü ya da hizmeti gösteren bir ekran görüntüsü veya görsel var; metnin yanında gösterilmeli.",
    uygun: () => ok, kural: (s) => (s.gorsel ? 2.5 : 0.8) },
  { id: "giris_arka", section: "giris", file: "meraki/heros-BackgroundImage", kutuphane: "Meraki UI", ad: "Arka plan fotoğraflı, ortalanmış", kaynak: "Heros: Background image",
    olcut: "Atmosferi güçlü bir fotoğraf var ve başlık kısa; fotoğraf bütün genişliği kaplamalı (turizm, etkinlik, mekân, doğa).",
    uygun: (s) => (s.gorsel ? ok : "fotoğraf gerekiyor"), kural: (s) => (s.gorsel && s.baslikUzunluk < 50 ? 2.8 : 1.2) },
  { id: "giris_gorsel", section: "giris", file: "hyperui/sections-5", kutuphane: "HyperUI", ad: "Yarım ekran fotoğraf", kaynak: "Sections: Full-bleed image hero",
    olcut: "Güçlü bir fotoğraf var (mekân, ürün, insan); duygu ve atmosfer önemli, örneğin kafe, restoran, butik; tek düğme yeterli.",
    uygun: (s) => (s.gorsel ? ok : "fotoğraf gerekiyor"), kural: (s) => (s.gorsel && s.dugme <= 1 ? 3 : 1.5) },

  // ---- Özellikler
  { id: "oz_kart3", section: "ozellikler", file: "hyperui/feature-grids-1", kutuphane: "HyperUI", ad: "Üç sütun kart", kaynak: "Feature grids: Grid with content",
    olcut: "3 ya da 6 özellik, her biri 1–2 cümle; bölüm başlığı ve kısa bir giriş metni var.",
    uygun: (s) => (s.sayi % 3 === 0 ? ok : "3 sütuna dengeli yerleşmesi için 3, 6 ya da 9 özellik gerekiyor"), kural: () => 3 },
  { id: "oz_liste", section: "ozellikler", file: "hyperui/feature-grids-2", kutuphane: "HyperUI", ad: "Başlık solda, liste sağda", kaynak: "Feature grids: List with content",
    olcut: "2–5 özellik ve açıklamalar uzun (cümle cümle anlatım); sırayla okunması gereken bilgiler.",
    uygun: (s) => (s.sayi <= 6 ? ok : "en fazla 6 özellik sığar"), kural: (s) => (s.sayi <= 5 && s.ortMetin > 90 ? 3 : 1.2) },
  { id: "oz_ikon4", section: "ozellikler", file: "hyperui/feature-grids-3", kutuphane: "HyperUI", ad: "Dört sütun kısa liste", kaynak: "Feature grids: Simple grid",
    olcut: "4 ya da 8 özellik ve açıklamalar çok kısa (tek satır, yaklaşık 60 karakterden kısa); hızlıca taranacak liste.",
    uygun: (s) => (s.enUzunMetin > 90 ? "açıklamalar bu bileşen için uzun" : s.sayi % 4 !== 0 ? "4 sütuna dengeli yerleşmesi için 4 ya da 8 özellik gerekiyor" : ok), kural: (s) => (s.ortMetin <= 60 ? 3 : 1) },
  { id: "oz_kart2", section: "ozellikler", file: "hyperui/feature-grids-4", kutuphane: "HyperUI", ad: "İki sütun kart", kaynak: "Feature grids: Grid with list items",
    olcut: "2, 4 ya da 6 özellik ve açıklamalar orta uzunlukta; ikişer ikişer karşılaştırılabilir gruplar.",
    uygun: (s) => (s.sayi % 2 === 0 ? ok : "2 sütuna dengeli yerleşmesi için çift sayıda özellik gerekiyor"), kural: (s) => (s.ortMetin > 60 ? 2.5 : 1) },

  { id: "oz_kart_cerceve", section: "ozellikler", file: "meraki/features-Cards", kutuphane: "Meraki UI", ad: "Marka renginde çerçeveli kartlar", kaynak: "Features: Cards",
    olcut: "3 ya da 6 özellik; her biri ayrı, vurgulu bir kutuda dursun ve marka rengi öne çıksın; canlı, genç bir ton.",
    uygun: (s) => (s.sayi % 3 === 0 || s.sayi === 2 ? ok : "dengeli yerleşim için 2, 3 ya da 6 özellik gerekiyor"), kural: () => 2 },
  { id: "oz_sade", section: "ozellikler", file: "meraki/features-Simple", kutuphane: "Meraki UI", ad: "Çerçevesiz sade ızgara", kaynak: "Features: Simple",
    olcut: "3, 6 ya da 9 özellik; kutu yok, en sade görünüm; sayıca çok ve orta uzunlukta açıklamalar.",
    uygun: (s) => (s.sayi % 3 === 0 ? ok : "3 sütuna dengeli yerleşmesi için 3, 6 ya da 9 özellik gerekiyor"), kural: (s) => (s.sayi >= 6 ? 2.5 : 1.2) },

  // ---- Adımlar, rakamlar (tek aday: seçim gerekmez)
  { id: "adim_numara", section: "adimlar", file: "hyperui/feature-grids-5", kutuphane: "HyperUI", ad: "Numaralı adımlar", kaynak: "Feature grids: Numbered steps",
    olcut: "Bir işin sırayla yapılan 2–4 adımı; her adımda kısa bir açıklama.", uygun: () => ok, kural: () => 1 },
  { id: "rakam_kutu", section: "rakamlar", file: "hyperui/stats-1", kutuphane: "HyperUI", ad: "Çerçeveli rakamlar", kaynak: "Stats: Centered title with bordered stats",
    olcut: "Öne çıkan 2–4 sayı ve her birinin altında kısa bir etiket.", uygun: () => ok, kural: () => 1 },

  // ---- Grafik (Charts.css: yalnızca CSS, JavaScript yok)
  { id: "grafik_sutun", section: "grafik", file: null, kutuphane: "Charts.css", ad: "Dikey sütunlar", kaynak: "Column chart",
    olcut: "Az sayıda (3–8) kısa etiketli kategori ya da dönem birbiriyle karşılaştırılıyor.",
    uygun: (s) => (s.enUzunEtiket <= 14 ? ok : "etiketler sütun altına sığmayacak kadar uzun"), kural: () => 2 },
  { id: "grafik_cubuk", section: "grafik", file: null, kutuphane: "Charts.css", ad: "Yatay çubuklar", kaynak: "Bar chart",
    olcut: "Etiketler uzun (kategori ya da ürün adları) ya da büyükten küçüğe bir sıralama gösteriliyor.",
    uygun: () => ok, kural: (s) => (s.enUzunEtiket > 12 ? 2.5 : 1) },
  { id: "grafik_alan", section: "grafik", file: null, kutuphane: "Charts.css", ad: "Alan grafiği", kaynak: "Area chart",
    olcut: "Veriler zaman içindeki bir değişimi (aylar, yıllar, haftalar) gösteriyor; eğilim tek tek değerlerden önemli.",
    uygun: (s) => (s.sayi >= 3 ? ok : "en az 3 değer gerekiyor"), kural: (s) => (s.zamanSerisi ? 3 : 0.8) },

  // ---- Fiyatlar
  { id: "fiyat_iki", section: "fiyatlar", file: "hyperui/pricing-1", kutuphane: "HyperUI", ad: "İki paket, biri öne çıkan", kaynak: "Pricing: Options with features",
    olcut: "Tam iki paket var ve biri öne çıkarılıyor; kısa özellik listeleri.",
    uygun: (s) => (s.sayi === 2 ? ok : "tam 2 paket gerekiyor"), kural: (s) => (s.oneCikan ? 2.5 : 1.5) },
  { id: "fiyat_coklu", section: "fiyatlar", file: "hyperui/pricing-2", kutuphane: "HyperUI", ad: "Açıklamalı paket kartları", kaynak: "Pricing: Tiers with description",
    olcut: "3–4 paket var ya da paketlerin açıklaması ve uzun 'dahil olanlar' listesi var.",
    uygun: (s) => (s.sayi >= 2 ? ok : "en az 2 paket gerekiyor"), kural: (s) => (s.sayi >= 3 || s.aciklama ? 2.5 : 1) },

  { id: "fiyat_sutun", section: "fiyatlar", file: "meraki/pricing-Popular", kutuphane: "Meraki UI", ad: "Kutusuz yan yana sütunlar", kaynak: "Pricing: Popular",
    olcut: "3–4 paket; her pakette açıklama ve özellik listesi var; öne çıkan paket koyu zeminle ayrılsın; sade, kutusuz karşılaştırma.",
    uygun: (s) => (s.sayi >= 2 && s.sayi <= 4 ? ok : "2–4 paket için uygun"), kural: (s) => (s.sayi >= 3 && s.aciklama ? 2.2 : 1) },

  // ---- Sık sorulanlar
  { id: "sss_kutu", section: "sss", file: "hyperui/faqs-1", kutuphane: "HyperUI", ad: "Kutulu sorular", kaynak: "FAQs: Base with chevrons",
    olcut: "Az soru (3–5) ve kısa cevaplar; sade, samimi ton.", uygun: () => ok, kural: (s) => (s.sayi <= 5 && s.ortCevap < 160 ? 2 : 1) },
  { id: "sss_cizgi", section: "sss", file: "hyperui/faqs-2", kutuphane: "HyperUI", ad: "Çizgiyle ayrılmış sorular", kaynak: "FAQs: Divided with chevrons",
    olcut: "Çok soru (6 ve üzeri) ya da uzun cevaplar; belge gibi sıkı ve kurumsal bir görünüm.", uygun: () => ok, kural: (s) => (s.sayi >= 6 || s.ortCevap >= 160 ? 2.5 : 1) },
  { id: "sss_serit", section: "sss", file: "hyperui/faqs-3", kutuphane: "HyperUI", ad: "Sol şeritli paneller", kaynak: "FAQs: Background",
    olcut: "Az ama önemli sorular; her soru ayrı bir panelde vurgulanmalı.", uygun: (s) => (s.sayi <= 6 ? ok : "en fazla 6 soru için uygun"), kural: (s) => (s.sayi <= 4 ? 1.5 : 0.8) },

  { id: "sss_izgara", section: "sss", file: "meraki/faq-Grid", kutuphane: "Meraki UI", ad: "Açık soru-cevap ızgarası", kaynak: "FAQ: Grid",
    olcut: "Cevaplar kısa (bir-iki cümle) ve hepsi tıklamadan görünmeli; 3, 6 ya da 9 soru; hızlı taranacak bilgiler.",
    uygun: (s) => (s.ortCevap <= 200 ? ok : "cevaplar açık ızgara için uzun"), kural: (s) => (s.ortCevap < 100 && s.sayi % 3 === 0 ? 2.6 : 1) },

  // ---- Çağrı
  { id: "cagri_serit", section: "cagri", file: "hyperui/ctas-5", kutuphane: "HyperUI", ad: "Kompakt koyu şerit", kaynak: "CTAs: Banner",
    olcut: "Kısa başlık ve tek düğme; sayfa sonunda hızlı bir hatırlatma.", uygun: (s) => (s.gorsel ? "görsel verildi ama bu bileşen görsel gösteremiyor" : ok), kural: (s) => (s.dugme <= 1 && s.metinUzunluk < 120 ? 2.5 : 1) },
  { id: "cagri_koyu", section: "cagri", file: "hyperui/ctas-7", kutuphane: "HyperUI", ad: "Tam genişlik koyu bant", kaynak: "CTAs: Dark band",
    olcut: "İki düğme var (ör. 'dene' ve 'incele'); güçlü, ortalanmış bir kapanış.", uygun: (s) => (s.gorsel ? "görsel verildi ama bu bileşen görsel gösteremiyor" : ok), kural: (s) => (s.dugme === 2 ? 2.5 : 1.2) },
  { id: "cagri_gorsel", section: "cagri", file: "hyperui/ctas-1", kutuphane: "HyperUI", ad: "Görselle ikiye bölünmüş", kaynak: "CTAs: Split with image",
    olcut: "Çağrıyı destekleyen bir görsel ve güven veren kısa bir not var; açıklama metni uzun.",
    uygun: (s) => (s.gorsel ? ok : "görsel gerekiyor"), kural: (s) => (s.gorsel ? 3 : 0) },

  { id: "cagri_orta", section: "cagri", file: "meraki/cta-Simple", kutuphane: "Meraki UI", ad: "Ortalanmış, açık zemin", kaynak: "CTA: Simple",
    olcut: "Tek düğme; sakin, açık zeminli bir kapanış; bir-iki cümlelik açıklama.", uygun: (s) => (s.gorsel ? "görsel verildi ama bu bileşen görsel gösteremiyor" : ok), kural: (s) => (s.dugme <= 1 ? 2.2 : 1) },
  { id: "cagri_kart", section: "cagri", file: "meraki/cta-Card", kutuphane: "Meraki UI", ad: "Fotoğraflı kart", kaynak: "CTA: Card",
    olcut: "Çağrıyı destekleyen bir fotoğraf var; tek düğme; açıklama metni uzunca.", uygun: (s) => (s.gorsel ? ok : "görsel gerekiyor"), kural: (s) => (s.gorsel && s.dugme <= 1 ? 2.8 : 1.5) },

  // ---- Alt bilgi
  { id: "alt_orta", section: "alt", file: "hyperui/footers-2", kutuphane: "HyperUI", ad: "Ortalanmış", kaynak: "Footers: Centered",
    olcut: "Az bağlantı (5 ya da daha az); sade, tek odaklı site.", uygun: () => ok, kural: (s) => (s.baglanti <= 5 && !s.iletisim ? 2 : 1) },
  { id: "alt_satir", section: "alt", file: "hyperui/footers-3", kutuphane: "HyperUI", ad: "Tek satır", kaynak: "Footers: Row",
    olcut: "5 ya da daha fazla bağlantı; ürün ya da yazılım sitesi.", uygun: () => ok, kural: (s) => (s.baglanti >= 5 ? 2 : 1) },
  { id: "alt_ince", section: "alt", file: "hyperui/footers-6", kutuphane: "HyperUI", ad: "İnce şerit", kaynak: "Footers: Slim with back to top",
    olcut: "Çok az bağlantı (0–3); tek sayfalık, en sade görünüm.", uygun: (s) => (s.baglanti <= 4 ? ok : "en fazla 4 bağlantı sığar"), kural: (s) => (s.baglanti <= 3 && !s.iletisim ? 1.8 : 0.5) },
  { id: "alt_iletisim", section: "alt", file: "hyperui/footers-5", kutuphane: "HyperUI", ad: "Adres ve iletişimli", kaynak: "Footers: Company info",
    olcut: "Adres, çalışma saatleri ya da e-posta var; fiziksel ya da yerel işletme.", uygun: (s) => (s.iletisim ? ok : "adres, saat ya da e-posta gerekiyor"), kural: (s) => (s.iletisim ? 3 : 0) },
];

export const byId = Object.fromEntries(CATALOG.map((c) => [c.id, c]));
export const candidatesFor = (section) => CATALOG.filter((c) => c.section === section);
