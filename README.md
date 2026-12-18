# Jev Sayfa Kurucu

Sitenin adını ve ne iş yaptığını **tek bir cümleyle** yazarsın; gerisini Jev yapar. Jev işinin türünü, sayfaya girecek bölümleri, sekiz **tasarım yönünden** birini, bir grafik konusunu, zemin desenini ve açık kaynak kütüphanelerden gelen **279 hazır parçadan** her bölümün parçasını seçip ana sayfayı kurar. Beğenmediğin yeri, bir oyundaki modifiye garajı gibi, Jev'in olasılık sırasına dizdiği seçenekleri tek tek tıklayarak değiştirirsin; sayfa canlı değişir. Yazıları önizlemede üzerine tıklayıp düzeltirsin. Sonunda ana sayfa tek bir HTML dosyası olarak indirilir.

Amaç, yapay zekâ ile üretilmiş sitelerin hepsinin birbirine benzemesine (aynı yazı tipi, aynı mor-mavi renk, her şeyin ortalanması, üç simgeli kart ızgarası) karşı, tutarlı bir sanat yönüyle tek elden çıkmış gibi duran sayfalar kurmak.

**Canlı sürüm:** https://jev-sayfa-kurucu.vercel.app
**Tuval (yaz, Jev kursun):** https://jev-sayfa-kurucu.vercel.app/tuval
**Bileşen havuzu (bütün parçalar canlı):** https://jev-sayfa-kurucu.vercel.app/havuz
**Nasıl çalıştığı, tasarım yönleri ve bileşen havuzu:** https://jev-sayfa-kurucu.vercel.app/nasil-calisir

![Jev'in kurduğu sayfa: kararlar ve olasılıkları solda, canlı önizleme sağda](docs/ekran/garaj-otomatik.png)

*Ekran görüntüleri otomatik testte, sahte bir Jev sunucusuyla alındı; canlı sürümde sıralamayı gerçek Jev yapar.*

### Jev'in kurduğu sayfa (otomatik kurulum)

1. **Ad ve tek cümle.** Cümle giriş bölümünün açıklaması olur. Ana başlık ve diğer yazılar işin türüne göre hazırlanmış **sabit örnek metinlerdir** (`public/shared/sablonlar.js`); bu metinleri model yazmaz, örnek oldukları işaretlenir.
2. **Birinci istek** (`api/compose.js`, `{ otomatik: true, marka, cumle }`; sorular `public/shared/otomatik.js`): Jev'e yalnızca kullanıcının yazdıklarıyla üç tür soru gider. İşin türü on seçenekten; özellikler, adımlar, rakamlar, fiyatlar, sık sorulanlar ve çağrı bölümlerinin her biri için "girsin / girmesin"; sekiz tasarım yönünden biri. "Girsin" olasılığı %50 ve üstündeki bölümler sayfaya girer.
3. **İkinci istek:** İş türü ve yön belli olunca Jev, sektörün üç örnek grafik konusundan birini (`public/shared/grafik-konulari.js`) ve yöne yakışan Hero Patterns desenlerinden birini seçer. Grafiğin sayıları örnektir ve işaretlenir; garajın grafik adımında kendi verini satır satır yazarsın ("Ocak: 120", iki seri için "Ocak: 120 / 95").
4. **Üçüncü istek:** Seçilen yönde her bölümün parçaları garajdaki gibi sıralanır, her bölüme Jev'in ilk tercihi takılır. Grafik türünü verinin biçimi belirler: zaman sırası çizgi ya da çubuk, toplamı 100 olan pay dağılımı halka ya da pasta, uzun etiketler yatay çubuk; uymayan tür aday bile olmaz.
5. **Jev'in sayfası:** Bütün kararlar olasılıklarıyla listelenir. Sayfa hemen indirilebilir; işin türü yanlışsa değiştirilir (o zaman tür sorulmadan yeniden kurulur) ya da garajda düzeltilir. Kullanıcı hiçbir seçimi değiştirmeden indirirse dosyadaki not "Bütün seçimleri Jev (System One) yaptı" der.
6. Jev'e ulaşılamazsa sorular Gemini'ye sorulur; o da yoksa tür cümledeki anahtar kelimelerden, bölümler sabit kurallardan (sayı ve fiyat bölümleri kapalı), yön içerikten seçilir ve arayüz bunu söyler.

### Garajda düzeltme

1. **Tasarım yönü ve renk:** Jev sekiz yönü olasılığa göre sıralar, ilk tercihi seçili gelir. Bir yöne tıklayınca yazı tipi, renk, köşe ve boşluklar hemen değişir; Jev o yön için parçaları yeniden sıralar. Renk yönün kendisinden gelir, istenirse marka rengi seçilir.
2. **Bölüm bölüm parçalar:** Her bölümde Jev'in sıraladığı ilk 6 parça olasılıklarıyla görünür; "Daha fazla göster" o bölüme uyan bütün parçaları açar. Tıklanan parça önizlemeye hemen takılır. Bölümler çıkarılıp eklenebilir; her bölümde Jev'in girsin/girmesin kararı ve olasılığı yazar.
3. **Yerinde düzeltme:** Önizlemedeki her yazıya tıklanıp değiştirilebilir. Hâlâ örnek metin olan yazılar sarı çizgiyle işaretlidir; son adımda kaç tane kaldığı listelenir ve tıklanınca o yazıya gidilir.
4. **Bitir:** HTML indir, yeni sekmede aç ya da içeriği "Gelişmiş" kurucuya aktar.

### Tuval: yaz, Jev kursun

![Tuval: solda niyet defteri, ortada canlı sayfa, sağda havuz ve seçim gerekçesi](docs/ekran/tuval.png)

`/tuval` boş bir sayfayla başlar; ne istediğini yazarsın ("bir menü, bir giriş ve bir grafik ekle", "girişin altına “Hemen ara” yazan bir buton ekle", "grafiği pasta yap", "grafiğin verisi: Ocak 120, Şubat 150", "tasarım daha oyunbaz olsun"). Akış deterministiktir (`api/tuval.js`, `public/shared/tuval-dil.js`, `public/shared/tuval-kur.js`):

1. **Kelimeler önce.** Kurallar yazıyı komutlara böler ("bir menü, bir giriş ve bir grafik ekle" üç komuttur) ve her komutta eylemi, 20 blok türünden birini, yeri, hedef bloğu, grafik türünü ve stili bulur. Tırnak içindeki yazı aynen kullanılır; sayılar Türkçe yazımıyla (1.200, 0,5, %34) grafik verisi olur. Yer söylenmemişse blok sayfanın sonuna gider; üst menü hep başta, alt bilgi hep sonda kalır.
2. **Jev belirsizlikte (1. istek).** Kuralların bulamadığı eylem, tür, hedef ya da çözülemeyen yer ifadesi ("araya") Jev'e sabit seçeneklerle sorulur. Kelimeyle bulunanı Jev değiştiremez.
3. **Eleme ve seçim (2. istek).** Yeni ya da değişen her blok için kod uygun parçaları süzer (içeriğe uygunluk, istenen grafik türü, "ortalanmış", "koyu", "neobrutal" gibi stiller, "başka" denmişse şimdiki parça hariç), yönün tercihlerine göre puanlar ve farklı tarifli en fazla 12 parçayı Jev'e sorar. En olası parça sayfaya konur.
4. **Gerekçe.** Her seçimin gerekçesini kod yazar: kaç parça uygundu, kaçı hangi nedenle elendi, veri neden bu türe uyuyor, Jev'in olasılığı ve ikinci sıradaki parça. Defterde her kararın kaynağı görünür (kelime, Jev %, varsayılan). Sağdaki havuz panelinde bütün parçalar durur: seçilen işaretli, Jev'e sorulanlar olasılıklarıyla, elenenler nedenleriyle; istenirse "Bunu kullan" ile elle seçilir.
5. Örnek kalan yazılar ve veriler işaretlenir; yorumlar uydurulmaz, gerçek yorum için yer tutucuyla gelir. Jev'e ulaşılamazsa aynı adımlar kurallarla yapılır ve söylenir. Geri al, HTML indir, yeni sekmede aç; tuval tarayıcıda kaldığı yerden devam eder.

Garaj tarayıcıda kaldığı yerden devam eder. **Gelişmiş** (`/gelismis`) ilk sürümün arayüzüdür: bütün içerik formda ya da JSON olarak yazılır; galeri, yorumlar, ekip ve grafik gibi bölümler orada eklenir; Jev üç aday sayfa kurup birini önerir.

## Ne yapar?

### Bileşen havuzu

| Bölüm | Bileşen | Bölüm | Bileşen |
|---|---|---|---|
| Üst menü | 15 | Fiyatlar | 8 |
| Giriş | 30 | Sık sorulanlar | 13 |
| Özellikler | 34 | Çağrı | 20 |
| Adımlar | 11 | Yorumlar | 13 |
| Rakamlar | 8 | Ekip | 17 |
| Galeri | 5 | Alt bilgi | 26 |
| Grafik | 26 (23 Chart.js kartı, 3 Charts.css) | Başlık blokları | 4 |
| Düğmeler | 10 | Duyuru şeritleri | 6 |
| Ayırıcılar | 6 | İlerleme çubukları | 4 |
| Zaman çizelgeleri | 3 | Desenler (zemin dokusu) | 20 |

Toplam 279 parça. Hepsi **`/havuz`** sayfasında canlı önizlemeleriyle görülebilir: türe, kütüphaneye ve aramaya göre süzülür, istenen tasarım yönünde çizilir; bir parçaya tıklayınca büyük hâli ve Jev'in onu hangi bilgilerle seçtiği (tarif, ne zaman öne çıktığı, kaynak dosya) açılır.

Kütüphaneler: HyperUI, Meraki UI, Oxbow UI, Tailblocks, Wicked Blocks, Mamba UI; hepsi MIT lisanslı. 436 ham bölümden 200'ü kalite kapısını ve elle incelemeyi geçti. Görsel alanı olmayan bölümlerde fotoğrafa dayanan yerleşimler ve budanınca boşluk bırakan büyük görselli bileşenler havuza alınmadı.

Grafikler HyperUI'nin grafik kartlarından (application/charts) gelir ve **Chart.js 4.6.3** (MIT) ile çizilir: çizgi, dolgulu alan, dikey/yatay/yığılmış çubuk, çubuk + hedef çizgisi, halka, pasta, kutup alanı, radar ve kıvılcım çizgisi; her biri başlık üstünde ve başlık yanında iki yerleşimde. Veri ayrıca ekran okuyucular için bir tabloda durur. Önizlemede Chart.js sitenin kendi kopyasından, indirilen sayfada sabit sürümlü CDN'den (bütünlük özetiyle) yüklenir. JavaScript istemeyenler için üç Charts.css grafiği havuzda kalır. Desenler Hero Patterns'tan (Steve Schoger, CC BY 4.0) gelir.

### Tasarım yönleri

| Yön | Yazı tipleri | Kısaca |
|---|---|---|
| Editoryal | Newsreader + Instrument Sans | Dergi sayfası gibi: büyük serif başlıklar, çizgilerle ayrılan bölümler, bol beyaz alan; yayın, stüdyo, kültür-sanat |
| Zanaat | Young Serif + Onest | Elden çıkmış hissi: sıcak kâğıt zemin, yumuşak serif, fotoğrafa yer açan düzen; kahveci, fırın, atölye |
| Teknik | Schibsted Grotesk + IBM Plex Sans | Mühendislik çizimi gibi: ince çizgiler, küçük köşeler, sıkı ızgara, gölge yok; yazılım, fintech |
| Oyunbaz | Bricolage Grotesque + Figtree | Kalın çerçeveli, sert gölgeli kartlar, çok yuvarlak köşeler; çocuk, etkinlik, topluluk |
| Sakin | Cormorant Garamond + Jost | Butik otel kataloğu gibi: ince büyük serif, çok boşluk, alçak sesli; otel, spa, moda |
| Afiş | Anton + Archivo | Sokak afişi gibi: dar ve kalın dev başlıklar, renk blokları; festival, konser, spor |
| Doğal | Fraunces + Outfit | Ferah, yuvarlak kartlar, toprak tonlu nötrler; iyi yaşam, organik ürün, bahçe, kamp |
| Kurumsal | Source Serif 4 + Hanken Grotesk | Ölçülü ve net: klasik serif, düzenli hizalar, belirgin iletişim; klinik, hukuk, muhasebe, okul |

Her yön yazı tipi çiftini, renk tonunu, köşe yarıçapını, gölge türünü, boşluk ölçeğini, düğme biçimlerini, bölüm zemin ritmini ve hangi yerleşimleri sevdiğini taşır (`public/shared/yonler.js`). Farklı kütüphanelerden gelen bileşenlerin başlıkları, düğmeleri, fiyatları ve zeminleri aynı yönle biçimlenir.

Dört örnek içerik var (kahveci, fatura uygulaması, kamp kiralama, Güven Katmanı).

## Nasıl çalışır?

### Garajda Jev'in işi

- **Yön sıralaması** (`api/compose.js`, `{ garaj: true }`): Jev'e sekiz seçenekli bir `choice` sorusu gider; cevaptaki olasılıklar yönlerin sırasıdır. İstekte sektör de yazılır.
- **Parça sıralaması:** Seçilen yön için her bölümde kod uygun parçaları eler (fotoğraf, öğe sayısı, başlık yeri) ve yönün tercihlerine göre puanlar. Birbirinden **farklı tarifli** en fazla 12 aday Jev'e sorulur (aynı cümleler arasında seçim yapılamaz); Jev'in olasılıkları sırayı belirler. Jev'e sorulmayan diğer uygun parçalar kurala göre sıralanır ve öyle etiketlenir.
- **Varsayılan:** Her bölümde Jev'in ilk sıradaki parçası takılı gelir; aynı düzen arka arkaya gelecekse sıradakine geçilir. Kullanıcının elle seçtiği parça yön değişince de korunur.
- Jev'e ulaşılamazsa aynı sorular Gemini'ye sorulur; o da yoksa sıralamayı kurallar yapar ve arayüz bunu söyler.

### Gelişmiş kurucuda

1. **İçerik** (`public/shared/content.js`): Form; marka, giriş, özellikler, adımlar, rakamlar, grafik, galeri, yorumlar, ekip, fiyatlar, sık sorulanlar, çağrı ve alt bilgi. Doldurulmayan isteğe bağlı bölümler sayfaya girmez. Marka rengi isteğe bağlıdır: "Kendi marka rengimi kullan" kutusu işaretli değilse her aday sayfa kendi yönünün rengini kullanır.
2. **Yön** (`api/compose.js`, 1. istek): Jev'e 8 seçenekli bir `choice` sorusu gider. Olasılığı en yüksek üç yön, üç aday sayfanın yönü olur.
3. **Eleme ve kısa liste** (`public/shared/secim.js`): Kod her bölüm için havuzu eler (fotoğraf verdiysen fotoğraf gösteremeyenler, öğe sayın için sınanmamış olanlar, başlığına yer olmayanlar, 4'ten fazla adımı tek sırada gösteremeyen zaman çizelgeleri) ve kalanları yönün tercihlerine göre puanlar. Farklı yerleşimler öne alınarak en fazla 5 aday kalır.
4. **Bölüm seçimi** (2. istek): Üç yönün bütün bölümleri tek istekte Jev'e sorulur. Jev'in güveni %40'ın altındaysa kural puanı en yüksek aday kullanılır ve arayüzde "Kurala göre" yazar.
5. **Ritim:** Kod aynı düzenin arka arkaya gelmesini ve birden fazla "ortalanmış kart ızgarası"nı engeller, bölüm zeminlerini yönün ritmine göre dağıtır, her sayfa için bir özgünlük puanı hesaplar.
6. **Eleştirmen** (3. istek): Üç sayfa yönleri, bölüm düzenleri ve özgünlük notlarıyla Jev'e anlatılır; Jev en uygununu seçer.
7. **Doldurma** (`public/shared/doldur.js`, `render.js`): Bileşenin iskeleti tarayıcıda açılır, işaretli yuvalara kullanıcının metinleri yazılır, kullanılmayan her şey budanır. Garajda her yazıya içerikteki yeri (`data-alan`) eklenir; önizlemede düzeltmeyi bu sağlar, indirilen dosyada bu iz bulunmaz. Grafikler gerçek bir `<table>` olarak yazılır. İndirilen dosyaya yalnızca sayfada kullanılan CSS kuralları girer.
8. **Sonuç:** Arayüz üç aday sayfayı, Jev'in önerisini ve her bölümün adaylarını olasılıklarıyla gösterir. Aday sayfalar arasında geçilebilir, yön elle değiştirilebilir, bir bölümün bileşeni elle seçilebilir.

Jev'e ulaşılamazsa aynı sorular Gemini'ye sorulur; o da yoksa her adım kurallarla yapılır ve arayüz bunu söyler.

**Model metin yazmaz, HTML üretmez.** Sayfadaki her kelime kullanıcınındır, her bileşen kütüphanenin kendi iskeletidir. Bileşenlerin özgün örnek metinleri havuza alınırken silindi.

### Havuz nasıl hazırlandı?

`scripts/havuz.mjs` altı kütüphaneyi toplar (`scripts/havuz/topla.mjs`; Tailblocks React'ten, Mamba UI Angular'dan, Oxbow UI derlenmiş Astro çıktısından düz HTML'e çevrilir), temizler (`temizle.mjs`: koyu tema, betikler, formlar, gradyan ve bulanık süsler, Tailwind v2/v3 → v4 sınıfları), içeriğin gireceği yuvaları işaretler (`yuva.mjs`), özgün metinleri siler ve her bileşeni farklı öğe sayılarında, fotoğraflı ve fotoğrafsız sınama içerikleriyle doldurur. Doldurulamayan ya da metni gizli kalan bileşen havuza girmez. Kalanlar kontak sayfalarında (`test/kontak.mjs`) tek tek incelendi; doldurulunca kötü görünenler gerekçesiyle `scripts/havuz/kurasyon.mjs` listesinde.

## İş modeli

- **Kimin için:** Web sitesi olmayan küçük işletmeler (kafe, atölye, kurs), tek sayfalık tanıtım isteyen yazılım ve etkinlik ekipleri, müşterisine hızlı taslak göstermek isteyen ajans ve serbest çalışanlar.
- **Ücretsiz:** Sayfa kurma, elle değiştirme ve HTML indirme. Bileşenler MIT lisanslı olduğu için indirilen dosya kullanıcınındır.
- **Ücretli (plan):** Kurulan sayfayı kendi alan adında yayınlama ve düzenlemeye devam etme (aylık abonelik); ajanslar için kendi bileşen kütüphanesini havuza ekleme ve marka renk/yazı tipi şablonları (ekip aboneliği).
- **Maliyet:** Sayfa başına üç kısa Jev isteği (yön, bölümler, eleştirmen); model metin üretmediği için istekler kısa kalır.

## Yapay zekâ ve kaynak beyanı

- **Claude (Anthropic):** Kodun, testlerin, arayüzün, "Nasıl çalışır?" sayfasının ve bu README'nin taslağı Claude ile sohbet içinde yazıldı.
- **Jev (TypeSafe AI):** Çalışma anında bileşen seçimini yapan model.
- **Gemini (Google):** Jev'e ulaşılamadığında aynı soruları yanıtlayan yedek model.
- **Bileşenler:** HyperUI (Mark Mead), Meraki UI (Khatab Wedaa), Oxbow UI (Unwrapped / Michael Andreuzza), Tailblocks (Mert Cukuren), Wicked Blocks (Michael Andreuzza), Mamba UI, Charts.css (Rami Yushuvaev), Chart.js (Chart.js katkıcıları); hepsi MIT. Desenler: Hero Patterns (Steve Schoger, CC BY 4.0), npm paketi hero-patterns (MIT). Havuz sayfasındaki örnek fotoğraflar kodla üretilmiş soyut yer tutuculardır. Lisans metinleri `public/bilesen/havuz/<kütüphane>/LICENSE.txt`, sürümler ve yapılan değişiklikler `public/bilesen/KAYNAKLAR.md` dosyasında. Kullanım koşulları "site kurucu" kullanımını kısıtlayan kütüphaneler (Preline, TailGrids, Tailwind Plus, FlyonUI) bilerek alınmadı.
- **Yazı tipleri:** 16 yazı tipi, hepsi SIL Open Font License, Google Fonts üzerinden yüklenir.
- **Benim kararlarım:** Hocanın isteği doğrultusunda aracı Güven Katmanı'ndan ayrı bir proje yapmak; içeriği form ile almak; şimdilik yalnızca ana sayfayla sınırlamak; ilk sürümün "çalışıyor ama göze hitap etmiyor" olduğunu görüp tasarım yönü + büyük havuz + üç aday sayfa + Jev eleştirmen yaklaşımını ve altı kütüphanenin tamamını seçmek.

## Kurulum

### Vercel

1. Bu depoyu Vercel'de içe aktar. Kök klasör: depo kökü. Çerçeve: "Other". Derleme komutu gerekmez (`public/` doğrudan yayınlanır, `api/` sunucu fonksiyonlarıdır).
2. **Settings → Environment Variables:**
   - `JEV_API_KEY`: TypeSafe konsolundan.
   - `GEMINI_API_KEY` (isteğe bağlı): Jev'e ulaşılamazsa yedek.
3. Yeniden dağıt. Anahtarlar yalnızca sunucuda durur, tarayıcıya gönderilmez. Hiç anahtar yoksa bileşenler kurallarla seçilir ve arayüz bunu söyler.

Diğer ayarlar için `.env.example` dosyasına bak.

### Yerelde

```bash
npm install
npm run mock      # sahte Jev (8787) ve sahte Gemini (8790)
JEV_URL=http://127.0.0.1:8787/v1/systemone JEV_API_KEY=test-jev npm run dev   # http://127.0.0.1:3000
```

## Geliştirme

```bash
npm test             # birim + 32 örnek × yön sayfa kurma + API + ek bileşenler + havuz kataloğu + tuval
npm run test:e2e     # tarayıcıda uçtan uca: gelişmiş kurucu, garaj, havuz sayfası, tuval (Playwright gerekir; yolu PW_PATH ile verilebilir)
node scripts/ekler.mjs ../vendor/hyperui   # HyperUI grafik kartlarını ve ara blokları havuza çevir
node scripts/desenler.mjs                  # Hero Patterns desenlerini üret
npm run build:css    # havuz ya da doldurma kodu değişince Tailwind CSS'i yeniden derle
npm run havuz -- ../vendor   # havuzu kütüphane klonlarından yeniden üret (--red: elenenleri gerekçesiyle yaz)
node test/onizleme.mjs       # örnek içeriklerle üç aday sayfanın tam ekran görüntüsü (test/out/onizleme)
node test/kontak.mjs giris   # bir bölümün bütün bileşenlerini aynı içerikle doldurup tek tek görüntüle
```

| Klasör | İçerik |
|---|---|
| `public/index.html`, `public/assets/` | Kurucu arayüzü (form, seçimler, önizleme) |
| `public/shared/` | Tarayıcı ve sunucunun ortak kullandığı içerik şeması, tasarım yönleri, havuz listesi, seçim ve doldurma kodu |
| `public/bilesen/` | Bileşen havuzu, derlenmiş CSS, Charts.css, lisanslar |
| `scripts/` | Havuz üretimi ve CSS derleme |
| `api/` | `compose` (bileşen seçimi), `tuval` (yazılan niyeti anlama ve parça seçimi) ve `health` |
| `lib/` | Jev istemcisi, Gemini yedeği, hız sınırı |
| `test/` | Birim, doldurma, API ve uçtan uca testler; sahte Jev ve Gemini |

## Bilinen sınırlar

- Yalnızca ana sayfa kuruluyor; çok sayfalı site yok.
- Görseller verilen adresten yüklenir; araç görsel barındırmaz.
- Yazı tipleri Google Fonts'tan yüklenir; kullanıcı kendi yazı tipini seçemez, yönün yazı tipi çifti kullanılır.
- Özellik simgeleri kaldırılıyor; Jev'in içeriğe göre anlamlı simge seçmesi henüz yok.
- Özgünlük puanı kaba bir ölçü (düzen tekrarları, kart ızgarası, ortalama oranı); görsel bir değerlendirme değil.
- Garajda bağlantı adresleri (menü, düğmeler) önizlemeden değiştirilemez; çağrı düğmesi ve iletişim bilgileri kendi adımlarında, diğerleri Gelişmiş'te düzenlenir.
- Jev parçaları yalnızca metin tariflerinden tanır (ör. "2 sütunlu ızgara, kartsız"); bileşenin görüntüsünü görmez. Benzer tarifli parçalar arasında olasılıklar birbirine yakın çıkabilir.
- Hız sınırı sunucu örneği başınadır (IP başına 10 dakikada 40 sayfa, tuvalde 150 istek); Vercel'de soğuk başlatmada sıfırlanır.
- Tuvalin kuralları Türkçe kelimelere dayanır; kuralların ve Jev'in anlamadığı istekte tuval "anlayamadım" der ve örnek verir. Önizlemede yazıya tıklayıp düzeltme tuvalde yok; yazılar "başlığı “…” yap" gibi komutlarla değişir.
