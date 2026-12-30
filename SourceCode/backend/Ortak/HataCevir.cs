using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace AracAnaliz.Api.Ortak;

// Veritabanı hatalarını (SqlException) kullanıcıya gösterilecek Türkçe
// mesajlara çevirir. Controller'lar yakalayıp bu yardımcıyı kullanır.
public static class HataCevir
{
    public static (int DurumKodu, string Mesaj) Turkce(SqlException ex)
    {
        // 2627 / 2601: benzersizlik ihlali (aynı kayıt ikinci kez eklenmeye çalışıldı)
        if (ex.Number is 2627 or 2601)
            return (409, "Bu kayıt zaten var: aynı MarkaID veya ad farklı bir kayda ait (benzersizlik kuralı).");

        // 547: CHECK kısıtı veya FOREIGN KEY ihlali (mesaj metninden ayrılır)
        if (ex.Number == 547 && ex.Message.Contains("CHECK constraint", StringComparison.OrdinalIgnoreCase))
            return (400, "Girilen değer kurala uymuyor (CHECK kısıtı: yıl, kapı sayısı veya fiyat aralığı dışında olabilir).");
        if (ex.Number == 547)
            return (409, "Bağlantı hatası (ilişkili kayıt): önce ilişkili kayıtları silin veya geçerli bir üst kayıt seçin.");

        // 515: NOT NULL kolon boş geçilemez
        if (ex.Number == 515)
            return (400, "Zorunlu bir alan boş bırakılamaz (NOT NULL).");

        // 8152: metin hedef uzunluktan uzun
        if (ex.Number == 8152)
            return (400, "Girilen metin alan uzunluğunu aşıyor.");

        // Diğer tüm veritabanı hataları: genel mesaj + özgün kod (savunmada açıklamak için)
        return (400, $"Veritabanı hatası oluştu (SQL {ex.Number}).");
    }

    // Controller içinde tek satırda kullanım için hazır cevap üretir.
    public static IActionResult Cevap(ControllerBase denetleyici, SqlException ex)
    {
        var (durumKodu, mesaj) = Turkce(ex);
        return denetleyici.StatusCode(durumKodu, new { mesaj });
    }
}
