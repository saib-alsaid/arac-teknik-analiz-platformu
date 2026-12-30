using Microsoft.Data.SqlClient;

namespace AracAnaliz.Api.Data;

// Veritabanı bağlantısını TEK yerden kurar.
// Bağlantı dizesi appsettings.json içindeki "Baglanti" ayarından okunur.
// Varsayılan: .\SQLEXPRESS üzerinde AracAnalizDB, Windows kimlik doğrulama (şifre yok).
// Başka bir makinede sunucu adı farklıysa yalnız appsettings.json içindeki
// Server kısmı değiştirilir; SQL kimlik doğrulaması gerekiyorsa bağlantı dizesine
// User Id / Password eklenir ve bu değer Git'e KONULMAZ (bkz. .gitignore).
public class Baglanti
{
    private readonly string _connectionString;

    // Hedef veritabanı adı (arayüzde gösterilir): bağlantı dizesindeki Database değeri.
    public string VeritabaniAdi { get; }

    public Baglanti(IConfiguration configuration)
    {
        var hamDize = configuration.GetConnectionString("Baglanti")
            ?? "Server=.\\SQLEXPRESS;Database=AracAnalizDB;Trusted_Connection=True;TrustServerCertificate=True;";

        var builder = new SqlConnectionStringBuilder(hamDize);

        // Phase 5: Hedef veritabanı yapılandırılabilir.
        // "VeritabaniAdi" ayarı doluysa (appsettings veya ortam değişkeni
        // VeritabaniAdi=AracAnalizDB_Test) bağlantı o veritabanına gider.
        // Boşsa bağlantı dizesindeki Database kullanılır.
        var hedef = configuration["VeritabaniAdi"];
        if (!string.IsNullOrWhiteSpace(hedef))
            builder.InitialCatalog = hedef.Trim();

        _connectionString = builder.ConnectionString;
        VeritabaniAdi = builder.InitialCatalog;
    }

    // Yeni bir açık bağlantı döner. Kullanan taraf "using" ile kapatmalıdır.
    public SqlConnection Ac()
    {
        var baglanti = new SqlConnection(_connectionString);
        baglanti.Open();
        return baglanti;
    }
}
