# مكتبة العلم | Mektebetü'l-İlim

Arapça ve İslami ilimler için kaynak merkezli dijital araştırma ve öğrenme platformu.

## Sürüm 0.3 — Kaynaklı bibliyografik katalog

Bu güncelleme, ana sayfadan erişilebilen bir bibliyografik katalog ekler. Eser kimliği, müellif bilgisi ve belirli bir baskı/neşir/katalog kaydı birbirinden ayrı tutulur.

### Paketteki dosyalar

- `index.html`: Ana sayfa; Dijital Kütüphane bağlantısı ve güncel aşama durumu
- `kutuphane.html`: Bibliyografik katalog arayüzü
- `kutuphane.css`: Katalog tasarımı
- `kutuphane.js`: Arama, filtreleme, sıralama ve ayrıntı panelleri
- `books.json`: Müellif, eser, baskı/neşir ve kaynak verileri
- `README.md`: Proje ve veri ilkeleri

Ana sayfanın mevcut `styles.css`, `app.js` ve `assets/` dosyaları korunur; bu pakette değiştirilmez.

### Bu sürümün kapsamı

- 10 eser kaydı
- 10 müellif kaydı
- 5 ayrı baskı/neşir/katalog kaydı
- 6 ilim alanı
- 25 kaynak bağlantısı

### Doğrulanan belirli katalog örnekleri

- Mâlik b. Enes'in `al-Muwaṭṭaʾ` eseri için Perseus Catalog'da Dâr al-Gharb al-Islāmī, Beyrut, üçüncü baskı ve birinci baskı olarak iki ayrı kayıt bulunur. Katalogdaki `Notes` alanına yazılan isimler bu projede muhakkik/editör kabul edilmemiştir.
- Şâfiî'nin `al-Risāla` eseri için bir Perseus kaydında Ahmed Şâkir açıkça `Editor` alanında gösterilir; aynı katalog kaydı Arapça ve bir cilt metin olarak tanımlar, fakat yayınevi/yıl bilgisi vermez. Ayrı bir HathiTrust kaynaklı kayıt Mustafa el-Bâbî el-Halebî, Mısır ve birinci baskı bilgilerini içerir; `Notes` alanındaki Muhammed Seyyid Kîlânî adı editör olarak yorumlanmamıştır.
- Şâtıbî'nin `al-Muwāfaqāt` eserinin Dâr İbn Affân neşrine ait birinci cilt kaydı; Ebû Ubeyde Meşhûr b. Hasen Âl Selmân'ın metin neşri/ta'liki ve Bekr Ebû Zeyd'in takdimini belirtir. Basım yeri ve yayın yılı kaynak kaydında bulunmadığı için boş bırakılmıştır.

Bu kayıtların kaynak bağlantıları `books.json` içindeki `sources` dizisinde ve katalog arayüzündeki eser ayrıntılarında yer alır.

### Veri modeli

1. `authors`: Müellif kimliği, Arapça adı ve vefat bilgisi
2. `works`: Eser düzeyindeki bibliyografik kayıt
3. `editions`: Belirli baskı/neşir veya kataloglanmış metin kayıtları
4. `sources`: Kayıtların dayandığı dış kaynaklar

### Kayıt ilkeleri

- Boş yayınevi, muhakkik, basım yeri, tarih, cilt veya sayfa alanları tahmin edilmez.
- Katalog kaydının `Notes` alanında adı geçen kişi, açıkça `Editor` veya benzeri bir sorumluluk alanında gösterilmedikçe muhakkik/editör olarak yazılmaz.
- Bir katalog kaydının listelenmesi, o baskının proje tarafından tercih edildiği veya tahkik bakımından üstün görüldüğü anlamına gelmez.
- Katalogda baskı bilgisi bulunmaması, eserin baskısı olmadığı anlamına gelmez.
- Yazma nüsha, matbu baskıdan ayrı kayıt türüdür. Bu sürümde yazma nüshalar henüz ayrı varlık olarak işlenmemiştir.
- Harici bağlantı ilgili sağlayıcının kaydına gider; tam metnin bu sitede barındırıldığı anlamına gelmez.
- Tam metin/PDF eklemeden önce telif, lisans ve kullanım koşulları kontrol edilmelidir.
- `books.json` içindeki başlangıç bibliyografyası akademik neşir değerlendirmesi değildir; her alan, eser ve baskı düzeyinde genişletilerek doğrulanacaktır.

### GitHub Pages'e yükleme

1. ZIP arşivini bilgisayarınızda açın.
2. Paketteki altı dosyayı GitHub deposunun ana dizinine yükleyin ve mevcut dosyaların üzerine yazılmasını onaylayın.
3. `index.html`, `kutuphane.html`, `kutuphane.css`, `kutuphane.js` ve `books.json` dosyaları aynı ana dizinde olmalıdır.
4. `styles.css`, `app.js` ve `assets/` klasörünü silmeyin veya değiştirmeyin.
5. GitHub Pages dağıtımı tamamlandığında şu adresi açın: `https://97kpmtr7s8-dev.github.io/maktabat-al-ilm-/kutuphane.html`

### Yerel test

`fetch()` ile JSON yüklendiği için HTML dosyasını doğrudan `file://` ile açmayın. Proje kökünde şu komutu çalıştırın:

```bash
python3 -m http.server 8000
```

Sonra `http://localhost:8000/kutuphane.html` adresini açın.
