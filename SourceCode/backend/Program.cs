using AracAnaliz.Api.Data;

var builder = WebApplication.CreateBuilder(args);

// Controller'ları kaydet (her sayfa alanı bir controller dosyasında)
builder.Services.AddControllers();

// Veritabanı bağlantı yardımcısını tek örnek (singleton) olarak kaydet
builder.Services.AddSingleton<Baglanti>();

// CORS: Ön yüzdeki geliştirme sunucularına izin ver (React Vite: 5173)
builder.Services.AddCors(secenekler =>
{
    secenekler.AddDefaultPolicy(politika =>
        politika.WithOrigins("http://localhost:5173", "http://localhost:3000")
                .AllowAnyHeader()
                .AllowAnyMethod());
});

var app = builder.Build();

app.UseCors();
app.MapControllers();

app.Run();
