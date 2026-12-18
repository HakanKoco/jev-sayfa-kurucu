// Garaj için sektör şablonları: kullanıcı yalnızca site adını, sektörünü ve ana başlığını yazar; geri kalan bölümler
// buradaki sabit örnek metinlerle gelir ve önizlemede tıklanarak değiştirilir. Bu metinleri model yazmaz.
// Örnek metin olarak kalan her alan arayüzde işaretlenir ve indirmeden önce uyarılır.
// Sayı ve fiyat içeren bölümler (rakamlar, fiyatlar) gerçek bilgi gerektirdiği için başlangıçta kapalıdır.

import { GRAFIK_KONULARI } from "./grafik-konulari.js";

const bag = (etiket, adres) => ({ etiket, adres });
const oge = (baslik, metin) => ({ baslik, metin });
const soru = (s, c) => ({ soru: s, cevap: c });
const rakam = (deger, etiket) => ({ deger, etiket });
const paket = (ad, fiyat, donem, aciklama, ozellikler, one_cikan = false) => ({ ad, fiyat, donem, aciklama, ozellikler, one_cikan, dugme: bag("Seç", "#cagri") });

export const SEKTORLER = [
  {
    id: "kafe",
    menuAdi: "Menü",
    ad: "Kafe, restoran ya da fırın",
    ornekBaslik: "Mahallenin kahvesi",
    metin: "Her sabah taze demlenen kahve, gün içinde ev yapımı tatlılar ve oturup kalmak isteyeceğin bir köşe.",
    birincil: bag("Menüye bak", "#ozellikler"),
    ikincil: bag("Paket sipariş", "#adimlar"),
    ozellikler: { baslik: "Neden buraya geliyorlar?", liste: [oge("Haftalık kavrulan çekirdek", "Kahveyi her hafta küçük partiler hâlinde kavuruyoruz."), oge("Ev yapımı tatlılar", "Kek ve kurabiyeler her sabah kendi mutfağımızda pişiyor."), oge("Çalışmaya uygun masalar", "Prizli masalar ve sessiz bir arka salon.")] },
    adimlar: { baslik: "Paket sipariş nasıl verilir?", liste: [oge("Menüden seç", "Kahveni ve yanına istediğini belirle."), oge("Mesajla yaz", "Telefonla ya da mesajla siparişini ilet."), oge("Hazır olunca gel al", "Hazırlandığında sana haber veriyoruz.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Rezervasyon yapıyor musunuz?", "Altı kişi ve üzeri gruplar için bir gün önceden haber vermeniz yeterli."), soru("Vegan seçenek var mı?", "Bütün kahveleri bitkisel sütle de hazırlıyoruz; vegan tatlı seçeneği her gün değişiyor."), soru("Evcil hayvanımla gelebilir miyim?", "Evet, bahçe bölümünde dostlarınızı ağırlıyoruz.")] },
    cagri: { baslik: "Bir kahve içmeye gel", metin: "Hafta içi 08:00'de, hafta sonu 09:00'da açıyoruz.", birincil: bag("Yol tarifi al", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("12", "çeşit kahve"), rakam("3", "günlük tatlı"), rakam("40", "kişilik oturma alanı")] },
    fiyatlar: { baslik: "Çekirdek aboneliği", liste: [paket("Aylık 250 g", "320 TL", "/ay", "Tek kişilik demleme için", ["Her ay farklı bir çekirdek", "Öğütme seçeneği"]), paket("Aylık 500 g", "580 TL", "/ay", "Ev ve ofis için", ["Her ay iki çekirdek", "Öğütme seçeneği", "Ücretsiz kargo"], true)] },
  },
  {
    id: "yazilim",
    menuAdi: "Özellikler",
    ad: "Yazılım, uygulama ya da dijital hizmet",
    ornekBaslik: "Faturanı otuz saniyede kes",
    metin: "Kurulum gerektirmeyen, telefondan da çalışan sade bir araç. Bir hafta ücretsiz dene, beğenmezsen hiçbir şey ödeme.",
    birincil: bag("Ücretsiz dene", "#cagri"),
    ikincil: bag("Fiyatları gör", "#fiyatlar"),
    ozellikler: { baslik: "Neler yapabilirsin?", liste: [oge("Hazır şablonlar", "Sık kullandığın kalemleri bir kez kaydet, sonra tek dokunuşla ekle."), oge("Otomatik hatırlatma", "Vadesi geçen ödemeler için müşterine kibar bir e-posta gider."), oge("Dışa aktarma", "Kayıtlarını istediğin zaman tablo olarak indir."), oge("Ekip erişimi", "Muhasebecine yalnızca görme yetkisi ver.")] },
    adimlar: { baslik: "Nasıl başlarsın?", liste: [oge("Hesap aç", "E-posta adresinle bir dakikada kaydol."), oge("Bilgilerini gir", "Şirket bilgilerini ve logonu bir kez ekle."), oge("İlk işini yap", "Hazır şablonlardan biriyle hemen başla.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Deneme süresinde kart bilgisi istiyor musunuz?", "Hayır, deneme için yalnızca e-posta adresin yeterli."), soru("Verilerim nerede saklanıyor?", "Verilerin Türkiye'deki sunucularda, şifreli olarak saklanıyor."), soru("İstediğim zaman bırakabilir miyim?", "Evet, aboneliğini tek tıkla iptal edebilir ve verilerini indirebilirsin.")] },
    cagri: { baslik: "Bir hafta ücretsiz dene", metin: "Kart bilgisi gerekmez; beğenmezsen hesabın kendiliğinden kapanır.", birincil: bag("Hesap aç", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("1.200", "aktif kullanıcı"), rakam("30 sn", "ortalama işlem süresi"), rakam("%99,9", "çalışma süresi")] },
    fiyatlar: { baslik: "Fiyatlar", liste: [paket("Başlangıç", "0 TL", "/ay", "Ayda 10 işleme kadar", ["Hazır şablonlar", "E-posta desteği"]), paket("Profesyonel", "249 TL", "/ay", "Sınırsız işlem", ["Otomatik hatırlatma", "Ekip erişimi", "Öncelikli destek"], true)] },
  },
  {
    id: "saglik",
    menuAdi: "Bölümler",
    ad: "Klinik, sağlık ya da terapi",
    ornekBaslik: "Randevunu beklemeden al",
    metin: "Uzman kadromuzla hafta içi her gün hizmet veriyoruz. Randevunu çevrim içi alabilir, sonuçlarını buradan takip edebilirsin.",
    birincil: bag("Randevu al", "#cagri"),
    ikincil: bag("Bölümlerimiz", "#ozellikler"),
    ozellikler: { baslik: "Bölümlerimiz", liste: [oge("Genel muayene", "Yıllık kontroller ve ilk değerlendirme."), oge("Fizik tedavi", "Kişiye özel egzersiz ve tedavi planı."), oge("Beslenme danışmanlığı", "Uzman diyetisyenle düzenli görüşmeler.")] },
    adimlar: { baslik: "Randevu nasıl alınır?", liste: [oge("Bölümü seç", "İhtiyacına uygun bölümü belirle."), oge("Saatini ayır", "Uygun gün ve saatlerden birini seç."), oge("Onayını al", "Randevu bilgilerin telefonuna mesajla gelir.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Anlaşmalı olduğunuz sigortalar hangileri?", "Güncel listeyi randevu sırasında sizinle paylaşıyoruz."), soru("Randevumu nasıl iptal ederim?", "Randevudan en az bir gün önce bizi aramanız yeterli."), soru("Otopark var mı?", "Binanın arka tarafında hastalarımıza ayrılmış bir otopark var.")] },
    cagri: { baslik: "Randevunu şimdi al", metin: "Hafta içi 09:00–18:00 arasında hizmet veriyoruz.", birincil: bag("Randevu al", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("8", "uzman"), rakam("5", "bölüm"), rakam("6", "gün açığız")] },
    fiyatlar: { baslik: "Muayene ücretleri", liste: [paket("İlk muayene", "900 TL", "", "45 dakika", ["Değerlendirme", "Tedavi planı"]), paket("Kontrol", "500 TL", "", "20 dakika", ["İlerleme takibi"])] },
  },
  {
    id: "spor",
    menuAdi: "Gruplar",
    ad: "Spor kulübü, salon ya da okul",
    ornekBaslik: "Sahaya çıkmak için hiç geç değil",
    metin: "Her yaş ve seviyeye göre gruplar, lisanslı antrenörler ve ilk antrenmanı ücretsiz deneme imkânı.",
    birincil: bag("Deneme antrenmanı", "#cagri"),
    ikincil: bag("Grupları gör", "#ozellikler"),
    ozellikler: { baslik: "Gruplarımız", liste: [oge("Başlangıç", "Temel teknik, kondisyon ve oyun keyfi."), oge("Orta seviye", "Taktik çalışmalar ve hazırlık maçları."), oge("İleri seviye", "Yoğun program ve resmî müsabakalar."), oge("Bireysel çalışma", "Antrenörle birebir, kendi hızında ilerle.")] },
    adimlar: { baslik: "Kayıt nasıl olur?", liste: [oge("Deneme antrenmanına gel", "İlk antrenman ücretsiz; grubu ve antrenörü tanı."), oge("Seviye belirleme", "Antrenör sana uygun grubu önerir."), oge("Kaydını tamamla", "Formu doldur, programına başla.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Yanımda ne getirmeliyim?", "Spor kıyafeti, uygun ayakkabı ve bir şişe su yeterli."), soru("Yağmurda antrenman olur mu?", "Kapalı alanımızda program aksamadan devam ediyor."), soru("Kardeş indirimi var mı?", "İkinci kayıtta aylık ücretten indirim yapıyoruz.")] },
    cagri: { baslik: "İlk antrenman bizden", metin: "Programımızı görmek için bir gün gel, sahada tanışalım.", birincil: bag("Yerini ayırt", "#") },
    rakamlar: { baslik: "Bu sezon", liste: [rakam("180", "sporcu"), rakam("9", "antrenör"), rakam("42", "oynanan maç")] },
    fiyatlar: { baslik: "Aylık ücretler", liste: [paket("Haftada 2 gün", "1.200 TL", "/ay", "Başlangıç için", ["Haftada 2 antrenman", "Sezon sonu turnuvası"]), paket("Haftada 3 gün", "1.650 TL", "/ay", "Düzenli gelişim için", ["Haftada 3 antrenman", "Hafta sonu maçları", "Forma"], true)] },
  },
  {
    id: "egitim",
    menuAdi: "Programlar",
    ad: "Kurs, okul ya da özel ders",
    ornekBaslik: "Sınava kendi hızında hazırlan",
    metin: "Küçük sınıflar, haftalık deneme sınavları ve her öğrenciye ayrılan birebir görüşme saatleri.",
    birincil: bag("Ücretsiz deneme dersi", "#cagri"),
    ikincil: bag("Programlar", "#ozellikler"),
    ozellikler: { baslik: "Programlarımız", liste: [oge("Hafta sonu grubu", "Cumartesi ve pazar, toplam on iki saat."), oge("Hafta içi akşam", "Okul sonrası, haftada üç akşam."), oge("Birebir ders", "Eksik konulara odaklanan kişisel program.")] },
    adimlar: { baslik: "Nasıl başlarsın?", liste: [oge("Seviye tespit", "Kısa bir sınavla nereden başlayacağını belirliyoruz."), oge("Program seçimi", "Sana uygun saat ve grubu birlikte seçiyoruz."), oge("Düzenli takip", "Her ay veliyle ilerleme görüşmesi yapıyoruz.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Sınıflar kaç kişilik?", "Sınıflarımız en fazla on iki öğrenciden oluşuyor."), soru("Kaçırdığım dersi telafi edebilir miyim?", "Evet, aynı hafta başka bir grupta telafi yapabilirsin."), soru("Ücretler taksitle ödenebilir mi?", "Dönem ücretini aylık taksitlerle ödeyebilirsin.")] },
    cagri: { baslik: "Bir dersimize ücretsiz katıl", metin: "Öğretmenlerimizle tanış, sınıfı gör, sonra karar ver.", birincil: bag("Deneme dersi ayırt", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("12", "kişilik sınıflar"), rakam("15", "öğretmen"), rakam("4", "haftada deneme sınavı")] },
    fiyatlar: { baslik: "Dönem ücretleri", liste: [paket("Hafta sonu", "4.500 TL", "/ay", "Haftada 12 saat", ["Deneme sınavları", "Ders notları"]), paket("Birebir", "750 TL", "/saat", "Kişisel program", ["Esnek saatler", "Veli görüşmesi"])] },
  },
  {
    id: "guzellik",
    menuAdi: "Hizmetler",
    ad: "Kuaför, güzellik ya da bakım",
    ornekBaslik: "Sakin bir saat, özenli bir bakım",
    metin: "Randevulu çalışıyoruz; bekleme yok, acele yok. Her ziyarette kullandığımız ürünleri sana açıkça anlatıyoruz.",
    birincil: bag("Randevu al", "#cagri"),
    ikincil: bag("Hizmetler", "#ozellikler"),
    ozellikler: { baslik: "Hizmetlerimiz", liste: [oge("Saç kesimi ve bakım", "Yüz şekline ve saç yapına göre kesim."), oge("Renklendirme", "Doğal tonlar ve ölçülü işlemler."), oge("Cilt bakımı", "Cilt tipine göre seçilen ürünlerle bakım.")] },
    adimlar: { baslik: "Randevu nasıl alınır?", liste: [oge("Hizmeti seç", "Ne istediğini kısaca yaz."), oge("Saatini belirle", "Uygun saatlerden birini seç."), oge("Hatırlatma al", "Randevundan bir gün önce mesaj gelir.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Randevusuz gelebilir miyim?", "Yalnızca randevulu çalışıyoruz; böylece kimse beklemiyor."), soru("Hangi ürünleri kullanıyorsunuz?", "Kullandığımız ürünlerin adlarını işlemden önce sizinle paylaşıyoruz."), soru("Randevumu değiştirebilir miyim?", "En az altı saat önce haber vermeniz yeterli.")] },
    cagri: { baslik: "Kendine bir saat ayır", metin: "Salı–cumartesi 10:00–20:00 arasındayız.", birincil: bag("Randevu al", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("6", "uzman"), rakam("10", "yıllık deneyim"), rakam("5", "gün açığız")] },
    fiyatlar: { baslik: "Fiyatlar", liste: [paket("Kesim", "600 TL", "", "Yıkama ve fön dahil", ["Danışma"]), paket("Bakım paketi", "1.400 TL", "", "Kesim, bakım ve fön", ["Danışma", "Bakım maskesi"], true)] },
  },
  {
    id: "etkinlik",
    menuAdi: "Program",
    ad: "Etkinlik, festival ya da organizasyon",
    ornekBaslik: "Üç gün, iki sahne, tek şehir",
    metin: "Ağustosun son hafta sonu, şehrin tam ortasında. Programı gör, biletini erkenden al.",
    birincil: bag("Bilet al", "#fiyatlar"),
    ikincil: bag("Program", "#ozellikler"),
    ozellikler: { baslik: "Programda neler var?", liste: [oge("Ana sahne", "Akşamları sevilen gruplarla konserler."), oge("Küçük sahne", "Gün boyu yeni isimler ve akustik setler."), oge("Atölyeler", "Çocuklar ve yetişkinler için gündüz etkinlikleri.")] },
    adimlar: { baslik: "Alana nasıl gelinir?", liste: [oge("Biletini al", "Biletin telefonuna gelir, çıktı gerekmez."), oge("Ulaşımını seç", "Etkinlik günleri ek seferler konuyor."), oge("Girişte okut", "Kapıda biletinin kodunu göstermen yeterli.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Çocuklar ücretli mi?", "On iki yaş altı çocuklar yetişkin eşliğinde ücretsiz giriyor."), soru("Alana yiyecek getirebilir miyim?", "Kapalı ambalajlı yiyecek ve boş su şişesi getirebilirsin."), soru("Biletimi devredebilir miyim?", "Etkinlikten bir gün öncesine kadar biletini başkasına aktarabilirsin.")] },
    cagri: { baslik: "Erken bilet bitmeden", metin: "Erken bilet fiyatları sınırlı sayıda.", birincil: bag("Bilet al", "#fiyatlar") },
    rakamlar: { baslik: "Geçen yıl", liste: [rakam("18.000", "katılımcı"), rakam("42", "sanatçı"), rakam("3", "gün")] },
    fiyatlar: { baslik: "Biletler", liste: [paket("Günlük", "450 TL", "", "Tek gün giriş", ["İki sahne", "Atölyeler"]), paket("Kombine", "1.100 TL", "", "Üç gün giriş", ["İki sahne", "Atölyeler", "Hızlı giriş"], true)] },
  },
  {
    id: "dukkan",
    menuAdi: "Ürünler",
    ad: "Mağaza, atölye ya da el yapımı ürünler",
    ornekBaslik: "Elde yapılır, yıllarca kullanılır",
    metin: "Her ürünü atölyemizde küçük sayılarda üretiyoruz. Siparişe göre kişiselleştirme yapıyor, kargoyla gönderiyoruz.",
    birincil: bag("Ürünleri gör", "#ozellikler"),
    ikincil: bag("Sipariş nasıl verilir?", "#adimlar"),
    ozellikler: { baslik: "Ürünlerimiz", liste: [oge("Deri cüzdanlar", "Bitkisel tabaklanmış deriden, el dikişli."), oge("Çantalar", "Günlük kullanıma dayanıklı, sade tasarım."), oge("Kişiye özel", "Baş harf ya da kısa bir not işletebiliriz.")] },
    adimlar: { baslik: "Sipariş nasıl verilir?", liste: [oge("Ürünü seç", "Renk ve ölçüyü belirle."), oge("Bize yaz", "Kişiselleştirme isteğini mesajla ilet."), oge("Kargoya verelim", "Hazırlandığında takip numarası gönderiyoruz.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Sipariş ne kadar sürede hazırlanır?", "Kişiye özel ürünler bir hafta içinde kargoya veriliyor."), soru("İade kabul ediyor musunuz?", "Kişiselleştirilmemiş ürünlerde on dört gün içinde iade alıyoruz."), soru("Atölyeyi ziyaret edebilir miyim?", "Cumartesi günleri randevuyla atölyemize gelebilirsin.")] },
    cagri: { baslik: "Kendi ürününü tasarla", metin: "Aklındakini yaz, birlikte şekillendirelim.", birincil: bag("Bize yaz", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("2.000+", "gönderilen ürün"), rakam("7", "gün içinde kargo"), rakam("14", "gün iade süresi")] },
    fiyatlar: { baslik: "Fiyatlar", liste: [paket("Cüzdan", "850 TL", "", "Bitkisel tabaklanmış deri", ["El dikişi", "Baş harf işleme"]), paket("Çanta", "2.400 TL", "", "Günlük kullanım", ["El dikişi", "Ayarlanabilir askı"], true)] },
  },
  {
    id: "hizmet",
    menuAdi: "Hizmetler",
    ad: "Danışmanlık, hukuk ya da profesyonel hizmet",
    ornekBaslik: "İşini büyütürken yanında olalım",
    metin: "Küçük ve orta ölçekli işletmelere açık, anlaşılır ve zamanında danışmanlık veriyoruz.",
    birincil: bag("Ön görüşme ayarla", "#cagri"),
    ikincil: bag("Hizmetler", "#ozellikler"),
    ozellikler: { baslik: "Hizmetlerimiz", liste: [oge("Şirket kuruluşu", "Kuruluş belgeleri ve ilk kayıtlar."), oge("Sözleşmeler", "Hazırlama, inceleme ve görüşme desteği."), oge("Düzenli danışmanlık", "Aylık görüşmelerle sürekli destek.")] },
    adimlar: { baslik: "Nasıl çalışıyoruz?", liste: [oge("Ön görüşme", "İhtiyacını yarım saatlik bir görüşmede dinliyoruz."), oge("Teklif", "Kapsamı ve ücreti yazılı olarak iletiyoruz."), oge("Takip", "Her adımda seni bilgilendiriyoruz.")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("Ön görüşme ücretli mi?", "İlk yarım saatlik görüşme ücretsiz."), soru("Çevrim içi görüşme yapıyor musunuz?", "Evet, görüşmeleri görüntülü olarak da yapabiliyoruz."), soru("Ücretlendirme nasıl?", "İşin kapsamına göre sabit ücret ya da aylık anlaşma yapıyoruz.")] },
    cagri: { baslik: "Ücretsiz ön görüşme ayarla", metin: "Yarım saatte ihtiyacını dinleyip yol haritasını konuşalım.", birincil: bag("Görüşme ayarla", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("15", "yıllık deneyim"), rakam("300+", "müvekkil"), rakam("24 sa", "içinde dönüş")] },
    fiyatlar: { baslik: "Ücretler", liste: [paket("Tek iş", "Teklifle", "", "Kapsama göre sabit ücret", ["Yazılı teklif"]), paket("Aylık destek", "6.000 TL", "/ay", "Düzenli danışmanlık", ["Aylık görüşme", "Sözleşme incelemesi", "E-posta desteği"], true)] },
  },
  {
    id: "diger",
    menuAdi: "Neler sunuyoruz",
    ad: "Başka bir iş",
    ornekBaslik: "Ne yaptığını tek cümleyle anlat",
    metin: "Burada işini iki cümleyle tanıt: ne yapıyorsun, kimin için yapıyorsun.",
    birincil: bag("Bize ulaş", "#cagri"),
    ikincil: bag("Daha fazlası", "#ozellikler"),
    ozellikler: { baslik: "Neler sunuyoruz?", liste: [oge("Birinci hizmet", "Bu hizmeti bir cümleyle anlat."), oge("İkinci hizmet", "Bu hizmeti bir cümleyle anlat."), oge("Üçüncü hizmet", "Bu hizmeti bir cümleyle anlat.")] },
    adimlar: { baslik: "Nasıl çalışıyoruz?", liste: [oge("Tanışma", "İlk adımda ne oluyor?"), oge("Hazırlık", "İkinci adımda ne oluyor?"), oge("Teslim", "Son adımda ne oluyor?")] },
    sss: { baslik: "Sık sorulanlar", liste: [soru("En çok sorulan soru ne?", "Bu soruya kısa bir cevap yaz."), soru("İkinci soru ne?", "Bu soruya kısa bir cevap yaz."), soru("Üçüncü soru ne?", "Bu soruya kısa bir cevap yaz.")] },
    cagri: { baslik: "Bizimle iletişime geç", metin: "Ziyaretçiden ne yapmasını istiyorsun?", birincil: bag("Bize yaz", "#") },
    rakamlar: { baslik: "Rakamlarla", liste: [rakam("10", "birinci rakamın etiketi"), rakam("20", "ikinci rakamın etiketi"), rakam("30", "üçüncü rakamın etiketi")] },
    fiyatlar: { baslik: "Fiyatlar", liste: [paket("Birinci paket", "100 TL", "/ay", "Kimin için?", ["Neler var?"]), paket("İkinci paket", "200 TL", "/ay", "Kimin için?", ["Neler var?", "Başka neler var?"], true)] },
  },
];

export const SEKTOR = Object.fromEntries(SEKTORLER.map((s) => [s.id, s]));

/** Başta kapalı gelen bölümler: sayı ve fiyat içerdikleri için kullanıcı kendi bilgisini girince açar */
export const BASTA_KAPALI = ["rakamlar", "fiyatlar"];

/** Garajın düzenlenebilir bölümleri, sayfa sırasıyla */
export const GARAJ_BOLUMLERI = ["ust", "giris", "ozellikler", "adimlar", "rakamlar", "grafik", "galeri", "yorumlar", "ekip", "fiyatlar", "sss", "cagri", "alt"];

/**
 * Üç cevaptan ham içerik kurar (validateContent'e verilecek biçimde).
 * Ayrıca örnek metin olarak gelen alanların yollarını döner; kullanıcı değiştirdikçe listeden çıkar.
 */
export function sablonIcerik({ marka, sektor, baslik, grafikKonu }) {
  const t = SEKTOR[sektor] || SEKTOR.diger;
  const konular = GRAFIK_KONULARI[t.id] || GRAFIK_KONULARI.diger;
  const konu = konular.find((k) => k.id === grafikKonu) || konular[0];
  const menu = [bag(t.menuAdi, "#ozellikler"), bag("Sık sorulanlar", "#sss"), bag("İletişim", "#cagri")];
  const icerik = JSON.parse(JSON.stringify({
    marka,
    renkOzel: false,
    menu,
    dugme: t.birincil,
    giris: { baslik, vurgu: "", metin: t.metin, birincil: t.birincil, ikincil: t.ikincil, gorsel: "", gorsel_aciklama: "" },
    ozellikler: t.ozellikler,
    adimlar: t.adimlar,
    rakamlar: t.rakamlar,
    grafik: { ...konu.grafik, konu: konu.id },
    fiyatlar: t.fiyatlar,
    sss: t.sss,
    cagri: t.cagri,
    alt: { metin: `© ${new Date().getFullYear()} ${marka}`, baglantilar: menu, adres: "", saatler: "", eposta: "" },
  }));
  return { icerik, ornekler: ornekYollari(icerik) };
}

/** Örnek metin olarak işaretlenecek alanların yolları (marka, giriş başlığı ve telif satırını kullanıcı yazdı; menü ve düğme yazıları genel) */
export function ornekYollari(icerik) {
  const yollar = [];
  const gez = (v, yol) => {
    if (typeof v === "string") { if (v && !/^(#|mailto:|https?:)/.test(v)) yollar.push(yol.join(".")); return; }
    if (Array.isArray(v)) v.forEach((x, i) => gez(x, [...yol, i]));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!["adres", "gorsel", "renk"].includes(k)) gez(x, [...yol, k]);
  };
  for (const k of ["menu", "dugme", "giris", "ozellikler", "adimlar", "rakamlar", "grafik", "fiyatlar", "sss", "cagri", "alt"]) gez(icerik[k], [k]);
  // grafiğin sayıları da örnek: yazılarla birlikte tek bir "veriler" kalemi olarak işaretlenir
  if (icerik.grafik) {
    for (let i = yollar.length - 1; i >= 0; i--) if (/^grafik\.(veriler|seriler|konu)/.test(yollar[i])) yollar.splice(i, 1);
    yollar.push("grafik.veriler");
  }
  // menü ve düğme yazıları genel ifadeler ("Randevu al"); örnek uyarısı yalnızca içerik iddia eden metinler için
  const genel = /^(menu|dugme|alt\.baglantilar)\.|\.(birincil|ikincil|dugme)\.etiket$/;
  return yollar.filter((y) => !["giris.baslik", "alt.metin"].includes(y) && !genel.test(y));
}

/**
 * Sayfada olmayan bölüme giden bağlantıları onarır (ör. "Paket sipariş" → #adimlar, bölüm kapalıyken).
 * Menü ve alt bilgi bağlantılarından çıkarılır, ikincil düğme kaldırılır; diğer düğmeler açıksa çağrıya, değilse "#"e gider.
 * @param {object} raw  kapatılan bölümleri null yapılmış ham içerik (yerinde değiştirilir)
 */
export function baglantilariOnar(raw) {
  const var_ = (id) => ["ust", "giris", "alt"].includes(id) || Boolean(raw[id]);
  const kirik = (adres) => typeof adres === "string" && /^#[a-z]+$/.test(adres) && !var_(adres.slice(1));
  const yedek = () => (var_("cagri") ? "#cagri" : "#");
  for (const k of ["menu"]) if (Array.isArray(raw[k])) raw[k] = raw[k].filter((b) => !kirik(b?.adres));
  if (raw.alt?.baglantilar) raw.alt.baglantilar = raw.alt.baglantilar.filter((b) => !kirik(b?.adres));
  if (raw.dugme && kirik(raw.dugme.adres)) raw.dugme = { ...raw.dugme, adres: yedek() };
  for (const bolum of ["giris", "cagri"]) {
    const b = raw[bolum];
    if (!b) continue;
    if (b.ikincil && kirik(b.ikincil.adres)) b.ikincil = null;
    if (b.birincil && kirik(b.birincil.adres)) b.birincil = { ...b.birincil, adres: bolum === "cagri" ? "#" : yedek() };
  }
  if (raw.fiyatlar?.liste) for (const p of raw.fiyatlar.liste) if (p.dugme && kirik(p.dugme.adres)) p.dugme = { ...p.dugme, adres: "#" };
  return raw;
}
