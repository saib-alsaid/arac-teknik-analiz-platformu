# AUDIT — Dış Denetçi Raporu (Veritabani_Donem_Projesi.docx Bölüm 1-14)

**Denetçi yöntemi:** `docs/PROGRESS.md` ve önceki tüm iddialar yok sayıldı. Gereksinim
metni `Veritabani_Donem_Projesi.docx` dosyasından satır satır çıkarıldı (14 bölüm +
§6 teknik tablosu + §3 konu tabloları). Her gereksinim gerçek dosyalar, çalışan
uygulama (ASP.NET Core API + React/Vite) ve `AracAnalizDB_Test` veritabanı üzerinde
SQL sorgularıyla doğrulandı. Kod değiştirilmedi; hiçbir şey push edilmedi.

**Kullanılan veritabanları:** `AracAnalizDB_Test` (birincil kanıt), `AracAnalizDB`
(sayım çapraz kontrolü), temiz kurulum için geçici `AuditCloneDB_Test` ve
`AuditTemizDB_Test` (denetim bitince silindi). Satır sayıları: CarDetails 311.442,
tblMakes 411, Markalar 411, Modeller 7.785, AltModeller 5.533, DonanimPaketleri 9.745,
KasaTipleri 94, CekisTipleri 22, YakitTipleri 18, Motorlar 3.038, Araclar 311.437,
Bolgeler 3, AracBolgeleri 484.819, FiyatGecmisi 20.000.

**Durum anahtarı:** TAM = kanıtıyla karşılandı · KISMEN = kısmen karşılandı/yorum farkı ·
EKSİK = yok · DOĞRULANAMADI = bu artefaktlardan doğrulanamıyor.

**Özet sayı (Bölüm A tablosu, 110 satır):** TAM 72 · KISMEN 23 · EKSİK 9 · DOĞRULANAMADI 6.

---

## A. Ana gereksinim tablosu (Bölüm 1-14, gereksinim başına bir satır)

| Bölüm | Gereksinim (docx'ten alıntı) | Kanıt (dosya:satır / ekran / SQL) | Durum | Eksik |
|---|---|---|---|---|
| 1 | "Gerçek bir ihtiyaca yönelik veritabanı ve bu veritabanı ile entegre çalışan web uygulaması geliştirilecektir" | `TumKodlar.sql` (812 satır) + `SourceCode/backend` + `SourceCode/frontend`; uygulama çalışır durumda doğrulandı (bkz. Bölüm E) | TAM | — |
| 1 | "Uygulama veri ekleme, silme, güncelleme, listeleme ... işlemlerini desteklemelidir" | Veri Yönetimi ekranı `SourceCode/frontend/src/pages/VeriYonetimi.jsx:50-53`; uçlar `YonetimMarkaBolgeController.cs`, `YonetimAracController.cs`, `YonetimFiyatController.cs` | TAM | Fiyat güncelleme eksik (bkz. 8.2) |
| 1 | "...sorgulama, analiz, görselleştirme ve raporlama işlemlerini desteklemelidir" | 15 analiz sorgusu `TumKodlar.sql:547-791`; SQL sayfası, Ana Panel, Fiyat Analizi sayfaları | TAM | — |
| 1 | "Projenin mesleki portföye eklenebilecek bir ürün niteliğinde olması hedeflenmektedir" | Öznel hedef; ürün çalışır durumda ancak bu nitelik dosyadan doğrulanamaz | DOĞRULANAMADI | — |
| 2 | "Projeler 2 kişilik gruplar halinde gerçekleştirilecektir" | `README.md:6` grup üyeleri `[DOLDURULACAK]`; rapor kapak s.1 aynı; `git shortlog`: 4 commit, tek yazar (Saeb) | EKSİK | İki üyenin adı/numarası hiçbir yerde yok |
| 2 | "Her grup gerçek bir probleme yönelik kendi konusunu belirleyecektir" | Konu: araç teknik analiz ve piyasa platformu (`README.md:1-4`, rapor s.2 problem tanımı) | TAM | — |
| 2 | "SQL Server, PostgreSQL, MySQL, MariaDB veya başka bir ilişkisel veritabanı kullanılabilir" | SQL Server: `TumKodlar.sql:4`, bağlantı `SourceCode/backend/appsettings.json:4` | TAM | — |
| 2 | "Uygulama web tabanlı olmalıdır. Programlama dili, framework ve kütüphane seçimi serbesttir" | React+Vite frontend, ASP.NET Core (.NET 10) backend; `package.json:11-19`, `AracAnaliz.Api.csproj:3` | TAM | — |
| 2 | "Tüm bileşenler entegre ve çalışır durumda olmalıdır" | Denetimde backend (5100) + frontend (5173) ayağa kaldırıldı; tüm sayfalar ve API uçları canlı test edildi (Bölüm E) | TAM | — |
| 2 | "Her iki öğrenci de veritabanı tasarımına, SQL sorgularına ve uygulamaya hâkim olmalıdır" | Sözlü savunma konusu; repoda iki üyeyi gösteren kanıt yok (tek git yazarı) | DOĞRULANAMADI | — |
| 2 | "Tüm kaynak kodları GitHub'a yüklenmeli ve rapor ve repository bağlantısı paylaşılmalıdır" | GitHub deposu anonim clone ile doğrulandı (HEAD `b89016c` = origin); bağlantı `README.md:8` ve rapor s.18'de var; rapor `Project_Report.pdf` repoda | TAM | İki üye katkısı ayrıca EKSİK (13.6) |
| 3 | "Aşağıdaki konulardan biri seçilebilir veya farklı bir konu önerilebilir" | Kendi konusu: araç kataloğu teknik/piyasa analizi (docx §3 tablolarında birebir yok; "farklı konu" kapsamında) | TAM | — |
| 3 | "Projeler yalnızca CRUD işlemlerinden oluşmamalı; anlamlı analiz ve raporlar üretmelidir" | 15 parametreli analiz sorgusu, KPI/grafik ekranları, CSV dışa aktarım (`AnaPanel.jsx:78-100`) | TAM | — |
| 3 | (3.1-3.6 konu başlıkları: kendi konusunu seçme serbestisi) | Proje ulaşım/araç temalı kendi konusudur; başlık seçimi raporda gerekçeli (s.2) | TAM | — |
| 4 | "İhtiyaç analizi, sistem kapsamı ve iş kuralları" | Rapor s.2 (problem, ihtiyaç analizi, kapsam) ve s.2-3 (13 iş kuralı tablosu) | TAM | — |
| 4 | "ER diyagramı, en az 10 ilişkili tablo, ilişki kardinaliteleri" | `ER_Diagram.pdf` (1 sayfa, 12 tablo + kardinalite etiketleri); Test DB'de 12 proje tablosu `sys.tables` ile doğrulandı; rapor s.4-5 ilişkiler listesi | TAM | Kardinalite alt sınırları bkz. 4.3 |
| 4 | "İhtiyaca uygun bire bir, bire çok ve çok-çok ilişkiler" | 1:n çok sayıda (11 FK, `sys.foreign_keys`); çok-çok: Araclar-Bolgeler köprüsü `AracBolgeleri` (`TumKodlar.sql:202-210`); **1:1 ilişki yok** | KISMEN | Bire-bir örneklemesi bulunmuyor |
| 4 | "Primary Key, Foreign Key, uygun veri tipleri" | Test DB katalog: 12 PK, 11 FK (`sys.key_constraints`/`sys.foreign_keys`); tipler `TumKodlar.sql:87-224` | TAM | — |
| 4 | "NOT NULL, UNIQUE, CHECK ve DEFAULT kısıtları" | Test DB: UNIQUE 10, CHECK 7, DEFAULT 9 (`sys.*` sayımları); tanımlar `TumKodlar.sql:89-221` | TAM | — |
| 4 | "En az üçüncü normal form (3NF) ve veri bütünlüğü" | Boyut tablosu tasarımı `TumKodlar.sql:85-224`; rapor s.5 normalizasyon açıklaması; FK bütünlüğü katalogdan doğrulandı | TAM | Üretim DB yedeğinde projeye ait olmayan `sysdiagrams` tablosu (bkz. Zayıflık 9) |
| 4 | "Tablolar yalnızca minimum sayıyı karşılamak için değil, gerçek ihtiyaçlara yönelik tasarlanmalıdır" | 12 tablonun tamamı sorgu/uygulamada kullanılıyor; köprü tablo gerçek çok-çok ihtiyacı (Region parçalama) | TAM | — |
| 5 | "Veriler öğrenciler tarafından oluşturulabilir veya açık veri kaynaklarından otomatik olarak çekilebilir" (kaynak listesi: GitHub, Kaggle, UCI, ...) | CSV'ler repoda: `Data/CarDetails.csv` (311.442 satır), `Data/tblMakes.csv` (411); otomatik BULK aktarım `Scripts/VeriYukle.sql` + `TumKodlar.sql` Bölüm 3 | KISMEN | Kaynağın nereden geldiği tanımlı değil (bkz. 5.6) |
| 5 | "API üzerinden veri çekme, CSV, Excel, JSON ve XML dosyalarını otomatik işleme" | CSV otomatik işleme var (BULK INSERT, `VeriYukle.sql:45-52`); API/Excel/JSON/XML çekme kodu yok | KISMEN | Yalnızca CSV yolu mevcut |
| 5 | "İzin verilen sitelerden web scraping, veri aktarım scriptleri ve periyodik güncelleme" | Veri aktarım scripti var (`VeriYukle.sql`, `TumKodlar.sql` §3); scraping yok; periyodik/zamanlanmış güncelleme yok | KISMEN | Scraping ve periyodik güncelleme yok |
| 5 | "Veri temizleme, ön işleme ve farklı kaynakları birleştirme" | `TumKodlar.sql:226-365`: TRY_CAST, yıl dışlama, NumDoors NULL, STRING_SPLIT ile Region parçalama, motor imza tekilleştirme; 2 kaynak (CarDetails+tblMakes) birleştiriliyor | TAM | — |
| 5 | "Toplam en az 1.000 gerçekçi kayıt bulunmalıdır" | Araclar 311.437 gerçek katalog kaydı (Test DB `COUNT(*)`); kaynak 311.442 satırdan 5'i elenmiş | TAM | Not: FiyatGecmisi 20.000 kayıt sentetik ve açıkça beyanlı (`README.md:10-15`); bu satır katalog kaydına dayanıyor |
| 5 | "Kaynak bağlantıları raporda ve README dosyasında belirtilmelidir" | `README.md:30` `[DOLDURULACAK: veri kaynağının bağlantısı]`; rapor s.1 ve s.18 aynı yer tutucu | EKSİK | Kaynak URL'si ve lisans her iki yerde de yok |
| 5 | "Eksik, hatalı ve tekrarlanan kayıtlar uygun şekilde işlenmeli; ilişkiler korunmalıdır" | 1900 öncesi 5 satır dışlanır (`TumKodlar.sql:337`), sayısal olmayan ymm_id atlanır (338), NOT EXISTS ile tekilleştirme; 311.442→311.437 farkı birebir mutabık | TAM | — |
| 5 | "Kişisel veriler izinsiz kullanılmamalı, veri lisanslarına uyulmalıdır" | Veri araç kataloğu (kişisel veri görünmüyor); ancak kaynak/lisans tanımsız olduğu için lisans uyumu doğrulanamıyor | DOĞRULANAMADI | Lisans bilgisi yokluğunu bkz. 5.6 |
| 6 | "Bir sorgu birden fazla tekniği içerebilir" | Örn. S7 Q5: 4 tablo JOIN + korelasyonlu alt sorgu + MAX + ORDER BY (`TumKodlar.sql:609-631`) | TAM | — |
| 6 | "Her sorgu anlamlı bir iş problemine çözüm üretmelidir" | 14 sorgu işlevsel; **Sorgu 3 hatalı mantıkla yanlış sonuç üretiyor** (bkz. Bölüm C, Zayıflık 3) | KISMEN | Q3 çözülememiş durumda |
| 6 | "Basit SELECT sorguları tek başına yeterli değildir" | 15 sorgunun tamamı JOIN/alt sorgu/gruplama/CASE içeren ileri düzey sorgular | TAM | — |
| 6 | Teknik minimumları (INSERT/UPDATE/DELETE/WHERE/ORDER BY/DISTINCT/LIKE-BETWEEN-IN/JOIN'ler/GROUP BY/HAVING/COUNT-SUM-AVG-MIN-MAX/Subquery/Correlated/CASE WHEN/View) | Ayrıntı Bölüm B tablosunda | KISMEN | INNER JOIN kelimesi hiç yok; IN 3 kez (bkz. Bölüm B) |
| 7 | "En az 10 farklı ileri düzey analiz problemi SQL ile çözülmelidir" | 15 sorgu tanımlı ve çalışıyor (`TumKodlar.sql:547-791`); API ve doğrudan SQL ile satır sayıları alındı (Bölüm C) | TAM | Q3 hatası ve Q11/Q12, Q1/Q14 benzerliği sayıyı şişiriyor (bkz. Zayıflık 14) |
| 7 | "Belirli dönemde en yüksek performanslı ilk 10 kayıt" | S1 ilk 10 marka; S2 TOP 50 fiyat; S5 marka başına en pahalı — "performans/dönem" yorumu fiyat/araç sayısıyla | KISMEN | Dönem + performans birleşimi tam değil |
| 7 | "Kategori ortalamasının üzerindeki kayıtlar" | S2 genel ortalamanın üzeri (`TumKodlar.sql:559-569`); **kategori bazlı ortalama eşiği yok** | KISMEN | Kategori ortalaması yerine genel ortalama |
| 7 | "Hiç işlem yapılmamış ürünler veya kullanıcılar" | S8 fiyatsız araçlar (50 satır TOP); S3 amaçlanan ama hatalı (Packard yanlış pozitifi) | KISMEN | S3 bozuk |
| 7 | "Birden fazla kriteri sağlayan kayıtlar" | S15 marka IN + yıl BETWEEN + LIKE GT; S9 çoklu LIKE + HAVING | TAM | — |
| 7 | "Aylık ve yıllık değişim oranları" | S6 iki dönem arası % değişim (`TumKodlar.sql:633-654`); aylık seri uygulama trendinde | TAM | — |
| 7 | "Kategori bazında en yüksek ve düşük değerler" | S5 marka başına maksimum; S10 çekiş başına MIN/MAX/AVG/SUM | TAM | — |
| 7 | "Dönemsel artış veya azalış gösteren kayıtlar" | S6 % değişime göre sıralı; ancak sentetik formül gereği tüm markalar artıyor, azalış senaryosu oluşmuyor | KISMEN | Azalış örneği yok |
| 7 | "Üç veya daha fazla tablodan anlamlı sonuçlar" | S1,S3,S5,S6,S10,S11,S12,S14,S15 (9 sorgu, Bölüm B) | TAM | — |
| 7 | "Her kategoride en başarılı ilk üç kayıt" | Yok: S5 kategori başına yalnız TOP 1; ROW_NUMBER/per-category TOP-3 sorgusu yok | EKSİK | — |
| 7 | "İki farklı dönemin karşılaştırılması" | S6 iki dönem % değişim; Fiyat Analizi marka karşılaştırma grafiği | TAM | — |
| 7 | "Bir koşulu sağlayıp diğerini sağlamayan kayıtlar" | S8 fiyat kaydı olmayan araçlar (LEFT JOIN IS NULL); anti-join kalıbı doğru çalışıyor | TAM | — |
| 7 | "Bölgesel performans karşılaştırması" | S7 bölge payı %55,44 / %39,1 / %5,4 (3 satır) | TAM | "Performans" burada dağılım payı |
| 7 | "Farklı veri kaynaklarının karşılaştırılması" | Yok: CarDetails ile tblMakes karşılaştırılmıyor; sentetik fiyat ile katalog karşılaştırması yok | EKSİK | — |
| 7 | "Tekrarlanan veya eksik kayıtların tespiti" | Bölüm 7'de tespit sorgusu yok (temizlik Bölüm 3'te yapılmış, analiz sorgusu olarak sunulmamış) | EKSİK | — |
| 7 | "Eşik değerin üzerindeki veya altındaki kayıtlar" | S11/S12 eşik üstü markalar; S14 HAVING ≥5.000 | TAM | Eşik altı örneği yok (üst eşiği yeterli) |
| 7 | "Yüzdelik dağılımlar ve oranlar" | S7 pay %; S6 değişim % | TAM | — |
| 7 | "En sık birlikte görülen ürünler veya özellikler" | 15 SQL sorgusunda yok; kasa×çekiş matrisi yalnız uygulama API'sinde (`MarkaBolgeController.cs:48-62`, heatmap ekranı) | EKSİK | SQL problemi olarak yok |
| 7 | "Geçmiş ortalamadan farklılaşan kayıtlar" | S2 genel ortalamadan sapma kısmen; geçmişe dönük (pencere/LAG) sapma sorgusu yok | KISMEN | Zamansal sapma yok |
| 7 | "Bir grubun toplam içindeki payı" | S7 bölge payı; panel top-markalar payı (`PanelController.cs:95-105`) | TAM | — |
| 7 | "Çok kriterli karşılaştırmalı sıralama" | S6 ORDER BY % değişim; S15 ORDER BY yıl+ad; S10 ORDER BY ortalama | TAM | — |
| 8 | "Ana yönetim paneli (Dashboard)" | Ana Panel sayfası canlı doğrulandı: 6 KPI kartı, trend, donut, sıralamalar (tarayıcı ekran görüntüsü ile) | TAM | — |
| 8 | "Veri ekleme, güncelleme, silme ve listeleme ekranları" | Marka/Bölge/Araç tam CRUD UI; **Fiyat: ekleme+silme var, güncelleme yok** (backend'de de PUT yok: `YonetimFiyatController.cs` yalnız POST/DELETE); Modeller ve boyut tabloları için yönetim UI yok | KISMEN | Fiyat UPDATE ekranı/API'si eksik |
| 8 | "Arama ve filtreleme" | Katalog: anahtar kelime + 7 filtre + yıl aralığı (`AracKatalogu.jsx:151-249`, `AraclarController.cs:25-36`) | TAM | — |
| 8 | "SQL sorgulama, grafiksel analiz ve raporlama ekranları" | SQL Sorguları sayfası; Fiyat Analizi grafikleri; Ana Panel CSV dışa aktarımı | TAM | — |
| 8 | "Hata ve bilgilendirme mesajları" | `Durum.jsx:48-68` hata kutusu (404/bağlantı ayrımı), Türkçe API mesajları (`HataCevir.cs:10-32`), başarı bildirimleri (`VeriYonetimi.jsx:46-48`) | TAM | — |
| 8 | "Tüm veriler veritabanından dinamik alınmalıdır. Sabit istatistikler, grafikler ve sorgu sonuçları kabul edilmeyecektir" | Frontend kaynak taraması: sabit sayı yok; tüm sayılar API'den. İstisnalar: alt başlık metni "311 binden fazla" (`App.jsx:61`, yaklaşık betimleme) ve Markalar sayfasında tarayıcıda toplama (`MarkalarBolge.jsx:39-47`) | TAM | Betisel sabit metin küçük istisna |
| 9.1 | "En az 5 KPI bulunmalıdır" | 6 KPI kartı Ana Panel'de + API'de 8 değer (Bölüm D listesi) | TAM | — |
| 9.2 | "SQL sonuçlarıyla en az 5 farklı grafik veya görselleştirme oluşturulmalıdır" | 5 ECharts grafiği + 2 CSS sıralama çubuğu grubu (Bölüm D listesi); 4 farklı grafik tipi (line, pie, bar, heatmap) | TAM | Tip sayısı 4, örnek sayısı 6+ |
| 9.3 | "Dashboard üzerinden tüm SELECT ve analiz sorgularına erişilebilen ayrı bir bölüm" | SQL Sorguları sayfası (`SqlSorgulari.jsx`); liste API'den `TumKodlar.sql` Bölüm 7 ayrıştırılarak gelir (`TumKodlarSorgulari.cs:41-134`) | TAM | — |
| 9.3 | "Her sorgu için numara, ad, amaç, SQL tekniği, SQL kodu, çalıştırma butonu, varsa parametre girişleri, sonuç tablosu ve kayıt sayısı gösterilmelidir" | Hepsi canlı doğrulandı: `SqlSorgulari.jsx:74-79` (numara/ad), `:86-100` (ad/amaç/teknik/kod), `:102-117` (parametreler), `:119-121` (çalıştır), `:129-133` (kayıt sayısı), `:137-156` (sonuç tablosu) | TAM | — |
| 9.3 | "Öğretim elemanı web uygulamasından sorgu kodlarına ve güncel sonuçlara doğrudan erişebilmelidir" | Kod dosyadan canlı okunur (ayrışma imkânsız tasarım); çalıştırma güncel DB sonucunu döndürür; 15 sorgu API ile koşuldu (Bölüm C) | TAM | Dosya bulunamazsa sayfa 500 verir (`TumKodlarSorgulari.cs:37-38`) |
| 9.3 | "INSERT, UPDATE ve DELETE ilgili yönetim ekranlarında gerçekleştirilmeli ve kodları dokümante edilmelidir" | Ekranlar var (fiyat güncellemesi hariç, bkz. 8.2); SQL kodları `TumKodlar.sql` Bölüm 5'te ve controller yorumlarında belgeli; UI'da CRUD SQL'i gösterilmiyor | KISMEN | CRUD kodları UI'da görünmüyor; fiyat UPDATE yok |
| 9.3 | "Kontrolsüz SQL komutları çalıştırılmamalıdır" | Serbest SQL yok: DTO yalnız parametre alır (`SqlSorgulariController.cs:113-117`), SELECT-only guard (`:60-61`), parametreli Dapper; gövdeye `sql:"DROP TABLE"` enjeksiyon denemesi etkisiz kaldı (denetimde test edildi) | TAM | — |
| 9.4 | "Tarih aralığı, yıl, ay, kategori, ülke, şehir, bölge, minimum/maksimum değer, durum, anahtar kelime, kullanıcı, müşteri veya firma gibi filtreler projeye uygun olarak kullanılmalıdır" | Katalog: anahtar kelime, marka, model, kasa, çekiş, yakıt, bölge, yıl min/maks; Panel/Fiyat: dönem seçici; SQL: parametreler. Ay/fiyat-aralığı/durum filtresi yok | TAM | Proje için gerekli filtrelerin çoğu mevcut (fiyat aralığı yok) |
| 9.4 | "Kullanıcı girdileri parametreli SQL sorguları ile işlenmelidir" | Tüm girdiler Dapper parametresi (`AraclarController.cs:82-91`, LIKE kaçışları `:50,70`); injection testi ApiTest'te PASS | TAM | — |
| 10 | "En az 10 iş kuralı veya sistem gereksinimi belirlenmeli ve canlı olarak gösterilmelidir" | 13 kural, İş Kuralları sayfasından canlı deneniyor; denetimde 12 engelleme + 1 DEFAULT kanıtı doğrulandı (Bölüm D) | TAM | — |
| 10 | "Tekrarlanan kayıtların engellenmesi" | Kurallar 4,5,6,7,10 (UNIQUE/PK); canlı: SQL 2627 | TAM | — |
| 10 | "Zorunlu alanların kontrolü" | Kural 11 (NOT NULL, canlı SQL 515) + API doğrulamaları (`YonetimAracController.cs:112-131`) | TAM | — |
| 10 | "Negatif olmamasına gereken değerlerin kontrolü" | Kurallar 3,12 (CHECK >0, canlı SQL 547) | TAM | — |
| 10 | "Geçersiz tarih girişlerinin engellenmesi" | Yalnız API katmanı: 2000-2100 aralığı (`YonetimFiyatController.cs:32-33`); DB'de Tarih CHECK'i yok, doğrudan SQL her tarihi kabul eder (kural denemeleri 2099 kullanıyor) | KISMEN | DB kısıtı yok |
| 10 | "İlişkili kayıtların bütünlüğünün korunması" | Kurallar 8,9 (FK, canlı SQL 547); silme öncesi bağımlılık kontrolleri (`YonetimMarkaBolgeController.cs:90-96,177-183`) | TAM | — |
| 10 | "İnternetten alınan verilerin tekrar kontrolü" | Böyle bir mekanizma/kayıt yok | EKSİK | Örnek kural karşılanmıyor |
| 10 | "Kaynak ve güncelleme tarihlerinin saklanması" | Kısmen: Markalar/Modeller/Araclar'da Olusturma+Guncelleme; Motorlar/Fiyat'ta yalnız Olusturma; 6 boyut/köprü tablosunda hiç yok; Kaynak sütunu yalnız FiyatGecmisi'nde | KISMEN | Kapsam parçalı |
| 10 | "Kriterlere göre filtreleme" | Katalog filtreleri (bkz. 9.4) | TAM | — |
| 10 | "Koşulları sağlayan kayıtların raporlanması" | 15 analiz sorgusu + SQL sayfası | TAM | — |
| 10 | "Kategori ve dönem karşılaştırmaları" | S6 dönem; Fiyat marka karşılaştırma; S7 bölge | TAM | — |
| 11 | "En az 10 test senaryosu hazırlanmalıdır. Her testte numara, amaç, işlem, beklenen sonuç, gerçekleşen sonuç ve başarılı/başarısız durumu belirtilmelidir" | `docs/TEST.md:11-31`: T01-T19, 6 sütunun tamamı mevcut | TAM | Rapor PDF s.16 metni "16 senaryo" diyor ama tablosu T19'a kadar — sayı tutarsızlığı (Zayıflık 4) |
| 11 | "CRUD ... senaryoları test edilmelidir" | T01-T05 (marka/araç/fiyat yaşam döngüsü, yinelenen kayıt reddi) | TAM | — |
| 11 | "filtreleme ... test edilmelidir" | T06-T08 (anahtar kelime 1.041, marka/bölge/yıl, model 296) | TAM | — |
| 11 | "sorgulama ... test edilmelidir" | T10-T11 (SQL sayfası, parametreli/hatalı parametre) | TAM | — |
| 11 | "raporlama ... test edilmelidir" | T12-T13 (KPI/trend, histogram toplam 20.000) | TAM | — |
| 11 | "hatalı giriş ... test edilmelidir" | T04, T05, T11, T19 | TAM | — |
| 11 | "boş sonuç senaryoları test edilmelidir" | Katalog boş durumu gerçek; ancak T09'daki "Sorgu 3 → 0 satır" kaydı yanlış (fiilen 1 hatalı satır, Bölüm C) | KISMEN | T09 kaydı hatalı |
| 11 | (Otomatik testlerin taşınabilirliği) | ApiTest 48/48 ve TestYazma 55/55 denetimde PASS; fakat TestIndexView sabit `C:\veritaban_proje` yolu (`tests/TestIndexView.py:10`) ve üretim DB adı (`:96`) kullanıyor — clone'da koşulduğunda özgün ağacı test ediyor | KISMEN | Testler başka makinede/kopyada aynen çalışmayabilir |
| 12 | "Kapak, grup üyeleri, proje adı, amaç ve kapsam" | Kapak + proje adı + amaç/kapsam var (rapor s.1-2); grup üyeleri yer tutucu | KISMEN | Üye adları/numaraları yok |
| 12 | "Problem tanımı, ihtiyaç analizi, kullanılan teknolojiler" | Rapor s.2 (1. ve 2. bölümler) | TAM | — |
| 12 | "Sistem gereksinimleri ve iş kuralları" | Rapor s.2-3 (13 kural tablosu) | TAM | — |
| 12 | "Veri kaynakları ve veri toplama yöntemleri" | Yöntem anlatılıyor (s.3-4); **kaynak bağlantısı/lisans yer tutucu** | KISMEN | Bkz. 5.6 |
| 12 | "ER diyagramı, tablolar, ilişkiler, veri sözlüğü ve normalizasyon" | Rapor s.4-7: ER önizleme (s.4, tam hâli `ER_Diagram.pdf`), tablo listesi, 11 ilişki, tam veri sözlüğü, 1NF-3NF açıklaması | TAM | — |
| 12 | "SQL sorguları, açıklamaları ve ileri düzey problem çözümleri" | Rapor s.7-12: teknik tablosu + 15 sorgunun kodu; dosya `TumKodlar.sql` Bölüm 7 ile birebir | TAM | Q3'teki hatalı yorum iddiası rapora yansımamış ama dosyada duruyor (Bölüm C) |
| 12 | "Web uygulaması, Dashboard ve görselleştirme ekran görüntüleri" | Rapor s.12-15'te 7 ekran görüntüsü (PDF sayfa 12:1, 13:2, 14:2, 15:2 görsel); `docs/ekran-goruntuleri/01-07.png` repoda | TAM | — |
| 12 | "Test senaryoları ve sonuçları" | Rapor s.15-17 tablo (T01-T19) + `docs/TEST.md`; fakat rapor tablosunda "İşlem" sütunu yok ve metin "16 senaryo" diyor | KISMEN | Sayı/sütun tutarsızlığı |
| 12 | "Görev dağılımı" | Rapor s.18: `[DOLDURULACAK: her öğrencinin üstlendiği işler ...]` | EKSİK | Görev dağılımı yazılmamış |
| 12 | "Sonuç ve değerlendirme" | Rapor s.18 sonuç + dürüst sınırlamalar (sentetik veri, arama süresi, .bak boyutu) | TAM | — |
| 12 | "GitHub repository bağlantısı ve kaynakça" | Bağlantı s.18'de var; kaynakça 4 genel madde (resmî belgeler, GitHub, tasarım videosu) — veri kaynağı maddesi yer tutucu | KISMEN | Bibliyografya zayıf; kaynak linksiz |
| 13 | "Tüm kaynak kodları, veritabanı kodları, dokümantasyon ve kurulum dosyaları GitHub'a yüklenmelidir" | Anonim clone ile doğrulandı: kodlar, `TumKodlar.sql`, `Database.bak.zip`, CSV'ler, rapor, ER, ekran görüntüleri repoda (109 MB) | TAM | Gitignore'daki docx/.bak/.mp4 bilerek dışarıda (`README.md:65-68`) |
| 13 | "TumKodlar.sql dosyasında veritabanı ve tablo oluşturma, PK/FK, kısıtlamalar, INSERT, UPDATE, DELETE, SELECT, JOIN, alt sorgular, gruplama, analiz ve View kodları bulunmalıdır" | §1 DB (34-39), §2 DDL+PK/FK/kısıtlar (85-224), §3 INSERT aktarım, §5 CRUD (395-468), §6 3 view, §7 15 SELECT | TAM | — |
| 13 | "Her sorgunun numarası, amacı ve açıklaması SQL yorum satırı olarak yazılmalıdır" | S7 her sorguda `-- Sorgu N:`, `-- Amaç:`, `-- Teknik:` (`TumKodlar.sql:547-791`); API bunları ayrıştırıp gösteriyor | TAM | — |
| 13 | "SQL Server için .bak ... uygun SQL yedeği paylaşılmalıdır" | `Database.bak.zip` (32 MB) repoda; içindeki `.bak` (214 MB) çıkarılıp geri yüklendi ve sayılar doğrulandı; ham .bak repoda yok (100 MiB sınırı gerekçesi `README.md:65-68`) | KISMEN | Format zip; ham .bak teslimde yok |
| 13 | "README dosyası proje adı, grup üyeleri, teknolojiler, veri kaynakları, kurulum, çalıştırma, ekran görüntüleri ve varsa canlı uygulama bağlantısı içermelidir" | Ad (`README.md:1`), teknolojiler (19-25), kurulum (38-63), çalıştırma (72-89), 7 görüntü (93-105) var; üyeler (`:6-7`), kaynak linki (`:30`), canlı adres (`:138`) yer tutucu | KISMEN | Üç bilgi eksik |
| 13 | "Her iki üyenin GitHub katkıları beklenmektedir. Commit geçmişi incelenebilir" | `git shortlog -sne`: 4 commit, tek yazar `Saeb <alsaeedsaeb@gmail.com>`, hepsi 2026-12-30 | EKSİK | İkinci üye katkısı yok |
| 13 | "Şifreler, API anahtarları ve kişisel veriler yüklenmemelidir" | İzlenen metin dosyalarında tarama: yalnız "şifre kullanmayın" uyarıları; bağlantı Windows kimlik doğrulamalı (`appsettings.json:4`); `.gitignore:18-23` gizli dosyaları dışlıyor | TAM | — |
| 13 | "Repository öğretim elemanının erişimine açık olmalıdır" | Kimlik sormadan `git clone` başarılı oldu (public) | TAM | — |
| 14 | "Yapay zekâ, açık kaynak kodlar ve teknik dokümantasyondan destek alınabilir. Öğrenciler tüm kodları anlamak, açıklamak ve değiştirebilmekle sorumludur" | Repoda yapay zekâ kullanımı beyanı yok (yalnız tasarım şablonu videosu kredisi, rapor s.2); anlama sorumluluğu sözlü savunmada sınanır | DOĞRULANAMADI | AI kullanım bildirimi yok |
| 14 | "Kodları açıklayamamak değerlendirmede dikkate alınır" | Savunma olgusu; artefaktlardan doğrulanamaz | DOĞRULANAMADI | — |
| 14 | "Başka bir projenin doğrudan kopyalanması kabul edilmez" | Kod tabanında başka projeye ait kopya bulgusuna rastlanmadı; benzerlik taraması yapılmadığı için negatif kanıtlanamıyor | DOĞRULANAMADI | — |

---

## B. Bölüm 6 — SQL teknikleri (yalnız gerçek kullanımlar; yorum ve metinler elendi)

Sayım yöntemi: `TumKodlar.sql` içinden blok/yorum satırları ve string literaller
çıkarılarak kelime sınırlarıyla sayıldı. "Sorgu no" = Bölüm 7'deki 1-15 numaralı
analiz sorguları. Dosya geneli sayılar Bölüm 3 (aktarım), 5 (CRUD), 6 (view)
kullanımlarını da içerir.

| Teknik | Asgari (docx B6) | Gerçek sayı (dosya geneli) | Bölüm 7'de | Sorgu numaraları | Durum |
|---|---|---|---|---|---|
| INSERT | 5 | 19 (B3: 14 + B5: 5) | 0 | CRUD §5 INSERT 1-5 (`TumKodlar.sql:401-423`) | TAM |
| UPDATE | 5 | 5 (yalnız B5) | 0 | UPDATE 1-5 (`TumKodlar.sql:427-449`) | TAM (tam sınırda) |
| DELETE | 5 | 6 ifade (5 grup) | 0 | DELETE 1-5 grupları (`TumKodlar.sql:453-466`; son grup 2 ifade) | TAM |
| WHERE | 5 | 62 | 12 kullanım / 9 sorgu | S2,S3,S5,S6,S8,S9,S11,S12,S15 | TAM |
| ORDER BY | 3 | 16 | 15 | S1-S15 (tamamı) | TAM |
| DISTINCT | 3 | 14 | 5 kullanım / 4 sorgu | S6 (COUNT DISTINCT), S9 (×2), S11, S13 | TAM |
| LIKE | 5* | 15 | 15 / 3 sorgu | S9 (×5), S13 (×9), S15 (×1) | *bkz. not |
| BETWEEN | 5* | 8 | 2 / 2 sorgu | S8, S15 (+ DDL CHECK 3 + aktarım 3) | *bkz. not |
| IN | 5* | 3 | 3 / 3 sorgu | S6, S11, S15 | *bkz. not |
| INNER JOIN | 5 | **0 kelime olarak**; çıplak `JOIN` 31 (B7: 22) | 22 kullanım / 10 sorgu | S1,S2,S5,S6,S9,S10,S11,S12,S14,S15 | KISMEN (kelime yok, anlam var) |
| LEFT JOIN | 3 | 20 | 5 / 4 sorgu | S3 (×2), S4, S7, S8 | TAM |
| 3+ tablo JOIN | 3 | 9 sorguda ≥3 tablolu JOIN düzeyi (+2 view) | 9 sorgu | S1 (3), S3 (3), S5 (4), S6 (4), S10 (3), S11 (3), S12 (3+1), S14 (3), S15 (3) | TAM |
| GROUP BY | 5 | 10 | 7 / 7 sorgu | S1,S4,S6,S7,S9,S10,S14 | TAM |
| HAVING | 3 | 4 | 4 / 4 sorgu | S4,S6,S9,S14 | TAM |
| COUNT | her birinden 1 | 29 | 12 | S1,S4,S6,S7,S9,S10,S14 | TAM |
| SUM | her birinden 1 | 1 | 1 | S10 ve yalnız S10 | TAM (tek kullanım, kırılgan) |
| AVG | her birinden 1 | 9 | 7 | S2,S6,S10 | TAM |
| MIN | her birinden 1 | 4 | 2 | S9, S10 | TAM |
| MAX | her birinden 1 | 6 | 3 | S5, S9, S10 | TAM |
| Subquery | 5 | 6 anlamlı (B7); dosya geneli `(SELECT` 37 (koruma kalıpları dahil) | 6 / 6 sorgu | S2 skaler, S5 korelasyonlu, S7 skaler, S11 IN, S12 EXISTS, S14 türetilmiş tablo | TAM |
| Correlated Subquery | 2 | 2 | 2 / 2 sorgu | S5 (`mo2.MarkaID = m.MarkaID`), S12 EXISTS (`mo.MarkaID = m.MarkaID`) | TAM (tam sınırda) |
| CASE WHEN | 3 | 9 CASE (B7: 8 kullanım, 3 sorguda) | 8 / 3 sorgu | S4 (×2 aynı CASE), S6 (×5), S13 (×1) | TAM (sorgu sayısı yorumu) |
| View | 3 | 3 | — | `vw_AracDetaylari`, `vw_MarkaOzetKPI`, `vw_AylikFiyatTrend` (`TumKodlar.sql:474-534`) | TAM (tam sınırda) |

\* **LIKE/BETWEEN/IN notu:** Docx tablosunda üçü tek satırda "5" asgariyle listeleniyor.
Toplam yorumuyla 26 (dosya) / 20 (B7) ≥ 5 → TAM. **Her birinden 5** yorumuyla LIKE 15
ve BETWEEN 8 sınırın üstünde ama **IN 3 < 5** → KISMEN. Denetçi notu: hangi yorumun
kabul edileceği öğretim elemanına kalıyor; güvenli taraf IN kullanımını artırmak olurdu.

**INNER JOIN notu:** Kod her yerde çıplak `JOIN` kullanıyor (T-SQL'de anlamca iç
birleşim). Kelime kelime sayan bir denetçi 0 bulur; semantik sayan 31 bulur. Dosyada
`INNER` kelimesi hiç geçmiyor.

---

## C. Bölüm 7 — İleri düzey problemler (15 sorgu; satır sayıları Test DB'de doğrudan SQL ve API ile birebir aynı)

Parametreler dosyadaki öntanımlar: Tarih 2025-03-01..2026-09-01, Eşik 50.000,
Yıl 1990-2010 (`TumKodlar.sql:541-545`). **Boş sonuç (0 satır) üreten sorgu yok.**
Buna karşılık S3 anlamca boş olmalıydı ama 1 hatalı satır üretiyor (aşağıda).

| Sorgu | Ad | Satır sayısı | Boş? | Not |
|---|---|---|---|---|
| 1 | En fazla araca sahip ilk 10 marka | 10 (TOP) | Hayır | İlk: Ford 39.150 |
| 2 | Genel ortalama fiyatın üzerindeki değerlemeler | 50 (TOP) | Hayır | İlk: 58.783,36 |
| 3 | Hiç araç kaydı bulunmayan markalar | **1 (Packard)** | **HAYIR — HATALI** | **Kusurlu:** Zincir LEFT JOIN + WHERE `a.YmmID IS NULL`, markanın *hiç* aracı olmamasını değil, *araçsız bir modeli* olmasını yakalıyor. Packard'ın 179 modeli ve 288 aracı var; araçsız tek modeli (Model A, ModelID 5945) yanlış pozitifi üretiyor. Gerçek araçsız marka sayısı NOT EXISTS ile 0. Dosyadaki yorum (`TumKodlar.sql:574-576`) "sorgu boş sonuç döndürür" diyor — **iki veritabanında da yanlış**. TEST.md T09 da aynı yanlışı tekrarlıyor |
| 4 | Motor hacmine göre sınıflandırma | 4 | Hayır | Büyük Hacim 139.107 araç |
| 5 | Tarihte her markanın en pahalı aracı | 37 | Hayır | 37 marka (fiyatlı araç barındıranlar) |
| 6 | İki dönem arası marka fiyat değişimi % | 15 (TOP) | Hayır | İlk: Eagle +%9,28. Formül gereği hepsi artış yönünde |
| 7 | Bölgelere göre dağılım ve pay | 3 | Hayır | %55,44 / %39,10 / %5,46 |
| 8 | Fiyat kaydı olmayan araçlar (yıl aralığı) | 50 (TOP) | Hayır | 1990-2010'da fiyatsız çok sayıda araç var |
| 9 | Popüler kasa tipleri, yıl aralığı | 4 | Hayır | HAVING ≥500 yalnız 4 kasa tipini geçiyor (Sedan 27.995 ile ilk) |
| 10 | Çekiş tipine göre fiyat istatistikleri | 4 | Hayır | Fiyatlı çekiş grupları 4 adet |
| 11 | Eşiğin üzerinde fiyatlı aracı olan markalar | 8 | Hayır | S12 ile özdeş sonuç kümesi |
| 12 | Belirli tarihte pahalı aracı bulunan markalar | 8 | Hayır | S11 ile özdeş; fark yalnız teknik (IN vs korelasyonlu EXISTS) |
| 13 | Kasa tiplerinin genel sınıfı | 94 | Hayır | 94 kasa tipinin tamamı |
| 14 | Çok sayıda aracı olan markalar | 10 | Hayır | HAVING ≥5.000 ile 10 marka; türetilmiş tablo tekniği |
| 15 | Seçili markalarda GT araçları | 50 (TOP) | Hayır | 1990-2010, 4 marka |

**Sayım hükmü:** 15 sorgudan 14'ü doğru/işlevsel, S3 kusurlu. "En az 10 farklı problem"
sayısı S3 çıkarılsa ve S11≈S12, S1≈S14 benzerlikleri tek probleme inse bile karşılanır
(≥12 farklı doğru problem). Ancak S3'ün hatalı oluşu, dosyadaki/yorumdaki/testteki
"0 satır" iddialarıyla birlikte projenin en zayıf noktasıdır (Zayıflık 3).

---

## D. Listeler (Bölüm 10 kurallar, Bölüm 11 testler, Bölüm 9 KPI ve grafikler)

### D1. İş kuralları — 13 kural (`SourceCode/backend/Ortak/Kurallar.cs:21-116`; ekran: `IsKurallari.jsx`)

| No | Kural | Zorlayıcı kısıt (`TumKodlar.sql`) | Canlı kanıt (denetim API koşusu) |
|---|---|---|---|
| 1 | Araç yılı 1900-2030 dışında olamaz | CHECK (:184) | Engellendi, SQL 547 |
| 2 | Kapı sayısı 1-8 arasında olmalı | CHECK (:185) | Engellendi, SQL 547 |
| 3 | Fiyat negatif olamaz | CHECK (:218) | Engellendi, SQL 547 |
| 4 | Aynı marka adı iki kez kullanılamaz | UNIQUE (:89) | Engellendi, SQL 2627 |
| 5 | Aynı markada aynı model adı iki kez olamaz | UNIQUE (:106) | Engellendi, SQL 2627 |
| 6 | Aynı araca aynı tarih ikinci kez fiyat girilemez | UNIQUE (:221) | Engellendi, SQL 2627 |
| 7 | Aynı motor imzası iki kez girilemez | UNIQUE (:160) | Engellendi, SQL 2627 |
| 8 | Araç, olmayan modele bağlanamaz | FK (:178) | Engellendi, SQL 547 |
| 9 | Fiyat kaydı, olmayan araca bağlanamaz | FK (:216) | Engellendi, SQL 547 |
| 10 | Araç-bölge çifti iki kez yazılamaz | PK (:207) | Engellendi, SQL 2627 |
| 11 | Marka adı boş olamaz | NOT NULL (:89) | Engellendi, SQL 515 |
| 12 | Motor hacmi (CC) pozitif olmalı | CHECK (:165) | Engellendi, SQL 547 |
| 13 | Fiyat kaynağı yoksa DEFAULT uygulanır | DEFAULT (:219) | Kanıt: `Analiz_Verisi` |

### D2. Testler — 19 senaryo (`docs/TEST.md:11-31`) + 109 otomatik kontrol

| Test | Konu | Nerede koşuluyor |
|---|---|---|
| T01 | CRUD marka yaşam döngüsü | TestYazma marka bölümü |
| T02 | CRUD araç/fiyat yaşam döngüsü | TestYazma araç/fiyat bölümü |
| T03 | Yinelenen kayıt reddi (409) | TestYazma |
| T04 | Sınır hatalı giriş (400) | TestYazma |
| T05 | Olmayan ilişki/kayıt (400/404) | TestYazma + ApiTest |
| T06 | Anahtar kelime filtreleme (Mustang 1.041) | ApiTest katalog |
| T07 | Marka/bölge/yıl filtreleri | ApiTest katalog |
| T08 | Modele göre filtre (Ford 296 model) | ApiTest meta |
| T09 | Boş sonuç | Katalog ✓; S3 iddiası hatalı (Bölüm C) |
| T10 | SQL sayfası (S1 → 10 satır) | TestYazma SQL bölümü |
| T11 | Parametreli + bozuk parametre | TestYazma SQL bölümü |
| T12 | Panel KPI + trend | ApiTest panel |
| T13 | Histogram + istatistikler | ApiTest fiyat |
| T14 | 13 iş kuralı canlı deneme | TestYazma kurallar bölümü |
| T15 | View/indeks drift kontrolü | TestIndexView.py (6 kontrol) |
| T16 | Temiz kurulum | Bu denetimde bağımsız tekrarlandı (Bölüm E) |
| T17 | Sentetik uyarı tek bant | Tarayıcı doğrulaması (denetimde bant görüldü) |
| T18 | 404 / bağlantı hatası ayrımı | `Durum.jsx:48-68`; ApiTest 404 |
| T19 | Boş/geçersiz kimlik koruması | `VeriYonetimi.jsx:498-509`; tarayıcıda düğme devre dışı durumu koddan doğrulandı |

Otomatik senaryolar: `tests/ApiTest.py` 48 kontrol (denetimde **48/48 PASS**),
`tests/TestYazma.py` 55 kontrol (yalnız `_Test` DB, denetimde **55/55 PASS**, sonda
sayımlar başlangıçla aynı), `tests/TestIndexView.py` 6 kontrol (**6/6 PASS**, bkz. 11.8 notu).
Toplam 109/109 bu makinede doğrulandı.

### D3. KPI'lar — 6 kart + API değerleri

| KPI | Ekran | Veri kaynağı |
|---|---|---|
| Toplam Araç (311.437) | Ana Panel | `PanelController.cs:28` |
| Toplam Marka (411) | Ana Panel + Markalar sayfası | `PanelController.cs:29`; Markalar sayfası tarayıcıda toplar (`MarkalarBolge.jsx:42`) |
| Toplam Model (7.785) | Ana Panel + Markalar | `PanelController.cs:30` |
| Toplam Motor (3.038) | Ana Panel | `PanelController.cs:31` |
| Fiyat Kaydı (20.000) | Ana Panel | `PanelController.cs:32` |
| Ortalama Fiyat (35.770,14) | Ana Panel | `PanelController.cs:34` |
| (karta dökülmeyenler) Fiyatlı Araç 5.000, En Son Dönem 2026-09-01 | API `/api/panel/kpi` | `PanelController.cs:33,35` |
| Bölge Sayısı (3) | Markalar sayfası | `MarkalarBolge.jsx:175-183` |

### D4. Grafikler — 5 ECharts örneği + CSS görselleştirmeleri

| # | Grafik | Tip | Dosya:satır | Veri ucu |
|---|---|---|---|---|
| 1 | Fiyat Trendi (avg/min/max, alanlı çizgi) | line | `AnaPanel.jsx:132-169` | `/api/panel/fiyat-trend` |
| 2 | Çekiş Tipi Dağılımı | pie/donut | `AnaPanel.jsx:203-217` | `/api/panel/cekis-donut` |
| 3 | İki Marka Fiyat Karşılaştırması | line (2 seri) | `FiyatAnalizi.jsx:134-161` | `/api/fiyat/karsilastir` |
| 4 | Fiyat Dağılımı (Histogram) | bar | `FiyatAnalizi.jsx:194-207` | `/api/fiyat/histogram` |
| 5 | Kasa Tipi × Çekiş Tipi | heatmap | `MarkalarBolge.jsx:119-126` | `/api/analiz/kasa-cekis` |
| 6 | En Çok Araca Sahip Markalar sıralaması | CSS yatay çubuk | `AnaPanel.jsx:381-402` | `/api/panel/top-markalar` |
| 7 | Bölge Payı sıralaması | CSS yatay çubuk | `AnaPanel.jsx:405-426` | `/api/panel/bolge-payi` |
| 8 | KPI sparkline'ları | SVG polyline | `KpiCard.jsx:4-31` | Panel serileri |

Farklı ECharts tipleri: 4 (line, pie, bar, heatmap). Örnek sayısı 5 ana grafik + 2 çubuk grubu = 7 ≥ 5.

---

## E. Temiz kurulum (yalnız README izlenerek, GitHub clone'undan)

**Adım 0 — Clone:** `git clone https://github.com/saib-alsaid/arac-teknik-analiz-platformu.git`
(kimlik sorulmadan başarılı, repo public). İlk deneme 120 sn zaman aşımına uğradı
(~109 MB); `--depth 1` ile HEAD `b89016c` doğrulandı. README boyut/süre uyarısı vermiyor.

**Yol A (`.bak` geri yükleme):** `Database.bak.zip` açıldı (`.bak` 214 MB). SQL Server
servis hesabı profil/temp klasöründen okuyamadı (Msg 3201, Access denied) →
README'nin önerdiği `C:\Backup\` klasörüne alındı. `AracAnalizDB` bu makinede zaten
var olduğundan restore, README'deki MOVE kalıbıyla `AuditCloneDB_Test` adına yapıldı
(**sapma 1: veritabanı adı**). Sonuç: 14 tabloda sayılar birebir
(311.437 araç, 484.819 bağlantı, 20.000 fiyat), 3 view, 6 indeks.
Frontend `npm install` temiz clone'da sorunsuz; backend+frontend çalıştı,
tarayıcıda Ana Panel renderı ve `DB: AuditCloneDB_Test` bandı görüldü;
ApiTest 48/48, TestYazma 55/55 PASS.

**Yol B (temiz kurulum):** README adımları uygulandı. Zorunlu uyarlamalar:
(**sapma 2:** DB adı `AracAnalizDB` zaten dolu olduğu için `TumKodlar.sql` içindeki
ad `AuditTemizDB_Test` ile değiştirildi — bu değiştirme talimatı yalnız dosya
başlığında var, `TumKodlar.sql:23-24`, README'de yok; **sapma 3:** `VeriYukle.sql`
içindeki `@Yol` clone'daki `Data\` klasörüne düzeltildi — bu README adım 2'de açıkça
söyleniyor). Koşu 1: exit 0, kaynak tablolar boş uyarılarıyla (Bolgeler 3 satır hariç 0).
`VeriYukle.sql`: tblMakes 411, CarDetails 311.442. Koşu 2 (37 sn): exit 0, §8 tablosu
birebir (Araclar 311.437 vb.), 3 view, 6 indeks. Bu DB'ye karşı da ApiTest 48/48 ve
TestYazma 55/55 PASS; tarayıcı ekran görüntüsünde 6 KPI (311.437 / 411 / 7.785 /
3.038 / 20.000 / 35.770,14), trend ve donut grafikleri canlı görüldü.

**Hüküm:** Temiz kurulum iki yolla da çalışıyor. README tek başına yeterli; tek
sürtünmeler DB adı çakışması, servis hesabı dosya okuma izni ve clone süresidir.
`TestIndexView.py` clone içinden koşulduğunda bile özgün `C:\veritaban_proje`
ağacını ve üretim `AracAnalizDB`'yi sınadığı için PASS'i taşınabilir kanıt değildir
(testin kendisi kusurlu, kurulum değil).

---

## F. Zayıflıklar (en ağırdan, savunmada sorulabilecek sırayla) — BU DENETİMDE HİÇBİRİ DÜZELTİLMEDİ

1. **Grup kimliği ve ekip kanıtı yok.** Üye adları/numaraları, okul ve görev dağılımı
   her yerde `[DOLDURULACAK]` (`README.md:6-7`, rapor kapak s.1 ve s.18). Git geçmişi:
   tek yazar, 4 commit, tek gün (2026-12-30). §2 "2 kişilik grup", "her iki öğrenci de
   hâkim olmalı" ve §13 "her iki üyenin katkıları beklenmektedir" maddeleri kâğıt üstünde
   karşılıksız; savunmada ilk soru buradan gelir ve ikinci üye savunmaya hazır değilse
   en ağır ceza buradan çıkar.
2. **Veri kaynağı bağlantısı ve lisans yok.** §5 açıkça ister; `README.md:30` ve rapor
   (s.1, s.4, s.18) yer tutucu taşıyor. 311.442 satırın provenansı (hangi site, hangi
   lisans, çekme tarihi) denetçiye kapalı. Lisans uyumu (5.8) bu yüzden doğrulanamıyor;
   "açık veri kullandık" iddiası kanıtsız kalıyor.
3. **Sorgu 3 bozuk ve üç yerde yanlış beyan ediliyor.** Mantık hatası Packard'ı
   (288 aracı varken) "hiç aracı olmayan marka" diye döndürüyor; `TumKodlar.sql:574`
   yorumu, TEST.md T09 ve rapor "0 satır" diyor — ikisi de yanlış. Bu, tek bir sorgu
   hatası değil, test/rapor doğrulama zincirinin hiç koşulmadığını gösterir; denetçi
   "diğer iddialar kaç kez koşuldu?" diye sorar.
4. **Sayı tutarsızlıkları güveni aşındırıyor.** Senaryo sayısı: TEST.md 19, README:134
   "16 senaryo", rapor §8 metni "16 senaryo" ama tablosu T01-T19. Rapor teknik tablosu
   INSERT/UPDATE/DELETE'i "19/5/6 ifade" diye veriyor (DELETE 5 grup/6 ifade ayrımı
   bulanık). Bölüm B'deki INNER JOIN kelimesi 0 ve IN'in 3'te kalması yorum farkına kalırsa
   teknik minimum tablosu kâğıt üstünde düşer.
5. **Fiyat verisinin tamamı yapay formül ürünü** (5.000 araç × 4 dönem, yalnız 1975-2004).
   Dürüstçe beyan edilmiş (projenin güçlü tarafı) ama 15 sorgunun 7'si, 2 grafik ve
   histogram bu uydurma seriye dayanıyor; dönem değişimi formül gereği hep pozitif.
   "Piyasa platformu" adı ile sentetik içerik arasındaki gerilim savunmada sorulur.
   Ayrıca özgün üretim kodu repoda yok; formül tersinden çıkarılmış.
6. **Yönetim kapsamı eksik.** Fiyat kaydı güncellenemiyor (UI da API da PUT yok);
   Modeller ve boyut tabloları (AltModel, Donanım, Kasa, Çekiş, Yakıt, Motor) için
   yönetim ekranı yok; Araç güncellemede AltModel/Donanım/Motor alanları düzenlenemiyor
   ve ilişkili alanlar NULL'a çekilemiyor (COALESCE koruması, `YonetimAracController.cs:58-72`).
7. **Kimlik doğrulama/yetkilendirme yok.** Backend varsayılanı üretim `AracAnalizDB`'ye
   yazar; uçlara ulaşan herkes silebilir. Arayüz hedef DB'yi gösteriyor (iyi) ama engel
   yok. Sınıf projesi bağlamında kabul edilebilir; savunma makinesinde yanlış DB'ye
   yazma riski gerçek.
8. **Testler taşınabilir değil.** `TestIndexView.py:10` mutlak yol ve `:96` üretim DB
   adı sabit; ApiTest üretim sayılarını hardcode ediyor; `VeriYukle.sql:33` yazarın
   yoluna sabitli. Başka makinede "109/109 PASS" iddiası aynen üretilemez.
9. **Canlı/kopya veritabanı dosyadan sapmış.** `AracAnalizDB_Test`'teki
   `IX_Araclar_GosterimAdi` indeksi repoda hiçbir dosyada yok (arama: 0 sonuç);
   üretim yedeği projeye ait olmayan `sysdiagrams` tablosu taşıyor (15 tablo).
   "12 tablo" anlatımı 2 kaynak tabloyu ve bu artığı gizliyor.
10. **Teslim biçimi sapmaları.** Ham `.bak` yerine `.zip` (gerekçe makul ama §13
    harfiyen ".bak" ister); canlı uygulama adresi yok (`README.md:138` yer tutucu);
    README'de grup üyeleri ve kaynak linki boş. Restore, MOVE yolları ve servis
    izinleri konusunda README yol göstermiyor.
11. **Bilinen güvenlik açığı uyarısı.** `dotnet run` her açılışta NU1903
    `Microsoft.Bcl.Cryptography` 10.0.15 (yüksek) uyarısı basıyor
    (dolaylı bağımlılık: `Microsoft.Data.SqlClient` 8.0.0, `AracAnaliz.Api.csproj:9`).
12. **Raporun özensiz yerleri.** Kaynakça 4 genel madde; görev dağılımı boş; kapak
    yer tutuculu; rapor test tablosunda "İşlem" sütunu §11'in istediği biçime uymuyor;
    §8 metnindeki "16 senaryo" ifadesi tablosuyla çelişiyor (bkz. 4).
13. **§7 örnek tiplerinde boşluklar.** Kategori başına TOP-3, birlikte görülme analizi,
    kaynaklar arası karşılaştırma, tekrar/eksik tespiti, geçmişten sapma (pencere
    fonksiyonu) 15 sorguda yok. "15 problem" sayısı bu boşlukları kapatmıyor.
14. **Sorgu çifti şişirmesi.** S11 ile S12 aynı 8 markayı döndürüyor (yalnız teknik
    farklı); S1 ile S14 aynı üst marka kümesini veriyor. "15 farklı problem" savunmada
    "kaç gerçekten farklı?" sorusuna hazırlıklı değilse zayıf düşer.
15. **ER kardinalite alt sınırları uygulanmıyor ve bir yerde çelişiyor.** Diyagram
    Modeller→Araclar'ı 1..n gösteriyor ama araçsız 1 model var; araçlar bölge satırı
    olmadan eklenebiliyor (ER'daki 1..n). Ayrıca §4'ün saydığı bire-bir ilişki yok.
16. **İş kuralı örneklerinde boşluklar:** tarih geçerliliği DB'de değil yalnız API'de;
    kaynak/güncelleme zamanları tabloların yarısında yok; Marka/Bölge kimliği
    `MAX+1` ile üretiliyor (`YonetimMarkaBolgeController.cs:38-39,125-126`) — eşzamanlı
    eklemede çakışır.
17. **Küçük ama görünür kusurlar:** anahtar kelime araması ~1,3 sn tam tarama (raporda
    itiraf edilmiş); dar ekranda trend eksen etiketi kırpılıyor (denetim tarayıcı görüntüsü);
    SQL sayfasında ondalık parametreler yalnızca noktalı biçimi kabul ediyor
    (Türkçe virgül girişi 400 verir); Markalar sayfası toplamları tarayıcıda topluyor.
18. **§14 yapay zekâ beyanı yok.** Destek kullanımı serbest ama bildirim de yok; tek
    günde 4 commit'lik tek-yazar geçmişi "kod başka yerde yazıldı" sorusunu davet eder.
    Öğrencilerin kodu açıklayabilmesi bu denetimle ölçülemiyor.

**Denetçinin adil notu:** Buna karşın çekirdek iş sağlam: 3NF şema ve kısıtlar
katalogda, Bölüm 6 minimumları (iki yorum notu dışında) karşılanmış, 15 sorgunun 14'ü
doğru çalışıyor, canlı iş kuralları ve bağımsız testler bu makinede 48+55+6 PASS,
temiz kurulum iki yolla da README'den yeniden üretildi, sentetik veri her ekranda
beyan ediliyor. Yukarıdaki zayıflıklar düzeltilmeden de proje çalışır; ama 1, 2 ve 3.
maddeler savunmada puan kaybettirecek türdendir.

---

## Ek — Denetim sonrası düzeltmeler (bu raporun üstündeki bulgular düzeltme öncesi anlık görüntüdür)

Bu denetimin ardından aşağıdaki düzeltmeler uygulandı ve `AracAnalizDB_Test` üzerinde
doğrulandı (ApiTest 49/49, TestYazma 65/65, TestIndexView 6/6; toplam 120 kontrol):

1. ER diyagramı `Scripts/ErUret.py` ile FK seviyelerinden üretilen yerleşim motoruyla
   yeniden çizildi; hiçbir bağlantı kutu içinden geçmiyor (geometrik doğrulama + 11 FK
   tek tek). Üretilen PDF ve `docs/er_onizleme.png` güncellendi.
2. Sorgu 3, `NOT EXISTS` ile "hiç fiyat kaydı olmayan markalar" (374 satır) olarak
   değiştirildi; yorumu ve TEST.md T09 düzeltildi.
3. Fiyat karşılaştırması: veri yoksa marka adı açıkça belirtiliyor
   (`markaAKayitSayisi`/`markaBKayitSayisi`); varsayılanlar fiyat verisi olan
   markalardan (Ford ve Chevrolet) dinamik seçiliyor; eksen
   etiketleri kısaltıldı (`Mar 2025` biçimi) ve grid sağ boşluğu artırıldı.
4. Fiyat kaydı UPDATE eklendi: `PUT /api/yonetim/fiyatlar/{id}` + Veri Yönetimi
   ekranında Düzenle formu + TestYazma/T20 kontrolleri.
5. `TumKodlar.sql` ve `IndexVeView.sql` içinde çıplak `JOIN` yerine açık `INNER JOIN`
   (35 kullanım; `CROSS JOIN` korundu).
6. Sorgu 16 eklendi: marka başına en pahalı ilk 3 araç (`ROW_NUMBER()`, 104 satır).
7. `CK_FiyatGecmisi_Tarih` CHECK kısıtı (2000-2100) `TumKodlar.sql` tanımına ve
   mevcut veritabanları için idempotent bloğa eklendi; üretim ve test DB'lerine
   yedek sonrası uygulandı. `Database.bak.zip` (31,5 MB) yeniden üretildi ve geri
   yüklenerek kısıt doğrulandı.
8. Rapor: test tablosuna İşlem sütunu eklendi; sorgu sayısı 16, senaryo 20,
   kontrol 120, zip 31,5 MB düzeltildi; "her fiyat kartında uyarı" cümlesi tek bant
   gerçeğiyle değiştirildi. Ana Panel 6 KPI kartı tek satıra/3+3'e alındı
   (`kpi-izgara-6`); 7 ekran görüntüsü yeniden çekildi, rapor ve ER PDF'leri üretildi.
9. README, rapor ve SQL yorumlarındaki iç notlar (faz numaraları, PLAN/PROGRESS
   başvuruları, push/LFS notları) kaldırıldı.
10. `TestIndexView.py` göreli yollar + `AracAnalizDB_Test` kullanıyor (test DB'deki
    belgesiz ekstra indeks kaldırıldı); NU1903 için `Microsoft.Bcl.Cryptography`
    10.0.16 pinlendi (derleme 0 uyarı).

Düzeltme öncesi bulgular (grup üyeleri, veri kaynağı linki/lisansı, görev dağılımı
gibi bilgi eksikleri) bu ekle değişmez. Bu bilgiler ekibin hazırladığı nihai
`Project_Report.pdf` / `ER_Diagram.pdf` dosyalarından alınarak `README.md` ve
`Scripts/RaporUret.py` metinlerine işlenmiştir; iki PDF de yeniden üretilmeden
nihai hâliyle commit'lenmiştir.
