// Küçük çizgisel simgeler (SVG). Hepsi aynı kökten gelir: 24x24 ızgara, 2px çizgi.
function Svg({ children, boyut = 19 }) {
  return (
    <svg
      width={boyut}
      height={boyut}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function IkonAra({ boyut = 16 }) {
  return (
    <Svg boyut={boyut}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </Svg>
  )
}

export function IkonEv() {
  return (
    <Svg>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </Svg>
  )
}

export function IkonBina() {
  return (
    <Svg>
      <rect x="5" y="3" width="14" height="18" rx="1" />
      <path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" />
    </Svg>
  )
}

export function IkonGrafik() {
  return (
    <Svg>
      <path d="M3 3v18h18" />
      <path d="M7 14l4-4 4 3 5-6" />
    </Svg>
  )
}

export function IkonAraba() {
  return (
    <Svg>
      <path d="M4 16l1.5-6A2 2 0 0 1 7.4 8.5h9.2a2 2 0 0 1 1.9 1.5L20 16" />
      <path d="M3 16h18v4h-2.5" />
      <path d="M3 20h2.5M6 20h12M18.5 20H21" />
      <circle cx="7.5" cy="18" r="1" />
      <circle cx="16.5" cy="18" r="1" />
    </Svg>
  )
}

export function IkonVeritabani() {
  return (
    <Svg>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
      <path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </Svg>
  )
}

export function IkonKod() {
  return (
    <Svg>
      <path d="m8 7-5 5 5 5" />
      <path d="m16 7 5 5-5 5" />
      <path d="M13.5 4l-3 16" />
    </Svg>
  )
}

export function IkonKalkan() {
  return (
    <Svg>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
      <path d="m9 12 2 2 4-4" />
    </Svg>
  )
}

export function IkonTakvim({ boyut = 15 }) {
  return (
    <Svg boyut={boyut}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  )
}

export function IkonIndir({ boyut = 15 }) {
  return (
    <Svg boyut={boyut}>
      <path d="M12 3v12" />
      <path d="m6 11 6 6 6-6" />
      <path d="M4 21h16" />
    </Svg>
  )
}

export function IkonUyari({ boyut = 16 }) {
  return (
    <svg
      width={boyut}
      height={boyut}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3 2.5 20h19L12 3z" />
      <path d="M12 10v4" />
      <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
    </svg>
  )
}
