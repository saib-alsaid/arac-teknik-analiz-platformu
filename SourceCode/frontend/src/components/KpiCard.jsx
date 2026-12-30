import { useCountUp } from '../hooks/useCountUp'

// Küçük grafik çizgisi (sparkline): gerçek bir sayı dizisini 100x36 alanda çizer.
function Sparkline({ degerler, renk }) {
  if (!degerler || degerler.length < 2) return null
  const genislik = 100
  const yukseklik = 36
  const min = Math.min(...degerler)
  const maks = Math.max(...degerler)
  const aralik = maks - min || 1
  const noktalar = degerler
    .map((v, i) => {
      const x = (i / (degerler.length - 1)) * genislik
      const y = yukseklik - 4 - ((v - min) / aralik) * (yukseklik - 8)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg className="kpi-spark" width="92" height="34" viewBox={`0 0 ${genislik} ${yukseklik}`} aria-hidden="true">
      <polyline
        points={noktalar}
        fill="none"
        stroke={renk}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// KPI kartı: simge + başlık, sayarak büyüyen büyük sayı, açıklama ve (varsa) gerçek seri çizgisi.
export default function KpiCard({
  baslik,
  deger,
  bicimle,
  ikon,
  renk = '#8b7cf6',
  spark,
  sparkBaslik,
  aciklama,
}) {
  const gosterilen = useCountUp(typeof deger === 'number' ? deger : null)

  return (
    <div className="kpi-kart cam">
      <div className="kpi-ust">
        <span className="kpi-ikon" style={{ color: renk }}>
          {ikon}
        </span>
        {baslik}
      </div>
      <div className="kpi-deger">{bicimle ? bicimle(gosterilen) : gosterilen}</div>
      <div className="kpi-alt">
        <div className="kpi-aciklama">
          {aciklama}
          {sparkBaslik ? <div title="Çizgi, bu açıklamaya ait gerçek verilerden çizilir">{sparkBaslik}</div> : null}
        </div>
        <Sparkline degerler={spark} renk={renk} />
      </div>
    </div>
  )
}
