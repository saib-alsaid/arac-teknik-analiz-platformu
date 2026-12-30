import { IkonIndir, IkonTakvim } from './Ikonlar'

// Üst başlık: sayfa adı + açıklama.
// Tarih seçici yalnızca fiyat dönemini etkileyen sayfalarda (Ana Panel, Fiyat Analizi),
// CSV düğmesi yalnızca Ana Panel'de gösterilir; işe yaramadığı sayfalarda gizlidir.
export default function Header({
  baslik,
  altBaslik,
  tarihSecimi,
  setTarihSecimi,
  tarihGoster,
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
        {tarihGoster ? (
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
        ) : null}

        {csvAktif ? (
          <button className="dugme-disari" onClick={onCsv} title="Ekrandaki son fiyat kayıtlarını CSV olarak indir">
            <IkonIndir />
            CSV Dışa Aktar
          </button>
        ) : null}
      </div>
    </div>
  )
}
