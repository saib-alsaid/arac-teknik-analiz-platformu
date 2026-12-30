import { IkonUyari } from './Ikonlar'

// Ortak durum görünümleri: yükleniyor (iskelet), boş sonuç, hata ve sentetik fiyat uyarısı.
// Her sayfa bunları kullanır; Ana Panel'deki UyariKutusu buraya taşındı (tek tanım).
export function UyariKutusu({ meta }) {
  if (!meta) return null
  return (
    <div className="uyari-kutusu" role="note">
      <span className="uyari-isareti">
        <IkonUyari />
      </span>
      <span>
        <b>Uyarı:</b> {meta.fiyatUyari} {meta.fiyatYilNotu}
      </span>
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

export function HataKutusu({ hata }) {
  if (!hata) return null
  return (
    <div className="hata-kutusu">
      Veriler yüklenemedi: <b>{hata}</b>
      <br />
      Backend'in çalıştığından emin olun (tekrar denemek için sayfayı yenileyin).
    </div>
  )
}
