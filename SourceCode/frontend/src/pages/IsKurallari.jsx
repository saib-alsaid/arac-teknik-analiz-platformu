import { useEffect, useState } from 'react'
import { api } from '../api'
import { HataKutusu, Yukleniyor } from '../components/Durum'

// İş Kuralları: Her kural canlı denenir. Deneme backend'de transaction içinde
// koşar ve ROLLBACK ile geri alınır; hiçbir deneme veriyi değiştirmez.
// Kuralları asıl zorlayan veritabanı kısıtlarıdır (CHECK/UNIQUE/FK/PK/NOT NULL/DEFAULT).
export default function IsKurallari() {
  const [kurallar, setKurallar] = useState(null)
  const [sonuclar, setSonuclar] = useState({})
  const [denenenId, setDenenenId] = useState(null)
  const [hata, setHata] = useState(null)

  useEffect(() => {
    api
      .isKurallari()
      .then((d) => setKurallar(d.kurallar))
      .catch((e) => setHata(e.message))
  }, [])

  async function dene(id) {
    setDenenenId(id)
    try {
      const d = await api.isKuralDene(id)
      setSonuclar((onceki) => ({ ...onceki, [id]: d }))
    } catch (e) {
      setSonuclar((onceki) => ({
        ...onceki,
        [id]: { engellendi: false, mesaj: e.message },
      }))
    } finally {
      setDenenenId(null)
    }
  }

  if (hata) return <HataKutusu hata={hata} />
  if (!kurallar) return <Yukleniyor yukseklik={420} adet={2} />

  return (
    <div className="sayfa-giris">
      <div className="kart-aciklama" style={{ fontSize: 13.5, marginBottom: 16 }}>
        Her deneme bir transaction içinde koşar ve <b style={{ color: '#d7daea' }}>ROLLBACK</b> ile geri alınır;
        yani kuralları denerken hiçbir kayıt kalıcı değişmez. Kuralların zorlayıcısı API değil,
        veritabanı kısıtlarıdır (CHECK, UNIQUE, FOREIGN KEY, PRIMARY KEY, NOT NULL, DEFAULT).
      </div>

      {kurallar.map((k) => {
        const sonuc = sonuclar[k.id]
        return (
          <section key={k.id} className="kart cam kural-kart">
            <div className="kart-ust">
              <div>
                <h2 className="kart-baslik" style={{ fontSize: 15 }}>
                  #{k.id} {k.ad}
                </h2>
                <div className="kart-aciklama" style={{ marginBottom: 0 }}>
                  {k.aciklama}
                </div>
              </div>
              <span className="rozet rozet-bekliyor">Kısıt: {k.kisit}</span>
            </div>

            <details style={{ marginTop: 10 }}>
              <summary style={{ cursor: 'pointer', color: '#9aa0bd', fontSize: 13 }}>
                Deneme SQL'i göster
              </summary>
              <pre className="kod-kutu">{k.testSql}</pre>
            </details>

            <div className="kural-sonuc">
              {sonuc ? (
                <>
                  {k.tip === 'varsayilan' ? (
                    <span className="rozet rozet-varsayilan">Varsayılan uygulandı ✓</span>
                  ) : sonuc.engellendi ? (
                    <span className="rozet rozet-engellendi">Engellendi ✓ SQL {sonuc.sqlHataNo}</span>
                  ) : (
                    <span className="rozet" style={{ background: 'rgba(240,98,166,.14)', color: '#ffb3d1', border: '1px solid rgba(240,98,166,.4)' }}>
                      Engellenmedi ✕
                    </span>
                  )}{' '}
                  {sonuc.mesaj}
                  {sonuc.hataMesaji ? (
                    <div style={{ marginTop: 6 }}>
                      <code>{sonuc.hataMesaji}</code>
                    </div>
                  ) : null}
                </>
              ) : (
                <span style={{ color: '#9aa0bd' }}>Henüz denenmedi.</span>
              )}
            </div>

            <button className="dugme dugme-vurgu" style={{ marginTop: 12 }} onClick={() => dene(k.id)} disabled={denenenId === k.id}>
              {denenenId === k.id ? 'Deneniyor…' : 'Canlı Dene (Rollback ile)'}
            </button>
          </section>
        )
      })}
    </div>
  )
}
