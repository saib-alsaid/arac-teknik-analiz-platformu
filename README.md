# Araç Teknik Analiz ve Piyasa Platformu

Veritabanı Yönetim Sistemleri dersi dönem projesi: SQL Server üzerinde 3NF ilişkisel veritabanı,
16 parametreli analiz sorgusu ve bu veritabanından beslenen React dashboard uygulaması.

- **Grup üyeleri:** SAİB ALSAEİD (241041121, Bilgisayar Mühendisliği) • MOHAMED NABIH ALLUŞ (241046022, Yazılım Mühendisliği)
- **Okul / bölüm / ders sorumlusu:** İstanbul Gedik Üniversitesi — Bilgisayar ve Yazılım Mühendisliği • Burcu Bektaş Güneş (Veritabanı Yönetim Sistemleri)
- **GitHub deposu:** https://github.com/saib-alsaid/arac-teknik-analiz-platformu
- **Görev dağılımı:** MOHAMED NABIH ALLUŞ — verinin temini, tablolar ve `TumKodlar.sql`; SAİB ALSAEİD — dashboard ön yüzü (frontend), API (backend) ve aralarındaki bağlantı; ortak — bütünleştirme ve gözden geçirme.
- **Yapay zekâ kullanımı:** Kod geliştirmede OpenCode, rapor hazırlığında Claude araçlarından destek alınmıştır. Kodların anlaşılması ve açıklanması ekip üyelerinin sorumluluğundadır.

> **ÖNEMLİ — Fiyat verisi sentetiktir:** `FiyatGecmisi` tablosu (20.000 kayıt) **gerçek piyasa verisi değildir**.
> Fiyatlar, araç kimliğinden (`YmmID`) türetilen formülle üretilmiş **sentetik demo verisidir**; yalnızca SQL
> tekniklerini (trend, karşılaştırma, yüzde değişim, histogram) göstermek için kullanılmıştır ve yalnızca
> **model yılları 1975-2004** araçlarını kapsar. Marka, motor hacmi veya yakıt tipi arasındaki fiyat farkları
> gerçek piyasa sonucu olarak yorumlanmamalıdır. Formül:`fark = (YmmID - 73890000) % 45000`,
> `Fiyat = 12000 + 0.92*fark + donemNo*0.04*fark`. Ayrıntı rapordadır (Bölüm 4).

## Teknolojiler

| Katman | Teknoloji |
|---|---|
| Veritabanı | SQL Server (12 tablo, 3NF, 3 view) — `TumKodlar.sql` |
| Backend | ASP.NET Core (.NET 10) + Dapper (`SourceCode/backend`) |
| Frontend | React + Vite (JavaScript) (`SourceCode/frontend`) |
| Grafikler | Apache ECharts |
| Test | Python (`tests/`), sqlcmd |

## Veri Kaynakları

- Ham kaynak: `CarDetails` (311.442 araç) ve `tblMakes` (411 marka) tabloları. Veri, ekip üyesinin
  takip ettiği çevrim içi SQL uygulama kursu aracılığıyla elde edilmiştir:
  https://programmingadvices.com/p/17-database-sql-practice
  Özgün veri kaynağı: Global eCom — Vehicle Databases (https://globalecom.net/vehicle-databases).
  Bu ticari bir veri ürünüdür ve lisans şartları yeniden dağıtımını kısıtlar; veri bu projede yalnızca
  eğitim amacıyla kullanılmıştır ve paylaşımı yetkili kişilerle sınırlandırılmalıdır.
- Temizlenmiş hedef: `AracAnalizDB` (311.437 araç, 12 tablo). Temizleme kuralları:
  1900 öncesi 5 araç dışlanır, `NumDoors=0` NULL olur, `Region` çoklu değeri parçalanır,
  motor imzası birleşik anahtarla tekilleştirilir. Ayrıntı: `docs/ACIKLAMA.md` ve rapor Bölüm 5.
- Kaynak CSV'ler `Data/` altındadır (`CarDetails.csv`, `tblMakes.csv` + `.fmt` dosyaları).

## Kurulum

### Yolu A — Yedekten geri yükleme (en hızlısı)

`Database.bak.zip` (31,5 MB) içindeki `AracAnalizDB.bak` çıkarılır ve geri yüklenir:

```powershell
# 1) Zip'i acin, .bak dosyasini ornegin C:\Backup\ klasorune koyun.
# 2) SSMS: Databases > sag tik > Restore Database > Device > .bak dosyasini secin
#    (veya sqlcmd ile; MOVE yollarini kendi SQL DATA klasorunuze gore duzeltin):
sqlcmd -S .\SQLEXPRESS -E -Q "RESTORE DATABASE AracAnalizDB FROM DISK=N'C:\Backup\AracAnalizDB.bak' WITH MOVE N'AracAnalizDB' TO N'C:\Program Files\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQL\DATA\AracAnalizDB.mdf', MOVE N'AracAnalizDB_log' TO N'C:\Program Files\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQL\DATA\AracAnalizDB_log.ldf'"
```

### Yolu B — Temiz kurulum (TumKodlar.sql + CSV)

```powershell
# 1) Veritabanini ve tablolari olusturur (kaynak tablolar bos baslar, uyari verir, hata vermez)
sqlcmd -S .\SQLEXPRESS -E -i TumKodlar.sql

# 2) Scripts\VeriYukle.sql icindeki TEK @Yol satirini bu makinedeki Data klasorune gore duzeltin,
#    sonra CSV'leri kaynak tablolara yukleyin:
sqlcmd -S .\SQLEXPRESS -E -i Scripts\VeriYukle.sql

# 3) Aktarimi doldurmak icin TumKodlar.sql'i tekrar calistirin.
#    Dosyanin sonundaki Bolum 8, tum tablolarin satir sayisini basar
#    (Araclar 311437, AracBolgeleri 484819, FiyatGecmisi 20000 olmalidir).
sqlcmd -S .\SQLEXPRESS -E -i TumKodlar.sql
```

> Ham `.bak` dosyası 197-224 MB'dir; GitHub tek dosyada 100 MiB üstünü engeller. Bu yüzden depo kökünde
> sıkıştırılmış `Database.bak.zip` (31,5 MB) paylaşılır. Video, şartname docx'i ve
> ham `.bak` repoya girmez (`.gitignore`).

## Çalıştırma

```powershell
# Terminal 1 — Backend (varsayilan veritabani: AracAnalizDB)
dotnet run --project SourceCode\backend\AracAnaliz.Api.csproj --urls http://localhost:5100

# Terminal 2 — Frontend (ilk seferde once npm install):
cd SourceCode\frontend
npm install
npm run dev
# Tarayici: http://localhost:5173
```

- Hedef veritabanını değiştirmek için: `$env:VeritabaniAdi='AracAnalizDB_Test'` ile backend'i başlatın
  (yazma testleri yalnızca test veritabanında koşulur). Arayüz, hedef veritabanı adını her yerde gösterir.
- Bağlantı dizesi: `SourceCode\backend\appsettings.json` (`Server=.\SQLEXPRESS;...`).
  Başka makinede sunucu adı farklıysa `ConnectionStrings:Baglanti` içindeki Server'ı değiştirin.
  Ortam değişkeni de kullanılabilir: `ConnectionStrings__Baglanti`.
- Şifre kullanılmaz (Windows kimlik doğrulaması). SQL kimlik doğrulaması gerekiyorsa bağlantı
  dizesine `User Id`/`Password` ekleyin ve bu dosyayı Git'e koymayın (`.gitignore` bunu engeller).

## Ekran Görüntüleri

![Ana Panel](docs/ekran-goruntuleri/01-ana-panel.png)

![Markalar ve Bölgeler](docs/ekran-goruntuleri/02-markalar.png)

![Fiyat Analizi](docs/ekran-goruntuleri/03-fiyat.png)

![Araç Kataloğu](docs/ekran-goruntuleri/04-katalog.png)

![Veri Yönetimi](docs/ekran-goruntuleri/05-veri-yonetimi.png)

![SQL Sorguları](docs/ekran-goruntuleri/06-sql.png)

![İş Kuralları](docs/ekran-goruntuleri/07-kurallar.png)

## Proje Yapısı

```
README.md                  Bu dosya
Project_Report.pdf         Proje raporu (docx Bolum 12)
ER_Diagram.pdf             ER diyagrami (A3 yatay, Scripts/ErUret.py ile uretilir)
TumKodlar.sql              Veritabani + aktarim + CRUD + view'lar + 16 sorgu
Database.bak.zip           SQL Server yedegi (sikisik, 31,5 MB)
SourceCode/
  backend/                 ASP.NET Core API (Dapper)
  frontend/                React + Vite dashboard
Data/                      Kaynak CSV'ler ve bcp format dosyalari
Scripts/                   VeriYukle.sql, IndexVeView.sql, ErUret.py, RaporUret.py
tests/                     ApiTest.py, TestYazma.py, TestIndexView.py
docs/                      ACIKLAMA.md, TEST.md, ekran-goruntuleri/
```

## Testler

```powershell
python tests\ApiTest.py         # 49 okuma kontrolu (backend calisirken)
python tests\TestIndexView.py   # 6 drift kontrolu (view/indeksler dosya<->DB, test veritabani)
# Yazma testleri YALNIZCA test veritabanina karsi:
$env:VeritabaniAdi='AracAnalizDB_Test'  # backend'i bu degiskenle baslatin, sonra:
python tests\TestYazma.py       # 65 kontrol, sonunda sayilarin aynen kaldigini dogrular
```

Senaryo tablosu (20 senaryo): `docs/TEST.md`.

## Canlı Uygulama Bağlantısı

Canlı adres yoktur; uygulama yerel kurulum ile çalıştırılır (bkz. Kurulum).
