/* ============================================================================
   PROJE: Araç Teknik Analiz ve Piyasa Platformu
   DOSYA: TumKodlar.sql
   VERİTABANI: SQL Server - AracAnalizDB
   İÇERİK:
     1. Veritabanı oluşturma (yoksa) + kaynak tablolar (CarDetails, tblMakes)
     2. 3NF tablo oluşturma (12 tablo) + kısıtlar
     3. Ham veriden aktarım ve temizleme (CarDetails, tblMakes -> 3NF)
     4. Performans indeksleri
     5. CRUD işlemleri (5 INSERT, 5 UPDATE, 5 DELETE)
     6. Görünümler / Views (3 adet)
     7. İleri düzey analiz ve raporlama sorguları (16 adet)
     8. Son kontrol: tablo satır sayıları

   ÇALIŞTIRMA SIRASI (boş sunucu):
     a) Bu dosya olduğu gibi çalıştırılır: veritabanı + tablolar oluşur.
        Kaynak tablolar boşsa aktarım bölümü (3) uyarı basar ve 0 satır aktarır, script hata vermez.
     b) Gerçek veri için önce Data/ altındaki CSV'ler Scripts/VeriYukle.sql ile
        kaynak tablolara yüklenir, sonra bu dosya TEKRAR çalıştırılır (idempotent / korumalı).
     c) Alternatif: AracAnalizDB.bak geri yüklenir (dosya büyük olduğu için repoda
        Database.bak.zip içinde sıkıştırılmış olarak paylaşılır).

   TEST NOTU: Bu dosya AracAnalizDB_Test üzerinde denenecekse dosyadaki tüm
   "AracAnalizDB" adları "AracAnalizDB_Test" olarak değiştirilir.

   PARAMETRELER: Tarihler dosyanın başında sabit yazılmaz. Bölüm 7'nin başında
   @TarihBaslangic / @TarihBitis değişkenleri tanımlanır ve sorgular bunları kullanır.
   Varsayılanlar gerçek verideki dönemlerdir: 2025-03-01 .. 2026-09-01.
   ============================================================================ */

-- ============================================================================
-- 1. VERİTABANI OLUŞTURMA (yoksa oluştur) + KAYNAK TABLOLAR
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM sys.databases WHERE name = N'AracAnalizDB')
    CREATE DATABASE AracAnalizDB;
GO

USE AracAnalizDB;
GO

-- Kaynak tablolar: şemalar gerçek veritabanındaki haliyle
IF OBJECT_ID(N'dbo.CarDetails', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CarDetails (
        MakeID               INT           NULL,
        ymm_id               NVARCHAR(100) NULL,
        Model                NVARCHAR(50)  NULL,
        Year                 SMALLINT      NULL,
        Trim                 NVARCHAR(100) NULL,
        Submodel             NVARCHAR(50)  NULL,
        Body                 NVARCHAR(50)  NULL,
        Cylinder_Type_Name   NVARCHAR(50)  NULL,
        Vehicle_Display_Name NVARCHAR(100) NULL,
        Drive_Type           NVARCHAR(50)  NULL,
        Engine               NVARCHAR(100) NULL,
        Engine_Block_Type    NVARCHAR(50)  NULL,
        Engine_CC            SMALLINT      NULL,
        Engine_CID           SMALLINT      NULL,
        Engine_Cylinders     TINYINT       NULL,
        Engine_Liter_Display MONEY         NULL,
        Fuel_Type_Name       NVARCHAR(50)  NULL,
        Aspiration           NVARCHAR(50)  NULL,
        KBB_MODEL            NVARCHAR(50)  NULL,
        NumDoors             TINYINT       NULL,
        Parts_Model          NVARCHAR(50)  NULL,
        Region               NVARCHAR(50)  NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.tblMakes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tblMakes (
        MakeID   INT           NOT NULL,
        MakeName NVARCHAR(50)  NOT NULL
    );
END;
GO

-- ============================================================================
-- 2. 3NF TABLO OLUŞTURMA (12 TABLO) + KISITLAR
--    Her CREATE, tablo yoksa koşulu ile sarıldı: dosya hem boş sunucuda hem de
--    .bak ile geri yüklenmiş veritabanında hatasız tekrar çalışır.
-- ============================================================================
IF OBJECT_ID(N'dbo.Markalar', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Markalar (
        MarkaID          INT           NOT NULL PRIMARY KEY,
        MarkaAdi         NVARCHAR(120) NOT NULL UNIQUE,
        OlusturmaTarihi  DATETIME2(0)  NOT NULL CONSTRAINT DF_Markalar_Olusturma DEFAULT SYSDATETIME(),
        GuncellemeTarihi DATETIME2(0)  NOT NULL CONSTRAINT DF_Markalar_Guncelleme DEFAULT SYSDATETIME()
    );
END;
GO

IF OBJECT_ID(N'dbo.Modeller', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Modeller (
        ModelID          INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        MarkaID          INT           NOT NULL REFERENCES dbo.Markalar(MarkaID),
        ModelAdi         NVARCHAR(150) NOT NULL,
        ParcaModelAdi    NVARCHAR(150) NULL,
        KbbModelAdi      NVARCHAR(150) NULL,
        OlusturmaTarihi  DATETIME2(0)  NOT NULL CONSTRAINT DF_Modeller_Olusturma DEFAULT SYSDATETIME(),
        GuncellemeTarihi DATETIME2(0)  NOT NULL CONSTRAINT DF_Modeller_Guncelleme DEFAULT SYSDATETIME(),
        CONSTRAINT UQ_Modeller_Marka_Adi UNIQUE (MarkaID, ModelAdi)
    );
END;
GO

IF OBJECT_ID(N'dbo.AltModeller', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AltModeller (
        AltModelID  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        AltModelAdi NVARCHAR(150) NOT NULL UNIQUE
    );
END;
GO

IF OBJECT_ID(N'dbo.DonanimPaketleri', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.DonanimPaketleri (
        DonanimID  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        DonanimAdi NVARCHAR(200) NOT NULL UNIQUE
    );
END;
GO

IF OBJECT_ID(N'dbo.KasaTipleri', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.KasaTipleri (
        KasaTipiID  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        KasaTipiAdi NVARCHAR(100) NOT NULL UNIQUE
    );
END;
GO

IF OBJECT_ID(N'dbo.CekisTipleri', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CekisTipleri (
        CekisTipiID  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        CekisTipiAdi NVARCHAR(50)  NOT NULL UNIQUE
    );
END;
GO

IF OBJECT_ID(N'dbo.YakitTipleri', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.YakitTipleri (
        YakitTipiID  INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        YakitTipiAdi NVARCHAR(50)  NOT NULL UNIQUE
    );
END;
GO

IF OBJECT_ID(N'dbo.Motorlar', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Motorlar (
        MotorID         INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        MotorImzasi     NVARCHAR(250) NOT NULL UNIQUE,
        YakitTipiID     INT NULL REFERENCES dbo.YakitTipleri(YakitTipiID),
        BlokTipi        NVARCHAR(20)  NULL,
        SilindirTipi    NVARCHAR(50)  NULL,
        BeslemeTipi     NVARCHAR(100) NULL,
        MotorHacmiCC    INT NULL CHECK (MotorHacmiCC IS NULL OR MotorHacmiCC > 0),
        MotorHacmiCID   INT NULL CHECK (MotorHacmiCID IS NULL OR MotorHacmiCID > 0),
        SilindirSayisi  TINYINT NULL CHECK (SilindirSayisi IS NULL OR SilindirSayisi BETWEEN 1 AND 16),
        MotorLitre      DECIMAL(4,2) NULL CHECK (MotorLitre IS NULL OR MotorLitre > 0),
        OlusturmaTarihi DATETIME2(0) NOT NULL CONSTRAINT DF_Motorlar_Olusturma DEFAULT SYSDATETIME()
    );
END;
GO

IF OBJECT_ID(N'dbo.Araclar', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Araclar (
        YmmID            BIGINT        NOT NULL PRIMARY KEY,
        ModelID          INT           NOT NULL REFERENCES dbo.Modeller(ModelID),
        AltModelID       INT           NULL REFERENCES dbo.AltModeller(AltModelID),
        DonanimID        INT           NULL REFERENCES dbo.DonanimPaketleri(DonanimID),
        KasaTipiID       INT           NULL REFERENCES dbo.KasaTipleri(KasaTipiID),
        CekisTipiID      INT           NULL REFERENCES dbo.CekisTipleri(CekisTipiID),
        MotorID          INT           NULL REFERENCES dbo.Motorlar(MotorID),
        Yil              SMALLINT      NOT NULL CHECK (Yil BETWEEN 1900 AND 2030),
        KapiSayisi       TINYINT       NULL CHECK (KapiSayisi IS NULL OR KapiSayisi BETWEEN 1 AND 8),
        GosterimAdi      NVARCHAR(250) NOT NULL,
        OlusturmaTarihi  DATETIME2(0)  NOT NULL CONSTRAINT DF_Araclar_Olusturma DEFAULT SYSDATETIME(),
        GuncellemeTarihi DATETIME2(0)  NOT NULL CONSTRAINT DF_Araclar_Guncelleme DEFAULT SYSDATETIME()
    );
END;
GO

IF OBJECT_ID(N'dbo.Bolgeler', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Bolgeler (
        BolgeID  INT           NOT NULL PRIMARY KEY,
        BolgeAdi NVARCHAR(100) NOT NULL UNIQUE
    );
END;
GO

IF OBJECT_ID(N'dbo.AracBolgeleri', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AracBolgeleri (
        YmmID   BIGINT NOT NULL REFERENCES dbo.Araclar(YmmID),
        BolgeID INT    NOT NULL REFERENCES dbo.Bolgeler(BolgeID),
        CONSTRAINT PK_AracBolgeleri PRIMARY KEY (YmmID, BolgeID)
    );
END;
GO

IF OBJECT_ID(N'dbo.FiyatGecmisi', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.FiyatGecmisi (
        FiyatID         BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        YmmID           BIGINT        NOT NULL REFERENCES dbo.Araclar(YmmID),
        Tarih           DATE          NOT NULL CONSTRAINT CK_FiyatGecmisi_Tarih CHECK (Tarih BETWEEN '2000-01-01' AND '2100-12-31'),
        TahminiFiyat    DECIMAL(12,2) NOT NULL CHECK (TahminiFiyat > 0),
        Kaynak          NVARCHAR(100) NOT NULL CONSTRAINT DF_FiyatGecmisi_Kaynak DEFAULT N'Analiz_Verisi',
        OlusturmaTarihi DATETIME2(0)  NOT NULL CONSTRAINT DF_FiyatGecmisi_Olusturma DEFAULT SYSDATETIME(),
        CONSTRAINT UQ_FiyatGecmisi_Arac_Tarih UNIQUE (YmmID, Tarih)
    );
END;
GO

-- Mevcut veritabanları için tarih kısıtı (yukarıdaki CREATE yalnız yeni kurulumda çalışır)
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints
               WHERE name = N'CK_FiyatGecmisi_Tarih'
                 AND parent_object_id = OBJECT_ID(N'dbo.FiyatGecmisi'))
    ALTER TABLE dbo.FiyatGecmisi
        ADD CONSTRAINT CK_FiyatGecmisi_Tarih
        CHECK (Tarih BETWEEN '2000-01-01' AND '2100-12-31');
GO

-- ============================================================================
-- 3. HAM VERİDEN AKTARIM VE TEMİZLEME (CarDetails, tblMakes -> 3NF)
--    Kurallar gerçek veriyle doğrulandı:
--    - ymm_id metin ama tamamı sayısal -> TRY_CAST ile BIGINT; sayıya çevrilemeyen atlanır.
--    - Yil 1900-2030 dışı satırlar Araclar'a ALINMAZ (5 satır: 1896-1899).
--      Boyut tabloları (özellikle Modeller) TÜM kaynaktan doldurulur; bu yüzden
--      yalnızca 1900 öncesi araçlarda geçen 1 model, araçsız model olarak kalır (7.785).
--    - NumDoors 1-8 arası değilse NULL (0 olan 1.252 satır dahil).
--    - Region "1|2" gibi çoklu değer taşır -> STRING_SPLIT ile AracBolgeleri'ne parçalanır.
--    - MotorImzasi = Engine|BlokTipi|SilindirTipi|CC|SilindirSayisi (CC yoksa boş segment).
--    - FiyatGecmisi üretilmiş veridir: seçim "Yil 1975-2004 içinde YmmID ile ilk 5.000 araç",
--      4 dönem (2025-03-01, 2025-09-01, 2026-03-01, 2026-09-01). Formül veriden çözüldü ve
--      20.000 satırın tamamında birebir doğrulandı:
--        fark  = (YmmID - 73890000) % 45000
--        Fiyat = 12000 + 0.92*fark + donemNo * 0.04 * fark   (donemNo 0..3)
--      Not: Özgün üretim kodu bu repoda yoktur; yalnız bu doğrulanmış formül yeniden yazıldı.
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.CarDetails)
    PRINT N'UYARI: CarDetails bos. Once Scripts/VeriYukle.sql ile Data/ CSVleri yuklenmelidir. Aktarim 0 satirla devam ediyor.';

-- 3.1 Bölgeler (sabit 3 satır, adlar gerçek veritabanındaki haliyle)
IF NOT EXISTS (SELECT 1 FROM dbo.Bolgeler WHERE BolgeID = 1)
    INSERT INTO dbo.Bolgeler (BolgeID, BolgeAdi) VALUES (1, N'Kuzey Amerika');
IF NOT EXISTS (SELECT 1 FROM dbo.Bolgeler WHERE BolgeID = 2)
    INSERT INTO dbo.Bolgeler (BolgeID, BolgeAdi) VALUES (2, N'Avrupa / Uluslararasi');
IF NOT EXISTS (SELECT 1 FROM dbo.Bolgeler WHERE BolgeID = 3)
    INSERT INTO dbo.Bolgeler (BolgeID, BolgeAdi) VALUES (3, N'Global / Ozel');

-- 3.2 Markalar: tblMakes -> Markalar (MakeID korunur)
INSERT INTO dbo.Markalar (MarkaID, MarkaAdi)
SELECT t.MakeID, t.MakeName
FROM dbo.tblMakes t
WHERE NOT EXISTS (SELECT 1 FROM dbo.Markalar m WHERE m.MarkaID = t.MakeID);

-- 3.3 Boyutlar: her biri DISTINCT metinden (NULL değerler atlanır)
INSERT INTO dbo.YakitTipleri (YakitTipiAdi)
SELECT DISTINCT c.Fuel_Type_Name FROM dbo.CarDetails c
WHERE c.Fuel_Type_Name IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.YakitTipleri y WHERE y.YakitTipiAdi = c.Fuel_Type_Name);

INSERT INTO dbo.KasaTipleri (KasaTipiAdi)
SELECT DISTINCT c.Body FROM dbo.CarDetails c
WHERE c.Body IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.KasaTipleri k WHERE k.KasaTipiAdi = c.Body);

INSERT INTO dbo.CekisTipleri (CekisTipiAdi)
SELECT DISTINCT c.Drive_Type FROM dbo.CarDetails c
WHERE c.Drive_Type IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.CekisTipleri ct WHERE ct.CekisTipiAdi = c.Drive_Type);

INSERT INTO dbo.DonanimPaketleri (DonanimAdi)
SELECT DISTINCT c.Trim FROM dbo.CarDetails c
WHERE c.Trim IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.DonanimPaketleri d WHERE d.DonanimAdi = c.Trim);

INSERT INTO dbo.AltModeller (AltModelAdi)
SELECT DISTINCT c.Submodel FROM dbo.CarDetails c
WHERE c.Submodel IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.AltModeller a WHERE a.AltModelAdi = c.Submodel);

-- 3.4 Motorlar: imza ile gruplanır.
--     Aynı imzaya sahip 2 kayıtta BeslemeTipi iki farklı değer alıyor ("N/A" ve "-");
--     gerçek tabloda "N/A" durduğu görüldü, bu yüzden MAX() ile tek değere indirilir.
INSERT INTO dbo.Motorlar (MotorImzasi, YakitTipiID, BlokTipi, SilindirTipi, BeslemeTipi,
                          MotorHacmiCC, MotorHacmiCID, SilindirSayisi, MotorLitre)
SELECT d.Imza, yt.YakitTipiID, d.BlokTipi, d.SilindirTipi, MAX(d.BeslemeTipi),
       d.MotorHacmiCC, d.MotorHacmiCID, d.SilindirSayisi, CAST(d.MotorLitre AS DECIMAL(4,2))
FROM (
    SELECT DISTINCT
        CONCAT(c.Engine, '|', ISNULL(c.Engine_Block_Type, ''), '|', ISNULL(c.Cylinder_Type_Name, ''), '|',
               ISNULL(CAST(c.Engine_CC AS NVARCHAR(20)), ''), '|', ISNULL(CAST(c.Engine_Cylinders AS NVARCHAR(20)), '')) AS Imza,
        c.Engine_Block_Type AS BlokTipi,
        c.Cylinder_Type_Name AS SilindirTipi,
        c.Aspiration AS BeslemeTipi,
        c.Engine_CC AS MotorHacmiCC,
        c.Engine_CID AS MotorHacmiCID,
        c.Engine_Cylinders AS SilindirSayisi,
        c.Engine_Liter_Display AS MotorLitre,
        c.Fuel_Type_Name AS YakitAdi
    FROM dbo.CarDetails c
    WHERE c.Engine IS NOT NULL
) d
LEFT JOIN dbo.YakitTipleri yt ON yt.YakitTipiAdi = d.YakitAdi
WHERE NOT EXISTS (SELECT 1 FROM dbo.Motorlar m WHERE m.MotorImzasi = d.Imza)
GROUP BY d.Imza, yt.YakitTipiID, d.BlokTipi, d.SilindirTipi,
         d.MotorHacmiCC, d.MotorHacmiCID, d.SilindirSayisi, d.MotorLitre;

-- 3.5 Modeller: TÜM kaynaktan (yıl filtresi yok, bkz. bölüm başı notu)
INSERT INTO dbo.Modeller (MarkaID, ModelAdi, ParcaModelAdi, KbbModelAdi)
SELECT DISTINCT c.MakeID, c.Model, c.Parts_Model, c.KBB_MODEL
FROM dbo.CarDetails c
WHERE c.MakeID IS NOT NULL AND c.Model IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Modeller mo WHERE mo.MarkaID = c.MakeID AND mo.ModelAdi = c.Model);

-- 3.6 Araclar: temizlenmiş merkez tablo (yıl filtresi burada uygulanır)
INSERT INTO dbo.Araclar (YmmID, ModelID, AltModelID, DonanimID, KasaTipiID, CekisTipiID, MotorID, Yil, KapiSayisi, GosterimAdi)
SELECT
    TRY_CAST(c.ymm_id AS BIGINT),
    mo.ModelID, am.AltModelID, dp.DonanimID, kt.KasaTipiID, ct.CekisTipiID, mt.MotorID,
    c.Year,
    CASE WHEN c.NumDoors BETWEEN 1 AND 8 THEN c.NumDoors ELSE NULL END,
    c.Vehicle_Display_Name
FROM dbo.CarDetails c
INNER JOIN dbo.Modeller mo ON mo.MarkaID = c.MakeID AND mo.ModelAdi = c.Model
LEFT JOIN dbo.AltModeller am        ON am.AltModelAdi = c.Submodel
LEFT JOIN dbo.DonanimPaketleri dp   ON dp.DonanimAdi = c.Trim
LEFT JOIN dbo.KasaTipleri kt        ON kt.KasaTipiAdi = c.Body
LEFT JOIN dbo.CekisTipleri ct       ON ct.CekisTipiAdi = c.Drive_Type
LEFT JOIN dbo.Motorlar mt           ON mt.MotorImzasi = CONCAT(c.Engine, '|', ISNULL(c.Engine_Block_Type, ''), '|',
                                     ISNULL(c.Cylinder_Type_Name, ''), '|', ISNULL(CAST(c.Engine_CC AS NVARCHAR(20)), ''),
                                     '|', ISNULL(CAST(c.Engine_Cylinders AS NVARCHAR(20)), ''))
WHERE c.Year BETWEEN 1900 AND 2030
  AND TRY_CAST(c.ymm_id AS BIGINT) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.Araclar a WHERE a.YmmID = TRY_CAST(c.ymm_id AS BIGINT));

-- 3.7 AracBolgeleri: Region metni parçalanarak çok-çok ilişkiye çevrilir
INSERT INTO dbo.AracBolgeleri (YmmID, BolgeID)
SELECT a.YmmID, CAST(parca.[value] AS INT)
FROM dbo.Araclar a
INNER JOIN dbo.CarDetails c ON TRY_CAST(c.ymm_id AS BIGINT) = a.YmmID
CROSS APPLY STRING_SPLIT(c.Region, '|') parca
INNER JOIN dbo.Bolgeler b ON b.BolgeID = TRY_CAST(parca.[value] AS INT)
WHERE NOT EXISTS (SELECT 1 FROM dbo.AracBolgeleri ab WHERE ab.YmmID = a.YmmID AND ab.BolgeID = CAST(parca.[value] AS INT));

-- 3.8 FiyatGecmisi üretimi (yalnızca tablo boşsa; üretilmiş/tahmini veridir)
IF NOT EXISTS (SELECT 1 FROM dbo.FiyatGecmisi)
BEGIN
    INSERT INTO dbo.FiyatGecmisi (YmmID, Tarih, TahminiFiyat, Kaynak)
    SELECT v.YmmID, d.Tarih,
           CAST(12000 + 0.92 * v.fark + d.donemNo * 0.04 * v.fark AS DECIMAL(12,2)),
           N'Turetilmis_Piyasa_Verisi'
    FROM (
        SELECT TOP (5000) YmmID, (YmmID - 73890000) % 45000 AS fark
        FROM dbo.Araclar
        WHERE Yil BETWEEN 1975 AND 2004
        ORDER BY YmmID
    ) v
    CROSS JOIN (VALUES (0, CAST('2025-03-01' AS DATE)), (1, CAST('2025-09-01' AS DATE)),
                       (2, CAST('2026-03-01' AS DATE)), (3, CAST('2026-09-01' AS DATE))) d(donemNo, Tarih);
END;
GO

-- ============================================================================
-- 4. PERFORMANS İNDEKSLERİ (JOIN ve tarih filtreleri için; aktarım SONRASI eklenir)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Modeller_MarkaID' AND object_id = OBJECT_ID(N'dbo.Modeller'))
    CREATE INDEX IX_Modeller_MarkaID ON dbo.Modeller(MarkaID);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Araclar_ModelID_Yil' AND object_id = OBJECT_ID(N'dbo.Araclar'))
    CREATE INDEX IX_Araclar_ModelID_Yil ON dbo.Araclar(ModelID, Yil);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Araclar_CekisTipiID' AND object_id = OBJECT_ID(N'dbo.Araclar'))
    CREATE INDEX IX_Araclar_CekisTipiID ON dbo.Araclar(CekisTipiID);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Araclar_KasaTipiID' AND object_id = OBJECT_ID(N'dbo.Araclar'))
    CREATE INDEX IX_Araclar_KasaTipiID ON dbo.Araclar(KasaTipiID);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AracBolgeleri_BolgeID' AND object_id = OBJECT_ID(N'dbo.AracBolgeleri'))
    CREATE INDEX IX_AracBolgeleri_BolgeID ON dbo.AracBolgeleri(BolgeID);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_FiyatGecmisi_Tarih_Fiyat' AND object_id = OBJECT_ID(N'dbo.FiyatGecmisi'))
    CREATE INDEX IX_FiyatGecmisi_Tarih_Fiyat ON dbo.FiyatGecmisi(Tarih, TahminiFiyat) INCLUDE (YmmID);
GO

-- ============================================================================
-- 5. CRUD İŞLEMLERİ (5 INSERT, 5 UPDATE, 5 DELETE) - TRANSACTION İLE GÜVENLİ
--    Test verisi sonunda DELETE'ler ile tamamen temizlenir; kalıcı etki yoktur.
--    @TestTarihi parametredir (dosya başına sabit tarih yazılmaz).
-- ============================================================================
DECLARE @TestTarihi DATE = '2026-11-01';

BEGIN TRAN;

-- --- 5.1 INSERT (5 Adet) ---
-- INSERT 1: Yeni bölge kaydı
IF NOT EXISTS (SELECT 1 FROM dbo.Bolgeler WHERE BolgeID = 99)
    INSERT INTO dbo.Bolgeler (BolgeID, BolgeAdi) VALUES (99, N'Test_Bolgesi');

-- INSERT 2: Yeni marka kaydı
IF NOT EXISTS (SELECT 1 FROM dbo.Markalar WHERE MarkaID = 99001)
    INSERT INTO dbo.Markalar (MarkaID, MarkaAdi) VALUES (99001, N'TestMarka_A');

-- INSERT 3: Yeni model kaydı
IF NOT EXISTS (SELECT 1 FROM dbo.Modeller WHERE MarkaID = 99001 AND ModelAdi = N'TestModel_X1')
    INSERT INTO dbo.Modeller (MarkaID, ModelAdi, ParcaModelAdi, KbbModelAdi)
    VALUES (99001, N'TestModel_X1', N'X1_Part', N'X1_KBB');

-- INSERT 4: Yeni araç kaydı
DECLARE @TestModelID INT = (SELECT ModelID FROM dbo.Modeller WHERE MarkaID = 99001 AND ModelAdi = N'TestModel_X1');
IF @TestModelID IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.Araclar WHERE YmmID = 999999001)
    INSERT INTO dbo.Araclar (YmmID, ModelID, Yil, KapiSayisi, GosterimAdi)
    VALUES (999999001, @TestModelID, 2025, 4, N'TestMarka_A TestModel_X1 2025');

-- INSERT 5: Yeni fiyat geçmişi kaydı
IF EXISTS (SELECT 1 FROM dbo.Araclar WHERE YmmID = 999999001)
   AND NOT EXISTS (SELECT 1 FROM dbo.FiyatGecmisi WHERE YmmID = 999999001 AND Tarih = @TestTarihi)
    INSERT INTO dbo.FiyatGecmisi (YmmID, Tarih, TahminiFiyat, Kaynak)
    VALUES (999999001, @TestTarihi, 42500.00, N'Manuel_Test_Giris');

-- --- 5.2 UPDATE (5 Adet) ---
-- UPDATE 1: Test fiyatını %5 güncelle
UPDATE dbo.FiyatGecmisi
SET TahminiFiyat = TahminiFiyat * 1.05
WHERE YmmID = 999999001 AND Tarih = @TestTarihi;

-- UPDATE 2: Test aracın kapı sayısı ve güncelleme tarihi
UPDATE dbo.Araclar
SET KapiSayisi = 5, GuncellemeTarihi = SYSDATETIME()
WHERE YmmID = 999999001;

-- UPDATE 3: Test modelin KBB adı
UPDATE dbo.Modeller
SET KbbModelAdi = N'X1_KBB_Updated', GuncellemeTarihi = SYSDATETIME()
WHERE MarkaID = 99001 AND ModelAdi = N'TestModel_X1';

-- UPDATE 4: Test markanın adı
UPDATE dbo.Markalar
SET MarkaAdi = N'TestMarka_A_Updated', GuncellemeTarihi = SYSDATETIME()
WHERE MarkaID = 99001;

-- UPDATE 5: Test bölgenin adı
UPDATE dbo.Bolgeler
SET BolgeAdi = N'Test_Bolgesi_Guncel'
WHERE BolgeID = 99;

-- --- 5.3 DELETE (5 Adet grup; FK sırasına uygun) ---
-- DELETE 1: Fiyat geçmişi kaydı
DELETE FROM dbo.FiyatGecmisi WHERE YmmID = 999999001;

-- DELETE 2: Araç-bölge ilişkisi (varsa)
DELETE FROM dbo.AracBolgeleri WHERE YmmID = 999999001;

-- DELETE 3: Araç kaydı
DELETE FROM dbo.Araclar WHERE YmmID = 999999001;

-- DELETE 4: Model kaydı
DELETE FROM dbo.Modeller WHERE MarkaID = 99001;

-- DELETE 5: Marka ve bölge test kayıtları
DELETE FROM dbo.Markalar WHERE MarkaID = 99001;
DELETE FROM dbo.Bolgeler WHERE BolgeID = 99;

COMMIT TRAN;
GO

-- ============================================================================
-- 6. GÖRÜNÜMLER / VIEWS (3 ADET)
-- ============================================================================
CREATE OR ALTER VIEW dbo.vw_AracDetaylari AS
SELECT
    a.YmmID,
    a.GosterimAdi,
    a.Yil,
    a.KapiSayisi,
    m.MarkaID,
    m.MarkaAdi,
    mo.ModelID,
    mo.ModelAdi,
    am.AltModelAdi,
    dp.DonanimAdi,
    kt.KasaTipiAdi,
    ct.CekisTipiAdi,
    yt.YakitTipiAdi,
    mo2.MotorHacmiCC,
    mo2.SilindirSayisi,
    mo2.MotorLitre,
    mo2.BeslemeTipi,
    a.GuncellemeTarihi
FROM dbo.Araclar a
INNER JOIN dbo.Modeller mo           ON mo.ModelID = a.ModelID
INNER JOIN dbo.Markalar m            ON m.MarkaID = mo.MarkaID
LEFT JOIN dbo.AltModeller am   ON am.AltModelID = a.AltModelID
LEFT JOIN dbo.DonanimPaketleri dp ON dp.DonanimID = a.DonanimID
LEFT JOIN dbo.KasaTipleri kt   ON kt.KasaTipiID = a.KasaTipiID
LEFT JOIN dbo.CekisTipleri ct  ON ct.CekisTipiID = a.CekisTipiID
LEFT JOIN dbo.Motorlar mo2     ON mo2.MotorID = a.MotorID
LEFT JOIN dbo.YakitTipleri yt  ON yt.YakitTipiID = mo2.YakitTipiID;
GO

CREATE OR ALTER VIEW dbo.vw_MarkaOzetKPI AS
SELECT
    m.MarkaID,
    m.MarkaAdi,
    COUNT(DISTINCT mo.ModelID) AS ModelSayisi,
    COUNT(DISTINCT a.YmmID)    AS AracSayisi,
    MIN(a.Yil)                 AS EnEskiYil,
    MAX(a.Yil)                 AS EnYeniYil,
    AVG(CAST(mo2.MotorHacmiCC AS FLOAT)) AS OrtalamaMotorCC
FROM dbo.Markalar m
LEFT JOIN dbo.Modeller mo  ON mo.MarkaID = m.MarkaID
LEFT JOIN dbo.Araclar a    ON a.ModelID = mo.ModelID
LEFT JOIN dbo.Motorlar mo2 ON mo2.MotorID = a.MotorID
GROUP BY m.MarkaID, m.MarkaAdi;
GO

CREATE OR ALTER VIEW dbo.vw_AylikFiyatTrend AS
SELECT
    fg.Tarih,
    m.MarkaAdi,
    COUNT(*)             AS DegerlendirilenAracSayisi,
    AVG(fg.TahminiFiyat) AS OrtalamaFiyat,
    MIN(fg.TahminiFiyat) AS EnDusukFiyat,
    MAX(fg.TahminiFiyat) AS EnYuksekFiyat
FROM dbo.FiyatGecmisi fg
INNER JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
INNER JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
GROUP BY fg.Tarih, m.MarkaAdi;
GO

-- ============================================================================
-- 7. İLERİ DÜZEY ANALİZ VE RAPORLAMA SORGULARI (16 ADET)
--    Her sorguda: numara, ad, amaç, teknik ve parametreler yorum satırında yazılıdır.
--    PARAMETRELER (varsayılanlar gerçek verideki dönemlerdir, değiştirilebilir):
-- ============================================================================
DECLARE @TarihBaslangic DATE = '2025-03-01';
DECLARE @TarihBitis     DATE = '2026-09-01';
DECLARE @EsikFiyat      DECIMAL(12,2) = 50000.00;
DECLARE @YilBaslangic   SMALLINT = 1990;
DECLARE @YilBitis       SMALLINT = 2010;

-- Sorgu 1: En fazla araca sahip ilk 10 marka
-- Amaç: Marka bazında araç sayısı en yüksek 10 markayı görmek.
-- Teknik: 3 tablo JOIN, GROUP BY, COUNT, ORDER BY
SELECT TOP (10)
    m.MarkaAdi,
    COUNT(a.YmmID) AS ToplamArac
FROM dbo.Araclar a
INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
INNER JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
GROUP BY m.MarkaAdi
ORDER BY ToplamArac DESC;

-- Sorgu 2: Genel ortalama fiyatın üzerindeki araç değerlemeleri
-- Amaç: Ortalama fiyatın üzerinde değerlenen kayıtları listelemek.
-- Teknik: Alt sorgu (skaler), AVG, JOIN
SELECT TOP (50)
    a.GosterimAdi,
    fg.Tarih,
    fg.TahminiFiyat
FROM dbo.FiyatGecmisi fg
INNER JOIN dbo.Araclar a ON a.YmmID = fg.YmmID
WHERE fg.TahminiFiyat > (SELECT AVG(TahminiFiyat) FROM dbo.FiyatGecmisi)
ORDER BY fg.TahminiFiyat DESC;

-- Sorgu 3: Hiç fiyat kaydı olmayan markalar
-- Amaç: Kataloğundaki araçların hiçbiri için fiyat geçmişi üretilmemiş markaları bulmak.
-- Teknik: Korelasyonlu alt sorgu (NOT EXISTS), INNER JOIN (3 tablo)
SELECT
    m.MarkaID,
    m.MarkaAdi
FROM dbo.Markalar m
WHERE NOT EXISTS (
    SELECT 1
    FROM dbo.Modeller mo
    INNER JOIN dbo.Araclar a   ON a.ModelID = mo.ModelID
    INNER JOIN dbo.FiyatGecmisi fg ON fg.YmmID = a.YmmID
    WHERE mo.MarkaID = m.MarkaID
)
ORDER BY m.MarkaAdi;

-- Sorgu 4: Motor hacmine göre araç sınıflandırması
-- Amaç: Motor hacim aralıklarına göre araç sayılarını görmek.
-- Teknik: CASE WHEN (1), LEFT JOIN, HAVING
SELECT
    CASE
        WHEN mo2.MotorHacmiCC IS NULL THEN N'Bilinmiyor'
        WHEN mo2.MotorHacmiCC < 1600  THEN N'Kucuk Hacim (<1.6L)'
        WHEN mo2.MotorHacmiCC <= 2500 THEN N'Orta Hacim (1.6L-2.5L)'
        ELSE N'Buyuk Hacim (>2.5L)'
    END AS MotorSinifi,
    COUNT(*) AS AracSayisi
FROM dbo.Araclar a
LEFT JOIN dbo.Motorlar mo2 ON mo2.MotorID = a.MotorID
GROUP BY
    CASE
        WHEN mo2.MotorHacmiCC IS NULL THEN N'Bilinmiyor'
        WHEN mo2.MotorHacmiCC < 1600  THEN N'Kucuk Hacim (<1.6L)'
        WHEN mo2.MotorHacmiCC <= 2500 THEN N'Orta Hacim (1.6L-2.5L)'
        ELSE N'Buyuk Hacim (>2.5L)'
    END
HAVING COUNT(*) > 100
ORDER BY AracSayisi DESC;

-- Sorgu 5: Belirtilen tarihte her markanın en pahalı aracı
-- Amaç: Tarih parametresine göre marka başına en yüksek fiyatı bulmak.
-- Teknik: Korelasyonlu alt sorgu, MAX, 4 tablo JOIN
-- Parametre: @TarihBitis
SELECT
    m.MarkaAdi,
    a.GosterimAdi,
    fg.TahminiFiyat,
    fg.Tarih
FROM dbo.FiyatGecmisi fg
INNER JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
INNER JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
WHERE fg.Tarih = @TarihBitis
  AND fg.TahminiFiyat = (
      SELECT MAX(fg2.TahminiFiyat)
      FROM dbo.FiyatGecmisi fg2
      INNER JOIN dbo.Araclar a2   ON a2.YmmID = fg2.YmmID
      INNER JOIN dbo.Modeller mo2 ON mo2.ModelID = a2.ModelID
      WHERE mo2.MarkaID = m.MarkaID
        AND fg2.Tarih = @TarihBitis
  )
ORDER BY fg.TahminiFiyat DESC;

-- Sorgu 6: İki dönem arası marka fiyat değişim oranı
-- Amaç: Başlangıç ve bitiş dönemleri arasında ortalama fiyatın yüzde kaç değiştiğini görmek.
-- Teknik: CASE WHEN (2), AVG, GROUP BY, HAVING
-- Parametreler: @TarihBaslangic, @TarihBitis
SELECT TOP (15)
    m.MarkaAdi,
    AVG(CASE WHEN fg.Tarih = @TarihBaslangic THEN fg.TahminiFiyat END) AS OrtFiyat_Baslangic,
    AVG(CASE WHEN fg.Tarih = @TarihBitis     THEN fg.TahminiFiyat END) AS OrtFiyat_Bitis,
    CAST(
        (AVG(CASE WHEN fg.Tarih = @TarihBitis     THEN fg.TahminiFiyat END)
         - AVG(CASE WHEN fg.Tarih = @TarihBaslangic THEN fg.TahminiFiyat END)) * 100.0
        / NULLIF(AVG(CASE WHEN fg.Tarih = @TarihBaslangic THEN fg.TahminiFiyat END), 0)
        AS DECIMAL(6,2)
    ) AS DegisimYuzdesi
FROM dbo.FiyatGecmisi fg
INNER JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
INNER JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
WHERE fg.Tarih IN (@TarihBaslangic, @TarihBitis)
GROUP BY m.MarkaAdi
HAVING COUNT(DISTINCT fg.Tarih) >= 2
ORDER BY DegisimYuzdesi DESC;

-- Sorgu 7: Bölgelere göre araç dağılımı ve yüzdelik pay
-- Amaç: Bölge bağlantılarının toplam içindeki payını yüzde olarak görmek.
-- Teknik: Çok-çok ilişki, skaler alt sorgu, LEFT JOIN
-- Not: Bir araç birden çok bölgede olabilir; pay, tüm bağlantılar üzerinden hesaplanır.
SELECT
    b.BolgeAdi,
    COUNT(ab.YmmID) AS AracSayisi,
    CAST(COUNT(ab.YmmID) * 100.0 / NULLIF((SELECT COUNT(*) FROM dbo.AracBolgeleri), 0) AS DECIMAL(5,2)) AS PayYuzdesi
FROM dbo.Bolgeler b
LEFT JOIN dbo.AracBolgeleri ab ON ab.BolgeID = b.BolgeID
GROUP BY b.BolgeAdi
ORDER BY AracSayisi DESC;

-- Sorgu 8: Belirtilen yıl aralığında fiyat kaydı olmayan araçlar
-- Amaç: Fiyat geçmişi üretilmemiş araçları yıllarına göre listelemek.
-- Teknik: LEFT JOIN, IS NULL, BETWEEN
-- Parametreler: @YilBaslangic, @YilBitis
SELECT TOP (50)
    a.YmmID,
    a.GosterimAdi,
    a.Yil
FROM dbo.Araclar a
LEFT JOIN dbo.FiyatGecmisi fg ON fg.YmmID = a.YmmID
WHERE fg.FiyatID IS NULL
  AND a.Yil BETWEEN @YilBaslangic AND @YilBitis
ORDER BY a.Yil DESC;

-- Sorgu 9: Popüler kasa tiplerinin yıl aralığı ve araç sayısı
-- Amaç: Belirli kasa ailelerinde kaç araç ve hangi yıl aralığı olduğunu görmek.
-- Teknik: LIKE, COUNT(DISTINCT), HAVING
SELECT
    kt.KasaTipiAdi,
    COUNT(DISTINCT a.YmmID) AS AracSayisi,
    MIN(a.Yil) AS IlkYil,
    MAX(a.Yil) AS SonYil
FROM dbo.KasaTipleri kt
INNER JOIN dbo.Araclar a ON a.KasaTipiID = kt.KasaTipiID
WHERE kt.KasaTipiAdi LIKE N'%Sedan%'
   OR kt.KasaTipiAdi LIKE N'%Coupe%'
   OR kt.KasaTipiAdi LIKE N'%Wagon%'
   OR kt.KasaTipiAdi LIKE N'%SUV%'
   OR kt.KasaTipiAdi LIKE N'%Sport Utility%'
GROUP BY kt.KasaTipiAdi
HAVING COUNT(DISTINCT a.YmmID) >= 500
ORDER BY AracSayisi DESC;

-- Sorgu 10: Çekiş tipine göre fiyat istatistikleri
-- Amaç: Çekiş tipi başına toplam ve ortalama değerleri karşılaştırmak.
-- Teknik: SUM, AVG, MIN, MAX, GROUP BY
SELECT
    ct.CekisTipiAdi,
    COUNT(fg.FiyatID)    AS DegerlendirmeSayisi,
    SUM(fg.TahminiFiyat) AS ToplamDeger,
    AVG(fg.TahminiFiyat) AS OrtalamaFiyat,
    MIN(fg.TahminiFiyat) AS EnDusukFiyat,
    MAX(fg.TahminiFiyat) AS EnYuksekFiyat
FROM dbo.FiyatGecmisi fg
INNER JOIN dbo.Araclar a       ON a.YmmID = fg.YmmID
INNER JOIN dbo.CekisTipleri ct ON ct.CekisTipiID = a.CekisTipiID
GROUP BY ct.CekisTipiAdi
ORDER BY OrtalamaFiyat DESC;

-- Sorgu 11: Eşiğin üzerinde fiyatlı aracı olan markalar
-- Amaç: Belirtilen tarihte fiyatı eşik değerin üzerinde araç barındıran markaları listelemek.
-- Teknik: IN (alt sorgu), SELECT DISTINCT, JOIN
-- Parametreler: @TarihBitis, @EsikFiyat
SELECT DISTINCT m.MarkaAdi
FROM dbo.Markalar m
INNER JOIN dbo.Modeller mo ON mo.MarkaID = m.MarkaID
INNER JOIN dbo.Araclar a   ON a.ModelID = mo.ModelID
WHERE a.YmmID IN (
    SELECT fg.YmmID
    FROM dbo.FiyatGecmisi fg
    WHERE fg.Tarih = @TarihBitis AND fg.TahminiFiyat > @EsikFiyat
)
ORDER BY m.MarkaAdi;

-- Sorgu 12: Belirli tarihte pahalı aracı bulunan markalar
-- Amaç: Markanın kendi araçlarında eşik üstü fiyat aramak (korelasyonlu EXISTS).
-- Teknik: Korelasyonlu alt sorgu (EXISTS), JOIN
-- Parametreler: @TarihBitis, @EsikFiyat
SELECT m.MarkaAdi
FROM dbo.Markalar m
WHERE EXISTS (
    SELECT 1
    FROM dbo.FiyatGecmisi fg
    INNER JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
    INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
    WHERE mo.MarkaID = m.MarkaID
      AND fg.Tarih = @TarihBitis
      AND fg.TahminiFiyat > @EsikFiyat
)
ORDER BY m.MarkaAdi;

-- Sorgu 13: Kasa tiplerinin genel sınıfı
-- Amaç: Her kasa tipini binek / hafif ticari / ağır vasıta sınıfına ayırmak.
-- Teknik: SELECT DISTINCT, CASE WHEN (3), LIKE
SELECT DISTINCT
    kt.KasaTipiAdi,
    CASE
        WHEN kt.KasaTipiAdi LIKE N'%Truck%' OR kt.KasaTipiAdi LIKE N'%Bus%' OR kt.KasaTipiAdi LIKE N'%Van%' THEN N'Agir Vasıta / Ticari'
        WHEN kt.KasaTipiAdi LIKE N'%Pickup%' THEN N'Hafif Ticari (Pickup)'
        WHEN kt.KasaTipiAdi LIKE N'%Sedan%' OR kt.KasaTipiAdi LIKE N'%Coupe%' OR kt.KasaTipiAdi LIKE N'%Hatchback%'
             OR kt.KasaTipiAdi LIKE N'%Wagon%' OR kt.KasaTipiAdi LIKE N'%Convertible%' THEN N'Binek'
        ELSE N'Diger'
    END AS GenelSinif
FROM dbo.KasaTipleri kt
ORDER BY kt.KasaTipiAdi;

-- Sorgu 14: Çok sayıda aracı olan markalar
-- Amaç: Araç sayısı belirli bir eşiği aşan markaları türetilmiş tablo ile bulmak.
-- Teknik: Türetilmiş tablo (FROM içinde alt sorgu), GROUP BY, HAVING
SELECT x.MarkaAdi, x.AracSayisi
FROM (
    SELECT m.MarkaAdi, COUNT(*) AS AracSayisi
    FROM dbo.Araclar a
    INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
    INNER JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
    GROUP BY m.MarkaAdi
    HAVING COUNT(*) >= 5000
) x
ORDER BY x.AracSayisi DESC;

-- Sorgu 15: Seçili markalarda yıl aralığındaki GT araçları
-- Amaç: Belirli markaların, belirli yıllarda üretilmiş GT gösterim adlı araçlarını listelemek.
-- Teknik: IN (sabit liste), BETWEEN, LIKE, 3 tablo JOIN
-- Parametreler: @YilBaslangic, @YilBitis
SELECT TOP (50)
    m.MarkaAdi, a.GosterimAdi, a.Yil
FROM dbo.Araclar a
INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
INNER JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
WHERE m.MarkaAdi IN (N'Ford', N'Chevrolet', N'Toyota', N'BMW')
  AND a.Yil BETWEEN @YilBaslangic AND @YilBitis
  AND a.GosterimAdi LIKE N'%GT%'
ORDER BY a.Yil DESC, a.GosterimAdi;

-- Sorgu 16: Marka başına en pahalı ilk 3 araç (belirtilen tarihte)
-- Amaç: Her markanın belirtilen dönemdeki en yüksek fiyatlı üç aracını görmek.
-- Teknik: ROW_NUMBER() pencere fonksiyonu, INNER JOIN (4 tablo), alt sorguda süzme
-- Parametre: @TarihBitis
SELECT
    MarkaAdi,
    GosterimAdi,
    TahminiFiyat,
    Tarih
FROM (
    SELECT
        m.MarkaAdi,
        a.GosterimAdi,
        fg.TahminiFiyat,
        fg.Tarih,
        ROW_NUMBER() OVER (PARTITION BY m.MarkaID ORDER BY fg.TahminiFiyat DESC) AS Sira
    FROM dbo.FiyatGecmisi fg
    INNER JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
    INNER JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
    INNER JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
    WHERE fg.Tarih = @TarihBitis
) s
WHERE s.Sira <= 3
ORDER BY s.MarkaAdi, s.TahminiFiyat DESC;
GO

-- ============================================================================
-- 8. SON KONTROL: TABLO SATIR SAYILARI
--    Beklenen değerler: Araclar 311437, AracBolgeleri 484819, FiyatGecmisi 20000.
-- ============================================================================
SELECT N'Kaynak_CarDetails' AS Tablo, COUNT(*) AS SatirSayisi FROM dbo.CarDetails
UNION ALL SELECT N'Kaynak_tblMakes', COUNT(*) FROM dbo.tblMakes
UNION ALL SELECT N'Markalar', COUNT(*) FROM dbo.Markalar
UNION ALL SELECT N'Modeller', COUNT(*) FROM dbo.Modeller
UNION ALL SELECT N'AltModeller', COUNT(*) FROM dbo.AltModeller
UNION ALL SELECT N'DonanimPaketleri', COUNT(*) FROM dbo.DonanimPaketleri
UNION ALL SELECT N'KasaTipleri', COUNT(*) FROM dbo.KasaTipleri
UNION ALL SELECT N'CekisTipleri', COUNT(*) FROM dbo.CekisTipleri
UNION ALL SELECT N'YakitTipleri', COUNT(*) FROM dbo.YakitTipleri
UNION ALL SELECT N'Motorlar', COUNT(*) FROM dbo.Motorlar
UNION ALL SELECT N'Araclar', COUNT(*) FROM dbo.Araclar
UNION ALL SELECT N'Bolgeler', COUNT(*) FROM dbo.Bolgeler
UNION ALL SELECT N'AracBolgeleri', COUNT(*) FROM dbo.AracBolgeleri
UNION ALL SELECT N'FiyatGecmisi', COUNT(*) FROM dbo.FiyatGecmisi;
GO
