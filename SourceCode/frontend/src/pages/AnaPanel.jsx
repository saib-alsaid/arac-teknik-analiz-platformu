import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { api, aylarOnceISO } from '../api'
import { kisaSayi, para, sayi, tarih, yuzde } from '../format'
import KpiCard from '../components/KpiCard'
import {
  IkonAraba,
  IkonBina,
  IkonGrafik,
  IkonKod,
  IkonVeritabani,
} from '../components/Ikonlar'
import { HataKutusu, SentetikBanner } from '../components/Durum'

// Grafik renkleri (tema ile aynı palet)
const RENKLER = ['#8b7cf6', '#4fd1e8', '#f062a6', '#34d399', '#f5b454', '#60a5fa', '#a78bfa']

const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
// Eksen etiketi için kısa tarih ("Eyl 2026"): uzun etiket son noktada kırpılıyordu.
function kisaTarih(iso) {
  const d = new Date(iso)
  return `${AYLAR[d.getMonth()]} ${d.getFullYear()}`
}

export default function AnaPanel({ meta, tarihSecimi }) {
  const [kpi, setKpi] = useState(null)
  const [trend, setTrend] = useState([])
  const [donut, setDonut] = useState([])
  const [topMarkalar, setTopMarkalar] = useState([])
  const [sonFiyatlar, setSonFiyatlar] = useState([])
  const [bolgePayi, setBolgePayi] = useState([])
  const [ilk10Model, setIlk10Model] = useState([])
  const [hata, setHata] = useState(null)

  const trendRef = useRef(null)
  const donutRef = useRef(null)
  const trendChartRef = useRef(null)
  const donutChartRef = useRef(null)

  // İlk yükleme: panelin tüm verileri (trend ayrı etkide, tarih seçimine bağlı)
  useEffect(() => {
    let iptal = false
    Promise.all([
      api.panelKpi(),
      api.cekisDonut(),
      api.topMarkalar(10),
      api.sonFiyatlar(),
      api.bolgePayi(),
      api.markalarOzet(),
    ])
      .then(([k, d, t, s, b, o]) => {
        if (iptal) return
        setKpi(k)
        setDonut(d.satirlar)
        setTopMarkalar(t.satirlar)
        setSonFiyatlar(s.satirlar)
        setBolgePayi(b.satirlar)
        setIlk10Model(o.satirlar.slice(0, 10))
      })
      .catch((e) => !iptal && setHata(e))
    return () => {
      iptal = true
    }
  }, [])

  // Tarih seçimine göre trend verisi: aralık, en son döneme göre hesaplanır (bugün değil)
  useEffect(() => {
    if (!meta?.enSonFiyatTarihi) return undefined
    let iptal = false
    const enSon = meta.enSonFiyatTarihi
    let baslangic = null
    if (tarihSecimi === '12ay') baslangic = aylarOnceISO(enSon, 12)
    if (tarihSecimi === '18ay') baslangic = aylarOnceISO(enSon, 18)
    if (tarihSecimi === 'son') baslangic = enSon.slice(0, 10)

    api
      .fiyatTrend(baslangic)
      .then((d) => !iptal && setTrend(d.satirlar))
      .catch((e) => !iptal && setHata(e))
    return () => {
      iptal = true
    }
  }, [meta, tarihSecimi])

  // CSV dışa aktar: üst başlıktaki buton bu olayı yayınlar; ekrandaki gerçek liste indirilir
  const sonRef = useRef([])
  sonRef.current = sonFiyatlar
  useEffect(() => {
    const indir = () => {
      const satirlar = sonRef.current
      if (!satirlar.length) return
      const baslik = 'GosterimAdi;Marka;Tarih;TahminiFiyat'
      const govde = satirlar
        .map((s) => `${s.gosterimAdi};${s.markaAdi};${s.tarih.slice(0, 10)};${s.tahminiFiyat}`)
        .join('\n')
      // BOM: Excel'in Türkçe karakterleri doğru açması için
      const blob = new Blob(['\ufeff' + baslik + '\n' + govde], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'son-fiyat-kayitlari.csv'
      a.click()
      URL.revokeObjectURL(url)
    }
    window.addEventListener('csv-indir', indir)
    return () => window.removeEventListener('csv-indir', indir)
  }, [])

  // Fiyat trendi grafiği (smooth alan çizgi + min/maks çizgileri)
  // NOT: kpi bağımlılığı bilinçli: iskelet ekrandayken grafik div'i henüz yoktur;
  // kpi gelip gerçek düzen çizilince bu etki yeniden koşup grafiği kurar.
  useEffect(() => {
    if (!trendRef.current || trend.length === 0) return undefined
    if (!trendChartRef.current) trendChartRef.current = echarts.init(trendRef.current)
    const grafik = trendChartRef.current

    grafik.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: '#c6c9de' },
        data: ['Ortalama', 'En Düşük', 'En Yüksek'],
      },
      grid: { left: 8, right: 36, top: 36, bottom: 4, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: trend.map((t) => kisaTarih(t.tarih)),
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.15)' } },
        axisLabel: { color: '#9aa0bd', hideOverlap: true },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: { color: '#9aa0bd', formatter: kisaSayi },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } },
      },
      series: [
        {
          name: 'En Yüksek',
          type: 'line',
          smooth: true,
          showSymbol: true,
          symbolSize: 7,
          color: '#f062a6',
          lineStyle: { width: 2 },
          data: trend.map((t) => t.enYuksekFiyat),
        },
        {
          name: 'Ortalama',
          type: 'line',
          smooth: true,
          showSymbol: true,
          symbolSize: 8,
          color: '#8b7cf6',
          lineStyle: { width: 3 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(139,124,246,0.45)' },
              { offset: 1, color: 'rgba(139,124,246,0.03)' },
            ]),
          },
          data: trend.map((t) => t.ortalamaFiyat),
        },
        {
          name: 'En Düşük',
          type: 'line',
          smooth: true,
          showSymbol: true,
          symbolSize: 7,
          color: '#4fd1e8',
          lineStyle: { width: 2 },
          data: trend.map((t) => t.enDusukFiyat),
        },
      ],
    })

    const yenile = () => grafik.resize()
    window.addEventListener('resize', yenile)
    return () => {
      window.removeEventListener('resize', yenile)
      grafik.dispose()
      trendChartRef.current = null
    }
  }, [trend, kpi])

  // Çekiş donut'ı: ilk 5 dilim + kalanı "Diğer" (API satırları zaten azalan sıralı)
  const donutVeri = useMemo(() => {
    if (!donut.length) return []
    const ilk5 = donut.slice(0, 5).map((d) => ({
      ad: d.ad === 'N/A' ? 'Bilinmiyor (N/A)' : d.ad,
      sayi: d.sayi,
    }))
    const diger = donut.slice(5).reduce((toplam, d) => toplam + d.sayi, 0)
    if (diger > 0) ilk5.push({ ad: 'Diğer', sayi: diger })
    return ilk5
  }, [donut])
  const donutToplam = useMemo(() => donut.reduce((t, d) => t + d.sayi, 0), [donut])

  useEffect(() => {
    if (!donutRef.current || donutVeri.length === 0) return undefined
    if (!donutChartRef.current) donutChartRef.current = echarts.init(donutRef.current)
    const grafik = donutChartRef.current

    grafik.setOption({
      tooltip: {
        formatter: (p) => `${p.name}<br/>${sayi(p.value)} araç (%${p.percent})`,
      },
      series: [
        {
          type: 'pie',
          radius: ['64%', '82%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: true,
          label: { show: false },
          itemStyle: { borderColor: '#141432', borderWidth: 3 },
          data: donutVeri.map((d, i) => ({
            name: d.ad,
            value: d.sayi,
            itemStyle: { color: RENKLER[i % RENKLER.length] },
          })),
        },
      ],
    })

    const yenile = () => grafik.resize()
    window.addEventListener('resize', yenile)
    return () => {
      window.removeEventListener('resize', yenile)
      grafik.dispose()
      donutChartRef.current = null
    }
  }, [donutVeri, donutToplam, kpi])

  if (hata) {
    return <HataKutusu hata={hata} />
  }

  if (!kpi) {
    // Yüklenirken iskelet kartları (video karesindeki skeleton ekranı gibi)
    return (
      <div className="sayfa-giris">
        <div className="kpi-izgara">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="iskelet" style={{ height: 132 }} />
          ))}
        </div>
        <div className="kart-izgara">
          <div className="iskelet" style={{ height: 380, gridColumn: 'span 2' }} />
          <div className="iskelet" style={{ height: 380 }} />
        </div>
        <div className="kart-izgara">
          <div className="iskelet" style={{ height: 260 }} />
          <div className="iskelet" style={{ height: 260 }} />
          <div className="iskelet" style={{ height: 260 }} />
        </div>
      </div>
    )
  }

  const enBuyukMarkaAraci = topMarkalar.length ? topMarkalar[0].aracSayisi : 1
  const enBuyukBolge = bolgePayi.length ? Math.max(...bolgePayi.map((b) => b.sayi)) : 1

  return (
    <div className="sayfa-giris">
      <SentetikBanner meta={meta} />
      {/* KPI kartları */}
      <div className="kpi-izgara kpi-izgara-6">
        <KpiCard
          baslik="Toplam Araç"
          deger={kpi.toplamArac}
          bicimle={sayi}
          ikon={<IkonAraba />}
          renk="#8b7cf6"
          spark={bolgePayi.map((b) => b.sayi)}
          sparkBaslik="Bölge bağlantı sayıları"
        />
        <KpiCard
          baslik="Toplam Marka"
          deger={kpi.toplamMarka}
          bicimle={sayi}
          ikon={<IkonBina />}
          renk="#4fd1e8"
          spark={topMarkalar.map((t) => t.aracSayisi)}
          sparkBaslik="İlk 10 markada araç sayısı"
        />
        <KpiCard
          baslik="Toplam Model"
          deger={kpi.toplamModel}
          bicimle={sayi}
          ikon={<IkonVeritabani />}
          renk="#f062a6"
          spark={ilk10Model.map((m) => m.modelSayisi)}
          sparkBaslik="İlk 10 markada model sayısı"
        />
        <KpiCard
          baslik="Toplam Motor"
          deger={kpi.toplamMotor}
          bicimle={sayi}
          ikon={<IkonKod />}
          renk="#34d399"
          spark={ilk10Model.map((m) => m.ortalamaMotorCc ?? 0)}
          sparkBaslik="İlk 10 markada ort. motor hacmi (CC)"
        />
        <KpiCard
          baslik="Fiyat Kaydı"
          deger={kpi.fiyatKaydi}
          bicimle={sayi}
          ikon={<IkonGrafik />}
          renk="#f5b454"
          spark={trend.map((t) => t.kayitSayisi)}
          sparkBaslik="Seçili dönemde kayıt sayısı"
          aciklama="Sentetik demo verisi"
        />
        <KpiCard
          baslik="Ortalama Fiyat"
          deger={kpi.ortalamaFiyat}
          bicimle={para}
          ikon={<IkonGrafik />}
          renk="#8b7cf6"
          spark={trend.map((t) => t.ortalamaFiyat)}
          sparkBaslik="Dönem ortalaması"
          aciklama="Sentetik demo • 1975-2004 modelleri"
        />
      </div>

      {/* Fiyat trendi + çekiş donut'ı */}
      <div className="kart-izgara">
        <section className="kart cam kart-buyuk">
          <h2 className="kart-baslik">Fiyat Trendi</h2>
          <div className="kart-aciklama">Dönem bazında ortalama / en düşük / en yüksek fiyat</div>
          
          <div ref={trendRef} className="grafik-kutu" />
        </section>

        <section className="kart cam">
          <h2 className="kart-baslik">Çekiş Tipi Dağılımı</h2>
          <div className="kart-aciklama">Araç sayısına göre (ilk 5 + Diğer)</div>
          <div className="donut-satir-izgara">
            <div className="donut-kutu">
              <div ref={donutRef} className="grafik-kutu-donut" />
              <div className="donut-merkez">
                <b>{sayi(donutToplam)}</b>
                <span>toplam araç</span>
              </div>
            </div>
            <div className="lejant">
              {donutVeri.map((d, i) => (
                <div key={d.ad} className="lejant-satir">
                  <span className="lejant-nokta" style={{ background: RENKLER[i % RENKLER.length] }} />
                  {d.ad}
                  <span className="lejant-deger">{sayi(d.sayi)}</span>
                  <span className="lejant-yuzde">{donutToplam ? yuzde((d.sayi * 100) / donutToplam) : '—'}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Son fiyatlar + ilk 10 marka + bölge payı */}
      <div className="kart-izgara">
        <section className="kart cam">
          <div className="kart-ust">
            <div>
              <h2 className="kart-baslik">Son Fiyat Kayıtları</h2>
              <div className="kart-aciklama">
                En son dönemde en yüksek 10 kayıt{sonFiyatlar.length ? ` (${tarih(sonFiyatlar[0].tarih)})` : ''}
              </div>
            </div>
          </div>
          
          {sonFiyatlar.map((s, i) => (
            <div key={i} className="fiyat-satir">
              <div>
                <div className="fiyat-ad" title={s.gosterimAdi}>{s.gosterimAdi}</div>
                <div className="fiyat-markas">{s.markaAdi}</div>
              </div>
              <div>
                <div className="fiyat-tutar">{para(s.tahminiFiyat)}</div>
                <div className="fiyat-tarih">{tarih(s.tarih)}</div>
              </div>
            </div>
          ))}
        </section>

        <section className="kart cam">
          <h2 className="kart-baslik">En Çok Araca Sahip Markalar</h2>
          <div className="kart-aciklama">İlk 10 marka ve katalog içindeki payı</div>
          {topMarkalar.map((m, i) => (
            <div key={m.markaAdi} className="siralama-satir">
              <span className="siralama-no">{i + 1}</span>
              <span className="siralama-ad" title={m.markaAdi}>{m.markaAdi}</span>
              <span className="siralama-deger">
                {sayi(m.aracSayisi)}
                <small>{yuzde(m.payYuzdesi)}</small>
              </span>
              <div className="cubuk-yol">
                <div
                  className="cubuk-dolu"
                  style={{
                    width: `${(m.aracSayisi / enBuyukMarkaAraci) * 100}%`,
                    background: RENKLER[i % RENKLER.length],
                  }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="kart cam">
          <h2 className="kart-baslik">Bölge Payı</h2>
          <div className="kart-aciklama">Araç-bölge bağlantılarının dağılımı</div>
          {bolgePayi.map((b, i) => (
            <div key={b.ad} className="siralama-satir">
              <span className="siralama-no">{i + 1}</span>
              <span className="siralama-ad" title={b.ad}>{b.ad}</span>
              <span className="siralama-deger">
                {sayi(b.sayi)}
                <small>{yuzde(b.yuzde)}</small>
              </span>
              <div className="cubuk-yol">
                <div
                  className="cubuk-dolu"
                  style={{
                    width: `${(b.sayi / enBuyukBolge) * 100}%`,
                    background: RENKLER[i % RENKLER.length],
                  }}
                />
              </div>
            </div>
          ))}
          <div className="kart-aciklama" style={{ marginTop: 10, marginBottom: 0 }}>
            Bir araç birden çok bölgede olabilir; pay, tüm bağlantılar üzerinden hesaplanır.
          </div>
        </section>
      </div>
    </div>
  )
}
