using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace AracAnaliz.Api.Controllers;

// Veri Yönetimi: Markalar ve Bölgeler için ekle/güncelle/sil.
// MarkaID ve BolgeID elle atanır (IDENTITY değil); yeni kimlik MAX+1 ile üretilir.
[ApiController]
[Route("api/yonetim")]
public class YonetimMarkaBolgeController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public YonetimMarkaBolgeController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // ---- MARKALAR ----

    // POST /api/yonetim/markalar { markaAdi }
    [HttpPost("markalar")]
    public async Task<IActionResult> MarkaEkle([FromBody] AdDto govde)
    {
        var ad = (govde.MarkaAdi ?? "").Trim();
        if (ad.Length == 0)
            return BadRequest(new { mesaj = "Marka adı boş olamaz." });
        if (ad.Length > 120)
            return BadRequest(new { mesaj = "Marka adı en fazla 120 karakter olabilir." });

        using var conn = _baglanti.Ac();
        try
        {
            // Yeni kimlik: en büyük kimlik + 1 (MarkaID IDENTITY değildir, elle atanır)
            var yeniId = await conn.ExecuteScalarAsync<int>(
                "SELECT ISNULL(MAX(MarkaID), 0) + 1 FROM dbo.Markalar");
            await conn.ExecuteAsync(
                "INSERT INTO dbo.Markalar (MarkaID, MarkaAdi) VALUES (@id, @ad)",
                new { id = yeniId, ad });
            return Ok(new { markaID = yeniId, markaAdi = ad, mesaj = "Marka eklendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // PUT /api/yonetim/markalar/{id} { markaAdi }
    [HttpPut("markalar/{id:int}")]
    public async Task<IActionResult> MarkaGuncelle(int id, [FromBody] AdDto govde)
    {
        var ad = (govde.MarkaAdi ?? "").Trim();
        if (ad.Length == 0)
            return BadRequest(new { mesaj = "Marka adı boş olamaz." });
        if (ad.Length > 120)
            return BadRequest(new { mesaj = "Marka adı en fazla 120 karakter olabilir." });

        using var conn = _baglanti.Ac();
        try
        {
            var etkilenen = await conn.ExecuteAsync(
                "UPDATE dbo.Markalar SET MarkaAdi = @ad, GuncellemeTarihi = SYSDATETIME() WHERE MarkaID = @id",
                new { ad, id });
            if (etkilenen == 0)
                return NotFound(new { mesaj = "Marka bulunamadı." });
            return Ok(new { markaID = id, markaAdi = ad, mesaj = "Marka güncellendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // DELETE /api/yonetim/markalar/{id} -> önce bağımlılık kontrolü (transaction)
    [HttpDelete("markalar/{id:int}")]
    public async Task<IActionResult> MarkaSil(int id)
    {
        using var conn = _baglanti.Ac();
        using var tran = conn.BeginTransaction();
        try
        {
            var varMi = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM dbo.Markalar WHERE MarkaID = @id", new { id }, tran);
            if (varMi == 0)
                return NotFound(new { mesaj = "Marka bulunamadı." });

            var bagliModel = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM dbo.Modeller WHERE MarkaID = @id", new { id }, tran);
            if (bagliModel > 0)
            {
                tran.Rollback();
                return Conflict(new { mesaj = "Bu markaya bağlı modeller var; marka silinemez. Önce modellerin araçlarını silin." });
            }

            await conn.ExecuteAsync("DELETE FROM dbo.Markalar WHERE MarkaID = @id", new { id }, tran);
            tran.Commit();
            return Ok(new { mesaj = "Marka silindi." });
        }
        catch (SqlException ex)
        {
            tran.Rollback();
            return HataCevir.Cevap(this, ex);
        }
    }

    // ---- BÖLGELER ----

    // POST /api/yonetim/bolgeler { bolgeAdi }
    [HttpPost("bolgeler")]
    public async Task<IActionResult> BolgeEkle([FromBody] AdDto govde)
    {
        var ad = (govde.BolgeAdi ?? "").Trim();
        if (ad.Length == 0)
            return BadRequest(new { mesaj = "Bölge adı boş olamaz." });
        if (ad.Length > 100)
            return BadRequest(new { mesaj = "Bölge adı en fazla 100 karakter olabilir." });

        using var conn = _baglanti.Ac();
        try
        {
            // Yeni kimlik: en büyük kimlik + 1 (BolgeID IDENTITY değildir, elle atanır)
            var yeniId = await conn.ExecuteScalarAsync<int>(
                "SELECT ISNULL(MAX(BolgeID), 0) + 1 FROM dbo.Bolgeler");
            await conn.ExecuteAsync(
                "INSERT INTO dbo.Bolgeler (BolgeID, BolgeAdi) VALUES (@id, @ad)",
                new { id = yeniId, ad });
            return Ok(new { bolgeID = yeniId, bolgeAdi = ad, mesaj = "Bölge eklendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // PUT /api/yonetim/bolgeler/{id} { bolgeAdi }
    [HttpPut("bolgeler/{id:int}")]
    public async Task<IActionResult> BolgeGuncelle(int id, [FromBody] AdDto govde)
    {
        var ad = (govde.BolgeAdi ?? "").Trim();
        if (ad.Length == 0)
            return BadRequest(new { mesaj = "Bölge adı boş olamaz." });
        if (ad.Length > 100)
            return BadRequest(new { mesaj = "Bölge adı en fazla 100 karakter olabilir." });

        using var conn = _baglanti.Ac();
        try
        {
            var etkilenen = await conn.ExecuteAsync(
                "UPDATE dbo.Bolgeler SET BolgeAdi = @ad WHERE BolgeID = @id",
                new { ad, id });
            if (etkilenen == 0)
                return NotFound(new { mesaj = "Bölge bulunamadı." });
            return Ok(new { bolgeID = id, bolgeAdi = ad, mesaj = "Bölge güncellendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // DELETE /api/yonetim/bolgeler/{id} -> önce bağımlılık kontrolü (transaction)
    [HttpDelete("bolgeler/{id:int}")]
    public async Task<IActionResult> BolgeSil(int id)
    {
        using var conn = _baglanti.Ac();
        using var tran = conn.BeginTransaction();
        try
        {
            var varMi = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM dbo.Bolgeler WHERE BolgeID = @id", new { id }, tran);
            if (varMi == 0)
                return NotFound(new { mesaj = "Bölge bulunamadı." });

            var bagli = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM dbo.AracBolgeleri WHERE BolgeID = @id", new { id }, tran);
            if (bagli > 0)
            {
                tran.Rollback();
                return Conflict(new { mesaj = "Bu bölgeye bağlı araç kayıtları var; bölge silinemez." });
            }

            await conn.ExecuteAsync("DELETE FROM dbo.Bolgeler WHERE BolgeID = @id", new { id }, tran);
            tran.Commit();
            return Ok(new { mesaj = "Bölge silindi." });
        }
        catch (SqlException ex)
        {
            tran.Rollback();
            return HataCevir.Cevap(this, ex);
        }
    }
}

// Ekleme/güncelleme gövdesi (MarkaAdi veya BolgeAdi alanlarından biri)
public class AdDto
{
    public string? MarkaAdi { get; set; }
    public string? BolgeAdi { get; set; }
}
