# PROGRESS — Phase Durumu

Son güncelleme: Phase 6 (final) tamamlandı. Sunucular çalışıyor (varsayılan: AracAnalizDB): http://localhost:5173

## Phase 0 — İnceleme ✅ TAMAMLANDI (kod yazılmadı)

- [x] Klasördeki tüm dosyalar okundu: `README.md`, `TumKodlar.sql` (412 satır)
- [x] `Veritabani_Donem_Projesi.docx` arandı — **klasörde yok**, sizden bekleniyor (bkz. PLAN §9)
- [x] Video `ig_6b340d28e9a3b7.43910411.mp4` incelendi: `docs/design/frame_001..008.png` çıkarıldı, 8 kare de görüntülendi
- [x] Veritabanı: sunucuda (`.\SQLEXPRESS`) `AracAnalizDB` yoktu → `.bak` geri yüklendi (mevcut veri silinmedi)
- [x] Gerçek şema ve sayılar sorgulandı: kolonlar, 11 FK, 7 CHECK, indeks durumu (fiili DB'de 3 indeks YOK),
      bölge payları, fiyat tarih aralığı (4 dönem, MAX=2026-09-01), fiyat aralığı (12.012,88-58.783,36)
- [x] Temizleme kuralları kanıtıyla çıkarıldı: 1900 öncesi 5 araç dışlanmış, `NumDoors=0→NULL` (sayılar birebir tutuyor),
      `Region` çoklu değer parçalanmış, `MotorImzasi` birleşik imza formatı örneklendi
- [x] `TumKodlar.sql` eksik listesi çıkarıldı (PLAN §4): yorumlu CREATE'ler, kayıp aktarım bölümü,
      eksik IN/DISTINCT/3. CASE, alt sorgu sayıları, sabit tarihler
- [x] `docs/PLAN.md` yazıldı (mimari, sayfa→API tablosu, phase kapıları, açık sorular)
- Ortam doğrulandı: .NET 10.0.300, Node 26.7.0, SQL Server 2022 Express, Windows kimlik doğrulamalı bağlantı çalışıyor

## Kararlar (Phase 1 öncesi verildi, PLAN §9)

1. Docx eklendi, okundu; Bölüm 6/11-13 şartları PLAN §4A'ya işlendi.
2. Bağlantı yapılandırılabilir, varsayılan `.\SQLEXPRESS`; başka makine kurulumu README'ye yazılacak (Phase 6).
3. Fiyatlarda sembol yok; etiket: "Tahmini / üretilmiş analiz verisi" + yalnızca model yılları 1975-2004.

## Phase 1 — SQL düzeltme ✅ TAMAMLANDI (yalnızca test DB'sinde denendi)

- [x] **Yedek önce alındı:** `Data\AracAnalizDB_yedek_20261229.bak` (195.878.912 bayt). `AracAnalizDB` silinmedi/değiştirilmedi
- [x] **`TumKodlar.sql` yeniden yazıldı:**
  - `CREATE DATABASE` (yoksa oluştur), yorumdaki CREATE'ler açıldı ve `OBJECT_ID ... IS NULL` korumalı yapıldı
  - Kaynak tablolar (`CarDetails`, `tblMakes`) yoksa oluşturulur; boşsa aktarım UYARI basıp 0 satırla sorunsuz devam eder
  - **Bölüm 3 (aktarım+temizleme) eklendi:** Bölgeler sabit 3 satır, Markalar `tblMakes`'ten,
    boyutlar DISTINCT, Motorlar imza formülüyle, Modeller tüm kaynaktan (araçsız 1 model dahil),
    Araclar yıl filtresi (1900-2030) + `NumDoors 1-8→NULL`, `AracBolgeleri` STRING_SPLIT ile,
    `FiyatGecmisi` üretimi yalnızca tablo boşsa (seçim: 1975-2004'te YmmID ile ilk 5.000;
    formül: `12000 + 0.92*fark + dönemNo*0.04*fark`, `fark=(YmmID-73890000)%45000` — 20.000 satırda birebir doğrulandı)
  - İndeksler (6 yeni): scriptteki 3 + `IX_AracBolgeleri_BolgeID`, `IX_Araclar_CekisTipiID`, `IX_Araclar_KasaTipiID`
  - Parametreler: `@TarihBaslangic/@TarihBitis/@EsikFiyat/@YilBaslangic/@YilBitis`, CRUD'da `@TestTarihi`
  - Sorgular 10 → **15** (docx §6/§7 minimumlarının tamamını rahat geçecek şekilde; teknik sayımı aşağıda)
  - Bölüm 8 son kontrol: 14 tablonun satır sayısını basar
- [x] **`Data/` tekrar üretilebilir veri:** `CarDetails.csv` (67.626.859 bayt ≈ 64,5 MiB) + `tblMakes.csv` (5.746 bayt) + `.fmt` format dosyaları.
      Ayraç `~` (Region alanı `|` içerdiği için), kodlama **UTF-8** (`bcp -C 65001` + `BULK ... CODEPAGE='65001'`).
      `.fmt` dosyalarındaki `Arabic_CI_AI` sütun kodlaması boş bırakıldı (bırakılmazsa UTF-8 baytları Arapça kod sayfasıyla
      çözülüyor; `Citroën` harfinde birebir görüldü: kod noktası 235 yerine 1571 geliyordu, düzeltme sonrası 235).
      Yükleyici: `Scripts\VeriYukle.sql` (4 literal yol, başka makinede düzenlenir; bkz. dosya başı).
- [x] **GitHub sınırı doğrulandı:** 50 MiB uyarı, **100 MiB üstü dosya normal push ile yüklenemez** (tarayıcı 25 MiB);
      Git LFS Free'de dosya başına 2 GB. `.bak` (197 MB) → Phase 6 kararı: LFS veya Release asset.
      `CarDetails.csv` 64,5 MiB olduğu için sınırın altında (uyarı alır ama push edilebilir).
- [x] **Test koşuları (`AracAnalizDB_Test`):**
  1. Boş test DB'sinde script: exit 0, kaynak boş uyarısı, tablolar/view'lar oluştu, sorgular 0 satırla bitti
  2. `VeriYukle_Test` ile CSV yükleme: `tblMakes` 411, `CarDetails` 311.442
  3. Script tekrar: exit 0; aktarım, 6 indeks, 3 view, CRUD (net sıfır), 15 sorgu hatasız
     (Sorgu 3 gerçek veride de boş döndüğü için 0 satır — yorumda açıklandı; Sorgu 5: 37 marka, Sorgu 13: 94 kasa tipi)
- [x] **Karşılaştırma (gerçek ↔ test) — sayı + içerik kümeleri birebir, farklar 0:**

  | Tablo | Gerçek | Test | İçerik farkı (EXCEPT iki yön) |
  |---|---:|---:|---|
  | Kaynak_CarDetails | 311.442 | 311.442 | (yükleme sayıldı) |
  | Kaynak_tblMakes | 411 | 411 | — |
  | Markalar | 411 | 411 | 0 |
  | Modeller | 7.785 | 7.785 | 0 (doğal anahtarlarla) |
  | AltModeller | 5.533 | 5.533 | 0 |
  | DonanimPaketleri | 9.745 | 9.745 | 0 |
  | KasaTipleri | 94 | 94 | 0 |
  | CekisTipleri | 22 | 22 | 0 |
  | YakitTipleri | 18 | 18 | 0 |
  | Motorlar | 3.038 | 3.038 | 0 (imzalar + tüm alanlar) |
  | Araclar | 311.437 | 311.437 | 0 (YmmID kümesi, Yil/Kapi/GosterimAdi ve **FK ile çözülen tüm adlar**: marka/model/alt/donanım/kasa/çekiş/motor/yakıt) |
  | Bolgeler | 3 | 3 | 0 |
  | AracBolgeleri | 484.819 | 484.819 | 0 (çiftler) |
  | FiyatGecmisi | 20.000 | 20.000 | 0 (YmmID+Tarih+Fiyat+Kaynak; fiyat formülü birebir) |

- [x] **docx Bölüm 6 teknik sayımı** (`TumKodlar.sql` üzerinde): INSERT 19, UPDATE 5, DELETE 6,
      WHERE 62, ORDER BY 16, DISTINCT 14 (SELECT DISTINCT 9), LIKE 15, BETWEEN 8, IN 3,
      JOIN (toplam) 51, LEFT JOIN 20, 3+ tablo JOIN'li sorgular ≥3, GROUP BY 10, HAVING 4,
      COUNT 29 / SUM 1 / AVG 9 / MIN 4 / MAX 6, alt sorgu 6 (2'si korelasyonlu: Sorgu 5 ve 12),
      CASE WHEN 3 sorguda, View 3. Minimumların tamamı karşılanıyor.
- [x] `docs/PLAN.md` docx'e göre güncellendi (§4A yeni, §9 kararları işlendi).
- [x] **Gerçek `AracAnalizDB` dokunulmadı:** script oraya hiç koşulmadı; sayılar hâlâ 311.437/20.000,
      yeni indeksler yalnızca test DB'sinde (gerçek DB'de `IX_*` adında yalnızca önceden var olan 2 sistem indeksi var).

### Phase 1 sırasında bulunan ve düzeltilen hatalar (savunmada anlatılabilir)

1. `DATE '2025-03-01'` biçimi VALUES içinde geçersiz → `CAST('...' AS DATE)` yapıldı.
2. `Scripts/VeriYukle.sql` başlık yorumundaki `/*.fmt` ifadesi iç içe yorum açtı → metin değiştirildi.
3. `BULK INSERT` değişken/parametre yol kabul etmiyor → literal yollar + düzenleme notu.
4. OEM kodlaması `Citroën` (127 araç) harfini bozdu → UTF-8 (65001) + `.fmt` kodlama düzeltmesi.
5. Motor aktarımında aynı imzada 2 farklı `BeslemeTipi` ("N/A"/"-") → `MAX()` ile gerçek tablodaki değer seçildi.

## Phase 2 öncesi şartlar ✅ TAMAMLANDI

- [x] **Fiyat kararı:** Mevcut `FiyatGecmisi` verisi ve formülü **korunacak, yeniden üretilmeyecek.**
      Sentetik demo olduğu (araç kimliğinden formülle türetildiği, yalnızca SQL tekniği göstermek için olduğu)
      README'ye açıkça yazıldı; API'nin fiyat dönen her cevabında `fiyatUyari` + `fiyatYilNotu`
      (yalnızca model yılları 1975-2004) alanı var. Arayüzde Phase 3'te gösterilecek,
      formül raporda Phase 6'da **aynen** yer alacak. Marka/motor/yakıt fiyat farkları gerçek piyasa
      sonucu olarak sunulmayacak (uyarı metinlerinde de yazılı).
- [x] **`.gitignore` eklendi:** `*.bak`, `*.mdf/ldf`, `.env*`, `*.pfx/key`, `appsettings.local.json`,
      `appsettings.Development.json`, `*secret*.json`, `bin/obj`, `node_modules`, `dist`, loglar.
      100 MB üstü dosya commit edilemez notu dosyada; `.bak`'lar (197 MB) LFS/Release kararına bırakıldı.
- [x] **`Scripts/VeriYukle.sql` tek yol noktası:** `@Yol` değişkeni tek yerden değiştirilir;
      çalıştırılacak BULK SQL metni `QUOTENAME` ile kurulur (BULK INSERT değişken kabul etmez).
      Başka bilgisayarda yapılacak tek iş bu satırı değiştirmektir. Test DB'sinde yeniden doğrulandı
      (411 / 311.442 satır, Citroën kod noktası 235).
- [x] **Gerçek DB yedeği + yalnızca indeks/view:** `Data\AracAnalizDB_yedek_faz2_20261229.bak` (195.944.448 bayt) alındı,
      `Scripts/IndexVeView.sql` (indeksler Bölüm 4 + view'lar, CRUD/aktarım **yok**) gerçek `AracAnalizDB`'ye uygulandı.
      Doğrulama: 6 indeks eklendi, 3 view var, sayılar değişmedi (311.437 / 20.000), test kalıntısı yok (0).
      CRUD ve veri yükleme bölümleri gerçek DB'de **çalıştırılmadı**.

## Phase 2 — Backend API ✅ TAMAMLANDI (yalnızca GET / okuma endpointleri)

Yapı (`SourceCode/backend/`; Phase 4 başında kökten buraya taşındı): `Program.cs` (CORS: localhost:5173/3000), `Data/Baglanti.cs` (tek bağlantı noktası,
varsayılan `.\SQLEXPRESS`, şifresiz Windows kimlik; başka makinede `appsettings.json` veya
`ConnectionStrings__Baglanti` ortam değişkeni), `Ortak/FiyatUyari.cs` (uyarı metinleri tek yerde),
5 controller. Paketler: Dapper 2.1.100, Microsoft.Data.SqlClient 8.0.0 (.NET 10).

Endpointler (hepsi parametreli sorgu, serbest SQL yok):

| Endpoint | Açıklama |
|---|---|
| `GET /api/meta/ping` | Sağlık kontrolü |
| `GET /api/meta` | Toplamlar, en son fiyat tarihi (2026-09-01), fiyat uyarıları |
| `GET /api/meta/filtreler` | Marka/kasa/çekiş/yakıt/bölge listeleri + yıl aralığı |
| `GET /api/panel/kpi` | 8 KPI + fiyat uyarısı |
| `GET /api/panel/fiyat-trend?baslangic=` | Dönem bazında ort/min/maks fiyat |
| `GET /api/panel/cekis-donut` | Çekiş tipine göre araç sayıları |
| `GET /api/panel/top-markalar?adet=` | En çok araçlı markalar + pay % (doğrulama: 1-50) |
| `GET /api/panel/son-fiyatlar` | En son tarihteki en yüksek 10 fiyat |
| `GET /api/panel/bolge-payi` | Bölge bağlantı payları |
| `GET /api/markalar-ozet` | `vw_MarkaOzetKPI` (411 marka) |
| `GET /api/bolgeler` | Bölge dağılımı |
| `GET /api/analiz/kasa-cekis` | Kasa x çekiş matrisi (459 hücre) |
| `GET /api/fiyat/son-donem` | Son dönem özeti (5.000 kayıt) |
| `GET /api/fiyat/karsilastir?markaAId=&markaBId=` | İki marka dönem serisi (CASE WHEN) |
| `GET /api/fiyat/degisim?baslangic=&bitis=` | Dönemler arası % değişim (tarihsizse ilk/son dönem) |
| `GET /api/fiyat/histogram?kova=` | Fiyat kovalarına dağılım (kova doğrulama: 100-50000) |
| `GET /api/fiyat/yakit-istatistik`, `/api/fiyat/cekis-istatistik` | Grup bazında fiyat özetleri |
| `GET /api/araclar?...` | Sunucu sayfalama + arama/mark/model/kasa/çekiş/yakıt/bölge/yıl filtreleri |
| `GET /api/araclar/{ymmId}` | Detay + fiyat geçmişi (varsa uyarıyla) / 404 |

- [x] **Test: 46/46 PASS** (`tests/ApiTest.py`, sunucu `http://localhost:5100` iken çalıştırılır).
      Sayılar DB ile birebir (Ford 39.150, bölge1 268.770, histogram toplamı 20.000 vb.);
      doğrulama hataları 400 (Türkçe mesaj), bulunamayan araç 404, injection denemesi 200 + sonrası toplam değişmedi.
      CORS başlığı `http://localhost:5173` için doğrulandı. Testler sonrası gerçek DB sayıları hâlâ 311.437/20.000/411.
      Gözlem: `%...%` LIKE araması ~1,4-2,8 sn, `markalar-ozet` ~2 sn sürüyor (diğerleri genelde <250 ms); Phase 4 gerekirse iyileştirilecek.
- [x] **Phase 2'de bulunan kritik hata:** `vw_MarkaOzetKPI`'da özgün tanımdaki
      `ON mo.ModelID = m.MarkaID` yazımı yanlıştı (doğrusu `mo.MarkaID = m.MarkaID`);
      view Rambler için 724 araç gösteriyordu (gerçek 40). `TumKodlar.sql`'deki yeni tanım zaten doğruydu,
      `Scripts/IndexVeView.sql` düzeltildi ve gerçek DB'ye uygulandı (Ford 39.150, Rambler 33 model/40 araç).
      Diğer view'lar da doğrulandı: `vw_AracDetaylari` 311.437 satır, `vw_AylikFiyatTrend` 148 satır (37 marka x 4 dönem).
- Not: Derlemede `NU1903` uyarısı var (SqlClient bağımlılığındaki bir pakette bilinen güvenlik uyarısı);
  derlemeyi engellemiyor, Phase 6 paket güncellemesinde bakılacak.

## Phase 3 — Tema + React yerleşimi + Ana Panel ✅ TAMAMLANDI

- [x] **Drift testi eklendi ve geçti:** `tests/TestIndexView.py` (6/6 PASS) —
      `TumKodlar.sql` ↔ `Scripts/IndexVeView.sql` indeksleri ve view gövdeleri birebir,
      veritabanındaki indeksler ve view kolonları dosya tanımlarıyla aynı. İki dosya bir daha saparsa test FAIL verir.
- [x] **`docs/ACIKLAMA.md` yazıldı:** `vw_MarkaOzetKPI` hatası (yanlış JOIN kolonu `ModelID`/`MarkaID`)
      basit Türkçeyle; nasıl bulunduğu (API testi FAIL → doğrudan SQL sayımı → view tanımı incelemesi),
      düzeltildiği yerler ve drift testinin mantığı anlatılıyor.
- [x] **Frontend iskeleti:** React + Vite (JavaScript) + ECharts, `frontend/` altında.
      `/api` istekleri Vite proxy ile `localhost:5100` backend'ine gider.
- [x] **Tema (`src/theme.css`):** Videodaki karelere (`docs/design/frame_001..008.png`) yakın tasarım:
      `#0B0B1F` zemin + indigo/teal/magenta ışıma lekeleri, yüzen cam kenar çubuğu (arama + gruplu menü +
      parlayan aktif öğe + profil kartı), cam kartlar (blur, ince kenar, 16px köşe), Inter yazı tipi,
      sayfa fade-in, sayı sayarak büyüme (count-up), hover lift, skeleton yükleme kartları.
- [x] **Ana Panel (tümü API'den, örnek veri yok):** 6 KPI (sparkline'lar açıklamalı gerçek serilerden),
      fiyat trendi (ECharts, ortalama alan + min/maks çizgileri), çekiş donut'ı (ilk 5 + Diğer, merkezde toplam),
      son fiyat kayıtları listesi, ilk 10 marka sıralama çubukları, bölge payı çubukları.
- [x] **Sentetik fiyat uyarısı görünür:** Fiyat Trendi kartında ve Son Fiyat Kayıtları kartında turuncu uyarı kutusu
      (metin API cevabındaki `fiyatUyari` + `fiyatYilNotu` alanlarından gelir; yalnızca 1975-2004 notu dahil).
- [x] **Üst başlık:** Göreli tarih seçici (Tüm Dönemler / Son 12 Ay / Son 18 Ay / Son Dönem;
      en son dönem 2026-09-01'e göre hesaplanır, trend grafiğini gerçekten filtreler) ve
      CSV Dışa Aktar (ekrandaki son fiyat listesini indirir).
- [x] **Doğrulama:** `npm run build` başarılı (yalnızca ECharts paket boyutu uyarısı);
      backend+frontend birlikte koşuldu, tarayıcıda ekran görüntüsüyle kontrol edildi
      (trend ve donut canvas'ları dolu, konsol taze yüklemede temiz; HMR geçişlerindeki uyarılar geçiciydi).
      İlk denemede bulunan "iskelet ekranındayken trend effect'i erken koşuyor" hatası
      (boş grafik) bağımlılık düzeltmesiyle giderildi, tekrar kareyle doğrulandı.

### Videoya göre kalan görsel farklar (bilerek / veri gereği)

1. Video tek günlük seri çizgisi gösteriyor; bizde 4 dönem noktası var (gerçek veri 4 dönemlik)
   ve ortalama/min/maks üç çizgi çiziliyor.
2. Videoda 4 KPI kartı var; şartname gereği bizde 6 KPI var (ekran genişliğine göre 2-3'lü dizilir).
3. Videodaki sağ "Today" donut'ı ve saatlik mini çubuklar yerine çekiş donut'ı + lejant geliyor (gerçek veri).
4. Videodaki "Recent orders" (müşteri avatarı/durum etiketi) yerine son fiyat kayıtları geliyor (sahte kullanıcı yok).
5. Videoda 5 bölge (ülke) var; bizde gerçek 3 bölge var.
6. Videodaki tarayıcı/pencere çerçevesi ve "Good morning, Ram" karşılaması taklit edilmedi (sahte kullanıcı yok);
   sidebar araması yalnızca menüyü süzer (komut paleti yok).
7. ECharts tam paket (~1,3 MB) geliyor; `npm run build` bu yüzden boyut uyarısı veriyor (Phase 6'da istenirse tree-shaking).

### Çalıştırma komutları (tam liste)

```powershell
# Terminal 1 — Backend:
dotnet run --project SourceCode\backend\AracAnaliz.Api.csproj --urls http://localhost:5100

# Terminal 2 — Frontend (ilk seferde önce: cd SourceCode\frontend && npm install):
cd SourceCode\frontend
npm run dev
# Tarayıcı: http://localhost:5173

# İsteğe bağlı testler (backend çalışırken):
python tests\ApiTest.py
python tests\TestIndexView.py
```

## Phase 4 öncesi — SourceCode/ taşıması ✅

- [x] `backend/` → `SourceCode/backend/`, `frontend/` → `SourceCode/frontend/` taşındı (docx Bölüm 13 düzeni).
      Yol referansları düzeltildi: `docs/PLAN.md`, `docs/ACIKLAMA.md`, `tests/ApiTest.py` başlığı ve bu dosyanın komutları.
      `obj/` içindeki eski mutlak yollar derlemede yenilendi.
- [x] Taşıma sonrası her şey yeniden koşuldu: `dotnet build` ve `npm run build` başarılı,
      `tests/ApiTest.py` **46/46 PASS**, `tests/TestIndexView.py` **6/6 PASS**.

## Phase 4 — Markalar ve Bölgeler, Fiyat Analizi, Araç Kataloğu ✅ TAMAMLANDI

- [x] **Markalar ve Bölgeler sayfası:** 4 marka KPI'sı, bölge dağılım çubukları (pay hesabı bağlantı toplamından),
      aramalı marka sıralaması (411 marka), kasa x çekiş ısı haritası (ilk 12 x 8, ECharts heatmap).
- [x] **Fiyat Analizi sayfası:** İki marka karşılaştırma grafiği, dönem % değişimi, histogram (kova seçici),
      yakıt/çekiş istatistik tabloları. **Her fiyat kartında sentetik uyarı kutusu** (5 kartın tamamında);
      sayfada "farklar piyasa sonucu değildir" notları var. Tarih aralığı üst seçiciyle aynı (en son döneme göre).
- [x] **Araç Kataloğu sayfası:** Anahtar kelime + marka/model/kasa/çekiş/yakıt/bölge/yıl filtreleri,
      sunucu sayfalama (20/50/100, Önceki/Sonraki, toplam sayfa bilgisi), satır detay penceresi (fiyat geçmişi + uyarı).
      Yeni uç: `GET /api/meta/modeller?markaId=` (ApiTest'e 2 kontrol eklendi, toplam **48/48 PASS**).
- [x] **Her sayfada yükleniyor / boş / hata durumları:** İskelet kartları (`.iskelet`), boş sonuç kutusu
      (`.bos-kutu`), hata kutusu (`.hata-kutusu`) ortak `components/Durum.jsx`'ten kullanılıyor.
- [x] **Anahtar kelime arama hızı (ölçüldü, önce/sonra):**

  | Sorgu | Önce (2 tarama) | Sonra (tek tarama + kısayol) |
  |---|---:|---:|
  | `Mustang` | 1,552 sn | **1,362 sn** |
  | `Chevrolet C20` | 1,294 sn | **1,342 sn** (aynı) |
  | Eşleşmesiz (`ZZZZ...`) | 2,903 sn | **1,313 sn** |
  | `Mustang` sayfa 2 | 1,585 sn | **1,327 sn** |

  Yapılanlar: (1) sayma sorgusuna yalnızca filtrelerin istediği JOIN'ler, (2) sayfa önce YmmID ile bulunur,
  adlar sonra eklenir, (3) toplam `COUNT(*) OVER()` ile aynı taramada gelir, (4) sayfa 1 boşsa toplam kesin 0'dır.
  Denenen ama kazanç getirmeyenler: `GosterimAdi` covering indeksi (test DB'de ~1,3-1,5 sn, eklenmedi),
  Full-Text (bu kurulumda kapalı: `IsFullTextInstalled = 0`). Kalan ~1,3 sn, `%..%` LIKE'ın 311 bin satırı
  taramasının bedelidir; marka/yıl gibi indeksli filtreler 20-235 ms'dir. Ayrıntı: `docs/ACIKLAMA.md`.
- [x] **Tarayıcı kontrolü (her sayfa):** Markalar (4 KPI, 414 sıralama satırı, heatmap canvas),
  Fiyat (2 grafik canvas'ı, 2 istatistik tablosu, 5 uyarı kutusu), Katalog (20 satır, ilk satır Porsche 911;
  detay penceresi + fiyat geçmişi açıldı; "Mustang" filtresi 1.041 kayıt / 53 sayfa; eşleşmesiz arama boş
  durumunu gösterdi). Konsol hatası yok. (Bu oturumda ekran görüntüsü aracı görünür pencere bulamadığı için
  doğrulama DOM/konsol üzerinden yapıldı; Phase 3'teki kareler hâlâ referans.)
- [x] `docs/ACIKLAMA.md`'ye Phase 4 bölümü eklendi (sayfalar, katalog sayfalama, arama hızı deneyleri basit Türkçeyle).
- Sunucular çalışır bırakıldı: **http://localhost:5173** (backend: http://localhost:5100).

### Çalıştırma komutları (güncel yollar)

```powershell
# Terminal 1 — Backend:
dotnet run --project SourceCode\backend\AracAnaliz.Api.csproj --urls http://localhost:5100

# Terminal 2 — Frontend (ilk seferde önce: cd SourceCode\frontend && npm install):
cd SourceCode\frontend
npm run dev
# http://localhost:5173
```

## Phase 5 — Veri Yönetimi, SQL Sorguları, İş Kuralları ✅ TAMAMLANDI

Tüm yazma geliştirme/testleri yalnızca **`AracAnalizDB_Test`** üzerinde yapıldı; gerçek `AracAnalizDB`'ye
hiçbir yazma koşulmadı (doğrulandı: 311.437 araç / 411 marka / 20.000 fiyat, Faz5 kalıntısı 0; test DB'si de aynı sayılarda).

- [x] **Hedef veritabanı yapılandırılabilir + UI'da görünür:** `Baglanti`, `VeritabaniAdi` ayarını
      (appsettings veya `VeritabaniAdi` ortam değişkeni) uygular; `/api/meta` cevabında `veritabaniAdi`
      (DB_NAME()) döner. UI: kenar çubuğu profilinde "DB: <ad>" ve Veri Yönetimi üstünde hedef bandı
      (TEST ise turuncu, canlı ise yeşil etiket + kalıcıdır uyarısı).
- [x] **Veri Yönetimi yazma uçları** (hepsi parametreli, sunucu doğrulamalı):
      Marka/Bölge ekle-güncelle-sil (yeni kimlik MAX+1; bağımlılık varsa 409),
      Araç ekle-güncelle-sil (transaksiyonda önce fiyat+bölge ilişkileri silinir;
      boş ilişkili alanlar COALESCE ile korunur), Fiyat ekle-sil.
      Türkçe hatalar (`Ortak/HataCevir.cs`): yinelenen kayıt 409, FK/CHECK ayrımı 400/409,
      NOT NULL 400, geçersiz tarih/fiyat sunucuda 400, bulunamayan 404.
- [x] **SQL Sorguları — tek kaynak:** Backend, `TumKodlar.sql` Bölüm 7'yi çalışır anda ayrıştırır
      (`Ortak/TumKodlarSorgulari.cs`: numara/ad/amaç/teknik/SQL + DECLARE varsayılanları);
      istek yalnızca sorgu ID'si + parametre taşır, gövde SELECT değilse reddedilir.
      Ayrı kopya yoktur, drift imkansızdır (Phase 3'teki drift testi view/indeksler için sürüyor).
- [x] **İş Kuralları — 13 kural, canlı + rollback:** 12 engelleme (CHECK x4, UNIQUE x4, FK x2,
      PK, NOT NULL) + 1 DEFAULT kanıtı; her biri transaction içinde denenip ROLLBACK edilir,
      sonuç SQL hata numarası/mesajıyla gösterilir. Zorlayıcı veritabanı kısıtlarıdır, API değildir.
- [x] **Testler (hepsi test DB'sinde):** `tests/TestYazma.py` **55/55 PASS** (her yazma ucu +
      SQL çalıştırma + 13 kural + sonunda sayıların değişmediği kontrolü);
      `tests/ApiTest.py` **48/48 PASS**; `tests/TestIndexView.py` **6/6 PASS**.
      Bulunan ve düzeltilen hata: fiyat eklemede `SCOPE_IDENTITY` ayrı sorguda sıfırlanıyordu (0 dönüyordu),
      aynı toplu sorguya alındı. Güvenlik: TestYazma, hedef `_Test` ile bitmiyorsa hiç yazmadan durur.
- [x] **Tarayıcı kontrolü:** Veri Yönetimi'nde test DB adının bandı göründü; arayüzden marka eklenip
      onay adımıyla silindi (liste güncellendi). SQL sayfasında 15 sorgu listelendi, Sorgu 1 çalıştırıldı
      (10 satır, Ford ilk sırada). İş Kuralları'nda 13 kart listelendi, ilk deneme "Engellendi ✓ SQL 547" verdi.
      Konsol hatası yok. (Ekran görüntüsü aracı bu oturumda görünür pencere bulamadığı için DOM/konsol denetimi kullanıldı.)
- [x] `docs/ACIKLAMA.md`'ye Phase 5 bölümü eklendi (hedef DB, CRUD kuralları, tek kaynak SQL, rollback'li kurallar basit Türkçeyle).
- Sunucular çalışıyor: frontend http://localhost:5173, backend http://localhost:5100 (**şu an AracAnalizDB_Test'e işaretli**).
  Gerçek veritabanıyla çalıştırmak için backend'i onaysız yazmasız ve `VeritabaniAdi` ortam değişkeni olmadan başlatın.

## Push öncesi hazırlık ✅ TAMAMLANDI

- [x] **Güncel yedek + zip doğrulaması:** `AracAnalizDB`'nin yeni yedeği (`Data/AracAnalizDB_20261230.bak`, 224.452.608 bayt)
      alındı ve `Database.bak.zip` olarak sıkıştırıldı (**32.376.486 bayt ≈ 30,9 MiB**, bütünlük sağlam).
      Zip geçici veritabanına (`AracAnalizDB_GeciciKontrol`) geri yüklendi ve doğrulandı: 14 tablonun satır sayıları
      birebir, **6 indeks**, **3 view**, `vw_MarkaOzetKPI` Rambler = 33 model / **40 araç** (Ford ilk sırada 39.150).
      Doğrulama sonrası yalnızca geçici veritabanı silindi (`AracAnalizDB`, `_Test`, `_Temiz` duruyor).
- [x] **LFS kaldırıldı, normal commit:** Zip 100 MiB altında olduğu için `.gitattributes` (LFS) silindi;
      `Database.bak.zip` normal dosyalarla birlikte yerel commit'e alındı (**ed0c974**, push yapılmadı, remote yok).
- [x] **Yasaklı dosyalar repoda yok:** Video (`.mp4`), şartname docx, `docs/design/` kareleri ve ham `.bak`
      `.gitignore` ile dışlandı; staged listede bulunmadıkları doğrulandı (en büyük staged dosya CarDetails.csv 67,6 MB < 100 MiB).
      Uygulama ve rapor bu dosyalara bağımlı değil (kod/üretim scriptlerinde referans yok; rapor yalnızca
      `docs/ekran-goruntuleri/` ve `docs/er_onizleme.png` kullanır, ikisi de tracked teslim dosyalarıdır).

## Push öncesi UI düzeltmeleri ✅ TAMAMLANDI

- [x] Sentetik uyarı: kart başına tekrarlar kaldırıldı; sayfa başına tek tek-satır bant ("Detay" ile tam metin)
      Panel/Fiyat/SQL'de, katalog detay penceresinde ve Veri Yönetimi fiyat bölümünde birer kez.
- [x] Fiyat kimliği koruması: boş/geçersiz girişte düğme disabled + API'siz yerel doğrulama mesajı;
      örnek kimlik gerçek araçla doğrulandı (73920154 = Porsche 911 1993, 4 fiyat kaydı).
- [x] Hata mesajları: 404 yalnızca "Araç bulunamadı." gösterir; backend ipucu yalnızca gerçek bağlantı
      hatasında (status 0; Vite proxy 502'si de bağlantı hatası sayılır) görünür. Tüm sayfalarda denetlendi.
- [x] Tarih seçici yalnızca Panel/Fiyat'ta, CSV düğmesi yalnızca Panel'de görünür.
- [x] Her sayfada boş/yanlış/geçerli girdiyle butonlar tarayıcıda denendi (marka arama, aynı-marka koruması,
      yıl aralığı hatası, katalog temizleme, SQL bozuk parametre, kural denemeleri, araç/fiyat formları).
- [x] Tüm testler yeniden koşuldu (ApiTest 48/48, TestYazma 55/55 test DB'de, TestIndexView 6/6),
      ekran görüntüleri yenilendi, `Project_Report.pdf` yeniden üretildi, yerel commit atıldı (push yok).

## Phase 6 — Final teslim ✅ TAMAMLANDI

- [x] Docx Bölüm 11-14 tekrar okundu ve iş planı buna göre kapatıldı.
- [x] **Varsayılan veritabanı geri alındı:** `appsettings.json` varsayılanı `AracAnalizDB` (VeritabaniAdi boş);
      test veritabanı yalnızca testlerde (`VeritabaniAdi=AracAnalizDB_Test`) kullanılıyor. Sunucular varsayılanla yeniden başlatıldı.
- [x] **`docs/TEST.md`:** 16 senaryo (T01-T16), her biri amaç/işlem/beklenen/gerçekleşen/sonuç ile;
      CRUD, filtreleme, sorgulama, raporlama, hatalı giriş ve boş sonuç kapsanıyor.
- [x] **`Project_Report.pdf`** (Scripts/RaporUret.py ile üretildi): kapak ve Bölüm 12'nin tüm maddeleri —
      amaç/kapsam, problem/ihtiyaç, teknolojiler, sistem gereksinimleri + 13 iş kuralı, veri kaynakları ve
      sentetik fiyat uyarısı + **formül**, ER önizlemesi, tablo/ilişki listeleri, **veri sözlüğü** (gerçek şemadan),
      normalizasyon, 15 sorgunun tamamı (amaç/teknik/kod), 7 ekran görüntüsü, test tablosu, sonuç/değerlendirme.
      Türkçe karakterler Arial ile doğru basılıyor (sayfa görüntüleriyle doğrulandı).
- [x] **`ER_Diagram.pdf`** (Scripts/ErUret.py, gerçek şemadan): A3 yatay, 12 tablo, PK/FK rozetleri,
      FK kardinaliteleri (nullable ise 0..n), köprü tablosuyla çok-çok ilişki. Görsel kontrol yapıldı, okunabilir.
- [x] **`README.md`** Bölüm 13 maddelerinin tamamıyla yazıldı (ad/üyeler [DOLDURULACAK], teknolojiler,
      veri kaynakları [DOLDURULACAK link], iki kurulum yolu, çalıştırma komutları, 7 ekran görüntüsü, canlı link yeri).
- [x] **Kök düzen:** `README.md`, `Project_Report.pdf`, `ER_Diagram.pdf`, `TumKodlar.sql`, `Database.bak.zip`,
      `SourceCode/`, `Data/`, `Scripts/` (+ yardımcı `docs/`, `tests/`, `.gitignore`, `.gitattributes`).
- [x] **.bak boyutu:** Zip sıkıştırma **28.335.847 bayt (27,0 MiB)** verdi ve bütünlük doğrulandı (`testzip` temiz);
      100 MiB altında olduğu için `Database.bak.zip` olarak paylaşıma hazır. `*.bak` için LFS `.gitattributes` da hazır;
      **push yapılmadı** (talimat gereği sorulmadan yapılmayacak).
- [x] **Temiz kurulum testi:** Proje yeni klasöre kopyalandı (node_modules/bin/obj hariç);
      boş `AracAnalizDB_Temiz` üzerinde TumKodlar.sql (boş koşu hatasız) + VeriYukle (@Yol tek satır) +
      TumKodlar.sql tekrar koşuldu → tüm sayılar birebir (311.437 araç vb.);
      temiz backend'e karşı ApiTest **48/48**, `npm install` + build başarılı.
- [x] Salt-okunur son kontroller: ApiTest 48/48, TestYazma 55/55 (test DB), TestIndexView 6/6.

### [DOLDURULACAK] listesi (öğrencilerin doldurması gerekenler)

1. Öğrenci adları ve numaraları (README, rapor kapağı).
2. Okul/bölüm/ders sorumlusu (README, rapor kapağı).
3. Veri kaynağı bağlantısı ve lisansı (README, rapor Bölüm 4 ve 10).
4. GitHub repository bağlantısı (README, rapor Bölüm 10) — depo henüz oluşturulmadı/push yapılmadı.
5. Görev dağılımı tablosu (rapor Bölüm 9) — iki öğrencinin gerçek katkıları yazılacak.
6. Varsa canlı uygulama bağlantısı (README).

### Son gereksinim kontrol listesi

| Gereksinim (docx) | Nerede karşılanıyor | Durum |
|---|---|---|
| §4: ER, ≥10 tablo, 1-1/1-çok/çok-çok, PK/FK/NOT NULL/UNIQUE/CHECK/DEFAULT, 3NF | 12 tablo `TumKodlar.sql` Bölüm 2; `ER_Diagram.pdf` | ✅ |
| §5: otomatik aktarım, ≥1.000 kayıt, kaynak bağlantıları | Bölüm 3 aktarım; 311.442 kayıt; bağlantı [DOLDURULACAK] | ✅ / eksik alan işaretli |
| §6: INSERT/UPDATE/DELETE/WHERE/ORDER/DISTINCT/LIKE-BETWEEN-IN/JOIN/GROUP/HAVING/COUNT-SUM-AVG-MIN-MAX/subquery/korelasyonlu/CASE/view asgarileri | `TumKodlar.sql` Bölüm 5-7 (sayımlar PROGRESS Phase 1'de) | ✅ |
| §7: ≥10 ileri düzey problem | 15 analiz sorgusu (Bölüm 7) | ✅ |
| §8: web uygulaması (dashboard, CRUD, arama/filtre, SQL+grafik+raporlama, mesajlar), dinamik veri | 7 sayfalık uygulama (`SourceCode/`) | ✅ |
| §9.1: ≥5 KPI | Ana Panel 6 KPI | ✅ |
| §9.2: ≥5 grafik | Trend, donut, ısı haritası, histogram, karşılaştırma + sıralama çubukları | ✅ |
| §9.3: SQL paneli (numara/ad/amaç/teknik/kod/çalıştır/parametre/sonuç/sayı) | SQL Sorguları sayfası (tek kaynak: TumKodlar.sql) | ✅ |
| §9.4: dinamik filtreleme, parametreli SQL | Katalog + fiyat filtreleri; tüm uçlar parametreli | ✅ |
| §10: ≥10 canlı iş kuralı | 13 kural, rollback'li canlı deneme | ✅ |
| §11: ≥10 test senaryosu (6 sütun, kapsama alanlarıyla) | `docs/TEST.md` T01-T16 + 109 otomatik kontrol | ✅ |
| §12: rapor maddeleri | `Project_Report.pdf` Bölüm 1-10 | ✅ (üyeler/görev dağılımı/GitHub [DOLDURULACAK]) |
| §13: teslim dosyaları ve README içeriği | Kök düzen + README | ✅ (canlı link [DOLDURULACAK]) |
| §13: Database.bak veya eşdeğeri | `Database.bak.zip` (27 MB) + LFS hazır | ✅ (push edilmedi) |
| §14: etik / kodu açıklayabilme | Her dosyada kısa Türkçe yorumlar; `docs/ACIKLAMA.md` | ✅ |

Dürüst notlar: Anahtar kelime araması bu Express kurulumunda ~1,3 sn sürer (tek taramaya indirildi; Full-Text kapalı).
Ekran görüntüleri Edge headless ile alındı ve rapora/README'ye gömüldü.

