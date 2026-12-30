namespace AracAnaliz.Api.Ortak;

// İş kuralları kayıt defteri. Her kural veritabanı kısıtıyla (veya DEFAULT ile)
// zorlanır; test sorgusu kuralı ihlal etmeye (veya varsayılanı göstermeye) çalışır
// ve her zaman transaction içinde koşulup ROLLBACK ile geri alınır.
public class KuralBilgi
{
    public int Id { get; init; }
    public string Ad { get; init; } = "";
    public string Aciklama { get; init; } = "";
    public string Kisit { get; init; } = "";
    // "engelle": ihlal denemesi SQL hatasıyla engellenmeli.
    // "varsayilan": değer verilmezse DEFAULT uygulanmalı (KanitSql ile doğrulanır).
    public string Tip { get; init; } = "engelle";
    public string TestSql { get; init; } = "";
    public string? KanitSql { get; init; }
}

public static class Kurallar
{
    public static readonly List<KuralBilgi> Liste = new()
    {
        new()
        {
            Id = 1, Ad = "Araç yılı 1900-2030 dışında olamaz",
            Aciklama = "1900 öncesinde üretilmiş araç katalogda yer almaz.",
            Kisit = "CHECK (Araclar.Yil BETWEEN 1900 AND 2030)",
            TestSql = "INSERT INTO dbo.Araclar (YmmID, ModelID, Yil, KapiSayisi, GosterimAdi) VALUES (900000001, (SELECT TOP (1) ModelID FROM dbo.Modeller), 1800, 4, N'Kural Testi')",
        },
        new()
        {
            Id = 2, Ad = "Kapı sayısı 1-8 arasında olmalıdır",
            Aciklama = "Otomobil kapı sayısı gerçekçi sınırlar içinde tutulur.",
            Kisit = "CHECK (Araclar.KapiSayisi BETWEEN 1 AND 8)",
            TestSql = "INSERT INTO dbo.Araclar (YmmID, ModelID, Yil, KapiSayisi, GosterimAdi) VALUES (900000002, (SELECT TOP (1) ModelID FROM dbo.Modeller), 2020, 99, N'Kural Testi')",
        },
        new()
        {
            Id = 3, Ad = "Fiyat negatif olamaz",
            Aciklama = "Tahmini fiyat her zaman pozitif olmalıdır.",
            Kisit = "CHECK (FiyatGecmisi.TahminiFiyat > 0)",
            TestSql = "INSERT INTO dbo.FiyatGecmisi (YmmID, Tarih, TahminiFiyat, Kaynak) VALUES ((SELECT TOP (1) YmmID FROM dbo.Araclar), CAST('2099-01-01' AS DATE), -100, N'KuralTest')",
        },
        new()
        {
            Id = 4, Ad = "Aynı marka adı iki kez kullanılamaz",
            Aciklama = "Marka listesinde yinelenen ad olamaz.",
            Kisit = "UNIQUE (Markalar.MarkaAdi)",
            TestSql = "INSERT INTO dbo.Markalar (MarkaID, MarkaAdi) VALUES (990099, (SELECT TOP (1) MarkaAdi FROM dbo.Markalar))",
        },
        new()
        {
            Id = 5, Ad = "Aynı markada aynı model adı iki kez olamaz",
            Aciklama = "Model adları marka içinde benzersizdir.",
            Kisit = "UNIQUE (Modeller.MarkaID, ModelAdi)",
            TestSql = "INSERT INTO dbo.Modeller (MarkaID, ModelAdi) SELECT MarkaID, ModelAdi FROM (SELECT TOP (1) MarkaID, ModelAdi FROM dbo.Modeller) x",
        },
        new()
        {
            Id = 6, Ad = "Aynı araca aynı tarih ikinci kez fiyat girilemez",
            Aciklama = "Bir aracın aynı dönem için tek fiyatı olur.",
            Kisit = "UNIQUE (FiyatGecmisi.YmmID, Tarih)",
            TestSql = "INSERT INTO dbo.FiyatGecmisi (YmmID, Tarih, TahminiFiyat, Kaynak) SELECT YmmID, Tarih, TahminiFiyat, Kaynak FROM (SELECT TOP (1) YmmID, Tarih, TahminiFiyat, Kaynak FROM dbo.FiyatGecmisi) x",
        },
        new()
        {
            Id = 7, Ad = "Aynı motor imzası iki kez girilemez",
            Aciklama = "Motor özellikleri imzasıyla tekilleştirilir.",
            Kisit = "UNIQUE (Motorlar.MotorImzasi)",
            TestSql = "INSERT INTO dbo.Motorlar (MotorImzasi) SELECT MotorImzasi FROM (SELECT TOP (1) MotorImzasi FROM dbo.Motorlar) x",
        },
        new()
        {
            Id = 8, Ad = "Araç, olmayan bir modele bağlanamaz",
            Aciklama = "Her aracın modeli Modeller tablosunda bulunmalıdır.",
            Kisit = "FOREIGN KEY (Araclar.ModelID -> Modeller.ModelID)",
            TestSql = "INSERT INTO dbo.Araclar (YmmID, ModelID, Yil, KapiSayisi, GosterimAdi) VALUES (900000008, 999999999, 2020, 4, N'Kural Testi')",
        },
        new()
        {
            Id = 9, Ad = "Fiyat kaydı, olmayan araca bağlanamaz",
            Aciklama = "Fiyat geçmişi yalnızca katalogdaki araçlar için tutulur.",
            Kisit = "FOREIGN KEY (FiyatGecmisi.YmmID -> Araclar.YmmID)",
            TestSql = "INSERT INTO dbo.FiyatGecmisi (YmmID, Tarih, TahminiFiyat, Kaynak) VALUES (999999999, CAST('2099-01-01' AS DATE), 1000, N'KuralTest')",
        },
        new()
        {
            Id = 10, Ad = "Araç-bölge çifti iki kez yazılamaz",
            Aciklama = "Çok-çok ilişki tablosunda aynı çift tekrarlanmaz (PK).",
            Kisit = "PRIMARY KEY (AracBolgeleri.YmmID, BolgeID)",
            TestSql = "INSERT INTO dbo.AracBolgeleri (YmmID, BolgeID) SELECT YmmID, BolgeID FROM (SELECT TOP (1) YmmID, BolgeID FROM dbo.AracBolgeleri) x",
        },
        new()
        {
            Id = 11, Ad = "Marka adı boş olamaz",
            Aciklama = "Zorunlu alan kontrolü (NOT NULL).",
            Kisit = "NOT NULL (Markalar.MarkaAdi)",
            TestSql = "INSERT INTO dbo.Markalar (MarkaID, MarkaAdi) VALUES (990098, NULL)",
        },
        new()
        {
            Id = 12, Ad = "Motor hacmi (CC) pozitif olmalıdır",
            Aciklama = "Sıfır veya negatif motor hacmi anlamsızdır.",
            Kisit = "CHECK (Motorlar.MotorHacmiCC > 0)",
            TestSql = "INSERT INTO dbo.Motorlar (MotorImzasi, MotorHacmiCC) VALUES (N'FAZ5 KURAL TEST MOTOR', 0)",
        },
        new()
        {
            Id = 13, Ad = "Fiyat kaynağı verilmezse varsayılanı uygulanır",
            Aciklama = "Kaynak sütunu DEFAULT 'Analiz_Verisi' değerine sahiptir.",
            Kisit = "DEFAULT (FiyatGecmisi.Kaynak)",
            Tip = "varsayilan",
            TestSql = "INSERT INTO dbo.FiyatGecmisi (YmmID, Tarih, TahminiFiyat) VALUES ((SELECT TOP (1) YmmID FROM dbo.Araclar), CAST('2099-02-02' AS DATE), 1234)",
            KanitSql = "SELECT Kaynak FROM dbo.FiyatGecmisi WHERE Tarih = CAST('2099-02-02' AS DATE) AND TahminiFiyat = 1234",
        },
    };
}
