using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;

namespace AracAnaliz.Api.Controllers;

// Ana Panel verileri: KPI kartları, fiyat trendi, çekiş donut'ı,
// ilk 10 marka, en son fiyat kayıtları ve bölge payı.
[ApiController]
[Route("api/panel")]
public class PanelController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public PanelController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // GET /api/panel/kpi -> 5'ten fazla KPI değeri (toplamlar + ortalama fiyat)
    [HttpGet("kpi")]
    public async Task<IActionResult> Kpi()
    {
        using var conn = _baglanti.Ac();
        var kpi = await conn.QuerySingleAsync<KpiDto>(@"
            SELECT
                (SELECT COUNT(*) FROM dbo.Araclar)       AS ToplamArac,
                (SELECT COUNT(*) FROM dbo.Markalar)      AS ToplamMarka,
                (SELECT COUNT(*) FROM dbo.Modeller)      AS ToplamModel,
                (SELECT COUNT(*) FROM dbo.Motorlar)      AS ToplamMotor,
                (SELECT COUNT(*) FROM dbo.FiyatGecmisi)  AS FiyatKaydi,
                (SELECT COUNT(DISTINCT YmmID) FROM dbo.FiyatGecmisi) AS FiyatliAracSayisi,
                (SELECT AVG(TahminiFiyat) FROM dbo.FiyatGecmisi)     AS OrtalamaFiyat,
                (SELECT MAX(Tarih) FROM dbo.FiyatGecmisi)            AS EnSonFiyatTarihi");

        return Ok(new
        {
            kpi.ToplamArac,
            kpi.ToplamMarka,
            kpi.ToplamModel,
            kpi.ToplamMotor,
            kpi.FiyatKaydi,
            kpi.FiyatliAracSayisi,
            kpi.OrtalamaFiyat,
            kpi.EnSonFiyatTarihi,
            fiyatUyari = FiyatUyari.Metin,
            fiyatYilNotu = FiyatUyari.YilNotu
        });
    }

    // GET /api/panel/fiyat-trend?baslangic=2026-01-01
    // Dönem bazında ortalama/min/maks fiyat. Tarih verilmeden tüm dönemler gelir.
    [HttpGet("fiyat-trend")]
    public async Task<IActionResult> FiyatTrend([FromQuery] DateTime? baslangic)
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<TrendDto>(@"
            SELECT Tarih, COUNT(*) AS KayitSayisi,
                   AVG(TahminiFiyat) AS OrtalamaFiyat,
                   MIN(TahminiFiyat) AS EnDusukFiyat,
                   MAX(TahminiFiyat) AS EnYuksekFiyat
            FROM dbo.FiyatGecmisi
            WHERE (@baslangic IS NULL OR Tarih >= @baslangic)
            GROUP BY Tarih
            ORDER BY Tarih",
            new { baslangic });

        return Ok(new { fiyatUyari = FiyatUyari.Metin, fiyatYilNotu = FiyatUyari.YilNotu, satirlar });
    }

    // GET /api/panel/cekis-donut -> Çekiş tipine göre araç sayıları (donut grafik için)
    [HttpGet("cekis-donut")]
    public async Task<IActionResult> CekisDonut()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<AdSayiDto>(@"
            SELECT ct.CekisTipiAdi AS Ad, COUNT(*) AS Sayi
            FROM dbo.Araclar a
            JOIN dbo.CekisTipleri ct ON ct.CekisTipiID = a.CekisTipiID
            GROUP BY ct.CekisTipiAdi
            ORDER BY Sayi DESC");

        return Ok(new { satirlar });
    }

    // GET /api/panel/top-markalar?adet=10 -> En çok araca sahip markalar + toplam içindeki payı
    [HttpGet("top-markalar")]
    public async Task<IActionResult> TopMarkalar([FromQuery] int adet = 10)
    {
        if (adet < 1 || adet > 50)
            return BadRequest(new { mesaj = "Adet 1 ile 50 arasında olmalıdır." });

        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<TopMarkaDto>(@"
            SELECT TOP (@adet)
                   m.MarkaAdi,
                   COUNT(*) AS AracSayisi,
                   CAST(COUNT(*) * 100.0 / NULLIF((SELECT COUNT(*) FROM dbo.Araclar), 0) AS DECIMAL(5,2)) AS PayYuzdesi
            FROM dbo.Araclar a
            JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
            JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
            GROUP BY m.MarkaAdi
            ORDER BY AracSayisi DESC",
            new { adet });

        return Ok(new { satirlar });
    }

    // GET /api/panel/son-fiyatlar -> En son tarihteki en yüksek 10 fiyat kaydı
    [HttpGet("son-fiyatlar")]
    public async Task<IActionResult> SonFiyatlar()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<SonFiyatDto>(@"
            SELECT TOP (10)
                   a.GosterimAdi,
                   m.MarkaAdi,
                   fg.Tarih,
                   fg.TahminiFiyat
            FROM dbo.FiyatGecmisi fg
            JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
            JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
            JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
            WHERE fg.Tarih = (SELECT MAX(Tarih) FROM dbo.FiyatGecmisi)
            ORDER BY fg.TahminiFiyat DESC");

        return Ok(new { fiyatUyari = FiyatUyari.Metin, fiyatYilNotu = FiyatUyari.YilNotu, satirlar });
    }

    // GET /api/panel/bolge-payi -> Bölge bağlantılarının toplam içindeki payı (%)
    [HttpGet("bolge-payi")]
    public async Task<IActionResult> BolgePayi()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<AdSayiYuzdeDto>(@"
            SELECT b.BolgeAdi AS Ad,
                   COUNT(ab.YmmID) AS Sayi,
                   CAST(COUNT(ab.YmmID) * 100.0 / NULLIF((SELECT COUNT(*) FROM dbo.AracBolgeleri), 0) AS DECIMAL(5,2)) AS Yuzde
            FROM dbo.Bolgeler b
            LEFT JOIN dbo.AracBolgeleri ab ON ab.BolgeID = b.BolgeID
            GROUP BY b.BolgeAdi
            ORDER BY Sayi DESC");

        return Ok(new { satirlar });
    }
}

public class KpiDto
{
    public int ToplamArac { get; init; }
    public int ToplamMarka { get; init; }
    public int ToplamModel { get; init; }
    public int ToplamMotor { get; init; }
    public int FiyatKaydi { get; init; }
    public int FiyatliAracSayisi { get; init; }
    public decimal? OrtalamaFiyat { get; init; }
    public DateTime? EnSonFiyatTarihi { get; init; }
}

public class TrendDto
{
    public DateTime Tarih { get; init; }
    public int KayitSayisi { get; init; }
    public decimal OrtalamaFiyat { get; init; }
    public decimal EnDusukFiyat { get; init; }
    public decimal EnYuksekFiyat { get; init; }
}

public class AdSayiDto
{
    public string Ad { get; init; } = "";
    public int Sayi { get; init; }
}

public class AdSayiYuzdeDto
{
    public string Ad { get; init; } = "";
    public int Sayi { get; init; }
    public decimal Yuzde { get; init; }
}

public class TopMarkaDto
{
    public string MarkaAdi { get; init; } = "";
    public int AracSayisi { get; init; }
    public decimal PayYuzdesi { get; init; }
}

public class SonFiyatDto
{
    public string GosterimAdi { get; init; } = "";
    public string MarkaAdi { get; init; } = "";
    public DateTime Tarih { get; init; }
    public decimal TahminiFiyat { get; init; }
}
