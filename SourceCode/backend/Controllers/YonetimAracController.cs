using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace AracAnaliz.Api.Controllers;

// Veri Yönetimi: Araç ekleme/güncelleme/silme.
// Silme birden çok tabloyu etkilediği için transaction (işlem) kullanılır:
// önce fiyat ve bölge ilişkileri, en son aracın kendisi silinir.
[ApiController]
[Route("api/yonetim/araclar")]
public class YonetimAracController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public YonetimAracController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // POST /api/yonetim/araclar
    [HttpPost]
    public async Task<IActionResult> Ekle([FromBody] AracKayitDto govde)
    {
        var dogrulama = await Dogrula(govde);
        if (dogrulama is not null) return dogrulama;

        using var conn = _baglanti.Ac();
        try
        {
            await conn.ExecuteAsync(@"
                INSERT INTO dbo.Araclar
                    (YmmID, ModelID, AltModelID, DonanimID, KasaTipiID, CekisTipiID, MotorID, Yil, KapiSayisi, GosterimAdi)
                VALUES
                    (@YmmID, @ModelID, @AltModelID, @DonanimID, @KasaTipiID, @CekisTipiID, @MotorID, @Yil, @KapiSayisi, @GosterimAdi)",
                govde);
            return Ok(new { ymmID = govde.YmmID, mesaj = "Araç eklendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // PUT /api/yonetim/araclar/{ymmId}
    [HttpPut("{ymmId}")]
    public async Task<IActionResult> Guncelle(long ymmId, [FromBody] AracKayitDto govde)
    {
        govde.YmmID = ymmId;
        var dogrulama = await Dogrula(govde);
        if (dogrulama is not null) return dogrulama;

        using var conn = _baglanti.Ac();
        try
        {
            // COALESCE: gövdede null gelen ilişkili alanlar mevcut değerini korur
            // (yönetim formu motor/donanım gibi alanları göstermez; sessizce silinmemelidir).
            var etkilenen = await conn.ExecuteAsync(@"
                UPDATE dbo.Araclar SET
                    ModelID = @ModelID,
                    AltModelID = COALESCE(@AltModelID, AltModelID),
                    DonanimID = COALESCE(@DonanimID, DonanimID),
                    KasaTipiID = COALESCE(@KasaTipiID, KasaTipiID),
                    CekisTipiID = COALESCE(@CekisTipiID, CekisTipiID),
                    MotorID = COALESCE(@MotorID, MotorID),
                    Yil = @Yil, KapiSayisi = COALESCE(@KapiSayisi, KapiSayisi),
                    GosterimAdi = @GosterimAdi,
                    GuncellemeTarihi = SYSDATETIME()
                WHERE YmmID = @YmmID",
                govde);
            if (etkilenen == 0)
                return NotFound(new { mesaj = "Araç bulunamadı." });
            return Ok(new { ymmID = ymmId, mesaj = "Araç güncellendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // DELETE /api/yonetim/araclar/{ymmId} -> transaction ile üç tabloda silme
    [HttpDelete("{ymmId}")]
    public async Task<IActionResult> Sil(long ymmId)
    {
        using var conn = _baglanti.Ac();
        using var tran = conn.BeginTransaction();
        try
        {
            var varMi = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM dbo.Araclar WHERE YmmID = @ymmId", new { ymmId }, tran);
            if (varMi == 0)
                return NotFound(new { mesaj = "Araç bulunamadı." });

            // Sıra önemli: önce çocuğu olan tablolar (FK kuralı)
            await conn.ExecuteAsync("DELETE FROM dbo.FiyatGecmisi WHERE YmmID = @ymmId", new { ymmId }, tran);
            await conn.ExecuteAsync("DELETE FROM dbo.AracBolgeleri WHERE YmmID = @ymmId", new { ymmId }, tran);
            await conn.ExecuteAsync("DELETE FROM dbo.Araclar WHERE YmmID = @ymmId", new { ymmId }, tran);

            tran.Commit();
            return Ok(new { mesaj = "Araç ve ilişkili kayıtları silindi." });
        }
        catch (SqlException ex)
        {
            tran.Rollback();
            return HataCevir.Cevap(this, ex);
        }
    }

    // Sunucu tarafı doğrulama: hatalıysa hazır IActionResult döner, uygunsa null.
    private async Task<IActionResult?> Dogrula(AracKayitDto govde)
    {
        if (govde.YmmID <= 0)
            return BadRequest(new { mesaj = "YmmID pozitif bir sayı olmalıdır." });
        if (govde.ModelID <= 0)
            return BadRequest(new { mesaj = "Model seçilmelidir." });
        if (govde.Yil < 1900 || govde.Yil > 2030)
            return BadRequest(new { mesaj = "Model yılı 1900 ile 2030 arasında olmalıdır (veritabanı CHECK kuralı)." });
        if (govde.KapiSayisi is not null && (govde.KapiSayisi < 1 || govde.KapiSayisi > 8))
            return BadRequest(new { mesaj = "Kapı sayısı 1 ile 8 arasında olmalıdır." });
        if (string.IsNullOrWhiteSpace(govde.GosterimAdi) || govde.GosterimAdi.Trim().Length > 250)
            return BadRequest(new { mesaj = "Gösterim adı boş olamaz ve en fazla 250 karakter olabilir." });

        using var conn = _baglanti.Ac();
        var modelVar = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Modeller WHERE ModelID = @modelId", new { govde.ModelID });
        if (modelVar == 0)
            return BadRequest(new { mesaj = "Seçilen model bulunamadı (ModelID veritabanında yok)." });

        return null;
    }
}

// Araç ekleme/güncelleme gövdesi
public class AracKayitDto
{
    public long YmmID { get; set; }
    public int ModelID { get; set; }
    public int? AltModelID { get; set; }
    public int? DonanimID { get; set; }
    public int? KasaTipiID { get; set; }
    public int? CekisTipiID { get; set; }
    public int? MotorID { get; set; }
    public int Yil { get; set; }
    public byte? KapiSayisi { get; set; }
    public string? GosterimAdi { get; set; }
}
