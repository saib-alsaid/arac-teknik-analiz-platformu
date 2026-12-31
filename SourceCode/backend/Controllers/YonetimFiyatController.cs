using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace AracAnaliz.Api.Controllers;

// Veri Yönetimi: Fiyat kayıtları (ekleme/silme).
// Fiyatlar sentetik demo verisidir; bu uçlar yalnızca yönetim ekranının
// INSERT/DELETE akışını göstermek içindir, gerçek piyasa verisi değildir.
[ApiController]
[Route("api/yonetim/fiyatlar")]
public class YonetimFiyatController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public YonetimFiyatController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // POST /api/yonetim/fiyatlar { ymmId, tarih, tahminiFiyat }
    [HttpPost]
    public async Task<IActionResult> Ekle([FromBody] FiyatKayitDto govde)
    {
        // Sunucu tarafı doğrulama (Türkçe mesajlarla)
        if (govde.YmmID <= 0)
            return BadRequest(new { mesaj = "Araç kimliği (YmmID) pozitif olmalıdır." });
        if (govde.Tarih == default)
            return BadRequest(new { mesaj = "Geçerli bir tarih seçilmelidir." });
        if (govde.Tarih < new DateTime(2000, 1, 1) || govde.Tarih > new DateTime(2100, 12, 31))
            return BadRequest(new { mesaj = "Geçersiz tarih: yıl 2000 ile 2100 arasında olmalıdır." });
        if (govde.TahminiFiyat <= 0)
            return BadRequest(new { mesaj = "Fiyat negatif olamaz; 0'dan büyük bir değer girin." });

        using var conn = _baglanti.Ac();

        var aracVar = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM dbo.Araclar WHERE YmmID = @ymmId", new { govde.YmmID });
        if (aracVar == 0)
            return BadRequest(new { mesaj = "Bu YmmID ile araç bulunamadı." });

        try
        {
            // SCOPE_IDENTITY aynı toplu sorgu içinde çalışır (ayrı sorguda sıfırlanır)
            var yeniId = await conn.QuerySingleAsync<long>(@"
                INSERT INTO dbo.FiyatGecmisi (YmmID, Tarih, TahminiFiyat, Kaynak)
                VALUES (@YmmID, @Tarih, @TahminiFiyat, N'Manuel_Giris');
                SELECT CAST(SCOPE_IDENTITY() AS BIGINT);",
                govde);
            return Ok(new { fiyatID = yeniId, mesaj = "Fiyat kaydı eklendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // PUT /api/yonetim/fiyatlar/{fiyatId} { tarih, tahminiFiyat }
    [HttpPut("{fiyatId}")]
    public async Task<IActionResult> Guncelle(long fiyatId, [FromBody] FiyatGuncelleDto govde)
    {
        if (govde.Tarih == default)
            return BadRequest(new { mesaj = "Geçerli bir tarih seçilmelidir." });
        if (govde.Tarih < new DateTime(2000, 1, 1) || govde.Tarih > new DateTime(2100, 12, 31))
            return BadRequest(new { mesaj = "Geçersiz tarih: yıl 2000 ile 2100 arasında olmalıdır." });
        if (govde.TahminiFiyat <= 0)
            return BadRequest(new { mesaj = "Fiyat negatif olamaz; 0'dan büyük bir değer girin." });

        using var conn = _baglanti.Ac();
        try
        {
            var etkilenen = await conn.ExecuteAsync(
                "UPDATE dbo.FiyatGecmisi SET Tarih = @Tarih, TahminiFiyat = @TahminiFiyat WHERE FiyatID = @fiyatId",
                new { govde.Tarih, govde.TahminiFiyat, fiyatId });
            if (etkilenen == 0)
                return NotFound(new { mesaj = "Fiyat kaydı bulunamadı." });
            return Ok(new { fiyatID = fiyatId, mesaj = "Fiyat kaydı güncellendi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }

    // DELETE /api/yonetim/fiyatlar/{fiyatId}
    [HttpDelete("{fiyatId}")]
    public async Task<IActionResult> Sil(long fiyatId)
    {
        using var conn = _baglanti.Ac();
        try
        {
            var etkilenen = await conn.ExecuteAsync(
                "DELETE FROM dbo.FiyatGecmisi WHERE FiyatID = @fiyatId", new { fiyatId });
            if (etkilenen == 0)
                return NotFound(new { mesaj = "Fiyat kaydı bulunamadı." });
            return Ok(new { mesaj = "Fiyat kaydı silindi." });
        }
        catch (SqlException ex)
        {
            return HataCevir.Cevap(this, ex);
        }
    }
}

// Fiyat ekleme gövdesi
public class FiyatKayitDto
{
    public long YmmID { get; set; }
    public DateTime Tarih { get; set; }
    public decimal TahminiFiyat { get; set; }
}

// Fiyat güncelleme gövdesi
public class FiyatGuncelleDto
{
    public DateTime Tarih { get; set; }
    public decimal TahminiFiyat { get; set; }
}
