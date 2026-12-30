/* ============================================================================
   VeriYukle.sql - Kaynak veriyi Data/ CSV'lerinden kaynak tablolara yükler.

   AMAÇ: Boş sunucuda TumKodlar.sql çalıştırıldıktan sonra gerçek veriyi
   kaynak tablolara (CarDetails, tblMakes) geri yüklemek. TumKodlar.sql
   ikinci kez çalıştırıldığında aktarım bu veriden 3NF tabloları doldurur.

   KULLANIM:
     1) Önce TumKodlar.sql'i çalıştırın (kaynak tablolar oluşur).
     2) Bu dosyadaki TEK @Yol satırını kendi makinenizdeki Data klasörünün
        yoluyla değiştirin. Başka yol değiştirmenize gerek yoktur.
     3) Bu dosyayı çalıştırın. Sonra TumKodlar.sql'i tekrar çalıştırın.

   NOTLAR:
     - CSV dosyaları '~' (tilda) ayraçlı metin dosyasıdır: Region alanı
       zaten '|' karakteri içerdiği için '|' ayraç olarak kullanılamaz.
     - .fmt dosyaları bcp ile üretilmiş format dosyalarıdır (Data klasöründeki .fmt dosyaları).
     - Bu script kaynak tabloları önce boşaltır (TRUNCATE): tekrar çalıştırılabilir.
     - CSV'ler UTF-8 (CODEPAGE 65001) yazıldı: Citroën gibi karakterler bozulmaz.
       Eski OEM kodlaması 127 araçta 'ë' harfini bozduğu için UTF-8'e geçildi (Phase 1'de doğrulandı).
     - Data klasöründeki .fmt dosyalarında sütun kodlaması (collation) boş bırakıldı:
       bcp'nin ürettiği Arabic_CI_AI kodlaması CODEPAGE 65001'i ezdiği için kaldırıldı.
       Aksi halde UTF-8 baytları Arapça kod sayfasıyla çözülüp harfler bozulur.
   ============================================================================ */

USE AracAnalizDB;
GO

-- ============================================================================
-- TEK YAPILANDIRMA NOKTASI: Data klasörünün yolu yalnızca aşağıdaki satırdır.
-- Başka bir bilgisayarda çalıştırırken SADECE bu satırı değiştirin.
-- ============================================================================
DECLARE @Yol NVARCHAR(260) = N'C:\veritaban_proje\Data\';

-- NOT: BULK INSERT, değişkeni değil sabit yazılmış yolu kabul eder.
-- Bu yüzden çalıştırılacak SQL metni @Yol'dan kurulur (QUOTENAME tırnaklar).
-- Yol bilgisi yine de tek yerdedir: @Yol.
DECLARE @Sql NVARCHAR(800);

-- Eski kaynak veri varsa temizle (kaynak tablolarda FK yoktur, güvenlidir)
TRUNCATE TABLE dbo.tblMakes;
TRUNCATE TABLE dbo.CarDetails;

-- Markalar kaynağı (411 satır)
SET @Sql = N'BULK INSERT dbo.tblMakes FROM ' + QUOTENAME(@Yol + N'tblMakes.csv', '''')
         + N' WITH (FORMATFILE = ' + QUOTENAME(@Yol + N'tblMakes.fmt', '''') + N', CODEPAGE = ''65001'', TABLOCK)';
EXEC (@Sql);

-- Araç kaynağı (311.442 satır)
SET @Sql = N'BULK INSERT dbo.CarDetails FROM ' + QUOTENAME(@Yol + N'CarDetails.csv', '''')
         + N' WITH (FORMATFILE = ' + QUOTENAME(@Yol + N'CarDetails.fmt', '''') + N', CODEPAGE = ''65001'', TABLOCK)';
EXEC (@Sql);

SELECT N'tblMakes' AS Tablo, COUNT(*) AS SatirSayisi FROM dbo.tblMakes
UNION ALL
SELECT N'CarDetails', COUNT(*) FROM dbo.CarDetails;
GO
