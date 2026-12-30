import { IkonIndir, IkonTakvim } from './Ikonlar'

// Üst başlık: sayfa adı + açıklama; sağda göreli tarih aralığı seçici ve CSV dışa aktar.
export default function Header({
  baslik,
  altBaslik,
  tarihSecimi,
  setTarihSecimi,
  csvAktif,
  onCsv,
}) {
  return (
    <div className="baslik-satir">
      <div className="baslik-sol">
        <h1>{baslik}</h1>
        <div className="baslik-alt">{altBaslik}</div>
      </div>

      <div className="baslik-sag">
        <label className="secici" title="Tarih aralığı, verideki en son döneme göre göreldir">
          <IkonTakvim />
          <select
            value={tarihSecimi}
            onChange={(e) => setTarihSecimi(e.target.value)}
            aria-label="Tarih aralığı"
          >
            <option value="tum">Tüm Dönemler</option>
            <option value="12ay">Son 12 Ay</option>
            <option value="18ay">Son 18 Ay</option>
            <option value="son">Son Dönem</option>
          </select>
        </label>

        <button className="dugme-disari" onClick={onCsv} disabled={!csvAktif} title="Ekrandaki son fiyat kayıtlarını CSV olarak indir">
          <IkonIndir />
          CSV Dışa Aktar
        </button>
      </div>
    </div>
  )
}
