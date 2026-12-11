# Jev Sayfa Kurucu

Sitenin içeriğini formda yazarsın; Jev, açık kaynak bileşen kütüphanelerinden elle seçilmiş adaylar arasından her bölüm için içeriğe en uygun hazır bileşeni seçer. Seçilen bileşenler senin metinlerinle doldurulur ve ana sayfa tek bir HTML dosyası olarak indirilir. Şimdilik yalnızca ana sayfa kuruluyor.

**Canlı sürüm:** https://jev-sayfa-kurucu.vercel.app
**Nasıl çalıştığı ve bileşen havuzu:** https://jev-sayfa-kurucu.vercel.app/nasil-calisir

![Jev'in seçimleri ve önizleme](docs/ekran/kurucu-secimler.png)

*Ekran görüntüsü otomatik testte, sahte bir Jev sunucusuyla alındı; canlı sürümde seçimleri gerçek Jev yapar.*

## Ne yapar?

| Bölüm | Aday sayısı | Kütüphaneler |
|---|---|---|
| Üst menü | 3 | HyperUI |
| Giriş | 5 | HyperUI, Meraki UI |
| Özellikler | 6 | HyperUI, Meraki UI |
| Adımlar, Rakamlar | 1 + 1 | HyperUI |
| Grafik | 3 (sütun, yatay çubuk, alan) | Charts.css |
| Fiyatlar | 3 | HyperUI, Meraki UI |
| Sık sorulanlar | 4 | HyperUI, Meraki UI |
| Çağrı | 5 | HyperUI, Meraki UI |
| Alt bilgi | 4 | HyperUI |

Toplam 35 aday. Dört örnek içerik var (kahveci, fatura uygulaması, kamp kiralama, Güven Katmanı); aynı araç her birinde farklı bileşenler seçer.

## Nasıl çalışır?

1. **İçerik:** Form; marka, giriş, özellikler, adımlar, rakamlar, grafik, fiyatlar, sık sorulanlar, çağrı ve alt bilgi bölümlerinden oluşur. İsteğe bağlı bölümler kapatılabilir.
2. **Ölçüm** (`public/shared/content.js`): Kod içerikten sayılabilen özellikleri çıkarır: öğe sayısı, metin uzunlukları, görsel var mı, grafik etiketleri zaman serisi mi.
3. **Eleme** (`public/shared/catalog.js`): Kesin kurallar sayfayı bozacak adayları soruya hiç koymaz. Örnekler: 4 sütunlu ızgaraya 6 özellik konmaz, görsel verildiyse görsel gösteremeyen giriş bileşenleri elenir, 4 paket varsa 2 paketlik fiyat bileşeni elenir.
4. **Seçim** (`api/compose.js`): Birden çok aday kalan her bölüm için Jev'e (TypeSafe System One) bir `choice` sorusu gider. Seçenekler aday kimlikleridir, ölçütler her adayın ne zaman uygun olduğunu anlatır. Jev seçimini ve her aday için olasılığı döner.
5. **Yedek:** Jev'in güveni %40'ın altındaysa o bölümde kural puanı en yüksek aday kullanılır ve arayüzde "Kurala göre" yazar. Jev'e hiç ulaşılamazsa aynı sorular aynı aday listesiyle Gemini'ye sorulur.
6. **Doldurma** (`public/shared/render.js`): Bileşenin HTML'i tarayıcıda açılır; başlık, liste, düğme ve görseller içerikle değiştirilir. Marka rengi Tailwind renk ölçeklerine bağlanır. Grafikler gerçek bir `<table>` olarak yazılır, ekran okuyucular okuyabilir.
7. **Sonuç:** Arayüz her bölüm için adayları olasılıklarıyla gösterir; Jev'in seçtiği satır işaretlidir. Başka bir adaya tıklayınca önizleme değişir. "HTML indir", CSS'i gömülü tek dosya verir.

**Model metin yazmaz, HTML üretmez.** Sayfadaki her kelime kullanıcınındır, her bileşen kütüphanenin kendi kodudur. Bu yüzden çıktı her zaman geçerli HTML'dir.

## İş modeli

- **Kimin için:** Web sitesi olmayan küçük işletmeler (kafe, atölye, kurs), tek sayfalık tanıtım isteyen yazılım ve etkinlik ekipleri, müşterisine hızlı taslak göstermek isteyen ajans ve serbest çalışanlar.
- **Ücretsiz:** Sayfa kurma, elle değiştirme ve HTML indirme. Bileşenler MIT lisanslı olduğu için indirilen dosya kullanıcınındır.
- **Ücretli (plan):** Kurulan sayfayı kendi alan adında yayınlama ve düzenlemeye devam etme (aylık abonelik); ajanslar için kendi bileşen kütüphanesini havuza ekleme ve marka renk/yazı tipi şablonları (ekip aboneliği).
- **Maliyet:** Sayfa başına tek bir Jev isteği (bölüm başına bir seçim sorusu); model metin üretmediği için istek kısa kalır.

## Yapay zekâ ve kaynak beyanı

- **Claude (Anthropic):** Kodun, testlerin, arayüzün, "Nasıl çalışır?" sayfasının ve bu README'nin taslağı Claude ile sohbet içinde yazıldı.
- **Jev (TypeSafe AI):** Çalışma anında bileşen seçimini yapan model.
- **Gemini (Google):** Jev'e ulaşılamadığında aynı soruları yanıtlayan yedek model.
- **Bileşenler:** HyperUI (Mark Mead), Meraki UI (Khatab Wedaa), Charts.css (Rami Yushuvaev), hepsi MIT. Kopyalanan sürümler ve lisans metinleri `public/bilesen/` altında, ayrıntı `public/bilesen/KAYNAKLAR.md` dosyasında.
- **Benim kararlarım:** Hocanın isteği doğrultusunda aracı Güven Katmanı'ndan ayrı bir proje yapmak; içeriği form ile almak; HyperUI'nin yanına ikinci bir kütüphane eklemek; şimdilik yalnızca ana sayfayla sınırlamak.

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
npm test             # birim + 90 bileşen/içerik doldurma + API testleri
npm run test:e2e     # tarayıcıda uçtan uca (Playwright gerekir; yolu PW_PATH ile verilebilir)
npm run build:css    # render.js ya da bileşenler değişince Tailwind CSS'i yeniden derle
npm run vendor -- ../vendor   # kütüphaneleri yeniden kopyala (hyperui/, merakiui/, charts.css/ klonları)
```

| Klasör | İçerik |
|---|---|
| `public/index.html`, `public/assets/` | Kurucu arayüzü (form, seçimler, önizleme) |
| `public/shared/` | Tarayıcı ve sunucunun ortak kullandığı içerik şeması, katalog, seçim ve doldurma kodu |
| `public/bilesen/` | Kopyalanan bileşenler, derlenmiş CSS, lisanslar |
| `api/` | `compose` (bileşen seçimi) ve `health` |
| `lib/` | Jev istemcisi, Gemini yedeği, hız sınırı |
| `test/` | Birim, doldurma, API ve uçtan uca testler; sahte Jev ve Gemini |

## Bilinen sınırlar

- Yalnızca ana sayfa kuruluyor; çok sayfalı site yok.
- Görseller verilen adresten yüklenir; araç görsel barındırmaz.
- Bileşenlerin yazı tipi sistem yazı tipidir; marka yazı tipi seçimi yok.
- Hız sınırı sunucu örneği başınadır (IP başına 10 dakikada 40 sayfa); Vercel'de soğuk başlatmada sıfırlanır.
