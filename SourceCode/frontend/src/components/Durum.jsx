import { useState } from 'react'
import { IkonUyari } from './Ikonlar'

// Ortak durum görünümleri: yükleniyor (iskelet), boş sonuç, hata ve sentetik fiyat uyarısı.
// Sentetik uyarısı sayfa başına TEK KEZ, üstte tek satırlık bant olarak gösterilir;
// tam metin "Detay" düğmesiyle açılır. Kart kart tekrar edilmez.
export function SentetikBanner({ meta }) {
  const [acik, setAcik] = useState(false)
  if (!meta) return null
  return (
    <div className="sentetik-banner" role="note" style={{ marginBottom: 14 }}>
      <span className="uyari-isareti">
        <IkonUyari />
      </span>
      <span className="sentetik-metin">
        Sentetik demo verisi: gerçek piyasa fiyatı değildir (model yılları 1975-2004).
      </span>
      <button type="button" className="detay-dugme" onClick={() => setAcik((v) => !v)}>
        {acik ? 'Detayı gizle' : 'Detay'}
      </button>
      {acik ? (
        <span className="sentetik-detay">
          {meta.fiyatUyari} {meta.fiyatYilNotu}
        </span>
      ) : null}
    </div>
  )
}

export function Yukleniyor({ yukseklik = 220, adet = 1 }) {
  return (
    <div className="sayfa-giris">
      {Array.from({ length: adet }).map((_, i) => (
        <div key={i} className="iskelet" style={{ height: yukseklik, marginBottom: 16 }} />
      ))}
    </div>
  )
}

export function BosDurum({ mesaj = 'Kayıt bulunamadı.' }) {
  return <div className="bos-kutu">{mesaj}</div>
}

// Hata kutusu kuralları:
// - 404 (örn. "Araç bulunamadı"): yalnızca mesaj gösterilir, yanıltıcı "backend" ipucu YOK.
// - Bağlantı hatası (status 0, fetch başarısız): "backend çalışmıyor" ipucu gösterilir.
// - Diğerleri: genel önek + mesaj.
export function HataKutusu({ hata }) {
  if (!hata) return null
  const mesaj = hata.mesaj || hata.message || String(hata)
  const durum = hata.status

  if (durum === 404) {
    return <div className="hata-kutusu">{mesaj}</div>
  }

  return (
    <div className="hata-kutusu">
      Veriler yüklenemedi: <b>{mesaj}</b>
      {durum === 0 ? (
        <>
          <br />
          Backend'in çalıştığından emin olun (tekrar denemek için sayfayı yenileyin).
        </>
      ) : null}
    </div>
  )
}
