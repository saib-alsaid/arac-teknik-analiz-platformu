import { useEffect, useState } from 'react'

// Sayıyı 0'dan hedef değere sayarak büyütür (video karesindeki count-up animasyonu).
export function useCountUp(hedef, sureMs = 900) {
  const [deger, setDeger] = useState(0)

  useEffect(() => {
    if (hedef === null || hedef === undefined) return undefined
    let cerceve
    const baslangic = performance.now()
    const adim = (simdi) => {
      const oran = Math.min(1, (simdi - baslangic) / sureMs)
      const ease = 1 - Math.pow(1 - oran, 3) // yavaşlayarak biten hareket
      setDeger(hedef * ease)
      if (oran < 1) cerceve = requestAnimationFrame(adim)
    }
    cerceve = requestAnimationFrame(adim)
    return () => cancelAnimationFrame(cerceve)
  }, [hedef, sureMs])

  return deger
}
