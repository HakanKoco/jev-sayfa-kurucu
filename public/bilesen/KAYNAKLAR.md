# Bileşen kaynakları

`havuz/` klasöründeki 200 bileşen aşağıdaki MIT lisanslı kütüphanelerden alındı; her kütüphanenin lisans metni kendi klasöründe `LICENSE.txt` olarak duruyor. Bileşenlerin hangi kaynak dosyadan geldiği `public/shared/havuz.js` içinde (`kaynak` alanı) ve oluşturulan her sayfada bir HTML yorumu olarak yazılı.

- HyperUI (MIT, Copyright (c) Mark Mead), github.com/markmead/hyperui, commit 01d8d6d95a86c2a854d1cec2818bdfd5890b2380: 33 bileşen
- Meraki UI (MIT, Copyright (c) 2021 Khatab Wedaa), github.com/merakiuilabs/merakiui, commit fe0472efe93f6cd275424ecbdfa7f6cb8da6f908: 35 bileşen
- Oxbow UI (MIT, Copyright (c) 2025 Unwrapped), github.com/michael-andreuzza/oxbow, commit 0c44c1f193133b7864d24bbcb410c569a2a0808f: 58 bileşen
- Tailblocks (MIT, Copyright (c) 2020 Mert Cukuren), github.com/mertJF/tailblocks, commit 34943e63da6a2d45a55a076ea18312a1c1098957: 27 bileşen
- Wicked Blocks (MIT, Copyright (c) 2021 Michael Andreuzza), github.com/benjaminforras/wickedblocks, commit 3d4be089dd1c3122c8bc8f72462c2ce3d5c400fb: 21 bileşen
- Mamba UI (MIT, Copyright (c) 2020 Mamba UI), github.com/Microwawe/mamba-ui, commit de03932581585acb38adb6039ce2cae7e57cd619: 26 bileşen
- Charts.css (MIT, Copyright (c) 2020 Rami Yushuvaev), github.com/ChartsCSS/charts.css, commit b06dd4e756c49db44f9e0543ec2468dc65d70d96: charts.min.css

## Bileşenlerde yapılan değişiklikler

- Yalnızca açık tema alındı: `dark:` sınıfları, betikler, Alpine.js ve Angular öznitelikleri, formlar ve dekoratif bulanık lekeler ile gradyanlar çıkarıldı.
- Tailblocks (React) ve Mamba UI (Angular) bileşenleri düz HTML'e çevrildi; Oxbow UI (Astro) derlenmiş çıktısından alındı.
- Tailwind v2/v3 sınıf adları v4 karşılıklarına çevrildi; `w-screen` sınıfı `w-full` yapıldı.
- İçeriğin gireceği yerler `data-y` öznitelikleriyle işaretlendi; bileşenlerin özgün örnek metinleri silindi (yer tutucu kalır).
- Her bileşen farklı öğe sayılarıyla doldurularak sınandı; doldurulunca bozulanlar ayrıca elle elendi (`scripts/havuz/kurasyon.mjs`).

Yeniden üretmek için, kütüphaneleri bir klasöre klonlayıp (Oxbow UI için `npx astro build` gerekir): `npm run havuz -- <klasör>` ve ardından `npm run build:css`.
