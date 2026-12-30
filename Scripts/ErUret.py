# ER_Diagram.pdf uretimi: sema gercek veritabanindan (sys.*) okunur, elle cizilmez.
# Calistirma: python Scripts\ErUret.py   (AracAnalizDB bagli olmali)
# Cikti: ER_Diagram.pdf (kok dizin), A3 yatay, kardinaliteli.
import subprocess
import sys

from reportlab.lib.pagesizes import A3, landscape
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

pdfmetrics.registerFont(TTFont("Arial", r"C:\Windows\Fonts\arial.ttf"))
pdfmetrics.registerFont(TTFont("Arial-Bold", r"C:\Windows\Fonts\arialbd.ttf"))

TABLOLAR = [
    "Markalar", "Modeller", "Araclar", "FiyatGecmisi",
    "AltModeller", "DonanimPaketleri", "Motorlar", "KasaTipleri",
    "YakitTipleri", "CekisTipleri", "Bolgeler", "AracBolgeleri",
]

# (x, y_ustten, genislik) - sayfa A3 yatay: 420 x 297 mm
YERLESIM = {
    "Markalar": (36, 78, 225),
    "Modeller": (285, 78, 270),
    "Araclar": (580, 78, 320),
    "FiyatGecmisi": (925, 78, 230),
    "AltModeller": (36, 330, 225),
    "DonanimPaketleri": (285, 330, 270),
    "Motorlar": (580, 360, 320),
    "KasaTipleri": (925, 330, 230),
    "YakitTipleri": (285, 580, 270),
    "Bolgeler": (36, 580, 225),
    "AracBolgeleri": (580, 640, 320),
    "CekisTipleri": (925, 580, 230),
}


def sorgula(sorgu):
    out = subprocess.run(
        ["sqlcmd", "-S", r".\SQLEXPRESS", "-E", "-d", "AracAnalizDB",
         "-Q", sorgu, "-W", "-h", "-1", "-s", "|"],
        capture_output=True, text=True, timeout=300,
    )
    satirlar = []
    for satir in out.stdout.splitlines():
        if "rows affected" in satir or not satir.strip():
            continue
        satirlar.append([p.strip() for p in satir.split("|")])
    return satirlar


def semayi_oku():
    # Kolonlar: tablo|kolon|tip|nullable(0/1)
    kolon_sorgu = """
    SELECT t.name, c.name,
      CASE
        WHEN ty.name = 'nvarchar' THEN 'nvarchar(' + CAST(c.max_length/2 AS VARCHAR) + ')'
        WHEN ty.name = 'decimal' THEN 'decimal(' + CAST(c.precision AS VARCHAR) + ',' + CAST(c.scale AS VARCHAR) + ')'
        WHEN ty.name = 'datetime2' THEN 'datetime2(0)'
        ELSE ty.name
      END,
      CASE WHEN c.is_nullable = 1 THEN '1' ELSE '0' END
    FROM sys.tables t
    JOIN sys.columns c ON c.object_id = t.object_id
    JOIN sys.types ty ON ty.user_type_id = c.user_type_id
    WHERE t.name IN ({})
    ORDER BY t.name, c.column_id
    """.format(",".join(f"N'{t}'" for t in TABLOLAR))

    pk_sorgu = """
    SELECT OBJECT_NAME(ic.object_id), c.name
    FROM sys.index_columns ic
    JOIN sys.indexes i ON i.index_id = ic.index_id AND i.object_id = ic.object_id AND i.is_primary_key = 1
    JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
    """

    fk_sorgu = """
    SELECT OBJECT_NAME(fkc.parent_object_id), pc.name, OBJECT_NAME(fkc.referenced_object_id), rc.name
    FROM sys.foreign_keys fk
    JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
    JOIN sys.columns pc ON pc.object_id = fkc.parent_object_id AND pc.column_id = fkc.parent_column_id
    JOIN sys.columns rc ON rc.object_id = fkc.referenced_object_id AND rc.column_id = fkc.referenced_column_id
    """

    sayi_sorgu = """
    SELECT t.name, SUM(ps.rows)
    FROM sys.tables t
    JOIN sys.partitions ps ON ps.object_id = t.object_id AND ps.index_id IN (0, 1)
    WHERE t.name IN ({})
    GROUP BY t.name
    """.format(",".join(f"N'{t}'" for t in TABLOLAR))

    kolonlar = {t: [] for t in TABLOLAR}
    for tablo, kolon, tip, nullable in sorgula(kolon_sorgu):
        kolonlar[tablo].append({"ad": kolon, "tip": tip, "nullable": nullable == "1"})

    pkler = {}
    for tablo, kolon in sorgula(pk_sorgu):
        pkler.setdefault(tablo, set()).add(kolon)

    fkler = []  # (cocukTablo, cocukKolon, ebeveynTablo, ebeveynKolon)
    for ct, cc, et, ec in sorgula(fk_sorgu):
        fkler.append((ct, cc, et, ec))

    sayilar = {}
    for satir in sorgula(sayi_sorgu):
        if len(satir) == 2:
            sayilar[satir[0]] = int(satir[1].replace(".", "").replace(",", ""))
    return kolonlar, pkler, fkler, sayilar


def kutu_yuksekligi(kolon_sayisi):
    return 26 + kolon_sayisi * 13.5 + 8


def main():
    kolonlar, pkler, fkler, sayilar = semayi_oku()
    fk_kolonlar = {(ct, cc) for ct, cc, _et, _ec in fkler}
    # Hangi tabloda hangi FK var (ok etiketi icin ebeveyn -> cocuk)
    fk_bilgi = {}
    for ct, cc, et, ec in fkler:
        cocuk_kolon = next(k for k in kolonlar[ct] if k["ad"] == cc)
        fk_bilgi[(et, ct)] = 0 if cocuk_kolon["nullable"] else 1

    genislik, yukseklik_sayfa = landscape(A3)
    c = canvas.Canvas("ER_Diagram.pdf", pagesize=landscape(A3))
    c.setTitle("AracAnalizDB - ER Diyagrami")
    c.setAuthor("Araç Teknik Analiz ve Piyasa Platformu")

    # Baslik
    c.setFillColorRGB(0.07, 0.07, 0.18)
    c.setFont("Arial-Bold", 20)
    c.drawString(36, yukseklik_sayfa - 38, "Araç Teknik Analiz ve Piyasa Platformu — ER Diyagramı")
    c.setFont("Arial", 11)
    c.setFillColorRGB(0.35, 0.36, 0.42)
    c.drawString(36, yukseklik_sayfa - 58,
                 "Veritabanı: AracAnalizDB (SQL Server)  •  12 tablo, 3NF  •  PK = birincil anahtar, FK = yabancı anahtar, ? = boş olabilir (NULL)")
    c.setStrokeColorRGB(0.55, 0.5, 0.95)
    c.setLineWidth(1.5)
    c.line(36, yukseklik_sayfa - 66, genislik - 36, yukseklik_sayfa - 66)

    # Kutu konumlari (ustten mesafe -> alttan y'ye ceviririz)
    kutular = {}
    for tablo, (x, y_ust, w) in YERLESIM.items():
        h = kutu_yuksekligi(len(kolonlar[tablo]))
        y = yukseklik_sayfa - y_ust - h
        kutular[tablo] = (x, y, w, h)

    #baglantilar: ebeveyn sag kenar -> dirsek -> cocuk sol kenar (veya tersi)
    c.setStrokeColorRGB(0.45, 0.42, 0.75)
    c.setLineWidth(1.1)
    c.setFont("Arial-Bold", 8.5)
    for ct, cc, et, ec in fkler:
        if et not in kutular or ct not in kutular:
            continue
        ex, ey, ew, eh = kutular[et]
        cx, cy, cw, ch = kutular[ct]
        # Ebeveyn merkezden cocuk merkeze: once yatay cikis, sonra dikey, sonra yatay giris
        bas_x, bas_y = ex + ew, ey + eh / 2
        son_x, son_y = cx, cy + ch / 2
        if cx < ex:  # cocuk solda ise yonu cevir
            bas_x, bas_y = ex, ey + eh / 2
            son_x, son_y = cx + cw, cy + ch / 2
        orta_x = (bas_x + son_x) / 2
        p = c.beginPath()
        p.moveTo(bas_x, bas_y)
        p.lineTo(orta_x, bas_y)
        p.lineTo(orta_x, son_y)
        p.lineTo(son_x, son_y)
        c.drawPath(p, stroke=1, fill=0)
        # Kardinalite etiketleri kutulardan SONRA, ayri dongude cizilir (asagida).

    # Kutular
    for tablo in TABLOLAR:
        x, y, w, h = kutular[tablo]
        # Govde
        c.setFillColorRGB(1, 1, 1)
        c.setStrokeColorRGB(0.55, 0.5, 0.95)
        c.setLineWidth(1.2)
        c.roundRect(x, y, w, h, 6, stroke=1, fill=1)
        # Baslik
        c.setFillColorRGB(0.24, 0.20, 0.55)
        c.roundRect(x, y + h - 26, w, 26, 6, stroke=0, fill=1)
        c.rect(x, y + h - 32, w, 8, stroke=0, fill=1)  # koseleri duzgunlestir
        c.setFillColorRGB(1, 1, 1)
        c.setFont("Arial-Bold", 13)
        baslik = f"{tablo}  ({sayilar.get(tablo, 0):,} satir)".replace(",", ".")
        c.drawCentredString(x + w / 2, y + h - 18, baslik)
        # Kolonlar
        c.setFont("Arial", 9.5)
        yy = y + h - 44
        for kolon in kolonlar[tablo]:
            rozet = ""
            if kolon["ad"] in pkler.get(tablo, set()):
                rozet = "PK"
            elif (tablo, kolon["ad"]) in fk_kolonlar:
                rozet = "FK"
            c.setFillColorRGB(0.12, 0.12, 0.22)
            c.drawString(x + 10, yy, kolon["ad"])
            c.setFillColorRGB(0.45, 0.46, 0.55)
            c.drawRightString(x + w - 10 - (34 if rozet else 0), yy, kolon["tip"] + ("?" if kolon["nullable"] else ""))
            if rozet:
                c.setFillColorRGB(0.85, 0.25, 0.55)
                c.setFont("Arial-Bold", 8.5)
                c.drawRightString(x + w - 8, yy, rozet)
                c.setFont("Arial", 9.5)
            yy -= 13.5

    # Kardinalite etiketleri: kutularin USTUNE, beyaz arkaplanla (okunabilir kalsin)
    c.setFont("Arial-Bold", 8.5)
    for ct, cc, et, ec in fkler:
        if et not in kutular or ct not in kutular:
            continue
        ex, ey, ew, eh = kutular[et]
        cx, cy, cw, ch = kutular[ct]
        bas_x = ex + ew if cx >= ex else ex
        bas_y = ey + eh / 2
        son_x = cx if cx >= ex else cx + cw
        son_y = cy + ch / 2
        # Etiket dikey koridorun ortasina (iki kutu arasindaki bos alana) konur
        lx = (bas_x + son_x) / 2
        ly = (bas_y + son_y) / 2 + 10
        cocuk_min = 0 if next(k for k in kolonlar[ct] if k["ad"] == cc)["nullable"] else 1
        etiket = f"1 : {cocuk_min}..n"
        gen = c.stringWidth(etiket, "Arial-Bold", 8.5)
        c.setFillColorRGB(1, 1, 1)
        c.rect(lx - gen / 2 - 3, ly - 3, gen + 6, 12, stroke=0, fill=1)
        c.setFillColorRGB(0.30, 0.24, 0.65)
        c.drawCentredString(lx, ly, etiket)

    # Alt bilgi: cok-cok iliski aciklamasi + kaynak notu
    c.setFillColorRGB(0.35, 0.36, 0.42)
    c.setFont("Arial", 10)
    c.drawString(36, 22,
                 "Çok-çok ilişki: Araclar <-> Bolgeler, AracBolgeleri köprü tablosu üzerinden (PK: YmmID+BolgeID).  "
                 "* işareti kullanılmaz; ? işareti NULL olabilir demektir. Kısitlar TumKodlar.sql Bölüm 2'de tanımlıdır.")
    c.drawRightString(genislik - 36, 22, "Otomatik üretim: Scripts/ErUret.py (sys.* şema sorguları)")

    c.showPage()
    c.save()
    print("ER_Diagram.pdf yazildi")


if __name__ == "__main__":
    main()
