// Sayı ve tarih biçimlendirme yardımcıları (Türkçe).
// NOT: Fiyatlara PARA BİRİMİ SEMBOLÜ konulmaz (kararlaştırıldı: sembolsüz gösterim).

const tamSayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const paraSayi = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const tarihBiçim = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function sayi(v) {
  return v === null || v === undefined ? '—' : tamSayi.format(v)
}

export function para(v) {
  return v === null || v === undefined ? '—' : paraSayi.format(v)
}

export function yuzde(v) {
  return v === null || v === undefined
    ? '—'
    : `%${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v)}`
}

export function tarih(v) {
  if (!v) return '—'
  return tarihBiçim.format(new Date(v))
}

export function kisaSayi(v) {
  // Eksen etiketleri için kısa gösterim: 39350 -> 39B (bin kusur anlaminda "B" harfi yalnizca bin kisaltmasidir)
  if (v >= 1000000) return `${(v / 1000000).toFixed(1).replace('.', ',')}Mn`
  if (v >= 1000) return `${Math.round(v / 1000)}B`
  return `${v}`
}
