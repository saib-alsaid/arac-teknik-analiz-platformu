# IndexVeView.sql ile TumKodlar.sql ayni indeks/view tanimlarini mi iceriyor?
# Ve test veritabanindaki gercek tanimlarla ayni mi? (Drift testi)
#
# Calistirma: python tests\TestIndexView.py
# Basari: Tum kontroller PASS ve cikis kodu 0.
import re
import subprocess
import sys
from pathlib import Path

KOK = str(Path(__file__).resolve().parent.parent)
dosyalar = {
    "TumKodlar": KOK + r"\TumKodlar.sql",
    "IndexVeView": KOK + r"\Scripts\IndexVeView.sql",
}
sonuclar = []


def kontrol(ad, kosul, detay=""):
    durum = "PASS" if kosul else "FAIL"
    sonuclar.append(durum == "PASS")
    print(f"[{durum}] {ad} {detay if not kosul else ''}")


def oku(yol):
    return open(yol, encoding="utf-8").read()


def indeksleri_cikar(metin):
    # CREATE INDEX IX_Adi ON dbo.Tablo (kolonlar) desenini yakala
    sonuc = {}
    for ad, tablo, kolonlar in re.findall(
        r"CREATE\s+INDEX\s+(IX_\w+)\s+ON\s+dbo\.(\w+)\s*\(([^)]+)\)", metin, re.I
    ):
        kolon_tuple = tuple(c.strip().upper() for c in kolonlar.split(","))
        sonuc[ad.upper()] = (tablo.upper(), kolon_tuple)
    return sonuc


def viewleri_cikar(metin):
    # CREATE OR ALTER VIEW dbo.Adi AS ... (GO satirina kadar) bloklarini yakala
    sonuc = {}
    desen = r"CREATE\s+OR\s+ALTER\s+VIEW\s+dbo\.(\w+)\s+AS\s+(.*?)(?=\nGO\b)"
    for ad, govde in re.findall(desen, metin, re.I | re.S):
        # Normalize et: kucuk harf, tek bosluk, sondaki noktali virgulu at
        norm = re.sub(r"\s+", " ", govde.strip().lower()).rstrip(";").strip()
        sonuc[ad.lower()] = norm
    return sonuc


def view_kolonlari(govde_norm):
    # SELECT ile FROM arasindaki kolon listesini parantez-duyarli bol
    m = re.search(r"select\s+(.*?)\s+from\s+", govde_norm)
    if not m:
        return []
    parca = m.group(1)
    kolonlar, derinlik, baslangic = [], 0, 0
    for i, harf in enumerate(parca):
        if harf == "(":
            derinlik += 1
        elif harf == ")":
            derinlik -= 1
        elif harf == "," and derinlik == 0:
            kolonlar.append(parca[baslangic:i].strip())
            baslangic = i + 1
    kolonlar.append(parca[baslangic:].strip())
    adlar = []
    for k in kolonlar:
        if " as " in k:
            adlar.append(k.rsplit(" as ", 1)[1].strip())
        else:
            adlar.append(k.rsplit(".", 1)[-1].strip())
    return adlar


metinler = {ad: oku(yol) for ad, yol in dosyalar.items()}
idx = {ad: indeksleri_cikar(m) for ad, m in metinler.items()}
vw = {ad: viewleri_cikar(m) for ad, m in metinler.items()}

# 1) Dosya <-> dosya: indeksler
kontrol("Dosyalar arasi indeksler ayni", idx["TumKodlar"] == idx["IndexVeView"],
        f"TumKodlar={sorted(idx['TumKodlar'])} IndexVeView={sorted(idx['IndexVeView'])}")
kontrol("Dosyalar arasi view govdeleri ayni (normalize)", vw["TumKodlar"] == vw["IndexVeView"],
        f"TumKodlar={sorted(vw['TumKodlar'])} IndexVeView={sorted(vw['IndexVeView'])}")

# Veritabanindan gercek indeksleri cek (sqlcmd)
sorgu_idx = (
    "SELECT i.name + '|' + OBJECT_NAME(i.object_id) + '|' + "
    "(SELECT STRING_AGG(c.name, ',') WITHIN GROUP (ORDER BY ic.key_ordinal) "
    "FROM sys.index_columns ic JOIN sys.columns c "
    "ON c.object_id = ic.object_id AND c.column_id = ic.column_id "
    "WHERE ic.index_id = i.index_id AND ic.object_id = i.object_id AND ic.is_included_column = 0) "
    "FROM sys.indexes i WHERE i.name LIKE 'IX[_]%' "
    "AND OBJECT_NAME(i.object_id) NOT LIKE 'backup%'"
)
out = subprocess.run(
    ["sqlcmd", "-S", r".\SQLEXPRESS", "-E", "-d", "AracAnalizDB_Test", "-Q", sorgu_idx, "-W", "-h", "-1", "-s", "|"],
    capture_output=True, text=True, timeout=120,
)
db_idx = {}
for satir in out.stdout.splitlines():
    parcalar = [p.strip() for p in satir.split("|") if p.strip() and "rows affected" not in p]
    if len(parcalar) == 3:
        ad, tablo, kolonlar = parcalar
        db_idx[ad.upper()] = (tablo.upper(), tuple(c.strip().upper() for c in kolonlar.split(",")))

kontrol("Veritabanindaki indeksler dosyalardakiyle ayni", db_idx == idx["TumKodlar"],
        f"DB={sorted(db_idx)} Dosya={sorted(idx['TumKodlar'])}")

# Veritabanindan view kolonlarini cek ve dosya tanimiyla karsilastir
sorgu_vw = (
    "SELECT v.name + '|' + c.name FROM sys.views v "
    "JOIN sys.columns c ON c.object_id = v.object_id ORDER BY v.name, c.column_id"
)
out = subprocess.run(
    ["sqlcmd", "-S", r".\SQLEXPRESS", "-E", "-d", "AracAnalizDB_Test", "-Q", sorgu_vw, "-W", "-h", "-1", "-s", "|"],
    capture_output=True, text=True, timeout=120,
)
db_vw = {}
for satir in out.stdout.splitlines():
    parcalar = [p.strip() for p in satir.split("|")]
    if len(parcalar) == 2 and parcalar[0] and "rows affected" not in satir:
        db_vw.setdefault(parcalar[0].lower(), []).append(parcalar[1].lower())

for ad, govde in vw["TumKodlar"].items():
    beklenen = [k.lower() for k in view_kolonlari(govde)]
    kontrol(f"View kolonlari DB ile ayni: {ad}", db_vw.get(ad) == beklenen,
            f"DB={db_vw.get(ad)} Dosya={beklenen}")

gecen = sum(sonuclar)
print(f"\nOZET: {gecen}/{len(sonuclar)} PASS")
sys.exit(0 if gecen == len(sonuclar) else 1)
