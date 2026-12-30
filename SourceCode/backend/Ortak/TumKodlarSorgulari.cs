using System.Text.RegularExpressions;

namespace AracAnaliz.Api.Ortak;

// SQL Sorguları sayfasının TEK kaynağı TumKodlar.sql dosyasıdır:
// Bu sınıf Bölüm 7'deki "-- Sorgu N:" başlıklarını ve sorgu gövdelerini
// çalıştığı anda dosyadan okur. Böylece ekranda görünen kod ile rapordaki
// kod asla ayrışamaz (ayrı kopya tutulmaz, drift testi gerekmez).
public static class TumKodlarSorgulari
{
    private static List<SorguBilgi>? _onbellek;

    public static List<SorguBilgi> Yukle(IConfiguration configuration)
    {
        _onbellek ??= Ayrıştır(DosyayiBul(configuration));
        return _onbellek;
    }

    // TumKodlar.sql'i bul: önce ayardaki yol, sonra üst klasörlerde arama.
    private static string DosyayiBul(IConfiguration configuration)
    {
        var ayarYolu = configuration["TumKodlarYolu"];
        if (!string.IsNullOrWhiteSpace(ayarYolu) && File.Exists(ayarYolu))
            return ayarYolu;

        foreach (var baslangic in new[] { AppContext.BaseDirectory, Directory.GetCurrentDirectory() })
        {
            var klasor = new DirectoryInfo(baslangic);
            for (var seviye = 0; seviye < 8 && klasor is not null; seviye++)
            {
                var aday = Path.Combine(klasor.FullName, "TumKodlar.sql");
                if (File.Exists(aday)) return aday;
                klasor = klasor.Parent;
            }
        }

        throw new InvalidOperationException(
            "TumKodlar.sql bulunamadı. Dosyanın proje kökünde olduğundan veya TumKodlarYolu ayarının doğru olduğundan emin olun.");
    }

    private static List<SorguBilgi> Ayrıştır(string yol)
    {
        var tumMetin = File.ReadAllText(yol);

        // Bölüm 7 aralığı: "-- 7. İLERİ" ile "-- 8. SON KONTROL" arası
        var baslangic = tumMetin.IndexOf("7. İLERİ DÜZEY", StringComparison.Ordinal);
        var bitis = tumMetin.IndexOf("8. SON KONTROL", StringComparison.Ordinal);
        if (baslangic < 0 || bitis < 0 || bitis <= baslangic)
            throw new InvalidOperationException("TumKodlar.sql içinde Bölüm 7 bulunamadı.");

        var bolum = tumMetin[baslangic..bitis];

        // Öntanım parametreleri: DECLARE @Ad TIP = deger;
        var varsayilanlar = new Dictionary<string, (string Tip, string Deger)>(StringComparer.OrdinalIgnoreCase);
        foreach (Match m in Regex.Matches(bolum,
                     @"DECLARE\s+@(\w+)\s+(DATE|DECIMAL\(12,2\)|SMALLINT)\s*=\s*([^;]+);",
                     RegexOptions.IgnoreCase))
        {
            var deger = m.Groups[3].Value.Trim().Trim('\'');
            varsayilanlar[m.Groups[1].Value] = (m.Groups[2].Value.ToUpperInvariant(), deger);
        }

        // Sorgu blokları: her "-- Sorgu N: Ad" başlığından bir sonraki başlığa kadar
        var basliklar = Regex.Matches(bolum, @"--\s*Sorgu\s+(\d+):\s*(.+)", RegexOptions.Multiline);
        var sonuc = new List<SorguBilgi>();

        for (var i = 0; i < basliklar.Count; i++)
        {
            var baslik = basliklar[i];
            var blokBaslangic = baslik.Index;
            var blokBitis = i + 1 < basliklar.Count ? basliklar[i + 1].Index : bolum.Length;
            var blok = bolum[blokBaslangic..blokBitis];
            var satirlar = blok.Split('\n');

            var amac = "";
            var teknik = "";
            var paramAciklama = "";
            var sqlSatirlari = new List<string>();
            var sqlBasladi = false;

            foreach (var ham in satirlar)
            {
                var satir = ham.TrimEnd('\r');
                var duz = satir.Trim();
                if (!sqlBasladi)
                {
                    if (duz.StartsWith("-- Amaç:") || duz.StartsWith("-- Amac:"))
                        amac = duz[(duz.IndexOf(':') + 1)..].Trim();
                    else if (duz.StartsWith("-- Teknik:"))
                        teknik = duz[(duz.IndexOf(':') + 1)..].Trim();
                    else if (duz.StartsWith("-- Parametre"))
                        paramAciklama = duz[(duz.IndexOf(':') + 1)..].Trim();

                    if (duz.Length == 0 || duz.StartsWith("--"))
                        continue;

                    sqlBasladi = true;
                }

                if (duz == "GO")
                    continue;
                sqlSatirlari.Add(satir);
            }

            var sql = string.Join("\n", sqlSatirlari).Trim();
            if (sql.Length == 0)
                continue;

            // SQL gövdesinde kullanılan parametreler (öntanımlı olanlar)
            var parametreler = new List<SorguParametre>();
            foreach (Match m in Regex.Matches(sql, @"@(\w+)"))
            {
                var ad = m.Groups[1].Value;
                if (varsayilanlar.TryGetValue(ad, out var bilgi)
                    && parametreler.All(p => !string.Equals(p.Ad, ad, StringComparison.OrdinalIgnoreCase)))
                {
                    parametreler.Add(new SorguParametre { Ad = ad, Tip = bilgi.Tip, Varsayilan = bilgi.Deger });
                }
            }

            sonuc.Add(new SorguBilgi
            {
                Id = int.Parse(baslik.Groups[1].Value),
                Ad = baslik.Groups[2].Value.Trim(),
                Amac = amac,
                Teknik = teknik,
                ParametreAciklama = paramAciklama,
                Parametreler = parametreler,
                Sql = sql,
            });
        }

        return sonuc.OrderBy(s => s.Id).ToList();
    }
}

public class SorguBilgi
{
    public int Id { get; init; }
    public string Ad { get; init; } = "";
    public string Amac { get; init; } = "";
    public string Teknik { get; init; } = "";
    public string ParametreAciklama { get; init; } = "";
    public List<SorguParametre> Parametreler { get; init; } = new();
    public string Sql { get; init; } = "";
}

public class SorguParametre
{
    public string Ad { get; init; } = "";
    public string Tip { get; init; } = "";
    public string Varsayilan { get; init; } = "";
}
