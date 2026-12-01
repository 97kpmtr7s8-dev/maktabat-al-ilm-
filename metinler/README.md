# Mektebetü’l-İlim — metin koleksiyonu (v0.4)

## Klasör düzeni

- `manifest.json`: yayımlanacak metin dosyalarının listesi.
- `demo-korpus.json`: yalnızca arama motoru testi için oluşturulmuş temsili Arapça metin.
- `belge-sablonu.json`: yeni bir metin kaydı hazırlamak için şablon.

## Gerçek bir eseri koleksiyona eklemek

1. Metnin kullanım hakkını ve kaynağını kontrol edin. Bir eserin klasik olması, kullanılan modern neşrin, dizginin veya dijital dosyanın otomatik olarak serbestçe yayımlanabileceği anlamına gelmez.
2. `belge-sablonu.json` dosyasını çoğaltıp yeni bir JSON dosyası oluşturun.
3. `title`, `author`, `source`, `edition`, `rights` ve `pages` alanlarını doldurun. Bilinmeyen künye bilgisini tahmin etmeyin; `Belirtilmemiş` yazın.
4. Her sayfa veya metin parçasını `pages` dizisinde ayrı kayıt olarak tutun. `label` alanına mümkünse cilt/sayfa veya bölüm bilgisini yazın.
5. Yeni dosyanın yolunu `manifest.json` içindeki `documentFiles` listesine ekleyin.
6. İlgili JSON dosyasını ve güncellenmiş manifesti GitHub deposunun ana dizinindeki `metinler/` klasörüne yükleyin.
7. Sayfayı yenileyip metin aramasında test edin.

## JSON biçimi

Her dosya şu yapıda olmalıdır:

```json
{
  "documents": [
    {
      "id": "benzersiz-kayit-kimligi",
      "title": "Eser başlığı",
      "titleArabic": "عنوان الكتاب",
      "author": "Müellif",
      "discipline": "Hadis",
      "source": "Metnin kaynağı",
      "edition": "Baskı/neşir bilgisi",
      "rights": "Kullanım hakkı",
      "recordStatus": "review-needed",
      "pages": [
        { "label": "Cilt 1, sayfa 25", "text": "Sayfa metni..." }
      ]
    }
  ]
}
```

## Önemli sınırlar

- `demo-korpus.json` gerçek bir kitaptan alıntı değildir; ilmî delil veya kaynak olarak kullanılmamalıdır.
- Arayüzde TXT ve bu JSON şeması desteklenir. PDF/OCR, taranmış sayfa tanıma ve otomatik sayfa çıkarımı bu sürümde yoktur.
- Web sitesine eklenen `metinler/` dosyaları herkese açık olur. Özel veya paylaşma izni bulunmayan dosyaları yüklemeyin.
- Arama tarayıcıda yapılır; bu sürümde merkezi kullanıcı hesabı veya sunucu taraflı arama veritabanı bulunmaz.
