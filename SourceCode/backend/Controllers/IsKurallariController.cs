using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace AracAnaliz.Api.Controllers;

// İş Kuralları sayfası ucu. Her kural CANLI denenir: deneme bir transaction
// içinde koşar ve sonunda her durumda ROLLBACK yapılır; hiçbir deneme
// veriyi kalıcı değiştirmez. Kuralların asıl zorlayıcısı veritabanı kısıtlarıdır.
[ApiController]
[Route("api/is-kurallari")]
public class IsKurallariController : ControllerBase
{
    private readonly Baglanti _baglanti;

    public IsKurallariController(Baglanti baglanti)
    {
        _baglanti = baglanti;
    }

    // GET /api/is-kurallari -> Kural listesi (deneme SQL'leriyle birlikte)
    [HttpGet]
    public IActionResult Listele()
    {
        return Ok(new { kurallar = Kurallar.Liste });
    }

    // POST /api/is-kurallari/{id}/dene -> Kuralı transaction içinde dener, geri alır
    [HttpPost("{id:int}/dene")]
    public async Task<IActionResult> Dene(int id)
    {
        var kural = Kurallar.Liste.FirstOrDefault(k => k.Id == id);
        if (kural is null)
            return NotFound(new { mesaj = "Kural bulunamadı." });

        using var conn = _baglanti.Ac();
        using var tran = conn.BeginTransaction();
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.Transaction = tran;
            cmd.CommandText = kural.TestSql;
            await cmd.ExecuteNonQueryAsync();

            if (kural.Tip == "varsayilan")
            {
                // Kanıt sorgusu da aynı transaction içinde koşar, sonra geri alınır
                using var kanitCmd = conn.CreateCommand();
                kanitCmd.Transaction = tran;
                kanitCmd.CommandText = kural.KanitSql;
                var kanit = await kanitCmd.ExecuteScalarAsync();
                tran.Rollback();
                return Ok(new
                {
                    kuralId = kural.Id,
                    kuralAdi = kural.Ad,
                    engellendi = false,
                    varsayilanUygulandi = true,
                    kanit = kanit?.ToString() ?? "",
                    mesaj = $"Varsayılan değer uygulandı (Kaynak = {kanit}). Deneme geri alındı, veri değişmedi.",
                });
            }

            // İhlal denemesi hata vermeden geçtiyse kural zorlanmıyor demektir
            tran.Rollback();
            return Ok(new
            {
                kuralId = kural.Id,
                kuralAdi = kural.Ad,
                engellendi = false,
                varsayilanUygulandi = false,
                mesaj = "Kural ihlali engellenmedi! Veritabanı kısıtı eksik olabilir. Deneme geri alındı.",
            });
        }
        catch (SqlException ex)
        {
            tran.Rollback();
            return Ok(new
            {
                kuralId = kural.Id,
                kuralAdi = kural.Ad,
                engellendi = true,
                varsayilanUygulandi = false,
                sqlHataNo = ex.Number,
                hataMesaji = ex.Message,
                mesaj = "Kural veritabanı tarafından engellendi. Deneme geri alındı, veri değişmedi.",
            });
        }
    }
}
