# API uc testi: Sunucu http://localhost:5100 adresinde calisirken calistirilir.
# Ornek: dotnet SourceCode\backend\bin\Debug\net10.0\AracAnaliz.Api.dll --urls http://localhost:5100
# Sonra: python tests\ApiTest.py
# (Phase 6'da docx Bolum 11 test tablosuna da islenecek; bu script onun calisir kanitidir.)
import json, time, urllib.request, urllib.error

BASE = "http://localhost:5100"
sonuc = []

def cagir(path, parametreler=""):
    url = BASE + path + parametreler
    try:
        with urllib.request.urlopen(url, timeout=120) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        govde = e.read().decode("utf-8", "replace")
        try:
            return e.code, json.loads(govde)
        except Exception:
            return e.code, {"ham": govde[:200]}

def kontrol(ad, kosul, detay=""):
    durum = "PASS" if kosul else "FAIL"
    sonuc.append((durum, ad))
    print(f"[{durum}] {ad} {detay if not kosul else ''}")

# sunucu ayaga kalksın
for _ in range(30):
    try:
        s, d = cagir("/api/meta/ping")
        if s == 200:
            break
    except Exception:
        pass
    time.sleep(1)

s, d = cagir("/api/meta/ping")
kontrol("ping 200 ve ok", s == 200 and d.get("ok") is True, str(d))

s, meta = cagir("/api/meta")
kontrol("meta toplamArac=311437", s == 200 and meta.get("toplamArac") == 311437, str(meta)[:200])
kontrol("meta toplamMarka=411", meta.get("toplamMarka") == 411)
kontrol("meta fiyatKaydi=20000", meta.get("fiyatKaydi") == 20000)
kontrol("meta enSonFiyatTarihi=2026-09-01", str(meta.get("enSonFiyatTarihi"))[:10] == "2026-09-01", str(meta.get("enSonFiyatTarihi")))
kontrol("meta sentetik uyari var", "sentetik" in (meta.get("fiyatUyari") or ""), str(meta.get("fiyatUyari"))[:120])
kontrol("meta yil notu 1975-2004", "1975-2004" in (meta.get("fiyatYilNotu") or ""))

s, d = cagir("/api/meta/filtreler")
kontrol("filtreler markalar=411", s == 200 and len(d.get("markalar", [])) == 411, str(len(d.get("markalar", []))))
ford = next((m for m in d["markalar"] if m["ad"] == "Ford"), None)
toyota = next((m for m in d["markalar"] if m["ad"] == "Toyota"), None)
kontrol("filtreler Ford/Toyota bulundu", ford is not None and toyota is not None)
kontrol("filtreler bolgeler=3", len(d.get("bolgeler", [])) == 3)

s, d = cagir("/api/meta/modeller", f"?markaId={ford['id']}")
kontrol("modeller Ford=296", s == 200 and len(d.get("satirlar", [])) == 296, str(len(d.get("satirlar", []))))
s, d = cagir("/api/meta/modeller")
kontrol("modeller tumu=7785", len(d.get("satirlar", [])) == 7785, str(len(d.get("satirlar", []))))

s, d = cagir("/api/panel/kpi")
kontrol("kpi toplamArac=311437", d.get("toplamArac") == 311437)
kontrol("kpi ortalamaFiyat~35770", d.get("ortalamaFiyat") is not None and abs(float(d["ortalamaFiyat"]) - 35770.14) < 1, str(d.get("ortalamaFiyat")))

s, d = cagir("/api/panel/fiyat-trend")
kontrol("trend 4 donem", s == 200 and len(d.get("satirlar", [])) == 4, str(len(d.get("satirlar", []))))
kontrol("trend uyari var", "sentetik" in (d.get("fiyatUyari") or ""))
s, d2 = cagir("/api/panel/fiyat-trend", "?baslangic=2026-01-01")
kontrol("trend baslangic=2026-01-01 -> 2 donem", len(d2.get("satirlar", [])) == 2, str(len(d2.get("satirlar", []))))

s, d = cagir("/api/panel/cekis-donut")
toplam = sum(x["sayi"] for x in d.get("satirlar", []))
kontrol("cekis donut toplami=311437", toplam == 311437, str(toplam))

s, d = cagir("/api/panel/top-markalar", "?adet=3")
kontrol("top3 ilk=Ford 39150", len(d["satirlar"]) == 3 and d["satirlar"][0]["markaAdi"] == "Ford" and d["satirlar"][0]["aracSayisi"] == 39150, str(d.get("satirlar", [])[:1]))
s, d = cagir("/api/panel/top-markalar", "?adet=0")
kontrol("top-markalar adet=0 -> 400", s == 400, str(s))

s, d = cagir("/api/panel/son-fiyatlar")
kontrol("son fiyatlar 10 kayit ve uyari", len(d.get("satirlar", [])) == 10 and "sentetik" in (d.get("fiyatUyari") or ""))
kontrol("son fiyatlar max=58783.36", len(d.get("satirlar", [])) == 10 and float(d["satirlar"][0]["tahminiFiyat"]) == 58783.36, str(d.get("satirlar", [{}])[0].get("tahminiFiyat")))

s, d = cagir("/api/panel/bolge-payi")
kontrol("bolge payi 3 satir toplam~100", len(d.get("satirlar", [])) == 3 and abs(sum(float(x["yuzde"]) for x in d["satirlar"]) - 100) < 0.1, str(d.get("satirlar")))

s, d = cagir("/api/markalar-ozet")
kontrol("markalar-ozet 411 ilk Ford", len(d.get("satirlar", [])) == 411 and d["satirlar"][0]["markaAdi"] == "Ford")

s, d = cagir("/api/bolgeler")
kontrol("bolgeler 3 ilk Kuzey Amerika", len(d.get("satirlar", [])) == 3 and d["satirlar"][0]["bolgeAdi"] == "Kuzey Amerika")

s, d = cagir("/api/analiz/kasa-cekis")
kontrol("kasa-cekis matrisi =459 hucre", len(d.get("satirlar", [])) == 459, str(len(d.get("satirlar", []))))

s, d = cagir("/api/fiyat/son-donem")
kontrol("son-donem kayit=5000 uyari var", d.get("kayitSayisi") == 5000 and "sentetik" in (d.get("fiyatUyari") or ""), str(d)[:150])

fid, tid = ford["id"], toyota["id"]
s, d = cagir("/api/fiyat/karsilastir", f"?markaAId={fid}&markaBId={tid}")
kontrol("karsilastir Ford-Toyota 4 donem", s == 200 and len(d.get("satirlar", [])) == 4 and d.get("markaA") == "Ford" and d.get("markaB") == "Toyota", str(d)[:150])
s, d = cagir("/api/fiyat/karsilastir", f"?markaAId={fid}&markaBId={tid}")
kontrol("karsilastir Ford kaydi>0 Toyota kaydi=0 doner", d.get("markaAKayitSayisi", 0) > 0 and d.get("markaBKayitSayisi") == 0, str(d)[:200])
s, d = cagir("/api/fiyat/karsilastir", f"?markaAId={fid}&markaBId={fid}")
kontrol("karsilastir ayni marka -> 400", s == 400, str(s))
s, d = cagir("/api/fiyat/karsilastir")
kontrol("karsilastir eksik parametre -> 400", s == 400, str(s))

s, d = cagir("/api/fiyat/degisim")
kontrol("degisim >=30 marka, uyari var", len(d.get("satirlar", [])) >= 30 and "sentetik" in (d.get("fiyatUyari") or ""), str(len(d.get("satirlar", []))))

s, d = cagir("/api/fiyat/histogram", "?kova=10000")
toplam = sum(x["kayitSayisi"] for x in d.get("satirlar", []))
kontrol("histogram kova=10000 toplam=20000", toplam == 20000, str(toplam))
s, d = cagir("/api/fiyat/histogram", "?kova=1")
kontrol("histogram kova=1 -> 400", s == 400, str(s))

s, d = cagir("/api/fiyat/yakit-istatistik")
kontrol("yakit istatistik uyari + satir>0", len(d.get("satirlar", [])) > 0 and "1975-2004" in (d.get("fiyatYilNotu") or ""), str(len(d.get("satirlar", []))))
s, d = cagir("/api/fiyat/cekis-istatistik")
kontrol("cekis istatistik satir>0", len(d.get("satirlar", [])) > 0)

s, d = cagir("/api/araclar")
kontrol("katalog toplam=311437 sayfaBoyut=20", d.get("toplamKayit") == 311437 and len(d.get("satirlar", [])) == 20, str(d.get("toplamKayit")))
kontrol("katalog toplamSayfa dogru", d.get("toplamSayfa") == (311437 + 19) // 20, str(d.get("toplamSayfa")))
s, d = cagir("/api/araclar", "?sayfa=2&sayfaBoyut=100")
kontrol("katalog sayfa2 100 satir", len(d.get("satirlar", [])) == 100)
s, d = cagir("/api/araclar", f"?markaId={fid}")
kontrol("katalog Ford filtresi=39150", d.get("toplamKayit") == 39150, str(d.get("toplamKayit")))
s, d = cagir("/api/araclar", "?arama=Mustang")
kontrol("katalog arama Mustang>0", d.get("toplamKayit", 0) > 0, str(d.get("toplamKayit")))
s, d = cagir("/api/araclar", "?bolgeId=1")
kontrol("katalog bolge1=268770", d.get("toplamKayit") == 268770, str(d.get("toplamKayit")))
s, d = cagir("/api/araclar", "?yilMin=2020&yilMax=2010")
kontrol("katalog yilMin>yilMax -> 400", s == 400, str(s))
s, d = cagir("/api/araclar", "?sayfa=0")
kontrol("katalog sayfa=0 -> 400", s == 400, str(s))
s, d = cagir("/api/araclar", "?sayfaBoyut=500")
kontrol("katalog sayfaBoyut=500 -> 400", s == 400, str(s))
s, d = cagir("/api/araclar", "?arama=%27%3BDROP%20TABLE%20Araclar%3B--")
kontrol("katalog injection denemesi 200 (parametreli)", s == 200, str(s))
s, d = cagir("/api/meta")
kontrol("injection sonrasi toplam hala 311437", d.get("toplamArac") == 311437)

s, d = cagir("/api/araclar/73920154")
kontrol("detay Porsche + 4 fiyat + uyari", s == 200 and "Porsche" in (d.get("arac", {}).get("gosterimAdi") or "") and len(d.get("fiyatlari", [])) == 4 and "sentetik" in (d.get("fiyatUyari") or ""), str(d)[:200])
s, d = cagir("/api/araclar/999999999")
kontrol("detay yok -> 404", s == 404, str(s))

gecen = sum(1 for x in sonuc if x[0] == "PASS")
print(f"\nOZET: {gecen}/{len(sonuc)} PASS")
