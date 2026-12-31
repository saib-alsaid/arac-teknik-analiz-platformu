/* ============================================================================
   IndexVeView.sql - YALNIZCA indeksleri ve view'ları uygular.

   ÖNEMLİ: Bu script veri eklemez, güncellemez, silmez; aktarım (BULK) ve
   CRUD bölümlerini İÇERMEZ. Amacı, hazır AracAnalizDB'ye TumKodlar.sql'deki
   Bölüm 4 (indeksler) ve Bölüm 6 (view'lar) tanımlarını uygulamaktır.
   İçerik TumKodlar.sql ile birebir aynıdır; önce yedek alınmalıdır.
   ============================================================================ */

USE AracAnalizDB;
GO

-- Performans indeksleri (JOIN ve tarih filtreleri için; aktarım SONRASI eklenir)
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

-- Görünümler / Views (3 adet)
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
