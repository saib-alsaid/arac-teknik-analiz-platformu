using System.Globalization;
using System.Text.Json;
using AracAnaliz.Api.Data;
using AracAnaliz.Api.Ortak;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace AracAnaliz.Api.Controllers;

// SQL Sorguları sayfası ucu: SAYFADAN SQL GÖNDERİLEMEZ.
// Çalıştırılabilen sorgular yalnızca TumKodlar.sql Bölüm 7'den ayrıştırılır
// (tek kaynak) ve parametreler Dapper ile bağlanır. istek gövdesinde SQL alanı yoktur.
[ApiController]
[Route("api/sql-sorgulari")]
public class SqlSorgulariController : ControllerBase
{
    private readonly Baglanti _baglanti;
    private readonly IConfiguration _configuration;

    public SqlSorgulariController(Baglanti baglanti, IConfiguration configuration)
    {
        _baglanti = baglanti;
        _configuration = configuration;
    }

    // GET /api/sql-sorgulari -> Tüm sorguların listesi (kodlarıyla birlikte)
    [HttpGet]
    public IActionResult Listele()
    {
        try
        {
            var sorgular = TumKodlarSorgulari.Yukle(_configuration);
            return Ok(new { sorgular });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { mesaj = ex.Message });
        }
    }

    // POST /api/sql-sorgulari/{id}/calistir { parametreler: { "TarihBitis": "2026-09-01" } }
    [HttpPost("{id:int}/calistir")]
    public async Task<IActionResult> Calistir(int id, [FromBody] CalistirDto? govde)
    {
        SorguBilgi sorgu;
        try
        {
            var sorguBul = TumKodlarSorgulari.Yukle(_configuration).FirstOrDefault(s => s.Id == id);
            if (sorguBul is null)
                return NotFound(new { mesaj = "Sorgu bulunamadı." });
            sorgu = sorguBul;
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { mesaj = ex.Message });
        }

        // Güvenlik: ayrıştırılan gövde bir SELECT olmalı (yazma sorguları burada çalışmaz)
        if (!sorgu.Sql.TrimStart().StartsWith("SELECT", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { mesaj = "Bu sorgu yalnızca SELECT olduğu için çalıştırılabilir." });

        // Parametreler: gelen değer yoksa TumKodlar.sql'deki DECLARE varsayılanı kullanılır
        var parametreler = new DynamicParameters();
        foreach (var p in sorgu.Parametreler)
        {
            var gelen = govde?.Parametreler is not null
                        && govde.Parametreler.TryGetValue(p.Ad, out var deger)
                        && deger.ValueKind != JsonValueKind.Null
                ? deger.ToString()
                : p.Varsayilan;

            try
            {
                object cevrilmis = p.Tip switch
                {
                    "DATE" => (object)DateTime.Parse(gelen, CultureInfo.InvariantCulture),
                    "DECIMAL(12,2)" => decimal.Parse(gelen, CultureInfo.InvariantCulture),
                    "SMALLINT" => int.Parse(gelen, CultureInfo.InvariantCulture),
                    _ => gelen,
                };
                parametreler.Add(p.Ad, cevrilmis);
            }
            catch (Exception)
            {
                return BadRequest(new { mesaj = $"'{p.Ad}' parametresi geçersiz: '{gelen}' ({p.Tip} bekleniyor)." });
            }
        }

        using var conn = _baglanti.Ac();
        try
        {
            var satirlarHam = await conn.QueryAsync<dynamic>(sorgu.Sql, parametreler, commandTimeout: 120);
            var satirlar = satirlarHam
                .Select(satir => (IDictionary<string, object?>)satir)
                .ToList();

            return Ok(new
            {
                sorguId = sorgu.Id,
                sorguAdi = sorgu.Ad,
                satirSayisi = satirlar.Count,
                satirlar,
            });
        }
        catch (SqlException ex)
        {
            return BadRequest(new { mesaj = $"Sorgu çalıştırılamadı (SQL {ex.Number}): {ex.Message}" });
        }
    }
}

// Çalıştırma isteği gövdesi. SQL METNİ ALMAZ; yalnızca parametre değerlerini alır.
public class CalistirDto
{
    public Dictionary<string, JsonElement>? Parametreler { get; set; }
}
