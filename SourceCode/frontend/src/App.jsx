import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import AnaPanel from './pages/AnaPanel'
import MarkalarBolge from './pages/MarkalarBolge'
import FiyatAnalizi from './pages/FiyatAnalizi'
import AracKatalogu from './pages/AracKatalogu'
import VeriYonetimi from './pages/VeriYonetimi'
import SqlSorgulari from './pages/SqlSorgulari'
import IsKurallari from './pages/IsKurallari'
import { api } from './api'
import { tarih } from './format'
import { IkonGrafik } from './components/Ikonlar'

// Sayfa adları (kenar çubuğu ile aynı)
const SAYFA_ADLARI = {
  panel: 'Ana Panel',
  markalar: 'Markalar ve Bölgeler',
  fiyat: 'Fiyat Analizi',
  katalog: 'Araç Kataloğu',
  veri: 'Veri Yönetimi',
  sql: 'SQL Sorguları',
  kurallar: 'İş Kuralları',
}

export default function App() {
  // Sayfa adres çubuğundaki # ile de seçilebilir (örn. #fiyat): rapor ekran görüntüleri için de kullanışlıdır.
  const hashSayfasi = () => {
    const h = window.location.hash.replace('#', '')
    return SAYFA_ADLARI[h] ? h : 'panel'
  }
  const [aktifSayfa, setAktifSayfa] = useState(hashSayfasi)

  useEffect(() => {
    const degisince = () => setAktifSayfa(hashSayfasi())
    window.addEventListener('hashchange', degisince)
    return () => window.removeEventListener('hashchange', degisince)
  }, [])

  useEffect(() => {
    if (window.location.hash.replace('#', '') !== aktifSayfa)
      window.location.hash = aktifSayfa
  }, [aktifSayfa])
  const [meta, setMeta] = useState(null)
  const [tarihSecimi, setTarihSecimi] = useState('tum')
  const [metaHata, setMetaHata] = useState(null)

  // En son fiyat dönemi ve genel toplamlar üst başlıkta gösterilir (API'den gelir)
  useEffect(() => {
    api
      .meta()
      .then(setMeta)
      .catch((e) => setMetaHata(e.message))
  }, [])

  const altBasliklar = {
    panel: meta ? `Genel bakış • Son fiyat dönemi: ${tarih(meta.enSonFiyatTarihi)}` : 'Yükleniyor…',
    markalar: 'Marka özetleri, bölge dağılımı ve kasa x çekiş matrisi',
    fiyat: 'Sentetik fiyat verisiyle marka karşılaştırması ve dağılım analizi',
    katalog: '311 binden fazla araçta filtreli, sayfalı arama • satıra tıklayınca detay açılır',
    veri: 'Marka, bölge, araç ve fiyat kayıtlarını yönetin (hedef veritabanı üstte görünür)',
    sql: 'TumKodlar.sql Bölüm 7 sorgularını parametreleriyle çalıştırın (serbest SQL yok)',
    kurallar: 'Kurallar veritabanı kısıtlarıyla canlı denenir; denemeler rollback ile geri alınır',
  }
  const altBaslik = altBasliklar[aktifSayfa] ?? 'Bu sayfa sonraki aşamada eklenecektir'

  // CSV butonu: Ana Panel, son fiyat listesini indirmek için olayı dinler
  const csvIndir = () => window.dispatchEvent(new Event('csv-indir'))

  return (
    <>
      <Sidebar aktif={aktifSayfa} setAktif={setAktifSayfa} veritabaniAdi={meta?.veritabaniAdi} />

      <main className="ana">
        <Header
          baslik={SAYFA_ADLARI[aktifSayfa]}
          altBaslik={altBaslik}
          tarihSecimi={tarihSecimi}
          setTarihSecimi={setTarihSecimi}
          csvAktif={aktifSayfa === 'panel'}
          onCsv={csvIndir}
        />

        {metaHata ? (
          <div className="hata-kutusu">
            Sunucu bilgisi alınamadı: <b>{metaHata}</b>
            <br />
            Backend'in çalıştığından emin olun.
          </div>
        ) : aktifSayfa === 'panel' ? (
          <AnaPanel meta={meta} tarihSecimi={tarihSecimi} />
        ) : aktifSayfa === 'markalar' ? (
          <MarkalarBolge />
        ) : aktifSayfa === 'fiyat' ? (
          <FiyatAnalizi meta={meta} tarihSecimi={tarihSecimi} />
        ) : aktifSayfa === 'katalog' ? (
          <AracKatalogu meta={meta} />
        ) : aktifSayfa === 'veri' ? (
          <VeriYonetimi meta={meta} />
        ) : aktifSayfa === 'sql' ? (
          <SqlSorgulari />
        ) : aktifSayfa === 'kurallar' ? (
          <IsKurallari />
        ) : (
          <section className="yakinda cam sayfa-giris">
            <span style={{ color: '#8b7cf6' }}>
              <IkonGrafik />
            </span>
            <h2>{SAYFA_ADLARI[aktifSayfa]}</h2>
            <p>
              Bu sayfa bir sonraki aşamada eklenecektir. Şimdilik gösterilen hiçbir veri örnek değildir;
              her sayı ve grafik, backend API üzerinden veritabanından gelir.
            </p>
          </section>
        )}
      </main>
    </>
  )
}
