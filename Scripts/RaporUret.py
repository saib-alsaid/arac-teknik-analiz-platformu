# Project_Report.pdf uretimi (docx Bolum 12).
# Calistirma: python Scripts\ErUret.py && python Scripts\RaporUret.py
# Font: Arial (Turkce karakterler dogru cikar).
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from ErUret import semayi_oku  # noqa: E402

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

pdfmetrics.registerFont(TTFont("Arial", r"C:\Windows\Fonts\arial.ttf"))
pdfmetrics.registerFont(TTFont("Arial-Bold", r"C:\Windows\Fonts\arialbd.ttf"))
pdfmetrics.registerFontFamily("Arial", normal="Arial", bold="Arial-Bold", italic="Arial", boldItalic="Arial-Bold")

KOK = Path(__file__).resolve().parent.parent

styles = getSampleStyleSheet()
h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Arial-Bold", fontSize=16,
                    leading=20, textColor=colors.HexColor("#1B1650"), spaceBefore=16, spaceAfter=8)
h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontName="Arial-Bold", fontSize=12.5,
                    leading=16, textColor=colors.HexColor("#2A2470"), spaceBefore=12, spaceAfter=6)
govde = ParagraphStyle("Govde", parent=styles["Normal"], fontName="Arial", fontSize=10.5,
                       leading=15.5, alignment=4, spaceAfter=6)
madde = ParagraphStyle("Madde", parent=govde, leftIndent=14, bulletIndent=4, spaceAfter=3)
kod = ParagraphStyle("Kod", parent=styles["Code"], fontName="Courier", fontSize=7.2,
                     leading=9.2, leftIndent=6, rightIndent=6, textColor=colors.HexColor("#22223A"))
kapak_baslik = ParagraphStyle("KapakBaslik", parent=styles["Title"], fontName="Arial-Bold",
                              fontSize=26, leading=32, textColor=colors.HexColor("#1B1650"))
kapak_alt = ParagraphStyle("KapakAlt", parent=styles["Normal"], fontName="Arial", fontSize=13,
                           leading=19, alignment=1, textColor=colors.HexColor("#4A4A66"))


def p(metin, stil=govde):
    return Paragraph(metin, stil)


def mad(metin):
    return Paragraph(metin, madde, bulletText="•")


def tabla(hucreler, genislikler, baslik_renk="#2A2470", font=9):
    t = Table(hucreler, colWidths=genislikler, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(baslik_renk)),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Arial-Bold"),
        ("FONTNAME", (0, 1), (-1, -1), "Arial"),
        ("FONTSIZE", (0, 0), (-1, -1), font),
        ("LEADING", (0, 0), (-1, -1), font + 3),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#B9BCE0")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#EFF0FA")]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return t


def sorgulari_oku():
    metin = (KOK / "TumKodlar.sql").read_text(encoding="utf-8")
    bas = metin.index("7. İLERİ DÜZEY")
    bit = metin.index("8. SON KONTROL")
    bolum = metin[bas:bit]
    basliklar = list(re.finditer(r"--\s*Sorgu\s+(\d+):\s*(.+)", bolum))
    sonuc = []
    for i, b in enumerate(basliklar):
        blok = bolum[b.start(): basliklar[i + 1].start() if i + 1 < len(basliklar) else len(bolum)]
        amac = ""
        teknik = ""
        sql_satir = []
        basladi = False
        for satir in blok.split("\n"):
            duz = satir.strip()
            if not basladi:
                if duz.startswith("-- Amaç:"):
                    amac = duz.split(":", 1)[1].strip()
                elif duz.startswith("-- Teknik:"):
                    teknik = duz.split(":", 1)[1].strip()
                if duz == "" or duz.startswith("--"):
                    continue
                basladi = True
            if duz == "GO":
                continue
            sql_satir.append(satir.rstrip("\r"))
        sonuc.append({
            "id": int(b.group(1)), "ad": b.group(2).strip(),
            "amac": amac, "teknik": teknik, "sql": "\n".join(sql_satir).strip(),
        })
    return sonuc


def test_satirlari_oku():
    satirlar = []
    for satir in (KOK / "docs" / "TEST.md").read_text(encoding="utf-8").splitlines():
        if re.match(r"\|\s*T\d+\s*\|", satir):
            hucreler = [h.strip() for h in satir.strip().strip("|").split("|")]
            if len(hucreler) == 6:
                satirlar.append(hucreler)
    return satirlar


def alt_bilgi(canvas, doc):
    canvas.saveState()
    canvas.setFont("Arial", 8)
    canvas.setFillColor(colors.HexColor("#6A6A85"))
    canvas.drawString(2 * cm, 1.1 * cm, "Araç Teknik Analiz ve Piyasa Platformu — Proje Raporu")
    canvas.drawRightString(A4[0] - 2 * cm, 1.1 * cm, f"Sayfa {doc.page}")
    canvas.restoreState()


def insa_et(histogram_yok=False):
    kolonlar, pkler, fkler, sayilar = semayi_oku()
    sorgular = sorgulari_oku()
    testler = test_satirlari_oku()

    hikaye = []

    # ---- Kapak ----
    hikaye += [Spacer(1, 4.2 * cm)]
    hikaye.append(p("VERİTABANI YÖNETİM SİSTEMLERİ DERSİ", kapak_alt))
    hikaye.append(Spacer(1, 0.5 * cm))
    hikaye.append(p("Araç Teknik Analiz<br/>ve Piyasa Platformu", kapak_baslik))
    hikaye.append(Spacer(1, 0.7 * cm))
    hikaye.append(p("İlişkisel veritabanı tasarımı (3NF), SQL analizleri ve web tabanlı dashboard uygulaması", kapak_alt))
    hikaye.append(Spacer(1, 2.2 * cm))
    hikaye.append(tabla([
        ["Grup üyeleri", "SAİB ALSAEİD (241041121)", "MOHAMED NABIH ALLUŞ (241046022)"],
        ["Okul / bölüm", "İstanbul Gedik Üniversitesi", "Bilgisayar / Yazılım Mühendisliği"],
        ["Ders sorumlusu", "BURCU BEKTAŞ GÜNEŞ", "Veritabanı Yönetim Sistemleri"],
        ["Veri kaynağı", "programmingadvices.com/p/17-database-sql-practice", "Global eCom — Vehicle Databases (globalecom.net/vehicle-databases)"],
    ], [4.2 * cm, 6.5 * cm, 6.5 * cm]))
    hikaye.append(Spacer(1, 1.2 * cm))
    hikaye.append(p("Fiyat verisi sentetik demo verisidir; ayrıntı Bölüm 5'tedir. Bu rapor, proje kodlarıyla "
                    "birebir aynı bilgileri içerir.",
                    ParagraphStyle("kapaknot", parent=kapak_alt, fontSize=10)))
    hikaye.append(PageBreak())

    # ---- 1. Proje tanimi ----
    hikaye.append(p("1. Proje Tanımı: Amaç, Kapsam, Problem ve İhtiyaç Analizi", h1))
    hikaye.append(p("<b>Problem:</b> Araç kataloğu verisi düz listeler hâlinde durduğunda marka, gövde tipi, "
                    "çekiş ve yakıt gibi boyutlarda anlamlı karşılaştırmalar yapmak, tutarlı sorgular yazmak ve "
                    "bu sonuçları herkesin görebileceği bir arayüzle sunmak gerekir. Ham kaynak tek geniş tablodur; "
                    "bölge bilgisi tek metin alanında çoklu değer taşır ve fiyat geçmişi hiç yoktur."))
    hikaye.append(p("<b>Amaç:</b> Ham katalog verisini 3NF ilişkisel bir veritabanına aktarıp temizlemek, "
                    "SQL ile en az 10 ileri düzey analiz problemi çözmek ve sonuçları web dashboard'ı üzerinden "
                    "dinamik olarak göstermek; yazma işlemlerini de aynı ekrandan, kurallarına uygun yapmak."))
    hikaye.append(p("<b>Kapsam:</b> 12 tablolu 3NF şema, kaynak veriden otomatik aktarım ve temizleme, "
                    f"3 view, {len(sorgular)} parametreli analiz sorgusu, ASP.NET Core API, React dashboard (7 sayfa), "
                    "13 canlı iş kuralı denemesi, otomatik testler ve bu rapor."))
    hikaye.append(p("<b>İhtiyaç analizi:</b> (i) Marka/model/arac hiyerarşisi ve boyut tablolarıyla tekrar önleme, "
                    "(ii) çok-çok bölge ilişkisinin köprü tabloyla doğru modellenmesi, (iii) dönem bazlı fiyat "
                    "analizleri için zaman serisi, (iv) 311 bin satırda sunucu tarafı sayfalama ve filtreleme, "
                    "(v) SQL metinlerinin tek kaynaktan (TumKodlar.sql) beslenmesi."))
    hikaye.append(p("2. Kullanılan Teknolojiler", h1))
    hikaye.append(tabla([
        ["Katman", "Teknoloji", "Not"],
        ["Veritabanı", "SQL Server (Express, AracAnalizDB)", "12 tablo, 3 view, kısıtlar ve indeksler TumKodlar.sql içindedir"],
        ["Backend", "ASP.NET Core (.NET 10) + Dapper", "Parametreli sorgular; serbest SQL yoktur"],
        ["Frontend", "React + Vite (JavaScript)", "Sayfalar: Ana Panel, Markalar, Fiyat, Katalog, Veri, SQL, Kurallar"],
        ["Görsellestirme", "Apache ECharts", "Alan, donut, çubuk, ısı haritası ve histogram grafikleri"],
        ["Test", "Python (urllib) + sqlcmd", "ApiTest (49), TestYazma (65), TestIndexView (6) kontrol"],
    ], [3.2 * cm, 5.2 * cm, 8.8 * cm]))
    hikaye.append(Spacer(1, 0.3 * cm))
    hikaye.append(p("Tasarım dili, proje klasöründeki kısa ekran kaydından (Starloom şablonu) alınmıştır: "
                    "lacivert zemin, mor/cyan/pembe ışıma, cam kartlar ve yüzen kenar çubuğu. "
                    "Videodaki kullanıcı/sipariş/fotoğraf gibi olmayan veriler uydurulmamış; "
                    "yerlerine gerçek katalog karşılıkları konmuştur (bkz. Bölüm 7)."))

    # ---- 3. Sistem gereksinimleri ve iş kuralları ----
    hikaye.append(p("3. Sistem Gereksinimleri ve İş Kuralları", h1))
    hikaye.append(p("Sistem; dashboard istatistiklerini, filtreli/sayfalı katalog listesini, parametreli SQL "
                    "sorgularını, CRUD ekranlarını ve iş kuralı denemelerini tek web uygulamasında sunar. "
                    "Tüm sayılar ve grafikler API üzerinden veritabanından gelir; sabit veri yoktur. "
                    "Tarih filtreleri bugüne değil, verideki en son döneme (2026-09-01) göre göreldir."))
    hikaye.append(p("Aşağıdaki 13 kural veritabanı kısıtlarıyla zorlanır ve İş Kuralları sayfasından "
                    "canlı denenir. Her deneme transaction içinde koşup ROLLBACK ile geri alınır:"))
    kural_satirlari = [
        ["1", "Yıl 1900-2030", "CHECK (Araclar.Yil)"],
        ["2", "Kapı sayısı 1-8", "CHECK (Araclar.KapiSayisi)"],
        ["3", "Fiyat > 0", "CHECK (FiyatGecmisi.TahminiFiyat)"],
        ["4", "Marka adı benzersiz", "UNIQUE (Markalar.MarkaAdi)"],
        ["5", "Model adı marka içinde benzersiz", "UNIQUE (Modeller.MarkaID, ModelAdi)"],
        ["6", "Araç+tarih tek fiyat", "UNIQUE (FiyatGecmisi.YmmID, Tarih)"],
        ["7", "Motor imzası benzersiz", "UNIQUE (Motorlar.MotorImzasi)"],
        ["8", "Araç modele bağlı", "FOREIGN KEY (Araclar.ModelID)"],
        ["9", "Fiyat araca bağlı", "FOREIGN KEY (FiyatGecmisi.YmmID)"],
        ["10", "Araç-bölge çifti tek", "PRIMARY KEY (AracBolgeleri)"],
        ["11", "Marka adı zorunlu", "NOT NULL (Markalar.MarkaAdi)"],
        ["12", "Motor hacmi pozitif", "CHECK (Motorlar.MotorHacmiCC)"],
        ["13", "Fiyat kaynağı varsayılanı", "DEFAULT (FiyatGecmisi.Kaynak = 'Analiz_Verisi')"],
    ]
    hikaye.append(tabla([["No", "Kural", "Zorlayan kısıt"]] + kural_satirlari,
                          [1.2 * cm, 7.5 * cm, 8.5 * cm]))

    # ---- 4. Veri kaynaklari ----
    hikaye.append(p("4. Veri Kaynakları, Toplama Yöntemi ve Sentetik Fiyat Verisi", h1))
    hikaye.append(p("Veri, ekip üyesinin takip ettiği çevrim içi SQL uygulama kursu aracılığıyla elde edilmiştir: "
                    "programmingadvices.com/p/17-database-sql-practice. Özgün veri kaynağı: Global eCom — "
                    "Vehicle Databases (globalecom.net/vehicle-databases). Bu ticari bir veri ürünüdür ve lisans "
                    "şartları yeniden dağıtımını kısıtlar; veri yalnızca eğitim amacıyla kullanılmıştır. Ham veri iki tablodur: "
                    "<b>CarDetails</b> (311.442 araç satırı) ve <b>tblMakes</b> (411 marka). "
                    "Aktarım kodu TumKodlar.sql Bölüm 3'tedir; kaynak CSV'ler Data/ altındadır ve "
                    "Scripts/VeriYukle.sql ile (tek @Yol ayarıyla) geri yüklenebilir."))
    hikaye.append(p("Temizleme kuralları (gerçek sayılarla doğrulandı):"))
    for m in [
        "<b>ymm_id</b> metin ama tamamen sayısaldır; BIGINT'e çevrilir.",
        "<b>Yıl dışlaması:</b> 1900 öncesi 5 satır (1896-1899) Araclar'a alınmaz; boyutlar tüm kaynaktan doldurulur.",
        "<b>Kapı sayısı:</b> NumDoors 1-8 dışındaysa NULL olur (0 olan 1.252 satır dahil).",
        "<b>Region:</b> '1|2' gibi çoklu değer STRING_SPLIT ile AracBolgeleri'ne parçalanır (484.819 bağlantı).",
        "<b>Motor imzası:</b> Engine|Blok|SilindirTipi|CC|SilindirSayısı birleşik anahtardır (CC yoksa boş alan).",
        "<b>'N/A' değerleri</b> boyut değeri olarak korunur; arayüzde 'Bilinmiyor (N/A)' gösterilir.",
    ]:
        hikaye.append(mad(m))
    hikaye.append(Spacer(1, 0.2 * cm))
    hikaye.append(p("<b>Önemli — Fiyat verisi sentetiktir.</b> FiyatGecmisi (20.000 kayıt) gerçek piyasa verisi "
                    "<b>değildir</b>. Fiyatlar araç kimliğinden türetilen formülle üretilmiş sentetik demo verisidir; "
                    "yalnızca SQL tekniklerini (trend, karşılaştırma, % değişim, histogram) göstermek için vardır. "
                    "Kapsamı yalnızca <b>model yılları 1975-2004</b> olan 5.000 araçtır (araç başına 4 dönem: "
                    "2025-03-01, 2025-09-01, 2026-03-01, 2026-09-01). Marka, motor veya yakıt tipi arasındaki "
                    "fiyat farkları <b>gerçek piyasa sonucu değildir</b> ve öyle sunulmamalıdır."))
    hikaye.append(p("Üretim formülü (veriden çözüldü ve 20.000 satırın tamamında birebir doğrulandı):"))
    hikaye.append(Paragraph(
        "fark&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;= (YmmID - 73890000) % 45000<br/>"
        "Fiyat = 12000 + 0.92 * fark + donemNo * 0.04 * fark&nbsp;&nbsp;(donemNo: 0, 1, 2, 3)<br/>"
        "Secim&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;= Yil 1975-2004 icinde YmmID sirasiyla ilk 5.000 arac",
        ParagraphStyle("formul", parent=kod, fontSize=9, leading=13,
                       borderPadding=(8, 8, 8), backColor=colors.HexColor("#FFF4E0"))))
    hikaye.append(p("Özgün üretim kodu repoda yoktur; yukarıdaki formül veriden tersine mühendislikle çıkarılmış "
                    "ve tüm satırlarda kanıtlanmıştır. Arayüzde fiyat içeren sayfalarda tek satırlık bir sentetik "
                    "uyarı bandı görünür (ayrıntısı Detay ile açılır); "
                    "para birimi sembolü kullanılmaz (sayılar sembolsüzdür)."))

    # ---- 5. Veritabani tasarimi ----
    hikaye.append(p("5. Veritabanı Tasarımı: ER Diyagramı, Tablolar, İlişkiler ve Normalizasyon", h1))
    hikaye.append(p("Şema 12 tablodan oluşur ve 3NF'dedir. ER diyagramının basılabilir hâli ER_Diagram.pdf "
                    "dosyasındadır (Scripts/ErUret.py ile gerçek şemadan üretilir). Önizleme:"))
    er_png = KOK / "docs" / "er_onizleme.png"
    if er_png.exists():
        hikaye.append(Image(str(er_png), width=17.2 * cm, height=12.17 * cm))
        hikaye.append(p("Şekil: ER diyagramı önizlemesi (tam hâli ER_Diagram.pdf, A3 yatay).", kapak_alt))
    tablo_satirlari = [["Tablo", "Satır sayısı", "Rol"]]
    roller = {
        "Markalar": "Marka boyutları (kimlik kaynak tablodan korunur)",
        "Modeller": "Markaya bağlı modeller",
        "AltModeller": "Alt model boyutları",
        "DonanimPaketleri": "Donanım (Trim) boyutları",
        "KasaTipleri": "Gövde tipi boyutları",
        "CekisTipleri": "Çekiş tipi boyutları",
        "YakitTipleri": "Yakıt tipi boyutları",
        "Motorlar": "Motor özellikleri (birleşik imza ile tekil)",
        "Araclar": "Merkez araç tablosu (YmmID)",
        "Bolgeler": "3 bölge (sabit)",
        "AracBolgeleri": "Araç-bölge köprüsü (çok-çok)",
        "FiyatGecmisi": "Sentetik dönem fiyatları (bkz. Bölüm 4)",
    }
    for t in TABLOLAR_SIRA:
        tablo_satirlari.append([t, f"{sayilar.get(t, 0)}", roller.get(t, "")])
    hikaye.append(tabla(tablo_satirlari, [4.2 * cm, 3.4 * cm, 9.6 * cm]))
    hikaye.append(p("İlişkiler (bire çok, çok-çok):", h2))
    for ct, cc, et, ec in fkler:
        cocuk_kolon = next(k for k in kolonlar[ct] if k["ad"] == cc)
        kart = "0..n" if cocuk_kolon["nullable"] else "1..n"
        hikaye.append(mad(f"<b>{et}</b> 1 : {kart} <b>{ct}</b> ({cc} → {ec})"))
    hikaye.append(mad("<b>Araclar — Bolgeler:</b> çok-çok ilişki AracBolgeleri üzerinden (PK: YmmID + BolgeID). "
                      "Bir araç birden çok bölgede olabilir; bölge payları bağlantı sayısı üzerinden hesaplanır."))

    hikaye.append(p("Normalizasyon", h2))
    for m in [
        "<b>1NF:</b> Region alanındaki '1|2' gibi çoklu değer parçalanarak AracBolgeleri'ne taşındı; her hücre tek değerdir.",
        "<b>2NF/3NF:</b> Marka, model, kasa, çekiş, yakıt, motor gibi tekrar eden özellikler boyut tablolarına alındı; "
        "Araclar yalnızca kimlikleri (FK) ve araca özgü alanları (yıl, kapı, gösterim adı) taşır.",
        "<b>Köprü tablosu:</b> Çok-çok ilişki, bileşik PK ile yinelenen çiftleri engeller.",
        "<b>Motor imzası:</b> Aynı motorun farklı yazımlarını tek satırda birleştiren bileşik iş anahtarıdır; "
        "motor özellikleri yine ayrı kolonlarda tutulur (imza, kimlik görevindedir).",
    ]:
        hikaye.append(mad(m))

    hikaye.append(p("Veri Sözlüğü", h2))
    hikaye.append(p("Aşağıdaki sözlük veritabanındaki gerçek kolonlardan üretilmiştir "
                    "(PK: birincil anahtar, FK: yabancı anahtar, NULL: boş olabilir)."))
    for t in TABLOLAR_SIRA:
        hikaye.append(p(f"{t} ({sayilar.get(t, 0)} satır)", h2))
        satirlar = [["Kolon", "Tip", "NULL", "Anahtar"]]
        for kol in kolonlar[t]:
            anahtar = []
            if kol["ad"] in pkler.get(t, set()):
                anahtar.append("PK")
            if any(ct == t and cc == kol["ad"] for ct, cc, _e, _ec in fkler):
                anahtar.append("FK")
            satirlar.append([kol["ad"], kol["tip"], "evet" if kol["nullable"] else "hayır", ", ".join(anahtar) or "—"])
        hikaye.append(tabla(satirlar, [5.2 * cm, 4.2 * cm, 2.6 * cm, 5.2 * cm], font=8.5))
        hikaye.append(Spacer(1, 0.15 * cm))

    # ---- 6. SQL sorgulari ----
    hikaye.append(p("6. SQL Sorguları ve İleri Düzey Problem Çözümleri", h1))
    hikaye.append(p(f"TumKodlar.sql Bölüm 6'da 3 view, Bölüm 7'de {len(sorgular)} analiz sorgusu bulunur. Her sorgu "
                    "dosyada amaç ve teknik yorumuyla yer alır; SQL sayfası bu sorguları dosyanın kendisinden "
                    "okur. Parametreler dosya başındaki DECLARE değerlerinden gelir ve Dapper ile bağlanır."))
    hikaye.append(tabla([
        ["Teknik (docx Bölüm 6)", "Asgari", "Dosyadaki"],
        ["INSERT / UPDATE / DELETE", "5 / 5 / 5", "19 / 5 / 6 ifade"],
        ["WHERE / ORDER BY", "5 / 3", "66 / 18"],
        ["DISTINCT", "3", "14 (SELECT DISTINCT 9)"],
        ["LIKE, BETWEEN, IN (toplam)", "5", "15 + 10 + 3"],
        ["INNER JOIN / LEFT JOIN / 3+ tablo JOIN", "5 / 3 / 3", "35 / 18 / 10 sorguda"],
        ["GROUP BY / HAVING", "5 / 3", "10 / 4"],
        ["COUNT, SUM, AVG, MIN, MAX", "her birinden 1", "29 / 1 / 9 / 4 / 6"],
        ["Alt sorgu / Korelasyonlu alt sorgu", "5 / 2", "8 / 3"],
        ["CASE WHEN / View", "3 / 3", "3 sorguda / 3 view"],
    ], [7.0 * cm, 3.4 * cm, 6.8 * cm]))
    for s in sorgular:
        hikaye.append(p(f"Sorgu {s['id']}: {s['ad']}", h2))
        hikaye.append(p(f"<b>Amaç:</b> {s['amac']} &nbsp; <b>Teknik:</b> {s['teknik']}"))
        sql_esc = s["sql"].replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        hikaye.append(Paragraph(sql_esc.replace("\n", "<br/>"),
                                ParagraphStyle(f"kod{s['id']}", parent=kod, fontSize=7.8, leading=10.5,
                                               borderPadding=(7, 7, 7), backColor=colors.HexColor("#F2F3FC"))))

    # ---- 7. Web uygulamasi ----
    hikaye.append(p("7. Web Uygulaması, Dashboard ve Ekran Görüntüleri", h1))
    hikaye.append(p("Uygulama 7 sayfadan oluşur: Ana Panel, Markalar ve Bölgeler, Fiyat Analizi, "
                    "Araç Kataloğu, Veri Yönetimi, SQL Sorguları ve İş Kuralları. "
                    "Tasarım, proje videosundaki şablona yaklaştırılmıştır; verisi olmayan öğeler "
                    "(dünya haritası, ürün fotoğrafları, kullanıcılar) yerine gerçek karşılıklar kullanılmıştır."))
    ekranlar = [
        ("01-ana-panel.png", "Ana Panel: 6 KPI, fiyat trendi (sentetik uyarısıyla), çekiş donut'ı, son fiyatlar, ilk 10 marka ve bölge payı."),
        ("02-markalar.png", "Markalar ve Bölgeler: marka KPI'ları, bölge dağılımı, sıralama ve kasa x çekiş ısı haritası."),
        ("03-fiyat.png", "Fiyat Analizi: iki marka karşılaştırması, dönem değişimi ve histogram (sentetik uyarılarla)."),
        ("04-katalog.png", "Araç Kataloğu: filtreler ve sayfalı tablo; satır detayı penceresi açılır."),
        ("05-veri-yonetimi.png", "Veri Yönetimi: hedef veritabanı bandı ve marka/bölge/araç/fiyat CRUD sekmeleri."),
        ("06-sql.png", "SQL Sorguları: TumKodlar.sql'den okunan liste, kod görünümü ve parametreleriyle çalıştırma."),
        ("07-kurallar.png", "İş Kuralları: 13 kural kartı ve rollback'li canlı deneme sonuçları."),
    ]
    for dosya, aciklama in ekranlar:
        yol = KOK / "docs" / "ekran-goruntuleri" / dosya
        if yol.exists():
            hikaye.append(Image(str(yol), width=17.2 * cm, height=10.75 * cm))
            hikaye.append(p(aciklama, kapak_alt))
            hikaye.append(Spacer(1, 0.35 * cm))

    # ---- 8. Testler ----
    hikaye.append(p("8. Test Senaryoları ve Sonuçları", h1))
    hikaye.append(p(f"Ayrıntılı senaryo tablosu docs/TEST.md dosyasındadır ({len(testler)} senaryo; CRUD, filtreleme, "
                    "sorgulama, raporlama, hatalı giriş ve boş sonuç kapsanır). Otomatik testler toplam "
                    "120 kontrol koşar (ApiTest 49 + TestYazma 65 + TestIndexView 6) ve yazma testleri "
                    "yalnızca AracAnalizDB_Test üzerinde çalışır; sonunda satır sayıları değişmez."))
    test_tablosu = [["No", "Amaç", "İşlem", "Beklenen", "Gerçekleşen", "Sonuç"]]
    for t in testler:
        # TEST.md sutunlari: No | Amac | Islem | Beklenen | Gerceklesen | Sonuc
        test_tablosu.append([
            Paragraph(t[0], govde), Paragraph(t[1], govde), Paragraph(t[2], govde),
            Paragraph(t[3], govde), Paragraph(t[4], govde), Paragraph(t[5], govde),
        ])
    hikaye.append(tabla(test_tablosu, [1.15 * cm, 3.3 * cm, 4.25 * cm, 3.35 * cm, 3.8 * cm, 1.3 * cm], font=7.5))

    # ---- 9. Gorev dagilimi, sonuc, kaynakca ----
    hikaye.append(p("9. Görev Dağılımı, Sonuç ve Değerlendirme", h1))
    hikaye.append(p("<b>Görev dağılımı:</b> MOHAMED NABIH ALLUŞ — verinin temin edilmesi, tabloların ve "
                    "TumKodlar.sql dosyasının hazırlanması. SAİB ALSAEİD — dashboard ön yüzü (frontend), API "
                    "(backend) ve aralarındaki bağlantı. Ortak — ekip çalışması ile bütünleştirme ve projenin "
                    "gözden geçirilmesi. <b>Yapay zekâ kullanımı:</b> Kod geliştirmede OpenCode, rapor "
                    "hazırlığında Claude araçlarından destek alınmıştır; kodların anlaşılması ve açıklanması "
                    "ekip üyelerinin sorumluluğundadır."))
    hikaye.append(p(f"<b>Sonuç:</b> Ham katalog verisi 3NF şemaya aktarılmış; {len(sorgular)} parametreli analiz sorgusu, "
                    "izlenebilir tek-kaynak SQL sayfası, CRUD ekranları ve 13 canlı iş kuralı denemesiyle "
                    "bütünlüklü bir uygulama ortaya çıkmıştır. Temiz kurulum testi, projenin boş bir "
                    "veritabanında TumKodlar.sql + Data/ CSV'leriyle birebir sayılara ulaştığını göstermiştir."))
    hikaye.append(p("<b>Dürüst sınırlamalar:</b> (1) Anahtar kelime araması '%..%' taraması nedeniyle bu "
                    "Express kurulumunda ~1,3 sn sürer (tek taramaya indirildi; Full-Text kapalıdır, "
                    "covering indeks kazanç getirmedi). (2) Fiyat verisi sentetiktir; piyasa çıkarımı yapılamaz. "
                    "(3) .bak dosyası büyük olduğu için Database.bak.zip (31,5 MB) olarak paylaşılır."))
    hikaye.append(p("10. GitHub Bağlantısı ve Kaynakça", h1))
    hikaye.append(mad("GitHub deposu: https://github.com/saib-alsaid/arac-teknik-analiz-platformu. İki üyenin de commit geçmişi bulunmalıdır."))
    hikaye.append(mad("Veri kaynağı: Global eCom — Vehicle Databases (globalecom.net/vehicle-databases); "
                      "kurs kopyası: programmingadvices.com/p/17-database-sql-practice. Ticari lisans yeniden "
                      "dağıtımı kısıtlar; veri yalnızca eğitim amacıyla kullanılmıştır."))
    hikaye.append(mad("Microsoft SQL Server ve T-SQL belgeleri (learn.microsoft.com)."))
    hikaye.append(mad("ASP.NET Core, React, Vite ve Apache ECharts resmî belgeleri."))
    hikaye.append(mad("Tasarım referansı: proje klasöründeki Starloom ekran kaydı (docs/design kareleri); "
                      "yalnızca görsel üslup için kullanılmıştır, veri içermez."))

    doc = SimpleDocTemplate(
        str(KOK / "Project_Report.pdf"), pagesize=A4,
        leftMargin=2 * cm, rightMargin=2 * cm, topMargin=1.8 * cm, bottomMargin=1.8 * cm,
        title="Araç Teknik Analiz ve Piyasa Platformu — Proje Raporu",
        author="Araç Teknik Analiz ve Piyasa Platformu (grup üyeleri: SAİB ALSAEİD, MOHAMED NABIH ALLUŞ)",
    )
    doc.build(hikaye, onFirstPage=alt_bilgi, onLaterPages=alt_bilgi)
    print("Project_Report.pdf yazildi")


TABLOLAR_SIRA = [
    "Markalar", "Modeller", "AltModeller", "DonanimPaketleri", "KasaTipleri",
    "CekisTipleri", "YakitTipleri", "Motorlar", "Araclar", "Bolgeler",
    "AracBolgeleri", "FiyatGecmisi",
]

if __name__ == "__main__":
    insa_et()
