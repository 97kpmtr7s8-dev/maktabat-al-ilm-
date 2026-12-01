# مكتبة العلم | Mektebetü'l-İlim

Arapça ve İslami ilimler için kaynak merkezli dijital araştırma ve öğrenme platformu.

## Sürüm 0.2 — Dijital kütüphane başlangıcı

Bu depo, GitHub Pages üzerinde yayımlanabilen statik bir web uygulamasıdır.

- `index.html`: Proje ana sayfası ve araştırma modülleri
- `styles.css`: Ana tasarım sistemi ve mobil uyum
- `app.js`: Ana sayfadaki mobil menü ve modül araması
- `kutuphane.html`: Dijital kütüphane kataloğu arayüzü
- `kutuphane.css`: Kütüphane sayfasının stilleri
- `kutuphane.js`: Örnek katalog kayıtları, eser arama ve ilim dalı filtresi
- `assets/favicon.svg`: Site simgesi
- `.nojekyll`: GitHub Pages'in Jekyll işlemesini devre dışı bırakır

## Dijital kütüphane özellikleri

- Eser adı, Arapça başlık, müellif ve ilim dalı üzerinden tarayıcı içi arama
- Hadis, tefsir, fıkıh, fıkıh usulü, Arapça ve ricâl/tabakāt filtreleri
- Her kayıt için açıklayıcı katalog notu
- Mobil uyumlu katalog kartları

**Veri sınırı:** Katalogdaki 10 kayıt başlangıç amaçlı temel eser/müellif kayıtlarıdır. Bu sürümde kitapların tam metinleri, PDF dosyaları, belirli baskı/tahkik künyeleri, cilt/sayfa alanları veya harici veri tabanı bağlantısı bulunmaz. Kayıtlar tam bibliyografik doğrulama ve nüsha bilgileri eklenerek aşamalı biçimde geliştirilecektir. Telif ve kullanım izinleri kontrol edilmeden kitap dosyası yayımlanmayacaktır.

## Yerel olarak görüntüleme

`index.html` dosyasını veya `kutuphane.html` dosyasını bir web tarayıcısında açabilirsiniz. Katalog verisi JavaScript dosyasında bulunduğundan yerel denemede ek sunucu gerekmez.

## GitHub Pages ile yayımlama

Depo kök dizininde `index.html` bulunmalıdır. GitHub deposunda **Settings → Pages → Build and deployment** bölümünden kaynağı **Deploy from a branch**, dalı `main`, klasörü `/(root)` seçin. Site, GitHub Pages tarafından otomatik yayımlanır.
