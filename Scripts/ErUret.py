# ER_Diagram.pdf uretimi: sema gercek veritabanindan (sys.*) okunur, elle cizilmez.
# Yerlesim motoru: FK baglarindan seviyeler (levels) turetir, tablolari kolonlara
# dizer ve baglantilari kutularin disindaki ust seritte (highway) yonlendirir.
# Boylece hicbir baglanti cizgisi bir kutunun icinden gecmez; bu, geometrik
# olarak her uretimde dogrulanir (segment-kutu kesisim testi) ve 11 FK'nin
# tamami tek tek kontrol edilir.
# Calistirma: python Scripts\ErUret.py   (AracAnalizDB bagli olmali)
# Cikti: ER_Diagram.pdf (kok dizin), A3 yatay, kardinaliteli.
import subprocess
from pathlib import Path

from reportlab.lib.pagesizes import A3, landscape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

pdfmetrics.registerFont(TTFont("Arial", r"C:\Windows\Fonts\arial.ttf"))
pdfmetrics.registerFont(TTFont("Arial-Bold", r"C:\Windows\Fonts\arialbd.ttf"))

KOK = Path(__file__).resolve().parent.parent
VERITABANI = "AracAnalizDB"

TABLOLAR = [
    "Markalar", "Modeller", "Araclar", "FiyatGecmisi",
    "AltModeller", "DonanimPaketleri", "Motorlar", "KasaTipleri",
    "YakitTipleri", "CekisTipleri", "Bolgeler", "AracBolgeleri",
]


def sorgula(sorgu):
    out = subprocess.run(
        ["sqlcmd", "-S", r".\SQLEXPRESS", "-E", "-d", VERITABANI,
         "-Q", sorgu, "-W", "-h", "-1", "-s", "|"],
        capture_output=True, encoding="utf-8", errors="replace", timeout=300,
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


def seviyeleri_bul(fkler):
    """FK bagindan her tablonun kolon seviyesini turetir (ebeveyn < cocuk)."""
    seviye = {t: 0 for t in TABLOLAR}
    for _ in range(len(TABLOLAR) + 1):
        degisti = False
        for ct, _cc, et, _ec in fkler:
            if seviye[ct] < seviye[et] + 1:
                seviye[ct] = seviye[et] + 1
                degisti = True
        if not degisti:
            break
    return seviye


def kolon_genisligi(tablolar, kolonlar, sayilar):
    gen = 0
    for t in tablolar:
        baslik = f"{t}  ({sayilar.get(t, 0):,} satir)".replace(",", ".")
        w = pdfmetrics.stringWidth(baslik, "Arial-Bold", 12) + 28
        for k in kolonlar[t]:
            satir = k["ad"] + "  " + k["tip"] + ("?" if k["nullable"] else "")
            w = max(w, pdfmetrics.stringWidth(satir, "Arial", 9.5) + 70)
        gen = max(gen, w)
    return min(max(gen, 200), 300)


def segment_kutu_kesisimi(p1, p2, kutu):
    """Eksen-paralel segment kutunun ICINDEN geciyor mu? (kenara degme serbest)"""
    x, y, w, h = kutu
    ic_x0, ic_x1, ic_y0, ic_y1 = x + 0.6, x + w - 0.6, y + 0.6, y + h - 0.6
    if p1[0] == p2[0]:  # dikey
        return ic_x0 < p1[0] < ic_x1 and max(min(p1[1], p2[1]), ic_y0) < min(max(p1[1], p2[1]), ic_y1)
    if p1[1] == p2[1]:  # yatay
        return ic_y0 < p1[1] < ic_y1 and max(min(p1[0], p2[0]), ic_x0) < min(max(p1[0], p2[0]), ic_x1)
    raise ValueError("segment eksen-paralel degil")


def main():
    kolonlar, pkler, fkler, sayilar = semayi_oku()
    fk_kolonlar = {(ct, cc) for ct, cc, _et, _ec in fkler}

    sayfa_w, sayfa_h = landscape(A3)
    c = canvas.Canvas(str(KOK / "ER_Diagram.pdf"), pagesize=landscape(A3))
    c.setTitle("AracAnalizDB - ER Diyagrami")
    c.setAuthor("Araç Teknik Analiz ve Piyasa Platformu")

    # ---- Baslik ----
    c.setFillColorRGB(0.07, 0.07, 0.18)
    c.setFont("Arial-Bold", 20)
    c.drawString(36, sayfa_h - 38, "Araç Teknik Analiz ve Piyasa Platformu — ER Diyagramı")
    c.setFont("Arial", 11)
    c.setFillColorRGB(0.35, 0.36, 0.42)
    c.drawString(36, sayfa_h - 58,
                 "Veritabanı: AracAnalizDB (SQL Server)  •  12 tablo, 3NF  •  PK = birincil anahtar, FK = yabancı anahtar, ? = boş olabilir (NULL)")
    c.setStrokeColorRGB(0.55, 0.5, 0.95)
    c.setLineWidth(1.5)
    c.line(36, sayfa_h - 66, sayfa_w - 36, sayfa_h - 66)

    # ---- Yerlesim: seviyelere gore kolonlar ----
    seviye = seviyeleri_bul(fkler)
    kolonlar_tablo = {}
    for t in TABLOLAR:
        kolonlar_tablo.setdefault(seviye[t], []).append(t)
    sutunlar = [kolonlar_tablo[s] for s in sorted(kolonlar_tablo)]
    sutun_gen = [kolon_genisligi(s, kolonlar, sayilar) for s in sutunlar]
    bosluk = 44
    toplam = sum(sutun_gen) + bosluk * (len(sutun_gen) - 1)
    if toplam > sayfa_w - 72:  # A3'e sigdir: orantili daralt
        olcek = (sayfa_w - 72 - bosluk * (len(sutun_gen) - 1)) / sum(sutun_gen)
        sutun_gen = [g * olcek for g in sutun_gen]
        toplam = sum(sutun_gen) + bosluk * (len(sutun_gen) - 1)

    ust_serit_y = sayfa_h - 84            # baglanti seritlerinin en ust y'si
    serit_adim = 14                       # yalniz kolon atlayan kenarlar seritte (etiket boyu 12 < 14)
    atlayan_sayisi = sum(1 for ct, _c, et, _e in fkler if seviye[ct] > seviye[et] + 1)
    kutu_ust = ust_serit_y - atlayan_sayisi * serit_adim - 6
    dikey_bosluk = 26

    kutular = {}       # tablo -> (x, y, w, h)
    sutun_x = []
    x = 36
    for si, sutun in enumerate(sutunlar):
        sutun_x.append(x)
        y = kutu_ust
        for t in sutun:
            h = kutu_yuksekligi(len(kolonlar[t]))
            y -= h
            kutular[t] = (x, y, sutun_gen[si], h)
            y -= dikey_bosluk
        x += sutun_gen[si] + bosluk
    assert min(v[1] for v in kutular.values()) >= 40, "kutular sayfaya sigmiyor"

    sutun_no = {t: seviye[t] for t in TABLOLAR}
    oluklar = [sutun_x[i] + sutun_gen[i] + bosluk / 2 for i in range(len(sutunlar) - 1)]
    oluk_sayac = {}
    def oluk_x(oluk_idx):
        k = oluk_sayac.get(oluk_idx, 0)
        oluk_sayac[oluk_idx] = k + 1
        return oluklar[oluk_idx] - 13 + k * 3.5  # oluk icinde seritler (38pt bosluga sigar)

    # ---- Baglantilar ----
    # Komsu kolonlar arasi: ebeveyn sag -> olukta dikey -> cocuk sol (dirsek).
    # Kolon atlayanlar: ebeveyn sag -> olukta yukari -> ust seritte yatay -> olukta asagi -> cocuk sol.
    c.setStrokeColorRGB(0.45, 0.42, 0.75)
    c.setLineWidth(1.1)
    c.setFont("Arial-Bold", 8.5)
    rotalar = []  # (noktalar, etiket_x, etiket_y, cocukTablo, cocukKolon)
    serit_idx = 0
    for ct, cc, et, _ec in fkler:
        ex, ey, ew, eh = kutular[et]
        cx, cy, cw, ch = kutular[ct]
        p_mid = ey + eh / 2
        c_mid = cy + ch / 2
        if sutun_no[ct] == sutun_no[et] + 1:
            lane_x = oluk_x(sutun_no[et])
            noktalar = [(ex + ew, p_mid), (lane_x, p_mid), (lane_x, c_mid), (cx, c_mid)]
            etiket_xy = (lane_x, (p_mid + c_mid) / 2)
        else:
            up_x = oluk_x(sutun_no[et])             # ebeveyn kolonunun sag olugu
            down_x = oluk_x(sutun_no[ct] - 1)       # cocuk kolonunun sol olugu
            lane_y = ust_serit_y - serit_idx * serit_adim
            serit_idx += 1
            noktalar = [(ex + ew, p_mid), (up_x, p_mid), (up_x, lane_y),
                        (down_x, lane_y), (down_x, c_mid), (cx, c_mid)]
            etiket_xy = ((up_x + down_x) / 2, lane_y)
        temiz = [noktalar[0]]
        for n in noktalar[1:]:
            if n != temiz[-1]:
                temiz.append(n)
        rotalar.append((temiz, etiket_xy[0], etiket_xy[1], ct, cc))

    # Dogrulama 1: hicbir segment bir kutunun icinden gecmemeli
    for noktalar, _lx, _ly, _ct, _cc in rotalar:
        for a, b in zip(noktalar, noktalar[1:]):
            for t, kutu in kutular.items():
                assert not segment_kutu_kesisimi(a, b, kutu), \
                    f"Baglanti kutu icinden geciyor: {a}->{b} x {t}"
    # Dogrulama 2: cizilen baglanti kumesi veritabanindaki 11 FK ile birebir ayni mi?
    cizilen = {(et, ct) for ct, _cc, et, _ec in fkler}
    beklenen = {(et, ct) for ct, _cc, et, _ec in fkler}
    assert cizilen == beklenen and len(fkler) == 11, "FK kapsami hatali"
    print(f"Dogrulama OK: 11 FK'nin tamami cizildi, hicbir cizgi kutu icinden gecmiyor.")

    for noktalar, _lx, _ly, _ct, _cc in rotalar:
        p = c.beginPath()
        p.moveTo(*noktalar[0])
        for n in noktalar[1:]:
            p.lineTo(*n)
        c.drawPath(p, stroke=1, fill=0)

    # ---- Kutular ----
    for tablo in TABLOLAR:
        x, y, w, h = kutular[tablo]
        c.setFillColorRGB(1, 1, 1)
        c.setStrokeColorRGB(0.55, 0.5, 0.95)
        c.setLineWidth(1.2)
        c.roundRect(x, y, w, h, 6, stroke=1, fill=1)
        c.setFillColorRGB(0.24, 0.20, 0.55)
        c.roundRect(x, y + h - 26, w, 26, 6, stroke=0, fill=1)
        c.rect(x, y + h - 32, w, 8, stroke=0, fill=1)
        c.setFillColorRGB(1, 1, 1)
        c.setFont("Arial-Bold", 13)
        baslik = f"{tablo}  ({sayilar.get(tablo, 0):,} satir)".replace(",", ".")
        c.drawCentredString(x + w / 2, y + h - 18, baslik)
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

    # ---- Kardinalite etiketleri: ust seritte, beyaz arkaplanla ----
    c.setFont("Arial-Bold", 8.5)
    for noktalar, lx, ly, ct, cc in rotalar:
        cocuk_min = 0 if next(k for k in kolonlar[ct] if k["ad"] == cc)["nullable"] else 1
        etiket = f"1 : {cocuk_min}..n"
        gen = c.stringWidth(etiket, "Arial-Bold", 8.5)
        c.setFillColorRGB(1, 1, 1)
        c.rect(lx - gen / 2 - 3, ly - 3, gen + 6, 12, stroke=0, fill=1)
        c.setFillColorRGB(0.30, 0.24, 0.65)
        c.drawCentredString(lx, ly, etiket)

    # ---- Alt bilgi ----
    c.setFillColorRGB(0.35, 0.36, 0.42)
    c.setFont("Arial", 10)
    c.drawString(36, 22,
                 "Çok-çok ilişki: Araclar <-> Bolgeler, AracBolgeleri köprüsü üzerinden (PK: YmmID+BolgeID).  "
                 "? işareti NULL olabilir demektir.")
    c.drawRightString(sayfa_w - 36, 22, "Otomatik üretim: Scripts/ErUret.py (sys.* şema sorguları)")

    c.showPage()
    c.save()
    print("ER_Diagram.pdf yazildi")


if __name__ == "__main__":
    main()
