# ACIKLAMA — Proje Parçaları ve `vw_MarkaOzetKPI` Hatası

Bu dosya, iki öğrencinin sözlü savunmada anlatabilmesi için basit dille yazılmıştır.
Phase 6'da bölüm bölüm genişletilecektir; şimdilik Phase 1-3'ün parçaları ve
bulunan kritik hata anlatılıyor.

## Proje genel bakış (30 saniye)

- `TumKodlar.sql` — Veritabanının tamamı: tablolar, kaynak veriden temizleme/aktarım,
  indeksler, CRUD denemeleri, 3 view ve 15 analiz sorgusu. Boş sunucuda da çalışır.
- `Data/` — Kaynak verinin tekrar yüklenebilir hâli (CSV + format dosyaları).
  `Scripts/VeriYukle.sql` yalnızca `@Yol` satırı değiştirilerek bu veriyi geri yükler.
- `Scripts/IndexVeView.sql` — Yalnızca indeks ve view'ları uygular; veri değiştirmez.
- `SourceCode/backend/` — ASP.NET Core API. Her adres (endpoint) bir controller dosyasında,
  her sorgu Dapper ile parametreli çalışır. Serbest SQL yoktur.
- `SourceCode/frontend/` — React arayüzü. Her sayı ve grafik API'den gelir; örnek veri yoktur.
- `tests/ApiTest.py` — API uçtan uca testi. `tests/TestIndexView.py` — indeks/view drift testi.

> **Fiyat verisi sentetiktir.** `FiyatGecmisi` gerçek piyasa verisi değildir; fiyatlar
> araç kimliğinden (`YmmID`) formülle üretilmiştir ve yalnızca 1975-2004 model yıllarını
> kapsar. Amacı SQL tekniklerini göstermektir (trend, karşılaştırma, yüzde değişim).
> Marka/motor/yakıt arasındaki fiyat farkları gerçek piyasa sonucu değildir.
> Formül `TumKodlar.sql` Bölüm 3.8'de ve raporda açıkça yazılmıştır.

---

## `vw_MarkaOzetKPI` hatası neydi?

View, her marka için model/araç sayılarını ve yıl aralığını hesaplar.
Özgün tanımda **bir JOIN yanlış kolona bağlanmıştı**:

```sql
-- YANLIŞ (özgün tanım):
LEFT JOIN dbo.Modeller mo ON mo.ModelID = m.MarkaID

-- DOĞRU:
LEFT JOIN dbo.Modeller mo ON mo.MarkaID = m.MarkaID
```

Neden yanlış? `Modeller` tablosunda iki kimlik vardır:

- `ModelID` — modelin kendi kimliği (1'den 7.785'e kadar yaratılış sırasıyla).
- `MarkaID` — modelin ait olduğu marka (1'den 411'e kadar).

Marka ile modeli eşleştirirken **marka kimliği** kullanılmalıdır.
Yanlış hâlde `ModelID = MarkaID` karşılaştırıldı; yani her marka, kimliğiyle
sayıca aynı olan tek bir modelle eşleşti. Sonuç tamamen anlamsız sayılardı:

| Marka | Hatalı sonuç | Gerçek |
|---|---|---|
| Rambler | 724 araç, 1 model, yıllar 2003-2023 | **40 araç, 33 model, yıllar 1902-1913** |
| Ford | sıralamada bile yok | **39.150 araç, 296 model (1. sırada olmalı)** |

Yani hata, kullanıcıya sessizce yanlış özet istatistikler gösteriyordu.

## Hata nasıl bulundu?

1. **API testinde (Phase 2):** `tests/ApiTest.py`, `/api/markalar-ozet` adresinin
   ilk satırının Ford olmasını bekliyordu. Test başarısız oldu; ilk satır
   "Rambler — 724 araç" görünüyordu. Beklenti yanlış olabilirdi, önce o elendi:
   doğrudan SQL ile sayım yapıldı ve Rambler'ın gerçekte 40 aracı olduğu görüldü.
2. **View tanımı incelendi:** `OBJECT_DEFINITION` ile veritabanındaki view metni okundu
   ve JOIN satırındaki kolon uyumsuzluğu (`ModelID` yerine `MarkaID`) görüldü.
3. Aynı hata, o aşamada yazmış olduğumuz `Scripts/IndexVeView.sql` kopyasına da
   taşınmıştı; fark edilince ikisi de düzeltildi. `TumKodlar.sql`'deki yeni tanım
   zaten doğru yazılmıştı.

## Düzeltme nerelerde uygulandı?

- `TumKodlar.sql` Bölüm 6 — doğru JOIN (`mo.MarkaID = m.MarkaID`).
- `Scripts/IndexVeView.sql` — aynı düzeltme (önce hatalı kopyalanmıştı).
- Gerçek `AracAnalizDB` — yedek alındıktan sonra yalnızca view güncellendi
  (`CREATE OR ALTER VIEW`); veri tablolarına dokunulmadı.

## Aynı hata tekrar olmasın diye

`tests/TestIndexView.py` eklendi (Phase 3, 6 kontrol):

1. `TumKodlar.sql` ile `Scripts/IndexVeView.sql` aynı indeksleri tanımlıyor mu?
2. İki dosyadaki view gövdeleri aynı mı?
3. Veritabanındaki indeksler dosyalardakilerle aynı mı?
4. Veritabanındaki her view'ın kolon listesi dosya tanımıyla aynı mı?

Dosyalardan birini değiştirip diğerini unutmak artık bu testte FAIL ile görünür.
Çalıştırma: `python tests\TestIndexView.py`

---

## Phase 4 sayfaları (Markalar, Fiyat, Katalog)

Üç sayfa da Ana Panel'deki aynı kart/tema düzenini kullanır. Her sayfada üç durum vardır:
yüklenirken iskelet kartları, sonuç yoksa "bulunamadı" kutusu, hata olursa kırmızı hata kutusu.

- **Markalar ve Bölgeler:** Üstte marka KPI'ları (API'deki 411 markanın özetinden),
  bölge dağılımı çubukları ve aramalı marka sıralaması (liste tarayıcıda süzülür).
  Alttaki ısı haritası, en çok araç barındıran 12 kasa tipi ile 8 çekiş tipinin kesişimidir;
  eksenler gelen 459 hücreden istemci tarafında hesaplanır, hücre değerleri API'dendir.
- **Fiyat Analizi:** İki marka seçilir, dönem bazında ortalama fiyatları çizilir.
  Ayrıca dönemler arası % değişim, histogram kovaları (1.000-10.000) ve yakıt/çekiş
  istatistik tabloları gösterilir. **Her fiyat kartında turuncu sentetik uyarı kutusu vardır.**
  Bu sayfadaki hiçbir fark gerçek piyasa sonucu değildir; veriler sentetiktir (bkz. üstteki not).
- **Araç Kataloğu:** Anahtar kelime + marka/model/kasa/çekiş/yakıt/bölge/yıl filtreleri,
  sunucu tarafı sayfalama (her sayfa yalnızca 20-100 satır çeker). Model listesi markaya göre
  `GET /api/meta/modeller` ile gelir. Satıra tıklayınca detay penceresi açılır; araç 5.000
  fiyatlı araçtan biriyse fiyat geçmişi (uyarısıyla) gösterilir.

### Anahtar kelime araması neden yaklaşık 1,3 saniye sürüyor?

`%...%` içeren LIKE araması indeks kullanamaz; `GosterimAdi` metni 311.437 satırda
taranmak zorundadır. Bu kurulumdaki denemeler (Phase 4, hepsi ölçüldü):

| Yöntem | Sonuç |
|---|---|
| Eski: sayma + listeleme iki ayrı tarama | Eşleşmeli ~1,55 sn, eşleşmesiz ~2,90 sn |
| Minimal JOIN + sayfayı önce bulma | ~1,37 sn / ~2,59 sn (küçük kazanç) |
| **Tek tarama (`COUNT(*) OVER()`) + sayfa-1-boşsa-sıfır kısayolu (şimdi)** | **~1,36 sn / ~1,31 sn** |
| `GosterimAdi` covering indeksi (test DB'de denendi) | Kazanç yok (~1,3-1,5 sn), bu yüzden eklenmedi |
| Full-Text indeks | Bu SQL Server kurulumunda kapalı (`IsFullTextInstalled = 0`), kullanılamaz |

Yani arama artık **tek tarama** yapıyor; kalan süre, bu makinedeki Express üzerinde
311 bin metni taramanın bedelidir. Marka/yıl gibi indeksli filtreler ise 20-235 ms sürer.

---

## Phase 5 sayfaları (Veri Yönetimi, SQL Sorguları, İş Kuralları)

- **Hedef veritabanı her zaman görünür:** Sayfanın üstünde ve kenar çubuğunda veritabanı adı yazar.
  Yazma testleri yalnızca **`AracAnalizDB_Test`** üzerinde geliştirildi ve koşuldu; gerçek
  `AracAnalizDB`'ye hiç yazılmadı (sayılar hâlâ 311.437 / 411 / 20.000).
  Hangi veritabanına bağlanılacağı `VeritabaniAdi` ayarıyla seçilir (boşsa bağlantı dizesindeki ad).
- **Veri Yönetimi:** Marka, bölge, araç ve fiyat kayıtları için ekle/güncelle/sil ekranları.
  Kurallar: Silmeden önce "Emin misiniz?" onayı çıkar; araç silinirken fiyat ve bölge
  ilişkileri aynı transaction içinde silinir; marka/bölgede bağımlı kayıt varsa silme reddedilir.
  Sunucu tarafı doğrulama açıktır: yinelenen kayıt (unique), olmayan ilişki (FK), negatif fiyat
  ve geçersiz tarih gibi her hata anlaşılır Türkçe mesajla gösterilir (örn. "Fiyat negatif olamaz").
  Formdaki motor/donanım gibi alanlar boş bırakılırsa mevcut değerleri korunur (COALESCE).
- **SQL Sorguları:** Ekrandaki kodlar backend tarafından **TumKodlar.sql Bölüm 7'den ayrıştırılarak**
  okunur (tek kaynak; ekranda görünen ile dosyadaki asla ayrışamaz). Serbest SQL gönderilemez:
  istek yalnızca sorgu numarası + parametre değerleri taşır, parametreler Dapper ile bağlanır.
  SQL gövdesi SELECT değilse çalıştırma reddedilir.
- **İş Kuralları (13 kural):** Her kural, veritabanındaki gerçek kısıtla zorlanır
  (CHECK, UNIQUE, FOREIGN KEY, PRIMARY KEY, NOT NULL, DEFAULT) ve "Canlı Dene" butonu
  kuralı transaction içinde dener, sonucu gösterir ve **ROLLBACK** ile geri alır.
  Yani savunmada kuralları gösterirken hiçbir kayıt kalıcı değişmez.

Yazma testleri: `python tests\TestYazma.py` (55 kontrol; backend `AracAnalizDB_Test`'e işaretliyken çalışır,
test sonunda satır sayılarının değişmediğini de doğrular).

---

## Çalıştırma (özet)

```powershell
# 1) Backend (ayrı terminal)
dotnet run --project SourceCode\backend\AracAnaliz.Api.csproj --urls http://localhost:5100

# 2) Frontend (ayrı terminal)
cd SourceCode\frontend
npm install   # yalnızca ilk seferde
npm run dev   # http://localhost:5173
```
