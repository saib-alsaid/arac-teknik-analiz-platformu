// API çağrıları: tüm adresler /api altındadır; Vite bunları backend'e (5100) aktarır.

async function getir(yol, secenek) {
  let cevap
  try {
    cevap = await fetch(yol, secenek)
  } catch {
    // Bağlantı hatası (sunucu çalışmıyor/ağa ulaşılamıyor): durum 0 olarak işaretlenir;
    // arayüz yalnızca bu durumda "backend çalışmıyor" ipucunu gösterir.
    const hata = new Error("Backend'e bağlanılamadı.")
    hata.status = 0
    throw hata
  }
  if (!cevap.ok) {
    // Backend Türkçe hata mesajı döndürdüyse onu göster, yoksa durum kodunu yaz
    let mesaj = `İstek başarısız (${cevap.status})`
    try {
      const govde = await cevap.json()
      if (govde.mesaj) mesaj = govde.mesaj
    } catch {
      // JSON değilse üstteki varsayılan mesaj kalır
    }
    const hata = new Error(mesaj)
    // Vite proxy, backend kapaliyken 502 doner: bu da baglanti hatasidir (ipucu gosterilir)
    hata.status = [502, 503, 504].includes(cevap.status) ? 0 : cevap.status
    if (hata.status === 0) hata.message = "Backend'e bağlanılamadı."
    throw hata
  }
  return cevap.json()
}

export const api = {
  meta: () => getir('/api/meta'),
  panelKpi: () => getir('/api/panel/kpi'),
  cekisDonut: () => getir('/api/panel/cekis-donut'),
  topMarkalar: (adet = 10) => getir(`/api/panel/top-markalar?adet=${adet}`),
  sonFiyatlar: () => getir('/api/panel/son-fiyatlar'),
  bolgePayi: () => getir('/api/panel/bolge-payi'),
  markalarOzet: () => getir('/api/markalar-ozet'),
  fiyatTrend: (baslangicISO) =>
    getir(baslangicISO ? `/api/panel/fiyat-trend?baslangic=${encodeURIComponent(baslangicISO)}` : '/api/panel/fiyat-trend'),

  // Phase 4 sayfaları
  metaFiltreler: () => getir('/api/meta/filtreler'),
  modeller: (markaId) =>
    getir(markaId ? `/api/meta/modeller?markaId=${markaId}` : '/api/meta/modeller'),
  bolgeler: () => getir('/api/bolgeler'),
  kasaCekis: () => getir('/api/analiz/kasa-cekis'),
  fiyatKarsilastir: (a, b, baslangic, bitis) => {
    const q = new URLSearchParams({ markaAId: a, markaBId: b })
    if (baslangic) q.set('baslangic', baslangic)
    if (bitis) q.set('bitis', bitis)
    return getir(`/api/fiyat/karsilastir?${q}`)
  },
  fiyatDegisim: (baslangic, bitis) => {
    const q = new URLSearchParams()
    if (baslangic) q.set('baslangic', baslangic)
    if (bitis) q.set('bitis', bitis)
    const s = q.toString()
    return getir(`/api/fiyat/degisim${s ? `?${s}` : ''}`)
  },
  fiyatHistogram: (kova, baslangic, bitis) => {
    const q = new URLSearchParams({ kova })
    if (baslangic) q.set('baslangic', baslangic)
    if (bitis) q.set('bitis', bitis)
    return getir(`/api/fiyat/histogram?${q}`)
  },
  fiyatYakit: () => getir('/api/fiyat/yakit-istatistik'),
  fiyatCekis: () => getir('/api/fiyat/cekis-istatistik'),
  araclar: (parametreler) => {
    const q = new URLSearchParams()
    Object.entries(parametreler).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') q.set(k, v)
    })
    return getir(`/api/araclar?${q}`)
  },
  aracDetay: (ymmId) => getir(`/api/araclar/${ymmId}`),

  // Phase 5: yazma uçları (yalnızca tanımlı işlemler; SQL metni gönderilemez)
  markaEkle: (markaAdi) => getir('/api/yonetim/markalar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ markaAdi }) }),
  markaGuncelle: (id, markaAdi) => getir(`/api/yonetim/markalar/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ markaAdi }) }),
  markaSil: (id) => getir(`/api/yonetim/markalar/${id}`, { method: 'DELETE' }),
  bolgeEkle: (bolgeAdi) => getir('/api/yonetim/bolgeler', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bolgeAdi }) }),
  bolgeGuncelle: (id, bolgeAdi) => getir(`/api/yonetim/bolgeler/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bolgeAdi }) }),
  bolgeSil: (id) => getir(`/api/yonetim/bolgeler/${id}`, { method: 'DELETE' }),
  aracEkle: (govde) => getir('/api/yonetim/araclar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }),
  aracGuncelle: (ymmId, govde) => getir(`/api/yonetim/araclar/${ymmId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }),
  aracSil: (ymmId) => getir(`/api/yonetim/araclar/${ymmId}`, { method: 'DELETE' }),
  fiyatEkle: (govde) => getir('/api/yonetim/fiyatlar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }),
  fiyatGuncelle: (id, govde) => getir(`/api/yonetim/fiyatlar/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }),
  fiyatSil: (fiyatId) => getir(`/api/yonetim/fiyatlar/${fiyatId}`, { method: 'DELETE' }),
  sqlSorgulari: () => getir('/api/sql-sorgulari'),
  sqlCalistir: (id, parametreler) =>
    getir(`/api/sql-sorgulari/${id}/calistir`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parametreler }),
    }),
  isKurallari: () => getir('/api/is-kurallari'),
  isKuralDene: (id) => getir(`/api/is-kurallari/${id}/dene`, { method: 'POST' }),
}

// Üst başlıktaki tarih seçimine göre başlangıç tarihini hesaplar (en son döneme göreli).
// 'tum' -> null (filtre yok), '12ay'/'18ay' -> o kadar gerisi, 'son' -> yalnızca en son dönem.
export function secimeGoreBaslangic(meta, secim) {
  if (!meta?.enSonFiyatTarihi) return null
  if (secim === '12ay') return aylarOnceISO(meta.enSonFiyatTarihi, 12)
  if (secim === '18ay') return aylarOnceISO(meta.enSonFiyatTarihi, 18)
  if (secim === 'son') return meta.enSonFiyatTarihi.slice(0, 10)
  return null
}

// Tarih aralığı seçenekleri BUGÜN'e göre değil, en son fiyat dönemine göre hesaplanır.
// Ornek: enSon = 2026-09-01, "Son 12 Ay" -> 2025-09-01 ve sonrasi dönemler.
export function aylarOnceISO(isoTarih, aySayisi) {
  // Yalniz YYYY-MM-DD on eki guvenle ayristirilir; gecersiz girdi null doner
  // (new Date(...).toISOString() gecersiz tarihte RangeError firlatiyordu).
  const m = typeof isoTarih === 'string' && isoTarih.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31) return null
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  if (Number.isNaN(d.getTime())) return null
  d.setUTCMonth(d.getUTCMonth() - aySayisi)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}
