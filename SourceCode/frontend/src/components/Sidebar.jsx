import { useState } from 'react'
import {
  IkonAra,
  IkonAraba,
  IkonBina,
  IkonEv,
  IkonGrafik,
  IkonKalkan,
  IkonKod,
  IkonVeritabani,
} from './Ikonlar'

// Sol yüzen kenar çubuğu: logo, arama, gruplu menü ve alt profil kartı.
// Menüdeki sayfalardan yalnızca Ana Panel bu aşamada aktiftir; diğerleri
// tıklanınca içerik alanında "yakında" kartı gösterir (sahte veri yok).
const MENU = [
  {
    grup: 'GENEL',
    ogeler: [
      { id: 'panel', ad: 'Ana Panel', Ikon: IkonEv },
      { id: 'markalar', ad: 'Markalar ve Bölgeler', Ikon: IkonBina },
    ],
  },
  {
    grup: 'ANALİZ',
    ogeler: [
      { id: 'fiyat', ad: 'Fiyat Analizi', Ikon: IkonGrafik },
      { id: 'katalog', ad: 'Araç Kataloğu', Ikon: IkonAraba },
    ],
  },
  {
    grup: 'SİSTEM',
    ogeler: [
      { id: 'veri', ad: 'Veri Yönetimi', Ikon: IkonVeritabani },
      { id: 'sql', ad: 'SQL Sorguları', Ikon: IkonKod },
      { id: 'kurallar', ad: 'İş Kuralları', Ikon: IkonKalkan },
    ],
  },
]

export default function Sidebar({ aktif, setAktif, veritabaniAdi }) {
  const [arama, setArama] = useState('')

  // Arama kutusu menü öğelerini yazıya göre süzer (Türkçe duyarlı küçük harf)
  const s = arama.trim().toLocaleLowerCase('tr')
  const gorunenGruplar = MENU.map((g) => ({
    ...g,
    ogeler: g.ogeler.filter((o) => o.ad.toLocaleLowerCase('tr').includes(s)),
  })).filter((g) => g.ogeler.length > 0)

  return (
    <aside className="kenar cam">
      <div className="logo">
        <div className="logo-isaret">AA</div>
        <span className="logo-ad">Araç Analiz</span>
        <span className="logo-etiket">Admin</span>
      </div>

      <label className="menu-arama">
        <IkonAra />
        <input
          value={arama}
          onChange={(e) => setArama(e.target.value)}
          placeholder="Menüde ara"
        />
        <kbd>⌘K</kbd>
      </label>

      {gorunenGruplar.map((g) => (
        <div key={g.grup}>
          <div className="menu-grup">{g.grup}</div>
          {g.ogeler.map((o) => (
            <button
              key={o.id}
              className={`menu-oge ${aktif === o.id ? 'aktif' : ''}`}
              onClick={() => setAktif(o.id)}
            >
              <o.Ikon />
              {o.ad}
            </button>
          ))}
        </div>
      ))}

      <div className="profil">
        <div className="profil-isaret">AA</div>
        <div>
          <div className="profil-ad">Proje Ekibi</div>
          <div className="profil-durum">
            <span className="nokta" /> {veritabaniAdi ? `DB: ${veritabaniAdi}` : 'Veritabanına bağlı'}
          </div>
        </div>
      </div>
    </aside>
  )
}
