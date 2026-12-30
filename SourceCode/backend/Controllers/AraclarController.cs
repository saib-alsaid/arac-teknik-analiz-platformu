using System.Data;
using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;

namespace AracAnaliz.Api.Controllers;

// Araç Kataloğu: sunucu tarafı sayfalama + filtreler + araç detayı.
// Tüm kullanıcı girdileri Dapper parametresi olarak gider; SQL metnine değer gömülmez.
[ApiController]
[Route("api/araclar")]
public class AraclarController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public AraclarController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // GET /api/araclar?arama=&markaId=&modelId=&kasaTipiId=&cekisTipiId=
    //                    &yakitTipiId=&bolgeId=&yilMin=&yilMax=&sayfa=1&sayfaBoyut=20
    [HttpGet]
    public async Task<IActionResult> Listele(
        [FromQuery] string? arama,
        [FromQuery] int? markaId,
        [FromQuery] int? modelId,
        [FromQuery] int? kasaTipiId,
        [FromQuery] int? cekisTipiId,
        [FromQuery] int? yakitTipiId,
        [FromQuery] int? bolgeId,
        [FromQuery] int? yilMin,
        [FromQuery] int? yilMax,
        [FromQuery] int sayfa = 1,
        [FromQuery] int sayfaBoyut = 20)
    {
        // Girdi doğrulama (Türkçe mesajlarla)
        if (sayfa < 1)
            return BadRequest(new { mesaj = "Sayfa numarası 1 veya daha büyük olmalıdır." });
        if (sayfaBoyut < 1 || sayfaBoyut > 100)
            return BadRequest(new { mesaj = "Sayfa boyutu 1 ile 100 arasında olmalıdır." });
        if (yilMin is not null && yilMax is not null && yilMin > yilMax)
            return BadRequest(new { mesaj = "Başlangıç yılı bitiş yılından büyük olamaz." });

        // LIKE aramasında %, _ ve [ karakterleri özel anlam taşır; kaçışla etkisizleştirilir.
        // Değer yine de parametre olarak gider (SQL enjeksiyonuna kapalıdır).
        string? aramaTemiz = string.IsNullOrWhiteSpace(arama)
            ? null
            : arama.Trim().Replace("[", "[[]").Replace("%", "[%]").Replace("_", "[_]");

        // Hız iyileştirmesi (Phase 4'te ölçüldü): eskiden COUNT ve liste sorgularının
        // ikisi de tüm boyut tablolarını birleştiriyordu. Artık önce yalnızca sayfadaki
        // araçların YmmID'leri bulunur (filtrelerin istediği JOIN'lerle), adlar sonra eklenir.
        // Böylece boyut tabloları yalnızca sayfadaki 20-100 satır için aranır.
        const string disJoinlar = @"
            JOIN dbo.Araclar a                ON a.YmmID = sayfa.YmmID
            JOIN dbo.Modeller mo                ON mo.ModelID = a.ModelID
            JOIN dbo.Markalar m                 ON m.MarkaID = mo.MarkaID
            LEFT JOIN dbo.AltModeller am        ON am.AltModelID = a.AltModelID
            LEFT JOIN dbo.DonanimPaketleri dp   ON dp.DonanimID = a.DonanimID
            LEFT JOIN dbo.KasaTipleri kt        ON kt.KasaTipiID = a.KasaTipiID
            LEFT JOIN dbo.CekisTipleri ct       ON ct.CekisTipiID = a.CekisTipiID
            LEFT JOIN dbo.Motorlar mt           ON mt.MotorID = a.MotorID
            LEFT JOIN dbo.YakitTipleri yt       ON yt.YakitTipiID = mt.YakitTipiID";

        // Filtre koşulları: yalnızca sabit metin parçaları eklenir, değerler parametredir.
        var kosullar = new List<string>();
        if (aramaTemiz is not null)
            kosullar.Add("a.GosterimAdi LIKE N'%' + @arama + N'%' ESCAPE '\\'");
        if (markaId is not null) kosullar.Add("m.MarkaID = @markaId");
        if (modelId is not null) kosullar.Add("mo.ModelID = @modelId");
        if (kasaTipiId is not null) kosullar.Add("kt.KasaTipiID = @kasaTipiId");
        if (cekisTipiId is not null) kosullar.Add("ct.CekisTipiID = @cekisTipiId");
        if (yakitTipiId is not null) kosullar.Add("yt.YakitTipiID = @yakitTipiId");
        if (bolgeId is not null)
            kosullar.Add("EXISTS (SELECT 1 FROM dbo.AracBolgeleri ab WHERE ab.YmmID = a.YmmID AND ab.BolgeID = @bolgeId)");
        if (yilMin is not null) kosullar.Add("a.Yil >= @yilMin");
        if (yilMax is not null) kosullar.Add("a.Yil <= @yilMax");

        var where = kosullar.Count == 0 ? "" : " WHERE " + string.Join(" AND ", kosullar);
        var parametreler = new DynamicParameters();
        parametreler.Add("arama", aramaTemiz);
        parametreler.Add("markaId", markaId);
        parametreler.Add("modelId", modelId);
        parametreler.Add("kasaTipiId", kasaTipiId);
        parametreler.Add("cekisTipiId", cekisTipiId);
        parametreler.Add("yakitTipiId", yakitTipiId);
        parametreler.Add("bolgeId", bolgeId);
        parametreler.Add("yilMin", yilMin);
        parametreler.Add("yilMax", yilMax);

        // Filtre JOIN'leri: yalnızca gerçekten filtrelenen boyutlar birleştirilir.
        // (Arama ve yıl filtreleri Araclar'ın kendi kolonlarındadır; bölge EXISTS kullanır.)
        var filtreJoin = "";
        if (markaId is not null || modelId is not null)
            filtreJoin += " JOIN dbo.Modeller mo ON mo.ModelID = a.ModelID";
        if (markaId is not null)
            filtreJoin += " JOIN dbo.Markalar m ON m.MarkaID = mo.MarkaID";
        if (kasaTipiId is not null)
            filtreJoin += " JOIN dbo.KasaTipleri kt ON kt.KasaTipiID = a.KasaTipiID";
        if (cekisTipiId is not null)
            filtreJoin += " JOIN dbo.CekisTipleri ct ON ct.CekisTipiID = a.CekisTipiID";
        if (yakitTipiId is not null)
            filtreJoin += " JOIN dbo.Motorlar mt ON mt.MotorID = a.MotorID JOIN dbo.YakitTipleri yt ON yt.YakitTipiID = mt.YakitTipiID";

        using var conn = _baglanti.Ac();

        // Sayfadaki satırlar: önce sayfanın YmmID'leri (OFFSET/FETCH), sonra adlar dışarıda eklenir.
        // Toplam kayıt sayısı COUNT(*) OVER() ile AYNI taramada gelir (iki tarama yerine bir tarama);
        // LIKE '%..%' araması her durumda tabloyu taramak zorundadır, bu yüzden tek tarama en hızlısıdır.
        parametreler.Add("atlananKayit", (sayfa - 1) * sayfaBoyut);
        parametreler.Add("sayfaBoyut", sayfaBoyut);
        var satirlar = await conn.QueryAsync<AracDto>(@"
            SELECT a.YmmID, a.GosterimAdi, a.Yil, a.KapiSayisi,
                   m.MarkaAdi, mo.ModelAdi, am.AltModelAdi, dp.DonanimAdi,
                   kt.KasaTipiAdi, ct.CekisTipiAdi, yt.YakitTipiAdi,
                   mt.MotorHacmiCC, mt.MotorLitre, sayfa.ToplamKayit
            FROM (
                SELECT a.YmmID, COUNT(*) OVER() AS ToplamKayit FROM dbo.Araclar a
                " + filtreJoin + where + @"
                ORDER BY a.YmmID
                OFFSET @atlananKayit ROWS FETCH NEXT @sayfaBoyut ROWS ONLY
            ) sayfa
            " + disJoinlar + @"
            ORDER BY a.YmmID",
            parametreler, commandTimeout: 120);

        // Sayfa boşsa toplam bilinemez; ama 1. sayfa boşsa eşleşme hiç yok demektir (toplam 0).
        // Yalnız sayfa sonrasına taşılmışsa ayrıca sayılır (ikinci tarama yalnızca o durumda).
        var toplamKayit = satirlar.Any()
            ? satirlar.First().ToplamKayit
            : sayfa == 1
                ? 0
                : await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(*) FROM dbo.Araclar a" + filtreJoin + where, parametreler, commandTimeout: 120);

        var toplamSayfa = toplamKayit == 0 ? 0 : (int)Math.Ceiling(toplamKayit / (double)sayfaBoyut);
        return Ok(new
        {
            toplamKayit,
            sayfa,
            sayfaBoyut,
            toplamSayfa,
            satirlar
        });
    }

    // GET /api/araclar/{ymmId} -> Araç detayı + varsa fiyat geçmişi
    [HttpGet("{ymmId}")]
    public async Task<IActionResult> Detay(long ymmId)
    {
        using var conn = _baglanti.Ac();

        var arac = await conn.QuerySingleOrDefaultAsync<AracDto>(@"
            SELECT a.YmmID, a.GosterimAdi, a.Yil, a.KapiSayisi,
                   m.MarkaAdi, mo.ModelAdi, am.AltModelAdi, dp.DonanimAdi,
                   kt.KasaTipiAdi, ct.CekisTipiAdi, yt.YakitTipiAdi,
                   mt.MotorHacmiCC, mt.MotorLitre
            FROM dbo.Araclar a
            JOIN dbo.Modeller mo        ON mo.ModelID = a.ModelID
            JOIN dbo.Markalar m         ON m.MarkaID = mo.MarkaID
            LEFT JOIN dbo.AltModeller am        ON am.AltModelID = a.AltModelID
            LEFT JOIN dbo.DonanimPaketleri dp   ON dp.DonanimID = a.DonanimID
            LEFT JOIN dbo.KasaTipleri kt        ON kt.KasaTipiID = a.KasaTipiID
            LEFT JOIN dbo.CekisTipleri ct       ON ct.CekisTipiID = a.CekisTipiID
            LEFT JOIN dbo.Motorlar mt           ON mt.MotorID = a.MotorID
            LEFT JOIN dbo.YakitTipleri yt       ON yt.YakitTipiID = mt.YakitTipiID
            WHERE a.YmmID = @ymmId",
            new { ymmId });

        if (arac is null)
            return NotFound(new { mesaj = "Araç bulunamadı." });

        var fiyatlari = await conn.QueryAsync<FiyatKaydiDto>(@"
            SELECT FiyatID, Tarih, TahminiFiyat, Kaynak
            FROM dbo.FiyatGecmisi
            WHERE YmmID = @ymmId
            ORDER BY Tarih",
            new { ymmId });

        // Fiyat geçmişi varsa sentetik veri uyarısı da döner
        var fiyat = fiyatlari as IList<FiyatKaydiDto> ?? fiyatlari.ToList();
        return Ok(new
        {
            arac,
            fiyatlari = fiyat,
            fiyatUyari = fiyat.Count > 0 ? FiyatUyari.Metin : null,
            fiyatYilNotu = fiyat.Count > 0 ? FiyatUyari.YilNotu : null
        });
    }
}

public class AracDto
{
    // Yalnızca liste sorgusunda dolar (COUNT(*) OVER() değeri); detayda 0 kalır.
    public int ToplamKayit { get; init; }
    public long YmmID { get; init; }
    public string GosterimAdi { get; init; } = "";
    public int Yil { get; init; }
    public byte? KapiSayisi { get; init; }
    public string MarkaAdi { get; init; } = "";
    public string ModelAdi { get; init; } = "";
    public string? AltModelAdi { get; init; }
    public string? DonanimAdi { get; init; }
    public string? KasaTipiAdi { get; init; }
    public string? CekisTipiAdi { get; init; }
    public string? YakitTipiAdi { get; init; }
    public int? MotorHacmiCC { get; init; }
    public decimal? MotorLitre { get; init; }
}

public class FiyatKaydiDto
{
    public long FiyatID { get; init; }
    public DateTime Tarih { get; init; }
    public decimal TahminiFiyat { get; init; }
    public string Kaynak { get; init; } = "";
}
