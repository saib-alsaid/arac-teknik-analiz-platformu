import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { api, secimeGoreBaslangic } from '../api'
import { kisaSayi, para, sayi, tarih, yuzde } from '../format'
import { BosDurum, HataKutusu, SentetikBanner, Yukleniyor } from '../components/Durum'

// Fiyat Analizi: iki marka karşılaştırması, dönem değişimi (%), histogram ve
// yakıt/çekiş istatistikleri. Fiyatların tamamı sentetik demo verisidir;
// uyarı bandı sayfa üstünde tek kez görünür, farklar piyasa sonucu değildir.

const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
// Eksen etiketi için kısa tarih ("Eyl 2026"): uzun etiket son noktada kırpılıyordu.
function kisaTarih(iso) {
  const d = new Date(iso)
  return `${AYLAR[d.getMonth()]} ${d.getFullYear()}`
}
export default function FiyatAnalizi({ meta, tarihSecimi }) {
  const [markalar, setMarkalar] = useState([])
  const [markaAId, setMarkaAId] = useState(null)
  const [markaBId, setMarkaBId] = useState(null)
  const [karsilastirma, setKarsilastirma] = useState(null)
  const [degisim, setDegisim] = useState([])
  const [histogram, setHistogram] = useState([])
  const [kova, setKova] = useState(5000)
  const [yakitlar, setYakitlar] = useState([])
  const [cekisler, setCekisler] = useState([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState(null)
  const [yerelHata, setYerelHata] = useState(null)

  const karsRef = useRef(null)
  const karsChartRef = useRef(null)
  const histRef = useRef(null)
  const histChartRef = useRef(null)

  // Tarih aralığı üst başlıktaki seçiciyle aynıdır (en son döneme göreli)
  const baslangic = useMemo(() => secimeGoreBaslangic(meta, tarihSecimi), [meta, tarihSecimi])
  const bitis = meta?.enSonFiyatTarihi ? meta.enSonFiyatTarihi.slice(0, 10) : null

  // Marka listesi + varsayılan seçimler: fiyat verisi olan markalardan seçilir
  // (bazı markalarda hiç fiyat kaydı yoktur; örn. varsayılan karşılaştırma boş seriyle açılırdı).
  useEffect(() => {
    let iptal = false
    Promise.all([api.metaFiltreler(), api.fiyatDegisim().catch(() => ({ satirlar: [] }))])
      .then(([d, deg]) => {
        if (iptal) return
        setMarkalar(d.markalar)
        const verili = (deg.satirlar || []).map((s) => s.markaAdi)
        const tercih = ['Ford', 'Chevrolet', 'BMW'].filter((ad) => verili.includes(ad))
        const adaylar = [...tercih, ...verili.filter((ad) => !tercih.includes(ad))]
        const bul = (ad) => d.markalar.find((m) => m.ad === ad)?.id ?? null
        setMarkaAId(bul(adaylar[0]) ?? d.markalar[0]?.id ?? null)
        setMarkaBId(bul(adaylar[1]) ?? d.markalar[1]?.id ?? null)
      })
      .catch((e) => !iptal && setHata(e))
    return () => {
      iptal = true
    }
  }, [])

  // Yakıt ve çekiş istatistikleri (bir kez)
  useEffect(() => {
    let iptal = false
    Promise.all([api.fiyatYakit(), api.fiyatCekis()])
      .then(([y, c]) => {
        if (iptal) return
        setYakitlar(y.satirlar)
        setCekisler(c.satirlar)
      })
      .catch((e) => !iptal && setHata(e))
    return () => {
      iptal = true
    }
  }, [])

  // Karşılaştırma serisi
  useEffect(() => {
    if (markaAId === null || markaBId === null) return undefined
    if (markaAId === markaBId) {
      setYerelHata('Karşılaştırılacak iki marka birbirinden farklı olmalıdır.')
      setKarsilastirma(null)
      return undefined
    }
    setYerelHata(null)
    let iptal = false
    setYukleniyor(true)
    api
      .fiyatKarsilastir(markaAId, markaBId, baslangic, bitis)
      .then((d) => !iptal && setKarsilastirma(d))
      .catch((e) => !iptal && setHata(e))
      .finally(() => !iptal && setYukleniyor(false))
    return () => {
      iptal = true
    }
  }, [markaAId, markaBId, baslangic, bitis])

  // Dönem değişimi ve histogram, tarih seçimine bağlı
  useEffect(() => {
    let iptal = false
    api
      .fiyatDegisim(baslangic, bitis)
      .then((d) => !iptal && setDegisim(d.satirlar))
      .catch((e) => !iptal && setHata(e))
    return () => {
      iptal = true
    }
  }, [baslangic, bitis])

  useEffect(() => {
    let iptal = false
    api
      .fiyatHistogram(kova, baslangic, bitis)
      .then((d) => !iptal && setHistogram(d.satirlar))
      .catch((e) => !iptal && setHata(e))
    return () => {
      iptal = true
    }
  }, [kova, baslangic, bitis])

  // Karşılaştırma grafiği
  useEffect(() => {
    if (!karsRef.current || !karsilastirma?.satirlar?.length) return undefined
    if (!karsChartRef.current) karsChartRef.current = echarts.init(karsRef.current)
    const grafik = karsChartRef.current
    const satirlar = karsilastirma.satirlar

    grafik.setOption({
      tooltip: { trigger: 'axis' },
      legend: { top: 0, right: 0, textStyle: { color: '#c6c9de' } },
      grid: { left: 8, right: 36, top: 36, bottom: 4, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: satirlar.map((s) => kisaTarih(s.tarih)),
        axisLabel: { color: '#9aa0bd', hideOverlap: true },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.15)' } },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: { color: '#9aa0bd', formatter: kisaSayi },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
      },
      series: [
        {
          name: karsilastirma.markaA,
          type: 'line',
          smooth: true,
          showSymbol: true,
          symbolSize: 8,
          color: '#8b7cf6',
          lineStyle: { width: 3 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(139,124,246,0.40)' },
              { offset: 1, color: 'rgba(139,124,246,0.03)' },
            ]),
          },
          data: satirlar.map((s) => s.markaAOrtalama),
        },
        {
          name: karsilastirma.markaB,
          type: 'line',
          smooth: true,
          showSymbol: true,
          symbolSize: 8,
          color: '#4fd1e8',
          lineStyle: { width: 3 },
          data: satirlar.map((s) => s.markaBOrtalama),
        },
      ],
    })

    const yenile = () => grafik.resize()
    window.addEventListener('resize', yenile)
    return () => {
      window.removeEventListener('resize', yenile)
      grafik.dispose()
      karsChartRef.current = null
    }
  }, [karsilastirma])

  // Histogram grafiği
  useEffect(() => {
    if (!histRef.current || histogram.length === 0) return undefined
    if (!histChartRef.current) histChartRef.current = echarts.init(histRef.current)
    const grafik = histChartRef.current

    grafik.setOption({
      tooltip: {
        formatter: (p) => `${sayi(p.value[0])} - ${sayi(p.value[0] + kova)} arası<br/><b>${sayi(p.value[1])}</b> kayıt`,
      },
      grid: { left: 8, right: 12, top: 22, bottom: 4, containLabel: true },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#9aa0bd', formatter: kisaSayi },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#9aa0bd' },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
      },
      series: [
        {
          type: 'bar',
          barWidth: '88%',
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#8b7cf6' },
              { offset: 1, color: 'rgba(240,98,166,0.55)' },
            ]),
            borderRadius: [6, 6, 0, 0],
          },
          data: histogram.map((h) => [h.kovaBaslangic, h.kayitSayisi]),
        },
      ],
    })

    const yenile = () => grafik.resize()
    window.addEventListener('resize', yenile)
    return () => {
      window.removeEventListener('resize', yenile)
      grafik.dispose()
      histChartRef.current = null
    }
  }, [histogram, kova])

  if (hata) return <HataKutusu hata={hata} />

  // Seçili aralıkta fiyat kaydı olmayan marka(lar) açıkça belirtilir (boş seri çizilmez)
  const veriYok = karsilastirma
    ? [
        [karsilastirma.markaA, karsilastirma.markaAKayitSayisi],
        [karsilastirma.markaB, karsilastirma.markaBKayitSayisi],
      ]
        .filter(([, sayi]) => !sayi)
        .map(([ad]) => ad)
    : []

  const secenekler = markalar.map((m) => (
    <option key={m.id} value={m.id}>
      {m.ad}
    </option>
  ))

  return (
    <div className="sayfa-giris">
      <SentetikBanner meta={meta} />
      {/* Marka karşılaştırma */}
      <section className="kart cam" style={{ marginBottom: 16 }}>
        <div className="kart-ust">
          <div>
            <h2 className="kart-baslik">İki Markanın Fiyat Karşılaştırması</h2>
            <div className="kart-aciklama">Dönem bazında ortalama fiyat serileri</div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <label className="filtre-alan">
              1. Marka
              <select value={markaAId ?? ''} onChange={(e) => setMarkaAId(Number(e.target.value))} disabled={!markalar.length}>
                {secenekler}
              </select>
            </label>
            <label className="filtre-alan">
              2. Marka
              <select value={markaBId ?? ''} onChange={(e) => setMarkaBId(Number(e.target.value))} disabled={!markalar.length}>
                {secenekler}
              </select>
            </label>
          </div>
        </div>

        
        {yerelHata ? (
          <BosDurum mesaj={yerelHata} />
        ) : yukleniyor && !karsilastirma ? (
          <Yukleniyor yukseklik={290} />
        ) : veriYok.length ? (
          <BosDurum mesaj={`${veriYok.join(' ve ')} için seçili aralıkta fiyat kaydı yok; karşılaştırma grafiği çizilemez. Başka marka seçin.`} />
        ) : !karsilastirma?.satirlar?.length ? (
          <BosDurum mesaj="Seçili aralıkta karşılaştırma verisi bulunamadı." />
        ) : (
          <>
            <div ref={karsRef} className="grafik-kutu" />
            <div className="kart-aciklama" style={{ marginTop: 6 }}>
              {tarihSecimi === 'son'
                ? 'Son dönem seçildiği için tek nokta görünür; daha fazla dönem için üstten "Tüm Dönemler" seçin.'
                : 'Not: Bu seriler sentetik veriden gelir; dönemler arası veya markalar arası farklar gerçek piyasa sonucu değildir.'}
            </div>
          </>
        )}
      </section>

      <div className="kart-izgara">
        {/* Dönem değişimi */}
        <section className="kart cam kart-buyuk">
          <h2 className="kart-baslik">Dönemler Arası Fiyat Değişimi</h2>
          <div className="kart-aciklama">Seçili aralığın ilk ve son dönemi arasındaki ortalama fiyat değişimi (%)</div>
          
          {degisim.length === 0 ? (
            <BosDurum mesaj="Değişim hesaplanabilecek marka bulunamadı (iki dönem de gerekli)." />
          ) : (
            <div className="kaydir-kutu">
              {degisim.map((d, i) => (
                <div key={d.markaAdi} className="fiyat-satir">
                  <div>
                    <div className="fiyat-ad" title={d.markaAdi}>{d.markaAdi}</div>
                    <div className="fiyat-markas">
                      {para(d.baslangicOrtalama)} → {para(d.bitisOrtalama)}
                    </div>
                  </div>
                  <span className="yuzde-etiket">%{Number(d.degisimYuzde).toFixed(2).replace('.', ',')}</span>
                  <span style={{ display: 'none' }}>{i}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Histogram */}
        <section className="kart cam">
          <div className="kart-ust">
            <div>
              <h2 className="kart-baslik">Fiyat Dağılımı (Histogram)</h2>
              <div className="kart-aciklama">Kova aralığına göre kayıt sayısı</div>
            </div>
            <label className="filtre-alan">
              Kova
              <select value={kova} onChange={(e) => setKova(Number(e.target.value))} style={{ minWidth: 110 }}>
                <option value={1000}>1.000</option>
                <option value={2500}>2.500</option>
                <option value={5000}>5.000</option>
                <option value={10000}>10.000</option>
              </select>
            </label>
          </div>
          
          {histogram.length === 0 ? (
            <BosDurum mesaj="Histogram verisi bulunamadı." />
          ) : (
            <div ref={histRef} className="grafik-kutu" />
          )}
        </section>
      </div>

      {/* Yakıt ve çekiş istatistikleri */}
      <div className="kart-izgara" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
        <section className="kart cam">
          <h2 className="kart-baslik">Yakıt Tipine Göre Fiyat Özeti</h2>
          <div className="kart-aciklama">Sentetik veriden gelen grup karşılaştırmasıdır; piyasa sonucu değildir.</div>
          
          {yakitlar.length === 0 ? (
            <BosDurum mesaj="Yakıt istatistiği bulunamadı." />
          ) : (
            <div className="tablo-kutu">
              <table className="tablo">
                <thead>
                  <tr>
                    <th>Yakıt</th>
                    <th className="tablo-baslik-hucre">Kayıt</th>
                    <th className="tablo-baslik-hucre">Ortalama</th>
                    <th className="tablo-baslik-hucre">Min</th>
                    <th className="tablo-baslik-hucre">Maks</th>
                  </tr>
                </thead>
                <tbody>
                  {yakitlar.map((y) => (
                    <tr key={y.grupAdi}>
                      <td>{y.grupAdi === 'N/A' ? 'Bilinmiyor (N/A)' : y.grupAdi}</td>
                      <td className="tablo-sayi">{sayi(y.kayitSayisi)}</td>
                      <td className="tablo-sayi">{para(y.ortalamaFiyat)}</td>
                      <td className="tablo-sayi">{para(y.enDusukFiyat)}</td>
                      <td className="tablo-sayi">{para(y.enYuksekFiyat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="kart cam">
          <h2 className="kart-baslik">Çekiş Tipine Göre Fiyat Özeti</h2>
          <div className="kart-aciklama">Sentetik veriden gelen grup karşılaştırmasıdır; piyasa sonucu değildir.</div>
          
          {cekisler.length === 0 ? (
            <BosDurum mesaj="Çekiş istatistiği bulunamadı." />
          ) : (
            <div className="tablo-kutu">
              <table className="tablo">
                <thead>
                  <tr>
                    <th>Çekiş</th>
                    <th className="tablo-baslik-hucre">Kayıt</th>
                    <th className="tablo-baslik-hucre">Ortalama</th>
                    <th className="tablo-baslik-hucre">Min</th>
                    <th className="tablo-baslik-hucre">Maks</th>
                  </tr>
                </thead>
                <tbody>
                  {cekisler.map((c) => (
                    <tr key={c.grupAdi}>
                      <td>{c.grupAdi === 'N/A' ? 'Bilinmiyor (N/A)' : c.grupAdi}</td>
                      <td className="tablo-sayi">{sayi(c.kayitSayisi)}</td>
                      <td className="tablo-sayi">{para(c.ortalamaFiyat)}</td>
                      <td className="tablo-sayi">{para(c.enDusukFiyat)}</td>
                      <td className="tablo-sayi">{para(c.enYuksekFiyat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
