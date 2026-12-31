import { useEffect, useState } from 'react'
import { api } from '../api'
import { para, sayi, tarih } from '../format'
import { BosDurum, HataKutusu, SentetikBanner, Yukleniyor } from '../components/Durum'

// Veri Yönetimi: Markalar, Bölgeler, Araçlar ve Fiyat kayıtları için
// ekle/güncelle/sil ekranları. Tüm yazmalar backend üzerinden parametreli
// sorgularla yapılır; hedef veritabanı üstte açıkça gösterilir.
export default function VeriYonetimi({ meta }) {
  const [sekme, setSekme] = useState('markalar')
  const [mesaj, setMesaj] = useState(null) // { tip: 'basari' | 'hata', metin }

  const bildir = (tip, metin) => setMesaj({ tip, metin })
  const testDb = (meta?.veritabaniAdi ?? '').endsWith('_Test')

  return (
    <div className="sayfa-giris">
      <div className={`hedef-db cam ${testDb ? '' : 'canli'}`}>
        Hedef Veritabanı:
        <span className="db-adi">{meta?.veritabaniAdi ?? 'yükleniyor…'}</span>
        {testDb
          ? 'TEST veritabanı — yazma işlemleri burada güvenle denenebilir.'
          : 'Canlı veritabanı — yapılan değişiklikler kalıcıdır, dikkatli olun.'}
      </div>

      <div className="sekme-bar">
        {[
          ['markalar', 'Markalar'],
          ['bolgeler', 'Bölgeler'],
          ['araclar', 'Araçlar'],
          ['fiyatlar', 'Fiyat Kayıtları'],
        ].map(([id, ad]) => (
          <button
            key={id}
            className={`sekme ${sekme === id ? 'aktif' : ''}`}
            onClick={() => {
              setSekme(id)
              setMesaj(null)
            }}
          >
            {ad}
          </button>
        ))}
      </div>

      {mesaj ? (
        <div className={mesaj.tip === 'basari' ? 'basari-kutusu' : 'hata-kutusu'}>{mesaj.metin}</div>
      ) : null}

      {sekme === 'markalar' && <MarkaBolgeKisim tur="marka" bildir={bildir} />}
      {sekme === 'bolgeler' && <MarkaBolgeKisim tur="bolge" bildir={bildir} />}
      {sekme === 'araclar' && <AracKisim bildir={bildir} />}
      {sekme === 'fiyatlar' && <FiyatKisim meta={meta} bildir={bildir} />}
    </div>
  )
}

// Marka veya bölge için ortak ekle/güncelle/sil bölümü
function MarkaBolgeKisim({ tur, bildir }) {
  const [liste, setListe] = useState(null)
  const [hata, setHata] = useState(null)
  const [ad, setAd] = useState('')
  const [duzenleId, setDuzenleId] = useState(null)
  const [silOnayId, setSilOnayId] = useState(null)
  const [islemSuruyor, setIslemSuruyor] = useState(false)

  const baslik = tur === 'marka' ? 'Marka' : 'Bölge'

  async function yukle() {
    try {
      if (tur === 'marka') {
        const d = await api.markalarOzet()
        setListe(d.satirlar.map((m) => ({
          id: m.markaID,
          ad: m.markaAdi,
          ekstra: `${sayi(m.modelSayisi)} model • ${sayi(m.aracSayisi)} araç`,
        })))
      } else {
        const d = await api.bolgeler()
        setListe(d.satirlar.map((b) => ({
          id: b.bolgeID,
          ad: b.bolgeAdi,
          ekstra: `${sayi(b.baglantiSayisi)} bağlantı`,
        })))
      }
      setHata(null)
    } catch (e) {
      setHata(e)
    }
  }

  useEffect(() => {
    yukle()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function kaydet(e) {
    e.preventDefault()
    setIslemSuruyor(true)
    try {
      const sonuc =
        tur === 'marka'
          ? duzenleId
            ? await api.markaGuncelle(duzenleId, ad.trim())
            : await api.markaEkle(ad.trim())
          : duzenleId
            ? await api.bolgeGuncelle(duzenleId, ad.trim())
            : await api.bolgeEkle(ad.trim())
      bildir('basari', sonuc.mesaj)
      setAd('')
      setDuzenleId(null)
      await yukle()
    } catch (err) {
      bildir('hata', err.message)
    } finally {
      setIslemSuruyor(false)
    }
  }

  async function sil(id) {
    setIslemSuruyor(true)
    try {
      const sonuc = tur === 'marka' ? await api.markaSil(id) : await api.bolgeSil(id)
      bildir('basari', sonuc.mesaj)
      setSilOnayId(null)
      await yukle()
    } catch (err) {
      bildir('hata', err.message)
      setSilOnayId(null)
    } finally {
      setIslemSuruyor(false)
    }
  }

  if (hata) return <HataKutusu hata={hata} />
  if (!liste) return <Yukleniyor yukseklik={260} />

  return (
    <section className="kart cam">
      <h2 className="kart-baslik">{baslik} {duzenleId ? 'Güncelle' : 'Ekle'}</h2>
      <div className="kart-aciklama">
        {duzenleId ? 'Seçili kaydı güncelleyin veya vazgeçin.' : `Yeni ${baslik.toLocaleLowerCase('tr')} ekleyin (ad benzersiz olmalıdır).`}
      </div>

      <form className="form-izgara" onSubmit={kaydet} style={{ marginBottom: 16 }}>
        <label className="filtre-alan">
          {baslik} adı
          <input value={ad} onChange={(e) => setAd(e.target.value)} placeholder={`${baslik} adı yazın`} />
        </label>
        <div className="filtre-dugmeler">
          <button type="submit" className="dugme dugme-vurgu" disabled={islemSuruyor || !ad.trim()}>
            {duzenleId ? 'Kaydet' : 'Ekle'}
          </button>
          {duzenleId ? (
            <button
              type="button"
              className="dugme"
              onClick={() => {
                setDuzenleId(null)
                setAd('')
              }}
            >
              Vazgeç
            </button>
          ) : null}
        </div>
      </form>

      {liste.length === 0 ? (
        <BosDurum mesaj="Kayıt bulunamadı." />
      ) : (
        <div className="kaydir-kutu">
          {liste.map((k) => (
            <div key={k.id} className="fiyat-satir" style={{ gridTemplateColumns: '1fr auto auto' }}>
              <div>
                <div className="fiyat-ad">{k.ad}</div>
                <div className="fiyat-markas">{k.ekstra}</div>
              </div>
              <button
                className="dugme"
                onClick={() => {
                  setDuzenleId(k.id)
                  setAd(k.ad)
                  setSilOnayId(null)
                }}
              >
                Düzenle
              </button>
              {silOnayId === k.id ? (
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ color: '#ffb3d1', fontSize: 13 }}>Emin misiniz?</span>
                  <button className="dugme" disabled={islemSuruyor} onClick={() => sil(k.id)}>
                    Evet, sil
                  </button>
                  <button className="dugme" onClick={() => setSilOnayId(null)}>
                    Vazgeç
                  </button>
                </span>
              ) : (
                <button className="dugme" onClick={() => setSilOnayId(k.id)}>
                  Sil
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

// Araç ekle/güncelle/sil bölümü (liste ilk 20 kayıt ile başlar; detaylı arama Katalog sayfasındadır)
function AracKisim({ bildir }) {
  const [filtreler, setFiltreler] = useState(null)
  const [modeller, setModeller] = useState([])
  const [liste, setListe] = useState(null)
  const [hata, setHata] = useState(null)
  const [arama, setArama] = useState('')

  const [ymmId, setYmmId] = useState('')
  const [markaId, setMarkaId] = useState('')
  const [modelId, setModelId] = useState('')
  const [yil, setYil] = useState('')
  const [kapi, setKapi] = useState('')
  const [gosterim, setGosterim] = useState('')
  const [kasaId, setKasaId] = useState('')
  const [cekisId, setCekisId] = useState('')
  const [duzenleId, setDuzenleId] = useState(null)
  const [silOnayId, setSilOnayId] = useState(null)
  const [islemSuruyor, setIslemSuruyor] = useState(false)

  async function yukle(aramaMetni = arama) {
    try {
      const d = await api.araclar({ arama: aramaMetni.trim() || undefined, sayfa: 1, sayfaBoyut: 20 })
      setListe(d)
      setHata(null)
    } catch (e) {
      setHata(e)
    }
  }

  useEffect(() => {
    let iptal = false
    api
      .metaFiltreler()
      .then((d) => !iptal && setFiltreler(d))
      .catch((e) => !iptal && setHata(e))
    yukle('')
    return () => {
      iptal = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Marka değişince model listesini tazele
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

  function formuTemizle() {
    setYmmId('')
    setMarkaId('')
    setModelId('')
    setYil('')
    setKapi('')
    setGosterim('')
    setKasaId('')
    setCekisId('')
    setDuzenleId(null)
  }

  async function duzenleBasla(a) {
    try {
      const detay = await api.aracDetay(a.ymmID)
      const arac = detay.arac
      const marka = filtreler?.markalar.find((m) => m.ad === arac.markaAdi)
      const kasa = filtreler?.kasalar.find((k) => k.ad === arac.kasaTipiAdi)
      const cekis = filtreler?.cekisler.find((c) => c.ad === arac.cekisTipiAdi)
      setYmmId(String(arac.ymmID))
      setMarkaId(marka ? String(marka.id) : '')
      // Model listesi marka etkisinde gelecek; o gelince adı eşleştirmek için bekliyoruz
      setModelId('')
      setYil(String(arac.yil))
      setKapi(arac.kapiSayisi ? String(arac.kapiSayisi) : '')
      setGosterim(arac.gosterimAdi)
      setKasaId(kasa ? String(kasa.id) : '')
      setCekisId(cekis ? String(cekis.id) : '')
      setDuzenleId(arac.ymmID)
      if (marka) {
        const d = await api.modeller(marka.id)
        setModeller(d.satirlar)
        const model = d.satirlar.find((m) => m.modelAdi === arac.modelAdi)
        if (model) setModelId(String(model.modelID))
      }
    } catch (e) {
      bildir('hata', e.message)
    }
  }

  async function kaydet(e) {
    e.preventDefault()
    const govde = {
      ymmID: Number(ymmId),
      modelID: Number(modelId),
      yil: Number(yil),
      kapiSayisi: kapi === '' ? null : Number(kapi),
      gosterimAdi: gosterim.trim(),
      kasaTipiID: kasaId === '' ? null : Number(kasaId),
      cekisTipiID: cekisId === '' ? null : Number(cekisId),
    }
    setIslemSuruyor(true)
    try {
      const sonuc = duzenleId ? await api.aracGuncelle(duzenleId, govde) : await api.aracEkle(govde)
      bildir('basari', sonuc.mesaj)
      formuTemizle()
      await yukle()
    } catch (err) {
      bildir('hata', err.message)
    } finally {
      setIslemSuruyor(false)
    }
  }

  async function sil(ymmID) {
    setIslemSuruyor(true)
    try {
      const sonuc = await api.aracSil(ymmID)
      bildir('basari', sonuc.mesaj)
      setSilOnayId(null)
      if (duzenleId === ymmID) formuTemizle()
      await yukle()
    } catch (err) {
      bildir('hata', err.message)
      setSilOnayId(null)
    } finally {
      setIslemSuruyor(false)
    }
  }

  if (hata) return <HataKutusu hata={hata} />
  if (!liste || !filtreler) return <Yukleniyor yukseklik={340} />

  const secenek = (listeX) =>
    listeX?.map((x) => (
      <option key={x.id} value={x.id}>
        {x.ad}
      </option>
    ))

  return (
    <>
      <section className="kart cam" style={{ marginBottom: 16 }}>
        <h2 className="kart-baslik">Araç {duzenleId ? 'Güncelle' : 'Ekle'}</h2>
        <div className="kart-aciklama">
          Motor/donanım gibi bu formda olmayan alanlar güncelleme sırasında korunur. Yıl 1900-2030, kapı 1-8 olmalıdır.
        </div>
        <form className="form-izgara" onSubmit={kaydet}>
          <label className="filtre-alan">
            YmmID *
            <input type="number" value={ymmId} onChange={(e) => setYmmId(e.target.value)} disabled={!!duzenleId} placeholder="ör. 880000001" />
          </label>
          <label className="filtre-alan">
            Marka *
            <select value={markaId} onChange={(e) => { setMarkaId(e.target.value); setModelId('') }}>
              <option value="">Seçin</option>
              {secenek(filtreler.markalar)}
            </select>
          </label>
          <label className="filtre-alan">
            Model *
            <select value={modelId} onChange={(e) => setModelId(e.target.value)} disabled={!markaId}>
              <option value="">{markaId ? 'Seçin' : 'Önce marka seçin'}</option>
              {modeller.map((m) => (
                <option key={m.modelID} value={m.modelID}>
                  {m.modelAdi}
                </option>
              ))}
            </select>
          </label>
          <label className="filtre-alan">
            Yıl *
            <input type="number" value={yil} onChange={(e) => setYil(e.target.value)} placeholder="2020" />
          </label>
          <label className="filtre-alan">
            Kapı sayısı
            <input type="number" value={kapi} onChange={(e) => setKapi(e.target.value)} placeholder="4" />
          </label>
          <label className="filtre-alan">
            Gösterim adı *
            <input value={gosterim} onChange={(e) => setGosterim(e.target.value)} placeholder="Marka Model Yıl Donanım" />
          </label>
          <label className="filtre-alan">
            Kasa tipi
            <select value={kasaId} onChange={(e) => setKasaId(e.target.value)}>
              <option value="">(korunur/seçilmedi)</option>
              {secenek(filtreler.kasalar)}
            </select>
          </label>
          <label className="filtre-alan">
            Çekiş
            <select value={cekisId} onChange={(e) => setCekisId(e.target.value)}>
              <option value="">(korunur/seçilmedi)</option>
              {secenek(filtreler.cekisler)}
            </select>
          </label>
          <div className="filtre-dugmeler">
            <button type="submit" className="dugme dugme-vurgu" disabled={islemSuruyor}>
              {duzenleId ? 'Kaydet' : 'Araç Ekle'}
            </button>
            {duzenleId ? (
              <button type="button" className="dugme" onClick={formuTemizle}>
                Vazgeç
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="kart cam">
        <div className="kart-ust">
          <div>
            <h2 className="kart-baslik">Araç Listesi</h2>
            <div className="kart-aciklama">İlk 20 kayıt gösterilir; detaylı arama Araç Kataloğu sayfasındadır.</div>
          </div>
          <label className="menu-arama" style={{ marginBottom: 0 }}>
            <input value={arama} onChange={(e) => setArama(e.target.value)} placeholder="Gösterim adı ara" aria-label="Araç ara" />
          </label>
          <button className="dugme" onClick={() => yukle()}>Listele</button>
        </div>

        {liste.satirlar.length === 0 ? (
          <BosDurum mesaj="Kayıt bulunamadı." />
        ) : (
          <div className="tablo-kutu">
            <table className="tablo">
              <thead>
                <tr>
                  <th>YmmID</th>
                  <th>Gösterim adı</th>
                  <th>Marka</th>
                  <th className="tablo-baslik-hucre">Yıl</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {liste.satirlar.map((a) => (
                  <tr key={a.ymmID}>
                    <td>{sayi(a.ymmID)}</td>
                    <td style={{ fontWeight: 600 }}>{a.gosterimAdi}</td>
                    <td>{a.markaAdi}</td>
                    <td className="tablo-sayi">{a.yil}</td>
                    <td>
                      <span style={{ display: 'flex', gap: 8 }}>
                        <button className="dugme" onClick={() => duzenleBasla(a)}>Düzenle</button>
                        {silOnayId === a.ymmID ? (
                          <>
                            <span style={{ color: '#ffb3d1', fontSize: 13, alignSelf: 'center' }}>Emin misiniz?</span>
                            <button className="dugme" disabled={islemSuruyor} onClick={() => sil(a.ymmID)}>Evet, sil</button>
                            <button className="dugme" onClick={() => setSilOnayId(null)}>Vazgeç</button>
                          </>
                        ) : (
                          <button className="dugme" onClick={() => setSilOnayId(a.ymmID)}>Sil</button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

// Fiyat kayıtları: araç seç, fiyatlarını listele, ekle/sil
function FiyatKisim({ meta, bildir }) {
  const [ymmInput, setYmmInput] = useState('')
  const [secili, setSecili] = useState(null)
  const [hata, setHata] = useState(null)
  const [tarihInput, setTarihInput] = useState('')
  const [fiyatInput, setFiyatInput] = useState('')
  const [duzenleId, setDuzenleId] = useState(null)
  const [duzenleTarih, setDuzenleTarih] = useState('')
  const [duzenleFiyat, setDuzenleFiyat] = useState('')
  const [silOnayId, setSilOnayId] = useState(null)
  const [islemSuruyor, setIslemSuruyor] = useState(false)

  // Geçerli kimlik: boş olmayan, tam sayı ve pozitif. Değilse API çağrısı YAPILMAZ.
  const ymmSayi = Number(ymmInput)
  const gecerliYmm = ymmInput.trim() !== '' && Number.isInteger(ymmSayi) && ymmSayi > 0

  async function getir(ymmID) {
    if (!Number.isInteger(ymmID) || ymmID <= 0) {
      const hata = new Error('Lütfen geçerli bir araç kimliği girin.')
      hata.status = 400
      setSecili(null)
      setHata(hata)
      return null
    }
    try {
      const d = await api.aracDetay(ymmID)
      setSecili(d)
      setHata(null)
      return d
    } catch (e) {
      setSecili(null)
      setHata(e)
      return null
    }
  }

  async function ekle(e) {
    e.preventDefault()
    if (!secili) return
    setIslemSuruyor(true)
    try {
      const sonuc = await api.fiyatEkle({
        ymmID: secili.arac.ymmID,
        tarih: tarihInput,
        tahminiFiyat: Number(fiyatInput),
      })
      bildir('basari', sonuc.mesaj)
      setTarihInput('')
      setFiyatInput('')
      await getir(secili.arac.ymmID)
    } catch (err) {
      bildir('hata', err.message)
    } finally {
      setIslemSuruyor(false)
    }
  }

  function duzenleBasla(f) {
    setDuzenleId(f.fiyatID)
    setDuzenleTarih(f.tarih.slice(0, 10))
    setDuzenleFiyat(String(f.tahminiFiyat))
    setSilOnayId(null)
  }

  async function guncelle(e) {
    e.preventDefault()
    if (duzenleId === null) return
    setIslemSuruyor(true)
    try {
      const sonuc = await api.fiyatGuncelle(duzenleId, {
        tarih: duzenleTarih,
        tahminiFiyat: Number(duzenleFiyat),
      })
      bildir('basari', sonuc.mesaj)
      setDuzenleId(null)
      await getir(secili.arac.ymmID)
    } catch (err) {
      bildir('hata', err.message)
    } finally {
      setIslemSuruyor(false)
    }
  }

  async function sil(fiyatId) {
    setIslemSuruyor(true)
    try {
      const sonuc = await api.fiyatSil(fiyatId)
      bildir('basari', sonuc.mesaj)
      setSilOnayId(null)
      await getir(secili.arac.ymmID)
    } catch (err) {
      bildir('hata', err.message)
      setSilOnayId(null)
    } finally {
      setIslemSuruyor(false)
    }
  }

  return (
    <section className="kart cam">
      <h2 className="kart-baslik">Fiyat Kayıtları</h2>
      <div className="kart-aciklama">Sentetik fiyat verisi; araç kimliği (YmmID) ile çalışır.</div>

      <form
        className="form-izgara"
        onSubmit={(e) => {
          e.preventDefault()
          getir(Number(ymmInput))
        }}
        style={{ marginBottom: 16 }}
      >
        <label className="filtre-alan">
          Araç kimliği (YmmID)
          <input type="number" value={ymmInput} onChange={(e) => setYmmInput(e.target.value)} placeholder="ör. 73920154 (Porsche 911)" />
        </label>
        <div className="filtre-dugmeler">
          <button type="submit" className="dugme dugme-vurgu" disabled={!gecerliYmm}>Araç Bilgilerini Getir</button>
        </div>
      </form>

      {hata ? <HataKutusu hata={hata} /> : null}

      {!secili && !hata ? <BosDurum mesaj="Fiyatlarını görmek için bir araç kimliği girin. (İpucu: Katalog sayfasından bir YmmID kopyalayabilirsiniz.)" /> : null}

      {secili && (
        <>
          <div style={{ fontSize: 14, marginBottom: 4 }}>
            <b>{secili.arac.gosterimAdi}</b> <span style={{ color: '#9aa0bd' }}>({secili.arac.markaAdi} • {secili.arac.yil})</span>
          </div>
          <SentetikBanner meta={meta} />

          <form className="form-izgara" onSubmit={ekle} style={{ margin: '14px 0 16px' }}>
            <label className="filtre-alan">
              Tarih
              <input type="date" value={tarihInput} onChange={(e) => setTarihInput(e.target.value)} />
            </label>
            <label className="filtre-alan">
              Tahmini fiyat (sentetik)
              <input type="number" step="0.01" value={fiyatInput} onChange={(e) => setFiyatInput(e.target.value)} placeholder="ör. 25000" />
            </label>
            <div className="filtre-dugmeler">
              <button type="submit" className="dugme dugme-vurgu" disabled={islemSuruyor || !tarihInput || !fiyatInput}>
                Fiyat Ekle
              </button>
            </div>
          </form>

          {secili.fiyatlari.length === 0 ? (
            <BosDurum mesaj="Bu aracın fiyat kaydı yok." />
          ) : (
            <div className="tablo-kutu">
              <table className="tablo">
                <thead>
                  <tr>
                    <th>Tarih</th>
                    <th className="tablo-baslik-hucre">Fiyat</th>
                    <th>Kaynak</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {secili.fiyatlari.map((f) => (
                    <tr key={f.fiyatID}>
                      {duzenleId === f.fiyatID ? (
                        <>
                          <td>
                            <input type="date" value={duzenleTarih} onChange={(e) => setDuzenleTarih(e.target.value)} aria-label="Tarih" />
                          </td>
                          <td className="tablo-sayi">
                            <input type="number" step="0.01" value={duzenleFiyat} onChange={(e) => setDuzenleFiyat(e.target.value)} aria-label="Tahmini fiyat" style={{ width: 130 }} />
                          </td>
                          <td>{f.kaynak}</td>
                          <td>
                            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <button className="dugme dugme-vurgu" disabled={islemSuruyor || !duzenleTarih || !duzenleFiyat} onClick={guncelle}>Kaydet</button>
                              <button className="dugme" disabled={islemSuruyor} onClick={() => setDuzenleId(null)}>Vazgeç</button>
                            </span>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>{tarih(f.tarih)}</td>
                          <td className="tablo-sayi">{para(f.tahminiFiyat)}</td>
                          <td>{f.kaynak}</td>
                          <td>
                            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <button className="dugme" disabled={islemSuruyor} onClick={() => duzenleBasla(f)}>Düzenle</button>
                              {silOnayId === f.fiyatID ? (
                                <>
                                  <span style={{ color: '#ffb3d1', fontSize: 13 }}>Emin misiniz?</span>
                                  <button className="dugme" disabled={islemSuruyor} onClick={() => sil(f.fiyatID)}>Evet, sil</button>
                                  <button className="dugme" onClick={() => setSilOnayId(null)}>Vazgeç</button>
                                </>
                              ) : (
                                <button className="dugme" onClick={() => setSilOnayId(f.fiyatID)}>Sil</button>
                              )}
                            </span>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}
