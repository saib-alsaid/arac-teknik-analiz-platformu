import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { api } from '../api'
import { sayi } from '../format'
import KpiCard from '../components/KpiCard'
import { BosDurum, HataKutusu, Yukleniyor } from '../components/Durum'
import { IkonAraba, IkonBina, IkonGrafik, IkonVeritabani } from '../components/Ikonlar'

const RENKLER = ['#8b7cf6', '#4fd1e8', '#f062a6', '#34d399', '#f5b454', '#60a5fa']

// Markalar ve Bölgeler: marka KPI'ları, bölge dağılımı, marka sıralaması ve
// kasa tipi x çekiş tipi ısı haritası (heatmap).
export default function MarkalarBolge() {
  const [ozet, setOzet] = useState(null)
  const [bolgeler, setBolgeler] = useState([])
  const [matris, setMatris] = useState([])
  const [hata, setHata] = useState(null)
  const [arama, setArama] = useState('')

  const isiRef = useRef(null)
  const isiChartRef = useRef(null)

  useEffect(() => {
    let iptal = false
    Promise.all([api.markalarOzet(), api.bolgeler(), api.kasaCekis()])
      .then(([o, b, m]) => {
        if (iptal) return
        setOzet(o.satirlar)
        setBolgeler(b.satirlar)
        setMatris(m.satirlar)
      })
      .catch((e) => !iptal && setHata(e))
    return () => {
      iptal = true
    }
  }, [])

  // Marka toplamları (API satırlarından toplama; sayılar yine veritabanındandır)
  const toplamlar = useMemo(() => {
    if (!ozet) return null
    return {
      marka: ozet.length,
      model: ozet.reduce((t, m) => t + m.modelSayisi, 0),
      arac: ozet.reduce((t, m) => t + m.aracSayisi, 0),
      ilk10: ozet.slice(0, 10),
    }
  }, [ozet])

  const bolgeToplam = useMemo(
    () => bolgeler.reduce((t, b) => t + b.baglantiSayisi, 0),
    [bolgeler],
  )

  // Arama kutusu: listeyi anında süzer
  const süzülmüş = useMemo(() => {
    if (!ozet) return []
    const s = arama.trim().toLocaleLowerCase('tr')
    return s ? ozet.filter((m) => m.markaAdi.toLocaleLowerCase('tr').includes(s)) : ozet
  }, [ozet, arama])

  // Isı haritası eksenleri: en çok araç barındıran 12 kasa x 8 çekiş
  const isiVeri = useMemo(() => {
    if (!matris.length) return null
    const kasaToplam = {}
    const cekisToplam = {}
    matris.forEach((h) => {
      kasaToplam[h.kasaTipiAdi] = (kasaToplam[h.kasaTipiAdi] || 0) + h.sayi
      cekisToplam[h.cekisTipiAdi] = (cekisToplam[h.cekisTipiAdi] || 0) + h.sayi
    })
    const kasalar = Object.entries(kasaToplam).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([a]) => a)
    const cekisler = Object.entries(cekisToplam).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([a]) => a)
    const hucre = new Map(matris.map((h) => [`${h.kasaTipiAdi}|${h.cekisTipiAdi}`, h.sayi]))
    const veri = []
    kasalar.forEach((k, yi) => {
      cekisler.forEach((c, xi) => {
        veri.push([xi, yi, hucre.get(`${k}|${c}`) || 0])
      })
    })
    const maks = Math.max(...veri.map((v) => v[2]))
    return { kasalar, cekisler, veri, maks }
  }, [matris])

  useEffect(() => {
    if (!isiRef.current || !isiVeri) return undefined
    if (!isiChartRef.current) isiChartRef.current = echarts.init(isiRef.current)
    const grafik = isiChartRef.current

    grafik.setOption({
      tooltip: {
        formatter: (p) =>
          `${isiVeri.kasalar[p.value[1]]} x ${isiVeri.cekisler[p.value[0]]}<br/><b>${sayi(p.value[2])}</b> araç`,
      },
      // bottom genis: x ekseni etiketleri ile renk skalasi (visualMap) ust uste binmesin
      grid: { left: 8, right: 16, top: 34, bottom: 64, containLabel: true },
      xAxis: {
        type: 'category',
        data: isiVeri.cekisler,
        splitArea: { show: true },
        axisLabel: { color: '#c6c9de' },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.15)' } },
      },
      yAxis: {
        type: 'category',
        data: isiVeri.kasalar,
        inverse: true,
        splitArea: { show: true },
        axisLabel: { color: '#c6c9de' },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.15)' } },
      },
      visualMap: {
        min: 0,
        max: isiVeri.maks,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        textStyle: { color: '#9aa0bd' },
        inRange: { color: ['rgba(139,124,246,0.12)', '#8b7cf6', '#4fd1e8', '#f062a6'] },
      },
      series: [
        {
          type: 'heatmap',
          label: { show: false },
          emphasis: { itemStyle: { shadowBlur: 12, shadowColor: 'rgba(255,255,255,0.35)' } },
          data: isiVeri.veri,
        },
      ],
    })

    const yenile = () => grafik.resize()
    window.addEventListener('resize', yenile)
    return () => {
      window.removeEventListener('resize', yenile)
      grafik.dispose()
      isiChartRef.current = null
    }
  }, [isiVeri])

  if (hata) return <HataKutusu hata={hata} />
  if (!ozet) return <Yukleniyor yukseklik={300} adet={2} />

  const enBuyuk = süzülmüş.length ? Math.max(...süzülmüş.map((m) => m.aracSayisi)) : 1
  const enBuyukBolge = bolgeler.length ? Math.max(...bolgeler.map((b) => b.baglantiSayisi)) : 1

  return (
    <div className="sayfa-giris">
      {/* Marka KPI kartları */}
      <div className="kpi-izgara">
        <KpiCard
          baslik="Toplam Marka"
          deger={toplamlar.marka}
          bicimle={sayi}
          ikon={<IkonBina />}
          renk="#8b7cf6"
          spark={toplamlar.ilk10.map((m) => m.aracSayisi)}
          sparkBaslik="İlk 10 markada araç sayısı"
        />
        <KpiCard
          baslik="Toplam Model"
          deger={toplamlar.model}
          bicimle={sayi}
          ikon={<IkonVeritabani />}
          renk="#4fd1e8"
          spark={toplamlar.ilk10.map((m) => m.modelSayisi)}
          sparkBaslik="İlk 10 markada model sayısı"
        />
        <KpiCard
          baslik="Toplam Araç"
          deger={toplamlar.arac}
          bicimle={sayi}
          ikon={<IkonAraba />}
          renk="#f062a6"
          spark={toplamlar.ilk10.map((m) => m.aracSayisi)}
          sparkBaslik="İlk 10 markada araç sayısı"
        />
        <KpiCard
          baslik="Bölge Sayısı"
          deger={bolgeler.length}
          bicimle={sayi}
          ikon={<IkonGrafik />}
          renk="#34d399"
          spark={bolgeler.map((b) => b.baglantiSayisi)}
          sparkBaslik="Bölge bağlantı sayıları"
        />
      </div>

      <div className="kart-izgara">
        {/* Bölge dağılımı */}
        <section className="kart cam">
          <h2 className="kart-baslik">Bölge Dağılımı</h2>
          <div className="kart-aciklama">Araç-bölge bağlantı sayıları ve payları</div>
          {bolgeler.length === 0 ? (
            <BosDurum mesaj="Bölge kaydı bulunamadı." />
          ) : (
            bolgeler.map((b, i) => (
              <div key={b.bolgeID} className="siralama-satir">
                <span className="siralama-no">{i + 1}</span>
                <span className="siralama-ad" title={b.bolgeAdi}>{b.bolgeAdi}</span>
                <span className="siralama-deger">
                  {sayi(b.baglantiSayisi)}
                  <small>%{bolgeToplam ? ((b.baglantiSayisi * 100) / bolgeToplam).toFixed(1).replace('.', ',') : '0'}</small>
                </span>
                <div className="cubuk-yol">
                  <div
                    className="cubuk-dolu"
                    style={{ width: `${(b.baglantiSayisi / enBuyukBolge) * 100}%`, background: RENKLER[i] }}
                  />
                </div>
              </div>
            ))
          )}
          <div className="kart-aciklama" style={{ marginTop: 8, marginBottom: 0 }}>
            Bir araç birden çok bölgede olabilir; pay tüm bağlantılar üzerinden hesaplanır.
          </div>
        </section>

        {/* Marka sıralaması + arama */}
        <section className="kart cam kart-buyuk">
          <div className="kart-ust">
            <div>
              <h2 className="kart-baslik">Marka Sıralaması</h2>
              <div className="kart-aciklama">
                Araç sayısına göre azalan (gösterilen: {sayi(süzülmüş.length)} / {sayi(toplamlar.marka)} marka)
              </div>
            </div>
            <label className="menu-arama" style={{ marginBottom: 0 }}>
              <input
                value={arama}
                onChange={(e) => setArama(e.target.value)}
                placeholder="Marka ara"
                aria-label="Marka ara"
              />
            </label>
          </div>
          {süzülmüş.length === 0 ? (
            <BosDurum mesaj="Aramayla eşleşen marka bulunamadı." />
          ) : (
            <div className="kaydir-kutu">
              {süzülmüş.map((m, i) => (
                <div key={m.markaID} className="siralama-satir">
                  <span className="siralama-no">{i + 1}</span>
                  <span className="siralama-ad" title={m.markaAdi}>{m.markaAdi}</span>
                  <span className="siralama-deger">
                    {sayi(m.aracSayisi)}
                    <small>{sayi(m.modelSayisi)} model</small>
                  </span>
                  <div className="cubuk-yol">
                    <div
                      className="cubuk-dolu"
                      style={{
                        width: `${(m.aracSayisi / enBuyuk) * 100}%`,
                        background: RENKLER[i % RENKLER.length],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Kasa tipi x çekiş tipi ısı haritası */}
      <section className="kart cam">
        <h2 className="kart-baslik">Kasa Tipi × Çekiş Tipi</h2>
        <div className="kart-aciklama">En çok araç barındıran 12 kasa tipi ve 8 çekiş tipi (hücre = araç sayısı)</div>
        {isiVeri ? <div ref={isiRef} style={{ width: '100%', height: 420 }} /> : <BosDurum mesaj="Matris verisi bulunamadı." />}
      </section>
    </div>
  )
}
