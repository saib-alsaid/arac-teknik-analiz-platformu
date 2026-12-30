using AracAnaliz.Api.Data;
using Dapper;
using Microsoft.AspNetCore.Mvc;

namespace AracAnaliz.Api.Controllers;

// Markalar ve Bölgeler sayfası verileri.
[ApiController]
[Route("api")]
public class MarkaBolgeController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public MarkaBolgeController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // GET /api/markalar-ozet -> Marka bazlı özet KPI'lar (vw_MarkaOzetKPI üzerinden)
    [HttpGet("markalar-ozet")]
    public async Task<IActionResult> MarkalarOzet()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<MarkaOzetDto>(@"
            SELECT MarkaID, MarkaAdi, ModelSayisi, AracSayisi,
                   EnEskiYil, EnYeniYil, OrtalamaMotorCC
            FROM dbo.vw_MarkaOzetKPI
            ORDER BY AracSayisi DESC");

        return Ok(new { satirlar });
    }

    // GET /api/bolgeler -> Bölge başına bağlantı sayısı ve payı
    [HttpGet("bolgeler")]
    public async Task<IActionResult> Bolgeler()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<BolgeDto>(@"
            SELECT b.BolgeID, b.BolgeAdi, COUNT(ab.YmmID) AS BaglantiSayisi
            FROM dbo.Bolgeler b
            LEFT JOIN dbo.AracBolgeleri ab ON ab.BolgeID = b.BolgeID
            GROUP BY b.BolgeID, b.BolgeAdi
            ORDER BY BaglantiSayisi DESC");

        return Ok(new { satirlar });
    }

    // GET /api/analiz/kasa-cekis -> Kasa tipi x çekiş tipi matrisi (heatmap için düz liste)
    [HttpGet("analiz/kasa-cekis")]
    public async Task<IActionResult> KasaCekisMatrisi()
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<KasaCekisDto>(@"
            SELECT kt.KasaTipiAdi, ct.CekisTipiAdi, COUNT(*) AS Sayi
            FROM dbo.Araclar a
            JOIN dbo.KasaTipleri kt   ON kt.KasaTipiID = a.KasaTipiID
            JOIN dbo.CekisTipleri ct  ON ct.CekisTipiID = a.CekisTipiID
            GROUP BY kt.KasaTipiAdi, ct.CekisTipiAdi
            ORDER BY Sayi DESC");

        return Ok(new { satirlar });
    }
}

public class MarkaOzetDto
{
    public int MarkaID { get; init; }
    public string MarkaAdi { get; init; } = "";
    public int ModelSayisi { get; init; }
    public int AracSayisi { get; init; }
    public short? EnEskiYil { get; init; }
    public short? EnYeniYil { get; init; }
    public double? OrtalamaMotorCC { get; init; }
}

public class BolgeDto
{
    public int BolgeID { get; init; }
    public string BolgeAdi { get; init; } = "";
    public int BaglantiSayisi { get; init; }
}

public class KasaCekisDto
{
    public string KasaTipiAdi { get; init; } = "";
    public string CekisTipiAdi { get; init; } = "";
    public int Sayi { get; init; }
}
