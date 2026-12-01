# مكتبة العلم | Mektebetü'l-İlim

Arapça ve İslami ilimler için kaynak merkezli dijital araştırma ve öğrenme platformu.

## Sürüm 0.4 — Kitap metinlerinde arama

Bu sürüm, bibliyografik katalogdan ayrı bir metin arama modülü ekler. Arama motoru, koleksiyonda yayımlanan metinleri ve kullanıcının yalnızca kendi tarayıcısına aktardığı TXT/JSON dosyalarını tarar.

### Yeni özellikler

- Arapça ve Türkçe kelime/ibare araması
- Tam ibare, bütün kelimeler ve herhangi bir kelime eşleşme modları
- Arapça hareke ve tatvîl işaretlerini arama sırasında yok sayma
- Elif biçimleri ve elif maksûre için arama normalizasyonu
- Eser, müellif, disiplin, kaynak ve cilt/sayfa etiketiyle sonuç gösterimi
- TXT dosyası ve tanımlı JSON koleksiyonu içe aktarma
- Kişisel dosyaları tarayıcıda IndexedDB ile saklama ve tek tek silme
- Ortak, herkese açık metinler için manifest tabanlı koleksiyon yapısı

### Paketteki dosyalar

- `index.html`: Ana sayfa; Metin Arama modülü bağlantısı eklenmiştir
- `kutuphane.html`: Bibliyografik katalog; Metin Arama bağlantısı eklenmiştir
- `metin-arama.html`: Yeni metin arama ekranı
- `metin-arama.css`: Metin arama ekranı stilleri
- `metin-arama.js`: Koleksiyonu yükleme, normalizasyon, arama ve tarayıcıya dosya aktarma kodu
- `metinler/manifest.json`: Ortak metin koleksiyonunun dosya listesi
- `metinler/demo-korpus.json`: Yalnızca teknik test için oluşturulmuş temsili Arapça metin
- `metinler/belge-sablonu.json`: Gerçek eser metinleri için kayıt şablonu
- `metinler/README.md`: Koleksiyona kaynaklı metin ekleme yönergesi

Mevcut `styles.css`, `app.js`, `kutuphane.css`, `kutuphane.js`, `books.json` ve `assets/` klasörü korunur. Bu güncelleme bunları değiştirmez.

## İlk test

Yayın sonrası şu sayfayı açın:

`https://97kpmtr7s8-dev.github.io/maktabat-al-ilm-/metin-arama.html`

Örnek aramalar:

- `رفع اليدين`
- `الوضوء`
- `طلب العلم`

İlk koleksiyondaki tek kayıt **temsili teknik test verisidir**. Herhangi bir klasik eserden, hadisten veya âlimden alıntı değildir; ilmî delil olarak kullanılmamalıdır.

## Gerçek bir eseri ortak koleksiyona ekleme

1. Eserin dijital metninin yayımlanmasına izin olup olmadığını kontrol edin. Klasik eserin kendisinin kamu malı olması, modern neşrin, dizginin veya dosyanın otomatik olarak serbestçe yayımlanabileceği anlamına gelmez.
2. `metinler/belge-sablonu.json` dosyasını çoğaltın ve yeni bir isim verin.
3. Eser, müellif, kaynak, baskı ve kullanım hakkı bilgilerini doldurun. Bilinmeyen alanları tahmin etmeyin.
4. Metni `pages` dizisine ekleyin. `label` alanında mümkün olduğunca cilt/sayfa veya bölüm numarasını koruyun.
5. Yeni JSON dosyasının yolunu `metinler/manifest.json` içindeki `documentFiles` dizisine ekleyin.
6. JSON dosyasını ve güncellenmiş manifesti GitHub deposundaki aynı `metinler/` klasörüne yükleyin.
7. Metin arama sayfasını yenileyin ve eserin başlığı, kaynak bilgisi ve sayfa etiketlerini kontrol edin.

## Kişisel metin aktarma

Metin Arama ekranındaki dosya alanından `.txt` veya şablona uygun `.json` dosyası eklenebilir. Bu dosyalar sunucuya gönderilmez; yalnızca o tarayıcının siteye ait IndexedDB alanında saklanır. Başka kullanıcılar bu dosyaları göremez. Tarayıcı verileri temizlenirse veya depolama alanı kaldırılırsa yerel kayıtlar kaybolabilir; özgün dosyalarınızı ayrıca saklayın.

TXT dosyaları tek metin parçası olarak alınır; otomatik sayfa tespiti yapmaz. Sayfa/cilt bilgisinin korunması için JSON biçiminde ayrı `pages` kayıtları kullanın.

## Bu sürümde olmayanlar

- PDF metin çıkarma ve OCR
- Taranmış sayfalardan otomatik metin tanıma
- Sunucu tarafında ortak kullanıcı yükleme alanı
- Hesaplar arasında kişisel metin eşitleme
- Büyük koleksiyonlar için sunucu tabanlı tam metin arama altyapısı

Bu sürüm küçük ve orta boy koleksiyonlar için tarayıcı tabanlı bir prototiptir. Çok büyük koleksiyonlara geçerken özel bir arama indeksi/veritabanı ve uygun barındırma mimarisi kurulmalıdır.

## GitHub Pages'e yükleme

1. ZIP dosyasını bilgisayarınızda açın.
2. Paketteki `index.html`, `kutuphane.html`, `metin-arama.html`, `metin-arama.css`, `metin-arama.js` ve `metinler/` klasörünü deponun ana dizinine yükleyin.
3. Var olan `styles.css`, `app.js`, `kutuphane.css`, `kutuphane.js`, `books.json` ve `assets/` dosyalarını silmeyin veya değiştirmeyin.
4. `metinler/` klasörü depo kökünde bulunmalıdır; başka bir klasörün içine taşımayın.
5. `Commit changes` ile kaydedin. GitHub Pages dağıtımı tamamlandığında metin arama sayfasını açın.

GitHub Pages statik dosya yayımlar; bu sürümde yüklenen kişisel dosyalar GitHub'a aktarılmaz. Ortak koleksiyona eklenen her metin dosyası ise herkese açık olur.


## Sürüm 0.5 — PDF metin çıkarımı

- Metin tabanlı PDF dosyaları, Mozilla PDF.js ile tarayıcı içinde okunur. PDF.js sürümü `6.5.438` olarak sabitlenmiştir; resmi proje CDN kullanımını ve tarayıcı entegrasyon örneklerini belgeler.
- Her PDF sayfasının çıkarılan metni ayrı bir kayıt olarak saklanır ve `PDF sayfa N` etiketi taşır. Bu etiket basılı kitap sayfa numarası değildir.
- PDF dosyasının kendisi yüklenmez veya sunucuya gönderilmez. Çıkarılan metin, mevcut IndexedDB tabanlı kişisel koleksiyona eklenir.
- Kişisel koleksiyon JSON olarak dışa aktarılabilir. JSON yedeği de kaynak doğrulaması ve kullanım hakkı kontrolü yapılmadan açık depoya yüklenmemelidir.
- PDF sınırları: dosya başına 30 MB, 500 PDF sayfası ve çıkarılan belge başına 5 milyon karakter.
- Taranmış/görüntü tabanlı sayfalarda metin katmanı yoksa OCR gerekir; bu sürüm OCR yapmaz. Çok sütunlu dizgi, dipnotlar, Arapça metin sıralaması ve satır bölünmeleri her PDF'de elle kontrol edilmelidir.

### Teknik dayanak

PDF.js projesi ve resmi örnekleri: https://github.com/mozilla/pdf.js ve https://mozilla.github.io/pdf.js/examples/
