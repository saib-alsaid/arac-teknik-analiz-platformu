# Phase 5 yazma testleri: CRUD, SQL sorgulari ve is kurallari.
# ONEMLI: Bu test yalnizca AracAnalizDB_Test veritabanina karsi kosulmalidir.
# Backend su komutla baslatilir:
#   $env:VeritabaniAdi='AracAnalizDB_Test'; dotnet SourceCode\backend\bin\Debug\net10.0\AracAnaliz.Api.dll --urls http://localhost:5100
# Sonra: python tests\TestYazma.py
# Test, hedef veritabani _Test ile bitmiyorsa hicbir yazma yapmadan FAIL verir.
import json
import time
import urllib.request
import urllib.error

BASE = "http://localhost:5100"
sonuclar = []


def cagir(metot, yol, govde=None):
    veri = json.dumps(govde).encode("utf-8") if govde is not None else None
    istek = urllib.request.Request(BASE + yol, data=veri, method=metot)
    if veri:
        istek.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(istek, timeout=120) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        metin = e.read().decode("utf-8", "replace")
        try:
            return e.code, json.loads(metin)
        except Exception:
            return e.code, {"ham": metin[:200]}


def kontrol(ad, kosul, detay=""):
    durum = "PASS" if kosul else "FAIL"
    sonuclar.append(durum == "PASS")
    print(f"[{durum}] {ad} {detay if not kosul else ''}")


for _ in range(30):
    try:
        s, _d = cagir("GET", "/api/meta/ping")
        if s == 200:
            break
    except Exception:
        pass
    time.sleep(1)

s, meta = cagir("GET", "/api/meta")
kontrol("hedef veritabani _Test ile bitiyor (guvenlik)", str(meta.get("veritabaniAdi", "")).endswith("_Test"),
        f"veritabaniAdi={meta.get('veritabaniAdi')}")
if not str(meta.get("veritabaniAdi", "")).endswith("_Test"):
    print("\nYAZMA TESTLERI ATLANDI: Yanlis veritabanina yazmamak icin duruldu.")
    raise SystemExit(1)

onceki = {
    "arac": meta.get("toplamArac"),
    "marka": meta.get("toplamMarka"),
    "fiyat": meta.get("fiyatKaydi"),
    "bolgeBaglantisi": meta.get("bolgeBaglantisi"),
}

# ---- Marka CRUD ----
s, d = cagir("POST", "/api/yonetim/markalar", {"markaAdi": "Faz5TestMarka"})
kontrol("marka ekleme 200", s == 200 and d.get("markaID", 0) > 0, str(d)[:150])
yeni_marka_id = d.get("markaID")
s, d = cagir("POST", "/api/yonetim/markalar", {"markaAdi": "Faz5TestMarka"})
kontrol("ayni marka adi ikinci kez -> 409", s == 409, str(s))
s, d = cagir("POST", "/api/yonetim/markalar", {"markaAdi": "Ford"})
kontrol("var olan marka adi -> 409", s == 409, str(s))
s, d = cagir("PUT", f"/api/yonetim/markalar/{yeni_marka_id}", {"markaAdi": "Faz5TestMarka2"})
kontrol("marka guncelleme 200", s == 200, str(d)[:150])
s, d = cagir("PUT", "/api/yonetim/markalar/999999999", {"markaAdi": "YokMarka"})
kontrol("olmayan marka guncelleme -> 404", s == 404, str(s))
s, d = cagir("DELETE", f"/api/yonetim/markalar/{yeni_marka_id}")
kontrol("marka silme 200", s == 200, str(d)[:150])
s, d = cagir("DELETE", f"/api/yonetim/markalar/{yeni_marka_id}")
kontrol("ayni marka ikinci silme -> 404", s == 404, str(s))

# ---- Bolge CRUD ----
s, d = cagir("POST", "/api/yonetim/bolgeler", {"bolgeAdi": "Faz5TestBolge"})
kontrol("bolge ekleme 200", s == 200 and d.get("bolgeID", 0) > 0, str(d)[:150])
yeni_bolge_id = d.get("bolgeID")
s, d = cagir("POST", "/api/yonetim/bolgeler", {"bolgeAdi": "Faz5TestBolge"})
kontrol("ayni bolge adi ikinci kez -> 409", s == 409, str(s))
s, d = cagir("PUT", f"/api/yonetim/bolgeler/{yeni_bolge_id}", {"bolgeAdi": "Faz5TestBolge2"})
kontrol("bolge guncelleme 200", s == 200, str(d)[:150])
s, d = cagir("DELETE", f"/api/yonetim/bolgeler/{yeni_bolge_id}")
kontrol("bolge silme 200", s == 200, str(d)[:150])

# ---- Arac CRUD ----
s, filtreler = cagir("GET", "/api/meta/filtreler")
ford = next(m for m in filtreler["markalar"] if m["ad"] == "Ford")
s, modeller = cagir("GET", f"/api/meta/modeller?markaId={ford['id']}")
model_id = modeller["satirlar"][0]["modelID"]

arac_govde = {
    "ymmID": 880000001,
    "modelID": model_id,
    "yil": 2020,
    "kapiSayisi": 4,
    "gosterimAdi": "Faz5 Test Arac",
}
s, d = cagir("POST", "/api/yonetim/araclar", arac_govde)
kontrol("arac ekleme 200", s == 200, str(d)[:150])
s, d = cagir("POST", "/api/yonetim/araclar", arac_govde)
kontrol("ayni YmmID ikinci kez -> 409", s == 409, str(s))
s, d = cagir("POST", "/api/yonetim/araclar", {**arac_govde, "ymmID": 880000002, "yil": 1800})
kontrol("yil 1800 -> 400", s == 400 and "1900" in d.get("mesaj", ""), str(d)[:150])
s, d = cagir("POST", "/api/yonetim/araclar", {**arac_govde, "ymmID": 880000003, "kapiSayisi": 99})
kontrol("kapi 99 -> 400", s == 400, str(s))
s, d = cagir("GET", "/api/araclar/880000001")
kontrol("arac detayda gorunuyor", s == 200 and d["arac"]["yil"] == 2020, str(d)[:150])
s, d = cagir("PUT", "/api/yonetim/araclar/880000001", {**arac_govde, "yil": 2021})
kontrol("arac guncelleme 200", s == 200, str(d)[:150])
s, d = cagir("GET", "/api/araclar/880000001")
kontrol("guncelleme detayda goruluyor (2021)", d["arac"]["yil"] == 2021, str(d["arac"].get("yil")))
s, d = cagir("PUT", "/api/yonetim/araclar/880000099", {**arac_govde, "ymmID": 880000099})
kontrol("olmayan arac guncelleme -> 404", s == 404, str(s))

# ---- Fiyat CRUD ----
s, d = cagir("POST", "/api/yonetim/fiyatlar", {"ymmID": 880000001, "tarih": "2026-01-01", "tahminiFiyat": 12345})
kontrol("fiyat ekleme 200", s == 200 and d.get("fiyatID", 0) > 0, str(d)[:150])
fiyat_id = d.get("fiyatID")
s, d = cagir("POST", "/api/yonetim/fiyatlar", {"ymmID": 880000001, "tarih": "2026-01-01", "tahminiFiyat": 9999})
kontrol("ayni arac+tarih ikinci kez -> 409", s == 409, str(s))
s, d = cagir("POST", "/api/yonetim/fiyatlar", {"ymmID": 880000001, "tarih": "2026-02-01", "tahminiFiyat": -5})
kontrol("negatif fiyat -> 400", s == 400 and "negatif" in d.get("mesaj", ""), str(d)[:150])
s, d = cagir("POST", "/api/yonetim/fiyatlar", {"ymmID": 880000001, "tarih": "1990-01-01", "tahminiFiyat": 1000})
kontrol("gecersiz tarih (1990) -> 400", s == 400 and "tarih" in d.get("mesaj", "").lower(), str(d)[:150])
s, d = cagir("POST", "/api/yonetim/fiyatlar", {"ymmID": 880000099, "tarih": "2026-01-01", "tahminiFiyat": 1000})
kontrol("olmayan araca fiyat -> 400", s == 400, str(s))
s, d = cagir("GET", "/api/araclar/880000001")
kontrol("fiyat detayda gorunuyor", len(d.get("fiyatlari", [])) == 1 and d["fiyatlari"][0]["fiyatID"] == fiyat_id, str(d.get("fiyatlari"))[:150])

# ---- Fiyat guncelleme ----
s, d = cagir("PUT", f"/api/yonetim/fiyatlar/{fiyat_id}", {"tarih": "2026-02-01", "tahminiFiyat": 22222})
kontrol("fiyat guncelleme 200", s == 200, str(d)[:150])
s, d = cagir("GET", "/api/araclar/880000001")
kontrol("guncellenen fiyat detayda gorunuyor", any(f["tahminiFiyat"] == 22222 for f in d.get("fiyatlari", [])), str(d.get("fiyatlari"))[:150])
s, d = cagir("POST", "/api/yonetim/fiyatlar", {"ymmID": 880000001, "tarih": "2026-03-01", "tahminiFiyat": 33333})
kontrol("ikinci fiyat ekleme 200", s == 200 and d.get("fiyatID", 0) > 0, str(d)[:150])
ikinci_fiyat_id = d.get("fiyatID")
s, d = cagir("PUT", f"/api/yonetim/fiyatlar/{fiyat_id}", {"tarih": "2026-03-01", "tahminiFiyat": 1})
kontrol("ayni araca ayni tarihe guncelleme -> 409", s == 409, str(s))
s, d = cagir("PUT", f"/api/yonetim/fiyatlar/{fiyat_id}", {"tarih": "2026-02-01", "tahminiFiyat": -5})
kontrol("negatif fiyat guncelleme -> 400", s == 400 and "negatif" in d.get("mesaj", ""), str(d)[:150])
s, d = cagir("PUT", f"/api/yonetim/fiyatlar/{fiyat_id}", {"tarih": "1990-01-01", "tahminiFiyat": 1000})
kontrol("gecersiz tarih guncelleme -> 400", s == 400 and "tarih" in d.get("mesaj", "").lower(), str(d)[:150])
s, d = cagir("PUT", "/api/yonetim/fiyatlar/999999999", {"tarih": "2026-02-01", "tahminiFiyat": 1000})
kontrol("olmayan fiyat guncelleme -> 404", s == 404, str(s))
s, d = cagir("DELETE", f"/api/yonetim/fiyatlar/{ikinci_fiyat_id}")
kontrol("ikinci fiyat silme 200", s == 200, str(d)[:150])
s, d = cagir("DELETE", f"/api/yonetim/fiyatlar/{fiyat_id}")
kontrol("fiyat silme 200", s == 200, str(d)[:150])
s, d = cagir("DELETE", f"/api/yonetim/fiyatlar/{fiyat_id}")
kontrol("ayni fiyat ikinci silme -> 404", s == 404, str(s))

# Arac silme (transaction: fiyat + bolge iliskisi + arac)
s, d = cagir("DELETE", "/api/yonetim/araclar/880000001")
kontrol("arac silme 200", s == 200, str(d)[:150])
s, d = cagir("GET", "/api/araclar/880000001")
kontrol("silinen arac detayda -> 404", s == 404, str(s))

# ---- SQL Sorgulari (tek kaynak: TumKodlar.sql) ----
s, d = cagir("GET", "/api/sql-sorgulari")
kontrol("sorgu listesi 16 kayit", s == 200 and len(d.get("sorgular", [])) == 16, str(len(d.get("sorgular", []))))
sorgu1 = next((x for x in d["sorgular"] if x["id"] == 1), None)
kontrol("sorgu 1 basligi ve SQL dolu", sorgu1 is not None and "TOP (10)" in sorgu1["sql"] and len(sorgu1.get("amac", "")) > 0, str(sorgu1)[:150] if sorgu1 else "yok")
s, d = cagir("POST", "/api/sql-sorgulari/1/calistir", {"parametreler": {}})
kontrol("sorgu 1 calisma 10 satir", s == 200 and d.get("satirSayisi") == 10, str(d)[:200])
s, d = cagir("POST", "/api/sql-sorgulari/5/calistir", {"parametreler": {"TarihBitis": "2026-09-01"}})
kontrol("sorgu 5 parametreli calisma >0 satir", s == 200 and d.get("satirSayisi", 0) > 0, str(d)[:150])
s, d = cagir("POST", "/api/sql-sorgulari/5/calistir", {"parametreler": {"TarihBitis": "bozuk-tarih"}})
kontrol("sorgu 5 bozuk tarih -> 400", s == 400, str(s))
s, d = cagir("POST", "/api/sql-sorgulari/3/calistir", {"parametreler": {}})
kontrol("sorgu 3 fiyatsiz markalar 374 satir", s == 200 and d.get("satirSayisi") == 374, str(d.get("satirSayisi")))
s, d = cagir("POST", "/api/sql-sorgulari/16/calistir", {"parametreler": {"TarihBitis": "2026-09-01"}})
kontrol("sorgu 16 marka basina top3 >0 ve <=111 satir", s == 200 and 0 < d.get("satirSayisi", 0) <= 111, str(d.get("satirSayisi")))
s, d = cagir("POST", "/api/sql-sorgulari/999/calistir", {"parametreler": {}})
kontrol("olmayan sorgu -> 404", s == 404, str(s))

# ---- Is Kurallari (rollback'li canli denemeler) ----
s, d = cagir("GET", "/api/is-kurallari")
kurallar = d.get("kurallar", [])
kontrol("en az 10 kural listeleniyor", len(kurallar) >= 10, str(len(kurallar)))
for kural in kurallar:
    s, sonuc = cagir("POST", f"/api/is-kurallari/{kural['id']}/dene")
    if kural.get("tip") == "varsayilan":
        kontrol(f"kural {kural['id']} varsayilan kaniti", s == 200 and sonuc.get("varsayilanUygulandi") is True and sonuc.get("kanit") == "Analiz_Verisi", str(sonuc)[:200])
    else:
        kontrol(f"kural {kural['id']} engellendi", s == 200 and sonuc.get("engellendi") is True, str(sonuc)[:200])
s, d = cagir("POST", "/api/is-kurallari/999/dene")
kontrol("olmayan kural deneme -> 404", s == 404, str(s))

# ---- Satir sayilari degismedi mi? ----
s, meta2 = cagir("GET", "/api/meta")
kontrol("test sonunda arac sayisi ayni", meta2.get("toplamArac") == onceki["arac"], f"{onceki['arac']} -> {meta2.get('toplamArac')}")
kontrol("test sonunda marka sayisi ayni", meta2.get("toplamMarka") == onceki["marka"], f"{onceki['marka']} -> {meta2.get('toplamMarka')}")
kontrol("test sonunda fiyat sayisi ayni", meta2.get("fiyatKaydi") == onceki["fiyat"], f"{onceki['fiyat']} -> {meta2.get('fiyatKaydi')}")
kontrol("test sonunda bolge baglantisi ayni", meta2.get("bolgeBaglantisi") == onceki["bolgeBaglantisi"], f"{onceki['bolgeBaglantisi']} -> {meta2.get('bolgeBaglantisi')}")

gecen = sum(sonuclar)
print(f"\nOZET: {gecen}/{len(sonuclar)} PASS")
raise SystemExit(0 if gecen == len(sonuclar) else 1)
