# PLAN — Phase 0: İnceleme ve Yol Haritası

> Bu dosya Phase 0 çıktısıdır. Kod yazılmadı. Her phase sonunda test edilecek,
> `docs/PROGRESS.md` güncellenecek ve onayınız beklenilecektir.

---

## 1. Klasörde bulunan dosyalar (doğrulandı)

| Dosya | Durum |
|---|---|
| `README.md` | Var, okundu (36 satır) |
| `TumKodlar.sql` | Var, satır satır okundu (412 satır) |
| `AracAnalizDB.bak` | Var (197 MB) — bu makinedeki SQL Server'a geri yüklendi, aşağı bkz. |
| `ig_6b340d28e9a3b7.43910411.mp4` | Var (7,8 sn, 720×1280 dikey telefon kaydı). Kareler `docs/design/frame_001..008.png` olarak çıkarıldı ve incelendi |
| `Veritabani_Donem_Projesi.docx` | Var (43 KB, Phase 1'de okundu). Bölüm 6 asgari sayıları ve Bölüm 11-13 teslim şekli §4A'da özetlendi |

Ortam: `dotnet 10.0.300`, `node v26.7.0`, SQL Server 2022 Express (`.\SQLEXPRESS`, çalışıyor).
`ffmpeg` sistemde yoktu; kareler `pip` ile kurulan `imageio-ffmpeg` paketiyle çıkarıldı (proje bağımlılığı değildir).

## 2. Gerçek veritabanı `AracAnalizDB` (tahmin değil, sorgulanarak doğrulandı)

Sunucuda veritabanı yoktu; `.bak` yedeği `.\SQLEXPRESS` üzerine `AracAnalizDB` adıyla geri yüklendi
(mevcut veritabanı silinmedi). Collation: `Arabic_CI_AI` (yedeğin geldiği makineden).

Satır sayıları (gerçek):

| Tablo | Satır | Tablo | Satır |
|---|---:|---|---:|
| `AracBolgeleri` | 484.819 | `DonanimPaketleri` | 9.745 |
| `Araclar` | 311.437 | `Modeller` | 7.785 |
| `FiyatGecmisi` | 20.000 | `AltModeller` | 5.533 |
| `CarDetails` (kaynak) | 311.442 | `Motorlar` | 3.038 |
| `tblMakes` (kaynak) | 411 | `Markalar` | 411 |
| | | `KasaTipleri` 94, `CekisTipleri` 22, `YakitTipleri` 18, `Bolgeler` 3 | |

Önemli bulgular:

- **Kaynak tablolar aynı veritabanında duruyor:** `CarDetails` + `tblMakes`, 3NF tabloların yanında
  `AracAnalizDB` içinde var. Aktarım kodu bunlardan okuyacak (README'deki gibi ayrı `CarData` veritabanı değil).
- **12 tablo dışında kaynak tablolar da var.** ER diyagramı için Phase 6'da karar verilecek: 12 ana tablo + kaynaklar kesikli çizilir.
- FK'ler: `Araclar→Model/AltModel/Donanim/Kasa/Cekis/Motor`, `Modeller→Markalar`, `Motorlar→YakitTipleri`,
  `AracBolgeleri→Araclar+Bolgeler`, `FiyatGecmisi→Araclar` (11 FK).
- **İndeksler fiili veritabanında YOK:** `TumKodlar.sql:115-122`'deki 3 indeks `.bak`'ta yok
  (sadece UNIQUE indeksler var). Phase 1'de eklenecekler; bir sorgu bu yüzden 120 sn'yi aştı (doğrulandı).
- CHECK kısıtları isimsiz üretilmiş adlarla mevcut: `Yil 1900-2030`, `KapiSayisi 1-8`,
  `MotorHacmiCC/CID>0`, `SilindirSayisi 1-16`, `MotorLitre>0`, `TahminiFiyat>0`.

### 2.1 Kaynaktan 3NF'e temizleme kuralları (kanıtlı çıkarım — Phase 1'de örnek satırlarla tekrar doğrulanacak)

- `CarDetails.ymm_id` metin ama tamamı sayısal ve tekrarsız → `Araclar.YmmID BIGINT`'e `TRY_CAST`.
- **5 araç eksik:** Yılları 1896-1899 olan 5 satır `CHECK (Yil>=1900)` nedeniyle dışlanmış
  (311.442 → 311.437). Kural: `Year BETWEEN 1900 AND 2030` olmayan satır aktarılmaz, belgelenir.
- **`NumDoors=0` → `NULL`** (1.252 satır): `KapiSayisi = CASE WHEN NumDoors BETWEEN 1 AND 8 THEN NumDoors END`.
  Kanıt: kaynakta `NULL` 132.693 + sıfır 1.252 − dışlanan 5 = 133.940 (gerçek `Araclar` NULL sayısı birebir).
- **`Region` parçalanmış:** kaynak desenleri `1|2` (162.045), `1`, `2`, `3`, `1|2|3`, `1|3`, `2|3`
  → `STRING_SPLIT` ile `AracBolgeleri`'ne (484.819 satır). Bölgeler: `1 Kuzey Amerika` (268.770 bağlantı),
  `2 Avrupa / Uluslararasi` (189.708), `3 Global / Ozel` (26.341). Not: bir araç birden çok bölgede olabilir;
  yüzdeler "bağlantı payı" olarak etiketlenecek (araç payı değil).
- **Boyut değerleri olduğu gibi korunmuş**, `'N/A'` metni de bir değer olarak duruyor
  (örn. çekişte `N/A` 49.264 araç, kasa tipinde 38.568). Arayüzde "Bilinmiyor (N/A)" gösterilecek, silinmeyecek.
- `Motorlar.MotorImzasi` birleşik imzadır (örnek doğrulandı, MotorID 3041):
  `Engine|Engine_Block_Type|Cylinder_Type_Name|Engine_CC|Engine_Cylinders`
  (CC yoksa boş segment — MotorID 3043'te doğrulandı). 3.038 imza, 3.034 farklı `Engine` metninden geliyor.
  **Phase 1'de kesinleştirildi:** formül tüm kaynakta 3.038 farklı imza üretiyor (hedef ile birebir).
- **`Modeller` istisnası:** 4'lü benzersiz `(MakeID, Model, Parts_Model, KBB_MODEL)` sayısı tüm yıllarda 7.785,
  yalnızca `Year>=1900` ile 7.784. Yani boyutlar tüm kaynaktan, `Araclar` yıl filtresiyle aktarılmış
  (1900 öncesi araçların modeli boyut tablosunda araçsız duruyor). Sayıların birebir tutması için bu sıra korunacak.
- `Araclar` araç yılı aralığı: **1900-2023**. `KapiSayisi` dağılımı: 4 kapı 94.486, 2 kapı 72.229, NULL 133.940, diğer 1.481.

### 2.2 `FiyatGecmisi` gerçeği (tasarımı doğrudan etkiliyor)

- 20.000 satır = **5.000 araç × 4 dönem**. Dönemler: `2025-03-01, 2025-09-01, 2026-03-01, 2026-09-01`
  (her biri 5.000). Yani "aylık trend" değil, **6 ayda bir anlık görüntü** serisi (4 nokta).
- Fiyat aralığı **12.012,88 – 58.783,36**, ortalama 35.770,14. Dönem ortalamaları monoton artıyor
  (34.314,82 → 37.225,45). Araç başına artış dönemden döneme sabit (örn. +1.206,16).
- Seçilen 5.000 araç: yıllar **1975-2004**, 37 marka, `YmmID` aralığı 73.920.154-73.969.414.
  **Phase 1'de kesinleştirildi:** seçim = `Yil 1975-2004` içinde `YmmID` sırasıyla ilk 5.000 (kesişim 5.000/5.000).
  Fiyat formülü de doğrulandı (20.000/20.000 satır birebir):
  `fark = (YmmID - 73890000) % 45000`, `Fiyat = 12000 + 0.92*fark + dönemNo * 0.04 * fark`
  (dönemNo: 2025-03-01=0 ... 2026-09-01=3). Özgün üretim kodu repoda yok; formül veriden çözülüp doğrulandı,
  raporda aynen böyle yazılacak. Etiket: **"Tahmini / üretilmiş analiz verisi" + yalnızca model yılları 1975-2004**.
- `Kaynak = 'Turetilmis_Piyasa_Verisi'` (tamamı). Arayüzde her fiyat ekranında
  **"Tahmini / üretilmiş analiz verisi"** etiketi + bu kaynak değeri gösterilecek.
- **En son tarih = 2026-09-01.** Tarih filtresi buna göre göreli olacak (§5).

## 3. Video analizi (`ig_6b340d28e9a3b7.43910411.mp4` → `docs/design/`)

Video 7,8 sn'lik bir ekran kaydı; gösterilen şey bir şablon admin paneli ("Starloom", 4 sayfa: Home,
Users, Finance, Products). Bizim verimizle ilgisi yok; **sadece görsel tasarım referansı**.
Gözlenen tasarım dili (kare kare):

- Yüzen, yuvarlak köşeli sol kenar çubuğu; üstte logo, arama kutusu (⌘K), gruplanmış menü
  (OVERVIEW / WORKSPACE), altta avatarlı kullanıcı kartı + yeşil çevrimiçi noktası, parlayan aktif öğe.
- Üst başlık: sayfa adı + alt açıklama; sağda tarih aralığı seçici hapı, ikonlar, mor "Export" butonu, avatar.
- Cam kartlar: yarı saydam, bulanık arka plan, ince beyaz kenarlık, ~16px köşe. Arka planda lacivert
  zemin üzerinde indigo/teal/magenta ışıma lekeleri.
- KPI kartları: küçük ikon, büyük sayı, sağda yeşil yüzde rozeti, ince sparkline çizgisi.
- Grafikler: yumuşak dolgu alan çizgi, ortada toplam yazılı donut, çoklu stacked bar, sıralama çubukları,
  noktalı dünya haritası ısı, kohort ızgarası (heatmap).
- Sayfa geçişinde iskelet (skeleton) yükleme ekranı ve sayıların sayarak büyümesi (count-up).

**Verimizde olmayanlar → gerçek karşılığı** (sahte veri yok):

| Videodaki | Bizim gerçek karşılığımız |
|---|---|
| Dünya haritası / kullanıcılar | 3 bölge var; harita yerine bölge payı çubuk/donut (harita uydurma olurdu) |
| Top countries | İlk 10 marka sıralaması |
| Devices donut | Çekiş tipi donut (FWD/RWD/AWD/4WD + diğerleri, merkezde toplam) |
| Recent orders | En son tarihli fiyat kayıtları |
| Ürün fotoğraflı kartlar | Fotoğraf yok; katalog kartında degrade + marka başharfi/simge |
| Retention kohort ızgarası | Kasa tipi × çekiş tipi heatmap (gerçek matris) |
| Revenue / Expenses | İki markanın ortalama fiyat çizgileri (üretilmiş veri etiketiyle) |

Renkler prompt'taki DESIGN bölümündeki gibidir (video ile de uyumlu):
`#0B0B1F` zemin, `violet #8B7CF6`, `cyan #4FD1E8`, `pink #F062A6`, `green #34D399`, `amber #F5B454`, font Inter.

## 4. `TumKodlar.sql` — tespit edilen eksikler (Phase 1 düzeltme listesi)

1. `CREATE DATABASE` yok; tablo oluşturmalar `/*...*/` içinde (satır 19-112).
2. Başlıkta vaat edilen **bölüm 2 (aktarım/temizleme) dosyada yok** (indekslerden sonra CRUD geliyor).
3. İndeksler fiili veritabanında yok. Ayrıca katalog için gerekli indeksler de yok (Phase 1 ekler).
4. Alt sorgu sayısı yetersiz: gerçek alt sorgu Q2, Q5 (korelasyonlu), Q7 (skaler) = 3 tane.
   **En az 5 alt sorgu + 2 korelasyonlu** gerekli → yenileri eklenecek.
5. `IN` operatörlü sorgu yok → eklenecek. `SELECT DISTINCT` sorgusu yok (`COUNT(DISTINCT)` var) → eklenecek.
6. `CASE WHEN` sadece 2 sorguda (Q4, Q6) → **üçüncü `CASE WHEN`** sorgusu eklenecek.
7. Sabit tarihler parametre olacak: Q5/Q6'daki `'2025-03-01'`, `'2026-09-01'` ve CRUD'daki `'2026-11-01'`
   → dosya başında `@BaslangicTarihi/@BitisTarihi` değişkenleri (+ sorgu başlıklarında açıklama).
8. Q3 (aracı olmayan markalar) fiilen **boş sonuç** döner: 411 markanın tamamının aracı var (doğrulandı).
   Sorgu korunacak ama boş sonucu açıklayan yorum eklenecek; öğretici değer için test markası bölümü zaten var.
9. Boş sunucuda çalışabilirlik: `CREATE DATABASE` koruması, kaynak tablolar yoksa oluşturma,
   her aktarım `IF NOT EXISTS` korumalı (yeniden çalıştırılabilir/idempotent), FK sırası doğru.
10. Bölüm 6 asgari sayıları (tablo/view/sorgu/CRUD sayıları): `TumKodlar.sql` başlığı 12 tablo, 3 view,
    5 INSERT/5 UPDATE/5 DELETE, 10 analiz sorgusu diyor. Docx olmadığı için resmî asgariler teyit edilemiyor;
    Phase 1'de prompt maddelerinin tamamını geçecek şekilde genişletilecek (daha fazla sorgu).

## 4A. Docx şartları (Phase 1'de okundu — plan buna göre güncellendi)

- **Bölüm 4:** ER diyagramı, **en az 10 ilişkili tablo** (bizde 12), 1-1/1-çok/çok-çok, PK/FK,
  NOT NULL/UNIQUE/CHECK/DEFAULT, en az 3NF.
- **Bölüm 5:** otomatik veri aktarımı, toplam **en az 1.000 kayıt** (311.437), temizleme,
  kaynak bağlantıları **rapora ve README'ye** [DOLDURULACAK link].
- **Bölüm 6 asgari SQL sayıları:** INSERT 5, UPDATE 5, DELETE 5, WHERE 5, ORDER BY 3,
  DISTINCT 3, LIKE/BETWEEN/IN **toplam 5**, INNER JOIN 5, LEFT JOIN 3, 3+ tablo JOIN 3,
  GROUP BY 5, HAVING 3, COUNT/SUM/AVG/MIN/MAX **her birinden 1**, Subquery 5,
  Correlated Subquery 2, CASE WHEN 3, View 3. Bir sorgu birden fazla tekniği içerebilir;
  basit SELECT tek başına yeterli değil.
- **Bölüm 7:** en az **10 ileri düzey analiz problemi** (mevcut 10 sorgu korunup genişletilecek).
- **Bölüm 9:** en az 5 KPI, en az 5 grafik; SQL panelinde **tüm SELECT/analiz sorguları**,
  her sorguda numara/ad/amaç/teknik/kod/çalıştır/parametre/sonuç tablosu/kayıt sayısı;
  INSERT/UPDATE/DELETE yönetim ekranlarında + kodlar dokümante; **kontrolsüz SQL yok**.
  Filtreler parametreli SQL ile (§9.4). Tüm veriler dinamik (§8).
- **Bölüm 10:** en az **10 iş kuralı canlı** gösterilmeli.
- **Bölüm 11:** en az **10 test senaryosu**; her testte numara/amaç/işlem/beklenen/gerçekleşen/başarılı-başarısız;
  CRUD, filtreleme, sorgulama, raporlama, hatalı giriş, boş sonuç kapsanmalı.
- **Bölüm 12 (rapor):** kapak+üyeler, amaç/kapsam, problem/ihtiyaç/teknolojiler, sistem gereksinimleri+iş kuralları,
  veri kaynakları+toplama, ER+tablolar+ilişkiler+veri sözlüğü+normalizasyon, SQL sorguları+açıklamaları,
  ekran görüntüleri, test senaryoları+sonuçları, görev dağılımı+sonuç, GitHub linki+kaynakça.
- **Bölüm 13 (teslim):** `README.md`, `Project_Report.pdf`, `ER_Diagram.pdf`, `TumKodlar.sql`,
  `Database.bak` (veya eşdeğeri), `SourceCode/`, `Data/`, `Scripts/`. Her sorgunun numarası/amacı/açıklaması
  SQL yorumu olarak yazılmalı. `TumKodlar.sql`'de DB+tablo oluşturma, PK/FK, kısıtlar, INSERT/UPDATE/DELETE/
  SELECT/JOIN/alt sorgu/gruplama/analiz/View bulunmalı. README: proje adı, üyeler, teknolojiler,
  veri kaynakları, kurulum, çalıştırma, ekran görüntüleri, canlı link (varsa).
- **GitHub boyutu (doğrulandı):** 50 MiB üstü uyarı, **100 MiB üstü dosya push engellenir**; tarayıcıdan
  yükleme 25 MiB; Git LFS Free'de dosya başına 2 GB. `.bak` 197 MB → normal push **yapılamaz**.
  Çözüm: (1) kaynak veriyi `Data/`'da tekrar yüklenebilir CSV + `Scripts/` yükleyici ile çoğaltmak (Phase 1),
  (2) `.bak` için LFS veya GitHub Release kararı Phase 6'da. `CarDetails.csv` 64,5 MiB (< 100 MiB, push edilebilir).

## 5. Tarih filtresi kuralı

- Referans = `MAX(Tarih)` = **2026-09-01** (API'den gelip başlığa yazılacak; bugünün tarihi değil).
- Seçenekler göreli: "Tüm Dönemler", "Son 12 Ay" (2025-09-01 sonrası), "Son 18 Ay", "Son Dönem" (yalnız MAX).
- Filtre yalnızca fiyatlı görünümleri etkiler. `Araclar`'ın kendi tarihi yok (sadece `Yil` var);
  katalogda tarih filtresi uydurulmayacak, yıl filtresi olacak.

## 6. Mimari (mevcut stack korunuyor — proje zaten SQL tarafında, uygulama yeni)

Seçilen stack prompt'taki gibi: **ASP.NET Core (.NET 10) + Dapper** (backend) ve
**React + Vite (JavaScript) + ECharts** (frontend). Basitlik ilkesi: her endpoint tek repository
dosyasında, tek SQL metni, kısa Türkçe yorumlar. ORM yok, sihirli katman yok.

```
C:\veritaban_proje\
  TumKodlar.sql            (Phase 1'de düzeltilmiş kök dosya)
  AracAnalizDB.bak         (mevcut yedek)
  SourceCode\              (docx Bölüm 13: uygulama kaynak kodları burada)
    backend\               ASPNET Core Web API (Dapper): Controllers\ Data\Baglanti.cs Ortak\ appsettings.json
    frontend\              React + Vite (JS): src\api.js src\components\ src\pages\ src\theme.css
  docs\  PLAN.md  PROGRESS.md  ACIKLAMA.md  design\frame_*.png
  tests\                   ApiTest.py  TestIndexView.py
  Scripts\                 VeriYukle.sql  IndexVeView.sql
  Data\                    CarDetails.csv + .fmt dosyaları (tekrar yüklenebilir kaynak veri)
```

- **Bağlantı:** Bu makinede `Server=.\SQLEXPRESS;Database=AracAnalizDB;Trusted_Connection=True`
  çalışıyor (doğrulandı). Şifre Git'e girmeyecek; `appsettings.json` örnek değerle gelecek.
  Savunma makinesinde de aynı varsayılan kullanılacak; farklı sunucuda tek satır değişecek.
  Kurulum adımları README'ye (Phase 6) yazılacak. [DOLDURULACAK: savunma makinesi sunucu adı gerekirse]
- **Bez parametreli sorgular:** UI'dan serbest SQL yok. SQL sayfasındaki her sorgu backend'de
  kayıtlıdır; parametreler Dapper ile gider, metin birleştirme yok.
- **Veri Yönetimi (CRUD) kapsamı:** Küçük boyut tabloları (Marka/Bölge/Kasa/Çekiş/Yakıt vb.) +
  Araç kaydı. Silmede FK zinciri (FiyatGecmisi, AracBolgeleri önce) transaction içinde;
  doğrulama DB CHECK'leriyle aynı (Yıl 1900-2030, Kapı 1-8, Fiyat>0) + UI mesajları.
- **İş Kuralları sayfası:** 10+ kural, her biri canlı deneme: transaction içinde geçersiz yazma denenir,
  gerçek SQL Server hata mesajı yakalanıp gösterilir, **ROLLBACK** ile hiçbiri kalıcı olmaz.
  Aday kurallar: CHECK Yil, CHECK Kapi, CHECK Fiyat>0, UNIQUE MarkaAdi, UNIQUE (MarkaID,ModelAdi),
  UNIQUE (YmmID,Tarih), UNIQUE MotorImzasi, FK Araclar→Modeller, FK FiyatGecmisi→Araclar,
  PK (YmmID,BolgeID) çift kayıt, FK Motorlar→YakitTipleri, NOT NULL/DEFAULT davranışı.
- **Performans:** Katalog 311.437 satırda sunucu tarafı sayfalama (`OFFSET/FETCH` + toplam sayısı),
  Phase 1 indeksleri. Fiyat sorguları 20.000 satır, sorun değil.

## 7. Sayfalar → API → SQL karşılığı (Phase 2-5 planı)

1. **Ana Panel:** `GET /api/panel/kpi` (5+ KPI: toplam araç, marka, model, fiyat kaydı,
   ortalama fiyat, bölge bağlantısı), `GET /api/panel/fiyat-trend`, `GET /api/panel/cekis-donut`,
   `GET /api/panel/top-markalar`, `GET /api/panel/son-fiyatlar` (MAX tarihteki en yeni kayıtlar),
   `GET /api/panel/bolge-payi`. Sparkline'lar gerçek aylık/toplu serilerden.
2. **Markalar ve Bölgeler:** `GET /api/markalar` (özet KPI'lar), `GET /api/bolgeler/dagilim`,
   `GET /api/markalar/siralama`, `GET /api/analiz/kasa-cekis-heatmap`.
3. **Fiyat Analizi:** `GET /api/fiyat/karsilastir?markaA=&markaB=`, `.../degisim` (% değişim),
   `.../histogram`, `.../yakit-istatistik`, `.../cekis-istatistik`.
   **Tümünde "Tahmini / üretilmiş analiz verisi" etiketi + "yalnızca model yılları 1975-2004" notu.**
   Para birimi sembolü kullanılmayacak (sayılar sembolsüz).
4. **Araç Kataloğu:** `GET /api/araclar?arama=&markaId=&yil=&kasaId=&cekisId=&yakitId=&bolgeId=&sayfa=&sayfaBoyut=`,
   `GET /api/araclar/{ymmId}` (detay + varsa fiyat geçmişi tablosu).
5. **Veri Yönetimi:** `GET/POST/PUT/DELETE /api/markalar`, `/api/bolgeler` ve araç CRUD;
   onay penceresi + hata/başarı mesajı.
6. **SQL Sorguları:** `GET /api/sorgular` (numara, ad, amaç, teknik, kod, parametre tanımı),
   `POST /api/sorgular/{id}/calistir` (parametreli) → sonuç tablosu + satır sayısı.
7. **İş Kuralları:** `GET /api/kurallar`, `POST /api/kurallar/{id}/dene` (rollback'li canlı deneme).

Ortak: `GET /api/meta` (en son fiyat tarihi, toplamlar), `GET /api/meta/markalar` (filtre listeleri).
CSV export: başlıktaki buton, ekranda görünen tablonun gerçek verisini indirir.

## 8. Phase planı ve çıkış kapıları (her phase sonunda DURULUR)

| Phase | İş | Çıkış kriteri |
|---|---|---|
| 0 | İnceleme, bu plan, kare çıkarma | Bu dosya + PROGRESS (şu an) |
| 1 | `TumKodlar.sql` düzeltme: CREATE DATABASE, tablo yorumlarının açılması, aktarım+temizleme bölümü, indeksler, parametreler, docx Bölüm 6 eksik teknikleri (IN, DISTINCT, 3. CASE, 5+ alt sorgu, 2 korelasyonlu vb.) | **Önce yedek** (`Data\AracAnalizDB_yedek_20261229.bak`). Test yalnızca `AracAnalizDB_Test` üzerinde; `AracAnalizDB` silinmez/değiştirilmez. Script boş sunucuda hatasız koşar; `Data/CarDetails.csv` (~ ayraçlı) + `tblMakes.csv` ile yüklenince 12 tablonun satır sayıları gerçek DB ile **birebir** (karşılaştırma tablosu PROGRESS'te) |
| 2 | Backend API iskeleti + tüm GET endpointleri; bağlantı testi | Her endpoint çalışır, sayılar DB ile birebir, parametreler enjeksiyona kapalı |
| 3 | Tema (glassmorphism) + Ana Panel | Video ile yan yana bakılır; KPI/grafikler gerçek veriyle; skeleton + count-up |
| 4 | Markalar/Bölgeler, Fiyat Analizi, Katalog sayfaları | 311k satırda sayfalama hızlı; fiyat ekranlarında etiket |
| 5 | Veri Yönetimi (CRUD), SQL Sorguları sayfası, İş Kuralları sayfası | Rollback'li kurallar kalıcı veri değiştirmez; her kural gerçek hata mesajını gösterir |
| 6 | Testler (10+), README, rapor PDF, ER PDF, SourceCode/Data/Scripts, ACIKLAMA.md, son kontrol listesi | Tüm şartlar madde madde işaretli; uygulama temiz çalışır |

Phase 1 öncesi güvenlik: şema değişikliğinden önce
`BACKUP DATABASE AracAnalizDB TO DISK=...` alınacak (dosya adı `Data\AracAnalizDB_yedek_YYYYGGAA.bak`).

## 9. Açık sorular / sizden beklenenler

1. ~~Docx eksik~~ — **Çözüldü:** docx eklendi ve okundu (§4A). Teslim adları: `Project_Report.pdf`, `ER_Diagram.pdf`, `Database.bak`, `SourceCode/`, `Data/`, `Scripts/`.
2. Öğrenci adları, okul/danışman, veri kaynağı linki: şimdilik `[DOLDURULACAK]` (rapor başlığı + README).
3. ~~Sunucu~~ — **Çözüldü:** bağlantı yapılandırılabilir, varsayılan `.\SQLEXPRESS`; başka makine kurulumu README'de anlatılacak.
4. ~~Fiyat para birimi~~ — **Çözüldü:** sembol yok; "Tahmini / üretilmiş analiz verisi" etiketi +
   "yalnızca model yılları 1975-2004" notu fiyat görünümlerinde duracak.
5. `.bak` (197 MB) GitHub'a normal push edilemez (100 MiB sınırı). Phase 6 kararı: Git LFS mi, Release mi, ikisi de mi?
6. SQL paneli kapsamı: docx §9.3 "tüm SELECT ve analiz sorguları" diyor → `TumKodlar.sql`'deki tüm analiz
   sorguları (plan: 15) SQL sayfasına gelecek. CRUD sorguları yönetim ekranlarında + dokümantasyonda.

## 10. Kapsam dışı / yapılmayacaklar

- Kullanıcı/sipariş/modül uydurma yok; fotoğraf yok (video'daki ürün kartları yerine katalog listesi).
- Serbest SQL çalıştırma yok; yalnızca kayıtlı, parametreli analiz sorguları.
- Şifre Git'e / koda girmeyecek. Yıkıcı işlem (DROP/TRUNCATE/gerçek veri silme) onaysız yok.
