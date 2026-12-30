namespace AracAnaliz.Api.Ortak;

// Fiyat verisi hakkındaki resmi uyarı metinleri TEK yerden tanımlanır.
// Fiyat içeren her endpoint bu metinleri cevabına ekler; arayüz de aynısını gösterir.
public static class FiyatUyari
{
    // FiyatGecmisi sentetik demo verisidir: fiyatlar araç kimliğinden (YmmID)
    // türetilen formülle üretilmiştir. Yalnızca SQL tekniklerini göstermek içindir;
    // gerçek piyasa verisi değildir.
    public const string Metin =
        "FiyatGecmisi sentetik demo verisidir: fiyatlar araç kimliğinden (YmmID) türetilen formülle üretilmiştir; yalnızca SQL analizi göstermek içindir, gerçek piyasa verisi değildir.";

    // Kapsam notu: fiyat kayıtları yalnızca 1975-2004 model yıllarını kapsar.
    // Marka, motor veya yakıt tipi fiyat farkları gerçek piyasa sonucu değildir.
    public const string YilNotu =
        "Yalnızca model yılları 1975-2004 araçlarını kapsar. Marka, motor veya yakıt tipi fiyat farkları gerçek piyasa sonucu olarak yorumlanmamalıdır.";
}
