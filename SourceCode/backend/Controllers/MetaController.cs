using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;

namespace AracAnaliz.Api.Controllers;

// Ortak meta bilgileri: en son fiyat tarihi, toplamlar ve filtre listeleri.
// Tarih aralığı seçenekleri BUGÜNE göre değil, verideki EN SON tarihe göre üretilir.
[ApiController]
[Route("api/meta")]
public class MetaController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public MetaController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // GET /api/meta/ping -> API ve veritabanı ayakta mı kontrolü
    [HttpGet("ping")]
    public async Task<IActionResult> Ping()
    {
        using var conn = _baglanti.Ac();
        var cevap = await conn.ExecuteScalarAsync<int>("SELECT 1");
        return Ok(new { ok = cevap == 1 });
    }

    // GET /api/meta -> Toplamlar + en son fiyat tarihi + sentetik veri uyarısı
    [HttpGet]
    public async Task<IActionResult> Getir()
    {
        using var conn = _baglanti.Ac();
        var satir = await conn.QuerySingleAsync<MetaDto>(@"
            SELECT
                (SELECT COUNT(*) FROM dbo.Araclar)        AS ToplamArac,
                (SELECT COUNT(*) FROM dbo.Markalar)       AS ToplamMarka,
                (SELECT COUNT(*) FROM dbo.Modeller)       AS ToplamModel,
                (SELECT COUNT(*) FROM dbo.Motorlar)       AS ToplamMotor,
                (SELECT COUNT(*) FROM dbo.FiyatGecmisi)   AS FiyatKaydi,
                (SELECT MAX(Tarih) FROM dbo.FiyatGecmisi) AS EnSonFiyatTarihi,
                (SELECT COUNT(*) FROM dbo.AracBolgeleri)  AS BolgeBaglantisi,
                DB_NAME()                                  AS VeritabaniAdi");

        return Ok(new
        {
            satir.ToplamArac,
            satir.ToplamMarka,
            satir.ToplamModel,
            satir.ToplamMotor,
            satir.FiyatKaydi,
            satir.EnSonFiyatTarihi,
            satir.BolgeBaglantisi,
            // Hedef veritabanı adı sunucudan gelir (DB_NAME); arayüz bunu üstte gösterir.
            veritabaniAdi = satir.VeritabaniAdi,
            fiyatUyari = FiyatUyari.Metin,
            fiyatYilNotu = FiyatUyari.YilNotu,
            fiyatModelYilAraligi = new { baslangic = 1975, bitis = 2004 }
        });
    }

    // GET /api/meta/modeller?markaId=136 -> Markaya göre model listesi (marka yoksa tümü)
    [HttpGet("modeller")]
    public async Task<IActionResult> Modeller([FromQuery] int? markaId)
    {
        using var conn = _baglanti.Ac();
        var satirlar = await conn.QueryAsync<ModelDto>(@"
            SELECT ModelID, ModelAdi, MarkaID
            FROM dbo.Modeller
            WHERE (@markaId IS NULL OR MarkaID = @markaId)
            ORDER BY MarkaID, ModelAdi",
            new { markaId });

        return Ok(new { satirlar });
    }

    // GET /api/meta/filtreler -> Katalog ve analiz filtrelerinde kullanılacak listeler
    [HttpGet("filtreler")]
    public async Task<IActionResult> Filtreler()
    {
        using var conn = _baglanti.Ac();

        var markalar = await conn.QueryAsync<AdliDto>(
            "SELECT MarkaID AS Id, MarkaAdi AS Ad FROM dbo.Markalar ORDER BY MarkaAdi");
        var kasalar = await conn.QueryAsync<AdliDto>(
            "SELECT KasaTipiID AS Id, KasaTipiAdi AS Ad FROM dbo.KasaTipleri ORDER BY KasaTipiAdi");
        var cekisler = await conn.QueryAsync<AdliDto>(
            "SELECT CekisTipiID AS Id, CekisTipiAdi AS Ad FROM dbo.CekisTipleri ORDER BY CekisTipiAdi");
        var yakitlar = await conn.QueryAsync<AdliDto>(
            "SELECT YakitTipiID AS Id, YakitTipiAdi AS Ad FROM dbo.YakitTipleri ORDER BY YakitTipiAdi");
        var bolgeler = await conn.QueryAsync<AdliDto>(
            "SELECT BolgeID AS Id, BolgeAdi AS Ad FROM dbo.Bolgeler ORDER BY BolgeID");
        var yilAralik = await conn.QuerySingleAsync<YilAralikDto>(
            "SELECT MIN(Yil) AS MinYil, MAX(Yil) AS MaxYil FROM dbo.Araclar");

        return Ok(new
        {
            markalar,
            kasalar,
            cekisler,
            yakitlar,
            bolgeler,
            yilAralik
        });
    }
}

// Veritabanı satırlarıyla eşleşen basit taşıma sınıfları (DTO)
public class MetaDto
{
    public int ToplamArac { get; init; }
    public int ToplamMarka { get; init; }
    public int ToplamModel { get; init; }
    public int ToplamMotor { get; init; }
    public int FiyatKaydi { get; init; }
    public DateTime? EnSonFiyatTarihi { get; init; }
    public int BolgeBaglantisi { get; init; }
    public string VeritabaniAdi { get; init; } = "";
}

public class AdliDto
{
    public int Id { get; init; }
    public string Ad { get; init; } = "";
}

public class ModelDto
{
    public int ModelID { get; init; }
    public string ModelAdi { get; init; } = "";
    public int MarkaID { get; init; }
}

public class YilAralikDto
{
    public int? MinYil { get; init; }
    public int? MaxYil { get; init; }
}
