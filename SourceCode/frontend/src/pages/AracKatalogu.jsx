import { useEffect, useState } from 'react'
import { api } from '../api'
import { para, sayi, tarih } from '../format'
import { BosDurum, HataKutusu, UyariKutusu, Yukleniyor } from '../components/Durum'

// Araç Kataloğu: sunucu tarafı sayfalama + tüm filtreler (arama, marka, model,
// kasa, çekiş, yakıt, bölge, yıl aralığı). Satıra tıklanınca detay penceresi açılır.
export default function AracKatalogu({ meta }) {
  // Filtre listeleri (bir kez)
  const [filtreListeleri, setFiltreListeleri] = useState(null)
  const [modeller, setModeller] = useState([])
  const [filtreHata, setFiltreHata] = useState(null)

  // Form alanları
  const [arama, setArama] = useState('')
  const [markaId, setMarkaId] = useState('')
  const [modelId, setModelId] = useState('')
  const [kasaTipiId, setKasaTipiId] = useState('')
  const [cekisTipiId, setCekisTipiId] = useState('')
  const [yakitTipiId, setYakitTipiId] = useState('')
  const [bolgeId, setBolgeId] = useState('')
  const [yilMin, setYilMin] = useState('')
  const [yilMax, setYilMax] = useState('')

  // Uygulanan filtreler + sayfalama
  const [uygulanan, setUygulanan] = useState(null)
  const [sayfa, setSayfa] = useState(1)
  const [sayfaBoyut, setSayfaBoyut] = useState(20)
  const [veri, setVeri] = useState(null)
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState(null)
  const [yerelHata, setYerelHata] = useState(null)

  // Detay penceresi
  const [detay, setDetay] = useState(null)
  const [detayYukleniyor, setDetayYukleniyor] = useState(false)
  const [detayHata, setDetayHata] = useState(null)

  // Filtre listelerini yükle
  useEffect(() => {
    let iptal = false
    api
      .metaFiltreler()
      .then((d) => !iptal && setFiltreListeleri(d))
      .catch((e) => !iptal && setFiltreHata(e.message))
    return () => {
      iptal = true
    }
  }, [])

  // Marka seçilince o markanın modellerini getir (model filtresi için)
  useEffect(() => {
    if (!markaId) {
      setModeller([])
      return undefined
    }
    let iptal = false
    api
      .modeller(markaId)
      .then((d) => !iptal && setModeller(d.satirlar))
      .catch(() => !iptal && setModeller([]))
    return () => {
      iptal = true
    }
  }, [markaId])

  // Filtreler/sayfa değiştikçe listeyi sunucudan çek
  useEffect(() => {
    if (!uygulanan) return undefined
    let iptal = false
    setYukleniyor(true)
    setHata(null)
    api
      .araclar({ ...uygulanan, sayfa, sayfaBoyut })
      .then((d) => !iptal && setVeri(d))
      .catch((e) => !iptal && setHata(e.message))
      .finally(() => !iptal && setYukleniyor(false))
    return () => {
      iptal = true
    }
  }, [uygulanan, sayfa, sayfaBoyut])

  // İlk açılışta filtresiz ilk sayfayı yükle
  useEffect(() => {
    if (uygulanan === null) setUygulanan({})
  }, [uygulanan])

  function uygula(e) {
    e?.preventDefault()
    if (yilMin !== '' && yilMax !== '' && Number(yilMin) > Number(yilMax)) {
      setYerelHata('Başlangıç yılı bitiş yılından büyük olamaz.')
      return
    }
    setYerelHata(null)
    setSayfa(1)
    setUygulanan({
      arama: arama.trim() || undefined,
      markaId: markaId || undefined,
      modelId: modelId || undefined,
      kasaTipiId: kasaTipiId || undefined,
      cekisTipiId: cekisTipiId || undefined,
      yakitTipiId: yakitTipiId || undefined,
      bolgeId: bolgeId || undefined,
      yilMin: yilMin || undefined,
      yilMax: yilMax || undefined,
    })
  }

  function temizle() {
    setArama('')
    setMarkaId('')
    setModelId('')
    setKasaTipiId('')
    setCekisTipiId('')
    setYakitTipiId('')
    setBolgeId('')
    setYilMin('')
    setYilMax('')
    setYerelHata(null)
    setSayfa(1)
    setUygulanan({})
  }

  async function detayiAc(ymmId) {
    setDetayYukleniyor(true)
    setDetayHata(null)
    setDetay({ arac: null, fiyatlari: [] })
    try {
      const d = await api.aracDetay(ymmId)
      setDetay(d)
    } catch (e) {
      setDetayHata(e.message)
    } finally {
      setDetayYukleniyor(false)
    }
  }

  if (filtreHata) return <HataKutusu hata={filtreHata} />
  if (hata && !veri) return <HataKutusu hata={hata} />

  const secenek = (liste) =>
    liste?.map((x) => (
      <option key={x.id} value={x.id}>
        {x.ad}
      </option>
    ))

  return (
    <div className="sayfa-giris">
      {/* Filtre çubuğu */}
      <form className="filtre-bar cam" onSubmit={uygula}>
        <label className="filtre-alan filtre-arama">
          Anahtar kelime
          <input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="örn. Mustang, Chevrolet C20"
          />
        </label>

        <label className="filtre-alan">
          Marka
          <select
            value={markaId}
            onChange={(e) => {
              setMarkaId(e.target.value)
              setModelId('')
            }}
          >
            <option value="">Tümü</option>
            {secenek(filtreListeleri?.markalar)}
          </select>
        </label>

        <label className="filtre-alan">
          Model
          <select value={modelId} onChange={(e) => setModelId(e.target.value)} disabled={!markaId}>
            <option value="">{markaId ? 'Tümü' : 'Önce marka seçin'}</option>
            {modeller.map((m) => (
              <option key={m.modelID} value={m.modelID}>
                {m.modelAdi}
              </option>
            ))}
          </select>
        </label>

        <label className="filtre-alan">
          Kasa tipi
          <select value={kasaTipiId} onChange={(e) => setKasaTipiId(e.target.value)}>
            <option value="">Tümü</option>
            {secenek(filtreListeleri?.kasalar)}
          </select>
        </label>

        <label className="filtre-alan">
          Çekiş
          <select value={cekisTipiId} onChange={(e) => setCekisTipiId(e.target.value)}>
            <option value="">Tümü</option>
            {secenek(filtreListeleri?.cekisler)}
          </select>
        </label>

        <label className="filtre-alan">
          Yakıt
          <select value={yakitTipiId} onChange={(e) => setYakitTipiId(e.target.value)}>
            <option value="">Tümü</option>
            {secenek(filtreListeleri?.yakitlar)}
          </select>
        </label>

        <label className="filtre-alan">
          Bölge
          <select value={bolgeId} onChange={(e) => setBolgeId(e.target.value)}>
            <option value="">Tümü</option>
            {secenek(filtreListeleri?.bolgeler)}
          </select>
        </label>

        <label className="filtre-alan">
          Yıl (en az)
          <input
            type="number"
            value={yilMin}
            onChange={(e) => setYilMin(e.target.value)}
            placeholder="1900"
            style={{ minWidth: 90 }}
          />
        </label>

        <label className="filtre-alan">
          Yıl (en çok)
          <input
            type="number"
            value={yilMax}
            onChange={(e) => setYilMax(e.target.value)}
            placeholder="2023"
            style={{ minWidth: 90 }}
          />
        </label>

        <div className="filtre-dugmeler">
          <button type="submit" className="dugme dugme-vurgu">
            Ara
          </button>
          <button type="button" className="dugme" onClick={temizle}>
            Temizle
          </button>
        </div>
      </form>

      {yerelHata ? <BosDurum mesaj={yerelHata} /> : null}
      {hata && veri ? <HataKutusu hata={hata} /> : null}

      {/* Sonuç tablosu */}
      <section className="kart cam">
        <h2 className="kart-baslik">Araçlar</h2>
        <div className="kart-aciklama">
          {veri
            ? `${sayi(veri.toplamKayit)} kayıt • satıra tıklayınca detay açılır (anahtar kelime araması '%..%' taramasıdır, ~1,3 sn sürebilir)`
            : 'Yükleniyor…'}
        </div>

        {yukleniyor && !veri ? (
          <Yukleniyor yukseklik={320} />
        ) : veri && veri.satirlar.length === 0 ? (
          <BosDurum mesaj="Bu filtrelerle araç bulunamadı. Filtreleri genişletip tekrar deneyin." />
        ) : (
          <>
            <div className="tablo-kutu" style={yukleniyor ? { opacity: 0.55 } : undefined}>
              <table className="tablo">
                <thead>
                  <tr>
                    <th>Gösterim adı</th>
                    <th>Marka</th>
                    <th>Model</th>
                    <th className="tablo-baslik-hucre">Yıl</th>
                    <th className="tablo-baslik-hucre">Kapı</th>
                    <th>Kasa</th>
                    <th>Çekiş</th>
                    <th>Yakıt</th>
                    <th className="tablo-baslik-hucre">Motor (CC)</th>
                  </tr>
                </thead>
                <tbody>
                  {veri?.satirlar.map((a) => (
                    <tr key={a.ymmID} className="tiklanabilir" onClick={() => detayiAc(a.ymmID)} title="Detayı görmek için tıklayın">
                      <td style={{ fontWeight: 600 }}>{a.gosterimAdi}</td>
                      <td>{a.markaAdi}</td>
                      <td>{a.modelAdi}</td>
                      <td className="tablo-sayi">{a.yil}</td>
                      <td className="tablo-sayi">{a.kapiSayisi ?? '—'}</td>
                      <td>{a.kasaTipiAdi === 'N/A' ? 'Bilinmiyor (N/A)' : a.kasaTipiAdi ?? '—'}</td>
                      <td>{a.cekisTipiAdi === 'N/A' ? 'Bilinmiyor (N/A)' : a.cekisTipiAdi ?? '—'}</td>
                      <td>{a.yakitTipiAdi ?? '—'}</td>
                      <td className="tablo-sayi">{a.motorHacmiCC ? sayi(a.motorHacmiCC) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sayfalama">
              <button className="dugme" disabled={sayfa <= 1 || yukleniyor} onClick={() => setSayfa((s) => s - 1)}>
                ← Önceki
              </button>
              <button
                className="dugme"
                disabled={!veri || sayfa >= veri.toplamSayfa || yukleniyor}
                onClick={() => setSayfa((s) => s + 1)}
              >
                Sonraki →
              </button>
              <label className="filtre-alan" style={{ flexDirection: 'row', alignItems: 'center' }}>
                Sayfa boyutu
                <select
                  value={sayfaBoyut}
                  onChange={(e) => {
                    setSayfaBoyut(Number(e.target.value))
                    setSayfa(1)
                  }}
                  style={{ minWidth: 76 }}
                >
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>
              <span className="sayfa-bilgi">
                {yukleniyor ? 'Yükleniyor…' : `Sayfa ${sayi(sayfa)} / ${sayi(veri?.toplamSayfa ?? 0)} • Toplam ${sayi(veri?.toplamKayit ?? 0)} kayıt`}
              </span>
            </div>
          </>
        )}
      </section>

      {/* Araç detay penceresi */}
      {detay && (
        <div className="modal-kaplayici" onClick={() => setDetay(null)}>
          <div className="modal-kart cam" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Araç detayı">
            <div className="modal-baslik">
              <div>
                <h2>{detay.arac?.gosterimAdi ?? 'Araç Detayı'}</h2>
                <div className="kart-aciklama" style={{ marginBottom: 0 }}>
                  YmmID: {detay.arac?.ymmID ?? '…'}
                </div>
              </div>
              <button className="dugme" onClick={() => setDetay(null)}>
                Kapat ✕
              </button>
            </div>

            {detayYukleniyor ? (
              <Yukleniyor yukseklik={180} />
            ) : detayHata ? (
              <HataKutusu hata={detayHata} />
            ) : detay.arac ? (
              <>
                <div className="detay-izgara">
                  {[
                    ['Marka', detay.arac.markaAdi],
                    ['Model', detay.arac.modelAdi],
                    ['Alt model', detay.arac.altModelAdi ?? '—'],
                    ['Donanım', detay.arac.donanimAdi ?? '—'],
                    ['Yıl', detay.arac.yil],
                    ['Kapı', detay.arac.kapiSayisi ?? '—'],
                    ['Kasa tipi', detay.arac.kasaTipiAdi ?? '—'],
                    ['Çekiş', detay.arac.cekisTipiAdi ?? '—'],
                    ['Yakıt', detay.arac.yakitTipiAdi ?? '—'],
                    ['Motor (CC)', detay.arac.motorHacmiCC ? sayi(detay.arac.motorHacmiCC) : '—'],
                    ['Motor (litre)', detay.arac.motorLitre ?? '—'],
                  ].map(([etiket, deger]) => (
                    <div key={etiket} className="detay-oge">
                      <div className="etiket">{etiket}</div>
                      <div className="deger">{deger}</div>
                    </div>
                  ))}
                </div>

                {detay.fiyatlari?.length > 0 ? (
                  <>
                    <UyariKutusu meta={meta} />
                    <h3 style={{ margin: '14px 0 8px', fontSize: 15 }}>Fiyat Geçmişi (sentetik)</h3>
                    <div className="tablo-kutu">
                      <table className="tablo">
                        <thead>
                          <tr>
                            <th>Tarih</th>
                            <th className="tablo-baslik-hucre">Tahmini fiyat</th>
                            <th>Kaynak</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detay.fiyatlari.map((f) => (
                            <tr key={f.tarih}>
                              <td>{tarih(f.tarih)}</td>
                              <td className="tablo-sayi">{para(f.tahminiFiyat)}</td>
                              <td>{f.kaynak}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <BosDurum mesaj="Bu aracın fiyat geçmişi yok. Fiyat kaydı yalnızca 5.000 araçta (model yılları 1975-2004) üretilmiştir." />
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
