# TEST — Test Senaryoları (docx Bölüm 11)

Her senaryo: numara, amaç, işlem, beklenen sonuç, gerçekleşen sonuç, başarılı/başarısız.
Senaryolar aşağıdaki otomatik testlerin ve tarayıcı kontrollerinin gerçek çıktılarından derlenmiştir:

- `tests/ApiTest.py` — 49 kontrol (okuma uçları)
- `tests/TestYazma.py` — 65 kontrol (yazma uçları + SQL sayfası + iş kuralları; yalnızca `AracAnalizDB_Test`)
- `tests/TestIndexView.py` — 6 kontrol (view/indeks drift)
- Phase 6 temiz kurulum koşusu (yeni klasör + boş veritabanı)

| No | Amaç | İşlem | Beklenen sonuç | Gerçekleşen sonuç | Sonuç |
|---|---|---|---|---|---|
| T01 | CRUD — marka yaşam döngüsü | Test veritabanında marka ekle, güncelle, sil (API + arayüzden) | Ekleme/güncelleme/silme başarılı; mesajlar görünür | Ekleme 200 (yeni ID), güncelleme 200, silme 200; arayüzden eklenen `Faz5UiMarka` onay adımıyla silindi ve listeden kayboldu | Başarılı |
| T02 | CRUD — araç ve fiyat yaşam döngüsü | Araç ekle (880000001), detayda gör, yılını güncelle, fiyat ekle, fiyatı ve aracı sil | Tüm adımlar başarılı; detay güncellemeyi gösterir | Ekleme 200, detayda 2020 → güncelleme sonrası 2021, fiyat eklendi ve detayda göründü, silmeler 200, silinen araçta 404 | Başarılı |
| T03 | CRUD — yinelenen kayıtlar reddedilmeli | Aynı marka adı / aynı YmmID / aynı araç+tarih ikinci kez eklenmeye çalışılır | Her biri 409 ve Türkçe "zaten var" mesajı | Üç deneme de 409 döndü | Başarılı |
| T04 | Hatalı giriş — sınır değerleri | Yıl 1800, kapı 99, negatif fiyat, 1990 tarihi ile kayıt gönderilir | Her biri 400 ve ilgili Türkçe doğrulama mesajı | Yıl: "1900 ile 2030 arasında olmalıdır", kapı/fiyat/tarih mesajları da aynen döndü | Başarılı |
| T05 | Hatalı giriş — olmayan ilişkiler | Olmayan araca fiyat, olmayan modele araç eklenir; olmayan kayıt güncellenir/silinir | 400 (model/arac yok) veya 404 (kayıt yok) | Olmayan araca fiyat 400, modele bağlama 400, olmayan marka/araç güncelleme 404 | Başarılı |
| T06 | Filtreleme — anahtar kelime | Katalogda `Mustang` araması yapılır | 1.041 kayıt, sayfalanmış sonuç | Toplam 1.041, ilk satır "Ford Mustang 2001 Base", 53 sayfa | Başarılı |
| T07 | Filtreleme — marka/bölge/yıl | Ford filtresi, bölge 1 filtresi, yıl aralığı filtresi uygulanır | Ford 39.150, Kuzey Amerika 268.770, yıl aralığı daralır | Üçü de birebir doğru toplamları verdi | Başarılı |
| T08 | Filtreleme — modele göre | Marka seçilince model listesi gelir; Ford modelleri sayılır | Ford için 296 model listelenir | `/api/meta/modeller?markaId=Ford` 296 kayıt döndürdü (tümü 7.785) | Başarılı |
| T09 | Boş sonuç | Eşleşmeyen kelime (`ZZZZYokBoyle`) aranır; fiyatı olmayan markalar sorgusu (Sorgu 3) çalıştırılır | 0 kayıt ve arayüzde "bulunamadı" durumu; hata yok | Katalog boş durumu gösterdi; Sorgu 3 (NOT EXISTS) hiç fiyat kaydı olmayan 374 markayı döndürdü | Başarılı |
| T10 | Sorgulama — SQL sayfası | Sorgu 1 parametresiz çalıştırılır | 10 satır, ilk satır Ford (39.150) | 10 satır döndü, arayüzde tablo görüntülendi | Başarılı |
| T11 | Sorgulama — parametreli ve hatalı parametre | Sorgu 5 `TarihBitis=2026-09-01` ile koşulur; bozuk tarih ve olmayan ID denenir | 37 marka satırı; bozuk tarih 400; olmayan ID 404 | Hepsi beklendiği gibi döndü | Başarılı |
| T12 | Raporlama — panel KPI ve trend | Ana Panel açılır, tarih aralığı değiştirilir | KPI'lar veriyle aynı; trend seçime göre daralır | 311.437 araç, 411 marka, ort. fiyat 35.770,14; "Son 12 Ay" 3 dönem, "Son Dönem" tek nokta gösterdi; sentetik uyarı göründü | Başarılı |
| T13 | Raporlama — histogram ve istatistikler | Histogram kovası 10.000 seçilir; yakıt/çekiş özetleri açılır | Kova toplamı 20.000 kayıt | Toplam 20.000 doğrulandı; istatistik tabloları sentetik uyarıyla görüntülendi | Başarılı |
| T14 | İş kuralları — canlı denemeler | 13 kuralın tamamı "Canlı Dene" ile denenir | 12 kural SQL hatasıyla engellenir, 1 DEFAULT kanıtı `Analiz_Verisi` olur; hiçbir veri değişmez | 12/12 engellendi (örn. SQL 547), DEFAULT kanıtı doğru; test sonunda tüm satır sayıları başlangıçla aynı | Başarılı |
| T15 | Drift — view/indeks tanımları | `TestIndexView.py` koşulur | 6/6 PASS | Dosyalar arası ve DB ile indeks/view tanımları birebir (6/6) | Başarılı |
| T16 | Temiz kurulum | Proje yeni klasöre kopyalanır; boş veritabanı `TumKodlar.sql` + `Data/` CSV'leriyle kurulur; uygulama README adımlarıyla ayağa kaldırılır | Tüm tablolar gerçek sayılarla dolur; uygulama ve API testleri geçer | Boş koşu hatasız, CSV yükleme 311.442+411, ikinci koşu sonrası tüm sayılar birebir (311.437 araç vb.), temiz backend'e karşı ApiTest 48/48, frontend `npm install` + build başarılı | Başarılı |
| T17 | Sentetik uyarı tek bant | Ana Panel, Fiyat Analizi, SQL sayfaları ve araç detay penceresi açılır | Her görünümde tek satırlık "Sentetik demo verisi..." bandı; Detay ile tam metin açılır; kart başına tekrar yok | Panel/Fiyat/SQL'de bant sayısı 1, eski kart uyarıları 0; Detay tam metni gösterdi; katalog detayında bant 1 | Başarılı |
| T18 | 404 ve bağlantı hatası ayrımı | Olmayan araç kimliğiyle detay/fiyat getirilir; backend durdurulup sayfa yenilenir | 404'te yalnızca "Araç bulunamadı."; bağlantı hatasında backend ipucu | 404 kutusu yalnızca mesajı gösterdi (ipucu yok); backend kapalıyken proxy 502'si bağlantı hatası sayıldı ve ipucu çıktı | Başarılı |
| T19 | Boş/geçersiz kimlik koruması | Fiyat sekmesinde boş ve `-5` kimlik ile Getir denenir | Düğme devre dışı; API çağrısı yapılmadan "geçerli bir araç kimliği girin" | Boşken düğme disabled; geçersiz girişte API çağrılmadan yerel doğrulama mesajı; geçerli örnek kimlik (73920154, Porsche 911) 4 fiyat kaydı getirdi | Başarılı |
| T20 | CRUD — fiyat güncelleme | Fiyat kaydı güncellenir (tarih+fiyat); aynı araç+tarihe, negatif fiyata, geçersiz tarihe ve olmayan kayda güncelleme denenir | Güncelleme 200 ve detayda görünür; çakışma 409, hatalı girişler 400, olmayan kayıt 404 | Güncelleme 200 (yeni fiyat detayda göründü); aynı araç+tarihe 409; negatif fiyat ve 1990 tarihi 400; olmayan kayıt 404; ikinci kayıt silindi ve sayılar başlangıca döndü | Başarılı |

## Özet

- Otomatik kontroller: ApiTest 49, TestYazma 65, TestIndexView 6 → **120/120 PASS** (son koşular).
- Kapsam: CRUD (T01-T05, T20), filtreleme (T06-T09), sorgulama (T10-T11), raporlama (T12-T13),
  hatalı giriş (T04-T05, T11, T19, T20), boş sonuç (T09), iş kuralları (T14), drift (T15), temiz kurulum (T16),
  arayüz düzeltmeleri (T17-T19).
- Yazma testleri yalnızca `AracAnalizDB_Test` üzerinde koşuldu; her test sonunda gerçek ve test
  veritabanlarındaki satır sayıları başlangıç değerleriyle aynı olduğu doğrulandı.
