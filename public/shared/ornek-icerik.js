// Bileşen havuzu sayfasındaki önizlemeler için örnek içerik (bir kahveci). Fotoğraflar kodla üretilmiş soyut yer tutuculardır.
const bag = (etiket, adres = "#") => ({ etiket, adres });
export const ORNEK_ICERIK = {
  marka: "Moda Kahve",
  menu: [bag("Menü", "#ozellikler"), bag("Hikâyemiz", "#zaman"), bag("Sık sorulanlar", "#sss"), bag("İletişim", "#cagri")],
  dugme: bag("Sipariş ver", "#cagri"),
  giris: { baslik: "Her sabah taze kavrulmuş kahve", vurgu: "taze kavrulmuş", metin: "Moda'da küçük bir dükkân: kendi kavurduğumuz çekirdekler, ev yapımı tatlılar ve oturup kalmak isteyeceğin bir köşe.", birincil: bag("Menüye bak", "#ozellikler"), ikincil: bag("Yol tarifi al"), gorsel: "/ornek/foto-3.jpg", gorsel_aciklama: "Kahve dükkânının içi" },
  ozellikler: { baslik: "Neden buraya geliyorlar?", metin: "Küçük partiler hâlinde kavuruyor, her şeyi kendi mutfağımızda yapıyoruz.", liste: [
    { baslik: "Haftalık kavurma", metin: "Çekirdekleri her hafta küçük partiler hâlinde kavuruyoruz." },
    { baslik: "Ev yapımı tatlılar", metin: "Kek ve kurabiyeler her sabah kendi mutfağımızda pişiyor." },
    { baslik: "Çalışmaya uygun", metin: "Prizli masalar ve sessiz bir arka salon." },
    { baslik: "Bitkisel süt", metin: "Bütün kahveleri yulaf ya da badem sütüyle de hazırlıyoruz." }] },
  adimlar: { baslik: "Paket sipariş nasıl verilir?", metin: "Üç adımda kahven hazır.", liste: [
    { baslik: "Menüden seç", metin: "Kahveni ve yanına istediğini belirle." },
    { baslik: "Mesajla yaz", metin: "Telefonla ya da mesajla siparişini ilet." },
    { baslik: "Gel al", metin: "Hazır olduğunda sana haber veriyoruz." }] },
  rakamlar: { baslik: "Rakamlarla", metin: "Beş yıldır aynı köşedeyiz.", liste: [{ deger: "12", etiket: "çeşit kahve" }, { deger: "5", etiket: "yıldır buradayız" }, { deger: "40", etiket: "kişilik salon" }] },
  grafik: { baslik: "Haftalık satış", metin: "Son altı ayda satılan fincan sayısı, geçen yılın aynı dönemiyle.", birim: "fincan", seriler: ["Bu yıl", "Geçen yıl"], veriler: [
    { etiket: "Oca", deger: 820, deger2: 640 }, { etiket: "Şub", deger: 910, deger2: 700 }, { etiket: "Mar", deger: 1040, deger2: 760 },
    { etiket: "Nis", deger: 1180, deger2: 880 }, { etiket: "May", deger: 1320, deger2: 990 }, { etiket: "Haz", deger: 1460, deger2: 1050 }] },
  galeri: { baslik: "Dükkândan", metin: "", liste: [1, 2, 3, 4, 5, 6].map((i) => ({ gorsel: `/ornek/foto-${i}.jpg`, aciklama: `Dükkândan bir köşe ${i}` })) },
  yorumlar: { baslik: "Müdavimler ne diyor?", metin: "", liste: [
    { alinti: "Mahallede kahvesini gerçekten önemseyen tek yer.", ad: "Elif", unvan: "Komşu", gorsel: "/ornek/kisi-1.jpg" },
    { alinti: "Arka salon çalışmak için harika, kahve hep sıcak.", ad: "Can", unvan: "Serbest tasarımcı", gorsel: "/ornek/kisi-2.jpg" },
    { alinti: "Havuçlu kekleri için bile gelinir.", ad: "Deniz", unvan: "Öğretmen", gorsel: "/ornek/kisi-3.jpg" }] },
  ekip: { baslik: "Ekibimiz", metin: "Kahveni hazırlayanlar.", liste: [
    { ad: "Ayşe", unvan: "Kavurmacı", metin: "Çekirdekleri seçer ve kavurur.", gorsel: "/ornek/kisi-1.jpg" },
    { ad: "Mert", unvan: "Barista", metin: "Sabah vardiyasının yüzü.", gorsel: "/ornek/kisi-2.jpg" },
    { ad: "Zeynep", unvan: "Pastacı", metin: "Tatlıların hepsi ondan.", gorsel: "/ornek/kisi-3.jpg" },
    { ad: "Ali", unvan: "Barista", metin: "Akşamları burada.", gorsel: "/ornek/kisi-4.jpg" }] },
  fiyatlar: { baslik: "Çekirdek aboneliği", metin: "Her ay kapına taze çekirdek.", liste: [
    { ad: "Aylık 250 g", fiyat: "320 TL", donem: "/ay", aciklama: "Tek kişilik demleme için", ozellikler: ["Her ay farklı çekirdek", "Öğütme seçeneği"], dugme: bag("Seç") },
    { ad: "Aylık 500 g", fiyat: "580 TL", donem: "/ay", aciklama: "Ev ve ofis için", ozellikler: ["Her ay iki çekirdek", "Öğütme seçeneği", "Ücretsiz kargo"], one_cikan: true, dugme: bag("Seç") },
    { ad: "Aylık 1 kg", fiyat: "1.050 TL", donem: "/ay", aciklama: "Ofisler için", ozellikler: ["Dört çekirdek", "Ücretsiz kargo"], dugme: bag("Seç") }] },
  sss: { baslik: "Sık sorulanlar", metin: "", liste: [
    { soru: "Rezervasyon yapıyor musunuz?", cevap: "Altı kişi ve üzeri gruplar için bir gün önceden haber vermeniz yeterli." },
    { soru: "Vegan seçenek var mı?", cevap: "Bütün kahveleri bitkisel sütle hazırlıyoruz; vegan tatlı her gün değişiyor." },
    { soru: "Evcil hayvanımla gelebilir miyim?", cevap: "Evet, bahçe bölümünde dostlarınızı ağırlıyoruz." },
    { soru: "Kart geçiyor mu?", cevap: "Bütün kartlar ve temassız ödeme geçerli." }] },
  cagri: { baslik: "Bir kahve içmeye gel", metin: "Hafta içi 08:00'de, hafta sonu 09:00'da açıyoruz.", birincil: bag("Yol tarifi al"), ikincil: bag("Bizi ara", "tel:+905551234567"), gorsel: "/ornek/foto-2.jpg", gorsel_aciklama: "Dükkânın önü" },
  alt: { metin: "© 2026 Moda Kahve", baglantilar: [bag("Menü", "#ozellikler"), bag("Sık sorulanlar", "#sss"), bag("İletişim", "#cagri")], adres: "Moda Cad. 12, Kadıköy", saatler: "Her gün 08:00–22:00", eposta: "merhaba@modakahve.com" },
  butonlar: { birincil: bag("Menüye bak", "#ozellikler"), ikincil: bag("Yol tarifi al") },
  ayirici: { baslik: "Menümüz" },
  baslikBlok: { baslik: "Bu haftanın çekirdeği", metin: "Etiyopya Yirgacheffe: açık kavrum, çiçeksi ve limonlu.", birincil: bag("Sipariş ver"), ikincil: bag("Tadım notları") },
  duyuru: { metin: "Cumartesi kahve atölyesinde son 4 yer.", baglanti: bag("Yerini ayırt") },
  ilerleme: { baslik: "Yeni kavurma makinesi", metin: "Mahalleden topladığımız destekle hedefe yaklaşıyoruz.", liste: [{ etiket: "Toplanan destek", deger: 68 }, { etiket: "Gönüllü katkı", deger: 45 }, { etiket: "Kurulum", deger: 20 }] },
  zaman: { baslik: "Hikâyemiz", metin: "Beş yılda küçük bir köşeden mahallenin kahvecisine.", liste: [
    { tarih: "2021", baslik: "İlk dükkân", metin: "Moda'da altı masalık bir köşe." },
    { tarih: "2023", baslik: "Kavurma atölyesi", metin: "Kendi çekirdeğimizi kavurmaya başladık." },
    { tarih: "2025", baslik: "Arka salon", metin: "Çalışanlar için sessiz bir salon açtık." }] },
};

// Grafik türüne göre örnek veri: pay grafikleri bir bütünün dilimlerini, radar birkaç ölçütü ister
export const ORNEK_GRAFIKLER = {
  pay: { baslik: "Satışların dağılımı", metin: "Geçen ay satılan içeceklerin payı.", birim: "%", veriler: [
    { etiket: "Filtre kahve", deger: 34 }, { etiket: "Espresso bazlı", deger: 29 }, { etiket: "Soğuk demleme", deger: 16 }, { etiket: "Çay", deger: 12 }, { etiket: "Tatlı", deger: 9 }] },
  radar: { baslik: "Tadım profili", metin: "İki çekirdeğin tadım puanları (10 üzerinden).", birim: "puan", seriler: ["Etiyopya", "Brezilya"], veriler: [
    { etiket: "Asidite", deger: 8, deger2: 5 }, { etiket: "Gövde", deger: 5, deger2: 8 }, { etiket: "Tatlılık", deger: 7, deger2: 7 },
    { etiket: "Aroma", deger: 9, deger2: 6 }, { etiket: "Ağızda kalış", deger: 6, deger2: 7 }] },
};
