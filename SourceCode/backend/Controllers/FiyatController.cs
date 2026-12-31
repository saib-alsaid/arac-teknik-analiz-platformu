using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;

namespace AracAnaliz.Api.Controllers;

// Fiyat Analizi sayfası verileri.
// UYARI: FiyatGecmisi sentetik demo verisidir (araç kimliğinden formülle türetilir).
// Bu endpointler gerçek piyasa sonucu üretmez; her cevapta uyarı metni döner.
[ApiController]
[Route("api/fiyat")]
public class FiyatController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public FiyatController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // GET /api/fiyat/son-donem -> En son tarihteki özet (kayıt sayısı, ortalama, min/maks)
    [HttpGet("son-donem")]
    public async Task<IActionResult> SonDonem()
    {
        using var conn = _baglanti.Ac();
        var satir = await conn.QuerySingleAsync<SonDonemDto>(@"
            SELECT MAX(Tarih) AS Tarih,
                   COUNT(*) AS KayitSayisi,
                   COUNT(DISTINCT YmmID) AS FarkliAracSayisi,
                   AVG(TahminiFiyat) AS OrtalamaFiyat,
                   MIN(TahminiFiyat) AS EnDusukFiyat,
                   MAX(TahminiFiyat) AS EnYuksekFiyat
            FROM dbo.FiyatGecmisi
            WHERE Tarih = (SELECT MAX(Tarih) FROM dbo.FiyatGecmisi)");

        return Ok(new
        {
            satir.Tarih,
            satir.KayitSayisi,
            satir.FarkliAracSayisi,
            satir.OrtalamaFiyat,
            satir.EnDusukFiyat,
            satir.EnYuksekFiyat,
            fiyatUyari = FiyatUyari.Metin,
            fiyatYilNotu = FiyatUyari.YilNotu
        });
    }

    // GET /api/fiyat/karsilastir?markaAId=1&markaBId=2&baslangic=&bitis=
    // İki markanın dönem bazında ortalama fiyat serileri (CASE WHEN ile tek sorguda).
    [HttpGet("karsilastir")]
    public async Task<IActionResult> Karsilastir(
        [FromQuery] int? markaAId, [FromQuery] int? markaBId,
        [FromQuery] DateTime? baslangic, [FromQuery] DateTime? bitis)
    {
        if (markaAId is null || markaBId is null)
            return BadRequest(new { mesaj = "Karşılaştırma için iki marka seçilmelidir (markaAId ve markaBId)." });
        if (markaAId == markaBId)
            return BadRequest(new { mesaj = "Karşılaştırılacak iki marka birbirinden farklı olmalıdır." });

        using var conn = _baglanti.Ac();

        // Marka adlarını cevap başlığında göstermek için ayrıca çekiyoruz
        var markalar = await conn.QueryAsync<MarkaAdDto>(
            "SELECT MarkaID, MarkaAdi FROM dbo.Markalar WHERE MarkaID IN (@a, @b)",
            new { a = markaAId, b = markaBId });
        var markaA = markalar.FirstOrDefault(m => m.MarkaID == markaAId);
        var markaB = markalar.FirstOrDefault(m => m.MarkaID == markaBId);
        if (markaA is null || markaB is null)
            return BadRequest(new { mesaj = "Seçilen markalardan biri bulunamadı." });

        var satirlar = await conn.QueryAsync<KarsilastirmaDto>(@"
            SELECT fg.Tarih,
                   AVG(CASE WHEN mo.MarkaID = @a THEN fg.TahminiFiyat END) AS MarkaAOrtalama,
                   AVG(CASE WHEN mo.MarkaID = @b THEN fg.TahminiFiyat END) AS MarkaBOrtalama,
                   COUNT(*) AS KayitSayisi
            FROM dbo.FiyatGecmisi fg
            JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
            JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
            WHERE mo.MarkaID IN (@a, @b)
              AND (@baslangic IS NULL OR fg.Tarih >= @baslangic)
              AND (@bitis IS NULL OR fg.Tarih <= @bitis)
            GROUP BY fg.Tarih
            ORDER BY fg.Tarih",
            new { a = markaAId, b = markaBId, baslangic, bitis });

        // Seçili aralıkta her markanın kaç fiyat kaydı var? (yoksa arayüz bunu açıkça söyler)
        var sayilar = await conn.QueryAsync<MarkaKayitSayiDto>(
            @"SELECT mo.MarkaID, COUNT(*) AS KayitSayisi
              FROM dbo.FiyatGecmisi fg
              JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
              JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
              WHERE mo.MarkaID IN (@a, @b)
                AND (@baslangic IS NULL OR fg.Tarih >= @baslangic)
                AND (@bitis IS NULL OR fg.Tarih <= @bitis)
              GROUP BY mo.MarkaID",
            new { a = markaAId, b = markaBId, baslangic, bitis });
        int KayitSayisiBul(int id) => sayilar.FirstOrDefault(s => s.MarkaID == id)?.KayitSayisi ?? 0;

        return Ok(new
        {
            markaA = markaA.MarkaAdi,
            markaB = markaB.MarkaAdi,
            markaAKayitSayisi = KayitSayisiBul(markaAId.Value),
            markaBKayitSayisi = KayitSayisiBul(markaBId.Value),
            fiyatUyari = FiyatUyari.Metin,
            fiyatYilNotu = FiyatUyari.YilNotu,
            satirlar
        });
    }

    // GET /api/fiyat/degisim?baslangic=&bitis=
    // İki dönem arası marka ortalama fiyat değişimi (%). Tarih verilmezse
    // verideki ilk ve son dönem kullanılır (bugünün tarihi kullanılmaz).
    [HttpGet("degisim")]
    public async Task<IActionResult> Degisim([FromQuery] DateTime? baslangic, [FromQuery] DateTime? bitis)
    {
        using var conn = _baglanti.Ac();

        var aralik = await conn.QuerySingleAsync<TarihAralikDto>(
            "SELECT MIN(Tarih) AS Baslangic, MAX(Tarih) AS Bitis FROM dbo.FiyatGecmisi");
        var bas = baslangic ?? aralik.Baslangic;
        var bit = bitis ?? aralik.Bitis;
        if (bas == bit)
            return BadRequest(new { mesaj = "Değişim için iki farklı dönem seçilmelidir." });

        var satirlar = await conn.QueryAsync<DegisimDto>(@"
            SELECT m.MarkaAdi,
                   AVG(CASE WHEN fg.Tarih = @bas THEN fg.TahminiFiyat END) AS BaslangicOrtalama,
                   AVG(CASE WHEN fg.Tarih = @bit THEN fg.TahminiFiyat END) AS BitisOrtalama,
                   CAST((AVG(CASE WHEN fg.Tarih = @bit THEN fg.TahminiFiyat END)
                        - AVG(CASE WHEN fg.Tarih = @bas THEN fg.TahminiFiyat END)) * 100.0
                        / NULLIF(AVG(CASE WHEN fg.Tarih = @bas THEN fg.TahminiFiyat END), 0)
                        AS DECIMAL(6,2)) AS DegisimYuzde
            FROM dbo.FiyatGecmisi fg
            JOIN dbo.Araclar a   ON a.YmmID = fg.YmmID
            JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID
            JOIN dbo.Markalar m  ON m.MarkaID = mo.MarkaID
            WHERE fg.Tarih IN (@bas, @bit)
            GROUP BY m.MarkaAdi
            HAVING COUNT(DISTINCT fg.Tarih) >= 2
            ORDER BY DegisimYuzde DESC",
            new { bas, bit });

        return Ok(new
        {
            baslangic = bas,
            bitis = bit,
            fiyatUyari = FiyatUyari.Metin,
            fiyatYilNotu = FiyatUyari.YilNotu,
            satirlar
        });
    }

    // GET /api/fiyat/histogram?kova=5000&baslangic=&bitis=
    // Fiyat aralığı kovalarına göre kayıt sayısı (dağılım grafiği için).
    [HttpGet("histogram")]
    public async Task<IActionResult> Histogram(
        [FromQuery] DateTime? baslangic = null, [FromQuery] DateTime? bitis = null, [FromQuery] decimal kova = 5000)
    {
        if (kova < 100 || kova > 50000)
            return BadRequest(new { mesaj = "Kova değeri 100 ile 50000 arasında olmalıdır." });

        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<HistogramDto>(@"
            SELECT CAST(FLOOR(TahminiFiyat / @kova) * @kova AS DECIMAL(12,2)) AS KovaBaslangic,
                   COUNT(*) AS KayitSayisi
            FROM dbo.FiyatGecmisi
            WHERE (@baslangic IS NULL OR Tarih >= @baslangic)
              AND (@bitis IS NULL OR Tarih <= @bitis)
            GROUP BY CAST(FLOOR(TahminiFiyat / @kova) * @kova AS DECIMAL(12,2))
            ORDER BY KovaBaslangic",
            new { kova, baslangic, bitis });

        return Ok(new
        {
            kova,
            fiyatUyari = FiyatUyari.Metin,
            fiyatYilNotu = FiyatUyari.YilNotu,
            satirlar
        });
    }

    // GET /api/fiyat/yakit-istatistik -> Yakıt tipine göre fiyat özeti
    [HttpGet("yakit-istatistik")]
    public async Task<IActionResult> YakitIstatistik()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<GrupIstatistikDto>(@"
            SELECT yt.YakitTipiAdi AS GrupAdi,
                   COUNT(*) AS KayitSayisi,
                   COUNT(DISTINCT fg.YmmID) AS AracSayisi,
                   AVG(fg.TahminiFiyat) AS OrtalamaFiyat,
                   MIN(fg.TahminiFiyat) AS EnDusukFiyat,
                   MAX(fg.TahminiFiyat) AS EnYuksekFiyat
            FROM dbo.FiyatGecmisi fg
            JOIN dbo.Araclar a     ON a.YmmID = fg.YmmID
            JOIN dbo.Motorlar mt   ON mt.MotorID = a.MotorID
            JOIN dbo.YakitTipleri yt ON yt.YakitTipiID = mt.YakitTipiID
            GROUP BY yt.YakitTipiAdi
            ORDER BY OrtalamaFiyat DESC");

        return Ok(new { fiyatUyari = FiyatUyari.Metin, fiyatYilNotu = FiyatUyari.YilNotu, satirlar });
    }

    // GET /api/fiyat/cekis-istatistik -> Çekiş tipine göre fiyat özeti
    [HttpGet("cekis-istatistik")]
    public async Task<IActionResult> CekisIstatistik()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<GrupIstatistikDto>(@"
            SELECT ct.CekisTipiAdi AS GrupAdi,
                   COUNT(*) AS KayitSayisi,
                   COUNT(DISTINCT fg.YmmID) AS AracSayisi,
                   AVG(fg.TahminiFiyat) AS OrtalamaFiyat,
                   MIN(fg.TahminiFiyat) AS EnDusukFiyat,
                   MAX(fg.TahminiFiyat) AS EnYuksekFiyat
            FROM dbo.FiyatGecmisi fg
            JOIN dbo.Araclar a       ON a.YmmID = fg.YmmID
            JOIN dbo.CekisTipleri ct ON ct.CekisTipiID = a.CekisTipiID
            GROUP BY ct.CekisTipiAdi
            ORDER BY OrtalamaFiyat DESC");

        return Ok(new { fiyatUyari = FiyatUyari.Metin, fiyatYilNotu = FiyatUyari.YilNotu, satirlar });
    }
}

public class SonDonemDto
{
    public DateTime? Tarih { get; init; }
    public int KayitSayisi { get; init; }
    public int FarkliAracSayisi { get; init; }
    public decimal? OrtalamaFiyat { get; init; }
    public decimal? EnDusukFiyat { get; init; }
    public decimal? EnYuksekFiyat { get; init; }
}

public class MarkaAdDto
{
    public int MarkaID { get; init; }
    public string MarkaAdi { get; init; } = "";
}

public class MarkaKayitSayiDto
{
    public int MarkaID { get; init; }
    public int KayitSayisi { get; init; }
}

public class KarsilastirmaDto
{
    public DateTime Tarih { get; init; }
    public decimal? MarkaAOrtalama { get; init; }
    public decimal? MarkaBOrtalama { get; init; }
    public int KayitSayisi { get; init; }
}

public class TarihAralikDto
{
    public DateTime? Baslangic { get; init; }
    public DateTime? Bitis { get; init; }
}

public class DegisimDto
{
    public string MarkaAdi { get; init; } = "";
    public decimal? BaslangicOrtalama { get; init; }
    public decimal? BitisOrtalama { get; init; }
    public decimal? DegisimYuzde { get; init; }
}

public class HistogramDto
{
    public decimal KovaBaslangic { get; init; }
    public int KayitSayisi { get; init; }
}

public class GrupIstatistikDto
{
    public string GrupAdi { get; init; } = "";
    public int KayitSayisi { get; init; }
    public int AracSayisi { get; init; }
    public decimal OrtalamaFiyat { get; init; }
    public decimal EnDusukFiyat { get; init; }
    public decimal EnYuksekFiyat { get; init; }
}
