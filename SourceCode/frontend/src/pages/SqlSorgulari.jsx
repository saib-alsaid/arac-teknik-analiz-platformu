import { useEffect, useState } from 'react'
import { api } from '../api'
import { sayi } from '../format'
import { BosDurum, HataKutusu, SentetikBanner, Yukleniyor } from '../components/Durum'

// SQL Sorguları: Sorgu metinleri backend tarafından TumKodlar.sql Bölüm 7'den
// okunur (tek kaynak). Burada serbest SQL yazılamaz; yalnızca listedeki
// sorgular, ID ile ve parametreleriyle çalıştırılır.
export default function SqlSorgulari({ meta }) {
  const [liste, setListe] = useState(null)
  const [seciliId, setSeciliId] = useState(null)
  const [degerler, setDegerler] = useState({})
  const [sonuc, setSonuc] = useState(null)
  const [hata, setHata] = useState(null)
  const [calisiyor, setCalisiyor] = useState(false)

  useEffect(() => {
    api
      .sqlSorgulari()
      .then((d) => {
        setListe(d.sorgular)
        if (d.sorgular.length) sec(0, d.sorgular)
      })
      .catch((e) => setHata(e))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function sec(sira, kaynakListe) {
    const listeX = kaynakListe ?? liste
    const sorgu = listeX[sira]
    if (!sorgu) return
    setSeciliId(sorgu.id)
    setSonuc(null)
    setHata(null)
    const baslangic = {}
    sorgu.parametreler.forEach((p) => {
      baslangic[p.ad] = p.varsayilan
    })
    setDegerler(baslangic)
  }

  const secili = liste?.find((s) => s.id === seciliId) ?? null

  async function calistir() {
    if (!secili) return
    setCalisiyor(true)
    setHata(null)
    setSonuc(null)
    try {
      const d = await api.sqlCalistir(secili.id, degerler)
      setSonuc(d)
    } catch (e) {
      setHata(e)
    } finally {
      setCalisiyor(false)
    }
  }

  if (!liste) return hata ? <HataKutusu hata={hata} /> : <Yukleniyor yukseklik={420} />

  const kolonlar = sonuc?.satirlar?.length ? Object.keys(sonuc.satirlar[0]) : []

  return (
    <div className="sayfa-giris">
      <SentetikBanner meta={meta} />
      <div className="kart-aciklama" style={{ marginBottom: 12, fontSize: 13.5 }}>
        Sorgu kodları <b>TumKodlar.sql Bölüm 7</b>'den okunur (tek kaynak). Buradan serbest SQL çalıştırılamaz;
        yalnızca listeden sorgu seçilir ve parametreleri doldurulur.
      </div>

      <div className="sorgu-duzeni">
        {/* Sorgu listesi */}
        <div className="sorgu-liste cam" style={{ padding: 12 }}>
          {liste.map((s, i) => (
            <button key={s.id} className={s.id === seciliId ? 'aktif' : ''} onClick={() => sec(i)}>
              <b style={{ color: '#9be7f5', marginRight: 8 }}>#{s.id}</b>
              {s.ad}
            </button>
          ))}
        </div>

        {/* Seçili sorgu detayı + çalıştırma + sonuç */}
        <section className="kart cam">
          {secili ? (
            <>
              <h2 className="kart-baslik">Sorgu #{secili.id}: {secili.ad}</h2>
              <div className="kart-aciklama">
                <b style={{ color: '#d7daea' }}>Amaç:</b> {secili.amac || '—'}
                <br />
                <b style={{ color: '#d7daea' }}>Teknik:</b> {secili.teknik || '—'}
                {secili.parametreAciklama ? (
                  <>
                    <br />
                    <b style={{ color: '#d7daea' }}>Parametreler:</b> {secili.parametreAciklama}
                  </>
                ) : null}
              </div>

              <div className="kart-aciklama" style={{ marginBottom: 0 }}>SQL kodu (TumKodlar.sql):</div>
              <pre className="kod-kutu">{secili.sql}</pre>

              {secili.parametreler.length > 0 ? (
                <div className="form-izgara" style={{ marginBottom: 14 }}>
                  {secili.parametreler.map((p) => (
                    <label key={p.ad} className="filtre-alan">
                      @{p.ad} ({p.tip.toLowerCase()})
                      <input
                        type={p.tip === 'DATE' ? 'date' : 'text'}
                        value={degerler[p.ad] ?? ''}
                        onChange={(e) =>
                          setDegerler((onceki) => ({ ...onceki, [p.ad]: e.target.value }))
                        }
                      />
                    </label>
                  ))}
                </div>
              ) : null}

              <button className="dugme dugme-vurgu" onClick={calistir} disabled={calisiyor}>
                {calisiyor ? 'Çalışıyor…' : '▶ Sorguyu Çalıştır'}
              </button>

              {hata ? (
                <div style={{ marginTop: 14 }}>
                  <HataKutusu hata={hata} />
                </div>
              ) : null}

              {sonuc ? (
                <div style={{ marginTop: 18 }}>
                  <div className="kart-aciklama">
                    <b style={{ color: '#fff' }}>{sayi(sonuc.satirSayisi)} kayıt</b> döndürüldü.
                  </div>
                  {sonuc.satirlar.length === 0 ? (
                    <BosDurum mesaj="Sorgu 0 kayıt döndürdü (boş sonuç da geçerli bir sonuçtur)." />
                  ) : (
                    <div className="tablo-kutu">
                      <table className="tablo">
                        <thead>
                          <tr>
                            {kolonlar.map((k) => (
                              <th key={k}>{k}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sonuc.satirlar.map((satir, i) => (
                            <tr key={i}>
                              {kolonlar.map((k) => (
                                <td key={k}>{hucre(satir[k])}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : null}
            </>
          ) : (
            <BosDurum mesaj="Sorgu bulunamadı." />
          )}
        </section>
      </div>
    </div>
  )
}

// Hücre değerini gösterime çevirir (tarih ve sayılar okunaklı yazılır)
function hucre(deger) {
  if (deger === null || deger === undefined) return '—'
  if (typeof deger === 'number') {
    return Number.isInteger(deger)
      ? sayi(deger)
      : new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(deger)
  }
  if (typeof deger === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(deger)) {
    return new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(deger))
  }
  return String(deger)
}
